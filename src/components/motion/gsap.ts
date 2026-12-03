"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  gsap.defaults({ ease: "power3.out" });
}

export { gsap, ScrollTrigger };

export const MQ = {
  motion: "(prefers-reduced-motion: no-preference)",
  /** Parallax only where there is room for it. */
  parallax: "(prefers-reduced-motion: no-preference) and (min-width: 48rem)",
  wide: "(min-width: 48rem)",
} as const;

const ANIMATED = "[data-anim], [data-anim-mask]";

/**
 * Readiness is tracked per island. Each island root carries
 * `data-motion-island` ("" → "ready" | "failed"). The early failsafe in
 * MotionScript reveals any animated element that is not inside a ready island,
 * so one island failing never hides content elsewhere or keeps its own hidden.
 *
 * `add` wraps gsap.matchMedia().add: an exception inside an island's setup
 * is caught there (gsap does not restore its internal context on throw), the
 * island is reverted and its targets are marked done, i.e. visible.
 */
export function createMotionIsland(root: HTMLElement) {
  const mm = gsap.matchMedia();
  let failed = false;
  const fail = () => {
    if (failed) return;
    failed = true;
    root.dataset.motionIsland = "failed";
    queueMicrotask(() => {
      try {
        mm.revert();
      } catch {
        // Reverting is best effort; visibility below is what matters.
      }
      markDone(root.querySelectorAll(ANIMATED));
    });
  };
  return {
    add(query: string, setup: () => void | (() => void)) {
      mm.add(query, () => {
        if (failed) return;
        try {
          return setup();
        } catch {
          fail();
        }
      });
    },
    /** Call after every `add`: marks this island (and the document) as initialised. */
    ready() {
      if (failed) return;
      root.dataset.motionIsland = "ready";
      document.documentElement.dataset.motionReady = "1";
    },
    revert: () => mm.revert(),
  };
}

/** Marks animated elements as finished so they stay visible after remounts. */
export function markDone(targets: Element | Element[] | NodeListOf<Element>) {
  const list = targets instanceof Element ? [targets] : Array.from(targets);
  for (const el of list) (el as HTMLElement).dataset.animDone = "";
}
