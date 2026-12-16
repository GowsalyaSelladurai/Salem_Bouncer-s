import type { AdminIdentity } from "@/server/auth/admin-guard";
import { notFound } from "@/server/lib/errors";
import type { Logger } from "@/server/lib/logger";
import type { AdminPackageItem, AdminPackageListData } from "@/types/booking-api";
import type { AdminPackageCreateInput, AdminPackagePatchInput } from "./package.admin.schema";
import { packageRepository } from "./package.repository";

type RepoPackageRow = Awaited<ReturnType<typeof packageRepository.listForAdmin>>["items"][number];

function toAdminPackageItem(row: RepoPackageRow): AdminPackageItem {
  return {
    id: row.id,
    code: row.code,
    name: row.name,
    description: row.description,
    priceInr: row.priceInr,
    includedStaffCount: row.includedStaffCount,
    durationLabel: row.durationLabel,
    conditions: row.conditions,
    isActive: row.isActive,
    sortOrder: row.sortOrder,
    includedServices: row.includedServices.map((link) => link.service),
    includedStaff: row.includedStaff.map((link) => link.staffProfile),
    bookingCount: row._count.bookingSelections,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export const packageAdminService = {
  async listPackages(log: Logger): Promise<AdminPackageListData> {
    const { items, services, staffOptions } = await packageRepository.listForAdmin();
    const mapped = items.map(toAdminPackageItem);

    log.info("admin packages listed", { total: mapped.length });

    return {
      items: mapped,
      services,
      staffOptions,
      counts: {
        total: mapped.length,
        active: mapped.filter((p) => p.isActive).length,
      },
    };
  },

  async createPackage(
    input: AdminPackageCreateInput,
    admin: AdminIdentity,
    log: Logger,
  ): Promise<AdminPackageItem> {
    const created = await packageRepository.createForAdmin(input);
    log.info("admin package created", {
      packageId: created.id,
      code: created.code,
      adminId: admin.adminId,
    });
    return toAdminPackageItem(created);
  },

  async updatePackage(
    id: string,
    input: AdminPackagePatchInput,
    admin: AdminIdentity,
    log: Logger,
  ): Promise<AdminPackageItem> {
    const updated =
      "name" in input
        ? await packageRepository.updateForAdmin(id, input)
        : await packageRepository.setActiveForAdmin(id, input.isActive);

    if (!updated) throw notFound("Package not found.");

    log.info("admin package updated", {
      packageId: updated.id,
      isActive: updated.isActive,
      adminId: admin.adminId,
    });
    return toAdminPackageItem(updated);
  },
};
