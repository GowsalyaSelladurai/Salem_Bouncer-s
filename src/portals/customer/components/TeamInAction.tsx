
"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

/* =========================================
   TEAM ACTION - FOUR CAROUSEL CARDS
========================================= */

const actionImages = [
  {
    number: "01",
    title: "VIP PROTECTION",
    category: "PERSONAL SECURITY",
    image:
      "https://activespartans.com/images/bouncer.png",
    description:
      "Professional close protection and dedicated VIP assistance.",
  },
  {
    number: "02",
    title: "WEDDING SECURITY",
    category: "SPECIAL OCCASIONS",
    image:
      "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=1200",
    description:
      "Organized security support for wedding celebrations.",
  },
  {
    number: "03",
    title: "EVENT SECURITY",
    category: "EVENT MANAGEMENT",
    image:
      "https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200",
    description:
      "Professional event entry and guest security management.",
  },
  {
    number: "04",
    title: "CROWD MANAGEMENT",
    category: "TEAM DEPLOYMENT",
    image:
      "https://gauravsecurity.com/img/croud.png",
    description:
      "A coordinated team supporting safe and organized events.",
  },
];

/* =========================================
   TEAM IN ACTION COMPONENT
========================================= */

export default function TeamInAction() {
  const sectionRef = useRef<HTMLElement>(null);
  const carouselRef = useRef<HTMLDivElement>(null);

  const [activeSlide, setActiveSlide] = useState(0);

  const reduceMotion = useReducedMotion();

  /* =========================================
     SECTION SCROLL ANIMATION
  ========================================= */

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const backgroundY = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [0, 0] : [100, -100]
  );

  const featuredY = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [0, 0] : [45, -45]
  );

  const revealTransition = {
    duration: 0.8,
    ease: "easeOut" as const,
  };

  /* =========================================
     CAROUSEL NAVIGATION
  ========================================= */

  const goToSlide = (index: number) => {
    const carousel = carouselRef.current;

    if (!carousel) return;

    const nextIndex = Math.max(
      0,
      Math.min(index, actionImages.length - 1)
    );

    carousel.scrollTo({
      left: nextIndex * carousel.clientWidth,
      behavior: reduceMotion ? "auto" : "smooth",
    });

    setActiveSlide(nextIndex);
  };

  /* =========================================
     UPDATE ACTIVE DOT ON SWIPE / SCROLL
  ========================================= */

  const handleCarouselScroll = () => {
    const carousel = carouselRef.current;

    if (!carousel) return;

    const index = Math.round(
      carousel.scrollLeft / carousel.clientWidth
    );

    setActiveSlide(index);
  };

  return (
    <section
      ref={sectionRef}
      id="team-in-action"
      className="action-section relative w-full overflow-hidden px-4 py-24 sm:px-6 lg:px-10 lg:py-32"
    >
      {/* =====================================
          ANIMATED BACKGROUND
      ===================================== */}

      <motion.div
        className="action-bg-motion pointer-events-none absolute -inset-[110px]"
        style={{ y: backgroundY }}
        aria-hidden="true"
      >
        <div className="action-liquid action-liquid-one" />
        <div className="action-liquid action-liquid-two" />
        <div className="action-liquid action-liquid-three" />

        {/* GOLD PARTICLES */}

        <div className="action-particles">
          {Array.from({ length: 18 }).map((_, index) => (
            <span
              key={index}
              style={{
                left: `${(index * 37) % 100}%`,
                top: `${(index * 53) % 100}%`,
                animationDelay: `${(index % 6) * -1.5}s`,
                animationDuration: `${8 + (index % 5) * 2}s`,
              }}
            />
          ))}
        </div>
      </motion.div>

      <div className="relative z-10 mx-auto w-full max-w-[1800px]">

        {/* =====================================
            SECTION HEADING
        ===================================== */}

        <motion.div
          className="action-reveal mb-14 max-w-3xl"
          initial={{
            opacity: 0,
            x: reduceMotion ? 0 : -50,
          }}
          whileInView={{
            opacity: 1,
            x: 0,
          }}
          transition={revealTransition}
          viewport={{
            once: true,
            amount: 0.25,
          }}
        >
          <span className="text-xs font-bold uppercase tracking-[5px] text-[#B8860B]">
            Professionalism In Action
          </span>

          <h2 className="mt-5 text-4xl font-black uppercase leading-tight text-[#111111] sm:text-5xl lg:text-7xl">
            Ready For

            <span className="block action-title-gold">
              Every Moment.
            </span>
          </h2>

          <p className="mt-6 max-w-2xl text-sm leading-8 text-[#292929]/80 sm:text-base">
            Every event is different. Our professionals bring
            preparation, coordination and a strong sense of
            responsibility to every assignment.
          </p>
        </motion.div>

        {/* =====================================
            FEATURED IMAGE + CAROUSEL
        ===================================== */}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">

          {/* =================================
              LEFT FEATURED TEAM CARD
          ================================= */}

          <motion.article
            className="action-featured group relative min-h-[520px] overflow-hidden rounded-[28px] border border-[#B8860B]/40 bg-[#111111] lg:col-span-7 lg:min-h-[720px]"
            initial={{
              opacity: 0,
              x: reduceMotion ? 0 : -40,
            }}
            whileInView={{
              opacity: 1,
              x: 0,
            }}
            transition={revealTransition}
            viewport={{
              once: true,
              amount: 0.2,
            }}
          >
            {/* FEATURED BOUNCER TEAM IMAGE */}

            <motion.div
              className="absolute inset-[-5%] bg-cover bg-center transition-transform duration-1000 group-hover:scale-105"
              style={{
                backgroundImage:
                  "url('https://gauravsecurity.com/img/croud.png')",
                y: featuredY,
              }}
            />

            {/* DARK IMAGE OVERLAY */}

            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/5" />

            {/* TOP LABEL */}

            <div className="absolute left-7 top-7 z-20">
              <span className="rounded-full border border-[#E6B325]/60 bg-black/50 px-5 py-3 text-[10px] font-bold tracking-[3px] text-[#E6B325] backdrop-blur-xl">
                SALEM BOUNCERS
              </span>
            </div>

            {/* FEATURED CONTENT */}

            <div className="absolute bottom-0 left-0 z-20 p-7 sm:p-10">
              <span className="text-xs font-bold tracking-[5px] text-[#E6B325]">
                OUR PROFESSIONAL TEAM
              </span>

              <h3 className="mt-5 text-4xl font-black uppercase leading-tight text-white sm:text-6xl">
                Strength In

                <span className="block text-[#E6B325]">
                  Every Assignment.
                </span>
              </h3>

              <p className="mt-5 max-w-md text-sm leading-7 text-[#D6D6D6]">
                A dedicated team. A professional approach.
                Security support you can depend on.
              </p>

              <Link
                href="/customer/booking"
                className="mt-7 inline-flex items-center gap-4 border-b border-[#E6B325] pb-3 text-xs font-bold uppercase tracking-[3px] text-[#E6B325] transition-all duration-300 hover:gap-7"
              >
                Book Our Team
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            {/* FEATURED GOLD BORDER */}

            <div className="pointer-events-none absolute inset-0 rounded-[28px] border border-white/10 transition-all duration-500 group-hover:border-[#E6B325]/80" />
          </motion.article>

          {/* =====================================
              RIGHT SIDE - TUNNEL CAROUSEL
          ===================================== */}

          <div className="action-tunnel-carousel relative min-w-0 lg:col-span-5">

            {/* TUNNEL BACKGROUND */}

            <div className="action-tunnel-glow pointer-events-none absolute inset-0" />

            {/* CAROUSEL VIEWPORT */}

            <div
              ref={carouselRef}
              onScroll={handleCarouselScroll}
              className="action-carousel-track relative z-10 flex overflow-x-auto snap-x snap-mandatory"
            >
              {actionImages.map((item, index) => (
                <motion.article
                  key={item.number}
                  className="action-gallery-card group relative h-[520px] min-w-full snap-start overflow-hidden rounded-[25px] border border-[#B8860B]/50 bg-[#111111] lg:h-[720px]"
                  initial={{
                    opacity: 0,
                    y: reduceMotion ? 0 : 30,
                  }}
                  whileInView={{
                    opacity: 1,
                    y: 0,
                  }}
                  transition={{
                    duration: 0.7,
                    delay: reduceMotion ? 0 : index * 0.1,
                  }}
                  viewport={{
                    once: true,
                    amount: 0.2,
                  }}
                >
                  {/* CARD IMAGE */}

                  <div
                    className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 group-hover:scale-105"
                    style={{
                      backgroundImage: `url("${item.image}")`,
                    }}
                  />

                  {/* DARK OVERLAY */}

                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/50 to-black/10" />

                  {/* TOP DETAILS */}

                  <div className="absolute left-6 top-6 z-20">
                    <div className="flex h-11 w-11 items-center justify-center rounded-full border border-[#E6B325] bg-black/60 backdrop-blur-xl">
                      <span className="text-sm font-black text-[#E6B325]">
                        {item.number}
                      </span>
                    </div>

                    <span className="mt-4 inline-block rounded-full border border-[#E6B325]/60 bg-black/60 px-4 py-2 text-[9px] font-bold tracking-[2px] text-white backdrop-blur-xl">
                      {item.category}
                    </span>
                  </div>

                  {/* BOTTOM DETAILS */}

                  <div className="absolute bottom-0 left-0 z-20 w-full p-7 sm:p-9">

                    <div className="mb-5 h-[2px] w-12 bg-[#E6B325] transition-all duration-500 group-hover:w-24" />

                    <h3 className="text-3xl font-black uppercase leading-tight text-white sm:text-4xl">
                      {item.title}
                    </h3>

                    <p className="mt-4 max-w-sm text-sm leading-7 text-white/75">
                      {item.description}
                    </p>

                    <div className="mt-7 flex items-center justify-between border-t border-white/20 pt-5">
                      <span className="text-[10px] font-bold tracking-[3px] text-[#E6B325]">
                        SALEM BOUNCERS
                      </span>

                      <span className="text-2xl text-[#E6B325] transition-transform duration-300 group-hover:translate-x-2">
                        →
                      </span>
                    </div>
                  </div>

                  {/* GOLD BORDER */}

                  <div className="pointer-events-none absolute inset-0 rounded-[25px] border border-white/10 transition-all duration-500 group-hover:border-[#E6B325] group-hover:shadow-[inset_0_0_40px_rgba(230,179,37,0.18)]" />

                  {/* ANIMATED SHINE */}

                  <div className="action-card-shine pointer-events-none absolute inset-0 z-30" />
                </motion.article>
              ))}
            </div>

            {/* =================================
                CAROUSEL CONTROLS
            ================================= */}

            <div className="relative z-20 mt-6 flex items-center justify-between gap-3">

              {/* PREVIOUS / NEXT */}

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => goToSlide(activeSlide - 1)}
                  disabled={activeSlide === 0}
                  aria-label="Previous slide"
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E6B325]/60 bg-black text-xl text-[#E6B325] transition hover:bg-[#E6B325] hover:text-black disabled:cursor-not-allowed disabled:opacity-30"
                >
                  ←
                </button>

                <button
                  type="button"
                  onClick={() => goToSlide(activeSlide + 1)}
                  disabled={activeSlide === actionImages.length - 1}
                  aria-label="Next slide"
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-[#E6B325]/60 bg-black text-xl text-[#E6B325] transition hover:bg-[#E6B325] hover:text-black disabled:cursor-not-allowed disabled:opacity-30"
                >
                  →
                </button>
              </div>

              {/* PAGINATION DOTS */}

              <div className="flex items-center gap-2">
                {actionImages.map((item, index) => (
                  <button
                    key={item.number}
                    type="button"
                    onClick={() => goToSlide(index)}
                    aria-label={`Go to slide ${index + 1}`}
                    aria-current={activeSlide === index ? "true" : undefined}
                    className={`h-2 rounded-full transition-all duration-300 ${
                      activeSlide === index
                        ? "w-9 bg-[#E6B325]"
                        : "w-2 bg-[#B8860B]/50 hover:bg-[#E6B325]"
                    }`}
                  />
                ))}
              </div>

              {/* SLIDE COUNTER */}

              <span className="whitespace-nowrap text-xs font-bold tracking-widest text-[#E6B325]">
                0{activeSlide + 1} / 04
              </span>
            </div>
          </div>
        </div>

        {/* =====================================
            BOTTOM BOOKING CTA
        ===================================== */}

        <motion.div
          className="action-reveal mt-12 flex flex-col justify-between gap-6 border-t border-[#B8860B]/30 pt-8 sm:flex-row sm:items-center"
          initial={{
            opacity: 0,
            y: reduceMotion ? 0 : 35,
          }}
          whileInView={{
            opacity: 1,
            y: 0,
          }}
          transition={revealTransition}
          viewport={{
            once: true,
            amount: 0.3,
          }}
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-[4px] text-[#B8860B]">
              Ready For Your Event?
            </span>

            <p className="mt-3 text-lg font-semibold text-[#111111]">
              Let's make your event safe and well organized.
            </p>
          </div>

          <Link
            href="/customer/booking"
            className="action-booking-button inline-flex items-center justify-center gap-4 rounded-full border border-[#B8860B] bg-[#E6B325] px-7 py-4 text-xs font-black uppercase tracking-[2px] text-[#111111] transition-all duration-300 hover:-translate-y-1 hover:bg-[#B8860B] hover:shadow-[0_10px_35px_rgba(230,179,37,0.25)]"
          >
            Book Our Team
            <span aria-hidden="true">→</span>
          </Link>
        </motion.div>

      </div>
    </section>
  );
}
