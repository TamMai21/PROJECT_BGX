import { AccessPolicy } from "../modelsMongo/AccessPolicy";
import { Account } from "../modelsMongo/Account";

// Danh mục toàn bộ các Endpoint API của hệ thống SmartPark
const SYSTEM_ENDPOINT_CATALOG = [
  // 1. Xác thực & Tài khoản chung
  { url: "/account", category: "Auth", description: "Xác thực phiên làm việc JWT và nạp thông tin người dùng" },
  { url: "/login", category: "Auth", description: "Đăng nhập người dùng" },
  { url: "/logout", category: "Auth", description: "Đăng xuất khỏi hệ thống" },
  { url: "/forgotPassword", category: "Auth", description: "Yêu cầu khôi phục mật khẩu" },
  { url: "/verifyEmail", category: "Auth", description: "Xác thực địa chỉ email" },
  { url: "/submitVerifyCode", category: "Auth", description: "Xác nhận mã OTP khôi phục" },

  // 2. Khách hàng & Người dùng
  { url: "/user/homepage", category: "User", description: "Trang chủ tổng quan người dùng" },
  { url: "/user/infomation", category: "User", description: "Xem thông tin cá nhân người dùng" },
  { url: "/user/updateInfo", category: "User", description: "Cập nhật hồ sơ cá nhân" },
  { url: "/user/updatePassword", category: "User", description: "Đổi mật khẩu người dùng" },
  { url: "/user/checkAccountExist", category: "User", description: "Kiểm tra sự tồn tại của tài khoản" },
  { url: "/user/checkPassword", category: "User", description: "Kiểm tra mật khẩu hiện tại" },
  { url: "/user/findTicketInPeriodOfTime", category: "User", description: "Tra cứu lịch sử vé xe theo khoảng thời gian" },
  { url: "/user/getAllTicketUser/", category: "User", description: "Xem toàn bộ lịch sử vé gửi xe cá nhân" },
  { url: "/user/parkingEvidence/:ref", category: "User", description: "Xem ảnh minh chứng đối soát xe cá nhân trên AWS S3" },

  // 3. Phương tiện & Nhận diện
  { url: "/register-vehicle", category: "Vehicle", description: "Đăng ký phương tiện cá nhân mới" },
  { url: "/user-vehicles", category: "Vehicle", description: "Xem danh sách phương tiện đã đăng ký" },
  { url: "/user/vehicles-by-usercode", category: "Vehicle", description: "Lấy danh sách xe theo mã người dùng" },
  { url: "/user/findByLicensePlate", category: "Vehicle", description: "Tìm người dùng theo biển số xe" },
  { url: "/update-vehicle", category: "Vehicle", description: "Cập nhật thông tin phương tiện" },
  { url: "/delete", category: "Vehicle", description: "Xóa phương tiện cá nhân" },
  { url: "/recognize", category: "Vehicle", description: "Nhận diện biển số xe từ hình ảnh upload" },
  { url: "/live-recognition", category: "Vehicle", description: "Nhận diện biển số thời gian thực từ camera" },

  // 4. Bãi đỗ xe
  { url: "/user/getAllParkingLots", category: "Parking", description: "Xem danh sách và sơ đồ các khu vực bãi đỗ xe" },
  { url: "/parking-lot/:id", category: "Parking", description: "Lấy chi tiết thông tin và trạng thái 1 bãi giữ xe" },
  { url: "/parking-lot/change-slot", category: "Parking", description: "Cập nhật sức chứa và vị trí bãi đỗ xe" },

  // 5. Ví điện tử & Thanh toán
  { url: "/user/ewalletInfo", category: "Wallet", description: "Xem số dư và thông tin chi tiết ví SmartPark" },
  { url: "/user/updateUserBalance", category: "Wallet", description: "Cập nhật số dư ví điện tử" },
  { url: "/user/toggleEwalletSelf", category: "Wallet", description: "Bật / Tắt trạng thái kích hoạt ví cá nhân" },
  { url: "/user/transferEwalletUser", category: "Wallet", description: "Chuyển tiền giữa các ví người dùng" },
  { url: "/user/transfer", category: "Wallet", description: "Thực hiện giao dịch chuyển tiền" },
  { url: "/user/transactions", category: "Wallet", description: "Lấy danh sách lịch sử giao dịch ví" },
  { url: "/user/deductEwallet", category: "Wallet", description: "Trừ tiền ví thanh toán phí gửi xe" },

  // 6. Gói cước thành viên
  { url: "/user/package/register", category: "Package", description: "Đăng ký gói cước giữ xe theo tháng" },
  { url: "/user/package/cancel", category: "Package", description: "Hủy gói cước giữ xe thành viên" },
  { url: "/admin/package/cancel", category: "Package", description: "Admin hủy gói cước của người dùng" },
  { url: "/admin/package/extend", category: "Package", description: "Admin gia hạn gói cước cho người dùng" },
  { url: "/admin/package/assign", category: "Package", description: "Admin đăng ký/gán gói cước trực tiếp" },

  // 7. Nhân viên soát vé
  { url: "/employee/manager/", category: "Employee", description: "Tra cứu thông tin chủ xe khi quét vào/ra" },
  { url: "/employee/getInforEmployee/", category: "Employee", description: "Lấy thông tin ca trực và bãi xe phụ trách" },
  { url: "/employee/parking-lot-history/", category: "Employee", description: "Xem lịch sử xe ra vào tại bãi được giao" },
  { url: "/employee/addTicket/", category: "Employee", description: "Tạo vé xe lượt mới cho xe vào bãi" },
  { url: "/employee/updateTicketAndUser/", category: "Employee", description: "Cập nhật thông tin vé khi xe ra bãi" },
  { url: "/employee/addTicketMongo/", category: "Employee", description: "Ghi nhận vé xe vào MongoDB" },
  { url: "/employee/updateTicketAndUserMongo/", category: "Employee", description: "Xác nhận xe ra bãi trong MongoDB" },
  { url: "/employee/handleSaveInOutHistory/", category: "Employee", description: "Lưu lịch sử xe vào/ra bãi đỗ xe" },
  { url: "/employee/getAllTicket", category: "Employee", description: "Xem danh sách toàn bộ vé xe" },
  { url: "/employee/getAllTicketInArea/", category: "Employee", description: "Lấy danh sách xe hiện đang gửi trong bãi" },
  { url: "/employee/getAllTicketOutArea/", category: "Employee", description: "Lấy danh sách xe đã hoàn tất thanh toán ra bãi" },
  { url: "/employee/getTicketByLicensePlate/", category: "Employee", description: "Tìm kiếm vé xe nhanh theo biển số" },
  { url: "/employee/getTicketByLicensePlateInArea/", category: "Employee", description: "Tìm xe đang đỗ trong bãi theo biển số" },
  { url: "/employee/getTicketByLicensePlateOutArea/", category: "Employee", description: "Tìm xe đã rời bãi theo biển số" },
  { url: "/employee/parkingEvidence/:ref", category: "Employee", description: "Xem ảnh minh chứng đối soát xe vào/ra trên AWS S3" },

  // 8. Quản trị hệ thống (Admin)
  { url: "/admin/infomation", category: "Admin", description: "Xem hồ sơ quản trị viên" },
  { url: "/admin/updateAdminInfo", category: "Admin", description: "Cập nhật thông tin cá nhân quản trị viên" },
  { url: "/admin/listUser", category: "Admin", description: "Quản lý danh sách khách hàng" },
  { url: "/admin/listEmployee", category: "Admin", description: "Quản lý danh sách nhân viên bãi xe" },
  { url: "/admin/user/infomation/:userCode", category: "Admin", description: "Xem chi tiết hồ sơ tài khoản người dùng" },
  { url: "/admin/user/find/", category: "Admin", description: "Tìm kiếm người dùng theo mã hoặc tên" },
  { url: "/admin/user/getAvatar/:fileName", category: "Admin", description: "Xem ảnh nhận diện khuôn mặt người dùng" },
  { url: "/admin/listparkinglot/read", category: "Admin", description: "Xem danh sách các bãi giữ xe toàn trường" },
  { url: "/admin/parkinglot/create", category: "Admin", description: "Thêm bãi giữ xe mới" },
  { url: "/admin/parkinglot/update", category: "Admin", description: "Cập nhật thông tin bãi giữ xe" },
  { url: "/admin/parkinglot/delete/:id", category: "Admin", description: "Xóa bãi giữ xe" },
  { url: "/admin/parkinglot/vehicles/:code", category: "Admin", description: "Xem danh sách xe hiện đang trong bãi theo mã" },
  { url: "/admin/in-out-history", category: "Admin", description: "Xem lịch sử xe ra vào toàn hệ thống" },
  { url: "/admin/parkingEvidence/:ref", category: "Admin", description: "Xem ảnh minh chứng đối soát xe vào/ra (Admin)" },
  { url: "/admin/revenueStats", category: "Admin", description: "Xem thống kê báo cáo doanh thu" },
  { url: "/admin/ewallets", category: "Admin", description: "Quản lý danh sách ví điện tử toàn hệ thống" },
  { url: "/admin/ewallet/recharge", category: "Admin", description: "Nạp tiền thủ công vào ví người dùng" },
  { url: "/admin/ewallet/status", category: "Admin", description: "Khóa / Mở khóa ví người dùng" },
  { url: "/admin/registered-vehicles", category: "Admin", description: "Quản lý phương tiện đăng ký toàn hệ thống" },
  { url: "/admin/vehicle/create", category: "Admin", description: "Đăng ký phương tiện trực tiếp cho người dùng" },
  { url: "/admin/vehicle/status", category: "Admin", description: "Kiểm duyệt / Duyệt cà-vẹt phương tiện" },
  { url: "/admin/vehicle/update", category: "Admin", description: "Cập nhật thông tin phương tiện" },
  { url: "/admin/addAUser", category: "Admin", description: "Tạo tài khoản người dùng mới" },
  { url: "/admin/addEmployee", category: "Admin", description: "Tạo tài khoản nhân viên bãi xe mới" },
  { url: "/admin/addListUsers", category: "Admin", description: "Import danh sách người dùng từ file Excel/CSV" },
  { url: "/admin/addListEmployees", category: "Admin", description: "Import danh sách nhân viên từ file Excel/CSV" },
  { url: "/admin/delete/user/", category: "Admin", description: "Xóa tài khoản người dùng" },
  { url: "/admin/delete/list-user", category: "Admin", description: "Xóa nhiều tài khoản theo danh sách" },

  // 9. AI Assistant & Hỗ trợ kỹ thuật
  { url: "/user/chat", category: "Support", description: "Trò chuyện tương tác với trợ lý ảo AI" },
  { url: "/user/support-tickets", category: "Support", description: "Tạo và xem phiếu yêu cầu hỗ trợ" },
  { url: "/admin/support-tickets", category: "Support", description: "Quản lý và giải quyết các phiếu hỗ trợ" },
];

