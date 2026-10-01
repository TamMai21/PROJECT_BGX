import mongoose from "mongoose";

const transactionSchema = new mongoose.Schema({
  migrationKey: { type: String, unique: true, sparse: true },
  userCode: { type: String, trim: true, uppercase: true, default: null },
  walletId: { type: String, required: true },
  type: { type: String, required: true, enum: ["deposit", "withdraw", "send", "receive", "parking", "deduct", "refund", "other"] },
  amount: { type: Number, required: true, min: 0 },
  balanceAfter: { type: Number, default: null },
  description: { type: String, default: "" },
  referenceId: { type: String, default: null },
  parkingLotCode: { type: String, default: null },
  licensePlate: { type: String, default: null },
  occurredAt: { type: Date, required: true },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
  schemaVersion: { type: Number, default: 2 },
}, { collection: "transactions", timestamps: true });

transactionSchema.index({ userCode: 1, occurredAt: -1 });
transactionSchema.index({ walletId: 1, occurredAt: -1 });
transactionSchema.index({ referenceId: 1 }, { sparse: true });

export const Transaction = mongoose.model("Transaction", transactionSchema);
