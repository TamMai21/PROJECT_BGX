const express = require("express");
const router = express.Router();
const { getLogs, getRoot, handleSaveInfoWhenIn, handleCheckInfoWhenOut, recognizePlate } = require("../services/RFIDServices");
const { upload } = require("../config/configUpload");

router.get("/", getRoot);
router.get("/logs", getLogs);
router.post("/save-detail/", handleSaveInfoWhenIn)
router.post("/check-out", handleCheckInfoWhenOut)
router.post("/recognize-plate", upload.single('image'), recognizePlate);

module.exports = router;
