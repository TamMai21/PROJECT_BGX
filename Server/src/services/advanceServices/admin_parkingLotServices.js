import { MongoParkingLot } from "../../modelsMongo/MongoParkingLot";
import { ParkingSession } from "../../modelsMongo/ParkingSession";
import { Account } from "../../modelsMongo/Account";
import { UserDetail } from "../../modelsMongo/UserDetail";
import mongoose from "mongoose";

const getListParkingLots = async () => {
    try {
        const [lots, employees, activeSessions] = await Promise.all([
            MongoParkingLot.find({}).sort({ code: 1 }).lean(),
            Account.find({ role: "Employee" }).lean(),
            ParkingSession.find({ status: "IN" }).lean()
        ]);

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
            const c = (s.parkingLotCode || "").toUpperCase();
            sessionCountMap[c] = (sessionCountMap[c] || 0) + 1;
        });

        const list = lots.map((lot, idx) => {
            const lotCode = (lot.code || `LOT-${idx + 1}`).toUpperCase();
            const liveOccupied = sessionCountMap[lotCode] !== undefined 
                ? sessionCountMap[lotCode] 
                : (lot.currentVehicles !== undefined ? lot.currentVehicles : 0);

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
        const sessions = await ParkingSession.find({
            parkingLotCode: upperCode,
            status: "IN"
        }).sort({ enteredAt: -1 }).lean();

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

export {
    getListParkingLots,
    createParkingLot,
    updateParkingLot,
    deleteParkingLot,
    getParkingLotVehicles
};

export default {
    getListParkingLots,
    createParkingLot,
    updateParkingLot,
    deleteParkingLot,
    getParkingLotVehicles
};
