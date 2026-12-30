"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function MotionProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mediaQuery.matches) {
      return;
    }

    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      touchMultiplier: 1.2,
    });

    lenis.on("scroll", ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    // Subtle reveal animation for elements marked data-reveal
    const revealEls = gsap.utils.toArray<HTMLElement>("[data-reveal]");
    const triggers = revealEls.map((el) =>
      gsap.fromTo(
        el,
        { opacity: 0, y: 20 },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          ease: "power3.out",
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            once: true,
          },
        },
      ),
    );

    const onPreferenceChange = (event: MediaQueryListEvent) => {
      if (event.matches) {
        gsap.ticker.remove(onTick);
        lenis.destroy();
        triggers.forEach((t) => t.scrollTrigger?.kill());
      }
    };
    mediaQuery.addEventListener("change", onPreferenceChange);

    return () => {
      mediaQuery.removeEventListener("change", onPreferenceChange);
      gsap.ticker.remove(onTick);
      triggers.forEach((t) => t.scrollTrigger?.kill());
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
