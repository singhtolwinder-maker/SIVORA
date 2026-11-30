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
      className="relative scroll-mt-20 overflow-hidden bg-paper-2 py-20 lg:py-28"
    >
      <div className="section-shell relative">
        <SectionHeading
          id="experiences-heading"
          index="06"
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

        <div className="mt-14 border-t border-ink/20">
          {experiences.map((experience, i) => (
            <Reveal key={experience.id} className="border-b border-ink/20">
              <div
                className={`grid gap-6 py-8 lg:grid-cols-[2.5rem_minmax(0,1fr)_minmax(0,0.9fr)_auto] lg:items-start lg:gap-10 lg:py-10 ${
                  experience.featured ? "border-l-2 border-rust pl-5 lg:pl-7" : "pl-0"
                }`}
              >
                <span className="font-mono text-[9.5px] tracking-[0.2em] text-rust lg:pt-2.5">
                  {String(i + 1).padStart(2, "0")}
                </span>

                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <h3 className="font-serif text-[1.6rem] font-light leading-tight text-ink sm:text-[1.95rem]">
                      {experience.name}
                    </h3>
                    {experience.featured && (
                      <span className="bg-rust px-2 py-0.5 text-[8px] font-semibold uppercase tracking-[0.2em] text-paper">
                        Most requested
                      </span>
                    )}
                  </div>
                  <p className="mt-2 max-w-sm text-[13px] leading-[1.7] text-stone">
                    {experience.blurb}
                  </p>
                </div>

                <ul className="grid gap-x-6 gap-y-1.5 sm:grid-cols-2 lg:pt-1.5">
                  {experience.features.map((feature) => (
                    <li
                      key={feature}
                      className="flex items-baseline gap-2.5 text-[12px] leading-relaxed text-stone"
                    >
                      <span className="h-px w-2.5 shrink-0 translate-y-[-3px] bg-olive/70" aria-hidden="true" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <div className="flex items-end justify-between gap-8 lg:flex-col lg:items-end lg:gap-3">
                  <p className="whitespace-nowrap font-serif text-[1.9rem] font-light leading-none text-ink">
                    {experience.price}
                    <span className="ml-2 align-middle font-sans text-[9px] uppercase tracking-[0.18em] text-stone-soft">
                      {experience.unit}
                    </span>
                  </p>
                  <a
                    href={experience.href}
                    className="group inline-flex items-center gap-2 pb-1 text-[10px] uppercase tracking-[0.18em] text-rust transition-colors hover:text-rust-deep"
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

        <Reveal delay={0.08} className="mt-7 text-[11.5px] leading-relaxed text-stone-soft">
          Parties of seven or more are seated in the Library room. Dietary requirements handled with
          24 hours&rsquo; notice.
        </Reveal>
      </div>
    </section>
  );
}

export default Experiences;
