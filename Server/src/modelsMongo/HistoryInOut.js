import babelPolyfill from "@babel/preset-env/lib/polyfills/babel-polyfill.cjs";
import mongoose from "mongoose";

const detailInOut = new mongoose.Schema(
    {
        parkingLotName: { type: String, required: true },
        stationary: { type: String, required: true },
        timeIn: { type: Date, required: true },
        timeOut: { type: Date },
        type: { type: String, enum: ["IN", "OUT"], required: true },
        vehicle: {
            plate: { type: String, required: true },
            type: { type: String, required: true },
        },
        cost: { type: Number, default: 4000 },
        paymentMethod: { type: String, default: "Ví điện tử" },
        packageName: { type: String, default: null },
        ref: { type: String, default: null, index: true },
        isManual: { type: Boolean, default: false },
        entryMethod: { type: String, default: "RFID" }
    },
    { _id: false }
);

const historySchema = new mongoose.Schema(
    {
        userCode: { type: String, required: true },
        stationId: { type: String, required: true },
        detailInOut: { type: [detailInOut], required: true },
    },
    { collection: "historyInOut", timestamps: true }
);

const HistoryInOut = mongoose.model("historyInOut", historySchema);

module.exports = { HistoryInOut };
