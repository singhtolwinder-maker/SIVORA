import { it } from "node:test";
import assert from "node:assert/strict";

import { describeMongoTarget, parseMongoUri } from "../src/utils/mongoUri.js";
import { assertSafeTarget } from "../src/utils/dbTarget.js";

/**
 * Regression suite for the deployment failure: `new URL()` rejected legitimate
 * MongoDB connection strings, so src/config/env.js threw at import time and the
 * API exited 1 before listening.
 */

it("parses a single-host connection string", () => {
  const target = parseMongoUri("mongodb://127.0.0.1:27017/savora");
  assert.equal(target.valid, true);
  assert.equal(target.host, "127.0.0.1");
  assert.equal(target.port, "27017");
  assert.equal(target.database, "savora");
  assert.equal(target.srv, false);
});

it("parses a replica-set connection string with several hosts", () => {
  const target = parseMongoUri(
    "mongodb://user:pass@ac-1-shard-00-00.abc.mongodb.net:27017,ac-1-shard-00-01.abc.mongodb.net:27017/savora?replicaSet=atlas&retryWrites=true",
  );
  assert.equal(target.valid, true);
  assert.deepEqual(
    target.hosts.map((entry) => `${entry.host}:${entry.port}`),
    ["ac-1-shard-00-00.abc.mongodb.net:27017", "ac-1-shard-00-01.abc.mongodb.net:27017"],
  );
  assert.equal(target.database, "savora");
});

it("parses an SRV connection string", () => {
  const target = parseMongoUri(
    "mongodb+srv://user:pass@cluster0.abcde.mongodb.net/savora?retryWrites=true&w=majority",
  );
  assert.equal(target.valid, true);
  assert.equal(target.srv, true);
  assert.equal(target.host, "cluster0.abcde.mongodb.net");
  assert.equal(target.port, "");
});

it("accepts passwords whose special characters are percent-encoded", () => {
  for (const uri of [
    "mongodb+srv://user:p%2Fa%23s%3Fs@cluster0.abcde.mongodb.net/savora",
    "mongodb://user:p@ss:word@cluster0.abcde.mongodb.net:27017/savora",
    "mongodb://user:p%40ss%23word@cluster0.abcde.mongodb.net/savora",
  ]) {
    const target = parseMongoUri(uri);
    assert.equal(target.valid, true, uri);
    assert.equal(target.host, "cluster0.abcde.mongodb.net", uri);
  }
});

it("refuses an unencoded / in the password instead of reading a bogus host", () => {
  // The MongoDB driver cannot parse this either; guessing a host from it would
  // point the guard at the wrong database.
  assert.equal(parseMongoUri("mongodb://user:p/a#s?s@cluster0.abcde.mongodb.net/savora").valid, false);
  assert.equal(parseMongoUri("mongodb://user:pa/ss@cluster0.abcde.mongodb.net/savora").valid, false);
});

it("tolerates surrounding whitespace, as pasted into a host dashboard", () => {
  const target = parseMongoUri("  mongodb+srv://u:p@cluster0.abcde.mongodb.net/savora\n");
  assert.equal(target.valid, true);
  assert.equal(target.host, "cluster0.abcde.mongodb.net");
});

it("keeps IPv6 brackets out of the host", () => {
  const target = parseMongoUri("mongodb://[::1]:27017/savora");
  assert.equal(target.valid, true);
  assert.equal(target.host, "::1");
  assert.equal(target.port, "27017");
});

it("rejects non-MongoDB strings without echoing credentials", () => {
  for (const value of ["", "https://user:secret@example.net/db", "127.0.0.1:27017", "mongodb://"]) {
    const target = parseMongoUri(value);
    assert.equal(target.valid, false, value);
    assert.equal(JSON.stringify(target).includes("secret"), false, value);
  }
});

it("describes a target without credentials", () => {
  const label = describeMongoTarget(
    parseMongoUri("mongodb://user:hunter2@h1.example.net:27017,h2.example.net:27017/savora"),
  );
  assert.equal(label, "h1.example.net:27017,h2.example.net:27017/savora");
  assert.equal(label.includes("hunter2"), false);
});

it("boots the configuration in production with a replica-set connection string", async () => {
  const previous = {
    NODE_ENV: process.env.NODE_ENV,
    MONGODB_URI: process.env.MONGODB_URI,
  };

  process.env.NODE_ENV = "production";
  process.env.MONGODB_URI =
    "mongodb://user:pass@h1.example.net:27017,h2.example.net:27017/savora?replicaSet=rs0";

  try {
    const module = await import("../src/config/env.js?replica-set-uri-test");
    assert.equal(module.default.NODE_ENV, "production");
    assert.equal(module.default.MONGODB_URI, process.env.MONGODB_URI);
  } finally {
    if (previous.NODE_ENV === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = previous.NODE_ENV;
    if (previous.MONGODB_URI === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = previous.MONGODB_URI;
  }
});

it("still treats any remote host in a replica set as remote", () => {
  const uri = "mongodb://127.0.0.1:27017,cluster.example.net:27017/savora";
  assert.throws(
    () => assertSafeTarget(uri, { action: "test read", writes: false, nodeEnv: "development" }),
    /is remote while NODE_ENV=development/,
  );
  // A fully loopback replica set stays allowed in development.
  assert.doesNotThrow(() =>
    assertSafeTarget("mongodb://127.0.0.1:27017,localhost:27018/savora", {
      action: "test read",
      writes: false,
      nodeEnv: "development",
    }),
  );
});
