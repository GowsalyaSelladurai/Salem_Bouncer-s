
"use client";

import dynamic from "next/dynamic";
import { BOOKINGS } from "@/data/mock";
import StatusBadge from "@/portals/admin/components/StatusBadge";

import { useState } from "react";

const HoloCard = dynamic(
  () => import("@/portals/admin/components/HoloCard"),
  {
    loading: () => (
      <div
        aria-hidden="true"
        className="h-full min-h-[195px] rounded-2xl border border-[#e6b325]/25 bg-[#111111]/80"
      />
    ),
  },
);

const PixelCard = dynamic(
  () => import("@/portals/admin/components/PixelCard"),
  {
    loading: () => (
      <div
        aria-hidden="true"
        className="min-h-[82px] rounded-2xl border border-[#e6b325]/20 bg-[#111111]/75"
      />
    ),
  },
);

const GhostFibers = dynamic(
  () => import("@/portals/admin/components/GhostFibers"),
  { ssr: false },
);

const BookingParticleChart = dynamic(
  () => import("@/portals/admin/components/BookingParticleChart"),
  { ssr: false },
);

const stats = [
  { label: "Total Enquiries", value: 48, change: "+12.5%", icon: "✦", color: "amber" },
  { label: "Pending Requests", value: 9, change: "Needs attention", icon: "◷", color: "orange" },
  { label: "Confirmed Bookings", value: 21, change: "+8.2%", icon: "✓", color: "emerald" },
  { label: "Completed Events", value: 14, change: "This period", icon: "◆", color: "sky" },
  { label: "Cancelled", value: 4, change: "Cancelled requests", icon: "×", color: "rose" },
];

const shortcuts = [
  { title: "Booking Management", description: "Review customer requests", icon: "▤", href: "/admin/bookings" },
  { title: "Staff Management", description: "Manage your security team", icon: "♙", href: "/admin/staff" },
  { title: "Availability", description: "Manage staff schedules", icon: "◷", href: "/admin/availability" },
  { title: "Finance & Reports", description: "View financial information", icon: "₹", href: "/admin/finance" },
];

/* =========================================================
   LUXURY 3D GOLDEN COMMAND MATRIX
========================================================= */

