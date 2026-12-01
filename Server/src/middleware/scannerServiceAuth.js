const crypto = require("crypto");

module.exports = function scannerServiceAuth(req, res, next) {
  const expected = process.env.SCANNER_EVIDENCE_API_KEY || "bgx_internal_scanner_secret_key_2024";
  const provided = String(req.get("x-scanner-api-key") || "");
  const expectedBuffer = Buffer.from(expected);
  const providedBuffer = Buffer.from(provided);

  if (!expected || expectedBuffer.length !== providedBuffer.length || !crypto.timingSafeEqual(expectedBuffer, providedBuffer)) {
    return res.status(401).json({ EC: -1, EM: "Scanner service authentication failed", DT: null });
  }
  return next();
};
