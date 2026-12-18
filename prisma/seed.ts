/**
 * Development seed script for Services, StaffProfiles, and ServicePackages.
 * Uses sample/placeholder development values clearly separated from production business pricing.
 * Run manually in development: `npx prisma db seed` (or `node --experimental-strip-types prisma/seed.ts`).
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const SEED_SERVICES = [
  {
    slug: "celebrity-vip-bouncers",
    name: "Celebrity & VIP Bouncers",
    icon: "⭐",
    description: "Close protection and crowd control for high-profile guests and appearances.",
    sortOrder: 1,
  },
  {
    slug: "wedding-events",
    name: "Wedding Events",
    icon: "💍",
    description: "Complete wedding event management with trained, well-presented staff.",
    sortOrder: 2,
  },
  {
    slug: "stage-decoration",
    name: "Stage Decoration",
    icon: "🎭",
    description: "Custom stage, entrance and backdrop designs for every occasion.",
    sortOrder: 3,
  },
  {
    slug: "welcome-girls",
    name: "Welcome Girls",
    icon: "💐",
    description: "Courteous hosts to greet and guide your guests.",
    sortOrder: 4,
  },
  {
    slug: "lady-bouncers",
    name: "Lady Bouncers",
    icon: "🛡️",
    description: "Female security staff for women-focused events and venues.",
    sortOrder: 5,
  },
  {
    slug: "pso",
    name: "PSO",
    icon: "🎖️",
    description: "Personal security officers for individuals and families.",
    sortOrder: 6,
  },
];

const SEED_STAFF = [
  {
    code: "staff-arjun-k",
    displayName: "Arjun K.",
    serviceCategory: "Celebrity & VIP Bouncers",
    gender: "Male",
    heightCm: 182,
    weightKg: 88,
    experienceYears: 6,
    specialization: "Close protection",
    languages: "Tamil, English, Hindi",
    location: "Salem",
    consultancyPriceInr: 4500,
    isAvailableForConsultancy: true,
  },
  {
    code: "staff-vikram-s",
    displayName: "Vikram S.",
    serviceCategory: "Celebrity & VIP Bouncers",
    gender: "Male",
    heightCm: 188,
    weightKg: 96,
    experienceYears: 9,
    specialization: "Crowd control",
    languages: "Tamil, English",
    location: "Erode",
    consultancyPriceInr: 5500,
    isAvailableForConsultancy: true,
  },
  {
    code: "staff-priya-r",
    displayName: "Priya R.",
    serviceCategory: "Lady Bouncers",
    gender: "Female",
    heightCm: 170,
    weightKg: 64,
    experienceYears: 4,
    specialization: "Women-event security",
    languages: "Tamil, English",
    location: "Salem",
    consultancyPriceInr: 3500,
    isAvailableForConsultancy: true,
  },
  {
    code: "staff-divya-m",
    displayName: "Divya M.",
    serviceCategory: "Welcome Girls",
    gender: "Female",
    heightCm: 165,
    weightKg: 55,
    experienceYears: 3,
    specialization: "Guest reception",
    languages: "Tamil, English, Telugu",
    location: "Salem",
    consultancyPriceInr: 2500,
    isAvailableForConsultancy: true,
  },
  {
    code: "staff-karthik-p",
    displayName: "Karthik P.",
    serviceCategory: "PSO",
    gender: "Male",
    heightCm: 178,
    weightKg: 82,
    experienceYears: 8,
    specialization: "Personal protection",
    languages: "Tamil, English",
    location: "Namakkal",
    consultancyPriceInr: 5000,
    isAvailableForConsultancy: true,
  },
  {
    code: "staff-sandhya-l",
    displayName: "Sandhya L.",
    serviceCategory: "Lady Bouncers",
    gender: "Female",
    heightCm: 172,
    weightKg: 66,
    experienceYears: 5,
    specialization: "VIP escort",
    languages: "Tamil, Kannada",
    location: "Salem",
    consultancyPriceInr: 3800,
    isAvailableForConsultancy: true,
  },
];

const SEED_PACKAGES = [
  {
    code: "pkg-silver",
    name: "Silver",
    description: "1 trained bouncer for compact events and private gatherings.",
    priceInr: 4000,
    includedStaffCount: 1,
    durationLabel: "Up to 4 hours",
    conditions: "Additional hours quoted separately based on venue and schedule.",
    sortOrder: 1,
    serviceSlugs: ["celebrity-vip-bouncers"],
  },
  {
    code: "pkg-gold",
    name: "Gold",
    description: "3 trained bouncers for weddings, receptions, and mid-size venues.",
    priceInr: 12000,
    includedStaffCount: 3,
    durationLabel: "Up to 6 hours",
    conditions: "Includes entry management and VIP escort.",
    sortOrder: 2,
    serviceSlugs: ["wedding-events", "celebrity-vip-bouncers"],
  },
  {
    code: "pkg-platinum",
    name: "Platinum",
    description: "6 staff including bouncers, welcome hosts, and stage coordination.",
    priceInr: 35000,
    includedStaffCount: 6,
    durationLabel: "Full day",
    conditions: "Custom venue briefing included before the event.",
    sortOrder: 3,
    serviceSlugs: ["wedding-events", "stage-decoration", "welcome-girls", "celebrity-vip-bouncers"],
  },
];

async function main() {
  const serviceIdBySlug = new Map<string, string>();
  for (const s of SEED_SERVICES) {
    const row = await prisma.service.upsert({
      where: { slug: s.slug },
      update: { name: s.name, icon: s.icon, description: s.description, sortOrder: s.sortOrder, isActive: true },
      create: s,
    });
    serviceIdBySlug.set(row.slug, row.id);
  }

  for (const st of SEED_STAFF) {
    await prisma.staffProfile.upsert({
      where: { code: st.code },
      update: st,
      create: st,
    });
  }

  for (const pkg of SEED_PACKAGES) {
    const { serviceSlugs, ...data } = pkg;
    const row = await prisma.servicePackage.upsert({
      where: { code: pkg.code },
      update: data,
      create: data,
    });

    for (const slug of serviceSlugs) {
      const serviceId = serviceIdBySlug.get(slug);
      if (serviceId) {
        await prisma.packageIncludedService.upsert({
          where: { packageId_serviceId: { packageId: row.id, serviceId } },
          update: {},
          create: { packageId: row.id, serviceId },
        });
      }
    }
  }
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
