import mongoose from "mongoose";
import config from "../config/env.js";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { assertSafeTarget } from "../utils/dbTarget.js";

// Import every model so mongoose knows about them before syncing.
import "../models/User.js";
import "../models/MenuItem.js";
import "../models/Cart.js";
import "../models/Order.js";
import "../models/Reservation.js";
import "../models/ReservationSlot.js";
import "../models/ContactMessage.js";
import "../models/PaymentEvent.js";

async function main() {
  try {
    const target = assertSafeTarget(config.MONGODB_URI, {
      action: "sync-indexes",
      writes: true,
      destructive: true,
    });
    console.info(`[indexes] target ${target.label}${target.production ? " (production)" : ""}.`);
    await connectDatabase();
    for (const model of Object.values(mongoose.models)) {
      const result = await model.syncIndexes();
      console.info(`[indexes] ${model.modelName}: ${result.length} index synced.`);
    }
    await disconnectDatabase();
    process.exit(0);
  } catch (error) {
    console.error("[indexes] failed:", error);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  }
}

main();

