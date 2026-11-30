import { Reveal } from "./Reveal";

/**
 * Shared masthead: a hairline rule, the section name in small caps, then a
 * large serif statement with the standfirst set in the opposite column. The
 * asymmetry is the point — it reads like a printed page header rather than a
 * centred title block repeated on every section.
 */
export function SectionHeading({
  eyebrow,
  title,
  copy,
  id,
  className = "",
  children,
}) {
  return (
    <Reveal className={`border-t border-line/70 pt-6 ${className}`}>
      <div className="grid gap-7 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.72fr)] lg:items-end lg:gap-16">
        <div>
          <p className="eyebrow">
            <span className="h-px w-7 bg-gold/70" aria-hidden="true" />
            {eyebrow}
          </p>
          <h2
            id={id}
            className="mt-5 max-w-[20ch] font-serif text-[2.45rem] font-light leading-[1.02] tracking-[-0.015em] text-cream sm:text-[3.15rem] lg:text-[3.7rem]"
          >
            {title}
          </h2>
        </div>

        <div className="max-w-sm lg:justify-self-end lg:pb-2">
          {copy && <p className="text-[14px] leading-relaxed text-sand sm:text-[15px]">{copy}</p>}
          {children}
        </div>
      </div>
    </Reveal>
  );
}

export default SectionHeading;
