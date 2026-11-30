import { ArrowRight } from "lucide-react";
import { Reveal } from "./ui/Reveal";
import { SectionHeading } from "./ui/SectionHeading";

const experiences = [
  {
    id: "dining-room",
    name: "The Dining Room",
    price: "$65",
    unit: "per guest",
    blurb: "Our seasonal three-course menu, served under low light in the main room.",
    features: [
      "Three courses, chef's choice",
      "Prime cuts & wood-fired mains",
      "Wine pairing · $45",
      "Seating every 30 minutes",
    ],
    cta: "Reserve a Table",
    href: "#reserve",
    featured: false,
  },
  {
    id: "chefs-table",
    name: "The Chef's Table",
    price: "$185",
    unit: "per guest",
    blurb:
      "Eight seats at the pass, seven courses, and the full story of every plate from the chef himself.",
    features: [
      "Seven-course tasting menu",
      "Front-row seat at the open fire",
      "Sommelier pairing · $95",
      "Signed menu to take home",
    ],
    cta: "Book the Counter",
    href: "#reserve",
    featured: true,
  },
  {
    id: "private-dining",
    name: "Private Dining",
    price: "$1,200",
    unit: "per room, from",
    blurb: "The Library room, curtained and quiet, for celebrations that deserve their own service.",
    features: [
      "Up to 40 seated guests",
      "Dedicated captain & sommelier",
      "Custom printed menus",
      "A/V and projector included",
    ],
    cta: "Enquire Now",
    href: "#contact",
    featured: false,
  },
];

export function Experiences() {
  return (
    <section
      id="experiences"
      aria-labelledby="experiences-heading"
      className="relative scroll-mt-24 overflow-hidden border-t border-line/60 bg-ink py-20 lg:py-28"
    >
      <div className="section-shell relative">
        <SectionHeading
          id="experiences-heading"
          eyebrow="How to Dine"
          title={
            <>
              Three ways to sit
              <br />
              at our table.
            </>
          }
          copy="Prices are per guest unless noted. Tax and service are additional; every experience includes the full room."
        />

        <div className="mt-14 border-t border-line/70">
          {experiences.map((experience, i) => (
            <Reveal key={experience.id} className="border-b border-line/70">
              <div className="grid gap-6 py-9 lg:grid-cols-[2.5rem_minmax(0,1.05fr)_minmax(0,0.95fr)_auto] lg:items-start lg:gap-10 lg:py-11">
                <span className="font-mono text-[10px] tracking-[0.22em] text-gold/60 lg:pt-3">
                  {String(i + 1).padStart(2, "0")}
                </span>

                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h3 className="font-serif text-[1.7rem] font-light leading-tight text-cream sm:text-[2rem]">
                      {experience.name}
                    </h3>
                    {experience.featured && (
                      <span className="border border-gold/40 px-2 py-0.5 text-[8px] font-medium uppercase tracking-[0.24em] text-gold-light">
                        Most requested
                      </span>
                    )}
                  </div>
                  <p className="mt-2 max-w-sm text-[13px] leading-relaxed text-sand/80">
                    {experience.blurb}
                  </p>
                </div>

                <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:pt-1">
                  {experience.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-baseline gap-2.5 text-[12px] leading-relaxed text-cream/70"
                    >
                      <span className="h-px w-3 shrink-0 translate-y-[-3px] bg-gold/50" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="flex items-end justify-between gap-8 lg:flex-col lg:items-end lg:gap-3">
                  <p className="whitespace-nowrap font-serif text-[2rem] font-light leading-none text-gold-light">
                    {experience.price}
                    <span className="ml-2 align-middle text-[9px] uppercase tracking-[0.2em] text-sand/55">
                      {experience.unit}
                    </span>
                  </p>
                  <a
                    href={experience.href}
                    className="group inline-flex items-center gap-2 pb-1 text-[10px] uppercase tracking-[0.2em] text-cream/70 transition-colors hover:text-gold-light"
                  >
                    {experience.cta}
                    <ArrowRight
                      className="size-3.5 transition-transform duration-500 ease-silk group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </a>
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal delay={0.1} className="mt-8 text-[11px] leading-relaxed text-sand/70">
          Parties of seven or more are seated in the Library room. Dietary requirements handled with
          24 hours&rsquo; notice.
        </Reveal>
      </div>
    </section>
  );
}

export default Experiences;
