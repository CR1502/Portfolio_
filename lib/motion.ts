/**
 * Single source of truth for whether the site should reduce motion.
 *
 * The OS `prefers-reduced-motion` setting is the default, but a visitor can
 * override it with the on-page toggle — the common case being a Windows laptop
 * where "Animation effects" is off by default, which Chrome reports as
 * `prefers-reduced-motion: reduce` and which would otherwise hold every shape still.
 *
 * The decision is mirrored onto `<html data-motion="full|reduce">` (set before
 * paint by an inline script in the layout, kept in sync here) so CSS keys off
 * the same truth the particles do.
 */

export type MotionOverride = "on" | "off" | null;

const KEY = "motion-override";

export function getMotionOverride(): MotionOverride {
  try {
    const value = localStorage.getItem(KEY);
    return value === "on" || value === "off" ? value : null;
  } catch {
    return null;
  }
}

function osReducedMotion(): boolean {
  return (
    typeof matchMedia === "function" &&
    matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** The effective decision every surface, JS and CSS, must honour. */
export function isReducedMotion(): boolean {
  const override = getMotionOverride();
  if (override === "on") return false;
  if (override === "off") return true;
  return osReducedMotion();
}

/** Reflect the current decision onto the document for CSS. */
function reflect(): void {
  if (typeof document !== "undefined")
    document.documentElement.dataset.motion = isReducedMotion()
      ? "reduce"
      : "full";
}

/**
 * Persist an explicit choice and reload. A reload is the simplest correct way
 * to start the particles again, which decide once at mount whether to move.
 */
export function setMotionOverride(override: MotionOverride): void {
  try {
    if (override) localStorage.setItem(KEY, override);
    else localStorage.removeItem(KEY);
  } catch {
    /* storage can be unavailable; the reload below still re-reads the OS */
  }
  reflect();
  location.reload();
}

/**
 * Keep `data-motion` in sync when the OS setting changes mid-session and there
 * is no explicit override. Returns a cleanup function.
 */
export function initMotionSync(): () => void {
  let mql: MediaQueryList | null = null;
  try {
    mql = matchMedia("(prefers-reduced-motion: reduce)");
  } catch {
    return () => {};
  }
  const apply = () => {
    if (getMotionOverride()) return; // an explicit choice was set at load
    reflect();
  };
  mql.addEventListener("change", apply);
  return () => mql?.removeEventListener("change", apply);
}
