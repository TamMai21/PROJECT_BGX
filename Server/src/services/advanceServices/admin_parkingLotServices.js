import { MongoParkingLot } from "../../modelsMongo/MongoParkingLot";
import { ParkingSession } from "../../modelsMongo/ParkingSession";
import { HistoryInOut } from "../../modelsMongo/HistoryInOut";
import { VisitorTickets } from "../../modelsMongo/VisitorTickets";
import { Account } from "../../modelsMongo/Account";
import { UserDetail } from "../../modelsMongo/UserDetail";
import mongoose from "mongoose";

const buildLotAliasMap = (lots) => {
    const aliasMap = {};
    const lotNameMap = {};
    lots.forEach((lot, idx) => {
        const lotCode = (lot.code || `LOT-${idx + 1}`).toUpperCase();
        const lotName = lot.name || lot.description || `Khu bãi ${lotCode}`;
        lotNameMap[lotCode] = lotName;
        [lot.code, lot.legacyParkingLotId, lot.name, lot.description].forEach(k => {
            if (k !== undefined && k !== null && String(k).trim() !== "") {
                aliasMap[String(k).trim().toUpperCase()] = lotCode;
            }
        });
    });
    aliasMap["M001"] = aliasMap["M001"] || "VL";
    return { aliasMap, lotNameMap };
};

