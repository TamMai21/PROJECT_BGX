const express = require("express");
const router = express.Router();
const { getLogs, getRoot, handleSaveInfoWhenIn, handleCheckInfoWhenOut } = require("../services/RFIDServices");
const { upload, processImagesToJpg } = require("../config/configUpload");
const { recognizePlate } = require("../services/detachServices_plate_recognizer");
const { recognizePlate2 } = require("../auto/services/detachServices_plate_recognizer");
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
router.post("/rfid/recognize-plate", upload.fields([
    { name: 'imageFront', maxCount: 1 },
    { name: 'imageBack', maxCount: 1 }
]),
    processImagesToJpg, recognizePlate);

module.exports = router;
