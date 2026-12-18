"use client";
 
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { FaWhatsapp } from "react-icons/fa";
import { FiPhone } from "react-icons/fi";
import {
  BUSINESS_PHONE_DISPLAY,
  BUSINESS_PHONE_TEL,
  BUSINESS_WHATSAPP_URL,
} from "@/config/site";

 
const LINKS = [
  ["/customer", "Home"],
  ["/customer/services", "Services"],
  ["/customer/team", "Our Team"],
  ["/customer/applications", "Applications"],
  ["/customer/gallery", "Gallery"],
  ["/customer/about", "About"],
  ["/customer/contact", "Contact"],
  ["/customer/track", "Track Booking"],
];
 
const PHONE_NUMBER = "91YOURNUMBER";
const DISPLAY_PHONE = "+91 YOUR NUMBER";
 
export default function Header() {
  const p = usePathname();
  const [o, setO] = useState(false);
 
  return (
    <header className="sticky top-0 z-30 bg-ink-soft font-header text-white shadow-lg">
      <div className="mx-auto flex h-24 max-w-7xl items-center justify-between px-4">
 
        {/* Salem Bouncers Logo */}
        <Link
          href="/customer"
          onClick={() => setO(false)}
          className="flex shrink-0 items-center gap-3"
        >
          <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-full border-2 border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.4)]">
            <Image
              src="/videos/images/salem-bouncers-logo.png"
              alt="Salem Bouncers Logo"
              fill
              priority
              sizes="80px"
              quality={100}
              className="object-cover"
            />
          </div>
 
          <span className="font-header text-lg font-semibold tracking-tight sm:text-xl">
            Salem <span className="text-brand">Bouncers</span>
          </span>
        </Link>
 
        {/* Mobile Menu */}
        <button
          type="button"
          className="rounded border border-stone-500 px-3 py-2 font-header text-xl font-medium transition hover:border-amber-400 lg:hidden"
          onClick={() => setO(!o)}
          aria-label="Toggle navigation menu"
          aria-expanded={o}
        >
          {o ? "✕" : "☰"}
        </button>
 
        {/* Navigation */}
        <nav
          className={`${
            o ? "flex" : "hidden"
          } absolute left-0 right-0 top-24 flex-col gap-1 border-t border-white/10 bg-ink-soft p-3 lg:static lg:flex lg:flex-row lg:items-center lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0`}
        >
          {LINKS.map(([h, t]) => (
            <Link
              key={h}
              href={h}
              onClick={() => setO(false)}
               className={`whitespace-nowrap rounded px-2.5 py-2 font-header text-sm font-medium transition-colors hover:text-brand ${
                p === h ? "text-brand" : "text-stone-300"
              }`}
            >
              {t}
            </Link>
          ))}
 
          {/* WhatsApp and Phone */}
          <div className="mt-2 flex items-center gap-2 lg:ml-3 lg:mt-0">
 
            <a
              href={`https://wa.me/${PHONE_NUMBER}`}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Chat with Salem Bouncers on WhatsApp"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-green-500/60 text-green-400 transition hover:bg-green-500 hover:text-white hover:shadow-[0_0_15px_rgba(34,197,94,0.5)]"
            >
              <FaWhatsapp size={23} />
            </a>
 
            <a
              href={`tel:+${PHONE_NUMBER}`}
              aria-label="Call Salem Bouncers"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-400/60 text-amber-400 transition hover:bg-amber-400 hover:text-black hover:shadow-[0_0_15px_rgba(245,158,11,0.5)]"
            >
              <FiPhone size={20} />
            </a>
          </div>
           {/* WhatsApp and Phone (rendered only when a valid business phone is configured) */}
          {(BUSINESS_WHATSAPP_URL || BUSINESS_PHONE_TEL) && (
            <div className="mt-2 flex items-center gap-2 lg:ml-3 lg:mt-0">
              {BUSINESS_WHATSAPP_URL && (
                <a
                  href={BUSINESS_WHATSAPP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Chat with Salem Bouncers on WhatsApp (${BUSINESS_PHONE_DISPLAY})`}
                  title={`WhatsApp ${BUSINESS_PHONE_DISPLAY}`}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-green-500/60 text-green-400 transition hover:bg-green-500 hover:text-white hover:shadow-[0_0_15px_rgba(34,197,94,0.5)]"
                >
                  <FaWhatsapp size={23} />
                </a>
              )}

              {BUSINESS_PHONE_TEL && (
                <a
                  href={BUSINESS_PHONE_TEL}
                  aria-label={`Call Salem Bouncers (${BUSINESS_PHONE_DISPLAY})`}
                  title={`Call ${BUSINESS_PHONE_DISPLAY}`}
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-amber-400/60 text-amber-400 transition hover:bg-amber-400 hover:text-black hover:shadow-[0_0_15px_rgba(245,158,11,0.5)]"
                >
                  <FiPhone size={20} />
                </a>
              )}
            </div>
          )}
 
 
          {/* Book Now */}
          <Link
            href="/customer/booking"
            onClick={() => setO(false)}
            className="btn btn-sm mt-2 font-header font-medium lg:ml-2 lg:mt-0"
          >
            Book Now
          </Link>
        </nav>
      </div>
    </header>
  );
}