import nodemailer from "nodemailer";

import config from "../config/env.js";
import { hasMailTransport, setMailTransport } from "./mailer.js";

/**
 * The real sender. `utils/mailer.js` decides what to send and when; this module
 * is the only place that talks SMTP.
 *
 * A transport is built from SMTP_URL, so no secret appears in code, in a log or
 * in a test. Nothing connects until the first message, so a wrong URL fails on
 * the first reset request with a readable reason instead of at boot.
 */

/** Build a nodemailer transport, or null when no URL is set. */
export function createSmtpTransport(smtpUrl) {
  if (!smtpUrl) return null;
  return nodemailer.createTransport(smtpUrl);
}

/**
 * Turn a transport into the sender the mailer expects. Resolves only when the
 * server accepted the message; a rejected recipient is an error, so callers
 * never report a delivery that did not happen.
 */
export function senderFromTransport(transport, from) {
  return async ({ to, subject, text }) => {
    const info = await transport.sendMail({ from, to, subject, text });
    const accepted = info?.accepted?.length ?? 0;
    const rejected = info?.rejected?.length ?? 0;
    if (accepted === 0 || rejected > 0) {
      throw new Error("the mail server did not accept the message");
    }
    return info;
  };
}

/**
 * Register the SMTP sender at boot when SMTP_URL is configured. Returns the
 * transport, or null when there is nothing to register, so the caller can log
 * the difference. Never prints the URL: it can hold a password.
 */
export function registerSmtpTransport() {
  if (hasMailTransport()) return null;
  if (!config.SMTP_URL) return null;

  const transport = createSmtpTransport(config.SMTP_URL);
  setMailTransport(senderFromTransport(transport, config.MAIL_FROM));

  return {
    host: transport.options?.host ?? "unknown host",
    port: transport.options?.port ?? "default port",
    secure: Boolean(transport.options?.secure),
  };
}

export default { createSmtpTransport, senderFromTransport, registerSmtpTransport };
