import type { PublicPackageItem, PublicStaffItem } from "@/types/booking-api";

/**
 * Filters Consultancy staff to those linked via StaffService to at least one selected service.
 * Returns an empty list when no services are selected.
 */
export function filterEligibleConsultancyStaff(
  staff: PublicStaffItem[],
  selectedServiceSlugs: string[],
): PublicStaffItem[] {
  if (selectedServiceSlugs.length === 0) return [];
  const selected = new Set(selectedServiceSlugs);
  return staff.filter((st) => (st.services ?? []).some((svc) => selected.has(svc.slug)));
}

/**
 * Filters Packages to those linked via PackageIncludedService to at least one selected service.
 * Returns an empty list when no services are selected.
 */
export function filterEligiblePackages(
  packages: PublicPackageItem[],
  selectedServiceSlugs: string[],
): PublicPackageItem[] {
  if (selectedServiceSlugs.length === 0) return [];
  const selected = new Set(selectedServiceSlugs);
  return packages.filter((pkg) =>
    pkg.includedServices.some((svc) => selected.has(svc.slug)),
  );
}
