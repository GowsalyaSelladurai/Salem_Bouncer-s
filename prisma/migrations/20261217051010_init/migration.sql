-- CreateEnum
CREATE TYPE "gender" AS ENUM ('MALE', 'FEMALE');

-- CreateEnum
CREATE TYPE "application_status" AS ENUM ('PENDING', 'ACCEPTED', 'REJECTED');

-- CreateEnum
CREATE TYPE "photo_view_type" AS ENUM ('FRONT', 'RIGHT', 'LEFT', 'BACK');

-- CreateEnum
CREATE TYPE "staff_status" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "StaffAvailabilityStatus" AS ENUM ('AVAILABLE', 'UNAVAILABLE');

-- CreateEnum
CREATE TYPE "StaffAssignmentStatus" AS ENUM ('ASSIGNED', 'REMOVED', 'COMPLETED');

-- AlterTable
ALTER TABLE "users" ALTER COLUMN "id" DROP DEFAULT,
ALTER COLUMN "last_login_at" SET DATA TYPE TIMESTAMPTZ(6),
ALTER COLUMN "created_at" SET DATA TYPE TIMESTAMPTZ(6),
ALTER COLUMN "updated_at" SET DATA TYPE TIMESTAMPTZ(6);

-- CreateTable
CREATE TABLE "applications" (
    "id" UUID NOT NULL,
    "application_no" SERIAL NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "gender" "gender" NOT NULL,
    "mobile_number" VARCHAR(10) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "age" SMALLINT NOT NULL,
    "address" TEXT NOT NULL,
    "preferred_category" VARCHAR(80) NOT NULL,
    "experience" VARCHAR(40) NOT NULL,
    "experience_years" SMALLINT NOT NULL DEFAULT 0,
    "height_cm" SMALLINT NOT NULL,
    "weight_kg" SMALLINT,
    "additional_details" TEXT,
    "status" "application_status" NOT NULL DEFAULT 'PENDING',
    "reviewed_at" TIMESTAMPTZ(6),
    "reviewed_by_id" UUID,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "applications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "application_photos" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "view_type" "photo_view_type" NOT NULL,
    "storage_path" VARCHAR(500) NOT NULL,
    "mime_type" VARCHAR(50) NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "original_name" VARCHAR(255),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_photos_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff" (
    "id" UUID NOT NULL,
    "application_id" UUID NOT NULL,
    "full_name" VARCHAR(120) NOT NULL,
    "gender" "gender" NOT NULL,
    "mobile_number" VARCHAR(10) NOT NULL,
    "email" VARCHAR(254) NOT NULL,
    "category" VARCHAR(80) NOT NULL,
    "experience" VARCHAR(40) NOT NULL,
    "experience_years" SMALLINT NOT NULL DEFAULT 0,
    "height_cm" SMALLINT NOT NULL,
    "weight_kg" SMALLINT,
    "address" TEXT NOT NULL,
    "daily_rate" INTEGER,
    "status" "staff_status" NOT NULL DEFAULT 'ACTIVE',
    "joined_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,

    CONSTRAINT "staff_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gallery" (
    "id" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "imageData" BYTEA NOT NULL,
    "mimeType" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gallery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "deleted_static_gallery" (
    "id" SERIAL NOT NULL,
    "imageId" INTEGER NOT NULL,
    "deletedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "deleted_static_gallery_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_gallery_categories" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "isVisible" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "admin_gallery_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "customer_gallery_categories" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "customer_gallery_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "gallery_category_mappings" (
    "id" SERIAL NOT NULL,
    "adminCategoryId" INTEGER NOT NULL,
    "customerCategoryId" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "gallery_category_mappings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_availability" (
    "id" SERIAL NOT NULL,
    "staffId" INTEGER NOT NULL,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "status" "StaffAvailabilityStatus" NOT NULL DEFAULT 'AVAILABLE',
    "note" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "staff_availability_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_assignments" (
    "id" SERIAL NOT NULL,
    "staffId" INTEGER NOT NULL,
    "bookingId" TEXT,
    "startAt" TIMESTAMP(3) NOT NULL,
    "endAt" TIMESTAMP(3) NOT NULL,
    "location" TEXT,
    "notes" TEXT,
    "status" "StaffAssignmentStatus" NOT NULL DEFAULT 'ASSIGNED',
    "assignedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "staff_assignments_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "applications_application_no_key" ON "applications"("application_no");

-- CreateIndex
CREATE INDEX "applications_status_created_at_idx" ON "applications"("status", "created_at" DESC);

-- CreateIndex
CREATE INDEX "applications_mobile_number_idx" ON "applications"("mobile_number");

-- CreateIndex
CREATE INDEX "applications_email_idx" ON "applications"("email");

-- CreateIndex
CREATE UNIQUE INDEX "application_photos_storage_path_key" ON "application_photos"("storage_path");

-- CreateIndex
CREATE UNIQUE INDEX "application_photos_application_id_view_type_key" ON "application_photos"("application_id", "view_type");

-- CreateIndex
CREATE UNIQUE INDEX "staff_application_id_key" ON "staff"("application_id");

-- CreateIndex
CREATE UNIQUE INDEX "staff_mobile_number_key" ON "staff"("mobile_number");

-- CreateIndex
CREATE UNIQUE INDEX "staff_email_key" ON "staff"("email");

-- CreateIndex
CREATE INDEX "staff_status_idx" ON "staff"("status");

-- CreateIndex
CREATE INDEX "staff_category_idx" ON "staff"("category");

-- CreateIndex
CREATE INDEX "gallery_category_idx" ON "gallery"("category");

-- CreateIndex
CREATE UNIQUE INDEX "deleted_static_gallery_imageId_key" ON "deleted_static_gallery"("imageId");

-- CreateIndex
CREATE UNIQUE INDEX "admin_gallery_categories_name_key" ON "admin_gallery_categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "customer_gallery_categories_name_key" ON "customer_gallery_categories"("name");

-- CreateIndex
CREATE INDEX "gallery_category_mappings_customerCategoryId_idx" ON "gallery_category_mappings"("customerCategoryId");

-- CreateIndex
CREATE UNIQUE INDEX "gallery_category_mappings_adminCategoryId_customerCategoryI_key" ON "gallery_category_mappings"("adminCategoryId", "customerCategoryId");

-- CreateIndex
CREATE INDEX "staff_availability_staffId_startAt_endAt_idx" ON "staff_availability"("staffId", "startAt", "endAt");

-- CreateIndex
CREATE INDEX "staff_assignments_staffId_startAt_endAt_idx" ON "staff_assignments"("staffId", "startAt", "endAt");

-- CreateIndex
CREATE INDEX "staff_assignments_bookingId_idx" ON "staff_assignments"("bookingId");

-- CreateIndex
CREATE INDEX "staff_assignments_status_idx" ON "staff_assignments"("status");

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_reviewed_by_id_fkey" FOREIGN KEY ("reviewed_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_photos" ADD CONSTRAINT "application_photos_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff" ADD CONSTRAINT "staff_application_id_fkey" FOREIGN KEY ("application_id") REFERENCES "applications"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gallery_category_mappings" ADD CONSTRAINT "gallery_category_mappings_adminCategoryId_fkey" FOREIGN KEY ("adminCategoryId") REFERENCES "admin_gallery_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "gallery_category_mappings" ADD CONSTRAINT "gallery_category_mappings_customerCategoryId_fkey" FOREIGN KEY ("customerCategoryId") REFERENCES "customer_gallery_categories"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- RenameIndex
ALTER INDEX "BookingAssignment_staffProfileId_status_eventStartAt_eventEndAt" RENAME TO "BookingAssignment_staffProfileId_status_eventStartAt_eventE_idx";