function HeroCommandGrid() {
  const nodes = [
    { x: 8, y: 28 },
    { x: 20, y: 52 },
    { x: 32, y: 20 },
    { x: 43, y: 42 },
    { x: 56, y: 17 },
    { x: 69, y: 38 },
    { x: 82, y: 19 },
    { x: 94, y: 48 },
    { x: 15, y: 82 },
    { x: 38, y: 76 },
    { x: 62, y: 80 },
    { x: 86, y: 76 },
  ];

  const connections = [
    [0, 1], [0, 2], [1, 3], [1, 8], [2, 3],
    [2, 4], [3, 4], [3, 5], [3, 9], [4, 5],
    [4, 6], [5, 6], [5, 10], [6, 7], [6, 11],
    [7, 11], [8, 9], [9, 10], [10, 11],
  ];

  return (
    <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
      <style jsx>{`
        .matrix-floor {
          position: absolute;
          inset: -35% -20% -75%;
          transform: perspective(650px) rotateX(62deg) scale(1.35);
          transform-origin: center center;
          background-image:
            linear-gradient(rgba(255,184,0,.24) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,184,0,.24) 1px, transparent 1px);
          background-size: 48px 48px;
          animation: matrix-drift 12s linear infinite;
          mask-image: linear-gradient(to bottom, transparent, black 25%, black 75%, transparent);
          -webkit-mask-image: linear-gradient(to bottom, transparent, black 25%, black 75%, transparent);
        }

        .matrix-floor-secondary {
          position: absolute;
          inset: -45% -20% -70%;
          transform: perspective(750px) rotateX(62deg) scale(1.5);
          background-image:
            linear-gradient(rgba(255,227,160,.09) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,227,160,.09) 1px, transparent 1px);
          background-size: 96px 96px;
          animation: matrix-drift 22s linear infinite reverse;
        }

        .matrix-horizon {
          position: absolute;
          left: 0;
          right: 0;
          top: 57%;
          height: 2px;
          background: linear-gradient(90deg, transparent, #9b6500, #ffe3a0, #ffb800, transparent);
          box-shadow: 0 0 15px #ffb800, 0 0 35px rgba(255,184,0,.55);
          opacity: .7;
          animation: horizon-glow 4s ease-in-out infinite;
        }

        .matrix-horizon::after {
          content: "";
          position: absolute;
          inset: -12px 0;
          background: linear-gradient(90deg, transparent, rgba(255,184,0,.16), transparent);
          filter: blur(12px);
        }

        .matrix-network-line {
          stroke: rgba(255,184,0,.34);
          stroke-width: .65;
          fill: none;
          stroke-dasharray: 3 5;
          animation: network-flow 7s linear infinite;
        }

        .matrix-node {
          position: absolute;
          width: 5px;
          height: 5px;
          border-radius: 50%;
          background: #fff0b5;
          box-shadow: 0 0 7px 2px #ffb800, 0 0 20px rgba(255,184,0,.8);
          animation: node-bright 2.8s ease-in-out infinite;
        }

        .matrix-node::after {
          content: "";
          position: absolute;
          inset: -7px;
          border: 1px solid rgba(255,184,0,.55);
          border-radius: 50%;
          animation: node-ripple 3s ease-out infinite;
        }

        .matrix-laser {
          position: absolute;
          left: -35%;
          width: 170%;
          height: 2px;
          background: linear-gradient(90deg, transparent, rgba(255,184,0,.1), #fff0b5, #ffb800, transparent);
          box-shadow: 0 0 12px 2px rgba(255,184,0,.5);
          animation: laser-sweep 8s ease-in-out infinite;
        }

        .matrix-laser-vertical {
          position: absolute;
          top: -30%;
          bottom: -30%;
          left: 70%;
          width: 2px;
          background: linear-gradient(to bottom, transparent, #ffb800, #fff0b5, transparent);
          box-shadow: 0 0 15px rgba(255,184,0,.65);
          opacity: .6;
          transform: rotate(12deg);
          animation: vertical-laser 11s ease-in-out infinite;
        }

        .radar-ring {
          position: absolute;
          right: 7%;
          top: 50%;
          width: min(48vw, 370px);
          aspect-ratio: 1;
          border: 1px solid rgba(255,184,0,.17);
          border-radius: 50%;
          transform: translateY(-50%);
          box-shadow: inset 0 0 35px rgba(255,184,0,.035), 0 0 35px rgba(255,184,0,.035);
        }

        .radar-ring::before,
        .radar-ring::after {
          content: "";
          position: absolute;
          border: 1px solid rgba(255,184,0,.15);
          border-radius: 50%;
          inset: 12%;
        }

        .radar-ring::after {
          inset: 25%;
          border-color: rgba(255,227,160,.2);
        }

        .radar-sweep {
          position: absolute;
          inset: 0;
          border-radius: 50%;
          background: conic-gradient(
            from 0deg,
            transparent 0deg,
            transparent 285deg,
            rgba(255,184,0,.02) 310deg,
            rgba(255,184,0,.24) 355deg,
            transparent 360deg
          );
          animation: radar-rotate 9s linear infinite;
        }

        .radar-crosshair {
          position: absolute;
          inset: 50% 0 auto;
          height: 1px;
          background: rgba(255,184,0,.13);
        }

        .radar-crosshair.vertical {
          inset: 0 auto 0 50%;
          width: 1px;
          height: auto;
        }

        .matrix-spark {
          position: absolute;
          width: 3px;
          height: 3px;
          border-radius: 50%;
          background: #fff4ca;
          box-shadow: 0 0 10px 3px #ffb800;
          animation: spark-flash 3s ease-in-out infinite;
        }

        @keyframes matrix-drift {
          from { background-position: 0 0; }
          to { background-position: 0 96px; }
        }

        @keyframes horizon-glow {
          0%, 100% { opacity: .35; filter: brightness(.8); }
          50% { opacity: .95; filter: brightness(1.6); }
        }

        @keyframes network-flow {
          to { stroke-dashoffset: -32; }
        }

        @keyframes node-bright {
          0%, 100% { opacity: .35; transform: scale(.7); }
          50% { opacity: 1; transform: scale(1.35); }
        }

        @keyframes node-ripple {
          0% { opacity: .8; transform: scale(.5); }
          100% { opacity: 0; transform: scale(2.6); }
        }

        @keyframes laser-sweep {
          0% { top: 8%; opacity: 0; }
          15% { opacity: .85; }
          85% { opacity: .7; }
          100% { top: 95%; opacity: 0; }
        }

        @keyframes vertical-laser {
          0% { left: 30%; opacity: 0; }
          20% { opacity: .75; }
          80% { opacity: .65; }
          100% { left: 95%; opacity: 0; }
        }

        @keyframes radar-rotate {
          to { transform: rotate(360deg); }
        }

        @keyframes spark-flash {
          0%, 100% { opacity: .1; transform: scale(.5); }
          45% { opacity: 1; transform: scale(1.8); }
        }

        @media (max-width: 640px) {
          .radar-ring {
            right: -18%;
            width: 75vw;
            opacity: .55;
          }

          .matrix-floor {
            background-size: 36px 36px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .matrix-floor,
          .matrix-floor-secondary,
          .matrix-horizon,
          .matrix-network-line,
          .matrix-node,
          .matrix-node::after,
          .matrix-laser,
          .matrix-laser-vertical,
          .radar-sweep,
          .matrix-spark {
            animation: none !important;
          }
        }
      `}</style>

      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_45%,rgba(255,184,0,0.16),transparent_48%),radial-gradient(ellipse_at_15%_90%,rgba(184,117,0,0.12),transparent_45%)]" />

      <div className="matrix-floor-secondary" />
      <div className="matrix-floor" />
      <div className="matrix-horizon" />

      <svg
        className="absolute inset-0 h-full w-full opacity-90"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        {connections.map(([from, to], index) => (
          <line
            key={index}
            className="matrix-network-line"
            x1={nodes[from].x}
            y1={nodes[from].y}
            x2={nodes[to].x}
            y2={nodes[to].y}
            style={{ animationDelay: `${index * 0.25}s` }}
          />
        ))}
      </svg>

      {nodes.map((node, index) => (
        <span
          key={index}
          className="matrix-node"
          style={{
            left: `${node.x}%`,
            top: `${node.y}%`,
            animationDelay: `${index * 0.3}s`,
          }}
        />
      ))}

      <div className="matrix-laser" />
      <div className="matrix-laser-vertical" />

      {[
        { left: "24%", top: "32%", delay: "0s" },
        { left: "48%", top: "19%", delay: "1s" },
        { left: "73%", top: "55%", delay: "1.8s" },
        { left: "88%", top: "30%", delay: "2.4s" },
        { left: "57%", top: "78%", delay: "1.3s" },
      ].map((spark, index) => (
        <span
          key={index}
          className="matrix-spark"
          style={{
            left: spark.left,
            top: spark.top,
            animationDelay: spark.delay,
          }}
        />
      ))}

      <div className="radar-ring">
        <div className="radar-sweep" />
        <div className="radar-crosshair" />
        <div className="radar-crosshair vertical" />
      </div>

      <div
        className="absolute inset-0 opacity-[0.13]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,227,160,.15) 1px,transparent 1px),linear-gradient(90deg,rgba(255,227,160,.15) 1px,transparent 1px)",
          backgroundSize: "90px 90px",
          maskImage: "linear-gradient(90deg,transparent,black 35%,black)",
          WebkitMaskImage: "linear-gradient(90deg,transparent,black 35%,black)",
        }}
      />

      <div className="absolute inset-0 bg-gradient-to-r from-[#101010]/95 via-[#101010]/55 to-[#101010]/15" />
      <div className="absolute inset-0 bg-gradient-to-t from-[#101010]/75 via-transparent to-[#101010]/25" />
    </div>
  );
}

