import mongoose from "mongoose";
import db from "../data/index";
import { MongoParkingLot } from "../modelsMongo/MongoParkingLot";
import { HistoryInOut } from "../modelsMongo/HistoryInOut";
import { VehicleInfo } from "../modelsMongo/VehicleInfo";
import { buildNormalizedPlateRegex } from "../shared/licensePlate";

const buildLotQuery = (id) => {
    const raw = String(id || "").trim();
    const cleanName = raw.replace(/^Khu\s*/i, "").trim();
    const or = [
        { legacyParkingLotId: raw },
        { code: raw.toUpperCase() },
        { code: cleanName.toUpperCase() },
        { name: raw },
        { name: cleanName },
        { description: raw },
        { description: cleanName },
    ];
    if (mongoose.Types.ObjectId.isValid(raw)) {
        or.push({ _id: raw });
    }
    return { $or: or };
};

const handleGetParkingLotById = async (id) => {
    try {
        if (!id) {
            return { EM: "Missing parkingLotId", EC: -1, DT: {} };
        }

        const cleanName = typeof id === 'string' ? id.replace(/^Khu\s*/i, '').trim() : id;

        // Tìm kiếm chính xác theo code ("T"), legacyParkingLotId ("9"), hoặc tên
        let lot = await MongoParkingLot.findOne(buildLotQuery(id));

        if (!lot) {
            const { Op } = db.Sequelize;
            const fallbackLot = await db.ParkingLot.findOne({
                where: {
                    [Op.or]: [
                        { parkingLotId: id },
                        { parkingLotName: id },
                        { parkingLotName: cleanName }
                    ]
                },
                raw: true
            });
            if (!fallbackLot) {
                return { EM: "ParkingLot not found", EC: 0, DT: {} };
            }
            return { EM: "Get parking lot successfully", EC: 1, DT: fallbackLot };
        }

        // Tính toán số xe đang đỗ thực tế từ HistoryInOut để đảm bảo luôn chính xác 100%
        try {
            const stationKeys = [lot.code, lot.legacyParkingLotId, id, cleanName].filter(Boolean);
            const historyDocs = await HistoryInOut.find({ stationId: { $in: stationKeys } }).lean();
            let liveOccupied = 0;
            historyDocs.forEach(doc => {
                (doc.detailInOut || []).forEach(d => {
                    if (d.type === 'IN' && !d.timeOut) {
                        liveOccupied++;
                    }
                });
            });

            if (lot.currentVehicles !== liveOccupied) {
                lot.currentVehicles = liveOccupied;
                lot.availableSpots = Math.max(0, (lot.capacity || 500) - liveOccupied);
                lot.availableSlots = lot.availableSpots;
                lot.status = lot.availableSpots <= 0 ? "FULL" : "OPEN";
                lot.updatedAt = new Date();
                await lot.save();
            }
        } catch (eLive) {
            console.log("Could not calculate liveOccupied from HistoryInOut:", eLive.message);
        }

        const totalCap = lot.capacity || 500;
        const currentVehicles = lot.currentVehicles || 0;
        const avail = Math.max(0, totalCap - currentVehicles);

        const result = {
            parkingLotId: lot.legacyParkingLotId || lot.code,
            capacity: totalCap,
            totalCapacity: totalCap,
            availableSlots: avail,
            availableSpots: avail,
            currentVehicles: currentVehicles,
            occupiedSpot: currentVehicles,
            parkingLotName: lot.code,
            code: lot.code,
            name: lot.name || lot.description || lot.code,
            status: lot.status || 'OPEN',
            description: lot.description,
            createdAt: lot.createdAt,
            updatedAt: lot.updatedAt
        };

        return { EM: "Get parking lot successfully", EC: 1, DT: result };
    } catch (error) {
        console.log("error at handleGetParkingLotById service: ", error);
        return { EM: "Service error", EC: -1, DT: {} };
    }
};

const handleUpdateSlot = async ({ id, type, numberPlate }) => {
    try {
        if (!id || !type) {
            return { EM: "Missing params (id and type are required)", EC: -1, DT: {} };
        }

        let lot = await MongoParkingLot.findOne(buildLotQuery(id));

        if (!lot) {
            console.log(`[handleUpdateSlot] ParkingLot not found for id: ${id}`);
            return { EM: "ParkingLot not found", EC: 0, DT: {} };
        }

        const totalCap = lot.capacity || 500;
        let currentVehicles = Math.max(0, Number(lot.currentVehicles || 0));

        if (type === "IN") {
            if (currentVehicles < totalCap) {
                currentVehicles += 1;
                if (numberPlate) {
                    try {
                        const plateRegex = buildNormalizedPlateRegex(numberPlate);
                        await VehicleInfo.updateOne(
                            { "vehicles.licensePlate": plateRegex || String(numberPlate).toLowerCase() },
                            { $set: { "vehicles.$.inStation": id } }
                        );
                    } catch (e) {
                        console.log('Update VehicleInfo inStation error:', e.message);
                    }
                }
            } else {
                const availNow = Math.max(0, totalCap - currentVehicles);
                return {
                    EM: "No available slots",
                    EC: 2,
                    DT: {
                        parkingLotId: lot.legacyParkingLotId || lot.code,
                        capacity: totalCap,
                        totalCapacity: totalCap,
                        availableSlots: availNow,
                        availableSpots: availNow,
                        currentVehicles,
                    },
                };
            }
        } else if (type === "OUT") {
            currentVehicles = Math.max(0, currentVehicles - 1);
            if (numberPlate) {
                try {
                    const plateRegex = buildNormalizedPlateRegex(numberPlate);
                    await VehicleInfo.updateOne(
                        { "vehicles.licensePlate": plateRegex || String(numberPlate).toLowerCase() },
                        { $set: { "vehicles.$.inStation": null } }
                    );
                } catch (e) {
                    console.log('Update VehicleInfo inStation error:', e.message);
                }
            }
        } else {
            return { EM: "Invalid type, must be IN or OUT", EC: -2, DT: {} };
        }

        const avail = Math.max(0, totalCap - currentVehicles);

        lot.currentVehicles = currentVehicles;
        lot.availableSpots = avail;
        lot.availableSlots = avail;
        lot.status = avail <= 0 ? "FULL" : "OPEN";
        lot.updatedAt = new Date();
        await lot.save();

        console.log(`✅ [UPDATED LOT CAPACITY]: ${lot.code} (${lot.name}) -> currentVehicles: ${currentVehicles}, availableSpots: ${avail}/${totalCap}`);

        const result = {
            parkingLotId: lot.legacyParkingLotId || lot.code,
            capacity: totalCap,
            totalCapacity: totalCap,
            availableSlots: avail,
            availableSpots: avail,
            currentVehicles: currentVehicles,
            occupiedSpot: currentVehicles,
            parkingLotName: lot.code,
            code: lot.code,
            name: lot.name || lot.description || lot.code,
            status: lot.status,
            description: lot.description
        };

        return {
            EM: "Update capacity successfully",
            EC: 1,
            DT: result,
        };
    } catch (error) {
        console.log("error at handleUpdateSlot service: ", error);
        return { EM: "Service error", EC: -1, DT: {} };
    }
};

module.exports = { handleGetParkingLotById, handleUpdateSlot }
