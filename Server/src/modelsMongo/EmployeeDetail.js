import mongoose from "mongoose";

const employeeDataSchema = new mongoose.Schema({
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
        fileName: { type: String, default: null },     // Cloudinary public ID
        mimeType: { type: String, default: null },     // MIME type của ảnh (VD: image/jpeg)
        fileSize: { type: Number, default: null },     // Kích thước của file (bytes)
    }
}, { collection: "employeeDetail" });

const EmployeeDetail = mongoose.model("employeeDetail", employeeDataSchema)

module.exports = { EmployeeDetail }
