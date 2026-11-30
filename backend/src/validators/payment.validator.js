import { z } from "zod";
import { objectId } from "./common.js";

export const createIntentSchema = z
  .object({
    orderId: objectId,
  })
  .strict();

export const verifyPaymentSchema = z
  .object({
    orderId: objectId,
    // Optional: the client may name the intent it just used. The server still
    // checks it against the order's stored intent, never trusts it on its own.
    paymentIntentId: z.string().trim().min(8).max(200).optional(),
  })
  .strict();

export const confirmPaymentSchema = z
  .object({
    orderId: objectId,
    paymentIntentId: z.string().trim().min(8).max(200),
  })
  .strict();
