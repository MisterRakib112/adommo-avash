// Run after editing lib/api.js: node --test lib/api.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { api, getTokens, setTokens } from "./api.js";

const saved = new Map();
globalThis.localStorage = {
  getItem: (key) => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, value),
  removeItem: (key) => saved.delete(key),
};

// The server knows one good access token. A refresh gives `refreshed`.
async function call(refreshed) {
  let logouts = 0;
  globalThis.window = { dispatchEvent: () => logouts++ };
  const calls = [];
  globalThis.fetch = async (url, { headers }) => {
    calls.push(url.split("/api")[1]);
    if (url.endsWith("/auth/refresh/")) return Response.json({ access: refreshed });
    return headers.Authorization === "Bearer good" ? Response.json({ ok: true }) : Response.json({ detail: "no" }, { status: 401 });
  };
  setTokens({ access: "old", refresh: "r" });
  const result = await api.get("/x/").catch((err) => err.status);
  return { result, logouts, calls };
}

test("an expired access token is replaced and the request goes again", async () => {
  assert.deepEqual(await call("good"), { result: { ok: true }, logouts: 0, calls: ["/x/", "/auth/refresh/", "/x/"] });
  assert.equal(getTokens().access, "good");
});

test("a new access token that is refused too (password changed) logs out, once", async () => {
  assert.deepEqual(await call("refused"), { result: 401, logouts: 1, calls: ["/x/", "/auth/refresh/", "/x/"] });
  assert.equal(getTokens(), null);
});
