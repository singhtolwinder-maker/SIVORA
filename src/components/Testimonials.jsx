import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, Star } from "lucide-react";
import { Reveal } from "./ui/Reveal";
import { SectionHeading } from "./ui/SectionHeading";

const reviews = [
  {
    quote:
      "The ribeye arrived still whispering from the grill. It is the best steak I have eaten in this city, and I have eaten a lot of them.",
    name: "Marcus Ellison",
    meta: "OpenTable · February",
    detail: "Dry-aged ribeye, 16 oz",
  },
  {
    quote:
      "We booked the chef's counter for an anniversary and ended up staying three hours. The service reads the table perfectly — warm, never hovering.",
    name: "Priya Raman",
    meta: "Google review · January",
    detail: "Chef's table, seven courses",
  },
  {
    quote:
      "Lobster mac that justifies the price, a bourbon list with real depth, and a room that makes you want to linger. We are regulars now.",
    name: "Daniel & Kate Whitmore",
    meta: "Resy · December",
    detail: "The Library room",
  },
];

const press = ["Michelin Guide", "Eater NY", "Time Out", "Bon Appétit", "The Infatuation"];

export function Testimonials() {
  const [index, setIndex] = useState(0);
  const review = reviews[index];

  const go = (direction) => setIndex((current) => (current + direction + reviews.length) % reviews.length);

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="relative scroll-mt-20 overflow-hidden bg-olive-deep py-20 lg:py-28"
    >
      <div className="section-shell relative">
        <SectionHeading
          id="reviews-heading"
          index="05"
          tone="dark"
          eyebrow="The Guest Book"
          title={
            <>
              What the room
              <br />
              says after.
            </>
          }
        >
          <div className="mt-5 flex items-center gap-3 text-[13px] text-cream/70">
            <span className="flex items-center gap-0.5" aria-hidden="true">
              {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} className="size-3 fill-rust-light text-rust-light" />
              ))}
            </span>
            <span>
              <span className="font-medium text-cream">4.9</span> from 2,400+ reviews
            </span>
          </div>
        </SectionHeading>

        <div className="mt-12 grid gap-10 border-t border-cream/20 pt-10 lg:grid-cols-[1.45fr_0.55fr] lg:gap-16">
          {/* Quote */}
          <div>
            <div className="min-h-[13rem] sm:min-h-[11rem]" aria-live="polite">
              <AnimatePresence mode="wait">
                <motion.blockquote
                  key={review.name}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
                >
                  <p className="font-serif text-[1.5rem] font-light leading-[1.35] text-cream sm:text-[2rem] lg:text-[2.35rem]">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                  <footer className="mt-7 flex flex-wrap items-center justify-between gap-4 border-t border-cream/20 pt-4">
                    <div>
                      <p className="text-[13px] text-cream">{review.name}</p>
                      <p className="mt-1 text-[9px] uppercase tracking-[0.22em] text-cream/50">
                        {review.meta}
                      </p>
                    </div>
                    <span className="flex items-center gap-0.5" aria-label="Rated 5 out of 5">
                      {[0, 1, 2, 3, 4].map((star) => (
                        <Star key={star} className="size-3 fill-rust-light text-rust-light" aria-hidden="true" />
                      ))}
                    </span>
                  </footer>
                </motion.blockquote>
              </AnimatePresence>
            </div>

            <div className="mt-6 flex items-center gap-2">
              <button
                type="button"
                onClick={() => go(-1)}
                aria-label="Previous review"
                className="inline-flex size-11 items-center justify-center border border-cream/25 text-cream/75 transition-colors hover:border-cream hover:text-cream"
              >
                <ArrowLeft className="size-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => go(1)}
                aria-label="Next review"
                className="inline-flex size-11 items-center justify-center border border-cream/25 text-cream/75 transition-colors hover:border-cream hover:text-cream"
              >
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </button>
              <span className="ml-2 font-mono text-[9.5px] tracking-[0.18em] text-cream/40">
                {String(index + 1).padStart(2, "0")} / {String(reviews.length).padStart(2, "0")}
              </span>
            </div>
          </div>

          {/* Guest rail */}
          <Reveal delay={0.08}>
            <p className="label text-cream/45">Choose a guest</p>
            <div className="mt-4 border-t border-cream/20">
              {reviews.map((item, i) => (
                <button
                  key={item.name}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-pressed={i === index}
                  className="group flex w-full items-baseline gap-4 border-b border-cream/15 py-4 text-left"
                >
                  <span
                    className={`font-mono text-[9px] tracking-[0.18em] transition-colors ${
                      i === index ? "text-rust-light" : "text-cream/35"
                    }`}
                  >
                    0{i + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className={`block font-serif text-[1.15rem] leading-snug transition-colors duration-300 ${
                        i === index ? "text-cream" : "text-cream/65 group-hover:text-cream"
                      }`}
                    >
                      {item.name}
                    </span>
                    <span className="mt-0.5 block text-[9px] uppercase tracking-[0.18em] text-cream/45">
                      {item.detail}
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </Reveal>
        </div>

        <Reveal delay={0.06} as="ul" className="mt-14 flex flex-wrap items-center gap-x-7 gap-y-3 border-t border-cream/20 pt-7">
          {press.map((name) => (
            <li
              key={name}
              className="text-[9.5px] uppercase tracking-[0.22em] text-cream/50 transition-colors duration-300 hover:text-cream"
            >
              {name}
            </li>
          ))}
        </Reveal>
      </div>
    </section>
  );
}

export default Testimonials;
