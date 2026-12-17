
"use client";

import { useRef } from "react";

type BouncerEntranceProps = {
  staffName: string;
  gender: string;
  onComplete: () => void;
};

export default function BouncerEntrance({
  staffName,
  gender,
  onComplete,
}: BouncerEntranceProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const completedRef = useRef(false);

  const isFemale = gender?.toLowerCase() === "female";

  const videoSrc = isFemale
    ? "/videos/bouncer-entrance-female.mp4"
    : "/videos/bouncer-entrance.mp4";

  const finishEntrance = () => {
    if (completedRef.current) return;

    completedRef.current = true;

    if (videoRef.current) {
      videoRef.current.pause();
    }

    onComplete();
  };

  return (
    <div className="fixed inset-0 z-[9999] overflow-hidden bg-black">
      <video
        ref={videoRef}
        key={videoSrc}
        className="absolute inset-0 h-full w-full object-cover"
        src={videoSrc}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={finishEntrance}
        onError={() => {
          console.error("Entrance video could not be loaded:", videoSrc);
        }}
      />

      {/* Cinematic overlay */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-transparent" />

      {/* Branding */}
      <div className="pointer-events-none absolute left-5 top-5 z-10 md:left-10 md:top-8">
        <p className="rounded-md border border-amber-400/40 bg-black/45 px-4 py-2 text-[10px] font-black tracking-[0.3em] text-amber-400 backdrop-blur-sm md:text-xs">
          SALEM BOUNCERS
        </p>
      </div>

      {/* Skip button */}
      <button
        type="button"
        onClick={finishEntrance}
        className="absolute right-5 top-5 z-20 rounded-full border border-amber-400/70 bg-black/65 px-5 py-3 text-xs font-black tracking-[0.2em] text-white shadow-lg backdrop-blur-md transition-all duration-300 hover:border-amber-300 hover:bg-amber-500 hover:text-black hover:shadow-[0_0_25px_rgba(245,158,11,0.6)] md:right-10 md:top-8"
      >
        SKIP INTRO <span className="ml-2">»</span>
      </button>

      {/* Staff name */}
      <div className="pointer-events-none absolute bottom-8 left-5 z-10 md:bottom-12 md:left-10">
        <p className="text-[10px] font-bold tracking-[0.3em] text-amber-400 md:text-xs">
          NOW ENTERING
        </p>

        <h2 className="mt-2 max-w-[80vw] text-2xl font-black uppercase tracking-wide text-white drop-shadow-2xl md:text-5xl">
          {staffName}
        </h2>

        <div className="mt-3 h-1 w-20 rounded-full bg-amber-400 shadow-[0_0_15px_#f59e0b]" />
      </div>
    </div>
  );
}