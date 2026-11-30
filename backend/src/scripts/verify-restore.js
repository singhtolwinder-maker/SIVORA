/**
 * Read-only check that a restore actually produced usable data.
 *
 *   RESTORE_URI="mongodb://.../savora_staging" npm run db:verify
 *
 * Connects to RESTORE_URI, lists collections and counts core documents. It
 * never writes, never drops and never accepts a production database name.
 */
import mongoose from "mongoose";

import config from "../config/env.js";
import { assertSafeTarget, targetLabel } from "../utils/dbTarget.js";

const REQUIRED_COLLECTIONS = ["users", "menuitems", "orders", "reservations"];

function fail(message) {
  console.error(`[verify] ${message}`);
  process.exit(1);
}

const uri = process.env.RESTORE_URI;
if (!uri) {
  fail("RESTORE_URI is required (the database that was restored).");
}
if (process.env.NODE_ENV === "production" || config.isProduction) {
  fail("Verification is disabled when NODE_ENV=production. Run it from a workstation against staging.");
}

const target = assertSafeTarget(uri, {
  action: "verify-restore",
  writes: false,
  nodeEnv: "development",
  allowRemote: process.env.ALLOW_REMOTE_RESTORE === "true",
});

const looksLikeScratch = /(staging|stage|restore|test|scratch|audit|preview)/i.test(target.database);
if (!looksLikeScratch && process.env.ALLOW_RESTORE_ANY_DB !== "true") {
  fail(
    `Database "${target.database}" does not look like staging/restore/test. ` +
      "Set ALLOW_RESTORE_ANY_DB=true only for a disposable database.",
  );
}

let connection;
try {
  connection = await mongoose.createConnection(uri, { serverSelectionTimeoutMS: 10_000 }).asPromise();
  const collections = (await connection.db.listCollections().toArray()).map((entry) => entry.name);
  const missing = REQUIRED_COLLECTIONS.filter((name) => !collections.includes(name));

  if (missing.length > 0) {
    fail(`Restored database ${targetLabel(target)} is missing: ${missing.join(", ")}.`);
  }

  const counts = {};
  for (const name of REQUIRED_COLLECTIONS) {
    counts[name] = await connection.db.collection(name).countDocuments();
  }

  console.info(`[verify] target ${targetLabel(target)}`);
  for (const [name, count] of Object.entries(counts)) {
    console.info(`[verify] ${name}: ${count}`);
  }

  if (counts.users === 0 || counts.menuitems === 0) {
    fail("Restore is not usable: users or menu items are empty.");
  }

  console.info("[verify] restore looks usable. Record the result in docs/DB_SAFETY.md.");
} catch (error) {
  console.error(`[verify] failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await connection?.close().catch(() => {});
}
