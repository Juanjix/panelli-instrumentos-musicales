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

/** Lets the CSS failsafe know motion initialised correctly. */
export function markMotionReady() {
  document.documentElement.dataset.motionReady = "1";
}

/** Marks animated elements as finished so they stay visible after remounts. */
export function markDone(targets: Element | Element[] | NodeListOf<Element>) {
  const list = targets instanceof Element ? [targets] : Array.from(targets);
  for (const el of list) (el as HTMLElement).dataset.animDone = "";
}
