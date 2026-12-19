
"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import Tabs from "@/components/shared/Tabs";
import { fetchBookingCatalog, peekBookingCatalogCache } from "@/lib/api/booking-client";
import type { PublicPackageItem, PublicServiceItem } from "@/types/booking-api";
import { inr } from "@/utils/format";

const cardImages = [
  "/images/vip-security.jpg",
  "/images/wedding-security.jpg",
  "/images/stage-decoration.jpg",
  "/images/event-security.jpg",
  "/images/welcome-staff.jpg",
  "/images/personal-security.jpg",
];

const cardStyle = `
/* =========================================
   SERVICES PAGE — COMPACT LUXURY DESIGN
========================================= */

.sbx-services-page {
  --scroll-progress: 0%;
  position: relative;
  overflow: clip;
}

/* SCROLL PROGRESS BAR */
.sbx-scroll-progress {
  position: fixed;
  top: 0;
  left: 0;
  z-index: 99999;
  width: var(--scroll-progress);
  height: 3px;
  background: linear-gradient(90deg, #bd9859, #f5e4bd, #bd9859);
  box-shadow: 0 0 12px rgba(189,152,89,.55);
  pointer-events: none;
  transition: width .08s linear;
}

/* SERVICE GRID */
.sbx-services-page .sbx-premium-grid.sbx-luxe-grid {
  display: grid !important;
  grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  gap: 20px !important;
  width: min(1080px, 94%) !important;
  max-width: 1080px !important;
  margin: 28px auto 50px !important;
  padding: 12px 8px 20px !important;
  perspective: 1400px !important;
  align-items: stretch !important;
}

/* SERVICE CARD */
.sbx-services-page .sbx-luxe-card {
  position: relative !important;
  display: flex !important;
  flex-direction: column !important;
  min-width: 0 !important;
  min-height: 315px !important;
  height: auto !important;
  padding: 9px !important;
  overflow: hidden !important;
  isolation: isolate !important;
  border: 1px solid rgba(190,153,88,.38) !important;
  border-radius: 18px !important;
  background: linear-gradient(145deg,#fff 0%,#fbfaf7 55%,#f5f0e6 100%) !important;
  box-shadow: 0 10px 25px rgba(35,45,55,.08), inset 0 1px 0 #fff !important;
  transform-style: preserve-3d !important;
  transform:
    perspective(1000px)
    rotateX(var(--card-rotate-x, 0deg))
    rotateY(var(--card-rotate-y, 0deg))
    translateY(var(--card-lift, 0px)) !important;
  animation: sbx-luxe-motion 6s ease-in-out infinite !important;
  will-change: transform;
  transition:
    transform .25s ease,
    box-shadow .35s ease,
    border-color .35s ease !important;
}

.sbx-services-page .sbx-luxe-card::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  border-radius: inherit;
  background: linear-gradient(135deg,#e9d6ad,#fff 35%,#bd9859 65%,#f8edda);
  opacity: .45;
  pointer-events: none;
}

.sbx-services-page .sbx-luxe-card::after {
  content: "";
  position: absolute;
  top: -120%;
  left: -70%;
  width: 55%;
  height: 300%;
  transform: rotate(28deg);
  background: linear-gradient(90deg,transparent,rgba(255,255,255,.7),transparent);
  pointer-events: none;
  transition: left .9s ease;
}

.sbx-services-page .sbx-luxe-card:hover::after {
  left: 140%;
}

.sbx-services-page .sbx-luxe-card:nth-child(2) { animation-delay: -1s !important; }
.sbx-services-page .sbx-luxe-card:nth-child(3) { animation-delay: -2s !important; }
.sbx-services-page .sbx-luxe-card:nth-child(4) { animation-delay: -3s !important; }
.sbx-services-page .sbx-luxe-card:nth-child(5) { animation-delay: -4s !important; }
.sbx-services-page .sbx-luxe-card:nth-child(6) { animation-delay: -5s !important; }

@keyframes sbx-luxe-motion {
  0%,100% { translate: 0 0; }
  50% { translate: 0 -5px; }
}

.sbx-services-page .sbx-luxe-card:hover {
  --card-lift: -9px;
  border-color: #bd9859 !important;
  box-shadow:
    0 25px 48px rgba(35,45,55,.16),
    0 0 24px rgba(189,152,89,.2) !important;
  z-index: 5 !important;
}

/* CARD BUTTON */
.sbx-services-page .sbx-luxe-card-main {
  display: flex !important;
  flex: 1 !important;
  flex-direction: column !important;
  width: 100% !important;
  min-width: 0 !important;
  padding: 0 !important;
  gap: 9px !important;
  border: 0 !important;
  outline: 0 !important;
  background: transparent !important;
  color: #263440 !important;
  text-align: left !important;
  cursor: pointer !important;
}

/* CARD NUMBER */
.sbx-services-page .sbx-luxe-number {
  position: absolute !important;
  top: 15px !important;
  left: 15px !important;
  z-index: 3 !important;
  display: grid !important;
  place-items: center !important;
  width: 32px !important;
  height: 32px !important;
  border: 1px solid rgba(255,255,255,.8) !important;
  border-radius: 50% !important;
  background: rgba(255,255,255,.94) !important;
  color: #98733d !important;
  font-size: 11px !important;
  font-weight: 800 !important;
  box-shadow: 0 4px 14px rgba(0,0,0,.12) !important;
}

/* CARD IMAGES */
.sbx-services-page .sbx-luxe-image {
  position: relative !important;
  display: block !important;
  width: 100% !important;
  height: 115px !important;
  min-height: 115px !important;
  max-height: 115px !important;
  overflow: hidden !important;
  border-radius: 12px !important;
  background: #f1eee8 !important;
}

.sbx-services-page .sbx-luxe-image img {
  display: block !important;
  width: 100% !important;
  height: 100% !important;
  min-height: 0 !important;
  max-height: 115px !important;
  object-fit: cover !important;
  object-position: center !important;
  transition: transform .7s cubic-bezier(.2,.8,.2,1) !important;
}

.sbx-services-page .sbx-luxe-card:hover .sbx-luxe-image img {
  transform: scale(1.1) !important;
}

.sbx-services-page .sbx-luxe-image::after {
  content: "";
  position: absolute;
  inset: 45% 0 0;
  background: linear-gradient(transparent,rgba(20,25,30,.18));
  pointer-events: none;
}

/* CARD HEADING */
.sbx-services-page .sbx-luxe-heading {
  display: flex !important;
  align-items: center !important;
  gap: 9px !important;
  min-height: 38px !important;
  padding: 0 4px !important;
}

.sbx-services-page .sbx-luxe-icon {
  display: grid !important;
  flex: 0 0 35px !important;
  width: 35px !important;
  height: 35px !important;
  place-items: center !important;
  border: 1px solid #e7d5b2 !important;
  border-radius: 11px !important;
  background: linear-gradient(145deg,#fff,#f5eddf) !important;
  color: #a47d42 !important;
  font-size: 18px !important;
  transition: transform .4s ease, box-shadow .4s ease !important;
}

.sbx-services-page .sbx-luxe-card:hover .sbx-luxe-icon {
  transform: translateY(-4px) rotate(-8deg) scale(1.08);
  box-shadow: 0 8px 18px rgba(189,152,89,.2);
}

.sbx-services-page .sbx-luxe-title {
  display: block !important;
  color: #263440 !important;
  font-size: 15px !important;
  line-height: 1.35 !important;
  font-weight: 800 !important;
  letter-spacing: -.2px !important;
  overflow-wrap: anywhere !important;
}

.sbx-services-page .sbx-luxe-description {
  display: block !important;
  padding: 0 5px 4px !important;
  color: #65717a !important;
  font-size: 12px !important;
  line-height: 1.5 !important;
  font-weight: 450 !important;
  text-align: left !important;
}

/* EXPLORE BUTTON */
.sbx-services-page .sbx-luxe-explore {
  display: flex !important;
  align-items: center !important;
  justify-content: space-between !important;
  width: 100% !important;
  margin-top: 8px !important;
  padding: 10px 12px !important;
  border: 1px solid rgba(189,152,89,.35) !important;
  border-radius: 10px !important;
  background: linear-gradient(100deg,#f8f1e5,#fff) !important;
  color: #8d6935 !important;
  font-size: 10px !important;
  font-weight: 800 !important;
  letter-spacing: .8px !important;
  text-decoration: none !important;
  transition: all .3s ease !important;
}

.sbx-services-page .sbx-luxe-explore:hover {
  background: #bd9859 !important;
  color: #fff !important;
}

/* HERO — EXISTING SIZE PRESERVED */
.sbx-services-page .sbx-services-hero.sbx-new-showcase {
  min-height: 440px !important;
  height: auto !important;
  padding: 30px 5% !important;
  gap: 25px !important;
}

.sbx-services-page .sbx-showcase-content h1 {
  font-size: clamp(38px,4.5vw,62px) !important;
  line-height: 1.06 !important;
}

.sbx-services-page .sbx-showcase-visual {
  min-height: 320px !important;
  height: 320px !important;
}

.sbx-services-page .sbx-showcase-image-wrap {
  width: 270px !important;
  height: 300px !important;
  max-width: 100% !important;
  max-height: 300px !important;
}

.sbx-services-page .sbx-showcase-image {
  display: block !important;
  width: 100% !important;
  height: 100% !important;
  object-fit: cover !important;
  object-position: center !important;
}

.sbx-services-page .sbx-showcase-service-name {
  font-size: clamp(24px,2.8vw,36px) !important;
}

/* =========================================
   CINEMATIC SCROLL REVEAL SYSTEM
========================================= */

.sbx-services-page .sbx-reveal {
  opacity: 0;
  transform: translate3d(0,65px,0) scale(.975);
  filter: blur(7px);
  transition:
    opacity .85s cubic-bezier(.2,.7,.2,1),
    transform 1s cubic-bezier(.16,1,.3,1),
    filter .85s ease;
}

.sbx-services-page .sbx-reveal.is-visible {
  opacity: 1;
  transform: translate3d(0,0,0) scale(1);
  filter: blur(0);
}

/* CARD STAGGER */
.sbx-services-page .sbx-luxe-card.sbx-reveal:nth-child(1) { transition-delay: 0ms; }
.sbx-services-page .sbx-luxe-card.sbx-reveal:nth-child(2) { transition-delay: 100ms; }
.sbx-services-page .sbx-luxe-card.sbx-reveal:nth-child(3) { transition-delay: 200ms; }
.sbx-services-page .sbx-luxe-card.sbx-reveal:nth-child(4) { transition-delay: 300ms; }
.sbx-services-page .sbx-luxe-card.sbx-reveal:nth-child(5) { transition-delay: 400ms; }
.sbx-services-page .sbx-luxe-card.sbx-reveal:nth-child(6) { transition-delay: 500ms; }

/* PRICING CARD INTERACTION */
.sbx-services-page .sbx-pricing-card {
  transition:
    transform .55s cubic-bezier(.2,.8,.2,1),
    box-shadow .55s ease,
    border-color .4s ease;
  transform-style: preserve-3d;
}

.sbx-services-page .sbx-pricing-card:hover {
  transform: translateY(-10px) scale(1.015);
  box-shadow: 0 22px 45px rgba(35,45,55,.13);
  border-color: rgba(189,152,89,.65);
}

.sbx-services-page .sbx-package-row {
  transition: transform .3s ease, background .3s ease;
}

.sbx-services-page .sbx-package-row:hover {
  transform: translateX(7px);
}

/* INTRO / CTA DEPTH */
.sbx-services-page .sbx-services-intro,
.sbx-services-page .sbx-selected-heading {
  transform-style: preserve-3d;
}

.sbx-services-page .sbx-services-cta {
  position: relative;
  isolation: isolate;
  overflow: hidden;
}

.sbx-services-page .sbx-services-cta::before {
  content: "";
  position: absolute;
  z-index: -1;
  width: 340px;
  height: 340px;
  right: -100px;
  top: -160px;
  border-radius: 50%;
  background: radial-gradient(circle,rgba(189,152,89,.2),transparent 70%);
  animation: sbx-cta-orb 8s ease-in-out infinite alternate;
  pointer-events: none;
}

@keyframes sbx-cta-orb {
  from { transform: translate3d(0,0,0) scale(.85); }
  to { transform: translate3d(-80px,100px,0) scale(1.2); }
}

/* HERO AMBIENT MOTION */
.sbx-services-page .sbx-showcase-glow {
  animation: sbx-glow-pulse 7s ease-in-out infinite alternate;
}

@keyframes sbx-glow-pulse {
  from { transform: scale(.92); opacity: .55; }
  to { transform: scale(1.12); opacity: 1; }
}

.sbx-services-page .sbx-showcase-orbit-one {
  animation: sbx-orbit-turn 24s linear infinite;
}

.sbx-services-page .sbx-showcase-orbit-two {
  animation: sbx-orbit-turn 32s linear infinite reverse;
}

@keyframes sbx-orbit-turn {
  to { transform: rotate(360deg); }
}

.sbx-services-page .sbx-showcase-image-wrap {
  animation: sbx-hero-float 6s ease-in-out infinite;
}

@keyframes sbx-hero-float {
  0%,100% { transform: translateY(0); }
  50% { transform: translateY(-12px); }
}

/* TABLET */
@media (max-width: 900px) {
  .sbx-services-page .sbx-premium-grid.sbx-luxe-grid {
    grid-template-columns: repeat(2,minmax(0,1fr)) !important;
    gap: 17px !important;
  }

  .sbx-services-page .sbx-services-hero.sbx-new-showcase {
    min-height: 400px !important;
    padding: 25px 4% !important;
  }

  .sbx-services-page .sbx-showcase-visual {
    min-height: 280px !important;
    height: 280px !important;
  }

  .sbx-services-page .sbx-showcase-image-wrap {
    width: 230px !important;
    height: 260px !important;
  }
}

/* MOBILE */
@media (max-width: 560px) {
  .sbx-services-page .sbx-premium-grid.sbx-luxe-grid {
    grid-template-columns: 1fr !important;
    width: min(390px,92%) !important;
    gap: 17px !important;
  }

  .sbx-services-page .sbx-luxe-card {
    min-height: 320px !important;
  }

  .sbx-services-page .sbx-luxe-image {
    height: 125px !important;
    min-height: 125px !important;
    max-height: 125px !important;
  }

  .sbx-services-page .sbx-luxe-image img {
    max-height: 125px !important;
  }

  .sbx-services-page .sbx-services-hero.sbx-new-showcase {
    min-height: auto !important;
    height: auto !important;
    padding: 25px 20px 30px !important;
  }

  .sbx-services-page .sbx-showcase-visual {
    min-height: 245px !important;
    height: 245px !important;
  }

  .sbx-services-page .sbx-showcase-image-wrap {
    width: 205px !important;
    height: 225px !important;
  }

  .sbx-services-page .sbx-showcase-content h1 {
    font-size: 39px !important;
  }
}

/* ACCESSIBILITY */
@media (prefers-reduced-motion: reduce) {
  .sbx-services-page *,
  .sbx-services-page *::before,
  .sbx-services-page *::after {
    animation-duration: .01ms !important;
    animation-iteration-count: 1 !important;
    scroll-behavior: auto !important;
    transition-duration: .01ms !important;
  }

  .sbx-services-page .sbx-reveal {
    opacity: 1;
    transform: none;
    filter: none;
  }
}
`;

