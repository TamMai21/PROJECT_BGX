import mongoose from "mongoose";

const veryfiSchema = new mongoose.Schema({
    verifyCode: { type: String, required: true },
    email: { type: String, required: true },
    expiredAt: { type: Date, required: true }
}, { collection: "verifyCode" });

const VerifyCode = mongoose.model("verifyCode", veryfiSchema)

module.exports = { VerifyCode }