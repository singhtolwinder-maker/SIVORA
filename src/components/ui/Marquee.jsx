/**
 * Infinite press-strip. Two copies of the same list translate by -50% so the
 * loop is seamless; it pauses on hover and for reduced-motion visitors.
 */
export function Marquee({ items, className = "" }) {
  const row = (
    <ul className="flex shrink-0 items-center gap-8 pr-8 sm:gap-12 sm:pr-12">
      {items.map((item, i) => (
        <li key={`${item}-${i}`} className="flex shrink-0 items-center gap-8 sm:gap-12">
          <span className="whitespace-nowrap text-[10px] font-medium uppercase tracking-[0.24em] text-cream/85 sm:text-[11px]">
            {item}
          </span>
          <span className="size-1 shrink-0 rounded-full bg-rust-light/80" aria-hidden="true" />
        </li>
      ))}
    </ul>
  );

  return (
    <div className={`group relative overflow-hidden bg-olive-deep ${className}`}>
      <div className="mask-fade-x flex w-max animate-marquee-left py-4 group-hover:[animation-play-state:paused] motion-reduce:animate-none sm:py-5">
        {row}
        <div aria-hidden="true" className="flex">
          {row}
        </div>
      </div>
    </div>
  );
}

export default Marquee;