/**
 * Lấy toàn bộ danh sách Access Policies
 */
const getAllPolicies = async () => {
  try {
    const policies = await AccessPolicy.find({}).sort({ role: 1 }).lean();
    return {
      EC: 1,
      EM: "Lấy danh sách chính sách phân quyền thành công!",
      DT: policies,
    };
  } catch (error) {
    console.error("Lỗi getAllPolicies:", error);
    return { EC: -1, EM: "Lỗi server khi lấy access policies: " + error.message, DT: [] };
  }
};

/**
 * Lấy danh mục endpoint API có sẵn
 */
const getAvailableEndpoints = () => {
  return {
    EC: 1,
    EM: "Lấy danh mục endpoint thành công!",
    DT: SYSTEM_ENDPOINT_CATALOG,
  };
};

/**
 * Tạo mới một Access Policy (Role mới)
 */
const createPolicy = async (payload) => {
  try {
    const { role, description, permissions = [], roles = [] } = payload;
    if (!role || !role.trim()) {
      return { EC: 0, EM: "Tên vai trò (role) không được để trống!" };
    }

    const cleanRole = role.trim();
    const existing = await AccessPolicy.findOne({ role: cleanRole });
    if (existing) {
      return { EC: 0, EM: `Vai trò '${cleanRole}' đã tồn tại trong hệ thống!` };
    }

    // Tìm legacyGroupId lớn nhất để gán ID kế tiếp
    const all = await AccessPolicy.find({}).lean();
    const maxGroupId = all.reduce((max, item) => {
      const num = parseInt(item.legacyGroupId, 10);
      return !isNaN(num) && num > max ? num : max;
    }, 0);
    const nextGroupId = String(maxGroupId + 1);

    // Đồng bộ permissions và roles
    const mergedRoles = [...roles];
    const roleUrls = new Set(mergedRoles.map((r) => r.url));

    permissions.forEach((url) => {
      if (!roleUrls.has(url)) {
        const foundInCatalog = SYSTEM_ENDPOINT_CATALOG.find((ep) => ep.url === url);
        mergedRoles.push({
          legacyRoleId: String(Date.now().toString().slice(-4) + Math.floor(Math.random() * 100)),
          url,
          description: foundInCatalog ? foundInCatalog.description : "",
        });
        roleUrls.add(url);
      }
    });

    const finalPermissions = Array.from(roleUrls);

    const newPolicy = await AccessPolicy.create({
      role: cleanRole,
      description: description || `Vai trò ${cleanRole}`,
      legacyGroupId: nextGroupId,
      permissions: finalPermissions,
      roles: mergedRoles,
      schemaVersion: 2,
    });

    return {
      EC: 1,
      EM: `Đã tạo vai trò '${cleanRole}' thành công!`,
      DT: newPolicy,
    };
  } catch (error) {
    console.error("Lỗi createPolicy:", error);
    return { EC: -1, EM: "Lỗi khi tạo chính sách phân quyền: " + error.message };
  }
};

