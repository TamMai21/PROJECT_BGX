import mongoose from "mongoose";

const visitorTicketsSchema = new mongoose.Schema({
    licensePlate: {type: String, required: true},   //schema ko có bigint, khi map sẽ chuyển từ bigint sang string
    parkingLotId: {type: String, required: true},
    createdAt: {type: Date, required: true},
    updatedAt: {type: Date, required: true},
    role: {type: String, required: true},
}, {collection: 'visitorTickets'})

const VisitorTickets = mongoose.model("visitorTickets", visitorTicketsSchema)

module.exports = {VisitorTickets}
