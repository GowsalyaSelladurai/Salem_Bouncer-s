
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

const LINKS = [
  ["/customer", "Home"],
  ["/customer/services", "Services"],
  ["/customer/team", "Our Team"],
  ["/customer/applications", "Applications"],
  ["/customer/gallery", "Gallery"],
  ["/customer/about", "About"],
  ["/customer/contact", "Contact"],
];

export default function Header() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === "/customer") {
      return pathname === "/customer";
    }

    return pathname === href;
  };

  return (
    <header className="sb-navbar">

      <div className="sb-navbar-inner">

       
        {/* PREMIUM BRAND LOGO */}
    <Link href="/customer" className="sb-brand">

        <span className="sb-brand-main">
            <span className="sb-brand-shield">🛡</span>

        <span className="sb-brand-name">
                  SALEM <span>BOUNCERS</span>
           </span>
               </span>

        <span className="sb-brand-tagline">
                 SECURITY <i /> EVENT MANAGEMENT
          </span>

    </Link>


        {/* DESKTOP CYBER DOCK */}
        <nav className="sb-desktop-nav">

          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              className={`sb-nav-link ${
                isActive(href) ? "active" : ""
              }`}
            >
              {label}
            </Link>
          ))}

        </nav>

        {/* DESKTOP BOOK BUTTON */}
        <Link
          href="/customer/booking"
          className="sb-book-button"
        >
          BOOK NOW <span>↗</span>
        </Link>

        {/* MOBILE MENU BUTTON */}
        <button
          type="button"
          className={`sb-menu-button ${
            menuOpen ? "open" : ""
          }`}
          onClick={() => setMenuOpen(!menuOpen)}
          aria-label="Toggle navigation"
          aria-expanded={menuOpen}
        >
          <span />
          <span />
          <span />
        </button>

      </div>

      {/* MOBILE NAVIGATION */}
      <nav
        className={`sb-mobile-menu ${
          menuOpen ? "show" : ""
        }`}
      >

        {LINKS.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            onClick={() => setMenuOpen(false)}
            className={`sb-mobile-link ${
              isActive(href) ? "active" : ""
            }`}
          >
            {label}

            <span>↗</span>
          </Link>
        ))}

        <Link
          href="/customer/booking"
          className="sb-mobile-book"
          onClick={() => setMenuOpen(false)}
        >
          BOOK YOUR EVENT ↗
        </Link>

      </nav>

    </header>
  );
}
