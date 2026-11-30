import { describe, it } from "node:test";
import assert from "node:assert/strict";

import { assertSafeTarget, parseTarget } from "../src/utils/dbTarget.js";
import { sanitizeText } from "../src/utils/sanitizeText.js";

const LOCAL = "mongodb://127.0.0.1:27017/savora";
const REMOTE = "mongodb+srv://savora:supersecret@cluster.example.net/savora";

describe("database target guard", () => {
  it("describes a target without exposing credentials", () => {
    const target = parseTarget(REMOTE);
    assert.equal(target.host, "cluster.example.net");
    assert.equal(target.database, "savora");
    assert.equal(JSON.stringify(target).includes("supersecret"), false);
  });

  it("allows loopback databases in every environment", () => {
    for (const nodeEnv of ["development", "test", "production"]) {
      const target = assertSafeTarget(LOCAL, {
        action: "test",
        nodeEnv,
        writes: true,
        destructive: true,
      });
      assert.equal(target.host, "127.0.0.1");
    }
  });

  it("refuses a remote database outside production", () => {
    assert.throws(
      () => assertSafeTarget(REMOTE, { action: "seed", nodeEnv: "development" }),
      (error) => {
        assert.match(error.message, /ALLOW_REMOTE_DB/);
        assert.equal(error.message.includes("supersecret"), false);
        return true;
      },
    );
  });

  it("allows a remote database outside production only with the flag", () => {
    const target = assertSafeTarget(REMOTE, {
      action: "seed",
      nodeEnv: "development",
      allowRemote: true,
    });
    assert.equal(target.database, "savora");
  });

  it("allows a production read without write flags", () => {
    const target = assertSafeTarget(REMOTE, {
      action: "backup",
      nodeEnv: "production",
      writes: false,
    });
    assert.equal(target.production, true);
  });

  it("refuses a production write without the write flag", () => {
    assert.throws(
      () => assertSafeTarget(REMOTE, { action: "seed", nodeEnv: "production", writes: true }),
      /ALLOW_PRODUCTION_DB_WRITE/,
    );
  });

  it("refuses a production destructive action without its own flag", () => {
    assert.throws(
      () =>
        assertSafeTarget(REMOTE, {
          action: "sync-indexes",
          nodeEnv: "production",
          writes: true,
          destructive: true,
          allowProductionWrite: true,
        }),
      /ALLOW_PRODUCTION_DESTRUCTIVE/,
    );
  });

  it("refuses an unparseable connection string", () => {
    assert.throws(
      () => assertSafeTarget("not a connection string", { action: "seed" }),
      /not a valid connection string/,
    );
  });
});

describe("text sanitiser", () => {
  it("flattens newlines, tabs and control characters", () => {
    assert.equal(sanitizeText("line1\nline2\r\nline3\tend"), "line1 line2 line3 end");
    assert.equal(sanitizeText("bad\u0000value\u0007"), "bad value");
  });

  it("trims and caps the result", () => {
    assert.equal(sanitizeText("  padded  "), "padded");
    assert.equal(sanitizeText("abcdef", 3), "abc");
  });

  it("passes through nullish values", () => {
    assert.equal(sanitizeText(undefined), undefined);
    assert.equal(sanitizeText(null), null);
  });
});