const getMergedActiveInSessions = async (lots) => {
    const { aliasMap } = buildLotAliasMap(lots);
    const [activeSessions, activeHistoryDocs] = await Promise.all([
        ParkingSession.find({ status: "IN" }).sort({ enteredAt: -1 }).lean(),
        HistoryInOut.find({
            detailInOut: {
                $elemMatch: {
                    type: "IN",
                    $or: [{ timeOut: null }, { timeOut: { $exists: false } }]
                }
            }
        }).lean()
    ]);

    const seenKeys = new Set();
    const merged = [];

    activeSessions.forEach(s => {
        const cleanP = (s.licensePlate || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
        const tInSec = s.enteredAt ? Math.floor(new Date(s.enteredAt).getTime() / 1000) : 0;
        const key = `${cleanP}_${tInSec}`;
        if (cleanP && tInSec) seenKeys.add(key);

        const rawLot = String(s.parkingLotCode || "").trim().toUpperCase();
        const resolvedCode = aliasMap[rawLot] || rawLot;
        merged.push({
            _id: s._id,
            lotCode: resolvedCode,
            licensePlate: (s.licensePlate || "").toUpperCase(),
            vehicleType: s.vehicleType,
            userCode: s.userCode,
            enteredAt: s.enteredAt,
            cost: s.cost || 0,
            paymentMethod: s.paymentMethod,
            packageName: s.packageName || null
        });
    });

    activeHistoryDocs.forEach(doc => {
        const docUserCode = doc.userCode ? String(doc.userCode).trim().toUpperCase() : null;
        (doc.detailInOut || []).forEach((d, idx) => {
            if (d.type !== "IN" || d.timeOut) return;
            const rawPlate = d.vehicle?.plate || "";
            const cleanP = rawPlate.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
            const tInSec = d.timeIn ? Math.floor(new Date(d.timeIn).getTime() / 1000) : 0;
            const key = `${cleanP}_${tInSec}`;
            if (cleanP && tInSec && seenKeys.has(key)) return;
            if (cleanP && tInSec) seenKeys.add(key);

            const byName = d.parkingLotName ? aliasMap[String(d.parkingLotName).trim().toUpperCase()] : null;
            const byStation = d.stationary ? aliasMap[String(d.stationary).trim().toUpperCase()] : null;
            const byDocStation = doc.stationId ? aliasMap[String(doc.stationId).trim().toUpperCase()] : null;
            const resolvedCode = byName || byStation || byDocStation || String(d.parkingLotName || doc.stationId || "").trim().toUpperCase();

            merged.push({
                _id: `HIO-${doc._id}-${idx}`,
                lotCode: resolvedCode,
                licensePlate: rawPlate.toUpperCase(),
                vehicleType: d.vehicle?.type || "Xe máy",
                userCode: docUserCode,
                enteredAt: d.timeIn,
                cost: d.cost || 0,
                paymentMethod: d.paymentMethod || "Ví điện tử / Thẻ",
                packageName: d.packageName || null
            });
        });
    });

    return merged;
};

const getListParkingLots = async () => {
    try {
        const [lots, employees] = await Promise.all([
            MongoParkingLot.find({}).sort({ code: 1 }).lean(),
            Account.find({ role: "Employee" }).lean()
        ]);
        const activeSessions = await getMergedActiveInSessions(lots);

        // Map employees to lots
        const employeeMap = {};
        employees.forEach(emp => {
            const lotKey = emp.parkingLotCode || emp.legacy?.parkingLotId;
            if (lotKey) {
                if (!employeeMap[lotKey]) employeeMap[lotKey] = [];
                employeeMap[lotKey].push({
                    userCode: emp.userCode,
                    name: emp.profile?.name || emp.userCode,
                    phoneNumber: emp.profile?.phoneNumber || "-"
                });
            }
        });

        // Map live vehicle counts
        const sessionCountMap = {};
        activeSessions.forEach(s => {
            const c = (s.lotCode || "").toUpperCase();
            if (c) sessionCountMap[c] = (sessionCountMap[c] || 0) + 1;
        });

        const list = lots.map((lot, idx) => {
            const lotCode = (lot.code || `LOT-${idx + 1}`).toUpperCase();
            const liveOccupied = sessionCountMap[lotCode] || 0;

            const totalCap = Number(lot.capacity) || 500;
            const assignedStaff = employeeMap[lotCode] || employeeMap[lot.legacyParkingLotId] || [];

            return {
                id: lot.legacyParkingLotId || String(lot._id),
                _id: String(lot._id),
                parkingLotId: lot.legacyParkingLotId || String(lot._id),
                code: lotCode,
                parkingLotName: lotCode,
                name: lot.name || lot.description || `Khu bãi ${lotCode}`,
                capacity: totalCap,
                totalSpot: totalCap,
                currentVehicles: liveOccupied,
                occupiedSpot: liveOccupied,
                availableSlots: Math.max(0, totalCap - liveOccupied),
                status: (lot.status || "OPEN").toUpperCase(),
                vehicleType: lot.vehicleType || "ALL",
                description: lot.description || "",
                location: lot.description || "Khuôn viên Đại học Công nghiệp TP.HCM",
                assignedEmployees: assignedStaff,
                assignedStaffCount: assignedStaff.length,
                createdAt: lot.createdAt,
                updatedAt: lot.updatedAt
            };
        });

        return {
            EM: "Lấy danh sách bãi giữ xe thành công",
            EC: 1,
            DT: list
        };
    } catch (error) {
        console.log("Error at getListParkingLots at adminParkingLotsServices: ", error);
        return {
            EM: "Lỗi khi lấy danh sách bãi giữ xe",
            EC: -1,
            DT: []
        };
    }
};

const createParkingLot = async (data) => {
    try {
        const { code, name, capacity, description, vehicleType, status } = data || {};
        if (!code || !capacity) {
            return { EM: "Mã khu bãi và sức chứa là bắt buộc", EC: 0, DT: null };
        }

        const upperCode = String(code).trim().toUpperCase();
        const existing = await MongoParkingLot.findOne({ code: upperCode });
        if (existing) {
            return { EM: `Mã khu bãi '${upperCode}' đã tồn tại trên hệ thống`, EC: 0, DT: null };
        }

        const maxLot = await MongoParkingLot.find({}).sort({ legacyParkingLotId: -1 }).limit(1).lean();
        const nextLegacyId = String(Number(maxLot[0]?.legacyParkingLotId || 0) + 1);
        const capNum = parseInt(capacity, 10) || 500;

        const newLot = await MongoParkingLot.create({
            code: upperCode,
            name: name || `Bãi xe ${upperCode}`,
            capacity: capNum,
            availableSlots: capNum,
            availableSpots: capNum,
            currentVehicles: 0,
            status: status || "OPEN",
            vehicleType: vehicleType || "ALL",
            description: description || "",
            legacyParkingLotId: nextLegacyId
        });

        return {
            EM: `Tạo khu bãi '${upperCode}' thành công`,
            EC: 1,
            DT: newLot
        };
    } catch (error) {
        console.log("Error at createParkingLot: ", error);
        return { EM: "Lỗi hệ thống khi tạo bãi giữ xe", EC: -1, DT: null };
    }
};

const updateParkingLot = async (data) => {
    try {
        const { id, _id, code, name, capacity, description, vehicleType, status } = data || {};
        const targetId = _id || id;
        if (!targetId && !code) {
            return { EM: "Thiếu định danh bãi xe cần cập nhật", EC: 0, DT: null };
        }

        let query = {};
        if (mongoose.Types.ObjectId.isValid(targetId)) {
            query = { _id: targetId };
        } else if (code) {
            query = { code: String(code).trim().toUpperCase() };
        } else {
            query = { legacyParkingLotId: String(targetId) };
        }

        const lot = await MongoParkingLot.findOne(query);
        if (!lot) {
            return { EM: "Không tìm thấy khu bãi xe yêu cầu", EC: 0, DT: null };
        }

        if (name !== undefined) lot.name = name;
        if (code !== undefined) lot.code = String(code).trim().toUpperCase();
        if (description !== undefined) lot.description = description;
        if (vehicleType !== undefined) lot.vehicleType = vehicleType;
        if (status !== undefined) lot.status = status;
        if (capacity !== undefined) {
            const capNum = parseInt(capacity, 10);
            lot.capacity = capNum;
            const occ = lot.currentVehicles || 0;
            lot.availableSlots = Math.max(0, capNum - occ);
            lot.availableSpots = lot.availableSlots;
        }

        await lot.save();

        return {
            EM: `Cập nhật khu bãi '${lot.code}' thành công`,
            EC: 1,
            DT: lot
        };
    } catch (error) {
        console.log("Error at updateParkingLot: ", error);
        return { EM: "Lỗi hệ thống khi cập nhật bãi giữ xe", EC: -1, DT: null };
    }
};

const deleteParkingLot = async (targetId) => {
    try {
        if (!targetId) {
            return { EM: "Thiếu ID bãi giữ xe cần xóa", EC: 0, DT: null };
        }

        let query = {};
        if (mongoose.Types.ObjectId.isValid(targetId)) {
            query = { _id: targetId };
        } else {
            query = { $or: [{ code: String(targetId).toUpperCase() }, { legacyParkingLotId: String(targetId) }] };
        }

        const lot = await MongoParkingLot.findOne(query);
        if (!lot) {
            return { EM: "Không tìm thấy bãi giữ xe", EC: 0, DT: null };
        }

        // Check active vehicles in lot
        const activeVehicles = await ParkingSession.countDocuments({
            parkingLotCode: lot.code,
            status: "IN"
        });

        if (activeVehicles > 0) {
            return {
                EM: `Không thể xóa khu bãi '${lot.code}' vì hiện còn ${activeVehicles} xe đang đỗ trong bãi!`,
                EC: 0,
                DT: null
            };
        }

        await MongoParkingLot.deleteOne({ _id: lot._id });

        return {
            EM: `Đã xóa khu bãi '${lot.code}' thành công`,
            EC: 1,
            DT: { id: targetId, code: lot.code }
        };
    } catch (error) {
        console.log("Error at deleteParkingLot: ", error);
        return { EM: "Lỗi khi xóa bãi giữ xe", EC: -1, DT: null };
    }
};

const getParkingLotVehicles = async (lotCode) => {
    try {
        if (!lotCode) {
            return { EM: "Mã khu bãi không hợp lệ", EC: 0, DT: [] };
        }

        const upperCode = String(lotCode).trim().toUpperCase();
        const lots = await MongoParkingLot.find({}).lean();
        const allActive = await getMergedActiveInSessions(lots);
        const sessions = allActive
            .filter(s => s.lotCode === upperCode)
            .sort((a, b) => new Date(b.enteredAt || 0) - new Date(a.enteredAt || 0));

        // Get user details for these sessions
        const userCodes = [...new Set(sessions.map(s => s.userCode).filter(Boolean))];
        const [userDetails, accounts] = await Promise.all([
            UserDetail.find({ userCode: { $in: userCodes } }).lean(),
            Account.find({ $or: [{ userCode: { $in: userCodes } }, { rfidCard: { $in: userCodes } }] }).lean()
        ]);

        const detailMap = {};
        userDetails.forEach(ud => { if (ud.userCode) detailMap[ud.userCode] = ud; });
        const accountMap = {};
        accounts.forEach(acc => {
            if (acc.userCode) accountMap[acc.userCode] = acc;
            if (acc.rfidCard) accountMap[acc.rfidCard] = acc;
        });

        const list = sessions.map((s, idx) => {
            const uDetail = detailMap[s.userCode] || {};
            const acc = accountMap[s.userCode] || {};
            const entered = s.enteredAt ? new Date(s.enteredAt) : new Date();
            const durationMs = Date.now() - entered.getTime();
            const durationHours = Math.floor(durationMs / (1000 * 60 * 60));
            const durationMinutes = Math.floor((durationMs % (1000 * 60 * 60)) / (1000 * 60));

            return {
                id: s._id,
                stt: idx + 1,
                licensePlate: (s.licensePlate || "").toUpperCase(),
                vehicleType: s.vehicleType === "Car" ? "Ô tô" : "Xe máy",
                userCode: s.userCode || "Khách vãng lai",
                rfidCard: acc.rfidCard || (s.userCode && /^[0-9A-Fa-f]{8}$/.test(s.userCode) ? s.userCode : "-"),
                ownerName: uDetail.name || acc.profile?.name || "Khách gửi xe",
                phoneNumber: uDetail.phoneNumber || acc.profile?.phoneNumber || "-",
                enteredAt: entered,
                parkingDuration: `${durationHours}h ${durationMinutes}m`,
                cost: s.cost || 0,
                paymentMethod: s.paymentMethod || "Ví điện tử / Thẻ",
                packageName: s.packageName || null
            };
        });

        return {
            EM: `Lấy danh sách xe đang đỗ tại bãi ${upperCode} thành công`,
            EC: 1,
            DT: list
        };
    } catch (error) {
        console.log("Error at getParkingLotVehicles: ", error);
        return { EM: "Lỗi khi lấy danh sách xe đang đỗ", EC: -1, DT: [] };
    }
};

const getAdminInOutHistory = async () => {
    try {
        const [sessions, lots, accounts, historyDocs, visitorDocs] = await Promise.all([
            ParkingSession.find({}).sort({ enteredAt: -1 }).limit(500).lean(),
            MongoParkingLot.find({}).lean(),
            Account.find({}, "userCode rfidCard profile.name").lean(),
            HistoryInOut.find({}).lean(),
            VisitorTickets.find({}).sort({ timeIn: -1 }).limit(200).lean()
        ]);

        const lotNameMap = {};
        lots.forEach(lot => {
            if (lot.code) lotNameMap[lot.code.toUpperCase()] = lot.name || lot.description || `Khu bãi ${lot.code}`;
        });
        lotNameMap["M001"] = lotNameMap["M001"] || "Bãi xe nhà V (VL)";

        const accountMap = {};
        accounts.forEach(acc => {
            if (acc.userCode) {
                accountMap[acc.userCode.toUpperCase()] = {
                    name: acc.profile?.name || acc.userCode,
                    rfidCard: acc.rfidCard || null
                };
            }
        });

        // Map (cleanPlate + rounded timeIn) -> { ref, entryMethod, isManual, parkingLotName } from HistoryInOut
        const refMap = {};
        const historyEntries = [];
        historyDocs.forEach(doc => {
            const docUserCode = (doc.userCode || "").toUpperCase();
            (doc.detailInOut || []).forEach((d, idx) => {
                const rawPlate = d.vehicle?.plate || "";
                const cleanP = rawPlate.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
                const tInSec = d.timeIn ? Math.floor(new Date(d.timeIn).getTime() / 1000) : 0;
                const meta = {
                    ref: d.ref || null,
                    entryMethod: d.entryMethod || "RFID",
                    isManual: Boolean(d.isManual),
                    parkingLotName: d.parkingLotName || null
                };
                if (cleanP && tInSec) {
                    refMap[`${cleanP}_${tInSec}`] = meta;
                }
                historyEntries.push({
                    docId: String(doc._id || "HIO"),
                    idx,
                    userCode: docUserCode,
                    stationId: doc.stationId || "-",
                    cleanP,
                    tInSec,
                    detail: d
                });
            });
        });

        const seenKeys = new Set();
        const list = sessions.map((s, idx) => {
            const uCode = (s.userCode || "").toUpperCase();
            const acc = accountMap[uCode] || {};
            const lotCode = (s.parkingLotCode || "").toUpperCase();
            const cleanP = (s.licensePlate || "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
            const tInSec = s.enteredAt ? Math.floor(new Date(s.enteredAt).getTime() / 1000) : 0;
            const key = `${cleanP}_${tInSec}`;
            if (cleanP && tInSec) seenKeys.add(key);
            const histMeta = refMap[key] || {};

            return {
                id: String(s._id || idx + 1),
                userCode: uCode || "VÃNG LAI",
                ownerName: acc.name || (uCode ? uCode : "Khách vãng lai"),
                rfidCard: acc.rfidCard || null,
                licensePlate: (s.licensePlate || "").toUpperCase(),
                vehicleType: s.vehicleType === "car" || s.vehicleType === "Ô tô" ? "Ô tô" : "Xe máy",
                parkingLotCode: lotCode || "-",
                parkingLotName: lotNameMap[lotCode] || histMeta.parkingLotName || (lotCode ? `Khu ${lotCode}` : "-"),
                stationCode: s.stationCode || "-",
                enteredAt: s.enteredAt,
                exitedAt: s.exitedAt || null,
                status: s.status || (s.exitedAt ? "OUT" : "IN"),
                cost: Number(s.cost || 0),
                paymentMethod: s.paymentMethod || "-",
                packageName: s.packageName || null,
                entryMethod: histMeta.entryMethod || "RFID",
                isManual: Boolean(histMeta.isManual),
                ref: histMeta.ref || null
            };
        });

        // Include HistoryInOut records not present in ParkingSession
        historyEntries.forEach(({ docId, idx, userCode, stationId, cleanP, tInSec, detail }) => {
            const key = `${cleanP}_${tInSec}`;
            if (cleanP && tInSec && seenKeys.has(key)) return;
            if (cleanP && tInSec) seenKeys.add(key);

            const acc = accountMap[userCode] || {};
            const lotCode = (detail.parkingLotName || stationId || "").toUpperCase();
            const vTypeRaw = (detail.vehicle?.type || "").toLowerCase();
            const isOut = Boolean(detail.timeOut) || detail.type === "OUT";

            list.push({
                id: `HIO-${docId}-${idx}`,
                userCode: userCode || "VÃNG LAI",
                ownerName: acc.name || (userCode ? userCode : "Khách vãng lai"),
                rfidCard: acc.rfidCard || null,
                licensePlate: (detail.vehicle?.plate || "").toUpperCase(),
                vehicleType: vTypeRaw.includes("car") || vTypeRaw.includes("ô tô") ? "Ô tô" : "Xe máy",
                parkingLotCode: lotCode || "-",
                parkingLotName: lotNameMap[lotCode] || detail.parkingLotName || (lotCode ? `Khu ${lotCode}` : "-"),
                stationCode: detail.stationary || stationId || "-",
                enteredAt: detail.timeIn,
                exitedAt: detail.timeOut || null,
                status: isOut ? "OUT" : "IN",
                cost: Number(detail.cost || 0),
                paymentMethod: detail.paymentMethod || "Ví điện tử",
                packageName: detail.packageName || null,
                entryMethod: detail.entryMethod || "RFID",
                isManual: Boolean(detail.isManual),
                ref: detail.ref || null
            });
        });

        // Include VisitorTickets not already seen
        visitorDocs.forEach((vt, idx) => {
            const rawPlate = vt.licensePlate || vt.plate || "";
            const cleanP = rawPlate.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
            const tInSec = vt.timeIn ? Math.floor(new Date(vt.timeIn).getTime() / 1000) : 0;
            const key = `${cleanP}_${tInSec}`;
            if (cleanP && tInSec && seenKeys.has(key)) return;

            const lotCode = (vt.parkingLotCode || vt.parkingLotName || "").toUpperCase();
            const isOut = Boolean(vt.timeOut) || vt.status === "OUT";
            list.push({
                id: `VT-${vt._id || idx}`,
                userCode: vt.ticketCode || "VÃNG LAI",
                ownerName: "Khách vãng lai",
                rfidCard: vt.rfidCard || null,
                licensePlate: rawPlate.toUpperCase() || "-",
                vehicleType: "Xe máy",
                parkingLotCode: lotCode || "-",
                parkingLotName: lotNameMap[lotCode] || vt.parkingLotName || (lotCode ? `Khu ${lotCode}` : "-"),
                stationCode: vt.stationCode || "-",
                enteredAt: vt.timeIn || vt.createdAt,
                exitedAt: vt.timeOut || null,
                status: isOut ? "OUT" : "IN",
                cost: Number(vt.price ?? vt.cost ?? 4000),
                paymentMethod: vt.paymentMethod || "Tiền mặt / QR",
                packageName: null,
                entryMethod: vt.entryMethod || "Vãng lai",
                isManual: Boolean(vt.isManual),
                ref: vt.ref || null
            });
        });

        list.sort((a, b) => new Date(b.enteredAt || 0) - new Date(a.enteredAt || 0));

        return {
            EM: "Lấy lịch sử xe ra vào thành công",
            EC: 1,
            DT: list
        };
    } catch (error) {
        console.log("Error at getAdminInOutHistory: ", error);
        return { EM: "Lỗi khi lấy lịch sử xe ra vào", EC: -1, DT: [] };
    }
};

export {
    getListParkingLots,
    createParkingLot,
    updateParkingLot,
    deleteParkingLot,
    getParkingLotVehicles,
    getAdminInOutHistory,
    getMergedActiveInSessions,
    buildLotAliasMap
};

export default {
    getListParkingLots,
    createParkingLot,
    updateParkingLot,
    deleteParkingLot,
    getParkingLotVehicles,
    getAdminInOutHistory
};
