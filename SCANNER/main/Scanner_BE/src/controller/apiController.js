const express = require("express");
const router = express.Router();
const { getLogs, getRoot, handleSaveInfoWhenIn, handleCheckInfoWhenOut } = require("../services/RFIDServices");
const { upload, processImagesToJpg } = require("../config/configUpload");
const { recognizePlate, confirmScanExit } = require("../services/detachServices_plate_recognizer");
const { recognizePlate2, confirmAutoExit } = require("../auto/services/detachServices_plate_recognizer");
// const { recognizePlate } = require("../services/detachServices_gg");

router.get("/", getRoot);
router.get("/logs", getLogs);
router.post("/save-detail/", handleSaveInfoWhenIn)
router.post("/check-out", handleCheckInfoWhenOut)
router.post("/recognize-plate", upload.fields([
    { name: 'imageFront', maxCount: 1 },
    { name: 'imageBack', maxCount: 1 }
]),
    processImagesToJpg, recognizePlate2);
router.post("/auto/confirm-exit", confirmAutoExit);
router.post("/rfid/recognize-plate", upload.fields([
    { name: 'imageFront', maxCount: 1 },
    { name: 'imageBack', maxCount: 1 }
]),
    processImagesToJpg, recognizePlate);
router.post("/rfid/confirm-exit", confirmScanExit);

// Endpoint test giả lập quẹt thẻ RFID
router.post("/test-rfid", async (req, res) => {
    try {
        const { uid = "5D54C101", mode = "IN" } = req.body || {};
        const { publishRfidData } = require("../config/sockerConfig");
        await publishRfidData(`${uid},${mode}`);
        return res.status(200).json({
            success: true,
            message: `Đã phát tín hiệu RFID thành công: UID=${uid}, Mode=${mode}`,
            data: { uid, mode }
        });
    } catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
});

module.exports = router;
