"use client";

import { useEffect, useState } from "react";
import { initMotionSync, isReducedMotion, setMotionOverride } from "@/lib/motion";

/**
 * Lets a visitor override the OS motion setting. The common case is a Windows
 * laptop with "Animation effects" off, which Chrome reports as reduced motion
 * and which otherwise freezes every scene. Defaults to honouring the OS; the
 * choice persists and a reload re-initialises every scene cleanly.
 */
export default function MotionToggle() {
  const [mounted, setMounted] = useState(false);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    setReduced(isReducedMotion());
    setMounted(true);
    return initMotionSync();
  }, []);

  // Render nothing until we know the real state, to avoid a hydration mismatch.
  if (!mounted) return null;

  return (
    <button type="button" onClick={() => setMotionOverride(reduced ? "on" : "off")}>
      {reduced ? "Turn motion on" : "Turn motion off"}
    </button>
  );
}
