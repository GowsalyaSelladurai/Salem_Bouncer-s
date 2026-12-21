

"use client";

import Link from "next/link";
import { useRef } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
} from "framer-motion";

const features = [
  {
    number: "01",
    title: "PHYSICAL FITNESS",
    description:
      "Physically prepared professionals with strength, stamina and readiness for demanding security responsibilities.",
    icon: "✦",
  },
  {
    number: "02",
    title: "PROFESSIONAL DISCIPLINE",
    description:
      "Responsible, respectful and disciplined team members committed to maintaining professional standards.",
    icon: "◆",
  },
  {
    number: "03",
    title: "TEAM COORDINATION",
    description:
      "A coordinated team approach that supports organized security and smooth event operations.",
    icon: "◈",
  },
  {
    number: "04",
    title: "EVENT EXPERIENCE",
    description:
      "Security support for weddings, VIP appearances, celebrations and different event environments.",
    icon: "✧",
  },
];

export default function TeamStrengthTrust() {
  const sectionRef = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start end", "end start"],
  });

  const backgroundY = useTransform(
    scrollYProgress,
    [0, 1],
    reduceMotion ? [0, 0] : [120, -120]
  );

  return (
    <section
      ref={sectionRef}
      id="strength-trust"
      className="strength-section relative w-full overflow-hidden px-4 py-16 sm:px-6 sm:py-20 lg:px-10 lg:py-24"
    >
      {/* BACKGROUND */}
      <motion.div
        className="strength-bg-motion pointer-events-none absolute inset-0"
        style={{ y: backgroundY }}
      >
        <div className="strength-liquid strength-liquid-one" />
        <div className="strength-liquid strength-liquid-two" />
        <div className="strength-liquid strength-liquid-three" />

        <div className="strength-particles">
          {Array.from({ length: 16 }).map((_, index) => (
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

      <div className="relative z-10 mx-auto w-full max-w-[1500px]">
        {/* SECTION INTRO */}
        <motion.div
          className="mb-10 max-w-3xl"
          initial={reduceMotion ? false : { opacity: 0, x: -35 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8, ease: "easeOut" }}
        >
          <span className="text-xs font-bold uppercase tracking-[4px] text-[#B8860B]">
            Strength · Discipline · Trust
          </span>

          <h2 className="mt-4 text-3xl font-black uppercase leading-tight text-[#111111] sm:text-4xl lg:text-5xl">
            More Than Security.
            <span className="block strength-title-gold">
              A Team You Can Trust.
            </span>
          </h2>

          <p className="mt-5 max-w-2xl text-sm leading-7 text-[#292929]/80 sm:text-base">
            Behind every successful event is a dedicated team. Our
            professionals bring physical readiness, discipline, coordination
            and commitment to every security assignment.
          </p>
        </motion.div>

        {/* MAIN CONTENT */}
        <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-[0.85fr_1.15fr] lg:gap-8">
          {/* LEFT — TEAM IMAGE */}
          <motion.div
            className="strength-image-card group relative mx-auto h-[420px] w-full max-w-[440px] overflow-hidden rounded-2xl border border-[#B8860B]/40 bg-[#292929] min-[400px]:h-[380px] sm:h-[420px] lg:h-[540px] lg:max-w-none"
            initial={reduceMotion ? false : { opacity: 0, x: -45 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.8 }}
          >
            {/* IMAGE */}
            <img
              src="/images/strength-bouncers.png"
              alt="Professional muscular security bouncer"
              className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-105"
            />

            {/* IMAGE OVERLAY */}
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/5" />

            <div className="strength-image-reflection pointer-events-none absolute inset-0" />

            <div className="pointer-events-none absolute inset-0 rounded-2xl border border-[#E6B325]/30 transition-all duration-500 group-hover:border-[#E6B325]/80" />

            {/* IMAGE CONTENT */}
            <motion.div
              className="absolute inset-x-0 bottom-0 p-5 sm:p-7"
              initial={reduceMotion ? false : { opacity: 0, y: 25 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.2 }}
            >
              <span className="inline-block rounded-full border border-[#E6B325]/60 bg-black/60 px-3 py-2 text-[9px] font-bold uppercase tracking-[2px] text-[#E6B325] backdrop-blur-md sm:text-[10px]">
                Our Team · Our Strength
              </span>

              <h3 className="mt-3 text-2xl font-black uppercase leading-tight text-white sm:text-3xl">
                Built With
                <span className="block text-[#E6B325]">
                  Strength & Purpose
                </span>
              </h3>

              <p className="mt-3 max-w-sm text-xs leading-6 text-[#D6D6D6] sm:text-sm sm:leading-7">
                A professional team focused on preparation, teamwork
                and dependable security service.
              </p>
            </motion.div>
          </motion.div>

          {/* RIGHT — FEATURE CARDS */}
          <div className="grid grid-cols-1 gap-4 min-[500px]:grid-cols-2 sm:gap-5 lg:gap-6">
            {features.map((item, index) => (
              <motion.article
                key={item.number}
                className="strength-feature-card group relative flex min-h-[280px] flex-col justify-between overflow-hidden rounded-2xl p-5 sm:min-h-[250px] sm:p-6"
                initial={
                  reduceMotion ? false : { opacity: 0, y: 35 }
                }
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.7,
                  delay: index * 0.1,
                  ease: "easeOut",
                }}
              >
                <div className="strength-card-glow pointer-events-none absolute inset-0" />
                <div className="strength-card-reflection pointer-events-none absolute inset-0" />

                <div className="relative z-10">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-[3px] text-[#B8860B]">
                      {item.number}
                    </span>

                    <span className="strength-feature-icon text-2xl text-[#B8860B] sm:text-3xl">
                      {item.icon}
                    </span>
                  </div>

                  <div className="mb-4 mt-6 h-[2px] w-10 bg-[#E6B325] transition-all duration-500 group-hover:w-16" />

                  <h3 className="text-base font-black uppercase leading-snug text-[#111111] sm:text-lg">
                    {item.title}
                  </h3>

                  <p className="mt-3 text-xs leading-6 text-[#292929]/80 sm:text-sm sm:leading-7">
                    {item.description}
                  </p>
                </div>

                <div className="relative z-10 mt-5 text-[9px] font-bold uppercase tracking-[2px] text-[#B8860B]">
                  Salem Bouncers
                </div>
              </motion.article>
            ))}
          </div>
        </div>

        {/* BOTTOM BRAND MESSAGE */}
        <motion.div
          className="mt-10 flex flex-col items-start justify-between gap-5 border-t border-[#B8860B]/30 pt-7 sm:flex-row sm:items-center"
          initial={reduceMotion ? false : { opacity: 0, y: 25 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.8 }}
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-[3px] text-[#B8860B]">
              Our Commitment
            </span>

            <p className="mt-2 text-base font-semibold text-[#111111] sm:text-lg">
              Professional People. Powerful Presence. Reliable Protection.
            </p>
          </div>

          <Link
            href="/customer/booking"
            className="strength-booking-button inline-flex items-center gap-4 rounded-full border border-[#B8860B] bg-[#E6B325] px-6 py-3.5 text-xs font-black uppercase tracking-[2px] text-[#111111] transition-all duration-300 hover:bg-[#111111] hover:text-[#E6B325]"
          >
            Book Our Team
            <span aria-hidden="true">→</span>
          </Link>
        </motion.div>
      </div>
    </section>
  );
}