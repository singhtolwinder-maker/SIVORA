import config from "../config/env.js";
import { parseMongoUri } from "./mongoUri.js";

/**
 * Central guard for every script that can read or change database data.
 *
 * The failure mode this exists for: an AI tool or a tired operator runs a
 * maintenance command with a production MONGODB_URI in scope. Refusing by
 * default, and naming the target without ever printing credentials, makes that
 * mistake loud instead of silent.
 *
 * Rules:
 *  - loopback databases are always allowed (local development and tests);
 *  - a remote database outside production requires ALLOW_REMOTE_DB=true;
 *  - writes in production require ALLOW_PRODUCTION_DB_WRITE=true;
 *  - destructive actions in production additionally require
 *    ALLOW_PRODUCTION_DESTRUCTIVE=true.
 *
 * Reads (a backup) are allowed in production; they do not pass `writes`.
 */

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

export function parseTarget(uri) {
  const parsed = parseMongoUri(uri);
  if (!parsed.valid) return { host: "", port: "", database: "(unknown)", hosts: [] };
  return {
    host: parsed.host,
    port: parsed.port,
    database: parsed.database,
    hosts: parsed.hosts,
  };
}

export function targetLabel(target) {
  if (Array.isArray(target.hosts) && target.hosts.length > 0) {
    return `${target.hosts
      .map((entry) => (entry.port ? `${entry.host}:${entry.port}` : entry.host))
      .join(",")}/${target.database}`;
  }
  return `${target.host}${target.port ? `:${target.port}` : ""}/${target.database}`;
}

function refuse(reason) {
  throw new Error(`[db-guard] ${reason}`);
}

export function assertSafeTarget(uri, options = {}) {
  const {
    action = "database operation",
    writes = true,
    destructive = false,
    nodeEnv = config.NODE_ENV,
    allowRemote = config.ALLOW_REMOTE_DB,
    allowProductionWrite = config.ALLOW_PRODUCTION_DB_WRITE,
    allowProductionDestructive = config.ALLOW_PRODUCTION_DESTRUCTIVE,
  } = options;

  const target = parseTarget(uri);
  if (!target.host) {
    refuse(`${action}: MONGODB_URI is not a valid connection string.`);
  }

  const label = targetLabel(target);
  const isProduction = nodeEnv === "production";
  // Every host must be loopback: a replica set with any remote member is remote.
  const isLoopback =
    target.hosts.length > 0 && target.hosts.every((entry) => LOOPBACK_HOSTS.has(entry.host));

  if (isLoopback) {
    return { ...target, label, production: isProduction };
  }

  if (!isProduction && !allowRemote) {
    refuse(
      `${action} refused: ${label} is remote while NODE_ENV=${nodeEnv}. ` +
        "Use a local database, or set ALLOW_REMOTE_DB=true deliberately.",
    );
  }

  if (isProduction && destructive && !allowProductionDestructive) {
    refuse(
      `${action} refused: this action can destroy data and the target is production (${label}). ` +
        "Set ALLOW_PRODUCTION_DESTRUCTIVE=true only after a verified backup and explicit human approval.",
    );
  }

  if (isProduction && writes && !allowProductionWrite) {
    refuse(
      `${action} refused: it writes to production (${label}). ` +
        "Set ALLOW_PRODUCTION_DB_WRITE=true only after a verified backup and explicit human approval.",
    );
  }

  return { ...target, label, production: isProduction };
}

export default assertSafeTarget;
