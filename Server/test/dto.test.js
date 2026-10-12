const test = require("node:test");
const assert = require("node:assert/strict");
const {
  toAuthTokenPayload,
  toAuthSessionDto,
  toUserProfileDto,
  toWalletDto,
} = require("../src/dto");

const unsafeUser = {
  userId: 12,
  userCode: "20000000",
  groupId: 2,
  name: "Test User",
  email: "test@example.com",
  accountPassword: "bcrypt-hash",
  password: "plain-or-hash",
  securityCode: "888",
  ewalletPassword: "wallet-secret",
  Group: { name: "Client", Roles: [{ url: "/api/user" }] },
};

test("authentication DTOs expose only compact identity data", () => {
  assert.deepEqual(toAuthTokenPayload(unsafeUser), {
    sub: "20000000",
    role: "Client",
    groupId: "2",
    tokenVersion: 0,
  });
  assert.deepEqual(toAuthSessionDto(unsafeUser), {
    user: {
      id: "12",
      userCode: "20000000",
      name: "Test User",
      role: "Client",
    },
  });
});

test("public DTOs never return credential fields", () => {
  const result = JSON.stringify({
    user: toUserProfileDto(unsafeUser),
    wallet: toWalletDto({
      ewalletId: 3,
      balance: 50000,
      status: "ACTIVE",
      password: "wallet-secret",
      securityCode: "888",
    }),
  });

  for (const secret of ["accountPassword", "password", "securityCode", "ewalletPassword", "bcrypt-hash", "wallet-secret"]) {
    assert.equal(result.includes(secret), false);
  }
});
