const { asPlainObject, compact, asId, asIsoDate, roleNameOf } = require("./dtoUtils");

const toUserSummaryDto = (source) => {
  const user = asPlainObject(source);
  return compact({
    id: asId(user.userId || user.id),
    userCode: user.userCode,
    name: user.name || user.fullName,
    role: roleNameOf(user),
    avatarUrl: user.avatarUrl || user.avatar || user.faceImage?.imageUrl,
  });
};

const toUserProfileDto = (source) => {
  const user = asPlainObject(source);
  return compact({
    ...toUserSummaryDto(user),
    rfidCard: user.rfidCard,
    phoneNumber: user.phoneNumber,
    email: user.email,
    gender: user.gender,
    dateOfBirth: asIsoDate(user.dateOfBirth),
    address: user.address,
    parkingLotId: asId(user.parkingLotId),
    activePackage: user.activePackage,
    ewalletId: asId(user.ewalletId),
    balance: user.balance != null ? Number(user.balance) : 0,
    status: user.status,
  });
};

module.exports = { toUserSummaryDto, toUserProfileDto };
