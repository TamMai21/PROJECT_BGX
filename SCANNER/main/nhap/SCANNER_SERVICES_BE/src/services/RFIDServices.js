let rfidLogs = [];
let latestUID = { uid: "", mode: "" };
const Tesseract = require('tesseract.js');
const path = require('path');
const fs = require('fs');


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
    // console.log("Files received:", req.files);


    // Kiểm tra xem có file được upload không
    if (!req.files) {
        return res.status(400).json({
            success: false,
            message: 'Không có hình ảnh được upload'
        });
    }

    try {
        console.log('frontImagePath: ', req.files['imageFront'][0].path);
        console.log('backImagePath: ', req.files['imageBack'][0].path);

        const frontImagePath = path.resolve(req.files['imageFront'][0].path);
        const backImagePath = path.resolve(req.files['imageBack'][0].path);

        const result = recognizePlateFromImage(frontImagePath);
        console.log('result after recognize: ', result);


        // // Trích xuất thông tin biển số
        // if (result.results && result.results.length > 0) {
        //     // Lấy biển số có độ tin cậy cao nhất
        //     const bestMatch = result.results[0];

        //     return res.json({
        //         success: true,
        //         plate: bestMatch.plate,
        //         confidence: bestMatch.confidence,
        //         processing_time_ms: result.processing_time_ms,
        //         filename: req.file.filename,
        //         image_path: req.file.path,
        //         candidates: bestMatch.candidates.slice(0, 5) // Lấy top 5 kết quả
        //     });
        // } else {
        //     return res.json({
        //         success: false,
        //         message: 'Không tìm thấy biển số trong hình ảnh',
        //         processing_time_ms: result.processing_time_ms,
        //         filename: req.file.filename,
        //         image_path: req.file.path
        //     });
        // }
    } catch (error) {
        console.error('Lỗi khi nhận diện biển số:', error);
        return res.status(500).json({
            success: false,
            message: `Lỗi khi nhận diện biển số: ${error.message}`
        });
    }
};

const recognizePlateFromImage = (imageBack) => {
    const imagePath = imageBack;
    console.log('Checking if image exists at path:', imageBack);

    fs.access(imagePath, fs.constants.F_OK, (err) => {
        if (err) {
            console.error('Image file does not exist at path:', imagePath);
            return;
        }

        console.log('Image exists. Proceeding with OCR...');

        Tesseract.recognize(
            imagePath,
            'eng',
            {
                // logger: (m) => console.log(m),  // Hiển thị tiến trình nhận diện
            }
        ).then(({ data: { text } }) => {
            console.log('Detected Text: ', text);
            const plateNumber = text.trim();

            console.log('Detected Plate Number: ', plateNumber);
        }).catch((error) => {
            console.error('Error recognizing text: ', error);
        });
    });
};


module.exports = {
    addLog,
    getLogs,
    getRoot,
    handleSaveInfoWhenIn,
    handleCheckInfoWhenOut,
    recognizePlate
};
