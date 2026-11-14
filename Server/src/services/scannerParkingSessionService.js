const redis = require("../config/parkingEvidenceRedis");

const ttlSeconds = Math.max(60, Number(process.env.SCANNER_PARKING_SESSION_TTL_SECONDS || 60 * 60 * 24 * 30));
const segment = (value) => encodeURIComponent(String(value || "unknown"));

const activeKey = (flow, stationCode, vehicleKey) => flow === "auto"
  ? `bgx:station:${segment(stationCode)}:auto:vehicle:${segment(vehicleKey)}:active`
  : `bgx:station:${segment(stationCode)}:scan:card:${segment(vehicleKey)}:active`;
const sessionKey = (flow, stationCode, sessionId) =>
  `bgx:station:${segment(stationCode)}:${flow}:session:${segment(sessionId)}`;

async function findActiveSession({ flow = "auto", stationCode, vehicleKey }) {
  const keys = flow === "auto"
    ? [
      activeKey(flow, stationCode, vehicleKey),
      `bgx:station:${segment(stationCode)}:vehicle:${segment(vehicleKey)}:active`,
      `${vehicleKey}-${stationCode}`,
    ]
    : [activeKey(flow, stationCode, vehicleKey), `result:${vehicleKey}`];
  for (const key of keys) {
    const value = await (await redis.getParkingEvidenceRedis()).get(key);
    if (value) return { record: JSON.parse(value) };
  }
  return { record: null };
}

async function saveSession({ flow = "auto", stationCode, vehicleKey, session }) {
  const client = await redis.getParkingEvidenceRedis();
  const serialized = JSON.stringify({ ...session, flow, stationCode });
  await client.set(sessionKey(flow, stationCode, session.sessionId), serialized, { EX: ttlSeconds });
  // Keep the active pointer until the next entry replaces it. Completed sessions remain
  // addressable by sessionId for history evidence and are never deleted on exit.
  await client.set(activeKey(flow, stationCode, vehicleKey), serialized, { EX: ttlSeconds });
  return { sessionId: session.sessionId, status: session.status || null };
}

module.exports = { findActiveSession, saveSession };
