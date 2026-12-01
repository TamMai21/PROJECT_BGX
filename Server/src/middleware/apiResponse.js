const API_V2_MEDIA_TYPE = "application/vnd.bgx.v2+json";

const sensitiveKeys = new Set([
  "password",
  "accountPassword",
  "ewalletPassword",
  "securityCode",
  "access_token",
  "accessToken",
  "refresh_token",
  "refreshToken",
  "token",
]);

const internalKeys = new Set([
  "_previousDataValues",
  "_changed",
  "_options",
  "isNewRecord",
  "__v",
]);

const wantsApiV2 = (req) => {
  const accept = String(req.get("accept") || "").toLowerCase();
  return accept.includes(API_V2_MEDIA_TYPE) || req.get("x-api-version") === "2";
};

const sanitizeResponseData = (value, seen = new WeakSet()) => {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (Buffer.isBuffer(value)) return value;
  if (Array.isArray(value)) return value.map((item) => sanitizeResponseData(item, seen));
  if (typeof value !== "object") return value;

  const plain = typeof value.toJSON === "function" ? value.toJSON() : value;
  if (plain !== value) return sanitizeResponseData(plain, seen);
  if (seen.has(plain)) return undefined;
  seen.add(plain);

  const result = {};
  for (const [key, item] of Object.entries(plain)) {
    if (sensitiveKeys.has(key) || internalKeys.has(key)) continue;
    if (key === "Roles") continue;
    const sanitized = sanitizeResponseData(item, seen);
    if (sanitized !== undefined) result[key] = sanitized;
  }
  seen.delete(plain);
  return result;
};

const normalizeLegacyPayload = (payload) => {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { data: sanitizeResponseData(payload) };
  }

  if (Object.prototype.hasOwnProperty.call(payload, "data") || payload.error) {
    return sanitizeResponseData(payload);
  }

  if (Object.prototype.hasOwnProperty.call(payload, "EC")) {
    const message = payload.EM || undefined;
    const ecNum = Number(payload.EC);
    const hasValidData = payload.DT && (Array.isArray(payload.DT) ? payload.DT.length > 0 : typeof payload.DT === 'object' && Object.keys(payload.DT).length > 0);
    const isSuccessMessage = !/lỗi|error|fail|thất bại|không tìm thấy|not found/i.test(message || '');
    if (ecNum === 1 || (ecNum === 0 && hasValidData && isSuccessMessage)) {
      return {
        data: sanitizeResponseData(payload.DT),
        ...(message ? { message } : {}),
      };
    }
    return {
      error: {
        code: ecNum < 0 ? "INTERNAL_ERROR" : "BUSINESS_ERROR",
        message: message || "Yêu cầu không thành công",
      },
    };
  }

  return { data: sanitizeResponseData(payload) };
};

const apiResponseCompatibility = (req, res, next) => {
  if (!wantsApiV2(req)) return next();

  const originalJson = res.json.bind(res);
  res.json = (payload) => originalJson(normalizeLegacyPayload(payload));
  return next();
};

module.exports = {
  API_V2_MEDIA_TYPE,
  wantsApiV2,
  sanitizeResponseData,
  normalizeLegacyPayload,
  apiResponseCompatibility,
};
