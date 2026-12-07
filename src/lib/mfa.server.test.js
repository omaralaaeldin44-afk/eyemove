import assert from "node:assert/strict";
import { test } from "node:test";
import { verifyTotp } from "./mfa.server.js";

test("verifies RFC TOTP codes within the configured time window", async () => {
  const originalNow = Date.now;
  Date.now = () => 59000;
  try {
    const secret = "GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ";
    assert.equal(await verifyTotp(secret, "287082"), true);
    assert.equal(await verifyTotp(secret, "000000"), false);
  } finally {
    Date.now = originalNow;
  }
});
