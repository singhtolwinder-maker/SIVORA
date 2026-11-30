import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { lockBodyScroll } from "@/lib/scrollLock";

/**
 * Short branded curtain shown while the hero photography decodes. It waits for
 * the window load event but never holds the page for more than 2.4s.
 */
export function Preloader() {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(!reduce);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (reduce) return;
    const started = Date.now();
    let finished = false;
    let closeTimer = null;

    const finish = () => {
      if (finished) return;
      finished = true;
      const elapsed = Date.now() - started;
      const wait = Math.max(0, 900 - elapsed);
      closeTimer = window.setTimeout(() => setOpen(false), wait);
    };

    const fallback = window.setTimeout(finish, 2400);
    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });

    return () => {
      window.clearTimeout(fallback);
      if (closeTimer !== null) window.clearTimeout(closeTimer);
      window.removeEventListener("load", finish);
    };
  }, [reduce]);

  // One reference-counted lock for the whole app, so a drawer opened while the
  // curtain is up cannot leave the page frozen after both close.
  useEffect(() => {
    if (!open) return undefined;
    return lockBodyScroll();
  }, [open]);

  // The fade is a CSS transition rather than an animation library's exit: those
  // are driven by rAF, which a covered or background tab throttles, and an exit
  // that never reports completion would leave a translucent curtain and its
  // wordmark sitting over the page. The timer guarantees the node is removed.
  // The curtain is also decorative only (pointerEvents none) so it can never
  // swallow a click, even in that throttled state.
  useEffect(() => {
    if (open) return undefined;
    const timer = window.setTimeout(() => setGone(true), 800);
    return () => window.clearTimeout(timer);
  }, [open]);

  if (reduce || gone) return null;

  return (
    <div
      aria-hidden="true"
      style={{ pointerEvents: "none" }}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center bg-paper transition-opacity duration-700 ease-out ${
        open ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="grain pointer-events-none absolute inset-0 opacity-[0.035]" />
      <motion.p
        initial={{ opacity: 0, y: 16, letterSpacing: "0.2em" }}
        animate={{ opacity: 1, y: 0, letterSpacing: "0.4em" }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1] }}
        className="font-serif text-2xl tracking-[0.2em] text-ink sm:text-3xl"
      >
        SAVORA
      </motion.p>
      <motion.span
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1] }}
        className="mt-6 h-px w-40 origin-left bg-gradient-to-r from-transparent via-rust to-transparent"
      />
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.35, duration: 0.8 }}
        className="mt-5 text-[9px] uppercase tracking-[0.32em] text-stone-soft"
      >
        West Village · New York
      </motion.p>
    </div>
  );
}

export default Preloader;