/**
 * Cập nhật một Access Policy
 */
const updatePolicy = async (payload) => {
  try {
    const { id, role, description, permissions = [], roles = [] } = payload;
    const policy = id
      ? await AccessPolicy.findById(id)
      : await AccessPolicy.findOne({ role });

    if (!policy) {
      return { EC: 0, EM: "Không tìm thấy chính sách phân quyền cần cập nhật!" };
    }

    if (description !== undefined) {
      policy.description = description;
    }

    // Đồng bộ permissions và roles
    const mergedRoles = Array.isArray(roles) && roles.length > 0 ? [...roles] : [...policy.roles];
    const roleUrls = new Set(mergedRoles.map((r) => r.url));

    permissions.forEach((url) => {
      if (!roleUrls.has(url)) {
        const found = SYSTEM_ENDPOINT_CATALOG.find((ep) => ep.url === url);
        mergedRoles.push({
          legacyRoleId: String(Date.now().toString().slice(-4) + Math.floor(Math.random() * 100)),
          url,
          description: found ? found.description : "",
        });
        roleUrls.add(url);
      }
    });

    policy.roles = mergedRoles;
    policy.permissions = Array.from(new Set(mergedRoles.map((r) => r.url)));

    await policy.save();

    // Đồng bộ permissions cho tất cả Accounts thuộc role này
    await Account.updateMany(
      { role: policy.role },
      { $set: { permissions: policy.permissions } }
    );

    return {
      EC: 1,
      EM: `Đã cập nhật chính sách phân quyền '${policy.role}' thành công!`,
      DT: policy,
    };
  } catch (error) {
    console.error("Lỗi updatePolicy:", error);
    return { EC: -1, EM: "Lỗi khi cập nhật chính sách phân quyền: " + error.message };
  }
};

