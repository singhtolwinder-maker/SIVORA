/**
 * Parsing for MongoDB connection strings.
 *
 * `new URL()` is deliberately not used: a MongoDB connection string only looks
 * like a URL. A replica set lists several hosts
 * (`mongodb://host1:27017,host2:27017/db`), and a password may legally contain
 * "/", "#", "?" or "@" characters. The WHATWG parser rejects both shapes, which
 * turned a valid deployment configuration into
 * "MONGODB_URI is not a valid connection string" and stopped the API from
 * booting on the host.
 *
 * Credentials are located only so they can be skipped: nothing here returns,
 * logs or stores a username or password, so error messages stay safe to print
 * into a build log.
 */

const SCHEME_RE = /^(mongodb(?:\+srv)?):\/\/([\s\S]*)$/i;
const HOST_RE = /^[A-Za-z0-9_.:-]+$/;
const PORT_RE = /^\d{1,5}$/;

function parseHost(entry) {
  const value = entry.trim();
  if (!value) return null;

  let host = value;
  let port = "";

  if (host.startsWith("[")) {
    // Bracketed IPv6 literal, optionally followed by :port
    const close = host.indexOf("]");
    if (close === -1) return null;
    port = host.slice(close + 1).replace(/^:/, "");
    host = host.slice(1, close);
  } else {
    const colon = host.lastIndexOf(":");
    if (colon !== -1) {
      port = host.slice(colon + 1);
      host = host.slice(0, colon);
    }
  }

  if (!host || !HOST_RE.test(host)) return null;
  if (port && !PORT_RE.test(port)) return null;

  return { host: host.toLowerCase(), port };
}

/**
 * @param {unknown} raw
 * @returns {{valid: boolean, scheme: string, srv: boolean, hosts: {host: string, port: string}[], host: string, port: string, database: string}}
 */
export function parseMongoUri(raw) {
  const invalid = {
    valid: false,
    scheme: "",
    srv: false,
    hosts: [],
    host: "",
    port: "",
    database: "",
  };

  if (typeof raw !== "string") return invalid;

  const match = raw.trim().match(SCHEME_RE);
  if (!match) return invalid;

  const scheme = match[1].toLowerCase();

  // Strip the options, then split authority from the default database name.
  let rest = match[2];
  const queryIndex = rest.indexOf("?");
  if (queryIndex !== -1) rest = rest.slice(0, queryIndex);

  const slashIndex = rest.indexOf("/");
  let authority = slashIndex === -1 ? rest : rest.slice(0, slashIndex);
  const databaseRaw = slashIndex === -1 ? "" : rest.slice(slashIndex + 1);

  // Credentials may themselves contain "@"; the last one before the path
  // separates userinfo from the host list.
  const atIndex = authority.lastIndexOf("@");
  if (atIndex !== -1) authority = authority.slice(atIndex + 1);
  if (!authority) return invalid;

  const hosts = authority.split(",").map(parseHost).filter(Boolean);
  if (hosts.length === 0) return invalid;

  let database = "(default)";
  if (databaseRaw) {
    try {
      database = decodeURIComponent(databaseRaw) || "(default)";
    } catch {
      // A stray "%" in the database name is not worth refusing to boot over.
      database = databaseRaw;
    }
  }

  return {
    valid: true,
    scheme,
    srv: scheme === "mongodb+srv",
    hosts,
    host: hosts[0].host,
    port: hosts[0].port,
    database,
  };
}

/** Host list + database name, e.g. "h1:27017,h2:27017/savora" (never credentials). */
export function describeMongoTarget(target) {
  if (!target?.valid) return "(unparsed)";
  const hosts = target.hosts
    .map((entry) => (entry.port ? `${entry.host}:${entry.port}` : entry.host))
    .join(",");
  return `${hosts}/${target.database}`;
}

export default parseMongoUri;