/* =========================================================
   INTERACTIVE GLOW CARD
========================================================= */

function GlowCard({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const [position, setPosition] = useState({ x: 50, y: 50 });

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();

        setPosition({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        });
      }}
      className={`relative overflow-hidden rounded-2xl border border-white/[0.08] bg-[#171717] transition-all duration-300 hover:-translate-y-1 hover:border-[#e6b325]/40 hover:shadow-[0_12px_45px_rgba(230,179,37,0.10)] ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at ${position.x}% ${position.y}%, rgba(230,179,37,0.10), transparent 42%)`,
      }}
    >
      {children}
    </div>
  );
}

/* =========================================================
   HERO SHIELD
========================================================= */

function HeroShield() {
  return (
    <div className="relative mx-auto flex h-[270px] w-[270px] items-center justify-center sm:h-[320px] sm:w-[320px]">
      <div
        className="sb-dash-spin absolute inset-2 rounded-full border border-dashed border-[#e6b325]/25"
      />

      <div
        className="sb-dash-spin-rev absolute inset-7 rounded-full border border-[#e6b325]/15"
      >
        <span className="absolute -top-1 left-1/2 h-2 w-2 rounded-full bg-[#ffe28a] shadow-[0_0_15px_#e6b325]" />
        <span className="absolute bottom-8 right-1 h-1.5 w-1.5 rounded-full bg-[#e6b325] shadow-[0_0_12px_#e6b325]" />
      </div>

      <div
        className="sb-dash-pulse-glow absolute h-48 w-48 rounded-full bg-[#e6b325]/20 blur-[65px] sm:h-60 sm:w-60"
      />

      <div
        className="sb-dash-float-y relative z-10 flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52"
      >
        <svg
          viewBox="0 0 220 240"
          className="h-full w-full overflow-visible drop-shadow-[0_0_25px_rgba(230,179,37,0.25)]"
          fill="none"
        >
          <defs>
            <linearGradient id="shieldGold" x1="30" y1="15" x2="190" y2="220">
              <stop offset="0%" stopColor="#fff2b0" />
              <stop offset="45%" stopColor="#e6b325" />
              <stop offset="100%" stopColor="#8d6616" />
            </linearGradient>

            <linearGradient id="shieldInside" x1="50" y1="35" x2="170" y2="205">
              <stop offset="0%" stopColor="#e6b325" stopOpacity=".18" />
              <stop offset="100%" stopColor="#e6b325" stopOpacity=".015" />
            </linearGradient>

            <filter id="shieldGlow">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          <path
            d="M110 10 L194 43 V105 C194 160 158 202 110 228 C62 202 26 160 26 105 V43 Z"
            fill="url(#shieldInside)"
            stroke="url(#shieldGold)"
            strokeWidth="2.5"
            filter="url(#shieldGlow)"
          />

          <path
            d="M110 26 L178 53 V104 C178 149 150 184 110 207 C70 184 42 149 42 104 V53 Z"
            stroke="#e6b325"
            strokeOpacity=".5"
            strokeWidth="1"
          />

          <path
            d="M110 53 L145 67 V104 C145 131 131 152 110 168 C89 152 75 131 75 104 V67 Z"
            fill="#e6b325"
            fillOpacity=".08"
            stroke="#e6b325"
            strokeOpacity=".35"
          />

          <path
            d="M84 111 L103 130 L140 91"
            stroke="url(#shieldGold)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#shieldGlow)"
          />

          <circle cx="110" cy="111" r="62" stroke="#e6b325" strokeOpacity=".12" />
        </svg>
      </div>

      <div
        className="sb-dash-float-ne absolute right-0 top-10 rounded-xl border border-[#e6b325]/25 bg-[#111]/90 px-3 py-2 shadow-xl backdrop-blur-xl sm:-right-3"
      >
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#e6b325] shadow-[0_0_8px_#e6b325]" />
          <span className="text-[9px] font-semibold uppercase tracking-widest text-[#f1d47a]">
            Protection
          </span>
        </div>
      </div>

      <div
        className="sb-dash-float-sw absolute bottom-12 left-0 rounded-xl border border-white/10 bg-[#111]/90 px-3 py-2 shadow-xl backdrop-blur-xl sm:-left-4"
      >
        <span className="text-[9px] font-semibold uppercase tracking-widest text-stone-300">
          Security Control
        </span>
      </div>
    </div>
  );
}

