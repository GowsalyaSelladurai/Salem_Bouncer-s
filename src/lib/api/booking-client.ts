import {
  BOOKING_CATALOG_ENDPOINT,
  BOOKING_ENDPOINT,
  BOOKING_TRACK_ENDPOINT,
} from "@/lib/booking-constants";
import { IDEMPOTENCY_HEADER } from "@/lib/enquiry-constants";
import type {
  BookingCatalogData,
  BookingCreatedData,
  BookingRequestBody,
  BookingTrackingData,
  BookingTrackRequestBody,
} from "@/types/booking-api";
import type { ApiResponse } from "@/types/enquiry-api";

export class BookingApiError extends Error {
  readonly code: string;
  readonly status: number;
  readonly fieldErrors: Record<string, string>;
  readonly retryAfterSeconds?: number;

  constructor(params: {
    code: string;
    status: number;
    message: string;
    fieldErrors?: Record<string, string>;
    retryAfterSeconds?: number;
  }) {
    super(params.message);
    this.name = "BookingApiError";
    this.code = params.code;
    this.status = params.status;
    this.fieldErrors = params.fieldErrors ?? {};
    this.retryAfterSeconds = params.retryAfterSeconds;
  }
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  let body: ApiResponse<T> | null = null;
  try {
    body = (await response.json()) as ApiResponse<T>;
  } catch {
    body = null;
  }

  if (response.ok && body && body.success) return body.data;

  const retryHeader = Number(response.headers.get("Retry-After"));
  if (body && !body.success) {
    throw new BookingApiError({
      code: body.error.code,
      status: response.status,
      message: body.error.message,
      fieldErrors: body.error.fieldErrors,
      retryAfterSeconds: Number.isFinite(retryHeader) && retryHeader > 0 ? retryHeader : undefined,
    });
  }

  throw new BookingApiError({
    code: "UNKNOWN_ERROR",
    status: response.status,
    message: "Something went wrong. Please try again.",
  });
}


type BookingCatalogParams = {
  eventDate: string;
  endDate?: string;
  startTime: string;
  duration: string;
};

export async function fetchBookingCatalog(
  signal?: AbortSignal,
  params?: BookingCatalogParams,
): Promise<BookingCatalogData> {
  let response: Response;

  try {
    const query = new URLSearchParams();

    if (params) {
      query.set("eventDate", params.eventDate);
      query.set("startTime", params.startTime);
      query.set("duration", params.duration);

      if (params.endDate) {
        query.set("endDate", params.endDate);
      }
    }

    const separator = BOOKING_CATALOG_ENDPOINT.includes("?") ? "&" : "?";

    const url = params
      ? `${BOOKING_CATALOG_ENDPOINT}${separator}${query.toString()}`
      : BOOKING_CATALOG_ENDPOINT;

    response = await fetch(url, {
      cache: "no-store",
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    throw new BookingApiError({
      code: "NETWORK_ERROR",
      status: 0,
      message: "Could not load booking options. Please refresh and try again.",
    });
  }

  return parseApiResponse<BookingCatalogData>(response);
}


export async function submitBooking(
  payload: BookingRequestBody,
  idempotencyKey: string,
  signal?: AbortSignal,
): Promise<BookingCreatedData> {
  let response: Response;
  try {
    response = await fetch(BOOKING_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", [IDEMPOTENCY_HEADER]: idempotencyKey },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new BookingApiError({
      code: "NETWORK_ERROR",
      status: 0,
      message: "We could not reach the server. Please check your connection and try again.",
    });
  }
  return parseApiResponse<BookingCreatedData>(response);
}

export async function trackBooking(
  payload: BookingTrackRequestBody,
  signal?: AbortSignal,
): Promise<BookingTrackingData> {
  let response: Response;
  try {
    response = await fetch(BOOKING_TRACK_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    throw new BookingApiError({
      code: "NETWORK_ERROR",
      status: 0,
      message: "We could not reach the server. Please check your connection and try again.",
    });
  }
  return parseApiResponse<BookingTrackingData>(response);
}
