// models/VehicleInfo.js
import mongoose from "mongoose";

const vehicleSchema = new mongoose.Schema({
    ownerName: { type: String, required: true },       // Tên chủ xe
    address: { type: String, required: true },         // Địa chỉ
    engineNumber: { type: String, required: true },    // Số máy
    chassisNumber: { type: String, required: true },   // Số khung
    brand: { type: String, required: true },           // Nhãn hiệu
    modelCode: { type: String, required: true },       // Số loại / model
    color: { type: String, required: true },           // Màu sơn
    capacity: { type: Number, required: true },        // Dung tích (cc)
    licensePlate: { type: String, required: true },    // Biển số
    firstRegistrationDate: { type: Date, required: true }, // Ngày đăng ký lần đầu
    issuingAuthority: { type: String, required: true },    // Cơ quan cấp
    issuedDate: { type: Date, required: true },        // Ngày cấp giấy
    url: { type: [String], required: true },           // Ảnh cà vẹt (2 mặt) + ảnh biển số
    status: { type: String, default: "active", enum: ["active", "inactive"] },
    registrationDate: { type: Date, default: Date.now },
    inStation: { type: String, default: null } // trạng thái xe đang trong bãi hay không
}, { _id: true }); // giữ _id cho từng vehicle

const vehicleInfoSchema = new mongoose.Schema({
    userCode: { type: String, required: true, unique: true }, // mỗi user có 1 document VehicleInfo
    vehicles: [vehicleSchema] // mảng phương tiện
}, {
    collection: "vehicleInfos",
    timestamps: true
});

vehicleInfoSchema.index(
    { "vehicles.licensePlate": 1 },
    { unique: true, sparse: true, name: "unique_registered_license_plate" }
);

const VehicleInfo = mongoose.model("VehicleInfo", vehicleInfoSchema);

export { VehicleInfo };
