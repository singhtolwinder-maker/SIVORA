/**
 * Restore an archive into a NON-PRODUCTION database, then verify it.
 *
 *   RESTORE_URI="mongodb://.../savora_staging" ALLOW_REMOTE_RESTORE=true \
 *     npm run db:restore -- --file=/path/savora-....archive.gz --yes
 *
 * Safety properties:
 *  - reads RESTORE_URI only; never falls back to MONGODB_URI;
 *  - refuses production (run it from a workstation, not a production host);
 *  - refuses a database whose name does not look like staging/restore/test
 *    unless ALLOW_RESTORE_ANY_DB=true (deliberate, for a scratch database);
 *  - never passes --drop, so it cannot remove collections that are absent from
 *    the archive;
 *  - requires --yes.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

import config from "../config/env.js";
import { assertSafeTarget, targetLabel } from "../utils/dbTarget.js";

function fail(message) {
  console.error(`[restore] ${message}`);
  process.exit(1);
}

const args = process.argv.slice(2);
const fileArg = args.find((arg) => arg.startsWith("--file="));
const file = fileArg ? path.resolve(fileArg.slice("--file=".length)) : "";

if (!args.includes("--yes")) {
  fail("Refusing to restore without --yes. Re-run with --yes once you have confirmed the target.");
}
if (!file || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
  fail("Pass an existing archive with --file=/absolute/path/to/archive.gz.");
}

const uri = process.env.RESTORE_URI;
if (!uri) {
  fail("RESTORE_URI is required. This script never falls back to MONGODB_URI, to avoid restoring into the wrong database.");
}

if (process.env.NODE_ENV === "production" || config.isProduction) {
  fail("Restore is disabled when NODE_ENV=production. Run it from a workstation against staging.");
}

const target = assertSafeTarget(uri, {
  action: "restore",
  writes: true,
  destructive: true,
  nodeEnv: "development",
  allowRemote: process.env.ALLOW_REMOTE_RESTORE === "true",
  allowProductionWrite: false,
  allowProductionDestructive: false,
});

const looksLikeScratch = /(staging|stage|restore|test|scratch|audit|preview)/i.test(target.database);
if (!looksLikeScratch && process.env.ALLOW_RESTORE_ANY_DB !== "true") {
  fail(
    `Database "${target.database}" on ${targetLabel(target)} does not look like staging/restore/test. ` +
      "Set ALLOW_RESTORE_ANY_DB=true only for a database you know is disposable.",
  );
}

console.info(`[restore] archive ${file}`);
console.info(`[restore] target ${targetLabel(target)} (remote, non-production)`);
console.info("[restore] no --drop flag is used; existing extra collections are left untouched.");

const result = spawnSync(
  "mongorestore",
  ["--uri", uri, `--archive=${file}`, "--gzip", "--stopOnError"],
  { stdio: ["ignore", "inherit", "inherit"], shell: false },
);

if (result.error?.code === "ENOENT") {
  fail("mongorestore was not found on PATH. Install MongoDB Database Tools, then retry.");
}
if (result.error) {
  fail(`mongorestore could not start: ${result.error.message}`);
}
if (result.status !== 0) {
  fail(`mongorestore exited with status ${result.status}. The target may be incomplete; inspect it before use.`);
}

console.info("[restore] finished. Verify the restored data with:");
console.info("[restore]   RESTORE_URI=\"<same URI>\" npm run db:verify");
