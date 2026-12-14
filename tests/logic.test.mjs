import test from "node:test";
import assert from "node:assert/strict";
import * as sec from "../public/js/security.js";
import { validateContact, isConfigured } from "../public/js/contact.js";
import { MODELS, network, datacenter } from "../public/js/models.js";
import { PATHS } from "../public/js/content.js";

test("password strength", () => {
  assert.equal(sec.passwordStrength("password123").label, "Very weak");
  assert.equal(sec.passwordStrength("T7#kq9!vLm2$xR8pWz4&").label, "Very strong");
});
test("generator", () => {
  assert.equal(sec.generatePassword(20).length, 20);
  assert.notEqual(sec.generatePassword(20), sec.generatePassword(20));
});
test("hash and HMAC match known vectors", async () => {
  assert.equal(await sec.digest("SHA-256", "abc"), "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  assert.equal(await sec.digest("SHA-256", "what do ya want for nothing?", "Jefe"), "5bdcc146bf60754e6a042426089575c75a003f089d2739839dec58b964ec3843");
});
test("base64 handles Arabic", () => assert.equal(sec.fromBase64(sec.toBase64("مرحبا")), "مرحبا"));
test("jwt", () => {
  const enc = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  assert.equal(sec.decodeJwt(`${enc({ alg: "HS256" })}.${enc({ exp: 1 })}.x`).expired, true);
  assert.throws(() => sec.decodeJwt("nope"));
});
test("header audit", () => {
  assert.ok(sec.auditHeaders("").every((c) => !c.ok));
  assert.ok(sec.auditHeaders("X-Content-Type-Options: nosniff").some((c) => c.ok));
});
test("contact validation", () => {
  assert.equal(validateContact({ name: "Sam", email: "a@b.co", message: "Hello there, friend" }), null);
  assert.notEqual(validateContact({ name: "S", email: "bad", message: "x" }), null);
  assert.equal(isConfigured({ url: "", key: "" }), false);
});
test("content is complete", () => {
  assert.equal(MODELS.length, 7);
  assert.equal(PATHS.flatMap((p) => p.lessons).length, 16);
  for (const m of [...MODELS, network, datacenter]) assert.ok(m.parts.length < 255 && m.parts.length > 0);
});
