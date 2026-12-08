
import db from "../data/index";
import { VehicleInfo } from "../modelsMongo/VehicleInfo";
import { buildNormalizedPlateRegex } from "../shared/licensePlate";

const handleGetParkingLotById = async (id) => {
    try {
        if (!id) {
            return { EM: "Missing parkingLotId", EC: -1, DT: {} };
        }

        const { Op } = db.Sequelize;
        const cleanName = typeof id === 'string' ? id.replace(/^Khu\s*/i, '').trim() : id;

        // Tìm kiếm linh hoạt theo ID, tên mã ("T") hoặc tên hiển thị ("Khu T")
        const parkingLot = await db.ParkingLot.findOne({
            where: {
                [Op.or]: [
                    { parkingLotId: id },
                    { parkingLotName: id },
                    { parkingLotName: cleanName }
                ]
            },
            raw: true
        });

        if (!parkingLot) {
            return { EM: "ParkingLot not found", EC: 1, DT: {} };
        }

        return { EM: "Get parking lot successfully", EC: 0, DT: parkingLot };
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

        const { Op } = db.Sequelize;
        const cleanName = typeof id === 'string' ? id.replace(/^Khu\s*/i, '').trim() : id;

        const parkingLot = await db.ParkingLot.findOne({
            where: {
                [Op.or]: [
                    { parkingLotId: id },
                    { parkingLotName: id },
                    { parkingLotName: cleanName }
                ]
            },
        });

        if (!parkingLot) {
            return { EM: "ParkingLot not found", EC: 1, DT: {} };
        }

        if (type === "IN") {
            if (parkingLot.capacity > 0) {
                parkingLot.capacity = parkingLot.capacity - 1;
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
                return { EM: "No available slots", EC: 2, DT: parkingLot };
            }
        } else if (type === "OUT") {
            parkingLot.capacity = parkingLot.capacity + 1;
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

        await parkingLot.save();

        return {
            EM: "Update capacity successfully",
            EC: 0,
            DT: parkingLot,
        };
    } catch (error) {
        console.log("error at handleUpdateSlot service: ", error);
        return { EM: "Service error", EC: -1, DT: {} };
    }
};

module.exports = { handleGetParkingLotById, handleUpdateSlot }