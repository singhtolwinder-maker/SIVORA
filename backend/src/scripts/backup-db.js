/**
 * Create a compressed, timestamped MongoDB archive outside the repository.
 *
 *   SAVORA_BACKUP_DIR=/path/outside/repo npm run db:backup
 *
 * Requires `mongodump` (MongoDB Database Tools) on PATH. Read-only against the
 * database: a backup never writes to Mongo. Credentials are passed to the tool
 * and are never printed.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import config from "../config/env.js";
import { assertSafeTarget } from "../utils/dbTarget.js";

const backendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const projectRoot = path.dirname(backendRoot);

function fail(message) {
  console.error(`[backup] ${message}`);
  process.exit(1);
}

function isInside(candidate, root) {
  const relative = path.relative(root, candidate);
  return relative === "" || (!relative.startsWith("..") && !path.isAbsolute(relative));
}

const directory = process.env.SAVORA_BACKUP_DIR;
if (!directory) {
  fail(
    "SAVORA_BACKUP_DIR is required. Point it at a directory outside this repository " +
      "(for example an encrypted external volume synced to your backup provider).",
  );
}

const resolved = path.resolve(directory);
if (isInside(resolved, backendRoot) || isInside(resolved, projectRoot)) {
  fail(
    `SAVORA_BACKUP_DIR (${resolved}) is inside the repository. Backups must live outside it ` +
      "so they are never committed or uploaded with the source.",
  );
}

const target = assertSafeTarget(config.MONGODB_URI, { action: "backup", writes: false });
fs.mkdirSync(resolved, { recursive: true });

const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\..+$/, "");
const file = path.join(resolved, `savora-${target.database}-${stamp}.archive.gz`);

console.info(`[backup] dumping ${target.label}${target.production ? " (production)" : ""} to ${file}`);

const result = spawnSync(
  "mongodump",
  ["--uri", config.MONGODB_URI, `--archive=${file}`, "--gzip"],
  { stdio: ["ignore", "inherit", "inherit"], shell: false },
);

if (result.error?.code === "ENOENT") {
  fail("mongodump was not found on PATH. Install MongoDB Database Tools, then retry.");
}
if (result.error) {
  fail(`mongodump could not start: ${result.error.message}`);
}
if (result.status !== 0) {
  // A partial archive is worse than none: it looks like a backup.
  fs.rmSync(file, { force: true });
  fail(`mongodump exited with status ${result.status}. No archive was kept.`);
}

const bytes = fs.statSync(file).size;
if (bytes === 0) {
  fs.rmSync(file, { force: true });
  fail("mongodump produced an empty archive. No backup was kept.");
}

console.info(`[backup] wrote ${file} (${(bytes / 1024 / 1024).toFixed(1)} MiB).`);
console.info("[backup] copy this archive to off-site storage and verify it with `npm run db:verify` after a restore.");
