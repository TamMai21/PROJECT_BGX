const redis = require("../config/parkingEvidenceRedis");

const ttlSeconds = Math.max(60, Number(process.env.SCANNER_PARKING_SESSION_TTL_SECONDS || 60 * 60 * 24 * 30));
const segment = (value) => encodeURIComponent(String(value || "unknown"));

const activeKey = (flow, stationCode, vehicleKey) => flow === "auto"
  ? `bgx:station:${segment(stationCode)}:auto:vehicle:${segment(vehicleKey)}:active`
  : `bgx:station:${segment(stationCode)}:scan:card:${segment(vehicleKey)}:active`;
const sessionKey = (flow, stationCode, sessionId) =>
  `bgx:station:${segment(stationCode)}:${flow}:session:${segment(sessionId)}`;

const normalizeKeyValue = (value) =>
  String(value || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();

const isGuestUserCode = (code) => {
  const upper = String(code || "").trim().toUpperCase();
  return !upper || upper === "KHACH VANG LAI" || upper === "GUEST_KHACH_VANGLAI";
};

const isRegisteredSession = (record) => {
  if (!record || typeof record !== "object") return false;
  if (record.isGuest === true || record.isRegisteredUser === false) return false;
  if (record.isRegisteredUser === true) return true;
  const code = record.userCode || record.dataVehicleAndPeople?.userInfo?.userCode;
  if (code && !isGuestUserCode(code)) return true;
  const nestedCode = record.dataVehicleAndPeople?.userInfo?.userData?.userCode;
  return Boolean(nestedCode && !isGuestUserCode(nestedCode));
};

const isActiveSessionRecord = (record) => Boolean(
  record &&
  !["COMPLETED", "PROCESSED"].includes(String(record.status || "").toUpperCase())
);

async function findActiveSession({ flow = "auto", stationCode, vehicleKey }) {
  const client = await redis.getParkingEvidenceRedis();
  const normKey = segment(normalizeKeyValue(vehicleKey));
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
    const value = await client.get(key);
    if (value) return { record: JSON.parse(value) };
  }

  // Cho phép người dùng đã có tài khoản đi vào bằng Auto và ra bằng Thẻ (hoặc ngược lại)
  const otherFlow = flow === "auto" ? "scan" : "auto";
  const crossKeys = [
    activeKey(otherFlow, stationCode, vehicleKey),
    ...(normKey && normKey !== segment(vehicleKey) ? [activeKey(otherFlow, stationCode, normKey)] : []),
  ];
  for (const key of crossKeys) {
    const value = await client.get(key);
    if (!value) continue;
    const parsed = JSON.parse(value);
    if (isActiveSessionRecord(parsed) && isRegisteredSession(parsed)) {
      return { record: parsed };
    }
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
  const originFlow = session.originFlow || session.flow || flow;
  const serialized = JSON.stringify({ ...session, originFlow, flow, stationCode });
  await client.set(sessionKey(flow, stationCode, session.sessionId), serialized, { EX: ttlSeconds });

  const isCompleted = ['COMPLETED', 'PROCESSED'].includes(String(session.status || '').toUpperCase());
  const normKey = segment(normalizeKeyValue(vehicleKey));
  if (isCompleted) {
    // Đồng bộ bản ghi COMPLETED sang cả luồng gốc nếu xe đi 2 làn khác nhau (VD: vào Auto -> ra Scan)
    if (originFlow && originFlow !== flow && session.sessionId) {
      await client.set(sessionKey(originFlow, stationCode, session.sessionId), serialized, { EX: ttlSeconds });
    }
    // Khi xe đã ra (COMPLETED): Xóa toàn bộ activeKey ở cả flow hiện tại và flow gốc (nếu ra khác làn)
    const keysToDelete = new Set([
      activeKey(flow, stationCode, vehicleKey),
      activeKey(flow, stationCode, normKey),
      activeKey("auto", stationCode, vehicleKey),
      activeKey("auto", stationCode, normKey),
      activeKey("scan", stationCode, vehicleKey),
      activeKey("scan", stationCode, normKey),
      `bgx:station:${segment(stationCode)}:vehicle:${segment(vehicleKey)}:active`,
      `${vehicleKey}-${stationCode}`,
    ]);
    const extraIdentifiers = [
      session.licensePlate,
      session.plate,
      session.plateData,
      session.uid,
      session.data?.[0]?.plate,
    ].filter(Boolean);
    for (const idVal of extraIdentifiers) {
      const normId = segment(normalizeKeyValue(idVal));
      keysToDelete.add(activeKey("auto", stationCode, idVal));
      keysToDelete.add(activeKey("auto", stationCode, normId));
      keysToDelete.add(activeKey("scan", stationCode, idVal));
      keysToDelete.add(activeKey("scan", stationCode, normId));
    }
    for (const key of keysToDelete) {
      await client.del(key);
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
