const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeLegacyPayload, sanitizeResponseData } = require("../src/middleware/apiResponse");

test("normalizes successful legacy envelopes", () => {
  assert.deepEqual(normalizeLegacyPayload({ EM: "OK", EC: 1, DT: { id: 1 } }), {
    data: { id: 1 },
    message: "OK",
  });
});

test("normalizes failed legacy envelopes", () => {
  assert.deepEqual(normalizeLegacyPayload({ EM: "No", EC: 0, DT: "secret" }), {
    error: { code: "BUSINESS_ERROR", message: "No" },
  });
});

test("removes credentials and embedded permission lists recursively", () => {
  assert.deepEqual(sanitizeResponseData({
    userCode: "U1",
    password: "hash",
    wallet: { balance: 10, securityCode: "888" },
    Group: { name: "Client", Roles: [{ url: "/api" }] },
  }), {
    userCode: "U1",
    wallet: { balance: 10 },
    Group: { name: "Client" },
  });
});
