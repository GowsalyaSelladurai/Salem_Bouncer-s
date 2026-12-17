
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

      {/* Entrance Video */}
      <video
        ref={videoRef}
        key={videoSrc}
        className="
          absolute inset-0
          h-full w-full
          bg-black
          object-contain
          sm:object-cover
          object-center
        "
        src={videoSrc}
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={finishEntrance}
        onError={() => {
          console.error(
            "Entrance video could not be loaded:",
            videoSrc
          );
        }}
      />

      {/* Cinematic Overlay */}
      <div className="
        pointer-events-none
        absolute inset-0
        bg-gradient-to-b
        from-black/35
        via-transparent
        to-black/65
        sm:bg-gradient-to-r
        sm:from-black/35
        sm:via-transparent
        sm:to-transparent
      " />

      {/* Branding */}
      <div className="
        pointer-events-none
        absolute left-4 top-4 z-10
        sm:left-6 sm:top-6
        md:left-10 md:top-8
      ">
        <p className="
          rounded-md
          border border-amber-400/40
          bg-black/55
          px-3 py-2
          text-[9px]
          font-black
          tracking-[0.22em]
          text-amber-400
          backdrop-blur-sm
          sm:px-4 sm:text-[10px]
          md:text-xs
          md:tracking-[0.3em]
        ">
          SALEM BOUNCERS
        </p>
      </div>

      {/* Skip Button */}
      <button
        type="button"
        onClick={finishEntrance}
        className="
          absolute right-4 top-4 z-20
          rounded-full
          border border-amber-400/70
          bg-black/70
          px-3 py-2.5
          text-[9px]
          font-black
          tracking-[0.12em]
          text-white
          shadow-lg
          backdrop-blur-md
          transition-all duration-300
          hover:border-amber-300
          hover:bg-amber-500
          hover:text-black
          hover:shadow-[0_0_25px_rgba(245,158,11,0.6)]
          sm:right-6 sm:top-6
          sm:px-4 sm:text-[10px]
          md:right-10 md:top-8
          md:px-5 md:py-3
          md:text-xs
          md:tracking-[0.2em]
        "
      >
        SKIP INTRO <span className="ml-1 sm:ml-2">»</span>
      </button>

      {/* Staff Name */}
      <div className="
        pointer-events-none
        absolute bottom-6 left-4 z-10
        max-w-[85vw]
        sm:bottom-8 sm:left-6
        md:bottom-12 md:left-10
      ">
        <p className="
          text-[9px]
          font-bold
          tracking-[0.22em]
          text-amber-400
          sm:text-[10px]
          md:text-xs
          md:tracking-[0.3em]
        ">
          NOW ENTERING
        </p>

        <h2 className="
          mt-2
          break-words
          text-2xl
          font-black
          uppercase
          leading-tight
          tracking-wide
          text-white
          drop-shadow-2xl
          sm:text-3xl
          md:text-5xl
        ">
          {staffName}
        </h2>

        <div className="
          mt-3
          h-1 w-16
          rounded-full
          bg-amber-400
          shadow-[0_0_15px_#f59e0b]
          sm:w-20
        " />
      </div>
    </div>
  );
}
