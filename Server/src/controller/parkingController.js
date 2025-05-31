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



module.exports = {
    handleReceiveDataFromScannerServices
}