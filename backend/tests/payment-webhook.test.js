/**
 * Runs in its own process (Node's test runner starts one per file), so the
 * Stripe keys can be set before the service module — and its frozen config —
 * is loaded. No network request is made: constructEvent verifies the HMAC
 * locally and fails on the dummy signature below.
 */
process.env.STRIPE_SECRET_KEY = "sk_test_dummy";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_dummy";

import { it } from "node:test";
import assert from "node:assert/strict";

const { handleWebhook } = await import("../src/services/paymentService.js");

it("returns a generic message when webhook signature verification fails", async () => {
  await assert.rejects(
    () => handleWebhook(Buffer.from('{"id":"evt_test"}'), "t=1,v1=deadbeef"),
    (error) => {
      assert.equal(error.statusCode, 400);
      assert.equal(error.message, "Webhook signature verification failed.");
      assert.equal(error.message.includes("deadbeef"), false);
      return true;
    },
  );
});
