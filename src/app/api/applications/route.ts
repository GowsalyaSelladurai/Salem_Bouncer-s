import type { NextRequest } from "next/server";
import { IDEMPOTENCY_HEADER } from "@/lib/enquiry-constants";
import { applicationSchema } from "@/server/validation/application";
import { checkPhotoFile } from "@/server/storage/photoStorage";
import { createApplication } from "@/server/services/applicationService";
import { getEnv } from "@/server/config/env";
import { getClientIp } from "@/server/lib/client-ip";
import { hmacHex, sha256Hex } from "@/server/lib/crypto";
import { badRequest, idempotencyConflict, rateLimited, validationError } from "@/server/lib/errors";
import { jsonSuccess, readMultipartFormData, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin, readIdempotencyKey } from "@/server/lib/request-guards";
import { consumeRateLimit } from "@/server/rate-limit/rate-limiter";
import type { PhotoViewType } from "@prisma/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Form field name → photo view type. The browser sends exactly these four file fields. */
const PHOTO_FIELDS: { field: string; view: PhotoViewType; label: string }[] = [
  { field: "photoFront", view: "FRONT", label: "Front View" },
  { field: "photoRight", view: "RIGHT", label: "Right Side View" },
  { field: "photoLeft", view: "LEFT", label: "Left Side View" },
  { field: "photoBack", view: "BACK", label: "Back View" },
];
const MAX_BODY = 4 * 5 * 1024 * 1024 + 512 * 1024; // four 5 MB photos + form fields
const IDEMPOTENCY_TTL_MS = 15 * 60 * 1000;
const IDEMPOTENCY_MAX_ENTRIES = 500;

type SubmittedApplication = Awaited<ReturnType<typeof createApplication>>;
type IdempotencyEntry =
  | { kind: "inflight"; fingerprint: string; promise: Promise<SubmittedApplication>; expiresAt: number }
  | { kind: "done"; fingerprint: string; application: SubmittedApplication; expiresAt: number };

const applicationIdempotencyCache = new Map<string, IdempotencyEntry>();

function pruneApplicationIdempotencyCache(now: number): void {
  for (const [key, entry] of applicationIdempotencyCache) {
    if (entry.expiresAt <= now && entry.kind === "done") {
      applicationIdempotencyCache.delete(key);
    }
  }
  while (applicationIdempotencyCache.size > IDEMPOTENCY_MAX_ENTRIES) {
    const oldestKey = applicationIdempotencyCache.keys().next().value;
    if (!oldestKey) break;
    applicationIdempotencyCache.delete(oldestKey);
  }
}

/** POST /api/applications — public. multipart/form-data with the form fields and four photos. */
export async function POST(request: NextRequest) {
  return withApiHandler("applications.create", async (req, { requestId }) => {
    assertAllowedOrigin(req.headers);
    const hasIdempotencyHeader = req.headers.has(IDEMPOTENCY_HEADER);
    const idempotencyKey = hasIdempotencyHeader ? readIdempotencyKey(req.headers) : null;

    const env = getEnv();
    const clientIp = getClientIp(req.headers, env.CLIENT_IP_HEADER, env.TRUSTED_PROXY_HOPS);
    const ipHash = hmacHex(env.RATE_LIMIT_HASH_SECRET, `apply:ip:${clientIp ?? "unknown"}`);
    const decision = await consumeRateLimit({
      key: `rl:apply:ip:${ipHash}`,
      limit: 10,
      windowSeconds: 900,
    });
    if (!decision.allowed) {
      throw rateLimited(decision.retryAfterSeconds);
    }

    const form = await readMultipartFormData(req, MAX_BODY);

    const str = (k: string) => {
      const v = form.get(k);
      return typeof v === "string" ? v : undefined;
    };
    const parsed = applicationSchema.safeParse({
      fullName: str("fullName"),
      gender: str("gender"),
      mobile: str("mobile"),
      email: str("email"),
      age: str("age"),
      address: str("address"),
      category: str("category"),
      experience: str("experience"),
      height: str("height"),
      weight: str("weight") ?? "",
      details: str("details"),
    });
    if (!parsed.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join(".") || "_";
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      throw validationError(fieldErrors);
    }

    // Check file counts and compute request fingerprint before reading/saving photo bytes.
    const rawFiles = {} as Record<PhotoViewType, unknown>;
    const photoDescriptors: Record<string, { name: string; size: number; type: string } | null> = {};
    for (const p of PHOTO_FIELDS) {
      const files = form.getAll(p.field);
      if (files.length > 1) {
        throw badRequest(`Please upload only one ${p.label} photo.`, {
          [p.field]: "Only one photo per side.",
        });
      }
      const file = files[0];
      rawFiles[p.view] = file;
      photoDescriptors[p.view] =
        file instanceof File ? { name: file.name, size: file.size, type: file.type } : null;
    }

    const fingerprint = sha256Hex(JSON.stringify([parsed.data, photoDescriptors]));
    if (idempotencyKey) {
      const now = Date.now();
      pruneApplicationIdempotencyCache(now);
      const existing = applicationIdempotencyCache.get(idempotencyKey);
      if (existing && existing.expiresAt > now) {
        if (existing.fingerprint !== fingerprint) {
          throw idempotencyConflict();
        }
        const replayed = existing.kind === "done" ? existing.application : await existing.promise;
        return jsonSuccess(
          { application: replayed },
          requestId,
          { status: 200, headers: { "Idempotent-Replayed": "true" } },
        );
      }
    }

    const runSubmission = async (): Promise<SubmittedApplication> => {
      const photos = {} as Record<PhotoViewType, Awaited<ReturnType<typeof checkPhotoFile>>>;
      for (const p of PHOTO_FIELDS) {
        photos[p.view] = await checkPhotoFile(rawFiles[p.view], p.label, p.field);
      }
      return createApplication(parsed.data, photos);
    };

    if (!idempotencyKey) {
      const application = await runSubmission();
      return jsonSuccess({ application }, requestId, { status: 201 });
    }

    const expiresAt = Date.now() + IDEMPOTENCY_TTL_MS;
    const promise = runSubmission();
    applicationIdempotencyCache.set(idempotencyKey, {
      kind: "inflight",
      fingerprint,
      promise,
      expiresAt,
    });

    try {
      const application = await promise;
      applicationIdempotencyCache.set(idempotencyKey, {
        kind: "done",
        fingerprint,
        application,
        expiresAt: Date.now() + IDEMPOTENCY_TTL_MS,
      });
      return jsonSuccess({ application }, requestId, { status: 201 });
    } catch (error) {
      applicationIdempotencyCache.delete(idempotencyKey);
      throw error;
    }
  })(request);
}
