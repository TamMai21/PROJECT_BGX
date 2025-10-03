import parkingLotService from "../services/parkingLotService";
const handleReceiveDataFromScannerServices = async (req, res) => {
    try {
        console.log('data received: ', req.body);
        return res.status(200).json({
            EM: "received",
            EC: 1,
            DT: []
        })
    } catch (error) {
        console.log('error at handleReceiveDataFromScannerServices: ', error);
        return res.status(500).json({
            EM: 'error at handleReceiveDataFromScannerServices: ',
            EC: -1,
            DT: []
        })
    }
}

const handleGetParkingLotById = async (req, res) => {
    try {
        const parkingLotId = req.params.id;
        console.log('req: ', req.params);

        const parkingLot = await parkingLotService.handleGetParkingLotById(parkingLotId);
        return res.status(200).json(parkingLot);
    } catch (error) {
        console.log('error at handleGetParkingLotById: ', error);
        return res.status(500).json({
            EM: 'error at handleGetParkingLotById: ',
            EC: -1,
            DT: []
        });
    }
}

const handleChangeSlot = async (req, res) => {
    try {
        const { parkingLotId, type } = req.body;

        if (!parkingLotId || !type) {
            return res.status(400).json({
                EM: "Missing params",
                EC: -1,
                DT: {}
            });
        }

        const result = await parkingLotService.handleUpdateSlot({
            id: parkingLotId,
            type,
            numberPlate: req.body.numberPlate
        });

        return res.status(200).json(result);
    } catch (error) {
        console.log("error at handleChangeSlot: ", error);
        return res.status(500).json({
            EM: "error at handleChangeSlot",
            EC: -1,
            DT: {}
        });
    }
};


module.exports = {
    handleReceiveDataFromScannerServices, handleGetParkingLotById, handleChangeSlot
}