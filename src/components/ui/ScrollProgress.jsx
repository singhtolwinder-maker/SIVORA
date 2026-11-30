import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { AnimatePresence, motion, useReducedMotion, useScroll, useSpring } from "motion/react";

/** Hairline rust reading-progress bar pinned to the top of the viewport. */
export function ScrollProgress() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden="true"
      style={{ scaleX }}
      className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[2px] origin-left bg-rust/80"
    />
  );
}

/** Circular back-to-top button that appears once the hero is behind you. */
export function BackToTop() {
  const [scrolled, setScrolled] = useState(false);
  const [atFooter, setAtFooter] = useState(false);
  const reduce = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    // The footer carries its own “Back to top” link; hiding the floating
    // button there keeps one control instead of two in the same corner.
    const footer = document.getElementById("contact");
    const observer =
      footer && typeof IntersectionObserver !== "undefined"
        ? new IntersectionObserver(([entry]) => setAtFooter(entry.isIntersecting))
        : null;
    if (footer && observer) observer.observe(footer);

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer?.disconnect();
    };
  }, []);

  const visible = scrolled && !atFooter;

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={() =>
            window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" })
          }
          initial={{ opacity: 0, scale: 0.8, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 12 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          aria-label="Back to top"
          className="fixed bottom-6 right-6 z-[65] hidden size-11 items-center justify-center border border-ink/20 bg-white/90 text-ink shadow-[0_18px_40px_-20px_rgba(20,20,20,0.5)] backdrop-blur-md transition-colors duration-300 hover:border-rust hover:bg-rust hover:text-paper md:bottom-8 md:right-8 md:inline-flex"
        >
          <ArrowUp className="size-4" aria-hidden="true" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
