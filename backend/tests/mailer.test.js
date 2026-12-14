import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  hasMailTransport,
  resetMailTransport,
  safeMailReason,
  sendPasswordResetEmail,
  sendReservationConfirmation,
  setMailTransport,
  transportProblem,
} from "../src/utils/mailer.js";

/**
 * The gap these tests cover: SMTP_URL was absent from the environment schema, so
 * `config.SMTP_URL` was always undefined and production password-reset mail
 * could never be delivered — while the endpoint still answered "a link is on its
 * way". No real message is sent here: the transport is injected.
 */

const VALID_SMTP_URL = "smtps://relay.example.com:465";

function snapshotEnv(keys) {
  return Object.fromEntries(keys.map((key) => [key, process.env[key]]));
}

function restoreEnv(snapshot) {
  for (const [key, value] of Object.entries(snapshot)) {
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
}

async function loadConfig(query) {
  const module = await import(`../src/config/env.js?${query}`);
  return module.default;
}

afterEach(() => {
  resetMailTransport();
});

describe("SMTP_URL configuration", () => {
  const KEYS = ["NODE_ENV", "SMTP_URL", "EMAIL_DELIVERY_REQUIRED"];

  it("stops a production boot when delivery is required and SMTP_URL is missing", async () => {
    const previous = snapshotEnv(KEYS);
    process.env.NODE_ENV = "production";
    process.env.EMAIL_DELIVERY_REQUIRED = "true";
    delete process.env.SMTP_URL;

    try {
      await assert.rejects(loadConfig("smtp-required"), /SMTP_URL is required in production/);
    } finally {
      restoreEnv(previous);
    }
  });

  it("accepts a valid smtps URL in production", async () => {
    const previous = snapshotEnv(KEYS);
    process.env.NODE_ENV = "production";
    delete process.env.EMAIL_DELIVERY_REQUIRED;
    process.env.SMTP_URL = VALID_SMTP_URL;

    try {
      const config = await loadConfig("smtp-valid");
      assert.equal(config.SMTP_URL, VALID_SMTP_URL);
      assert.equal(config.isProduction, true);
      // No credential or host is echoed in the warnings for a valid setting.
      assert.equal(
        config.warnings.some((warning) => warning.includes("relay.example.com")),
        false,
      );
    } finally {
      restoreEnv(previous);
    }
  });

  it("rejects a URL that is not smtp:// or smtps://", async () => {
    const previous = snapshotEnv(KEYS);
    process.env.NODE_ENV = "production";
    delete process.env.EMAIL_DELIVERY_REQUIRED;
    process.env.SMTP_URL = "http://relay.example.com:465";

    try {
      await assert.rejects(loadConfig("smtp-invalid-scheme"), /Use smtp:\/\//);
    } finally {
      restoreEnv(previous);
    }
  });

  it("still boots in production without SMTP_URL, and warns that reset mail cannot be delivered", async () => {
    const previous = snapshotEnv(KEYS);
    process.env.NODE_ENV = "production";
    delete process.env.EMAIL_DELIVERY_REQUIRED;
    delete process.env.SMTP_URL;

    try {
      const config = await loadConfig("smtp-warning");
      assert.equal(config.SMTP_URL, undefined);
      assert.ok(
        config.warnings.some((warning) => warning.includes("SMTP_URL")),
        "a missing SMTP_URL must be reported in the boot warnings",
      );
    } finally {
      restoreEnv(previous);
    }
  });

  it("keeps development unchanged: no SMTP_URL is fine", async () => {
    const previous = snapshotEnv(KEYS);
    process.env.NODE_ENV = "development";
    delete process.env.SMTP_URL;

    try {
      const config = await loadConfig("smtp-dev");
      assert.equal(config.SMTP_URL, undefined);
      assert.equal(config.isProduction, false);
    } finally {
      restoreEnv(previous);
    }
  });
});

describe("mail delivery reporting", () => {
  it("names the missing configuration instead of claiming a send", () => {
    const missing = transportProblem({ isProduction: true, smtpUrl: undefined, hasTransport: false });
    assert.match(missing, /No mail transport configured/);
    assert.match(missing, /SMTP_URL/);

    const unwired = transportProblem({
      isProduction: true,
      smtpUrl: VALID_SMTP_URL,
      hasTransport: false,
    });
    assert.match(unwired, /no mail transport adapter is registered/);

    assert.equal(
      transportProblem({ isProduction: false, smtpUrl: undefined, hasTransport: false }),
      null,
    );
    assert.equal(
      transportProblem({ isProduction: true, smtpUrl: VALID_SMTP_URL, hasTransport: true }),
      null,
    );
  });

  it("reports a reset only when the transport accepted the message", async () => {
    const sent = [];
    setMailTransport(async (message) => {
      sent.push(message);
    });
    assert.equal(hasMailTransport(), true);

    const url = await sendPasswordResetEmail({
      user: { name: "Ada", email: "ada@example.com" },
      token: "reset-token-123",
    });

    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, "ada@example.com");
    assert.match(sent[0].subject, /reset/i);
    assert.match(url, /reset-token-123/);
    assert.equal(sent[0].text.includes("reset-token-123"), true);
  });

  it("does not swallow a delivery failure", async () => {
    setMailTransport(async () => {
      throw new Error("550 mailbox unavailable");
    });

    await assert.rejects(
      sendPasswordResetEmail({ user: { name: "Ada", email: "ada@example.com" }, token: "abc" }),
      /550 mailbox unavailable/,
    );
  });

  it("keeps a failing reservation confirmation from breaking the booking", async () => {
    setMailTransport(async () => {
      throw new Error("smtp timeout");
    });

    await assert.doesNotReject(
      sendReservationConfirmation({
        reservation: {
          reservationCode: "SV-ABC123",
          date: "2026-12-20",
          time: "19:00",
          partySize: 2,
          guest: { name: "Ada", email: "ada@example.com" },
        },
      }),
    );
  });

  it("redacts credentials and caps the length of a transport error", () => {
    const reason = safeMailReason(
      new Error(`connect ECONNREFUSED smtps://savora:s3cr3t-pass@smtp.example.com:465 ${"x".repeat(400)}`),
    );

    assert.equal(reason.includes("s3cr3t-pass"), false);
    assert.match(reason, /\/\/\*\*\*@smtp\.example\.com/);
    assert.ok(reason.length <= 201);
  });
});
