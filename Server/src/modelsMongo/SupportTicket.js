const mongoose = require("mongoose");

const supportTicketSchema = new mongoose.Schema({
  ticketCode: { type: String, required: true, unique: true, index: true },
  userCode: { type: String, required: true, index: true },
  category: {
    type: String,
    enum: ["RFID", "PLATE_RECOGNITION", "EWALLET", "PARKING_HISTORY", "VEHICLE", "OTHER"],
    default: "OTHER",
  },
  description: { type: String, required: true, maxlength: 1000 },
  adminResponse: { type: String, default: "", maxlength: 1000 },
  respondedAt: { type: Date, default: null },
  attachments: { type: [String], default: [] },
  status: { type: String, enum: ["OPEN", "PENDING", "IN_PROGRESS", "RESOLVED", "REJECTED", "CLOSED", "CANCELLED"], default: "PENDING" },
  source: { type: String, default: "CHATBOT" },
}, { collection: "supportTickets", timestamps: true });

module.exports = mongoose.model("SupportTicket", supportTicketSchema);
