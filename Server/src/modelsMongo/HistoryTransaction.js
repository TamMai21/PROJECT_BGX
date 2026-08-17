import babelPolyfill from "@babel/preset-env/lib/polyfills/babel-polyfill.cjs";
import mongoose from "mongoose";

const detailTransactionSchema = new mongoose.Schema({
    date: { type: Date, required: true },
    balance: { type: Number, required: true },
    type: { type: String, required: true }, // 'send' | 'receive'
    amount: { type: Number, required: true },
    description: { type: String },
    packageName: { type: String },
    parkingLotName: { type: String },
    licensePlate: { type: String },
    referenceId: { type: String }
  }, { _id: false });  

const historySchema = new mongoose.Schema({
    ewalletId: { type: String, required: true },
    detailTransaction: {type: [detailTransactionSchema], required: true}
}, { collection: "historyTransaction" });

const HistoryTransaction = mongoose.model("historyTransaction", historySchema)

module.exports = {HistoryTransaction}
