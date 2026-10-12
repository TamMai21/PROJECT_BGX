/* eslint-disable no-console */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const { MongoClient } = require("mongodb");
const apply = process.argv.includes("--apply");
const reset = process.argv.includes("--reset-target");
const sourceDir = path.resolve(__dirname, "../../data-db/db_new");
const sources = { accounts: "New_accounts.json", accessPolicies: "New_accessPolicies.json", parkingLots: "New_parkingLots.json", vehicles: "New_vehicles.json", transactions: "New_transactions.json", parkingSessions: "New_parkingSessions.json" };
const uniqueKeys = {
  accounts: "userCode",
  accessPolicies: "role",
  parkingLots: "code",
  vehicles: "licensePlate",
  transactions: "migrationKey",
  parkingSessions: "migrationKey",
};

async function main() {
  const data = Object.fromEntries(Object.entries(sources).map(([name, file]) => [name, JSON.parse(fs.readFileSync(path.join(sourceDir, file), "utf8"))]));
  console.log(JSON.stringify(Object.fromEntries(Object.entries(data).map(([name, docs]) => [name, docs.length])), null, 2));

  if (!apply) return console.log("Dry run only. Add --apply to import.");

  const uri = process.env.DBADMIN || process.env.MONGO_URI; 
  if (!uri) throw new Error("DBADMIN or MONGO_URI is required");

  const client = new MongoClient(uri); 
  await client.connect();

  try { 
    const db = client.db(process.env.MONGO_DATABASE || "DatabaseParking2"); 
    for (const [name, docs] of Object.entries(data)) { 
      const collection = db.collection(name); 
      if (reset) {
        await collection.deleteMany({});
        if (docs.length) await collection.insertMany(docs, { ordered: false });
      } else if (docs.length) {
        const keyField = uniqueKeys[name];
        const ops = docs.map(doc => {
          if (keyField && doc[keyField] != null) {
            return { updateOne: { filter: { [keyField]: doc[keyField] }, update: { $setOnInsert: doc }, upsert: true } };
          }
          return { insertOne: { document: doc } };
        });
        await collection.bulkWrite(ops, { ordered: false });
      }
    } 
  } finally { 
    await client.close(); 
  }
  console.log("Canonical MongoDB data imported.");
}

main().catch(error => { console.error(error); process.exitCode = 1; });

