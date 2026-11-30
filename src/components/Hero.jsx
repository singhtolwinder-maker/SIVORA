import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { ResponsiveImage } from "./ui/ResponsiveImage";

const EASE = [0.16, 1, 0.3, 1];

const facts = [
  { value: "28", unit: "days", label: "Dry-aged in-house" },
  { value: "Oak", unit: "only", label: "No gas, ever" },
  { value: "240", unit: "labels", label: "Cellar & bourbon" },
];

const line = {
  hidden: { y: "110%" },
  visible: (i) => ({
    y: "0%",
    transition: { duration: 1.1, delay: 0.1 + i * 0.11, ease: EASE },
  }),
};

export function Hero() {
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imageY = useTransform(scrollYProgress, [0, 1], ["0%", "9%"]);

  return (
    <section
      ref={ref}
      id="home"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden bg-paper"
    >
      <div className="grid lg:min-h-[clamp(40rem,84svh,54rem)] lg:grid-cols-[1.04fr_0.96fr]">
        {/* Statement column */}
        <div className="flex flex-col justify-between px-5 pb-12 pt-28 sm:px-8 sm:pt-32 lg:px-12 lg:pb-14 lg:pt-36">
          <div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.1 }}
              className="label flex-wrap text-stone-soft"
            >
              <span className="text-rust">Est. 2024</span>
              <span aria-hidden="true" className="h-px w-6 bg-ink/25" />
              <span>West Village, New York</span>
            </motion.p>

            <h1
              id="hero-heading"
              className="display mt-7 text-[3.05rem] leading-[0.9] sm:text-[4.4rem] lg:text-[4.5rem] xl:text-[5.4rem]"
            >
              <span className="block overflow-hidden pb-[0.2em]">
                <motion.span custom={0} variants={line} initial="hidden" animate="visible" className="block">
                  The fire
                </motion.span>
              </span>
              <span className="-mt-[0.1em] block overflow-hidden pb-[0.2em]">
                <motion.span custom={1} variants={line} initial="hidden" animate="visible" className="block">
                  is the
                </motion.span>
              </span>
              <span className="-mt-[0.1em] block overflow-hidden pb-[0.24em]">
                <motion.span
                  custom={2}
                  variants={line}
                  initial="hidden"
                  animate="visible"
                  className="block italic text-rust"
                >
                  seasoning.
                </motion.span>
              </span>
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.55, ease: EASE }}
              className="mt-7 max-w-md text-[15px] leading-[1.75] text-stone sm:text-[16.5px]"
            >
              Wood-fired American cooking on Hudson Street. Beef aged in our own salt room, Gulf
              seafood landed that morning, and a dining room built for long evenings.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, delay: 0.7, ease: EASE }}
              className="mt-9 flex flex-col items-stretch gap-2.5 xl:flex-row xl:items-center"
            >
              <a href="#reserve" className="btn-gold">
                Reserve a Table
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </a>
              <a href="#menu" className="btn-ghost">
                See Tonight&rsquo;s Menu
                <ArrowUpRight className="size-3.5" aria-hidden="true" />
              </a>
            </motion.div>
          </div>

          {/* Ledger strip */}
          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 1, delay: 0.85 }}
            className="mt-14 grid grid-cols-3 gap-4 border-t border-ink/15 pt-5 sm:gap-6 lg:mt-20"
          >
            {facts.map((fact) => (
              <div key={fact.label}>
                <dd className="font-serif text-[1.55rem] leading-none text-ink sm:text-[1.8rem]">
                  {fact.value}
                  <span className="ml-1.5 align-baseline text-[9.5px] font-sans uppercase tracking-[0.18em] text-stone-soft">
                    {fact.unit}
                  </span>
                </dd>
                <dt className="mt-2 text-[9px] uppercase leading-snug tracking-[0.18em] text-stone-soft">
                  {fact.label}
                </dt>
              </div>
            ))}
          </motion.dl>
        </div>

        {/* Photograph */}
        <div className="relative mt-10 min-h-[62svh] overflow-hidden bg-ink-soft sm:min-h-[70svh] lg:mt-0 lg:min-h-full">
          <motion.div style={reduce ? undefined : { y: imageY }} className="absolute inset-0 scale-[1.04]">
            <ResponsiveImage
              src="/images/interior-night.jpg"
              alt="The SAVORA dining room at night, lit by amber pendant lamps"
              sizes="(min-width: 1024px) 48vw, 100vw"
              width="1392"
              height="752"
              fetchPriority="high"
              decoding="async"
              className="size-full object-cover object-center"
            />
          </motion.div>

          {/* A paper service slip pinned over the photograph. */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.9, ease: EASE }}
            className="absolute inset-x-5 bottom-5 border-l-2 border-rust bg-paper/95 p-5 backdrop-blur-sm sm:inset-x-auto sm:bottom-8 sm:left-8 sm:w-[19rem] sm:p-6"
          >
            <p className="label text-rust">Tonight at Savora</p>
            <p className="mt-2.5 font-serif text-[1.35rem] font-light leading-[1.25] text-ink">
              Fire lit at five.
              <br />
              Tables until nine-thirty.
            </p>
            <dl className="mt-4 space-y-1.5 border-t border-ink/15 pt-3 text-[11px] text-stone">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="uppercase tracking-[0.16em] text-stone-soft">Kitchen</dt>
                <dd className="tabular">5:00 – 11:30 PM</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="uppercase tracking-[0.16em] text-stone-soft">Bar</dt>
                <dd>Walk-ins welcome</dd>
              </div>
            </dl>
          </motion.div>
        </div>
      </div>
    </section>
  );
}

export default Hero;
