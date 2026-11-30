import { useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CalendarCheck, Check, Clock, MapPin, Phone, Users } from "lucide-react";
import { api } from "../lib/api";
import { Reveal } from "./ui/Reveal";

const times = ["5:00 PM", "5:30 PM", "6:00 PM", "6:30 PM", "7:00 PM", "7:30 PM", "8:00 PM", "8:30 PM", "9:00 PM", "9:30 PM"];
const partySizes = ["1 guest", "2 guests", "3 guests", "4 guests", "5 guests", "6 guests", "7+ guests"];
const occasions = ["No occasion", "Birthday", "Anniversary", "Business dinner", "Celebration"];

const today = new Date().toISOString().slice(0, 10);

/** "7:00 PM" -> "19:00", the 24h format the API expects. */
function to24Hour(label) {
  const [clock, meridiem] = label.split(" ");
  const [hour, minute] = clock.split(":").map(Number);
  const hours = meridiem === "PM" ? (hour % 12) + 12 : hour % 12;
  return `${String(hours).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** "4 guests" -> 4; "7+ guests" -> 7 (the team calls for larger parties). */
function toPartySize(label) {
  return Number.parseInt(label, 10) || 1;
}

const emptyForm = {
  name: "",
  email: "",
  phone: "",
  date: "",
  time: "",
  guests: "2 guests",
  occasion: "No occasion",
  notes: "",
};

function validate(values) {
  const errors = {};

  if (!values.name.trim()) errors.name = "Please tell us your name.";
  else if (values.name.trim().length < 2) errors.name = "That name looks a little short.";

  if (!values.email.trim()) errors.email = "We need an email to confirm.";
  else if (!/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(values.email.trim())) errors.email = "Check the email address.";

  if (values.phone.trim() && !/^[+()\d\s-]{7,18}$/.test(values.phone.trim()))
    errors.phone = "Use digits, spaces or + ( ) - only.";

  if (!values.date) errors.date = "Choose a date.";
  else if (values.date < today) errors.date = "That date has already passed.";

  if (!values.time) errors.time = "Choose a seating time.";

  return errors;
}

const fieldOrder = ["name", "email", "phone", "date", "time"];

export function Reservation() {
  const [values, setValues] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [submitted, setSubmitted] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");
  const formRef = useRef(null);

  const update = (field) => (event) => {
    setValues((current) => ({ ...current, [field]: event.target.value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    const found = validate(values);
    setErrors(found);
    setFormError("");

    if (Object.keys(found).length > 0) {
      const first = fieldOrder.find((field) => found[field]);
      if (first) formRef.current?.querySelector(`[name="${first}"]`)?.focus();
      return;
    }

    setSubmitting(true);
    try {
      const response = await api.createReservation({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        date: values.date,
        time: to24Hour(values.time),
        partySize: toPartySize(values.guests),
        occasion: values.occasion === "No occasion" ? "" : values.occasion,
        notes: values.notes.trim(),
      });

      setSubmitted({ ...values, code: response?.data?.reservationCode ?? "" });
    } catch (error) {
      // Field-level validation comes back as `details`; anything else is shown
      // as a single message above the button.
      const details = Array.isArray(error?.details) ? error.details : [];
      const mapped = details.reduce((accumulator, detail) => {
        if (detail?.field && !accumulator[detail.field]) accumulator[detail.field] = detail.message;
        return accumulator;
      }, {});

      if (Object.keys(mapped).length > 0) {
        setErrors(mapped);
        const first = fieldOrder.find((field) => mapped[field]);
        if (first) formRef.current?.querySelector(`[name="${first}"]`)?.focus();
      } else {
        setFormError(error?.message || "We could not reach the reservation desk. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setValues(emptyForm);
    setErrors({});
    setFormError("");
    setSubmitted(null);
  };

  const prettyDate = useMemo(() => {
    if (!submitted?.date) return "";
    const date = new Date(`${submitted.date}T12:00:00`);
    return date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  }, [submitted]);

  return (
    <section
      id="reserve"
      aria-labelledby="reserve-heading"
      className="relative scroll-mt-20 overflow-hidden bg-paper py-20 lg:py-28"
    >
      <div className="section-shell relative grid gap-12 lg:grid-cols-[0.82fr_1.18fr] lg:gap-16">
        {/* Details */}
        <div>
                    <Reveal>
            <p className="label flex-wrap text-stone-soft">
              <span className="text-rust">07</span>
              <span aria-hidden="true" className="h-px w-6 bg-ink/25" />
              <span>Reservations</span>
            </p>
            <h2
              id="reserve-heading"
              className="display mt-7 text-[2.6rem] sm:text-[3.3rem] lg:text-[3.7rem]"
            >
              Your table,
              <br /> waiting.
            </h2>
            <p className="mt-5 max-w-sm text-[14.5px] leading-[1.75] text-stone">
              We hold every table for fifteen minutes. For parties of seven or more, our team will
              call to arrange the Library room.
            </p>
          </Reveal>

          <Reveal delay={0.12} className="mt-9 border-t border-ink/15">
            {[
              { icon: Clock, title: "Hours", copy: "Tue – Sun · 5:00 PM – 11:30 PM\nMonday closed" },
              { icon: MapPin, title: "Find us", copy: "1428 Hudson Street\nNew York, NY 10013" },
              { icon: Phone, title: "Prefer to call", copy: "(212) 555-0184", href: "tel:+12125550184" },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex gap-4 border-b border-ink/15 py-4">
                  <span className="mt-0.5 text-rust">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[9px] uppercase tracking-[0.22em] text-stone-soft">{item.title}</p>
                    {item.href ? (
                      <a
                        href={item.href}
                        className="mt-1 inline-block font-serif text-[1.15rem] text-ink transition-colors hover:text-rust"
                      >
                        {item.copy}
                      </a>
                    ) : (
                      <p className="mt-1 whitespace-pre-line text-[13px] leading-relaxed text-stone">
                        {item.copy}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </Reveal>

          <Reveal delay={0.18} className="mt-6 border-l-2 border-rust pl-5">
            <p className="text-[9px] uppercase tracking-[0.22em] text-rust">Private dining</p>
            <p className="mt-2 text-[12.5px] leading-[1.7] text-stone">
              The Library room seats up to 40 with a dedicated captain and sommelier. Ask for
              <a
                href="mailto:reservations@savora.com"
                className="mx-1 text-ink underline decoration-ink/25 underline-offset-4 transition-colors hover:text-rust"
              >
                reservations@savora.com
              </a>
              and we&rsquo;ll send the room pack.
            </p>
          </Reveal>
        </div>

        {/* Form */}
        <Reveal delay={0.08}>
          <div className="form-inverse relative bg-ink p-6 sm:p-9 lg:p-10">
            <AnimatePresence mode="wait">
              {submitted ? (
                <motion.div
                  key="success"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="flex min-h-[26rem] flex-col items-center justify-center text-center"
                  role="status"
                >
                  <span className="inline-flex size-12 items-center justify-center border border-rust-light/50 text-rust-light">
                    <Check className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-6 font-serif text-[2rem] font-light text-cream">Table requested</h3>
                  <p className="mt-3 max-w-sm text-[13.5px] leading-relaxed text-cream/70">
                    Thank you, {submitted.name.split(" ")[0]}. We&rsquo;ve noted your request and will
                    confirm by email within the hour.
                  </p>

                  <dl className="mt-7 w-full max-w-sm divide-y divide-cream/15 border-y border-cream/15 text-left">
                    {[
                      { icon: CalendarCheck, label: "Date", value: prettyDate },
                      { icon: Clock, label: "Seating", value: submitted.time },
                      { icon: Users, label: "Party", value: submitted.guests },
                    ].map((row) => {
                      const Icon = row.icon;
                      return (
                        <div key={row.label} className="flex items-center justify-between gap-4 py-3">
                          <dt className="inline-flex items-center gap-2 text-[9.5px] uppercase tracking-[0.2em] text-cream/55">
                            <Icon className="size-3.5 text-rust-light/80" aria-hidden="true" />
                            {row.label}
                          </dt>
                          <dd className="text-[13px] text-cream/90">{row.value}</dd>
                        </div>
                      );
                    })}
                  </dl>

                  <p className="mt-5 text-[11px] text-cream/50">
                    We&rsquo;ll confirm by email at {submitted.email} within the hour.
                  </p>

                  {submitted.code && (
                    <p className="mt-3 text-[9.5px] uppercase tracking-[0.22em] text-rust-light">
                      Reference{" "}
                      <span className="ml-1 font-mono text-xs normal-case tracking-normal text-cream/90">
                        {submitted.code}
                      </span>
                    </p>
                  )}

                  <button type="button" onClick={reset} className="btn-ghost-light mt-7">
                    Make another reservation
                  </button>
                </motion.div>
              ) : (
                <motion.form
                  key="form"
                  ref={formRef}
                  onSubmit={handleSubmit}
                  noValidate
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.35 }}
                  className="space-y-5"
                >
                  <div className="flex items-center justify-between border-b border-cream/15 pb-4">
                    <p className="text-[9.5px] uppercase tracking-[0.24em] text-cream/70">Book a table</p>
                    <p className="text-[9px] uppercase tracking-[0.22em] text-cream/40">≈ 5 minutes</p>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="res-name" className="field-label">
                        Full name
                      </label>
                      <input
                        id="res-name"
                        name="name"
                        type="text"
                        autoComplete="name"
                        placeholder="Your full name"
                        value={values.name}
                        onChange={update("name")}
                        aria-invalid={Boolean(errors.name)}
                        aria-describedby={errors.name ? "res-name-error" : undefined}
                        className={`field ${errors.name ? "border-destructive/70" : ""}`}
                      />
                      {errors.name && (
                        <p id="res-name-error" className="mt-1.5 text-[11px] text-rust-light">
                          {errors.name}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="res-email" className="field-label">
                        Email
                      </label>
                      <input
                        id="res-email"
                        name="email"
                        type="email"
                        autoComplete="email"
                        placeholder="you@example.com"
                        value={values.email}
                        onChange={update("email")}
                        aria-invalid={Boolean(errors.email)}
                        aria-describedby={errors.email ? "res-email-error" : undefined}
                        className={`field ${errors.email ? "border-destructive/70" : ""}`}
                      />
                      {errors.email && (
                        <p id="res-email-error" className="mt-1.5 text-[11px] text-rust-light">
                          {errors.email}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="res-phone" className="field-label">
                        Phone <span className="normal-case tracking-normal text-cream/35">(optional)</span>
                      </label>
                      <input
                        id="res-phone"
                        name="phone"
                        type="tel"
                        autoComplete="tel"
                        placeholder="(212) 000-0000"
                        value={values.phone}
                        onChange={update("phone")}
                        aria-invalid={Boolean(errors.phone)}
                        aria-describedby={errors.phone ? "res-phone-error" : undefined}
                        className={`field ${errors.phone ? "border-destructive/70" : ""}`}
                      />
                      {errors.phone && (
                        <p id="res-phone-error" className="mt-1.5 text-[11px] text-rust-light">
                          {errors.phone}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="res-guests" className="field-label">
                        Party size
                      </label>
                      <select
                        id="res-guests"
                        name="guests"
                        value={values.guests}
                        onChange={update("guests")}
                        className="field appearance-none bg-[length:14px] bg-[right_1rem_center] bg-no-repeat pr-10"
                        style={{
                          backgroundImage:
                            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23B3ADA2' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")",
                        }}
                      >
                        {partySizes.map((size) => (
                          <option key={size} value={size} className="bg-ink">
                            {size}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="res-date" className="field-label">
                        Date
                      </label>
                      <input
                        id="res-date"
                        name="date"
                        type="date"
                        min={today}
                        value={values.date}
                        onChange={update("date")}
                        aria-invalid={Boolean(errors.date)}
                        aria-describedby={errors.date ? "res-date-error" : undefined}
                        className={`field [color-scheme:dark] ${errors.date ? "border-destructive/70" : ""}`}
                      />
                      {errors.date && (
                        <p id="res-date-error" className="mt-1.5 text-[11px] text-rust-light">
                          {errors.date}
                        </p>
                      )}
                    </div>

                    <div>
                      <label htmlFor="res-time" className="field-label">
                        Seating
                      </label>
                      <select
                        id="res-time"
                        name="time"
                        value={values.time}
                        onChange={update("time")}
                        aria-invalid={Boolean(errors.time)}
                        aria-describedby={errors.time ? "res-time-error" : undefined}
                        className={`field appearance-none bg-[length:14px] bg-[right_1rem_center] bg-no-repeat pr-10 ${
                          errors.time ? "border-destructive/70" : ""
                        }`}
                        style={{
                          backgroundImage:
                            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23B3ADA2' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")",
                        }}
                      >
                        <option value="" className="bg-ink">
                          Choose a time
                        </option>
                        {times.map((time) => (
                          <option key={time} value={time} className="bg-ink">
                            {time}
                          </option>
                        ))}
                      </select>
                      {errors.time && (
                        <p id="res-time-error" className="mt-1.5 text-[11px] text-rust-light">
                          {errors.time}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid gap-5 sm:grid-cols-2">
                    <div>
                      <label htmlFor="res-occasion" className="field-label">
                        Occasion
                      </label>
                      <select
                        id="res-occasion"
                        name="occasion"
                        value={values.occasion}
                        onChange={update("occasion")}
                        className="field appearance-none bg-[length:14px] bg-[right_1rem_center] bg-no-repeat pr-10"
                        style={{
                          backgroundImage:
                            "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23B3ADA2' stroke-width='2' stroke-linecap='round'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E\")",
                        }}
                      >
                        {occasions.map((occasion) => (
                          <option key={occasion} value={occasion} className="bg-ink">
                            {occasion}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="res-notes" className="field-label">
                        Notes <span className="normal-case tracking-normal text-cream/35">(optional)</span>
                      </label>
                      <input
                        id="res-notes"
                        name="notes"
                        type="text"
                        placeholder="Allergies, seating, quiet table"
                        value={values.notes}
                        onChange={update("notes")}
                        className="field"
                      />
                    </div>
                  </div>

                  {formError && (
                    <p
                      role="alert"
                      className="border-l-2 border-destructive bg-destructive/15 px-3 py-2 text-[12px] leading-relaxed text-rust-light"
                    >
                      {formError}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="btn-gold w-full disabled:pointer-events-none disabled:opacity-60"
                    disabled={submitting}
                    aria-busy={submitting}
                  >
                    {submitting ? "Requesting…" : "Request Reservation"}
                    <ArrowRight className="size-4" aria-hidden="true" />
                  </button>

                  <p className="text-center text-[10px] leading-relaxed text-cream/45">
                    This is a request, not a confirmed booking. We reply within the hour during
                    service.
                  </p>
                </motion.form>
              )}
            </AnimatePresence>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

export default Reservation;
