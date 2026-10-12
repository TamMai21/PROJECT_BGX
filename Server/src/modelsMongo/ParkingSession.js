import mongoose from "mongoose";

const parkingSessionSchema = new mongoose.Schema({
  migrationKey: { type: String, unique: true, sparse: true },
  userCode: { type: String, trim: true, uppercase: true, default: null },
  licensePlate: { type: String, required: true, trim: true, lowercase: true },
  vehicleType: { type: String, default: "unknown" },
  parkingLotCode: { type: String, default: null },
  stationCode: { type: String, default: null },
  enteredAt: { type: Date, required: true },
  exitedAt: { type: Date, default: null },
  status: { type: String, enum: ["IN", "OUT"], required: true },
  cost: { type: Number, min: 0, default: 0 },
  paymentMethod: { type: String, default: null },
  packageName: { type: String, default: null },
  schemaVersion: { type: Number, default: 2 },
}, { collection: "parkingSessions", timestamps: true });

parkingSessionSchema.index({ userCode: 1, enteredAt: -1 });
parkingSessionSchema.index({ licensePlate: 1, enteredAt: -1 });
parkingSessionSchema.index({ parkingLotCode: 1, status: 1 });

export const ParkingSession = mongoose.model("ParkingSession", parkingSessionSchema);
