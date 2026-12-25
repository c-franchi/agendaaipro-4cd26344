import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { transformSync } from "esbuild";

const source = readFileSync(new URL("../src/lib/affiliate-oauth-return.ts", import.meta.url), "utf8");
const { code } = transformSync(source, { loader: "ts", format: "esm" });
const { AFFILIATE_PATH, AFFILIATE_LOGIN_PATH, rememberAffiliateOAuth, hasAffiliateOAuth, clearAffiliateOAuth, signupRedirectUrl } =
  await import("data:text/javascript," + encodeURIComponent(code));

function sessionStorage() {
  const entries = new Map();
  return {
    getItem: key => entries.get(key) ?? null,
    setItem: (key, value) => entries.set(key, value),
    removeItem: key => entries.delete(key),
  };
}

test("preserves the affiliate intent across a same-tab OAuth return and consumes it once", () => {
  const storage = sessionStorage();
  assert.equal(hasAffiliateOAuth(storage, 100), false);
  rememberAffiliateOAuth(storage, 100);
  assert.equal(hasAffiliateOAuth(storage, 200), true);
  clearAffiliateOAuth(storage);
  assert.equal(hasAffiliateOAuth(storage, 201), false);
});

test("a different tab or an expired return does not change normal home navigation", () => {
  const storage = sessionStorage();
  rememberAffiliateOAuth(storage, 100);
  assert.equal(hasAffiliateOAuth(sessionStorage(), 200), false);
  assert.equal(hasAffiliateOAuth(storage, 100 + 15 * 60 * 1000), false);
  assert.equal(hasAffiliateOAuth(storage, 200), false);
});

test("return targets are fixed internal routes", () => {
  assert.equal(AFFILIATE_PATH, "/afiliado");
  assert.equal(AFFILIATE_LOGIN_PATH, "/auth?redirect=/afiliado");
});

test("a confirmation link carries the fixed affiliate path even outside the signup tab", () => {
  assert.equal(signupRedirectUrl("https://agendaaipro.com.br", true), "https://agendaaipro.com.br/auth?redirect=/afiliado");
  assert.equal(signupRedirectUrl("https://agendaaipro.com.br", false), "https://agendaaipro.com.br/");
  assert.equal(signupRedirectUrl("http://localhost:5173", true), "http://localhost:5173/auth?redirect=/afiliado");
});
