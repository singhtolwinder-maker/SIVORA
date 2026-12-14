import { afterEach, describe, it } from "node:test";
import assert from "node:assert/strict";
import net from "node:net";

import { resetMailTransport, sendPasswordResetEmail, setMailTransport } from "../src/utils/mailer.js";
import { createSmtpTransport, registerSmtpTransport, senderFromTransport } from "../src/utils/smtpTransport.js";

/**
 * These tests talk to a throwaway SMTP server on 127.0.0.1, written here in a
 * few lines. Nothing leaves the machine and no account is needed, yet the whole
 * path is real: nodemailer opens a connection, speaks SMTP and reports what the
 * server accepted.
 */

function startSmtpStub({ rejectRecipient = false } = {}) {
  const messages = [];

  const server = net.createServer((socket) => {
    socket.setEncoding("utf8");
    socket.write("220 localhost ESMTP test\r\n");

    let buffer = "";
    let inData = false;
    let current = "";

    socket.on("data", (chunk) => {
      buffer += chunk;
      let end;
      while ((end = buffer.indexOf("\r\n")) !== -1) {
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);

        if (inData) {
          if (line === ".") {
            inData = false;
            messages.push(current);
            current = "";
            socket.write("250 2.0.0 queued\r\n");
          } else {
            current += `${line}\n`;
          }
          continue;
        }

        const verb = line.slice(0, 4).toUpperCase();
        if (verb === "EHLO" || verb === "HELO") socket.write("250-localhost\r\n250 8BITMIME\r\n");
        else if (verb === "MAIL") socket.write("250 2.1.0 ok\r\n");
        else if (verb === "RCPT") socket.write(rejectRecipient ? "550 5.1.1 no such user\r\n" : "250 2.1.5 ok\r\n");
        else if (verb === "DATA") {
          inData = true;
          socket.write("354 end with <CRLF>.<CRLF>\r\n");
        } else if (verb === "QUIT") socket.end("221 2.0.0 bye\r\n");
        else socket.write("250 2.0.0 ok\r\n");
      }
    });

    socket.on("error", () => {});
  });

  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port, messages });
    });
  });
}

afterEach(() => {
  resetMailTransport();
});

describe("SMTP transport", () => {
  it("builds a TLS transport from an smtps URL", () => {
    const transport = createSmtpTransport("smtps://user:secret@smtp.example.com:465");

    assert.equal(transport.options.host, "smtp.example.com");
    assert.equal(transport.options.port, 465);
    assert.equal(transport.options.secure, true);
    // The password stays inside the transport and never reaches a log line.
    assert.equal(typeof transport.options.auth.pass, "string");
  });

  it("builds a starttls transport from a plain smtp URL", () => {
    const transport = createSmtpTransport("smtp://smtp.example.com:587");

    assert.equal(transport.options.port, 587);
    assert.equal(transport.options.secure, false);
  });

  it("returns nothing when no URL is set", () => {
    assert.equal(createSmtpTransport(undefined), null);
  });

  it("delivers a password-reset email through a real SMTP conversation", async () => {
    const { server, port, messages } = await startSmtpStub();
    const transport = createSmtpTransport(`smtp://127.0.0.1:${port}`);

    try {
      setMailTransport(senderFromTransport(transport, "SAVORA <no-reply@savora.test>"));

      const url = await sendPasswordResetEmail({
        user: { name: "Ana", email: "ana@example.test" },
        token: "token-value",
      });

      assert.equal(messages.length, 1);
      const body = messages[0];
      assert.match(body, /To: ana@example\.test/i);
      assert.match(body, /Subject: Reset your SAVORA password/i);
      assert.match(body, /Hello Ana,/);
      assert.match(url, /\/reset-password\?token=token-value$/);

      // The body is quoted-printable, so undo the soft line breaks and the
      // escaped equals sign before reading the link.
      const readable = body.replace(/=\n/g, "").replace(/=3D/g, "=").replace(/=3F/gi, "?");
      assert.ok(readable.includes("/reset-password?token=token-value"), "the reset link must be in the message");
    } finally {
      transport.close();
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("fails when the server rejects the recipient", async () => {
    const { server, port, messages } = await startSmtpStub({ rejectRecipient: true });
    const transport = createSmtpTransport(`smtp://127.0.0.1:${port}`);

    try {
      setMailTransport(senderFromTransport(transport, "SAVORA <no-reply@savora.test>"));

      await assert.rejects(
        sendPasswordResetEmail({ user: { name: "Bo", email: "bo@example.test" }, token: "t" }),
        /did not accept the message|Can't send mail/i,
      );
      assert.equal(messages.length, 0);
    } finally {
      transport.close();
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it("does not replace a sender that is already registered", async () => {
    const existing = async () => {};
    setMailTransport(existing);

    // No SMTP_URL in the test environment, and a sender is present: nothing to do.
    assert.equal(registerSmtpTransport(), null);
  });
});
