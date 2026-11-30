import crypto from "node:crypto";
import config from "../config/env.js";
import ApiError from "../utils/ApiError.js";

const REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,64}$/;

export function requestId(req, res, next) {
  // Never reflect arbitrary header bytes into a response or a log line. A
  // caller-supplied id is honoured only when it is a plain identifier.
  const supplied = req.get("x-request-id");
  req.id = supplied && REQUEST_ID_PATTERN.test(supplied) ? supplied : crypto.randomUUID();
  res.setHeader("x-request-id", req.id);
  next();
}

function hostOf(origin) {
  try {
    return new URL(origin).host.toLowerCase();
  } catch {
    return "";
  }
}

const loggedProxyHosts = new Set();

// Hosts under this suffix belong to the hosting platform this API is deployed
// behind. The proxied-origin rule below is limited to them on purpose: the
// headers it reads travel with the request, so a client calling the API on its
// own hostname could otherwise claim any origin/host pair it liked.
const PLATFORM_HOST_SUFFIX = ".vercel.app";

/**
 * Is this browser request allowed to act on the API?
 *
 * Two things count as the same party:
 *
 *  1. The `Origin` is listed in `CLIENT_ORIGINS` — the canonical production
 *     origin, and every custom domain the owner adds there.
 *  2. The `Origin` names the host the visitor actually requested
 *     (`x-forwarded-host`), which the platform in front of us — Vercel's
 *     external rewrite in production — adds to every proxied request, and that
 *     host is a deployment of this project on the platform's own domain. The
 *     browser is then talking to this API through that deployment's own proxy:
 *     a same-origin request that merely crossed a proxy hop, so no third party
 *     is involved. Deployment preview URLs and branch aliases therefore work
 *     without being enumerated in configuration, which is what made the old
 *     exact-match list reject real users after every deploy.
 *
 * Anything else is a third-party origin and is refused, including a foreign
 * origin presented together with a forwarded host of its own choosing. A
 * request with no `Origin` at all (curl, server to server) passes and still
 * needs a session cookie, which `SameSite=Lax` withholds from cross-site
 * requests.
 */
export function isTrustedOrigin(req) {
  const origin = req.get("origin");
  if (!origin) return true;
  if (config.CLIENT_ORIGINS.includes(origin)) return true;

  const forwardedHost = (req.get("x-forwarded-host") || "").split(",")[0].trim().toLowerCase();
  const originHost = hostOf(origin);
  if (!forwardedHost || !originHost || originHost !== forwardedHost) return false;
  if (!forwardedHost.endsWith(PLATFORM_HOST_SUFFIX)) return false;

  // One line per host per process: an unexpected host here is the thing to look
  // at, and repeating it per request would bury everything else in the logs.
  if (!loggedProxyHosts.has(forwardedHost)) {
    loggedProxyHosts.add(forwardedHost);
    console.info(`[origin] accepting same-origin proxy host ${forwardedHost}`);
  }
  return true;
}

/**
 * CSRF defence-in-depth for cookie sessions: browsers always send Origin on
 * cross-site state-changing requests, so anything that is not this deployment
 * is rejected before a handler runs.
 */
export function originGuard(req, _res, next) {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  if (isTrustedOrigin(req)) return next();

  return next(
    ApiError.forbidden("Request origin is not allowed.", "ORIGIN_NOT_ALLOWED", {
      origin: req.get("origin") || null,
    }),
  );
}

export default { requestId, isTrustedOrigin, originGuard };
