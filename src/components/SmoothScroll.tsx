
"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export default function SmoothScroll() {
  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const lenis = new Lenis({
      lerp: 0.1,
      smoothWheel: true,
      syncTouch: false,
      wheelMultiplier: 1,
      touchMultiplier: 1,
    });

    let isLocked = false;

    const updateLenis = (time: number) => {
      lenis.raf(time * 1000);
    };

    const handleLenisScroll = () => {
      ScrollTrigger.update();
    };

    lenis.on("scroll", handleLenisScroll);

    gsap.ticker.add(updateLenis);
    gsap.ticker.lagSmoothing(0);

    const handleHeroTransition = (event: Event) => {
      const customEvent = event as CustomEvent<boolean>;

      if (customEvent.detail === true) {
        if (isLocked) return;

        isLocked = true;

        lenis.stop();

        lenis.scrollTo(0, {
          immediate: true,
          force: true,
        });

        window.scrollTo({
          top: 0,
          left: 0,
          behavior: "auto",
        });
      } else {
        if (!isLocked) return;

        lenis.scrollTo(0, {
          immediate: true,
          force: true,
        });

        window.scrollTo({
          top: 0,
          left: 0,
          behavior: "auto",
        });

        isLocked = false;
        lenis.start();

        ScrollTrigger.refresh();
      }
    };

    window.addEventListener(
      "salem:hero-transition",
      handleHeroTransition
    );

    return () => {
      window.removeEventListener(
        "salem:hero-transition",
        handleHeroTransition
      );

      gsap.ticker.remove(updateLenis);
      lenis.off("scroll", handleLenisScroll);
      lenis.destroy();
    };
  }, []);

  return null;
}
