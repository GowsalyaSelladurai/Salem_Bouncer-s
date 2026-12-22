import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertSafeTestDatabaseUrl, isExplicitIntegrationRun } from "../setup";

const testUrl = process.env.TEST_DATABASE_URL;
const shouldSkip = !testUrl && !isExplicitIntegrationRun();

describe.skipIf(shouldSkip)("database concurrency & transaction safety (integration)", () => {
  let prisma: typeof import("@/server/db/prisma").prisma;
  let bookingRepository: typeof import("@/server/modules/bookings/booking.repository").bookingRepository;
  let assignmentRepository: typeof import("@/server/modules/assignments/assignment.repository").assignmentRepository;
  let acceptApplication: typeof import("@/server/services/applicationService").acceptApplication;

  const prefix = `conc${Date.now()}`;
  const serviceSlug = `${prefix}-svc`;
  let serviceId = "";
  let staffId = "";
  let adminId = "";
  const createdBookingIds: string[] = [];
  const createdApplicationIds: string[] = [];

  beforeAll(async () => {
    const safeUrl = assertSafeTestDatabaseUrl(process.env.TEST_DATABASE_URL);
    process.env.DATABASE_URL = safeUrl;
    ({ prisma } = await import("@/server/db/prisma"));
    ({ bookingRepository } = await import("@/server/modules/bookings/booking.repository"));
    ({ assignmentRepository } = await import("@/server/modules/assignments/assignment.repository"));
    ({ acceptApplication } = await import("@/server/services/applicationService"));

    const admin = await prisma.user.create({
      data: {
        email: `${prefix}-admin@example.com`,
        name: "Concurrency Admin",
        passwordHash: "scrypt:test:hash",
      },
    });
    adminId = admin.id;

    const svc = await prisma.service.create({
      data: {
        slug: serviceSlug,
        name: "Concurrency Test Security",
        icon: "🛡️",
        description: "Concurrency test service",
        sortOrder: 99,
      },
    });
    serviceId = svc.id;

    const st = await prisma.staffProfile.create({
      data: {
        code: `${prefix}-st-1`,
        displayName: "Concurrency Bouncer",
        serviceCategory: "VIP Security",
        gender: "Male",
        heightCm: 185,
        experienceYears: 5,
        isActive: true,
        isAvailableForConsultancy: true,
        services: { create: { serviceId } },
      },
    });
    staffId = st.id;
  });

  afterAll(async () => {
    if (!prisma) return;
    if (createdBookingIds.length > 0) {
      await prisma.bookingAssignment.deleteMany({ where: { bookingId: { in: createdBookingIds } } });
      await prisma.booking.deleteMany({ where: { id: { in: createdBookingIds } } });
    }
    if (createdApplicationIds.length > 0) {
      await prisma.staffProfile.deleteMany({ where: { applicationId: { in: createdApplicationIds } } });
      await prisma.staff.deleteMany({ where: { applicationId: { in: createdApplicationIds } } });
      await prisma.application.deleteMany({ where: { id: { in: createdApplicationIds } } });
    }
    if (staffId) await prisma.staffProfile.deleteMany({ where: { id: staffId } });
    if (serviceId) await prisma.service.deleteMany({ where: { id: serviceId } });
    if (adminId) await prisma.user.deleteMany({ where: { id: adminId } });
    await prisma.$disconnect();
  });

  it("serializes concurrent CONSULTANCY bookings for the same staff and time slot", async () => {
    const baseRecord = (suffix: string) => ({
      bookingModel: "CONSULTANCY" as const,
      fullName: `Customer ${suffix}`,
      countryIso: "IN",
      countryCallingCode: "+91",
      mobileNumber: "9876543210",
      normalizedPhone: "+919876543210",
      email: `cust-${suffix}@example.com`,
      eventType: "Corporate Event",
      eventDate: new Date("2027-05-10T00:00:00.000Z"),
      endDate: null,
      startTime: "18:00",
      durationLabel: "4 hours",
      venue: "Salem Convention Hall",
      staffCount: 1,
      serviceSlugs: [serviceSlug],
      selectedStaffIds: [staffId],
      selectedPackages: [],
      notes: null,
      idempotencyKey: `${prefix}-bkg-${suffix}`,
      requestFingerprint: `${suffix}`.padEnd(64, "a").slice(0, 64),
      ipHash: null,
      userAgent: null,
    });

    const results = await Promise.allSettled([
      bookingRepository.create(baseRecord("1")),
      bookingRepository.create(baseRecord("2")),
    ]);

    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    for (const r of fulfilled) {
      createdBookingIds.push(r.value.id);
    }

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
  });

  it("prevents overlapping staff assignments under concurrent assignStaffToBooking calls", async () => {
    const [b1, b2] = await Promise.all([
      bookingRepository.create({
        bookingModel: "PACKAGE",
        fullName: "Assign Race 1",
        countryIso: "IN",
        countryCallingCode: "+91",
        mobileNumber: "9876543211",
        normalizedPhone: "+919876543211",
        email: "race1@example.com",
        eventType: "Wedding",
        eventDate: new Date("2027-06-15T00:00:00.000Z"),
        endDate: null,
        startTime: "10:00",
        durationLabel: "4 hours",
        venue: "Venue A",
        staffCount: 1,
        serviceSlugs: [serviceSlug],
        selectedStaffIds: [],
        selectedPackages: [],
        notes: null,
        idempotencyKey: `${prefix}-race-1`,
        requestFingerprint: "b".repeat(64),
        ipHash: null,
        userAgent: null,
      }),
      bookingRepository.create({
        bookingModel: "PACKAGE",
        fullName: "Assign Race 2",
        countryIso: "IN",
        countryCallingCode: "+91",
        mobileNumber: "9876543212",
        normalizedPhone: "+919876543212",
        email: "race2@example.com",
        eventType: "Wedding",
        eventDate: new Date("2027-06-15T00:00:00.000Z"),
        endDate: null,
        startTime: "12:00",
        durationLabel: "4 hours",
        venue: "Venue B",
        staffCount: 1,
        serviceSlugs: [serviceSlug],
        selectedStaffIds: [],
        selectedPackages: [],
        notes: null,
        idempotencyKey: `${prefix}-race-2`,
        requestFingerprint: "c".repeat(64),
        ipHash: null,
        userAgent: null,
      }),
    ]);
    createdBookingIds.push(b1.id, b2.id);

    const results = await Promise.allSettled([
      assignmentRepository.assignStaffToBooking({
        bookingId: b1.id,
        staffIds: [staffId],
        markStaffAssigned: false,
        adminId,
      }),
      assignmentRepository.assignStaffToBooking({
        bookingId: b2.id,
        staffIds: [staffId],
        markStaffAssigned: false,
        adminId,
      }),
    ]);

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
  });

  it("allows only one winner on simultaneous acceptApplication calls", async () => {
    const app = await prisma.application.create({
      data: {
        fullName: "Concurrent Applicant",
        gender: "MALE",
        mobileNumber: "9988776655",
        email: `${prefix}-app@example.com`,
        age: 27,
        address: "Salem",
        preferredCategory: "VIP Security",
        experience: "3–5 years",
        experienceYears: 4,
        heightCm: 182,
        status: "PENDING",
      },
    });
    createdApplicationIds.push(app.id);

    const results = await Promise.allSettled([
      acceptApplication(app.id, adminId),
      acceptApplication(app.id, adminId),
    ]);

    expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
    expect(results.filter((r) => r.status === "rejected")).toHaveLength(1);
  });
});
