import babelPolyfill from "@babel/preset-env/lib/polyfills/babel-polyfill.cjs";
import mongoose from "mongoose";

const detailInOut = new mongoose.Schema({
    parkingLotName: {type: String, required: true},
    timeIn: { type: Date, required: true },
    timeOut: {type: Date, required: true}
    // bạn có thể thêm các field khác tại đây
}, { _id : false });

const historySchema = new mongoose.Schema({
    userCode: {type: String},
    vehicleId: { type: String},
    detailInOut: {type: [detailInOut], required: true}
}, { collection: "historyInOut" });

const HistoryInOut = mongoose.model("historyInOut", historySchema)

module.exports = {HistoryInOut}
