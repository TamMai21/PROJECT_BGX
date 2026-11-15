import mongoose from "mongoose";

const parkingLotSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true, uppercase: true },
  name: { type: String, trim: true, default: "" },
  capacity: { type: Number, required: true, min: 0 },
  availableSlots: { type: Number, required: true, min: 0 },
  currentVehicles: { type: Number, default: 0 },
  availableSpots: { type: Number, default: 0 },
  status: { type: String, enum: ["OPEN", "FULL", "CLOSED", "MAINTENANCE"], default: "OPEN" },
  vehicleType: { type: String, default: "ALL" },
  description: { type: String, trim: true, default: "" },
  legacyParkingLotId: { type: String, default: null },
  schemaVersion: { type: Number, default: 2 },
}, { collection: "parkingLots", timestamps: true, strict: false });

parkingLotSchema.index({ status: 1 });

export const MongoParkingLot = mongoose.model("MongoParkingLot", parkingLotSchema);
