import type { BookingStatusValue } from "@/lib/booking-constants";
import type { AdminBookingSummary } from "@/types/booking-api";

export interface AdminBookingCustomerGroup {
  key: string;
  customerName: string;
  normalizedPhone: string;
  email: string;
  bookingCount: number;
  bookings: AdminBookingSummary[];
}

/**
 * Returns true when an admin may assign or replace staff on this booking.
 * Terminal statuses (CANCELLED and COMPLETED) never allow staff assignment.
 */
export function isBookingEligibleForStaffAssignment(status: BookingStatusValue): boolean {
  return status !== "CANCELLED" && status !== "COMPLETED";
}

/** Normalizes a customer phone string for grouping (keeps leading '+' and digits). */
export function normalizeBookingCustomerPhone(phone: string | null | undefined): string {
  if (typeof phone !== "string") return "";
  const trimmed = phone.trim();
  if (!trimmed) return "";
  const hasLeadingPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return "";
  return hasLeadingPlus ? `+${digits}` : digits;
}

/** Normalizes a customer email address for grouping (trimmed lowercase). */
export function normalizeBookingCustomerEmail(email: string | null | undefined): string {
  if (typeof email !== "string") return "";
  return email.trim().toLowerCase();
}

/**
 * Computes a grouping key from BOTH normalized phone number and normalized email.
 * If either phone or email is missing, returns a unique per-booking key so unrelated
 * bookings with empty contact fields are never grouped together.
 */
export function getBookingCustomerGroupKey(
  booking: Pick<AdminBookingSummary, "id" | "normalizedPhone" | "email">,
): string {
  const phone = normalizeBookingCustomerPhone(booking.normalizedPhone);
  const email = normalizeBookingCustomerEmail(booking.email);
  if (!phone || !email) {
    return `single:${booking.id}`;
  }
  return `customer:${phone}|${email}`;
}

/**
 * Groups bookings by normalized (phone, email) while keeping every booking as an
 * independent record with its own ID, status, services, package, staff, and actions.
 */
export function groupAdminBookingsByCustomer(
  bookings: AdminBookingSummary[],
): AdminBookingCustomerGroup[] {
  const groups = new Map<string, AdminBookingCustomerGroup>();

  for (const booking of bookings) {
    const key = getBookingCustomerGroupKey(booking);
    const existing = groups.get(key);
    if (existing) {
      existing.bookings.push(booking);
      existing.bookingCount = existing.bookings.length;
    } else {
      groups.set(key, {
        key,
        customerName: booking.fullName,
        normalizedPhone: booking.normalizedPhone,
        email: booking.email,
        bookingCount: 1,
        bookings: [booking],
      });
    }
  }

  return [...groups.values()];
}
