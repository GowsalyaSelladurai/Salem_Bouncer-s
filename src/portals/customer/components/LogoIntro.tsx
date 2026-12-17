
"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

type LogoIntroProps = {
  onComplete?: () => void;
};

// Replays after a full browser reload, but not during
// normal client-side navigation in the same page session.
let logoIntroAlreadyPlayed = false;

export default function LogoIntro({
  onComplete,
}: LogoIntroProps) {
  // Start visible so the footer cannot flash before the intro.
  const [showIntro, setShowIntro] = useState(true);
  const [exiting, setExiting] = useState(false);

  const videoRef = useRef<HTMLVideoElement>(null);
  const finishedRef = useRef(false);
  const effectStartedRef = useRef(false);
  const callbackRef = useRef(onComplete);
  const finishTimerRef = useRef<ReturnType<typeof setTimeout> | null>(
    null
  );
  const previousScrollRestoration = useRef<"auto" | "manual" | null>(
    null
  );

  useEffect(() => {
    callbackRef.current = onComplete;
  }, [onComplete]);

  // Run before the browser paints.
  // This prevents the restored footer position from appearing.
  useLayoutEffect(() => {
    if (effectStartedRef.current) return;

    effectStartedRef.current = true;

    if (logoIntroAlreadyPlayed) {
      // This is a normal client-side navigation.
      // Hide the intro before the browser paints.
      setShowIntro(false);
      callbackRef.current?.();
      return;
    }

    // This is the first load after a browser reload.
    logoIntroAlreadyPlayed = true;

    previousScrollRestoration.current =
      window.history.scrollRestoration;

    window.history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
  }, []);

  const finishIntro = useCallback(() => {
    if (finishedRef.current) return;

    finishedRef.current = true;
    setExiting(true);

    videoRef.current?.pause();

    finishTimerRef.current = setTimeout(() => {
      setShowIntro(false);
      callbackRef.current?.();
      finishTimerRef.current = null;
    }, 1000);
  }, []);

  // Keep the page locked while the intro is visible.
  useEffect(() => {
    if (!showIntro) return;

    const previousBodyOverflow = document.body.style.overflow;
    const previousHtmlOverflow =
      document.documentElement.style.overflow;

    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";

    const video = videoRef.current;

    if (video && !finishedRef.current) {
      video.play().catch((error) => {
        console.error("Logo intro autoplay failed:", error);
      });
    }

    return () => {
      document.body.style.overflow = previousBodyOverflow;
      document.documentElement.style.overflow =
        previousHtmlOverflow;
    };
  }, [showIntro]);

  // Clean up the exit timer if the component unmounts.
  useEffect(() => {
    return () => {
      if (finishTimerRef.current) {
        clearTimeout(finishTimerRef.current);
      }

      videoRef.current?.pause();

      if (previousScrollRestoration.current !== null) {
        window.history.scrollRestoration =
          previousScrollRestoration.current;
      }
    };
  }, []);

  if (!showIntro) return null;

  return (
    <div
      className={`fixed inset-0 z-[100000] h-[100dvh] w-full overflow-hidden bg-black transition-opacity duration-1000 ${
        exiting
          ? "pointer-events-none opacity-0"
          : "opacity-100"
      }`}
    >
      <video
        ref={videoRef}
        className="absolute inset-0 h-full w-full object-cover"
        src="/videos/salem-bouncers-logo.mp4"
        autoPlay
        muted
        playsInline
        preload="auto"
        onEnded={finishIntro}
        onError={() => {
          console.error(
            "Logo video could not load. Check public/videos/salem-bouncers-logo.mp4"
          );
          finishIntro();
        }}
      />

      {!exiting && (
        <>
          <div className="absolute inset-0 bg-black/10" />

          <button
            type="button"
            onClick={finishIntro}
            className="absolute right-6 top-6 z-20 border border-[#E6B325]/50 px-5 py-2 text-[10px] font-bold tracking-[0.3em] text-[#F5D477] transition hover:bg-[#E6B325] hover:text-black"
          >
            SKIP INTRO →
          </button>

          <div className="absolute bottom-10 left-0 right-0 text-center">
            <p className="text-[10px] tracking-[0.45em] text-[#F5D477]">
              SALEM BOUNCERS
            </p>

            <p className="mt-2 text-[9px] tracking-[0.25em] text-white/60">
              THE EXPERIENCE BEGINS
            </p>
          </div>
        </>
      )}
    </div>
  );
}
