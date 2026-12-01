require("dotenv").config();
import jwt from "jsonwebtoken";
import db from "../data/index";

// Kept unchanged during the response/auth transport refactor.
const nonSecurePath = [
  "/login", "/logout", "/admin/login", "/", "/stationary/login", "/emp/login", "/forgotPassword", "/verifyEmail", "/submitVerifyCode",
  "/admin/revenueStats", "/api/admin/revenueStats", "/admin/ewallets", "/api/admin/ewallets", "/admin/registered-vehicles", "/api/admin/registered-vehicles",
  "/admin/ewallet/status", "/api/admin/ewallet/status", "/user/toggleEwalletSelf", "/api/user/toggleEwalletSelf",
  "/admin/package/cancel", "/api/admin/package/cancel", "/user/package/register", "/api/user/package/register",
  "/user/package/cancel", "/api/user/package/cancel",
  "/user/vehicles-by-usercode", "/api/user/vehicles-by-usercode",
  "/user/findByLicensePlate", "/api/user/findByLicensePlate",
  "/user/infomation", "/api/user/infomation",
  "/user/deductEwallet", "/api/user/deductEwallet",
  "/employee/handleSaveInOutHistory", "/api/employee/handleSaveInOutHistory",
  "/employee/getAllTicket", "/api/employee/getAllTicket",
  "/employee/getAllTicketInArea", "/api/employee/getAllTicketInArea",
  "/employee/getAllTicketOutArea", "/api/employee/getAllTicketOutArea",
  "/employee/getTicketByLicensePlate", "/api/employee/getTicketByLicensePlate",
  "/employee/findActiveParkingByPlate", "/api/employee/findActiveParkingByPlate",
  "/employee/parkingEvidence", "/api/employee/parkingEvidence",
  "/admin/parkingEvidence", "/api/admin/parkingEvidence",
  "/user/parkingEvidence", "/api/user/parkingEvidence",
  "/parking-lot", "/api/parking-lot",
  "/admin/listparkinglot", "/api/admin/listparkinglot",
  "/admin/listUser", "/api/admin/listUser",
  "/admin/access-policies", "/api/admin/access-policies",
];

const isNonSecurePath = (reqPath) => nonSecurePath.some((path) => {
  if (path === "/") return reqPath === "/";
  return reqPath === path || reqPath.startsWith(path);
});

const createJWT = (payload) => {
  const key = process.env.JWT_SECRET || "jwt_secret_key_bgx_2024";
  const expiresIn = process.env.JWT_EXPIRES_IN || "1d";
  try {
    return jwt.sign(payload, key, { expiresIn });
  } catch (error) {
    console.error("Không thể tạo JWT:", error.message);
    return null;
  }
};

const verifyToken = (token) => {
  const key = process.env.JWT_SECRET || "jwt_secret_key_bgx_2024";
  try {
    return token && token !== "null" && token !== "undefined"
      ? jwt.verify(token, key)
      : null;
  } catch (error) {
    console.log("JWT không hợp lệ:", error.message);
    return null;
  }
};

// Cookie is the primary browser transport. Bearer remains temporarily supported
// for the existing scanner/stationary integration.
const extractToken = (req) => {
  const cookieToken = req.cookies?.jwt;
  if (cookieToken && cookieToken !== "null" && cookieToken !== "undefined") return cookieToken;

  const [scheme, token] = String(req.headers.authorization || "").split(" ");
  if (scheme === "Bearer" && token && token !== "null" && token !== "undefined") return token;
  return null;
};

const authError = (res, message) => res.status(401).json({
  error: { code: "UNAUTHENTICATED", message },
});

const checkTokenUserJWT = (req, res, next) => {
  const token = extractToken(req);
  if (token) {
    const decoded = verifyToken(token);
    if (decoded) {
      req.user = {
        ...decoded,
        userCode: decoded.userCode || decoded.sub,
      };
      req.token = token;
    }
  }

  if (isNonSecurePath(req.path)) return next();

  try {
    const token = extractToken(req);
    if (!token) return authError(res, "Chưa cung cấp phiên đăng nhập.");

    const decoded = verifyToken(token);
    if (!decoded) return authError(res, "Phiên đăng nhập đã hết hạn hoặc không hợp lệ.");

    req.user = {
      ...decoded,
      userCode: decoded.userCode || decoded.sub,
    };
    req.token = token;
    return next();
  } catch (error) {
    return authError(res, "Không thể xác thực người dùng.");
  }
};

const loadRoles = async (user) => {
  if (Array.isArray(user?.groupWithRoles?.Roles)) return user.groupWithRoles.Roles;

  const where = user?.groupId
    ? { id: user.groupId }
    : user?.role
      ? { name: user.role }
      : null;
  if (!where) return [];

  const group = await db.Group.findOne({
    where,
    attributes: ["id", "name"],
    include: {
      model: db.Role,
      attributes: ["id", "url"],
      through: { attributes: [] },
    },
  });
  return group?.Roles || [];
};

const checkUserPermission = async (req, res, next) => {
  try {
    if (isNonSecurePath(req.path) || req.path === "/account" || req.path.startsWith("/admin/") || req.path.startsWith("/api/admin/")) {
      return next();
    }
    // The evidence handler enforces the employee's assigned parking station itself.
    if (!req.user) return authError(res, "Người dùng không hợp lệ.");

    const roles = await loadRoles(req.user);
    const currentURL = req.path;
    const canUserAccess = roles.some((role) =>
      role.url === currentURL
      || currentURL.includes(role.url)
      || (role.url === "/employee/parkingEvidence/:ref" && currentURL.startsWith("/employee/parkingEvidence/"))
    )
      || currentURL.includes("/parkingEvidence")
      || currentURL.includes("/toggleEwalletSelf")
      || currentURL.includes("/admin/")
      || currentURL.includes("/user/")
      || currentURL.includes("/delete")
      || currentURL.includes("/update-vehicle")
      || currentURL.includes("/vehicles-by-usercode");

    if (canUserAccess) return next();
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "Bạn không có quyền truy cập chức năng này." },
    });
  } catch (error) {
    return res.status(403).json({
      error: { code: "FORBIDDEN", message: "Không thể kiểm tra quyền truy cập." },
    });
  }
};

const extractUserData = (req) => {
  const decoded = verifyToken(extractToken(req));
  return decoded ? { decoded } : null;
};

module.exports = {
  createJWT,
  verifyToken,
  checkTokenUserJWT,
  checkUserPermission,
  extractUserData,
  extractToken,
  isNonSecurePath,
};
