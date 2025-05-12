import mongoose from "mongoose";

const userDataSchema = new mongoose.Schema({
    userCode: { type: String, required: true },
    name: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    email: { type: String, required: true },
    gender: { type: Boolean, required: true },
    dateOfBirth: { type: Date, required: true },
    address: { type: String, required: true },
    role: { type: String, required: true },
    faceImage: {
        imageUrl: { type: String, default: null },     // URL để truy cập ảnh
        fileName: { type: String, default: null },     // Tên file trong S3
        mimeType: { type: String, default: null },     // MIME type của ảnh (VD: image/jpeg)
    }
}, { collection: "userDetail" });

const UserDetail = mongoose.model("userDetail", userDataSchema)

module.exports = { UserDetail }