/**
 * Thêm quyền truy cập (Endpoint) vào một Role
 */
const addPermissionToRole = async ({ role, url, description }) => {
  try {
    if (!role || !url) {
      return { EC: 0, EM: "Vui lòng cung cấp vai trò và URL endpoint!" };
    }

    const cleanUrl = url.trim();
    const policy = await AccessPolicy.findOne({ role });
    if (!policy) {
      return { EC: 0, EM: `Không tìm thấy vai trò '${role}'!` };
    }

    // Kiểm tra xem URL đã có trong permissions chưa
    if (policy.permissions.includes(cleanUrl)) {
      // Nếu đã có, chỉ cập nhật mô tả nếu có
      if (description) {
        const item = policy.roles.find((r) => r.url === cleanUrl);
        if (item) item.description = description;
        await policy.save();
      }
      return { EC: 1, EM: `Quyền '${cleanUrl}' đã có trong vai trò '${role}'. Đã đồng bộ mô tả.` };
    }

    const foundCatalog = SYSTEM_ENDPOINT_CATALOG.find((ep) => ep.url === cleanUrl);
    const desc = description || (foundCatalog ? foundCatalog.description : "Quyền truy cập API " + cleanUrl);

    policy.permissions.push(cleanUrl);
    policy.roles.push({
      legacyRoleId: String(Date.now().toString().slice(-4) + Math.floor(Math.random() * 100)),
      url: cleanUrl,
      description: desc,
    });

    await policy.save();

    // Đồng bộ quyền sang accounts
    await Account.updateMany(
      { role: policy.role },
      { $addToSet: { permissions: cleanUrl } }
    );

    return {
      EC: 1,
      EM: `Đã gán quyền '${cleanUrl}' cho vai trò '${role}' thành công!`,
      DT: policy,
    };
  } catch (error) {
    console.error("Lỗi addPermissionToRole:", error);
    return { EC: -1, EM: "Lỗi khi thêm quyền vào vai trò: " + error.message };
  }
};

