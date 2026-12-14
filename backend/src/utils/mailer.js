import config from "../config/env.js";

/**
 * Outbound mail. This project ships with a console transport so local
 * development and tests never depend on an SMTP account. Wire a real provider
 * (Resend, SES, Postmark, SMTP) with `setMailTransport` — the call sites only
 * need a recipient, subject and text.
 *
 * Delivery is only ever reported as successful when a transport accepted the
 * message. SMTP_URL alone is configuration, not a sender: without an adapter
 * production fails loudly instead of returning a success message for mail that
 * never left the process.
 */

const MAX_REASON_LENGTH = 200;

let transport = null;

/** Register the real sender. Pass null to remove it (used by tests). */
export function setMailTransport(next) {
  transport = typeof next === "function" ? next : null;
}

export function resetMailTransport() {
  transport = null;
}

export function hasMailTransport() {
  return typeof transport === "function";
}

/**
 * A transport error can carry a host, a username or a full SMTP URL. Keep the
 * reason short and strip anything that looks like credentials in a URL, so a
 * failure can be logged without leaking a secret.
 */
export function safeMailReason(error) {
  const raw = String(error?.message || error?.code || "unknown error");
  const redacted = raw
    .replace(/\/\/[^\s/@]*@/g, "//***@")
    .replace(/\s+/g, " ")
    .trim();
  return redacted.length > MAX_REASON_LENGTH ? `${redacted.slice(0, MAX_REASON_LENGTH)}…` : redacted;
}

/**
 * Why delivery cannot happen, or null when a transport can accept a message.
 * Exported so the decision can be tested without a live server or mail account.
 */
export function transportProblem({ isProduction, smtpUrl, hasTransport }) {
  if (hasTransport) return null;
  if (!isProduction) return null;
  return smtpUrl
    ? "SMTP_URL is set but no mail transport adapter is registered (see utils/mailer.js)."
    : "No mail transport configured (set SMTP_URL and register an adapter in utils/mailer.js).";
}

async function deliver({ to, subject, text }) {
  if (hasMailTransport()) {
    await transport({ to, subject, text });
    return;
  }

  // Never pretend an email was sent in production.
  const problem = transportProblem({
    isProduction: config.isProduction,
    smtpUrl: config.SMTP_URL,
    hasTransport: false,
  });
  if (problem) throw new Error(problem);

  if (config.isTest) return;

  // Log the envelope only, and not the recipient: the address identifies a
  // customer, and the body can contain password-reset tokens. Neither belongs
  // in a log sink, even in development.
  console.info(`[mail] envelope: to=<redacted> subject="${subject}" body=<redacted>`);
}

export async function sendPasswordResetEmail({ user, token }) {
  const url = `${config.APP_URL.replace(/\/$/, "")}/reset-password?token=${encodeURIComponent(token)}`;
  const text = [
    `Hello ${user.name},`,
    "",
    "We received a request to reset your SAVORA password. The link below is valid for 30 minutes:",
    url,
    "",
    "If you did not ask for this, you can ignore this email — your password stays unchanged.",
  ].join("\n");

  await deliver({ to: user.email, subject: "Reset your SAVORA password", text });
  return url;
}

export async function sendReservationConfirmation({ reservation }) {
  const text = [
    `Hello ${reservation.guest.name},`,
    "",
    `Your table request is in: ${reservation.date} at ${reservation.time} for ${reservation.partySize} guest(s).`,
    `Reference: ${reservation.reservationCode}`,
    "",
    "We confirm every booking by email during service hours. Reply to this message for changes.",
  ].join("\n");

  try {
    await deliver({ to: reservation.guest.email, subject: `SAVORA reservation ${reservation.reservationCode}`, text });
  } catch (error) {
    // Booking must not fail because mail is unavailable; log for follow-up.
    console.warn(`[mail] reservation confirmation failed: ${error.message}`);
  }
}

export default {
  sendPasswordResetEmail,
  sendReservationConfirmation,
  setMailTransport,
  resetMailTransport,
  hasMailTransport,
};
