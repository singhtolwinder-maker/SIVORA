import { useCallback, useEffect, useRef, useState } from "react";
import { lockBodyScroll } from "@/lib/scrollLock";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Expand, X } from "lucide-react";
import { Reveal } from "./ui/Reveal";
import { SectionHeading } from "./ui/SectionHeading";
import { ResponsiveImage } from "./ui/ResponsiveImage";

const shots = [
  {
    src: "/images/interior-night.jpg",
    alt: "The SAVORA dining room at night, lit by amber pendant lamps",
    caption: "The dining room",
    note: "Service, 7:40 PM",
  },
  {
    src: "/images/chef-pass.jpg",
    alt: "A chef slicing a rested ribeye at the pass",
    caption: "At the pass",
    note: "Elena, second cut",
  },
  {
    src: "/images/dish-ribeye.jpg",
    alt: "Dry-aged ribeye with herb butter",
    caption: "28-day ribeye",
    note: "White oak embers",
  },
  {
    src: "/images/bar-whiskey.jpg",
    alt: "A bourbon old fashioned on the walnut bar",
    caption: "The bourbon wall",
    note: "240 labels",
  },
  {
    src: "/images/dish-filet.jpg",
    alt: "Filet mignon with bordelaise and potato purée",
    caption: "Filet, bordelaise",
    note: "Center cut, 8 oz",
  },
  {
    src: "/images/dish-fries.jpg",
    alt: "Truffle parmesan fries with garlic aioli",
    caption: "Truffle fries",
    note: "Hand cut, twice fried",
  },
  {
    src: "/images/dish-mac-cheese.jpg",
    alt: "Lobster mac and cheese under a panko crust",
    caption: "Lobster mac",
    note: "Maine lobster",
  },
  {
    src: "/images/room-interior.jpg",
    alt: "The dining room before service, tables set with linen and glassware",
    caption: "Before service",
    note: "Set by hand, 4:45 PM",
  },
];

function Frame({ shot, index, className, height, onOpen, lastFocusedRef }) {
  return (
    <Reveal delay={(index % 3) * 0.05} className={className}>
      <button
        type="button"
        onClick={(event) => {
          lastFocusedRef.current = event.currentTarget;
          onOpen(index);
        }}
        className="group block w-full text-left"
        aria-label={`View larger: ${shot.caption}`}
      >
        <span className={`relative block w-full overflow-hidden bg-paper-3 ${height}`}>
          <ResponsiveImage
            src={shot.src}
            alt={shot.alt}
            sizes="(min-width: 1024px) 50vw, (min-width: 640px) 50vw, 100vw"
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-[1200ms] ease-silk group-hover:scale-[1.04]"
          />
          <span className="absolute right-0 top-0 inline-flex size-8 items-center justify-center bg-white/90 text-ink opacity-0 transition-opacity duration-300 group-hover:opacity-100 group-focus-visible:opacity-100">
            <Expand className="size-3.5" aria-hidden="true" />
          </span>
        </span>
        <span className="mt-2.5 flex items-baseline justify-between gap-3 border-t border-ink/15 pt-2">
          <span className="text-[10px] uppercase tracking-[0.18em] text-ink">{shot.caption}</span>
          <span className="text-[9px] uppercase tracking-[0.16em] text-stone-soft">{shot.note}</span>
        </span>
      </button>
    </Reveal>
  );
}

