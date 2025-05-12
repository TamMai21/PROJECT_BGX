let rfidLogs = [];
let latestUID = { uid: "", mode: "" };

function addLog(uid, mode) {
    latestUID = { uid, mode };
    rfidLogs.push({ uid, mode });
}

function getRoot(req, res) {
    res.send("Hello, world! This is your server.");
}

function getLogs(req, res) {
    if (rfidLogs.length === 0) {
        return res.json({ message: "No logs available" });
    }
    res.json({ logs: rfidLogs });
}

const handleSaveInfoWhenIn = (req, res) => {
    console.log('req: ', req.body);

    return res.status(200).json({
        EM: 'Mời xe vào',
        EC: 1,
        DT: []
    })

}

const handleCheckInfoWhenOut = (req, res) => {

}

const recognizePlate = async (req, res) => {
    // console.log('req plate: ', req.body);
    console.log("Files received:", req.files);


    // Kiểm tra xem có file được upload không
    if (!req.files) {
        return res.status(400).json({
            success: false,
            message: 'Không có hình ảnh được upload'
        });
    }

    try {
        const imagePath = path.resolve(req.file.path);
        const result = await recognizePlateFromImage(imagePath);

        // Trích xuất thông tin biển số
        if (result.results && result.results.length > 0) {
            // Lấy biển số có độ tin cậy cao nhất
            const bestMatch = result.results[0];

            return res.json({
                success: true,
                plate: bestMatch.plate,
                confidence: bestMatch.confidence,
                processing_time_ms: result.processing_time_ms,
                filename: req.file.filename,
                image_path: req.file.path,
                candidates: bestMatch.candidates.slice(0, 5) // Lấy top 5 kết quả
            });
        } else {
            return res.json({
                success: false,
                message: 'Không tìm thấy biển số trong hình ảnh',
                processing_time_ms: result.processing_time_ms,
                filename: req.file.filename,
                image_path: req.file.path
            });
        }
    } catch (error) {
        console.error('Lỗi khi nhận diện biển số:', error);
        return res.status(500).json({
            success: false,
            message: `Lỗi khi nhận diện biển số: ${error.message}`
        });
    }
};

module.exports = {
    addLog,
    getLogs,
    getRoot,
    handleSaveInfoWhenIn,
    handleCheckInfoWhenOut,
    recognizePlate
};
