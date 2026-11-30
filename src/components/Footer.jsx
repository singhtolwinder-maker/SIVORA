import { ArrowUpRight, Facebook, Instagram, Mail, MapPin, Phone, Twitter } from "lucide-react";
import { Magnetic } from "./ui/Magnetic";
import { ContactForm } from "./ContactForm";

const hours = [
  { day: "Tuesday – Thursday", time: "5:00 PM – 10:30 PM" },
  { day: "Friday – Saturday", time: "5:00 PM – 11:30 PM" },
  { day: "Sunday", time: "11:00 AM – 3:00 PM · 5:00 PM – 10:00 PM" },
  { day: "Monday", time: "Closed" },
];

const navigation = [
  { label: "Menu", href: "#menu" },
  { label: "Our Story", href: "#story" },
  { label: "Chef's Table", href: "#chef" },
  { label: "Gallery", href: "#gallery" },
  { label: "Experiences", href: "#experiences" },
];

const socials = [
  { label: "Instagram", href: "https://instagram.com", icon: Instagram },
  { label: "Facebook", href: "https://facebook.com", icon: Facebook },
  { label: "X", href: "https://x.com", icon: Twitter },
];

export function Footer() {
  return (
    <footer id="contact" className="relative scroll-mt-20 overflow-hidden bg-ink">
      {/* Closing band */}
      <div className="border-b border-cream/15">
        <div className="section-shell flex flex-col items-start gap-8 py-14 xl:flex-row xl:items-end xl:justify-between xl:py-16">
          <div>
            <p className="label flex-wrap text-cream/45">
              <span className="text-rust-light">08</span>
              <span aria-hidden="true" className="h-px w-6 bg-cream/25" />
              <span>Your table is waiting</span>
            </p>
            <h2 className="display mt-5 max-w-xl text-[2.5rem] text-cream sm:text-[3.2rem] lg:text-[3.6rem]">
              Join us for dinner tonight.
            </h2>
          </div>
          <div className="flex w-full flex-col items-stretch gap-2.5 sm:w-auto sm:flex-row sm:items-center">
            <a href="tel:+12125550184" className="btn-ghost-light">
              <Phone className="size-3.5" aria-hidden="true" />
              (212) 555-0184
            </a>
            <Magnetic>
              <a href="#reserve" className="btn-gold w-full sm:w-auto">
                Reserve a Table
              </a>
            </Magnetic>
          </div>
        </div>
      </div>

      {/* Main */}
      <div className="section-shell pb-10 pt-14 lg:pt-16">
        <div className="grid gap-12 md:grid-cols-2 xl:grid-cols-[1.5fr_1fr_1fr_1fr]">
          {/* Brand */}
          <div>
            <a href="#home" className="inline-flex items-baseline gap-1.5" aria-label="SAVORA, back to top">
              <span className="font-serif text-[1.55rem] leading-none tracking-[0.26em] text-cream">
                SAVORA
              </span>
              <span className="size-1.5 rounded-full bg-rust-light" aria-hidden="true" />
            </a>
            <p className="mt-3 text-[9px] uppercase tracking-[0.32em] text-cream/40">
              American Restaurant · Est. 2024
            </p>

            <p className="mt-6 max-w-xs text-[13px] leading-[1.75] text-cream/65">
              A wood-fired American kitchen in the West Village — dry-aged beef, Gulf seafood and a
              cellar built for long dinners.
            </p>

            <ul className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-[9px] uppercase tracking-[0.18em] text-cream/45">
              {["Wood-fired", "Dry-aged", "Full bar"].map((tag) => (
                <li key={tag} className="border-b border-cream/20 pb-0.5">
                  {tag}
                </li>
              ))}
            </ul>

            <div className="mt-7 flex items-center gap-2">
              {socials.map((social) => {
                const Icon = social.icon;
                return (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={`SAVORA on ${social.label}`}
                    className="inline-flex size-9 items-center justify-center border border-cream/20 text-cream/60 transition-colors duration-300 hover:border-rust-light hover:text-rust-light"
                  >
                    <Icon className="size-3.5" aria-hidden="true" />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Visit */}
          <div>
            <h3 className="text-[9px] font-medium uppercase tracking-[0.24em] text-cream/40">Visit</h3>
            <ul className="mt-5 space-y-4 text-[13px] text-cream/75">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-rust-light/80" aria-hidden="true" />
                <span className="leading-relaxed">
                  1428 Hudson Street
                  <br />
                  New York, NY 10013
                </span>
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 size-3.5 shrink-0 text-rust-light/80" aria-hidden="true" />
                <a href="tel:+12125550184" className="transition-colors hover:text-cream">
                  (212) 555-0184
                </a>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 size-3.5 shrink-0 text-rust-light/80" aria-hidden="true" />
                <a href="mailto:hello@savora.com" className="transition-colors hover:text-cream">
                  hello@savora.com
                </a>
              </li>
            </ul>
          </div>

          {/* Hours */}
          <div>
            <h3 className="text-[9px] font-medium uppercase tracking-[0.24em] text-cream/40">Hours</h3>
            <ul className="mt-5 space-y-3.5 text-[13px]">
              {hours.map((row) => (
                <li key={row.day} className="flex flex-col gap-0.5">
                  <span className="text-cream/80">{row.day}</span>
                  <span
                    className={`text-[11px] ${
                      row.time === "Closed" ? "text-rust-light/80" : "text-cream/45"
                    }`}
                  >
                    {row.time}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          {/* Explore */}
          <div>
            <h3 className="text-[9px] font-medium uppercase tracking-[0.24em] text-cream/40">Explore</h3>
            <ul className="mt-5 space-y-3 text-[13px]">
              {navigation.map((item) => (
                <li key={item.label}>
                  <a
                    href={item.href}
                    className="group inline-flex items-center gap-2 text-cream/70 transition-colors hover:text-cream"
                  >
                    {item.label}
                    <span
                      aria-hidden="true"
                      className="h-px w-0 bg-rust-light transition-all duration-300 group-hover:w-4"
                    />
                  </a>
                </li>
              ))}
            </ul>
            <a
              href="#reserve"
              className="mt-6 inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.22em] text-rust-light transition-colors hover:text-cream"
            >
              Reservations
              <ArrowUpRight className="size-3" aria-hidden="true" />
            </a>
          </div>
        </div>

        {/* Contact */}
        <div className="mt-14 grid gap-8 border border-cream/15 p-6 lg:grid-cols-[0.85fr_1.15fr] lg:p-9">
          <div>
            <p className="label flex-wrap text-cream/45">
              <span aria-hidden="true" className="size-1.5 translate-y-[-1px] bg-rust-light" />
              <span aria-hidden="true" className="h-px w-6 bg-cream/25" />
              <span>Write to us</span>
            </p>
            <h2 className="mt-4 font-serif text-[1.6rem] font-light leading-tight text-cream sm:text-[1.9rem]">
              Questions, private dining,
              <br />
              or just a hello.
            </h2>
            <p className="mt-4 max-w-sm text-[12.5px] leading-[1.75] text-cream/60">
              Send a note and our team will reply within one business day. For same-day tables, call
              us directly.
            </p>
            <div className="mt-6 space-y-2 text-[13px] text-cream/75">
              <a href="tel:+12125550184" className="flex items-center gap-2.5 transition-colors hover:text-cream">
                <Phone className="size-3.5 text-rust-light/80" aria-hidden="true" />
                (212) 555-0184
              </a>
              <a href="mailto:hello@savora.com" className="flex items-center gap-2.5 transition-colors hover:text-cream">
                <Mail className="size-3.5 text-rust-light/80" aria-hidden="true" />
                hello@savora.com
              </a>
            </div>
          </div>

          <ContactForm />
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-cream/15 pt-6 text-[10px] text-cream/40 sm:flex-row">
          <p>© {new Date().getFullYear()} SAVORA. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <a href="#home" className="transition-colors hover:text-cream">
              Back to top
            </a>
            <span aria-hidden="true">·</span>
            <span>West Village, New York</span>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
