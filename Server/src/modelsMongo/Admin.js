import mongoose from "mongoose";

const adminSchema = new mongoose.Schema({
    adminCode: { type: String, required: true },
    name: { type: String, required: true },
    cccdId: { type: String, required: true },
    address: { type: String, required: true },
    dateOfBirth: { type: Date, required: true },
    email: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    role: { type: String, required: true },
    gender: { type: Boolean, required: true },
    faceImage: { type: String }
}, { collection: "admin" });

const Admin = mongoose.model("admin", adminSchema)

module.exports = {Admin}