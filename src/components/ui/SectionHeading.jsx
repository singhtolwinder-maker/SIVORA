import { Reveal } from "./Reveal";

/**
 * Section masthead.
 *
 * A numbered hairline, the section name in small caps, then a large serif
 * statement set against a short standfirst in the opposite column. Numbering
 * the sections gives the page the feel of a printed menu; the asymmetry stops
 * every section from opening with the same centred title block.
 */
export function SectionHeading({
  index,
  eyebrow,
  title,
  copy,
  id,
  tone = "paper",
  className = "",
  children,
}) {
  const dark = tone === "dark";

  return (
    <Reveal
      className={`border-t pt-5 ${dark ? "border-cream/20" : "border-ink/15"} ${className}`}
    >
      <p
        className={`label ${dark ? "text-cream/70" : "text-stone-soft"} flex-wrap`}
      >
        {index && (
          <span className={dark ? "text-rust-light" : "text-rust"}>{index}</span>
        )}
        <span
          aria-hidden="true"
          className={`h-px w-6 ${dark ? "bg-cream/25" : "bg-ink/25"}`}
        />
        <span>{eyebrow}</span>
      </p>

      <div className="mt-7 grid gap-6 lg:grid-cols-[minmax(0,1.12fr)_minmax(0,0.72fr)] lg:items-end lg:gap-20">
        <h2
          id={id}
          className={`display max-w-[17ch] text-balance text-[2.5rem] sm:text-[3.3rem] lg:text-[4rem] ${
            dark ? "text-cream" : "text-ink"
          }`}
        >
          {title}
        </h2>

        <div className={`max-w-sm lg:justify-self-end lg:pb-2 ${dark ? "text-cream/70" : "text-stone"}`}>
          {copy && <p className="text-[14.5px] leading-[1.75]">{copy}</p>}
          {children}
        </div>
      </div>
    </Reveal>
  );
}

export default SectionHeading;
