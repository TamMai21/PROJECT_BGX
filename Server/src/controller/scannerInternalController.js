const { findActiveSession, saveSession } = require("../services/scannerParkingSessionService");

const lookupParkingSession = async (req, res) => {
  try {
    const stationCode = String(req.body?.stationCode || "").trim();
    const flow = String(req.body?.flow || "auto").trim();
    const vehicleKey = String(req.body?.vehicleKey || req.body?.licensePlate || "").trim();
    if (!stationCode || !vehicleKey || !["auto", "scan"].includes(flow)) {
      return res.status(400).json({ EC: -1, EM: "stationCode, vehicleKey, and a valid flow are required", DT: null });
    }
    const result = await findActiveSession({ flow, stationCode, vehicleKey });
    return res.status(200).json({ EC: 1, EM: "Parking session lookup complete", DT: result });
  } catch (error) {
    console.error("Scanner parking session lookup failed:", error.message);
    return res.status(503).json({ EC: -1, EM: "Parking session store unavailable", DT: null });
  }
};

const upsertParkingSession = async (req, res) => {
  try {
    const stationCode = String(req.body?.stationCode || "").trim();
    const flow = String(req.body?.flow || "auto").trim();
    const vehicleKey = String(req.body?.vehicleKey || req.body?.licensePlate || "").trim();
    const session = req.body?.session;
    if (!stationCode || !vehicleKey || !["auto", "scan"].includes(flow) || !session || typeof session !== "object" || Array.isArray(session)
      || !String(session.sessionId || "").trim()) {
      return res.status(400).json({ EC: -1, EM: "stationCode, vehicleKey, flow, and session.sessionId are required", DT: null });
    }
    const result = await saveSession({ flow, stationCode, vehicleKey, session });
    return res.status(200).json({ EC: 1, EM: "Parking session saved", DT: result });
  } catch (error) {
    console.error("Scanner parking session save failed:", error.message);
    return res.status(503).json({ EC: -1, EM: "Parking session store unavailable", DT: null });
  }
};

module.exports = { lookupParkingSession, upsertParkingSession };
