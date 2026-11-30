import { motion } from "motion/react";
import { Reveal } from "./ui/Reveal";
import { ResponsiveImage } from "./ui/ResponsiveImage";

const principles = [
  {
    number: "01",
    title: "Twenty-eight days",
    copy: "USDA Prime beef rests in our Himalayan salt room until the flavour turns deep and nutty.",
  },
  {
    number: "02",
    title: "Live oak, never gas",
    copy: "Everything meets the open grill — white oak and hickory, lit at four in the afternoon.",
  },
  {
    number: "03",
    title: "Butchered in-house",
    copy: "Cut each morning by our chef, so every plate can be traced back to the animal and the farm.",
  },
  {
    number: "04",
    title: "A cellar of 240",
    copy: "Napa classics, old-world Burgundy and a bourbon wall chosen by our sommelier.",
  },
];

export function Features() {
  return (
    <section
      id="story"
      aria-labelledby="story-heading"
      className="relative scroll-mt-20 overflow-hidden bg-paper-2 py-20 lg:py-28"
    >
      <div className="section-shell relative">
        <div className="grid gap-12 lg:grid-cols-[1.06fr_0.94fr] lg:gap-20">
          {/* Copy */}
          <div className="lg:pt-2">
            <Reveal>
              <p className="label flex-wrap text-stone-soft">
                <span className="text-rust">02</span>
                <span aria-hidden="true" className="h-px w-6 bg-ink/25" />
                <span>Our Story</span>
              </p>

              <h2
                id="story-heading"
                className="display mt-7 max-w-[15ch] text-[2.6rem] sm:text-[3.4rem] lg:text-[3.9rem]"
              >
                Fire, patience and the American table.
              </h2>

              <p className="mt-6 max-w-lg text-[15px] leading-[1.8] text-stone">
                SAVORA began with a simple idea: take the food America grew up on and give it the
                rigour of a fine-dining kitchen. Nothing rushed, nothing frozen, nothing wasted.
                Eleven years later the room is bigger, the cellar is deeper, and the fire still
                starts at four.
              </p>
            </Reveal>

            <div className="mt-10 border-t border-ink/15">
              {principles.map((principle, i) => (
                <Reveal key={principle.number} delay={i * 0.05}>
                  <div className="grid grid-cols-[2.2rem_minmax(0,1fr)] gap-x-3 border-b border-ink/15 py-5 sm:grid-cols-[2.5rem_minmax(0,1fr)] sm:gap-x-5">
                    <span className="pt-1 font-mono text-[9.5px] tracking-[0.18em] text-rust">
                      {principle.number}
                    </span>
                    <div>
                      <h3 className="font-serif text-[1.3rem] font-light leading-snug text-ink">
                        {principle.title}
                      </h3>
                      <p className="mt-1.5 max-w-md text-[12.5px] leading-[1.7] text-stone">
                        {principle.copy}
                      </p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>

            <Reveal delay={0.1} className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-3">
              <p className="font-serif text-[2rem] leading-none text-ink">
                4.9
                <span className="ml-2 align-baseline font-sans text-[9.5px] uppercase tracking-[0.18em] text-stone-soft">
                  from 2,400 guests
                </span>
              </p>
              <p className="font-serif text-[2rem] leading-none text-ink">
                11
                <span className="ml-2 align-baseline font-sans text-[9.5px] uppercase tracking-[0.18em] text-stone-soft">
                  years on Hudson
                </span>
              </p>
            </Reveal>
          </div>

          {/* Image */}
          <Reveal delay={0.08} className="relative lg:pt-16">
            <div className="relative overflow-hidden bg-paper-3">
              <motion.div
                initial={{ scale: 1.08 }}
                whileInView={{ scale: 1 }}
                viewport={{ once: true, margin: "-80px" }}
                transition={{ duration: 1.6, ease: [0.16, 1, 0.3, 1] }}
                className="aspect-[4/5] w-full"
              >
                <ResponsiveImage
                  src="/images/room-interior.jpg"
                  alt="The SAVORA dining room before service, set with linen and glassware"
                  sizes="(min-width: 1024px) 42vw, 100vw"
                  loading="lazy"
                  decoding="async"
                  className="size-full object-cover"
                />
              </motion.div>
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-4 border-t border-ink/20 pt-3 text-[9px] uppercase tracking-[0.2em] text-stone-soft">
              <span>The room · set by hand every afternoon</span>
              <span>4:45 PM</span>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default Features;
