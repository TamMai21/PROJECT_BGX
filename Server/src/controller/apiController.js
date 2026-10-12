import loginService from "../services/loginService";
import accountServices from "../services/advanceServices/accountServices";
import { createJWT } from "../middleware/jwtConfig";
import { wantsApiV2 } from "../middleware/apiResponse";
import {
  toAdminDto,
  toAuthSessionDto,
  toAuthTokenPayload,
  toEmployeeDto,
  toUserProfileDto,
} from "../dto";
import { success, failure } from "../shared/http/response";

const authCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

const sourceFromLoginResult = (result) => result?.DT?.adminData || result?.DT?.userData;

const sessionDtoFor = (source) => {
  const role = source?.Group?.name || source?.role || "";
  if (role === "Admin") return { user: toAdminDto(source) };
  if (role === "Employee" || String(source?.userCode || "").toUpperCase().startsWith("NV")) {
    return { user: toEmployeeDto(source) };
  }
  return { user: toUserProfileDto(source) };
};

const setCompactAuthCookie = (res, source, maxAge) => {
  const token = createJWT(toAuthTokenPayload(source));
  if (!token) return false;
  res.cookie("jwt", token, { ...authCookieOptions, maxAge });
  return true;
};

const sendLoginResult = (req, res, result, maxAge) => {
  if (!wantsApiV2(req)) {
    if (result?.DT?.access_token) {
      res.cookie("jwt", result.DT.access_token, { ...authCookieOptions, maxAge });
    }
    return res.status(200).json(result);
  }

  if (!result || Number(result.EC) !== 1) {
    return failure(res, {
      status: Number(result?.EC) < 0 ? 500 : 401,
      code: Number(result?.EC) < 0 ? "LOGIN_FAILED" : "INVALID_CREDENTIALS",
      message: result?.EM || "Thông tin đăng nhập không chính xác",
    });
  }

  const source = sourceFromLoginResult(result);
  if (!source || !setCompactAuthCookie(res, source, maxAge)) {
    return failure(res, { status: 500, code: "SESSION_CREATE_FAILED", message: "Không thể tạo phiên đăng nhập" });
  }
  return success(res, sessionDtoFor(source), { message: "Đăng nhập thành công" });
};

const handleLogin = async (req, res) => {
  try {
    return sendLoginResult(req, res, await loginService.loginAction(req.body), 24 * 60 * 60 * 1000);
  } catch (error) {
    console.log("Error at handleLogin:", error);
    return failure(res, { status: 500, code: "LOGIN_FAILED", message: "Không thể đăng nhập" });
  }
};

// Stationary/scanner keeps its legacy token response until that separate app is migrated.
const handleLoginAtStationary = async (req, res) => {
  try {
    const data = await loginService.loginStationaryAction(req.body);
    if (data?.DT?.access_token) {
      res.cookie("jwt", data.DT.access_token, { ...authCookieOptions, maxAge: 24 * 60 * 60 * 1000 });
    }
    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ EM: "Error at server", EC: -1, DT: "" });
  }
};

const handleLogout = (req, res) => {
  res.clearCookie("jwt", authCookieOptions);
  if (!wantsApiV2(req)) return res.status(200).json({ EM: "Đã đăng xuất", EC: 1, DT: "" });
  return success(res, null, { message: "Đã đăng xuất" });
};

const handleAdminLogin = async (req, res) => {
  try {
    return sendLoginResult(req, res, await loginService.loginAdminAction(req.body), 60 * 60 * 1000);
  } catch (error) {
    console.log("Error at handleAdminLogin:", error);
    return failure(res, { status: 500, code: "LOGIN_FAILED", message: "Không thể đăng nhập quản trị" });
  }
};

const handleAdminLogout = handleLogout;

const getUserAccount = async (req, res) => {
  try {
    const userCode = req.user?.userCode || req.user?.sub;
    if (!userCode) return failure(res, { status: 401, code: "UNAUTHENTICATED", message: "Chưa đăng nhập" });

    const refreshed = await accountServices.handleRefreshAccount({ valueLogin: userCode });
    if (!refreshed || Number(refreshed.EC) !== 1 || !refreshed.DT?.userData) {
      return failure(res, { status: 401, code: "SESSION_NOT_FOUND", message: "Không tìm thấy phiên người dùng" });
    }

    if (!wantsApiV2(req)) {
      return res.status(200).json({ EM: "Got account", EC: 1, DT: refreshed.DT });
    }
    return success(res, sessionDtoFor(refreshed.DT.userData));
  } catch (error) {
    console.log("Error at getUserAccount:", error);
    return failure(res, { status: 500, code: "ACCOUNT_LOAD_FAILED", message: "Không thể tải tài khoản" });
  }
};

const getAdminAccount = getUserAccount;

const forgotPassword = async (req, res) => {
  try {
    const response = await accountServices.forgotPasswordViaEmail(req.body);
    return res.status(200).json(response);
  } catch (error) {
    return res.status(500).json({ EM: "Lỗi không xác định", EC: -1, DT: [] });
  }
};

const verifyEmail = async (req, res) => {
  try {
    const response = await accountServices.verifyViaEmail(req.body);
    return res.status(200).json(response?.EC === 1 ? response : { EM: "Not OK", EC: 0, DT: [] });
  } catch (error) {
    return res.status(500).json({ EM: "Lỗi không xác định", EC: -1, DT: [] });
  }
};

const submitVerifyCode = async (req, res) => {
  try {
    return res.status(200).json(await accountServices.checkVerifyCode(req.body));
  } catch (error) {
    return res.status(500).json({ EM: "Lỗi không xác định", EC: -1, DT: [] });
  }
};

module.exports = {
  handleLogin,
  handleLoginAtStationary,
  handleLogout,
  handleAdminLogin,
  handleAdminLogout,
  getUserAccount,
  getAdminAccount,
  forgotPassword,
  verifyEmail,
  submitVerifyCode,
};
