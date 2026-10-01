import mongoose from "mongoose";

const legacyRoleSchema = new mongoose.Schema({
  legacyRoleId: { type: String, default: null },
  url: { type: String, required: true },
  description: { type: String, default: "" },
}, { _id: false });

const accessPolicySchema = new mongoose.Schema({
  role: { type: String, required: true, unique: true, enum: ["Client", "Employee", "Admin"] },
  description: { type: String, default: "" },
  permissions: { type: [String], default: [] },
  roles: { type: [legacyRoleSchema], default: [] },
  legacyGroupId: { type: String, default: null },
  schemaVersion: { type: Number, default: 2 },
}, { collection: "accessPolicies", timestamps: true });

export const AccessPolicy = mongoose.model("AccessPolicy", accessPolicySchema);