/* =========================================================
   ADMIN DASHBOARD
========================================================= */

export default function Dashboard() {
  const latestBookings = BOOKINGS.slice(0, 5);

  return (
    <div className="relative w-full min-h-0 space-y-7 overflow-visible text-white">
      <style>{`
        @keyframes sbDashSpin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes sbDashSpinRev { from { transform: rotate(0deg); } to { transform: rotate(-360deg); } }
        @keyframes sbDashPulseGlow { 0%, 100% { transform: scale(0.9); opacity: 0.25; } 50% { transform: scale(1.12); opacity: 0.5; } }
        @keyframes sbDashFloatY { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-8px); } }
        @keyframes sbDashFloatNe { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(5px, -5px); } }
        @keyframes sbDashFloatSw { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(-5px, 5px); } }
        @keyframes sbDashAmbientA { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(50px, 35px); } }
        @keyframes sbDashAmbientB { 0%, 100% { transform: translate(0, 0); } 50% { transform: translate(-45px, 40px); } }
        @keyframes sbDashShimmer { from { transform: translateX(-120%) skewX(-25deg); } to { transform: translateX(220%) skewX(-25deg); } }
        @keyframes sbDashFadeUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes sbDashFadeLeft { from { opacity: 0; transform: translateX(-16px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes sbDashFadeRight { from { opacity: 0; transform: translateX(15px); } to { opacity: 1; transform: translateX(0); } }
        @keyframes sbDashScaleIn { from { opacity: 0; transform: scale(0.88); } to { opacity: 1; transform: scale(1); } }
        .sb-dash-spin { animation: sbDashSpin 35s linear infinite; }
        .sb-dash-spin-rev { animation: sbDashSpinRev 45s linear infinite; }
        .sb-dash-pulse-glow { animation: sbDashPulseGlow 4s ease-in-out infinite; }
        .sb-dash-float-y { animation: sbDashFloatY 4s ease-in-out infinite; }
        .sb-dash-float-ne { animation: sbDashFloatNe 5s ease-in-out infinite; }
        .sb-dash-float-sw { animation: sbDashFloatSw 5.5s ease-in-out infinite; }
        .sb-dash-ambient-a { animation: sbDashAmbientA 14s ease-in-out infinite; }
        .sb-dash-ambient-b { animation: sbDashAmbientB 17s ease-in-out infinite; }
        .sb-dash-shimmer { animation: sbDashShimmer 8s linear infinite; }
        .sb-dash-fade-up { animation: sbDashFadeUp 0.65s ease-out both; }
        .sb-dash-fade-left { animation: sbDashFadeLeft 0.55s ease-out both; }
        .sb-dash-fade-right { animation: sbDashFadeRight 0.5s ease-out both; }
        .sb-dash-scale-in { animation: sbDashScaleIn 0.6s ease-out both; }
        @media (prefers-reduced-motion: reduce) {
          .sb-dash-spin, .sb-dash-spin-rev, .sb-dash-pulse-glow, .sb-dash-float-y,
          .sb-dash-float-ne, .sb-dash-float-sw, .sb-dash-ambient-a, .sb-dash-ambient-b,
          .sb-dash-shimmer, .sb-dash-fade-up, .sb-dash-fade-left, .sb-dash-fade-right,
          .sb-dash-scale-in { animation: none !important; opacity: 1 !important; transform: none !important; }
        }
      `}</style>
      {/* AMBIENT BACKGROUND */}
      <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
        <div
          className="sb-dash-ambient-a absolute -right-40 -top-40 h-[450px] w-[450px] rounded-full bg-[#e6b325]/[0.055] blur-[110px]"
        />

        <div
          className="sb-dash-ambient-b absolute -bottom-40 left-0 h-[400px] w-[400px] rounded-full bg-amber-500/[0.035] blur-[110px]"
        />
      </div>

      {/* PREMIUM COMMAND CENTRE HERO */}
      <section
        className="sb-dash-fade-up group relative isolate min-h-[390px] overflow-hidden rounded-[28px] border border-[#e6b325]/25 bg-[#101010] shadow-[0_25px_80px_rgba(0,0,0,0.35)] sm:min-h-[420px]"
      >
        <HeroCommandGrid />

        <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_at_15%_10%,rgba(230,179,37,0.12),transparent_42%),radial-gradient(ellipse_at_90%_80%,rgba(230,179,37,0.10),transparent_38%)]" />

        <div
          className="sb-dash-shimmer pointer-events-none absolute inset-y-0 z-[2] w-1/3 bg-gradient-to-r from-transparent via-white/[0.045] to-transparent"
        />

        <div className="absolute left-0 right-0 top-0 z-[3] h-px bg-gradient-to-r from-transparent via-[#ffe28a] to-transparent opacity-80" />

        <div className="relative z-10 grid min-h-[390px] items-center gap-5 px-6 py-8 sm:min-h-[420px] sm:px-10 lg:grid-cols-[1.15fr_0.85fr] lg:px-12">
          <div className="relative z-20 max-w-2xl">
            <div
              style={{ animationDelay: "0.2s" }}
              className="sb-dash-fade-left mb-6 inline-flex items-center gap-3 rounded-full border border-[#e6b325]/25 bg-[#e6b325]/[0.07] px-4 py-2"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#e6b325] opacity-60" />
                <span className="relative h-2 w-2 rounded-full bg-[#e6b325]" />
              </span>

              <span className="text-[9px] font-bold uppercase tracking-[0.24em] text-[#f3d77e] sm:text-[10px]">
                Salem Bouncers · Admin Console
              </span>
            </div>

            <p
              style={{ animationDelay: "0.3s" }}
              className="sb-dash-fade-up mb-3 text-xs font-medium uppercase tracking-[0.28em] text-stone-500"
            >
              Welcome to your command centre
            </p>

            <h1
              style={{ animationDelay: "0.4s" }}
              className="sb-dash-fade-up font-display text-4xl font-bold leading-[1.08] tracking-tight text-white sm:text-5xl lg:text-[58px]"
            >
              Command
              <span className="block bg-gradient-to-r from-[#fff2b7] via-[#e6b325] to-[#a87511] bg-clip-text pb-2 text-transparent">
                Every Detail.
              </span>
            </h1>

            <p
              style={{ animationDelay: "0.55s" }}
              className="sb-dash-fade-up mt-4 max-w-lg text-sm leading-7 text-stone-400 sm:text-base"
            >
              Your central workspace for managing bookings, coordinating your
              security team and overseeing every event with confidence.
            </p>

            <div
              style={{ animationDelay: "0.7s" }}
              className="sb-dash-fade-up mt-7 flex flex-wrap gap-3"
            >
              <a
                href="/admin/bookings"
                className="group/button relative inline-flex items-center gap-3 overflow-hidden rounded-xl bg-gradient-to-r from-[#f4d77c] via-[#e6b325] to-[#bd891a] px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-[#17130a] shadow-[0_8px_30px_rgba(230,179,37,0.18)] transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.025] hover:shadow-[0_8px_35px_rgba(230,179,37,0.35)] active:scale-[0.97]"
              >
                <span className="absolute inset-0 translate-x-[-120%] skew-x-[-20deg] bg-white/30 transition-transform duration-700 group-hover/button:translate-x-[120%]" />
                <span className="relative">Manage Bookings</span>
                <span className="relative text-base">↗</span>
              </a>

              <a
                href="/admin/staff"
                className="inline-flex items-center gap-3 rounded-xl border border-white/15 bg-white/[0.035] px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-stone-200 backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:scale-[1.025] hover:border-[#e6b325]/50 hover:bg-[#e6b325]/[0.08] hover:text-[#f5d77e] active:scale-[0.97]"
              >
                Manage Staff
                <span className="text-base">→</span>
              </a>
            </div>

            <div
              style={{ animationDelay: "0.9s" }}
              className="sb-dash-fade-up mt-8 flex flex-wrap gap-x-5 gap-y-3"
            >
              {["Bookings", "Team Coordination", "Event Management"].map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <span className="h-1 w-1 rounded-full bg-[#e6b325]" />
                  <span className="text-[9px] font-medium uppercase tracking-[0.14em] text-stone-500">
                    {item}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div
            style={{ animationDelay: "0.35s" }}
            className="sb-dash-scale-in relative mx-auto flex w-full max-w-[390px] items-center justify-center"
          >
            <HeroShield />

            <div
              style={{ animationDelay: "1s" }}
              className="sb-dash-fade-up absolute -bottom-1 left-1/2 w-[220px] -translate-x-1/2 rounded-xl border border-white/10 bg-black/65 px-4 py-3 text-center shadow-2xl backdrop-blur-xl"
            >
              <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-stone-500">
                Salem Bouncers
              </p>
              <p className="mt-1 text-xs font-semibold tracking-wide text-[#f1d47a]">
                Security Management
              </p>
            </div>
          </div>
        </div>

        <div className="absolute bottom-0 left-0 z-10 h-[2px] w-full bg-gradient-to-r from-transparent via-[#e6b325]/70 to-transparent" />
      </section>

      {/* BUSINESS OVERVIEW - ORIGINAL HOLO EFFECT + CLEAR TEXT */}
      <section>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-extrabold tracking-wide text-[#171717]">
              Business Overview
            </h2>
            <p className="mt-1 text-sm font-semibold text-[#555555]">
              Current dashboard figures
            </p>
          </div>

          <span className="rounded-full border border-[#b8860b]/40 bg-[#fff4ce] px-4 py-2 text-[10px] font-extrabold uppercase tracking-widest text-[#765000] shadow-sm">
            Demo Data
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              style={{ animationDelay: `${index * 0.09}s` }}
              className="sb-dash-fade-up h-full"
            >
              <HoloCard className="h-full min-h-[195px]">
                <div className="relative z-10 flex h-full min-h-[195px] flex-col justify-between p-5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-extrabold leading-snug tracking-wide text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                      {stat.label}
                    </span>

                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#E6B325]/50 bg-[#E6B325]/20 text-2xl font-black text-[#FFE08A] drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
                      {stat.icon}
                    </span>
                  </div>

                  <div>
                    <p
                      style={{ animationDelay: `${0.25 + index * 0.1}s` }}
                      className="sb-dash-scale-in mt-5 bg-gradient-to-r from-white via-[#fff0b5] to-[#e6b325] bg-clip-text font-display text-5xl font-black leading-none tracking-tight text-transparent drop-shadow-[0_2px_5px_rgba(0,0,0,0.8)]"
                    >
                      {stat.value}
                    </p>

                    <div className="my-4 h-px bg-gradient-to-r from-white/35 via-[#E6B325]/60 to-transparent" />

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold tracking-wide text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                        {stat.change}
                      </span>

                      <span className="h-2 w-2 shrink-0 rounded-full bg-[#FFE08A] shadow-[0_0_10px_#E6B325]" />
                    </div>
                  </div>
                </div>
              </HoloCard>
            </div>
          ))}
        </div>
      </section>

      {/* CHART AND OPERATIONS */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <GlowCard className="p-5 sm:p-6 xl:col-span-2">
          <div className="relative flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold">Booking Activity</h2>
              <p className="mt-1 text-xs text-stone-500">
                Golden sand flowing through glass tubes
              </p>
            </div>

            <span className="rounded-lg border border-[#e6b325]/20 bg-[#e6b325]/5 px-3 py-2 text-xs text-[#e6b325]">
              Particle Visualization
            </span>
          </div>

          <BookingParticleChart />
        </GlowCard>

        <GlowCard className="p-5 sm:p-6">
          <div className="relative">
            <h2 className="text-lg font-semibold">Operations</h2>
            <p className="mt-1 text-xs text-stone-500">
              Management shortcuts
            </p>
          </div>

          <div className="relative mt-6 space-y-3">
            {shortcuts.map((item, index) => (
              <a
                key={item.title}
                href={item.href}
                style={{ animationDelay: `${index * 0.1}s` }}
                className="sb-dash-fade-right block transition-transform duration-200 hover:translate-x-1 hover:scale-[1.015] active:scale-[0.98]"
              >
                <PixelCard className="min-h-[82px]">
                  <div className="flex items-center gap-3 bg-[#111111]/75 p-4 transition-colors duration-300 group-hover/pixel:bg-[#111111]/90">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#e6b325]/40 bg-[#e6b325]/15 text-lg font-bold text-[#ffe28a] shadow-[0_0_12px_rgba(230,179,37,0.12)] transition-all duration-300 group-hover/pixel:border-[#ffe28a]/70 group-hover/pixel:bg-[#e6b325]/25">
                      {item.icon}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                        {item.title}
                      </p>

                      <p className="mt-1 text-[11px] font-medium text-[#e5dfd0] drop-shadow-[0_1px_3px_rgba(0,0,0,0.95)]">
                        {item.description}
                      </p>
                    </div>

                    <span className="text-lg font-bold text-[#ffe28a] transition-all duration-300 group-hover/pixel:translate-x-1 group-hover/pixel:text-white">
                      →
                    </span>
                  </div>
                </PixelCard>
              </a>
            ))}
          </div>
        </GlowCard>
      </section>

      {/* LATEST REQUESTS */}
      <section
        style={{ animationDelay: "0.3s" }}
        className="sb-dash-fade-up group relative isolate overflow-hidden rounded-2xl border border-[#FFB800]/25 bg-[#101010] shadow-[0_15px_55px_rgba(0,0,0,0.25)] transition-all duration-500 hover:border-[#FFB800]/45 hover:shadow-[0_0_40px_rgba(255,184,0,0.09)]"
      >
        <div className="pointer-events-none absolute inset-0 z-0">
          <GhostFibers
            color="#FFB800"
            density={85}
            speed={0.85}
            className="opacity-100"
          />
        </div>

        <div className="pointer-events-none absolute inset-0 z-[1] bg-[radial-gradient(ellipse_at_15%_50%,rgba(255,184,0,0.13),transparent_45%),radial-gradient(ellipse_at_85%_50%,rgba(255,184,0,0.10),transparent_45%)]" />

        <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-r from-[#101010]/80 via-[#101010]/55 to-[#101010]/80" />

        <div className="pointer-events-none absolute left-0 right-0 top-0 z-[3] h-px bg-gradient-to-r from-transparent via-[#FFE3A0] to-transparent opacity-80" />

        <div className="relative z-10">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#111111]/30 p-5 backdrop-blur-[3px] sm:p-6">
            <div>
              <h2 className="text-lg font-semibold text-white">
                Latest Requests
              </h2>
              <p className="mt-1 text-xs text-stone-300">
                Recently received customer bookings
              </p>
            </div>

            <a
              href="/admin/bookings"
              className="group/button relative overflow-hidden rounded-lg border border-[#FFB800]/40 bg-[#111111]/60 px-4 py-2 text-xs font-semibold text-[#FFE3A0] backdrop-blur-md transition-all duration-300 hover:border-[#FFE3A0] hover:bg-[#FFB800] hover:text-black hover:shadow-[0_0_20px_rgba(255,184,0,0.3)]"
            >
              <span className="relative z-10">
                View All Bookings →
              </span>
            </a>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left">
              <thead>
                <tr className="border-b border-white/[0.08] bg-black/35">
                  {["Booking ID", "Customer", "Service", "Date", "Status"].map(
                    (heading) => (
                      <th
                        key={heading}
                        className="px-5 py-4 text-[10px] font-semibold uppercase tracking-[0.15em] text-[#FFB800]"
                      >
                        {heading}
                      </th>
                    )
                  )}
                </tr>
              </thead>

              <tbody>
                {latestBookings.map((booking, index) => (
                  <tr
                    key={booking.id}
                    style={{ animationDelay: `${index * 0.08}s` }}
                    className="sb-dash-fade-left border-b border-white/[0.06] bg-[#111111]/35 transition-colors duration-300 hover:bg-[#FFB800]/[0.09]"
                  >
                    <td className="px-5 py-4 text-sm font-semibold text-[#FFE3A0]">
                      {booking.id}
                    </td>

                    <td className="px-5 py-4 text-sm font-semibold text-white">
                      {booking.customer}
                    </td>

                    <td className="px-5 py-4 text-sm text-stone-200">
                      {booking.service}
                    </td>

                    <td className="px-5 py-4 text-sm text-stone-200">
                      {booking.date}
                    </td>

                    <td className="px-5 py-4">
                      <StatusBadge status={booking.status} />
                    </td>
                  </tr>
                ))}

                {latestBookings.length === 0 && (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-5 py-12 text-center text-sm text-stone-400"
                    >
                      No booking requests available.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pointer-events-none absolute bottom-0 left-0 right-0 z-10 h-px bg-gradient-to-r from-transparent via-[#FFB800]/60 to-transparent" />
      </section>

      {/* FOOTER */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 text-[10px] uppercase tracking-[0.15em] text-stone-600">
        <span>Salem Bouncers · Administration</span>
        <span>Security Operations Dashboard</span>
      </div>
    </div>
  );
}