export default function Services() {
  const [i, setI] = useState(0);
  const [services, setServices] = useState<PublicServiceItem[]>([]);
  const [packages, setPackages] = useState<PublicPackageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadServices = useCallback(async (signal?: AbortSignal) => {
    const cached = peekBookingCatalogCache();
    if (cached) {
      setServices(cached.data.services);
      setPackages(cached.data.packages);
      setError(null);
      setLoading(false);
      if (!cached.isStale) return;
    } else {
      setLoading(true);
      setError(null);
    }

    try {
      const catalog = await fetchBookingCatalog(signal, undefined, {
        forceRefresh: Boolean(cached?.isStale),
      });
      if (signal?.aborted) return;
      setServices(catalog.services);
      setPackages(catalog.packages);
      setError(null);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      if (!cached) {
        setError(
          err instanceof Error
            ? err.message
            : "Could not load services. Please try again.",
        );
      }
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadServices(controller.signal);
    return () => controller.abort();
  }, [loadServices]);

  const s = services[i] ?? services[0];

  useEffect(() => {
    const page = document.querySelector<HTMLElement>(".sbx-services-page");
    if (!page) return;

    const revealElements = page.querySelectorAll(".sbx-reveal");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.08,
        rootMargin: "0px 0px -45px 0px",
      }
    );

    revealElements.forEach((element) => observer.observe(element));

    /* SCROLL PROGRESS */
    let ticking = false;

    const updateProgress = () => {
      if (ticking) return;

      ticking = true;

      window.requestAnimationFrame(() => {
        const scrollTop = window.scrollY;
        const scrollHeight =
          document.documentElement.scrollHeight - window.innerHeight;

        const progress =
          scrollHeight > 0
            ? Math.min(100, Math.max(0, (scrollTop / scrollHeight) * 100))
            : 0;

        page.style.setProperty("--scroll-progress", `${progress}%`);
        ticking = false;
      });
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress);

    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [loading, services.length]);

  if (loading) {
    return (
      <main className="sbx-services-page sbx-premium-page flex min-h-[60vh] items-center justify-center px-4 py-20 text-center">
        <style>{cardStyle}</style>
        <p className="text-sm font-semibold text-[#292929]">Loading services…</p>
      </main>
    );
  }

  if (error) {
    return (
      <main className="sbx-services-page sbx-premium-page flex min-h-[60vh] flex-col items-center justify-center px-4 py-20 text-center">
        <style>{cardStyle}</style>
        <h2 className="text-xl font-bold text-[#111111]">Unable to Load Services</h2>
        <p className="mt-2 text-sm text-[#292929]/75">{error}</p>
        <button
          type="button"
          onClick={() => void loadServices()}
          className="mt-5 rounded-lg bg-[#E6B325] px-5 py-3 text-xs font-bold uppercase text-[#111111] transition hover:bg-[#B8860B]"
        >
          Retry
        </button>
      </main>
    );
  }

  if (!s) {
    return (
      <main className="sbx-services-page sbx-premium-page flex min-h-[60vh] flex-col items-center justify-center px-4 py-20 text-center">
        <style>{cardStyle}</style>
        <h2 className="text-xl font-bold text-[#111111]">No Active Services Available</h2>
        <p className="mt-2 text-sm text-[#292929]/75">
          Please check back soon or contact us for custom security arrangements.
        </p>
      </main>
    );
  }

  return (
    <main className="sbx-services-page sbx-premium-page">
      <style>{cardStyle}</style>

      <div className="sbx-scroll-progress" aria-hidden="true" />
      <div className="sbx-live-background" aria-hidden="true">
  <div className="sbx-bg-glow sbx-bg-glow-one" />
  <div className="sbx-bg-glow sbx-bg-glow-two" />
  <div className="sbx-bg-wave sbx-bg-wave-one" />
  <div className="sbx-bg-wave sbx-bg-wave-two" />

  <div className="sbx-bg-orbit sbx-bg-orbit-one">
    <span />
  </div>
  <div className="sbx-bg-orbit sbx-bg-orbit-two">
    <span />
  </div>

  <div className="sbx-bg-sphere sbx-bg-sphere-one" />
  <div className="sbx-bg-sphere sbx-bg-sphere-two" />
  <div className="sbx-bg-sphere sbx-bg-sphere-three" />

  <div className="sbx-bg-particles">
    {Array.from({ length: 22 }).map((_, index) => (
      <i key={index} style={{ "--particle-index": index } as React.CSSProperties} />
    ))}
  </div>
</div>

      {/* PREMIUM HERO */}
      <section className="sbx-services-hero sbx-new-showcase">
        <div className="sbx-showcase-glow" />

        <div className="sbx-showcase-content">
          <span className="sbx-services-eyebrow">
            SALEM BOUNCERS · PREMIUM EVENT SERVICES
          </span>

          <h1>
            EXPERIENCE
            <br />
            <span>EXCELLENCE.</span>
          </h1>

          <p className="sbx-hero-description">
            Professional security and event management
            services, designed around your event needs.
          </p>

          <label
            className="sbx-showcase-label"
            htmlFor="service-showcase-select"
          >
            EXPLORE OUR SERVICES
          </label>

          <div className="sbx-showcase-dropdown">
            <select
              id="service-showcase-select"
              value={i}
              onChange={(event) => setI(Number(event.target.value))}
            >
              {services.map((service, index) => (
                <option key={service.id} value={index}>
                  {service.name}
                </option>
              ))}
            </select>

            <span className="sbx-dropdown-arrow">⌄</span>
          </div>

          <div className="sbx-selected-preview" key={i}>
            <span className="sbx-preview-line" />

            <h2 className="sbx-showcase-service-name">{s.name}</h2>

            <p className="sbx-showcase-description">{s.description}</p>
          </div>

          <Link
            href={`/customer/booking?service=${encodeURIComponent(s.slug)}`}
            className="sbx-gold-button"
          >
            BOOK OUR SERVICES <span>→</span>
          </Link>
        </div>

        <div className="sbx-showcase-visual">
          <div className="sbx-showcase-orbit sbx-showcase-orbit-one" />
          <div className="sbx-showcase-orbit sbx-showcase-orbit-two" />

          <div className="sbx-showcase-image-wrap" key={i}>
            <img
              src={cardImages[i % cardImages.length]}
              alt={s.name}
              className="sbx-showcase-image"
            />
          </div>

          <div className="sbx-showcase-floating-label">
            <span>0{i + 1}</span>
            <strong>{s.name}</strong>
            <small>SALEM BOUNCERS</small>
          </div>
        </div>
      </section>

      {/* INTRO */}
      <section className="sbx-services-intro sbx-reveal">
        <span className="sbx-section-label">WHAT WE OFFER</span>

        <h2>
          OUR PREMIUM <span>SERVICES</span>
        </h2>

        <p>
          Reliable professionals and tailored support for
          weddings, corporate events and special occasions.
        </p>
      </section>

      {/* SERVICE CARDS */}
      <section className="sbx-services-grid sbx-premium-grid sbx-luxe-grid">
        {services.map((service, index) => (
          <article
            key={service.id}
            className={`sbx-luxe-card sbx-reveal ${
              i === index ? "sbx-service-active" : ""
            }`}
            onMouseMove={(event) => {
              if (window.matchMedia("(hover: none)").matches) return;

              const rect = event.currentTarget.getBoundingClientRect();
              const x = (event.clientX - rect.left) / rect.width;
              const y = (event.clientY - rect.top) / rect.height;

              const rotateY = (x - 0.5) * 14;
              const rotateX = (0.5 - y) * 14;

              event.currentTarget.style.setProperty(
                "--card-rotate-x",
                `${rotateX}deg`
              );

              event.currentTarget.style.setProperty(
                "--card-rotate-y",
                `${rotateY}deg`
              );
            }}
            onMouseLeave={(event) => {
              event.currentTarget.style.setProperty(
                "--card-rotate-x",
                "0deg"
              );
              event.currentTarget.style.setProperty(
                "--card-rotate-y",
                "0deg"
              );
            }}
          >
            <span className="sbx-luxe-number">0{index + 1}</span>

            <button
              type="button"
              className="sbx-luxe-card-main"
              onClick={() => setI(index)}
              aria-pressed={i === index}
            >
              <span className="sbx-luxe-image">
                <img
                  src={cardImages[index % cardImages.length]}
                  alt={service.name}
                  loading={index < 3 ? "eager" : "lazy"}
                />
              </span>

              <span className="sbx-luxe-heading">
                <span className="sbx-luxe-icon">{service.icon}</span>

                <span className="sbx-luxe-title">{service.name}</span>
              </span>

              <span className="sbx-luxe-description">{service.description}</span>
            </button>

            <Link
              href={`/customer/booking?service=${encodeURIComponent(service.slug)}`}
              className="sbx-luxe-explore"
            >
              EXPLORE SERVICE <span>→</span>
            </Link>
          </article>
        ))}
      </section>

      {/* SELECTED SERVICE DETAILS */}
      <section className="sbx-selected-service sbx-reveal">
        <div className="sbx-selected-heading">
          <span className="sbx-section-label">SERVICE DETAILS</span>

          <h2>{s.name}</h2>
          <p>{s.description}</p>
        </div>

        <div className="sbx-service-tabs">
          <Tabs
            tabs={services.map((x) => `${x.icon} ${x.name}`)}
            active={i}
            onChange={setI}
          />
        </div>

        {/* PRICING */}
        <div className="sbx-pricing-grid">
          <article className="sbx-pricing-card sbx-reveal">
            <span className="sbx-pricing-number">01</span>
            <span className="sbx-pricing-tag">FLEXIBLE MODEL</span>

            <h3>Consultancy</h3>

            <p>
              Staff are arranged through us and a configured
              percentage of their earnings goes to the owner.
              Final process and percentage to be confirmed by the client.
            </p>

            <ul>
              <li>Professional staff arrangement</li>
              <li>Flexible consultancy model</li>
              <li>Percentage configurable by admin</li>
              <li>Final terms confirmed with client</li>
            </ul>

            <Link
              href={`/customer/booking?service=${encodeURIComponent(s.slug)}`}
              className="sbx-pricing-link"
            >
              ENQUIRE NOW →
            </Link>
          </article>

          <article className="sbx-pricing-card sbx-pricing-featured sbx-reveal">
            <span className="sbx-pricing-number">02</span>
            <span className="sbx-pricing-tag">SERVICE PACKAGES</span>

            <h3>Packages</h3>

            <p>
              Choose a package according to your event type
              and service requirements.
            </p>

            <div className="sbx-package-list">
              {packages.length > 0 ? (
                packages.map((packageItem) => (
                  <div className="sbx-package-row" key={packageItem.id}>
                    <div>
                      <strong>{packageItem.name}</strong>
                      <small>
                        {packageItem.includedStaffCount} bouncer
                        {packageItem.includedStaffCount === 1 ? "" : "s"} ·{" "}
                        {packageItem.durationLabel}
                      </small>
                    </div>

                    <span>{inr(packageItem.priceInr)}</span>
                  </div>
                ))
              ) : (
                <p className="text-xs text-stone-500">
                  Custom packages available on booking.
                </p>
              )}
            </div>

            <Link href="/customer/booking" className="sbx-pricing-link">
              CHOOSE PACKAGE →
            </Link>
          </article>
        </div>
      </section>

      {/* FINAL CTA */}
      <section className="sbx-services-cta sbx-reveal">
        <span className="sbx-section-label">PLAN YOUR NEXT EVENT</span>

        <h2>
          LET'S MAKE YOUR EVENT
          <span> EXTRAORDINARY.</span>
        </h2>

        <p>
          Tell us about your event. Our team will help you
          find the right service for your requirements.
        </p>

        <Link href="/customer/booking" className="sbx-gold-button">
          START YOUR BOOKING <span>→</span>
        </Link>
      </section>
    </main>
  );
}