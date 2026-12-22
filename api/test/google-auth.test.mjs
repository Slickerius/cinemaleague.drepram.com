import test from "node:test";
import assert from "node:assert/strict";
import { clearGoogleSessionCookie, googleProfileFromPayload, googleSessionCookie, readCookie } from "../src/google-auth.mjs";

test("reads the HttpOnly Google session from a cookie header", () => {
  assert.equal(readCookie("other=abc; cinema_league_session=token-123; last=value", "cinema_league_session"), "token-123");
  assert.equal(readCookie(undefined, "cinema_league_session"), null);
});

test("accepts only verified Google email identities", () => {
  assert.deepEqual(googleProfileFromPayload({ sub: "google-sub", email: "Reader@Example.com", email_verified: true, name: "Reader", picture: "https://example.com/avatar.png" }), {
    subject: "google-sub",
    email: "reader@example.com",
    displayName: "Reader",
    avatarUrl: "https://example.com/avatar.png",
  });
  assert.equal(googleProfileFromPayload({ sub: "google-sub", email: "reader@example.com", email_verified: false }), null);
  assert.equal(googleProfileFromPayload({ email: "reader@example.com", email_verified: true }), null);
});

test("Google session cookies are secure, HttpOnly, and clearable", () => {
  assert.match(googleSessionCookie("abc", 600), /HttpOnly; Secure; SameSite=Lax; Max-Age=600/);
  assert.match(clearGoogleSessionCookie(), /Max-Age=0/);
});
