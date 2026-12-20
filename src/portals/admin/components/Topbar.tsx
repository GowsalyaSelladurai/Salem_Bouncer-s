
"use client";

import Image from "next/image";
import Dropdown from "@/components/shared/Dropdown";

interface TopbarProps {
  onMenuToggle: () => void;
}

export default function Topbar({ onMenuToggle }: TopbarProps) {
  return (
    <header className="relative z-40 flex min-h-[82px] items-center justify-between overflow-visible border-b border-[#E9A12A]/30 bg-[#75602F] px-4 py-3 shadow-[0_8px_35px_rgba(0,0,0,0.25)]">

      {/* Background glow */}
      <div className="pointer-events-none absolute left-1/4 top-0 h-full w-64 bg-[#F3C66D]/[0.08] blur-[70px]" />

      {/* CLICKABLE HEADER LOGO */}
      <button
        type="button"
        onClick={onMenuToggle}
        aria-label="Open or close admin sidebar"
        title="Open / Close Menu"
        className="relative flex items-center gap-3 rounded-xl text-left transition-all duration-300 hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F3C66D]"
      >
        <div className="relative flex h-[58px] w-[58px] shrink-0 items-center justify-center">
          <Image
            src="/videos/images/salem-bouncers-logo.png"
            alt="Salem Bouncers Logo"
            width={200}
            height={200}
            priority
            className="h-full w-full scale-[1.8] object-contain drop-shadow-[0_0_12px_rgba(243,198,109,0.35)]"
          />
        </div>

        <div>
          <h1 className="text-sm font-extrabold uppercase tracking-[2px] text-white md:text-base">
            Salem <span className="text-[#F3C66D]">Bouncers</span>
          </h1>

          <div className="mt-1 flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E9A12A] shadow-[0_0_8px_#E9A12A]" />

            <p className="text-[9px] font-semibold uppercase tracking-[2.5px] text-white/70">
              Admin Control Center
            </p>
          </div>
        </div>
      </button>

      {/* RIGHT SIDE ACTIONS */}
      <div className="relative flex items-center gap-2 md:gap-4">

        {/* NOTIFICATIONS */}
        <div className="relative rounded-xl border border-[#F3C66D]/40 bg-[#263B3C]/20 p-1 transition-all duration-300 hover:border-[#F3C66D] hover:bg-[#263B3C]/30">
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
        <div className="flex items-center gap-2 rounded-xl border border-[#F3C66D]/40 bg-[#263B3C]/20 p-1 transition-all duration-300 hover:border-[#F3C66D]">

          <div className="hidden h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-[#F3C66D] to-[#E9A12A] text-lg font-bold text-[#252525] shadow-[0_0_15px_rgba(243,198,109,0.2)] sm:flex">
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

      {/* Bottom gold highlight */}
      <div className="pointer-events-none absolute bottom-0 left-0 h-[1px] w-full bg-gradient-to-r from-transparent via-[#F3C66D]/80 to-transparent" />
    </header>
  );
}
