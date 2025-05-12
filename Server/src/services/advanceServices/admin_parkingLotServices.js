const db = require("../../models")


const getListParkingLots = async () => {
    try {
        let listparkinglots = await db.ParkingLot.findAll({})
        if (listparkinglots && listparkinglots.length > 0) {
            return {
                EM: 'Got list parkingLot',
                EC: 1,
                DT: listparkinglots
            }
        } else {
            return {
                EM: 'Cannot get list parkingLot',
                EC: 0,
                DT: []
            }
        }
    } catch (error) {
        console.log('Error at getListParkingLots at adminParkingLotsServices: ', error);
        return {
            EM: 'Error at getListParkingLots at adminParkingLotsServices ',
            EC: -1,
            DT: []
        }
    }
}

module.exports = {
    getListParkingLots,
}