const { compact, roleNameOf } = require("./dtoUtils");
const { toUserSummaryDto } = require("./user.dto");

const toAuthTokenPayload = (source) => {
  const user = toUserSummaryDto(source);
  return compact({
    sub: user.userCode,
    role: user.role || roleNameOf(source),
    groupId: source?.groupId !== undefined ? String(source.groupId) : undefined,
    tokenVersion: source?.tokenVersion || 0,
  });
};

const toAuthSessionDto = (source) => ({
  user: toUserSummaryDto(source),
});

module.exports = { toAuthTokenPayload, toAuthSessionDto };
