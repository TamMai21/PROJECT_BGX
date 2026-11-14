import mongoose from "mongoose";

const userDataSchema = new mongoose.Schema({
    userCode: { type: String, required: true },
    rfidCard: { type: String, default: "" },
    name: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    email: { type: String, required: true },
    gender: { type: Boolean, required: true },
    dateOfBirth: { type: Date, required: true },
    address: { type: String, required: true },
    role: { type: String, required: true },
    activePackage: {
        packageId: { type: String, default: null },
        packageName: { type: String, default: null },
        registeredAt: { type: Date, default: null },
        expiresAt: { type: Date, default: null },
        status: { type: String, default: 'INACTIVE' },
        cancelReason: { type: String, default: null }
    },
    faceImage: {
        imageUrl: { type: String, default: null },     // URL để truy cập ảnh
        fileName: { type: String, default: null },     // Cloudinary public ID
        mimeType: { type: String, default: null },     // MIME type của ảnh (VD: image/jpeg)
    }
}, { collection: "userDetail" });

export const UserDetail = mongoose.model("userDetail", userDataSchema);
export default UserDetail;