export function Gallery() {
  const [index, setIndex] = useState(null);
  const open = index !== null;
  const closeRef = useRef(null);
  const lastFocusedRef = useRef(null);

  const close = useCallback(() => setIndex(null), []);
  const step = useCallback(
    (direction) =>
      setIndex((current) =>
        current === null ? null : (current + direction + shots.length) % shots.length,
      ),
    [],
  );

  useEffect(() => {
    if (!open) return;
    const unlock = lockBodyScroll();
    const trigger = lastFocusedRef.current;
    closeRef.current?.focus();

    const onKey = (event) => {
      if (event.key === "Escape") close();
      if (event.key === "ArrowRight") step(1);
      if (event.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", onKey);

    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
      trigger?.focus?.({ preventScroll: true });
    };
  }, [open, close, step]);

  const active = open ? shots[index] : null;

  return (
    <section
      id="gallery"
      aria-labelledby="gallery-heading"
      className="relative scroll-mt-20 overflow-hidden bg-paper py-20 lg:py-28"
    >
      <div className="section-shell">
        <SectionHeading
          id="gallery-heading"
          index="04"
          eyebrow="The Room"
          title={
            <>
              Low light,
              <br />
              long evenings.
            </>
          }
          copy="Oak, leather and candlelight. A contact sheet from the dining room, the pass and the bar — photographed across one week of service."
        />

        <div className="mt-12 space-y-4 sm:space-y-5">
          {/* Row one — the room leads */}
          <div className="grid gap-4 sm:grid-cols-12 sm:gap-5">
            <Frame
              shot={shots[0]}
              index={0}
              className="sm:col-span-7"
              height="h-[15rem] sm:h-[22rem] lg:h-[26rem]"
              onOpen={setIndex}
              lastFocusedRef={lastFocusedRef}
            />
            <Frame
              shot={shots[1]}
              index={1}
              className="sm:col-span-5"
              height="h-[15rem] sm:h-[22rem] lg:h-[26rem]"
              onOpen={setIndex}
              lastFocusedRef={lastFocusedRef}
            />
          </div>

          {/* Row two — three plates */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-12 sm:gap-5">
            <Frame
              shot={shots[2]}
              index={2}
              className="sm:col-span-4"
              height="h-[13rem] sm:h-[19rem] lg:h-[21rem]"
              onOpen={setIndex}
              lastFocusedRef={lastFocusedRef}
            />
            <Frame
              shot={shots[3]}
              index={3}
              className="sm:col-span-4"
              height="h-[13rem] sm:h-[19rem] lg:h-[21rem]"
              onOpen={setIndex}
              lastFocusedRef={lastFocusedRef}
            />
            <Frame
              shot={shots[4]}
              index={4}
              className="col-span-2 sm:col-span-4"
              height="h-[15rem] sm:h-[19rem] lg:h-[21rem]"
              onOpen={setIndex}
              lastFocusedRef={lastFocusedRef}
            />
          </div>

          {/* Row three — detail shots */}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-12 sm:gap-5">
            <Frame
              shot={shots[5]}
              index={5}
              className="col-span-2 sm:col-span-5"
              height="h-[11rem] sm:h-[15rem] lg:h-[17rem]"
              onOpen={setIndex}
              lastFocusedRef={lastFocusedRef}
            />
            <Frame
              shot={shots[6]}
              index={6}
              className="sm:col-span-3"
              height="h-[11rem] sm:h-[15rem] lg:h-[17rem]"
              onOpen={setIndex}
              lastFocusedRef={lastFocusedRef}
            />
            <Frame
              shot={shots[7]}
              index={7}
              className="sm:col-span-4"
              height="h-[11rem] sm:h-[15rem] lg:h-[17rem]"
              onOpen={setIndex}
              lastFocusedRef={lastFocusedRef}
            />
          </div>
        </div>
      </div>

      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="fixed inset-0 z-[95] flex flex-col bg-ink/95 backdrop-blur-xl"
            role="dialog"
            aria-modal="true"
            aria-label={`Gallery: ${active.caption}`}
          >
            <div className="flex items-center justify-between px-5 py-4 sm:px-8">
              <span className="text-[10px] uppercase tracking-[0.26em] text-cream/60">
                {String(index + 1).padStart(2, "0")} / {String(shots.length).padStart(2, "0")}
                <span className="ml-4 hidden text-cream/40 sm:inline">{active.caption}</span>
              </span>
              <button
                ref={closeRef}
                type="button"
                onClick={close}
                aria-label="Close gallery"
                className="inline-flex size-9 items-center justify-center text-cream/80 transition-colors hover:text-rust-light"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex min-h-0 flex-1 items-center justify-center px-3 pb-3 sm:px-8">
              <motion.figure
                key={active.src}
                initial={{ opacity: 0, scale: 0.985 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
                className="flex max-h-full w-full max-w-4xl flex-col"
              >
                <ResponsiveImage
                  src={active.src}
                  alt={active.alt}
                  sizes="(min-width: 896px) 896px, 100vw"
                  className="max-h-[70svh] w-full object-contain"
                />
                <figcaption className="mt-4 flex items-baseline justify-between gap-4 border-t border-cream/15 pt-3">
                  <span className="text-[10px] uppercase tracking-[0.22em] text-cream/80">
                    {active.caption}
                  </span>
                  <span className="text-[9px] uppercase tracking-[0.2em] text-cream/45">{active.note}</span>
                </figcaption>
              </motion.figure>
            </div>

            <div className="flex items-center justify-center gap-2 pb-7">
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous image"
                className="inline-flex size-10 items-center justify-center border border-cream/25 text-cream/80 transition-colors hover:border-cream hover:text-cream"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next image"
                className="inline-flex size-10 items-center justify-center border border-cream/25 text-cream/80 transition-colors hover:border-cream hover:text-cream"
              >
                <ArrowRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export default Gallery;
