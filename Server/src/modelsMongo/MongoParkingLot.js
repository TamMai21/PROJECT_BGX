import mongoose from "mongoose";

const parkingLotSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, trim: true, uppercase: true },
  capacity: { type: Number, required: true, min: 0 },
  availableSlots: { type: Number, required: true, min: 0 },
  status: { type: String, enum: ["OPEN", "FULL", "CLOSED", "MAINTENANCE"], default: "OPEN" },
  description: { type: String, trim: true, default: "" },
  legacyParkingLotId: { type: String, default: null },
  schemaVersion: { type: Number, default: 2 },
}, { collection: "parkingLots", timestamps: true });

parkingLotSchema.index({ status: 1 });

export const MongoParkingLot = mongoose.model("MongoParkingLot", parkingLotSchema);
