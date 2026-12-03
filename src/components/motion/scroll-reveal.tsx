"use client";

import { useLayoutEffect, useRef } from "react";
import { createMotionIsland, gsap, markDone, MQ, ScrollTrigger } from "./gsap";

/**
 * Scroll-triggered reveals for server-rendered content. Each variant has its
 * own character so sections do not all move the same way:
 *
 * - "heading": section titles rise out of a line mask.
 * - "list":    editorial index rows slide in from the left, quick stagger.
 * - "products": product cards rise with a 80 ms stagger; prices and stock are
 *              part of the card and arrive with it.
 * - "campaign": image mask opens bottom-up while the art settles from a
 *              slight zoom; text follows; art drifts on scroll (≥ 768 px).
 * - "fade":    plain opacity, for dense blocks.
 *
 * Targets: [data-anim] for items, [data-anim-mask] for masked media,
 * [data-anim-zoom] inside masks, [data-parallax] for scroll drift.
 * Every animation runs once and leaves elements marked as done.
 */
type Variant = "heading" | "list" | "products" | "campaign" | "fade";

export function ScrollReveal({
  variant,
  children,
  className,
  as: Tag = "div",
}: {
  variant: Variant;
  children: React.ReactNode;
  className?: string;
  as?: "div" | "section";
}) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const root = ref.current;
    if (!root) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>("[data-anim]:not([data-anim-done])"));
    const masks = Array.from(root.querySelectorAll<HTMLElement>("[data-anim-mask]:not([data-anim-done])"));
    const mm = createMotionIsland(root);

    mm.add(MQ.motion, () => {
      if (!items.length && !masks.length) return;
      const tl = gsap.timeline({
        paused: true,
        onComplete: () => markDone([...items, ...masks]),
      });
      switch (variant) {
        case "heading":
          tl.fromTo(items, { yPercent: 100, autoAlpha: 1 }, { yPercent: 0, duration: 0.8, stagger: 0.08, ease: "power4.out" });
          break;
        case "list":
          tl.fromTo(items, { x: -18, autoAlpha: 0 }, { x: 0, autoAlpha: 1, duration: 0.6, stagger: 0.05, ease: "power2.out" });
          break;
        case "products":
          tl.fromTo(items, { y: 32, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.65, stagger: 0.08, ease: "power3.out" });
          break;
        case "campaign":
          tl.fromTo(masks, { clipPath: "inset(0 0 100% 0)" }, { clipPath: "inset(0 0 0% 0)", duration: 1, ease: "power3.inOut" })
            .fromTo(
              root.querySelectorAll("[data-anim-zoom]"),
              { scale: 1.12 },
              { scale: 1, duration: 1.3, ease: "power3.out" },
              0,
            )
            .fromTo(items, { y: 22, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 0.7, stagger: 0.09 }, 0.35);
          break;
        case "fade":
          tl.fromTo(items, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, stagger: 0.04, ease: "power2.out" });
          break;
      }
      const st = ScrollTrigger.create({ trigger: root, start: "top 85%", once: true, onEnter: () => tl.play() });
      return () => {
        st.kill();
        tl.progress(1).kill();
      };
    });

    mm.add(MQ.parallax, () => {
      root.querySelectorAll<HTMLElement>("[data-parallax]").forEach((el) => {
        const amount = Number(el.dataset.parallax) || 8;
        gsap.fromTo(
          el,
          { yPercent: amount / 2 },
          {
            yPercent: -amount / 2,
            ease: "none",
            scrollTrigger: { trigger: root, start: "top bottom", end: "bottom top", scrub: 0.6 },
          },
        );
      });
    });

    mm.ready();
    return () => mm.revert();
  }, [variant]);

  return (
    <Tag ref={ref} className={className} data-motion-island="">
      {children}
    </Tag>
  );
}
