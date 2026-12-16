
"use client";

import Image from "next/image";
import Dropdown from "@/components/shared/Dropdown";

export default function Topbar() {
  return (
    <header className="relative z-40 flex min-h-[82px] items-center justify-between overflow-visible border-b border-[#D4A017]/25 bg-[#090909] px-4 py-3 shadow-[0_8px_35px_rgba(0,0,0,0.35)] md:px-8">

      {/* GOLD BACKGROUND GLOW */}
      <div className="pointer-events-none absolute left-1/4 top-0 h-full w-64 bg-[#D4A017]/[0.06] blur-[70px]" />

      {/* LEFT BRANDING */}
      <div className="relative flex items-center gap-3">

        {/* SALEM BOUNCERS LOGO */}
        <div className="relative flex h-[58px] w-[58px] shrink-0 items-center justify-center">
          <Image
            src="/videos/images/salem-bouncers-logo.png"
            alt="Salem Bouncers Logo"
            width={200}
            height={200}
            priority
            className="h-full w-full scale-[1.8]  object-contain drop-shadow-[0_0_12px_rgba(212,160,23,0.35)]"
          />
        </div>

        {/* BRAND NAME */}
        <div>
          <h1 className="text-sm font-extrabold uppercase tracking-[2px] text-white md:text-base">
            Salem <span className="text-[#E6B325]">Bouncers</span>
          </h1>

          <div className="mt-1 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E6B325] shadow-[0_0_8px_#E6B325]" />

            <p className="text-[9px] font-semibold uppercase tracking-[2.5px] text-white/40">
              Admin Control Center
            </p>
          </div>
        </div>
      </div>

      {/* RIGHT ACTIONS */}
      <div className="relative flex items-center gap-2 md:gap-4">

        {/* NOTIFICATIONS */}
        <div className="relative rounded-xl border border-[#D4A017]/25 bg-white/[0.04] p-1 transition-all duration-300 hover:border-[#D4A017]/60 hover:bg-[#D4A017]/10">
          <Dropdown
            label="🔔 3"
            items={[
              {
                label: "New enquiry SB-1044",
                href: "/admin/bookings",
              },
              {
                label: "Quotation viewed SB-1041",
                href: "/admin/bookings",
              },
              {
                label: "Staff clash resolved",
                href: "/admin/availability",
              },
            ]}
          />
        </div>

        {/* ADMIN PROFILE */}
        <div className="flex items-center gap-2 rounded-xl border border-[#D4A017]/25 bg-gradient-to-r from-[#D4A017]/10 to-transparent p-1 transition-all duration-300 hover:border-[#D4A017]/60">

          <div className="hidden h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#E6B325] to-[#8B6508] text-lg font-bold text-black shadow-[0_0_15px_rgba(212,160,23,0.2)] sm:flex">
            A
          </div>

          <Dropdown
            label="👤 Admin"
            items={[
              {
                label: "Dashboard",
                href: "/admin/dashboard",
              },
              {
                label: "Commission settings",
                href: "/admin/finance",
              },
              {
                label: "Logout",
                href: "/admin/login",
              },
            ]}
          />
        </div>
      </div>

      {/* BOTTOM GOLD LINE */}
      <div className="pointer-events-none absolute bottom-0 left-0 h-[1px] w-full bg-gradient-to-r from-transparent via-[#D4A017]/60 to-transparent" />
    </header>
  );
}
