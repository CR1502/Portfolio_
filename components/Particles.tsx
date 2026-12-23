"use client";
import { useEffect, useRef } from "react";
import { createParticles, type Side, type Stop } from "@/lib/particles/engine";
import { isReducedMotion } from "@/lib/motion";
import { projects } from "@/lib/data";

/** Must match the stacked layout in globals.css. */
const STACKED = "(max-aspect-ratio: 11/10)";
const names = ["brain", ...projects.map((p) => p.num), "field"];

let held: Stop | null = null;
/** Keep the particles in one shape while its notes are open, wherever the page is. */
export function holdShape(stop: Stop | null) {
  held = stop && { ...stop, held: true };
}

/** One cloud of particles behind the whole page. Sections name the shape they want with
 *  data-shape and data-side, and scrolling between two sections carries it across. */
export default function Particles() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // A fresh canvas for every run: a lost WebGL context cannot be taken up again.
    const canvas = document.createElement("canvas");
    host.current!.append(canvas);
    const stacked = matchMedia(STACKED);
    let stops: { element: HTMLElement; top: number }[] = [];
    const measure = () => {
      stops = Array.from(document.querySelectorAll<HTMLElement>("[data-shape]"), (element) => ({
        element,
        top: element.getBoundingClientRect().top + scrollY,
      }));
    };
    const stopAt = (index: number): Stop => {
      const { shape, side } = stops[index].element.dataset;
      return { name: shape!, side: (side as Side) ?? "right" };
    };
    const where = () => {
      if (held) return { from: held, to: held, travel: 1 };
      const run = innerHeight * 0.75;
      let to = 0, travel = 1;
      for (let i = 1; i < stops.length; i++) {
        const progress = (scrollY - (stops[i].top - run)) / run;
        if (progress <= 0) break;
        [to, travel] = [i, Math.min(1, progress)];
      }
      return { from: stopAt(Math.max(0, to - 1)), to: stopAt(to), travel };
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    let particles: ReturnType<typeof createParticles> = null;
    try {
      particles = createParticles(canvas, {
        where,
        names,
        count: stacked.matches && innerWidth < 760 ? 34000 : 90000,
        film: "/particles/dream.jpg",
        stacked: () => stacked.matches,
        still: isReducedMotion(),
      });
    } catch (error) {
      // The page reads perfectly well without them.
      console.error(error);
    }
    const point = (event: PointerEvent) => {
      if (event.pointerType === "mouse")
        particles?.point((event.clientX / innerWidth) * 2 - 1, 1 - (event.clientY / innerHeight) * 2);
    };
    window.addEventListener("pointermove", point, { passive: true });
    return () => {
      window.removeEventListener("pointermove", point);
      observer.disconnect();
      particles?.destroy();
      canvas.remove();
    };
  }, []);
  return <div ref={host} className="particles" aria-hidden="true" />;
}
