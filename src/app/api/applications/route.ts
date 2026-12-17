import type { PhotoViewType } from "@prisma/client";
import { getEnv } from "@/server/config/env";
import { getClientIp } from "@/server/lib/client-ip";
import { hmacHex } from "@/server/lib/crypto";
import { AppError, badRequest, rateLimited, validationError } from "@/server/lib/errors";
import { jsonSuccess, withApiHandler } from "@/server/lib/http";
import { assertAllowedOrigin } from "@/server/lib/request-guards";
import { zodIssuesToFieldErrors } from "@/server/modules/enquiries/enquiry.schema";
import { consumeRateLimit } from "@/server/rate-limit/rate-limiter";
import { createApplication } from "@/server/services/applicationService";
import { checkPhotoFile } from "@/server/storage/photoStorage";
import { applicationSchema } from "@/server/validation/application";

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
const APPLICATION_RATE_LIMIT = 10;
const APPLICATION_WINDOW_SECONDS = 15 * 60;

/** POST /api/applications — public. multipart/form-data with the form fields and four photos. */
export async function POST(request: Request) {
  return withApiHandler("applications.create", async (req, { requestId, log }) => {
    assertAllowedOrigin(req.headers);

    const env = getEnv();
    const clientIp = getClientIp(req.headers, env.CLIENT_IP_HEADER, env.TRUSTED_PROXY_HOPS);
    if (clientIp) {
      const ipHash = hmacHex(env.RATE_LIMIT_HASH_SECRET, `app:ip:${clientIp}`).slice(0, 32);
      const decision = await consumeRateLimit({
        key: `rl:app:ip:${ipHash}`,
        limit: APPLICATION_RATE_LIMIT,
        windowSeconds: APPLICATION_WINDOW_SECONDS,
      });
      if (!decision.allowed) {
        throw rateLimited(decision.retryAfterSeconds);
      }
    } else {
      log.warn("client IP unavailable: skipping application IP rate limit");
    }

    const len = Number(req.headers.get("content-length") || 0);
    if (len > MAX_BODY) {
      throw new AppError("PAYLOAD_TOO_LARGE", 413, "The upload is too large. Each photo must be under 5 MB.");
    }
    if (!(req.headers.get("content-type") || "").includes("multipart/form-data")) {
      throw badRequest("Please submit the application form with photos.");
    }

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw badRequest("The form could not be read. Please try again.");
    }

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
      throw validationError(zodIssuesToFieldErrors(parsed.error));
    }

    // Exactly one file per side.
    const photos = {} as Record<PhotoViewType, Awaited<ReturnType<typeof checkPhotoFile>>>;
    for (const p of PHOTO_FIELDS) {
      const files = form.getAll(p.field);
      if (files.length > 1) {
        throw badRequest(`Please upload only one ${p.label} photo.`, {
          [p.field]: "Only one photo per side.",
        });
      }
      photos[p.view] = await checkPhotoFile(files[0], p.label, p.field);
    }

    const application = await createApplication(parsed.data, photos);
    return jsonSuccess({ application }, requestId, { status: 201 });
  })(request as never);
}
