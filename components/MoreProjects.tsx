"use client";
import { useEffect, useRef, useState } from "react";

interface Item {
  num: string;
  name: string;
  result?: string;
}

/** A list the particles follow: whichever project is in the middle of the view, or under the
 *  cursor or keyboard focus, is the shape they take. */
export default function MoreProjects({ items }: { items: Item[] }) {
  const list = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const host = list.current!;
    let frame = 0;
    const follow = () => {
      frame = 0;
      const box = host.getBoundingClientRect(), sideways = host.scrollWidth > host.clientWidth + 1;
      // Sideways, the last cards can never reach the middle, so aim further along as the list runs out.
      const run = sideways ? host.scrollLeft / (host.scrollWidth - host.clientWidth) : 0;
      const aim = sideways ? box.left + box.width * run : innerHeight * 0.5;
      let best = 0, nearest = Infinity;
      Array.from(host.children).forEach((row, i) => {
        const r = row.getBoundingClientRect(), gap = sideways ? Math.abs(r.left + r.width * run - aim) : Math.abs((r.top + r.bottom) / 2 - aim);
        if (gap < nearest) [best, nearest] = [i, gap];
      });
      setActive(best);
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(follow);
    };
    follow();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue, { passive: true });
    host.addEventListener("scroll", queue, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
      host.removeEventListener("scroll", queue);
    };
  }, []);
  return (
    <section className="more" data-shape={items[active].num} data-side="right" aria-labelledby="more-title">
      <h2 id="more-title">More projects</h2>
      <ul ref={list}>
        {items.map((item, i) => (
          <li key={item.num}>
            <a
              href={`#project-${item.num}`}
              aria-haspopup="dialog"
              data-active={i === active || undefined}
              onPointerMove={(event) => event.pointerType === "mouse" && setActive(i)}
              onFocus={() => setActive(i)}
            >
              <strong>{item.name}</strong>
              <span>{item.result}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
