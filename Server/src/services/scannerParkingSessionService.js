const redis = require("../config/parkingEvidenceRedis");

const ttlSeconds = Math.max(60, Number(process.env.SCANNER_PARKING_SESSION_TTL_SECONDS || 60 * 60 * 24 * 30));
const segment = (value) => encodeURIComponent(String(value || "unknown"));

const activeKey = (stationCode, licensePlate) =>
  `bgx:station:${segment(stationCode)}:auto:vehicle:${segment(licensePlate)}:active`;
const sessionKey = (stationCode, sessionId) =>
  `bgx:station:${segment(stationCode)}:auto:session:${segment(sessionId)}`;

async function findActiveSession({ stationCode, licensePlate }) {
  const keys = [
    activeKey(stationCode, licensePlate),
    `bgx:station:${segment(stationCode)}:vehicle:${segment(licensePlate)}:active`,
    `${licensePlate}-${stationCode}`,
  ];
  for (const key of keys) {
    const value = await (await redis.getParkingEvidenceRedis()).get(key);
    if (value) return { record: JSON.parse(value), matchedKey: key };
  }
  return { record: null, matchedKey: activeKey(stationCode, licensePlate) };
}

async function saveSession({ stationCode, licensePlate, session }) {
  const client = await redis.getParkingEvidenceRedis();
  const serialized = JSON.stringify({ ...session, flow: "auto", stationCode, licensePlate });
  await client.set(sessionKey(stationCode, session.sessionId), serialized, { EX: ttlSeconds });
  // Keep the active pointer until the next entry replaces it. Completed sessions remain
  // addressable by sessionId for history evidence and are never deleted on exit.
  await client.set(activeKey(stationCode, licensePlate), serialized, { EX: ttlSeconds });
  return { sessionId: session.sessionId, status: session.status || null };
}

module.exports = { findActiveSession, saveSession };
