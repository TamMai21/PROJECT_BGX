const { asPlainObject, compact, asIsoDate } = require("./dtoUtils");

const toAdminDto = (source) => {
  const admin = asPlainObject(source);
  return compact({
    adminCode: admin.adminCode || admin.userCode,
    name: admin.name || admin.fullName,
    role: admin.role || admin.Group?.name || "ADMIN",
    email: admin.email,
    phoneNumber: admin.phoneNumber,
    gender: admin.gender,
    dateOfBirth: asIsoDate(admin.dateOfBirth),
    address: admin.address,
    avatarUrl: admin.avatarUrl || admin.faceImage?.imageUrl || admin.faceImage,
  });
};

module.exports = { toAdminDto };
