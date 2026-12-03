"use client";

import { useLayoutEffect, useRef } from "react";
import { createMotionIsland, gsap, markDone, MQ } from "./gsap";

/** Plays once per page load, not on client-side returns to the homepage. */
let heroPlayed = false;

/**
 * Wraps the server-rendered hero. Targets are found by data attributes:
 * data-hero="eyebrow|line|lead|cta|facts|media|instrument|grid|numeral|text".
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
      // The hero copy holds the LCP element on phones: it stays painted there
      // and only gets the eyebrow/line/lead reveal from tablet width up.
      if (window.matchMedia(MQ.wide).matches) {
        tl.fromTo(
          q("eyebrow"),
          { autoAlpha: 0, y: 10 },
          { autoAlpha: 1, y: 0, duration: 0.5 },
        )
          .fromTo(
            q("line"),
            { yPercent: 105, autoAlpha: 1 },
            { yPercent: 0, duration: 1, stagger: 0.09, ease: "power4.out" },
            "-=0.25",
          )
          .fromTo(
            q("lead"),
            { autoAlpha: 0, y: 14 },
            { autoAlpha: 1, y: 0, duration: 0.6 },
            "-=0.55",
          );
      }
      tl.fromTo(
        q("cta"),
        { autoAlpha: 0, y: 14 },
        { autoAlpha: 1, y: 0, duration: 0.55, stagger: 0.08 },
        "-=0.4",
      )
        .fromTo(
          q("facts"),
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.6 },
          "-=0.3",
        )
        .fromTo(
          q("media"),
          { clipPath: "inset(0 0 0 100%)" },
          {
            clipPath: "inset(0 0 0 0%)",
            duration: 1.1,
            ease: "power3.inOut",
            clearProps: "clipPath",
          },
          0.15,
        )
        .fromTo(
          q("caption"),
          { autoAlpha: 0 },
          { autoAlpha: 1, duration: 0.5 },
          "-=0.5",
        );
      // The photo hero (RFC-005.1) has no illustrated instrument.
      const instrument = q("instrument");
      if (instrument.length) {
        tl.fromTo(
          instrument,
          { scale: 1.1, rotate: -6, autoAlpha: 0 },
          { scale: 1, rotate: 0, autoAlpha: 1, duration: 1.2, ease: "power3.out" },
          0.45,
        );
      }
      return () => tl.progress(1);
    });

    // Scroll-linked depth: instrument, background grid and numeral move at
    // different rates. Desktop/tablet only.
    mm.add(MQ.parallax, () => {
      const trigger = {
        trigger: root,
        start: "top top",
        end: "bottom top",
        scrub: 0.6,
      };
      const instrument = q("instrument");
      if (instrument.length) {
        gsap.to(instrument, { yPercent: -7, ease: "none", scrollTrigger: trigger });
      }
      gsap.to(q("grid"), { yPercent: 6, ease: "none", scrollTrigger: trigger });
      gsap.to(q("numeral"), {
        yPercent: 22,
        ease: "none",
        scrollTrigger: trigger,
      });
      gsap.to(q("text"), { y: -36, ease: "none", scrollTrigger: trigger });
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
