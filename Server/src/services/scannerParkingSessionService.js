const redis = require("../config/parkingEvidenceRedis");

const ttlSeconds = Math.max(60, Number(process.env.SCANNER_PARKING_SESSION_TTL_SECONDS || 60 * 60 * 24 * 30));
const segment = (value) => encodeURIComponent(String(value || "unknown"));

const activeKey = (flow, stationCode, vehicleKey) => flow === "auto"
  ? `bgx:station:${segment(stationCode)}:auto:vehicle:${segment(vehicleKey)}:active`
  : `bgx:station:${segment(stationCode)}:scan:card:${segment(vehicleKey)}:active`;
const sessionKey = (flow, stationCode, sessionId) =>
  `bgx:station:${segment(stationCode)}:${flow}:session:${segment(sessionId)}`;

async function findActiveSession({ flow = "auto", stationCode, vehicleKey }) {
  const normKey = segment(String(vehicleKey || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase());
  const keys = flow === "auto"
    ? [
      activeKey(flow, stationCode, vehicleKey),
      activeKey(flow, stationCode, normKey),
      `bgx:station:${segment(stationCode)}:vehicle:${segment(vehicleKey)}:active`,
      `${vehicleKey}-${stationCode}`,
    ]
    : [
      activeKey(flow, stationCode, vehicleKey),
      activeKey(flow, stationCode, normKey),
      `result:${vehicleKey}`,
      `result:${normKey}`
    ];
  for (const key of keys) {
    const value = await (await redis.getParkingEvidenceRedis()).get(key);
    if (value) return { record: JSON.parse(value) };
  }

  // Luồng Auto xác định xe có đang trong bãi hoàn toàn dựa trên Redis activeKey (không fallback lịch sử cũ trong MongoDB).
  if (flow === "auto") {
    return { record: null };
  }

  // Fallback: Tra cứu trong MongoDB HistoryInOut nếu Redis không có hoặc hết hạn
  try {
    const { HistoryInOut } = require("../modelsMongo/HistoryInOut");
    const cleanKey = String(vehicleKey || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase();
    const targetStation = stationCode != null ? String(stationCode) : '';
    if (cleanKey) {
      const histories = await HistoryInOut.find({
        ...(targetStation ? {
          $or: [
            { stationId: targetStation },
            { "detailInOut.stationary": targetStation }
          ]
        } : {}),
        "detailInOut": {
          $elemMatch: {
            timeOut: null,
            type: "IN"
          }
        }
      }).sort({ updatedAt: -1 }).lean();

      let latestMatch = null;
      for (const history of histories) {
        if (!Array.isArray(history.detailInOut)) continue;
        const matchingDetails = history.detailInOut.filter(
          d => d.type === "IN" && !d.timeOut &&
            (!targetStation || !d.stationary || String(d.stationary) === targetStation) &&
            String(d.vehicle?.plate || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase() === cleanKey
        );
        for (const detail of matchingDetails) {
          const detailTs = detail.timeIn ? new Date(detail.timeIn).getTime() : 0;
          if (!latestMatch || detailTs > latestMatch.detailTs) {
            latestMatch = { history, detail, detailTs };
          }
        }
      }

      if (latestMatch) {
        const { history, detail } = latestMatch;
        const fallbackSessionId = detail.ref || `mongo-${history._id}-${new Date(detail.timeIn || Date.now()).getTime()}`;
        return {
          record: {
            sessionId: fallbackSessionId,
            ref: detail.ref || fallbackSessionId,
            timeIn: detail.timeIn ? new Date(detail.timeIn).toISOString() : null,
            licensePlate: detail.vehicle?.plate,
            plate: detail.vehicle?.plate,
            stationCode: detail.stationary || stationCode,
            data: [{ plate: detail.vehicle?.plate, vehicle: { type: detail.vehicle?.type || 'Xe máy' } }],
            dataVehicleAndPeople: {
              vehicleInfo: [{ plate: detail.vehicle?.plate, vehicle: { type: detail.vehicle?.type || 'Xe máy' } }],
              userInfo: { userCode: history.userCode }
            },
            status: 'IN_PROGRESS'
          }
        };
      }
    }
  } catch (errMongo) {
    // ignore
  }

  return { record: null };
}

async function saveSession({ flow = "auto", stationCode, vehicleKey, session }) {
  const client = await redis.getParkingEvidenceRedis();
  const serialized = JSON.stringify({ ...session, flow, stationCode });
  await client.set(sessionKey(flow, stationCode, session.sessionId), serialized, { EX: ttlSeconds });

  const isCompleted = ['COMPLETED', 'PROCESSED'].includes(String(session.status || '').toUpperCase());
  const normKey = segment(String(vehicleKey || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase());
  if (isCompleted) {
    // Khi xe đã ra (COMPLETED): Xóa toàn bộ activeKey trong Redis (giữ nguyên lịch sử trên MongoDB)
    await client.del(activeKey(flow, stationCode, vehicleKey));
    await client.del(activeKey(flow, stationCode, normKey));
    if (flow === "auto") {
      await client.del(`bgx:station:${segment(stationCode)}:vehicle:${segment(vehicleKey)}:active`);
      await client.del(`${vehicleKey}-${stationCode}`);
    }
  } else {
    // Khi xe đang gửi trong bãi (IN_PROGRESS): Lưu activeKey để đối soát khi xe RA
    await client.set(activeKey(flow, stationCode, vehicleKey), serialized, { EX: ttlSeconds });
    if (normKey && normKey !== segment(vehicleKey)) {
      await client.set(activeKey(flow, stationCode, normKey), serialized, { EX: ttlSeconds });
    }
  }

  return { sessionId: session.sessionId, status: session.status || null };
}

module.exports = { findActiveSession, saveSession };
