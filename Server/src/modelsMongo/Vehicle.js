import mongoose from "mongoose";

const vehicleSchema = new mongoose.Schema({
  userCode: { type: String, required: true, trim: true, uppercase: true },
  licensePlate: { type: String, required: true, unique: true, trim: true, lowercase: true },
  ownerName: { type: String, default: "" },
  brand: { type: String, default: "" },
  modelCode: { type: String, default: "" },
  color: { type: String, default: "" },
  engineNumber: { type: String, default: "" },
  chassisNumber: { type: String, default: "" },
  capacity: { type: Number, default: null },
  address: { type: String, default: "" },
  images: { type: [String], default: [] },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  inStation: { type: String, default: null },
  registrationDate: { type: Date, default: null },
  legacyVehicleId: { type: String, default: null },
  schemaVersion: { type: Number, default: 2 },
}, { collection: "vehicles", timestamps: true });

vehicleSchema.index({ userCode: 1, status: 1 });

export const Vehicle = mongoose.model("Vehicle", vehicleSchema);
