
import db from "../models/index";
const handleGetParkingLotById = async (id) => {
    try {
        if (!id) {
            return { EM: "Missing parkingLotId", EC: -1, DT: {} };
        }

        // tìm theo name thay vì id
        const parkingLot = await db.ParkingLot.findOne({
            where: { parkingLotName: id },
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
        if (!id || !type || !numberPlate) {
            return { EM: "Missing params", EC: -1, DT: {} };
        }

        // tìm theo name thay vì id
        const parkingLot = await db.ParkingLot.findOne({
            where: { parkingLotName: id },
        });

        if (!parkingLot) {
            return { EM: "ParkingLot not found", EC: 1, DT: {} };
        }

        if (type === "IN") {
            if (parkingLot.capacity > 0) {
                parkingLot.capacity = parkingLot.capacity - 1;
                // cập nhật inStation = tên bãi
                await VehicleInfo.updateOne(
                    { "vehicles.licensePlate": numberPlate },
                    //   { $set: { "vehicles.$.inStation": parkingLot.parkingLotName } }
                    { $set: { "vehicles.$.inStation": id } }
                );
            } else {
                return { EM: "No available slots", EC: 2, DT: parkingLot };
            }
        } else if (type === "OUT") {
            parkingLot.capacity = parkingLot.capacity + 1;
            // cập nhật inStation = null khi xe ra
            await VehicleInfo.updateOne(
                { "vehicles.licensePlate": numberPlate },
                { $set: { "vehicles.$.inStation": null } }
            );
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