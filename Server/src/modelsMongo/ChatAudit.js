const mongoose = require("mongoose");

const chatAuditSchema = new mongoose.Schema({
  userCode: { type: String, required: true, index: true },
  eventType: { type: String, enum: ["CHAT_MESSAGE", "SUPPORT_TICKET_CREATED"], required: true },
  intent: { type: String },
  provider: { type: String },
  success: { type: Boolean, default: true },
  durationMs: { type: Number, default: 0 },
  messagePreview: { type: String, maxlength: 300 },
  metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
}, { collection: "chatAudits", timestamps: true });

chatAuditSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

module.exports = mongoose.model("ChatAudit", chatAuditSchema);
