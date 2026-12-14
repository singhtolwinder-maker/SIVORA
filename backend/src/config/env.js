import "dotenv/config";
import { z } from "zod";
import { describeMongoTarget, parseMongoUri } from "../utils/mongoUri.js";

// A hosting platform sets one of these markers. When NODE_ENV is missing there,
// defaulting to production is the safe choice: Secure cookies, real JWT secrets
// required, and no development-only reset links. Local development is unchanged.
const hostedRuntime = Boolean(
  process.env.RENDER || process.env.VERCEL || process.env.DYNO || process.env.FLY_APP_NAME,
);
const defaultNodeEnv = hostedRuntime ? "production" : "development";
const isProduction = (process.env.NODE_ENV || defaultNodeEnv) === "production";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default(defaultNodeEnv),
  // 0 asks the OS for a free port (useful in tests and containers).
  PORT: z.preprocess(
    (value) => (value === undefined || value === "" ? 4000 : value),
    z.coerce.number().int().min(0).max(65535),
  ),
  API_PREFIX: z.string().startsWith("/").default("/api"),

  MONGODB_URI: z.string().min(1).default("mongodb://127.0.0.1:27017/savora"),

  // Operational escape hatches. They are read by the scripts that can change
  // data, never by request handlers. Default is always the safe direction.
  ALLOW_REMOTE_DB: z.string().optional().transform((value) => value === "true"),
  ALLOW_PRODUCTION_DB_WRITE: z.string().optional().transform((value) => value === "true"),
  ALLOW_PRODUCTION_DESTRUCTIVE: z.string().optional().transform((value) => value === "true"),

  CLIENT_ORIGINS: z
    .string()
    .default("http://localhost:5173,http://127.0.0.1:5173")
    .transform((value) =>
      value
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .refine((origins) => !origins.includes("*"), {
      message: "wildcard origins are not allowed; use explicit origin URLs",
    }),

  JWT_ACCESS_SECRET: z.string().optional(),
  JWT_REFRESH_SECRET: z.string().optional(),
  JWT_ACCESS_TTL: z.string().default("15m"),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),

  COOKIE_DOMAIN: z.string().optional(),
  COOKIE_SECURE: z
    .string()
    .optional()
    .transform((value) => value === "true"),
  // "lax" is correct when the site and the API share an origin (including a
  // host-level proxy/rewrite such as Vercel's). "none" is only needed when the
  // API is genuinely cross-site, and requires HTTPS.
  COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),

  RESTAURANT_TIMEZONE: z.string().default("America/New_York"),
  TAX_RATE: z.coerce.number().min(0).max(0.5).default(0.08875),
  DELIVERY_FEE_CENTS: z.coerce.number().int().min(0).default(499),
  FREE_DELIVERY_THRESHOLD_CENTS: z.coerce.number().int().min(0).default(7500),

  RESERVATION_SLOT_CAPACITY: z.coerce.number().int().min(1).max(500).default(24),
  RESERVATION_MAX_PARTY: z.coerce.number().int().min(1).max(50).default(12),
  RESERVATION_LEAD_DAYS: z.coerce.number().int().min(1).max(365).default(90),

  APP_URL: z.string().default("http://localhost:5173"),

  // Outbound email. Optional by default: the mailer logs the envelope in
  // development and refuses to claim delivery in production. The URL is
  // validated, never printed. Set EMAIL_DELIVERY_REQUIRED=true once a delivery
  // adapter is registered and password-reset mail must be working, and a
  // missing SMTP_URL then stops the boot instead of silently dropping mail.
  SMTP_URL: z
    .string()
    .trim()
    .optional()
    .transform((value) => value || undefined)
    .refine((value) => value === undefined || /^smtps?:\/\/\S+$/i.test(value), {
      message: "Use smtp:// or smtps:// with host and port, for example smtps://user:password@smtp.example.com:465",
    }),
  EMAIL_DELIVERY_REQUIRED: z
    .string()
    .optional()
    .transform((value) => value === "true"),
  // Envelope sender for reset and reservation mail. Must be an address the SMTP
  // account is allowed to send as, or the provider rejects the message.
  MAIL_FROM: z
    .string()
    .trim()
    .default("SAVORA <no-reply@savora.com>")
    .refine((value) => /.+@.+\..+/.test(value), {
      message: "Use a real sender, for example SAVORA <no-reply@yourdomain.com>.",
    }),

  STRIPE_SECRET_KEY: z.string().optional().default(""),
  STRIPE_WEBHOOK_SECRET: z.string().optional().default(""),

  SEED_ADMIN_EMAIL: z.string().optional().default("admin@savora.com"),
  // Intentionally blank: the seed script refuses to create an administrator in
  // production without an explicit value, instead of shipping a known password.
  SEED_ADMIN_PASSWORD: z.string().optional().default(""),
  SEED_ADMIN_NAME: z.string().optional().default("Savora Admin"),

  IP_HASH_SALT: z.string().optional().default("savora-dev-salt"),

  LOG_LEVEL: z.enum(["dev", "combined", "common", "short", "tiny"]).optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  • ${issue.path.join(".") || "(root)"}: ${issue.message}`)
    .join("\n");
  throw new Error(`Invalid environment configuration:\n${details}`);
}

const env = parsed.data;

// Development convenience: deterministic-but-warned secrets so `npm run dev`
// works on a fresh clone. Production refuses to boot without real ones.
const DEV_ACCESS_SECRET = "dev-only-access-secret-do-not-use-in-production-0001";
const DEV_REFRESH_SECRET = "dev-only-refresh-secret-do-not-use-in-production-0002";

const warnings = [];

if (!env.JWT_ACCESS_SECRET || !env.JWT_REFRESH_SECRET) {
  if (isProduction) {
    throw new Error("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET are required in production.");
  }
  warnings.push("JWT secrets are not set — using insecure development defaults.");
  env.JWT_ACCESS_SECRET ||= DEV_ACCESS_SECRET;
  env.JWT_REFRESH_SECRET ||= DEV_REFRESH_SECRET;
}

if (env.JWT_ACCESS_SECRET.length < 32 || env.JWT_REFRESH_SECRET.length < 32) {
  if (isProduction) throw new Error("JWT secrets must be at least 32 characters long.");
  warnings.push("JWT secrets are shorter than 32 characters.");
}

if (env.JWT_ACCESS_SECRET === env.JWT_REFRESH_SECRET) {
  if (isProduction) throw new Error("JWT access and refresh secrets must differ.");
  warnings.push("JWT access and refresh secrets are identical.");
}

if (isProduction && env.EMAIL_DELIVERY_REQUIRED && !env.SMTP_URL) {
  throw new Error(
    "SMTP_URL is required in production because EMAIL_DELIVERY_REQUIRED=true. " +
      "Set an smtp:// or smtps:// URL, or remove the flag to keep reset mail disabled.",
  );
}

if (isProduction && !env.SMTP_URL) {
  warnings.push(
    "SMTP_URL is not set; password-reset email cannot be delivered in production (reset requests answer generically).",
  );
}

if (isProduction && env.COOKIE_SECURE === false) {
  warnings.push("COOKIE_SECURE=false ignored in production; cookies will be Secure.");
}

const LOOPBACK_HOSTS = new Set(["127.0.0.1", "localhost", "::1"]);

const mongoTarget = parseMongoUri(env.MONGODB_URI);

if (!mongoTarget.valid) {
  throw new Error(
    "MONGODB_URI is not a valid connection string. Expected mongodb:// or mongodb+srv:// " +
      "followed by at least one host, for example mongodb+srv://user:password@cluster.example.net/savora.",
  );
}

// A replica set that lists any remote member is a remote database: every host
// must be loopback before the target counts as local.
const mongoIsLoopback = mongoTarget.hosts.every((entry) => LOOPBACK_HOSTS.has(entry.host));
const mongoDescription = describeMongoTarget(mongoTarget);

// A development or test process must never point at a remote (potentially
// production) database by accident. This is the guard that keeps an AI tool or
// a fresh clone from reading or writing live data with development defaults.
if (!mongoIsLoopback && env.NODE_ENV !== "production" && !env.ALLOW_REMOTE_DB) {
  throw new Error(
    `MONGODB_URI points at ${mongoDescription} while NODE_ENV=${env.NODE_ENV}. ` +
      "Refusing to use a remote database outside production. Use a local database, or set ALLOW_REMOTE_DB=true deliberately.",
  );
}

if (hostedRuntime && env.NODE_ENV === "development") {
  warnings.push(
    "A hosting platform was detected but NODE_ENV=development. Set NODE_ENV=production so security controls are active.",
  );
}

if (isProduction && mongoIsLoopback) {
  warnings.push("MONGODB_URI points at localhost in production.");
}

if (isProduction && env.IP_HASH_SALT === "savora-dev-salt") {
  warnings.push("IP_HASH_SALT is the public development default; set a private salt.");
}

const cookieSecure = isProduction || env.COOKIE_SECURE;

// SameSite=None is only transmitted over HTTPS. Rather than silently issuing a
// cookie every browser rejects, degrade to lax in development and say so.
const cookieSameSite =
  env.COOKIE_SAMESITE === "none" && !cookieSecure ? "lax" : env.COOKIE_SAMESITE;

if (env.COOKIE_SAMESITE === "none" && !cookieSecure) {
  warnings.push("COOKIE_SAMESITE=none requires HTTPS; using lax in development.");
}

export const config = Object.freeze({
  ...env,
  isProduction,
  isTest: env.NODE_ENV === "test",
  isDevelopment: env.NODE_ENV === "development",
  cookieSecure,
  cookieSameSite,
  paymentsEnabled: Boolean(env.STRIPE_SECRET_KEY),
  warnings,
  accessCookieName: "savora_at",
  refreshCookieName: "savora_rt",
});

export default config;