/**
 * Gỡ bỏ một quyền khỏi Role
 */
const removePermissionFromRole = async ({ role, url }) => {
  try {
    if (!role || !url) {
      return { EC: 0, EM: "Vui lòng cung cấp vai trò và URL endpoint cần gỡ!" };
    }

    const cleanUrl = url.trim();
    const policy = await AccessPolicy.findOne({ role });
    if (!policy) {
      return { EC: 0, EM: `Không tìm thấy vai trò '${role}'!` };
    }

    policy.permissions = policy.permissions.filter((p) => p !== cleanUrl);
    policy.roles = policy.roles.filter((r) => r.url !== cleanUrl);

    await policy.save();

    // Đồng bộ quyền gỡ bỏ khỏi accounts
    await Account.updateMany(
      { role: policy.role },
      { $pull: { permissions: cleanUrl } }
    );

    return {
      EC: 1,
      EM: `Đã gỡ quyền '${cleanUrl}' khỏi vai trò '${role}' thành công!`,
      DT: policy,
    };
  } catch (error) {
    console.error("Lỗi removePermissionFromRole:", error);
    return { EC: -1, EM: "Lỗi khi gỡ quyền khỏi vai trò: " + error.message };
  }
};

/**
 * Xóa một Role (Chính sách)
 */
const deletePolicy = async (id) => {
  try {
    const policy = await AccessPolicy.findById(id);
    if (!policy) {
      return { EC: 0, EM: "Không tìm thấy chính sách phân quyền cần xóa!" };
    }

    const systemRoles = ["Client", "Admin", "Employee"];
    if (systemRoles.includes(policy.role)) {
      return {
        EC: 0,
        EM: `Không thể xóa vai trò mặc định '${policy.role}' của hệ thống! Bạn chỉ có thể chỉnh sửa các quyền bên trong.`,
      };
    }

    // Kiểm tra xem có tài khoản nào đang gắn vai trò này không
    const count = await Account.countDocuments({ role: policy.role });
    if (count > 0) {
      return {
        EC: 0,
        EM: `Đang có ${count} tài khoản thuộc vai trò '${policy.role}'. Vui lòng chuyển các tài khoản này sang vai trò khác trước khi xóa!`,
      };
    }

    await AccessPolicy.findByIdAndDelete(id);

    return {
      EC: 1,
      EM: `Đã xóa vai trò '${policy.role}' thành công!`,
    };
  } catch (error) {
    console.error("Lỗi deletePolicy:", error);
    return { EC: -1, EM: "Lỗi khi xóa chính sách phân quyền: " + error.message };
  }
};

export default {
  getAllPolicies,
  getAvailableEndpoints,
  createPolicy,
  updatePolicy,
  addPermissionToRole,
  removePermissionFromRole,
  deletePolicy,
};

