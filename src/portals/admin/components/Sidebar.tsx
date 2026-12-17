
"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useApplications } from "@/context/ApplicationsContext";

const NAV = [
  { href: "dashboard", title: "Dashboard", icon: "◈" },
  { href: "bookings", title: "Bookings", icon: "▤" },
  { href: "staff", title: "Staff", icon: "♙" },
  { href: "hire", title: "Hire", icon: "✥" },
  { href: "availability", title: "Availability", icon: "▦" },
  { href: "services", title: "Services", icon: "✧" },
  { href: "gallery", title: "Gallery", icon: "✦" },
  { href: "customers", title: "Customers", icon: "♧" },
  { href: "finance", title: "Commission & Pay", icon: "₹" },
  { href: "reports", title: "Reports", icon: "◫" },
];

interface SidebarProps {
  open: boolean;
  onToggle: () => void;
}

export default function Sidebar({ open, onToggle }: SidebarProps) {
  const pathname = usePathname();
  const { pendingCount } = useApplications();

  const [isAtTop, setIsAtTop] = useState(true);

  // SHOW FLOATING LOGO ONLY AT THE TOP
  useEffect(() => {
    const handleScroll = () => {
      setIsAtTop(window.scrollY <= 5);
    };

    handleScroll();

    window.addEventListener("scroll", handleScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  return (
    <>
      {/* MOBILE BACKDROP */}
      <div
        onClick={onToggle}
        className={`fixed inset-0 z-[100] bg-black/70 backdrop-blur-sm transition-opacity duration-500 md:hidden ${
          open
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      {/* SIDEBAR */}
      <aside
        className={`fixed left-0 top-0 z-[110] flex h-screen w-[285px] flex-col overflow-hidden border-r border-[#D4A017]/30 bg-[#090909] text-white shadow-[10px_0_60px_rgba(0,0,0,0.7)] transition-transform duration-500 ease-in-out sm:w-[310px] ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* BACKGROUND GLOW */}
        <div className="pointer-events-none absolute -left-32 top-20 h-64 w-64 rounded-full bg-[#B8860B]/10 blur-[100px]" />

        <div className="pointer-events-none absolute -bottom-20 -right-20 h-64 w-64 rounded-full bg-[#D4A017]/10 blur-[100px]" />

        {/* SIDEBAR HEADER */}
        <div className="relative shrink-0 border-b border-[#D4A017]/20 px-6 pb-7 pt-6">
          <div className="mb-7 flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-[4px] text-[#C99700]">
              Administration
            </span>

            <button
              onClick={onToggle}
              aria-label="Close sidebar"
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#D4A017]/30 text-xl text-[#E6B325] transition-all hover:bg-[#D4A017]/15"
            >
              ×
            </button>
          </div>

          {/* SIDEBAR BRANDING */}
          <button
            type="button"
            onClick={onToggle}
            aria-label="Toggle Salem Bouncers sidebar"
            className="group flex w-full items-center gap-4 text-left"
          >
            <div className="relative flex h-[115px] w-[115px] shrink-0 items-center justify-center">
              <Image
                src="/videos/images/salem-bouncers-logo.png"
                alt="Salem Bouncers"
                width={115}
                height={115}
                priority
                className="relative z-10 h-full w-full scale-110 object-contain drop-shadow-[0_0_16px_rgba(212,160,23,0.7)] transition-transform duration-300 group-hover:scale-125"
              />
            </div>

            <div>
              <h2 className="font-display text-xl font-bold uppercase tracking-[1.5px]">
                SALEM
                <span className="block text-[#E6B325]">
                  BOUNCERS
                </span>
              </h2>

              <p className="mt-1 text-[8px] uppercase tracking-[2px] text-white/40">
                Admin Control Panel
              </p>
            </div>
          </button>

          <p className="mt-4 text-center text-[9px] font-semibold uppercase tracking-[2px] text-[#C99700]/70">
            Tap logo to close navigation
          </p>
        </div>

        {/* NAVIGATION */}
        <div className="admin-sidebar-scroll relative min-h-0 flex-1 overflow-y-auto px-5 py-7">
          <p className="mb-5 px-3 text-[9px] font-bold uppercase tracking-[3px] text-[#C99700]/70">
            Main Navigation
          </p>

          <div className="flex flex-col gap-2">
            {NAV.map((item) => {
              const active =
                pathname === `/admin/${item.href}` ||
                pathname.startsWith(`/admin/${item.href}/`);

              return (
                <Link
                  key={item.href}
                  href={`/admin/${item.href}`}
                  className={`group relative flex items-center justify-between overflow-hidden rounded-lg border px-4 py-[14px] transition-all duration-300 ${
                    active
                      ? "border-[#D4A017]/40 bg-gradient-to-r from-[#B8860B]/25 to-[#D4A017]/5 text-[#FFD76A] shadow-[inset_3px_0_0_#E6B325,0_0_20px_rgba(212,160,23,0.06)]"
                      : "border-transparent text-white/60 hover:border-[#D4A017]/20 hover:bg-[#D4A017]/10 hover:text-[#FFD76A]"
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <span
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-xl transition-all duration-300 ${
                        active
                          ? "bg-[#D4A017]/15 text-[#FFD76A]"
                          : "text-[#C99700] group-hover:scale-110 group-hover:text-[#FFD76A]"
                      }`}
                    >
                      {item.icon}
                    </span>

                    <span className="text-[12px] font-semibold tracking-[0.8px]">
                      {item.title}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {item.href === "hire" && pendingCount > 0 && (
                      <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white shadow-[0_0_10px_rgba(239,68,68,0.4)]">
                        {pendingCount}
                      </span>
                    )}

                    {active && (
                      <span className="h-1.5 w-1.5 rounded-full bg-[#FFD76A] shadow-[0_0_10px_#FFD76A]" />
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        </div>

        {/* FOOTER */}
        <div className="relative shrink-0 border-t border-[#D4A017]/20 p-5">
          <div className="mb-4 flex items-center gap-3 rounded-lg border border-[#D4A017]/15 bg-white/[0.03] p-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full border border-[#D4A017]/40 bg-[#D4A017]/10 text-lg text-[#E6B325]">
              ♛
            </div>

            <div>
              <p className="text-[11px] font-bold tracking-wider text-white">
                Administrator
              </p>

              <p className="mt-1 text-[9px] uppercase tracking-widest text-[#C99700]">
                Management Access
              </p>
            </div>

            <span className="ml-auto h-2 w-2 rounded-full bg-green-500 shadow-[0_0_8px_#22c55e]" />
          </div>

          <Link
            href="/admin/login"
            className="group flex items-center gap-4 rounded-lg border border-transparent px-4 py-3 text-white/50 transition-all duration-300 hover:border-red-500/20 hover:bg-red-500/10 hover:text-red-400"
          >
            <span className="text-xl">⎋</span>

            <span className="text-[11px] font-bold uppercase tracking-[1.5px]">
              Logout
            </span>
          </Link>

          <p className="mt-4 text-center text-[8px] tracking-[2px] text-white/20">
            © SALEM BOUNCERS
          </p>
        </div>
      </aside>

      {/* FLOATING LOGO - USE THE HEADER/BANNER GAP */}
      {!open && isAtTop && (
        <div className="fixed left-5 top-[80px] z-[30] flex h-[64px] items-center gap-3">
          {/* LARGE CLICKABLE LOGO */}
          <button
            type="button"
            onClick={onToggle}
            aria-label="Open Salem Bouncers menu"
            aria-expanded={false}
            className="flex h-[64px] w-[82px] shrink-0 items-center justify-center bg-transparent p-0 transition-transform duration-300 hover:scale-105"
          >
            <Image
              src="/videos/images/salem-bouncers-logo.png"
              alt="Salem Bouncers"
              width={140}
              height={140}
              priority
              className="h-full w-full scale-110 object-contain"
            />
          </button>

          {/* GUIDELINE TO THE RIGHT */}
          <div className="flex flex-col justify-center gap-1">
            <p className="whitespace-nowrap text-[11px] font-extrabold uppercase tracking-[2px] text-[#D4A017] drop-shadow-[0_0_6px_rgba(212,160,23,0.4)]">
              Tap to Open Menu
            </p>

            <p className="whitespace-nowrap text-[9px] font-semibold uppercase tracking-[1.5px] text-white/60">
              Salem Bouncers
            </p>

            <span className="text-sm leading-none text-[#D4A017]">
              ←
            </span>
          </div>
        </div>
      )}
    </>
  );
}