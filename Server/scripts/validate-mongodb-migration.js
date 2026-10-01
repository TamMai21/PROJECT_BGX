/* eslint-disable no-console */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { MongoClient } = require("mongodb");

const sourceDir = path.resolve(__dirname, "../../data-db/db_new");
const sources = { accounts: "New_accounts.json", accessPolicies: "New_accessPolicies.json", parkingLots: "New_parkingLots.json", vehicles: "New_vehicles.json", transactions: "New_transactions.json", parkingSessions: "New_parkingSessions.json" };

async function main() {
  const uri = process.env.DBADMIN || process.env.MONGO_URI;
  if (!uri) throw new Error("DBADMIN or MONGO_URI is required");
  const expected = Object.fromEntries(Object.entries(sources).map(([name, file]) => [name, JSON.parse(fs.readFileSync(path.join(sourceDir, file), "utf8")).length]));
  const client = new MongoClient(uri); await client.connect();
  try {
    const db = client.db(process.env.MONGO_DATABASE || "DatabaseParking2");
    const actual = Object.fromEntries(await Promise.all(Object.keys(sources).map(async name => [name, await db.collection(name).countDocuments()])));
    const report = {
      expected, actual,
      duplicateUserCodes: await db.collection("accounts").aggregate([{ $group: { _id: "$userCode", count: { $sum: 1 } } }, { $match: { count: { $gt: 1 } } }]).toArray(),
      invalidWalletBalances: await db.collection("accounts").countDocuments({ "wallet.balance": { $lt: 0 } }),
      vehiclesWithoutAccount: await db.collection("vehicles").aggregate([{ $lookup: { from: "accounts", localField: "userCode", foreignField: "userCode", as: "account" } }, { $match: { account: { $size: 0 } } }, { $count: "count" }]).toArray(),
    };
    console.log(JSON.stringify(report, null, 2));
    const countsValid = Object.keys(expected).every(name => actual[name] >= expected[name]);
    if (!countsValid || report.duplicateUserCodes.length || report.invalidWalletBalances || report.vehiclesWithoutAccount.length) process.exitCode = 1;
  } finally { await client.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
