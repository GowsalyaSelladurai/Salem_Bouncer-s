
"use client";

import Link from "next/link";
import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

const actionImages = [
  {
    number: "01",
    title: "VIP PROTECTION",
    category: "PERSONAL SECURITY",
    image: "/team-action/vip-protection.jpg",
    description: "Professional protection and dedicated VIP assistance.",
  },
  {
    number: "02",
    title: "WEDDING SECURITY",
    category: "SPECIAL OCCASIONS",
    image: "/team-action/wedding-security.jpg",
    description: "Organized security support for memorable celebrations.",
  },
  {
    number: "03",
    title: "EVENT MANAGEMENT",
    category: "EVENT SECURITY",
    image: "/team-action/event-security.jpg",
    description: "Reliable coordination and crowd management at events.",
  },
];

export default function TeamInAction() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  // Background parallax
  const backgroundY = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [0, 0] : [100, -100]
  );

  // Featured image parallax
  const featuredY = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [0, 0] : [45, -45]
  );

  // Gallery image parallax
  const galleryY = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [0, 0] : [25, -25]
  );

  const revealTransition = {
    duration: 0.8,
    ease: "easeOut" as const,
  };

  return (
    <section
      ref={sectionRef}
      id="team-in-action"
      className="action-section relative w-full overflow-hidden px-4 py-24 sm:px-6 lg:px-10 lg:py-32"
    >
      {/* Animated liquid gold and silver background */}
      <motion.div
        className="action-bg-motion pointer-events-none absolute -inset-[110px]"
        style={{ y: backgroundY }}
        aria-hidden="true"
      >
        <div className="action-liquid action-liquid-one" />
        <div className="action-liquid action-liquid-two" />
        <div className="action-liquid action-liquid-three" />

        {/* Floating gold particles */}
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
        {/* Heading */}
        <motion.div
          className="action-reveal mb-14 max-w-3xl"
          initial={{
            opacity: 0,
            x: reduceMotion ? 0 : -50,
          }}
          whileInView={{ opacity: 1, x: 0 }}
          transition={revealTransition}
          viewport={{ once: true, amount: 0.25 }}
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
            Every event is different. Our professionals bring preparation,
            coordination and a strong sense of responsibility to every
            assignment.
          </p>
        </motion.div>

        {/* Image gallery - ORIGINAL GRID PRESERVED */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">

          {/* Featured image */}
          <motion.article
            className="action-reveal action-featured group relative min-h-[480px] overflow-hidden rounded-3xl lg:col-span-6 lg:min-h-[650px]"
            initial={{
              opacity: 0,
              x: reduceMotion ? 0 : -45,
            }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={revealTransition}
            viewport={{ once: true, amount: 0.2 }}
          >
            {/* Featured image with parallax */}
            <motion.div
              className="action-featured-image absolute inset-[-8%] bg-cover bg-center"
              style={{
                backgroundImage: "url('/team-action/team-in-action.jpg')",
                y: featuredY,
              }}
            />

            {/* Dark image overlay */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/45 to-black/10" />

            {/* Reflective light */}
            <div className="action-image-reflection pointer-events-none absolute inset-0" />

            {/* Metallic border */}
            <div className="action-gallery-border pointer-events-none absolute inset-0 rounded-3xl" />

            {/* Image content */}
            <div className="absolute bottom-0 left-0 z-20 p-7 sm:p-10">
              <span className="rounded-full border border-[#E6B325]/60 bg-black/50 px-4 py-2 text-[10px] font-bold uppercase tracking-[3px] text-[#E6B325] backdrop-blur-md">
                Salem Bouncers
              </span>

              <h3 className="mt-6 text-3xl font-black uppercase text-white sm:text-5xl">
                Strength In
                <span className="block text-[#E6B325]">
                  Every Assignment.
                </span>
              </h3>

              <p className="mt-4 max-w-md text-sm leading-7 text-[#D6D6D6]">
                A dedicated team. A professional approach. Security
                support you can depend on.
              </p>
            </div>
          </motion.article>

          {/* Three service images */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-3 lg:col-span-6 lg:grid-cols-1">
            {actionImages.map((item, index) => (
              <motion.article
                key={item.number}
                className="action-reveal action-gallery-card group relative min-h-[260px] overflow-hidden rounded-2xl lg:min-h-0 lg:flex-1"
                initial={{
                  opacity: 0,
                  y: reduceMotion ? 0 : 45,
                }}
                whileInView={{ opacity: 1, y: 0 }}
                transition={{
                  duration: 0.7,
                  delay: reduceMotion ? 0 : index * 0.16,
                  ease: "easeOut",
                }}
                viewport={{ once: true, amount: 0.2 }}
                style={{
                  animationDelay: `${(index + 1) * 160}ms`,
                }}
              >
                {/* Background image with parallax */}
                <motion.div
                  className="action-gallery-image absolute inset-[-8%] bg-cover bg-center"
                  style={{
                    backgroundImage: `url("${item.image}")`,
                    y: galleryY,
                  }}
                />

                {/* Dark image overlay */}
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/10" />

                {/* Reflective surface */}
                <div className="action-image-reflection pointer-events-none absolute inset-0" />

                {/* Metallic border */}
                <div className="action-gallery-border pointer-events-none absolute inset-0 rounded-2xl" />

                <div className="relative z-20 flex h-full flex-col justify-between p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold tracking-[3px] text-[#E6B325]">
                      {item.number}
                    </span>

                    <span className="rounded-full border border-[#E6B325]/50 bg-black/50 px-3 py-2 text-[9px] font-bold tracking-[2px] text-white backdrop-blur-md">
                      {item.category}
                    </span>
                  </div>

                  <div>
                    <div className="mb-3 h-[2px] w-10 bg-[#E6B325] transition-all duration-500 group-hover:w-20" />

                    <h3 className="text-xl font-black uppercase text-white transition-colors duration-300 group-hover:text-[#E6B325]">
                      {item.title}
                    </h3>

                    <p className="mt-2 text-xs leading-6 text-[#D6D6D6]">
                      {item.description}
                    </p>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>

        {/* Bottom CTA */}
        <motion.div
          className="action-reveal mt-12 flex flex-col justify-between gap-6 border-t border-[#B8860B]/30 pt-8 sm:flex-row sm:items-center"
          initial={{
            opacity: 0,
            y: reduceMotion ? 0 : 35,
          }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={revealTransition}
          viewport={{ once: true, amount: 0.3 }}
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
            className="action-booking-button inline-flex items-center justify-center gap-4 rounded-full border border-[#B8860B] bg-[#E6B325] px-7 py-4 text-xs font-black uppercase tracking-[2px] text-[#111111]"
          >
            Book Our Team
            <span aria-hidden="true">→</span>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}
