import { ArrowRight, Flame, Leaf, UtensilsCrossed } from "lucide-react";
import { Reveal } from "./ui/Reveal";
import { Magnetic } from "./ui/Magnetic";
import { ResponsiveImage } from "./ui/ResponsiveImage";

const courses = [
  { number: "I", name: "Raw & Cured", copy: "Hudson Valley trout, smoked crème fraîche, rye crisp" },
  { number: "II", name: "The Butcher's Cut", copy: "45-day ribeye, bone marrow butter, charred spring onion" },
  { number: "III", name: "The Finish", copy: "Burnt honey cheesecake, bourbon caramel, sea salt" },
];

const notes = [
  { icon: Flame, label: "Live oak only" },
  { icon: Leaf, label: "Market-led produce" },
  { icon: UtensilsCrossed, label: "Eight seats nightly" },
];

export function ChefSpecial() {
  return (
    <section
      id="chef"
      aria-labelledby="chef-heading"
      className="relative scroll-mt-20 overflow-hidden bg-ink py-20 lg:py-28"
    >
      <div className="section-shell relative">
        <div className="grid gap-12 lg:grid-cols-[1.04fr_0.96fr] lg:gap-20">
          {/* Copy */}
          <div>
            <Reveal>
              <p className="label flex-wrap text-cream/60">
                <span className="text-rust-light">03</span>
                <span aria-hidden="true" className="h-px w-6 bg-cream/25" />
                <span>Chef&rsquo;s Table</span>
              </p>

              <h2
                id="chef-heading"
                className="display mt-7 max-w-[14ch] text-[2.6rem] text-cream sm:text-[3.4rem] lg:text-[3.9rem]"
              >
                The butcher&rsquo;s selection.
              </h2>

              <p className="mt-6 max-w-lg text-[15px] leading-[1.8] text-cream/70">
                Three courses written each morning around what the butcher and the market bring in.
                No printed menu, no repeats — just one table, one seating, and whatever the fire
                decides.
              </p>
            </Reveal>

            <Reveal delay={0.08} className="mt-10 border-t border-cream/20">
              <p className="label py-3 text-cream/45">Tonight&rsquo;s three courses</p>
              {courses.map((course) => (
                <div
                  key={course.number}
                  className="group grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4 border-t border-cream/15 py-4 sm:grid-cols-[2.6rem_minmax(0,1fr)]"
                >
                  <span className="pt-1 font-serif text-[13px] text-rust-light">{course.number}</span>
                  <div className="min-w-0">
                    <p className="font-serif text-[1.3rem] font-light leading-snug text-cream">
                      {course.name}
                    </p>
                    <p className="mt-1 text-[12.5px] leading-[1.7] text-cream/65">{course.copy}</p>
                  </div>
                </div>
              ))}
            </Reveal>

            <Reveal delay={0.12} className="mt-8">
              <div className="flex flex-wrap items-end justify-between gap-6 border-t border-cream/20 pt-6">
                <div>
                  <p className="font-serif text-[2.2rem] font-light leading-none text-cream">
                    $185
                    <span className="ml-2 align-baseline font-sans text-[9.5px] uppercase tracking-[0.2em] text-cream/50">
                      per guest
                    </span>
                  </p>
                  <p className="mt-2 text-[11px] text-cream/55">
                    Wine pairing $95 · eight seats nightly
                  </p>
                </div>
                <Magnetic>
                  <a href="#reserve" className="btn-gold">
                    Book the Chef&rsquo;s Table
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </a>
                </Magnetic>
              </div>

              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-3">
                {notes.map((note) => {
                  const Icon = note.icon;
                  return (
                    <li
                      key={note.label}
                      className="inline-flex items-center gap-2 text-[9.5px] uppercase tracking-[0.18em] text-cream/55"
                    >
                      <Icon className="size-3.5 text-rust-light" aria-hidden="true" />
                      {note.label}
                    </li>
                  );
                })}
              </ul>
            </Reveal>
          </div>

          {/* Portrait */}
          <Reveal delay={0.06} className="lg:order-last">
            <div className="relative overflow-hidden bg-ink-soft">
              <ResponsiveImage
                src="/images/chef-pass.jpg"
                alt="SAVORA's chef slicing a rested ribeye under the pass lights"
                sizes="(min-width: 1024px) 42vw, 100vw"
                loading="lazy"
                decoding="async"
                className="aspect-[4/5] w-full object-cover transition-transform duration-[1600ms] ease-silk hover:scale-[1.03]"
              />
              <span className="absolute left-0 top-0 bg-rust px-3 py-1.5 text-[9px] uppercase tracking-[0.22em] text-paper">
                At the pass
              </span>
            </div>

            <blockquote className="mt-6 border-l-2 border-rust pl-5">
              <p className="font-serif text-[1.3rem] font-light leading-[1.45] text-cream sm:text-[1.5rem]">
                &ldquo;A steak is only as good as the thirty seconds before you serve it.&rdquo;
              </p>
              <footer className="mt-3 text-[9.5px] uppercase tracking-[0.22em] text-cream/50">
                Elena Marchetti · Executive Chef
              </footer>
            </blockquote>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

export default ChefSpecial;
