import mongoose from "mongoose";

const profileSchema = new mongoose.Schema({
  name: { type: String, trim: true, default: "" },
  phoneNumber: { type: String, trim: true, default: "" },
  email: { type: String, trim: true, lowercase: true, default: "" },
  gender: { type: Boolean, default: null },
  dateOfBirth: { type: Date, default: null },
  address: { type: String, trim: true, default: "" },
  faceImage: { type: mongoose.Schema.Types.Mixed, default: null },
  activePackage: { type: mongoose.Schema.Types.Mixed, default: null },
}, { _id: false });

const walletSchema = new mongoose.Schema({
  legacyEwalletId: { type: String, default: null },
  balance: { type: Number, min: 0, default: 0 },
  status: { type: String, enum: ["Active", "Locked", "Disabled", "AdminLocked"], default: "Active" },
  securityCodeHash: { type: String, select: false, default: null },
  requiresSecurityReset: { type: Boolean, default: true },
  passwordHash: { type: String, select: false, default: null },
  requiresPasswordReset: { type: Boolean, default: false },
  lastTransactionAt: { type: Date, default: null },
}, { _id: false });

const accountSchema = new mongoose.Schema({
  userCode: { type: String, required: true, unique: true, trim: true, uppercase: true },
  passwordHash: { type: String, select: false, default: null },
  requiresPasswordReset: { type: Boolean, default: false },
  role: { type: String, required: true, enum: ["Client", "Employee", "Admin"] },
  permissions: { type: [String], default: [] },
  rfidCard: { type: String, trim: true, default: null },
  parkingLotCode: { type: String, trim: true, default: null },
  status: { type: String, enum: ["Active", "Locked", "Disabled", "AdminLocked"], default: "Active" },
  profile: { type: profileSchema, default: () => ({}) },
  wallet: { type: walletSchema, default: () => ({}) },
  legacy: {
    userId: { type: String, default: null },
    userAccountId: { type: String, default: null },
    userAccountCode: { type: String, default: null },
    groupId: { type: String, default: null },
  },
  schemaVersion: { type: Number, default: 2 },
}, { collection: "accounts", timestamps: true });

accountSchema.index({ rfidCard: 1 }, { unique: true, partialFilterExpression: { rfidCard: { "$type": "string" } } });
accountSchema.index({ role: 1, parkingLotCode: 1 });
accountSchema.index({ "profile.email": 1 }, { sparse: true });

export const Account = mongoose.model("Account", accountSchema);
