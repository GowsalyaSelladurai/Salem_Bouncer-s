import crypto from "node:crypto";
import { prisma } from "@/server/db/prisma";
import { validationError } from "@/server/lib/errors";
import type { AdminStaffCreateInput } from "./staff.admin.schema";

const ADMIN_STAFF_SELECT = {
  id: true,
  applicationId: true,
  application: { select: { applicationNo: true } },
  code: true,
  displayName: true,
  photoUrl: true,
  serviceCategory: true,
  gender: true,
  heightCm: true,
  weightKg: true,
  experienceYears: true,
  specialization: true,
  languages: true,
  location: true,
  description: true,
  consultancyPriceInr: true,
  isAvailableForConsultancy: true,
  isActive: true,
  internalSalaryInr: true,
  commissionPercentOverride: true,
  createdAt: true,
  updatedAt: true,
  services: {
    select: {
      service: { select: { id: true, slug: true, name: true } },
    },
  },
  bookingSelections: {
    take: 5,
    orderBy: { booking: { submittedAt: "desc" as const } },
    select: {
      booking: { select: { referenceNumber: true } },
    },
  },
  _count: { select: { bookingSelections: true } },
} as const;

export function generateStaffCode(displayName: string): string {
  const slug = displayName
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 12);
  const suffix = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `SB-${slug || "STF"}-${suffix}`;
}

export const staffRepository = {
  async listForAdmin() {
    const [items, services] = await prisma.$transaction([
      prisma.staffProfile.findMany({
        select: ADMIN_STAFF_SELECT,
        orderBy: [{ isActive: "desc" }, { displayName: "asc" }],
      }),
      prisma.service.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
        select: { id: true, slug: true, name: true, icon: true, description: true },
      }),
    ]);

    return { items, services };
  },

  async createForAdmin(input: AdminStaffCreateInput) {
    return prisma.$transaction(async (tx) => {
      const uniqueServiceIds = [...new Set(input.serviceIds)];
      if (uniqueServiceIds.length > 0) {
        const activeServices = await tx.service.findMany({
          where: { id: { in: uniqueServiceIds }, isActive: true },
          select: { id: true },
        });
        if (activeServices.length !== uniqueServiceIds.length) {
          throw validationError({
            serviceIds: "One or more selected services are invalid or inactive.",
          });
        }
      }

      const code = input.code?.trim() || generateStaffCode(input.displayName);
      const existingCode = await tx.staffProfile.findUnique({
        where: { code },
        select: { id: true },
      });
      if (existingCode) {
        throw validationError({ code: "A staff profile with this code already exists." });
      }

      return tx.staffProfile.create({
        data: {
          code,
          displayName: input.displayName,
          serviceCategory: input.serviceCategory,
          gender: input.gender,
          heightCm: input.heightCm,
          weightKg: input.weightKg,
          experienceYears: input.experienceYears,
          specialization: input.specialization,
          languages: input.languages,
          location: input.location,
          description: input.description ?? null,
          consultancyPriceInr: input.consultancyPriceInr ?? null,
          isAvailableForConsultancy: input.isAvailableForConsultancy,
          isActive: input.isActive,
          internalSalaryInr: input.internalSalaryInr ?? null,
          commissionPercentOverride: input.commissionPercentOverride ?? null,
          ...(uniqueServiceIds.length > 0
            ? {
                services: {
                  create: uniqueServiceIds.map((serviceId) => ({ serviceId })),
                },
              }
            : {}),
        },
        select: ADMIN_STAFF_SELECT,
      });
    });
  },

  async updateForAdmin(id: string, input: AdminStaffCreateInput) {
    return prisma.$transaction(async (tx) => {
      const current = await tx.staffProfile.findUnique({
        where: { id },
        select: { id: true, code: true },
      });
      if (!current) return null;

      const uniqueServiceIds = [...new Set(input.serviceIds)];
      if (uniqueServiceIds.length > 0) {
        const activeServices = await tx.service.findMany({
          where: { id: { in: uniqueServiceIds }, isActive: true },
          select: { id: true },
        });
        if (activeServices.length !== uniqueServiceIds.length) {
          throw validationError({
            serviceIds: "One or more selected services are invalid or inactive.",
          });
        }
      }

      const nextCode = input.code?.trim() || current.code;
      if (nextCode !== current.code) {
        const collision = await tx.staffProfile.findUnique({
          where: { code: nextCode },
          select: { id: true },
        });
        if (collision && collision.id !== id) {
          throw validationError({ code: "A staff profile with this code already exists." });
        }
      }

      return tx.staffProfile.update({
        where: { id },
        data: {
          code: nextCode,
          displayName: input.displayName,
          serviceCategory: input.serviceCategory,
          gender: input.gender,
          heightCm: input.heightCm,
          weightKg: input.weightKg,
          experienceYears: input.experienceYears,
          specialization: input.specialization,
          languages: input.languages,
          location: input.location,
          description: input.description ?? null,
          consultancyPriceInr: input.consultancyPriceInr ?? null,
          isAvailableForConsultancy: input.isAvailableForConsultancy,
          isActive: input.isActive,
          internalSalaryInr: input.internalSalaryInr ?? null,
          commissionPercentOverride: input.commissionPercentOverride ?? null,
          services: {
            deleteMany: {},
            ...(uniqueServiceIds.length > 0
              ? { create: uniqueServiceIds.map((serviceId) => ({ serviceId })) }
              : {}),
          },
        },
        select: ADMIN_STAFF_SELECT,
      });
    });
  },

  async setActiveForAdmin(id: string, isActive: boolean) {
    const existing = await prisma.staffProfile.findUnique({
      where: { id },
      select: {
        id: true,
        weightKg: true,
        specialization: true,
        languages: true,
        location: true,
      },
    });
    if (!existing) return null;

    if (
      isActive &&
      (existing.weightKg === null ||
        !existing.specialization?.trim() ||
        !existing.languages?.trim() ||
        !existing.location?.trim())
    ) {
      throw validationError({
        isActive: "Complete weight, specialization, languages, and location before activating this staff profile.",
      });
    }

    return prisma.staffProfile.update({
      where: { id },
      data: { isActive },
      select: ADMIN_STAFF_SELECT,
    });
  },

  async savePhotoForAdmin(
    staffId: string,
    photo: { mimeType: string; data: Buffer; sizeBytes: number },
  ) {
    return prisma.$transaction(async (tx) => {
      const existing = await tx.staffProfile.findUnique({
        where: { id: staffId },
        select: { id: true },
      });
      if (!existing) return null;

      await tx.staffPhoto.deleteMany({ where: { staffProfileId: staffId } });
      const createdPhoto = await tx.staffPhoto.create({
        data: {
          staffProfileId: staffId,
          mimeType: photo.mimeType,
          data: photo.data,
          sizeBytes: photo.sizeBytes,
        },
        select: { id: true },
      });

      const photoUrl = `/api/v1/staff-photos/${createdPhoto.id}`;
      return tx.staffProfile.update({
        where: { id: staffId },
        data: { photoUrl },
        select: ADMIN_STAFF_SELECT,
      });
    });
  },

  async getPhotoById(photoId: string) {
    return prisma.staffPhoto.findUnique({
      where: { id: photoId },
      select: { mimeType: true, data: true },
    });
  },
};
