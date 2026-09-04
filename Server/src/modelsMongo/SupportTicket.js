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
  attachments: { type: [String], default: [] },
  status: { type: String, enum: ["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"], default: "OPEN" },
  source: { type: String, default: "CHATBOT" },
}, { collection: "supportTickets", timestamps: true });

module.exports = mongoose.model("SupportTicket", supportTicketSchema);
