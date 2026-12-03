"use client";

import { useLayoutEffect, useRef } from "react";
import { createMotionIsland, gsap, markDone, MQ } from "./gsap";

/** Plays once per page load, not on client-side returns to the homepage. */
let heroPlayed = false;

/**
 * Wraps the server-rendered hero. Targets are found by data attributes:
 * data-hero="line|lead|cta|media|photo|sign|floor|caption|text".
 *
 * One orchestrated moment: the headline rises, the salon photo opens, the
 * night sign settles on it and the floor tiles are laid under the photo.
 */
export function HeroMotion({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const q = (k: string) =>
      Array.from(root.querySelectorAll(`[data-hero="${k}"]`));
    const mm = createMotionIsland(root);

    mm.add(MQ.motion, () => {
      const animated = root.querySelectorAll("[data-anim], [data-anim-mask]");
      if (heroPlayed) {
        markDone(animated);
        return;
      }
      const tl = gsap.timeline({
        defaults: { ease: "power3.out" },
        onComplete: () => {
          heroPlayed = true;
          markDone(animated);
        },
      });
      // Only tween targets that exist (no GSAP "target not found" warnings).
      const add = (
        k: string,
        from: gsap.TweenVars,
        to: gsap.TweenVars,
        at?: gsap.Position,
      ) => {
        const t = q(k);
        if (t.length) tl.fromTo(t, from, to, at);
      };
      const wide = window.matchMedia(MQ.wide).matches;
      // The hero copy holds the LCP element on phones: it stays painted there
      // and only gets the line/lead reveal from tablet width up. The photo
      // reveal is also desktop-only so the mobile LCP image is never clipped.
      if (wide) {
        add("line", { yPercent: 105, autoAlpha: 1 }, { yPercent: 0, duration: 1, stagger: 0.09, ease: "power4.out" });
        add("lead", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.6 }, "-=0.55");
        add(
          "media",
          { clipPath: "inset(0 0 0 100%)" },
          { clipPath: "inset(0 0 0 0%)", duration: 1.1, ease: "power3.inOut", clearProps: "clipPath" },
          0.1,
        );
      }
      add("cta", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.08 }, wide ? "-=0.4" : 0);
      add("sign", { autoAlpha: 0, y: 18, rotate: -2 }, { autoAlpha: 1, y: 0, rotate: 0, duration: 0.7 }, wide ? 0.75 : 0.1);
      add("floor", { scaleX: 0, autoAlpha: 1 }, { scaleX: 1, duration: 0.9, ease: "steps(12)" }, wide ? 0.85 : 0.2);
      add("caption", { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.5 }, "-=0.3");
      return () => tl.progress(1);
    });

    // Scroll-linked depth (tablet and up): the photo drifts, the copy lifts.
    mm.add(MQ.parallax, () => {
      const trigger = { trigger: root, start: "top top", end: "bottom top", scrub: 0.6 };
      const photo = q("photo");
      if (photo.length) gsap.to(photo, { yPercent: 5, ease: "none", scrollTrigger: trigger });
      const text = q("text");
      if (text.length) gsap.to(text, { y: -36, ease: "none", scrollTrigger: trigger });
    });

    mm.ready();
    return () => mm.revert();
  }, []);

  return (
    <section ref={ref} className={className} data-motion-island="">
      {children}
    </section>
  );
}
