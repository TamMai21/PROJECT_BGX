/* eslint-disable no-console */
require("dotenv").config();
const mariadb = require("mariadb");
const { MongoClient } = require("mongodb");

if (process.argv.includes("--help")) {
  console.log("Usage: node scripts/migrate-mariadb-to-mongodb.js [--apply] [--reset-target]");
  console.log("Without --apply the command reads both databases and only prints source counts.");
  process.exit(0);
}

const apply = process.argv.includes("--apply");
const reset = process.argv.includes("--reset-target");
if (reset && !apply) throw new Error("--reset-target requires --apply");

const sqlPool = mariadb.createPool({
  host: process.env.DB_HOST || "127.0.0.1",
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USERNAME || process.env.DB_USER,
  password: process.env.DB_PASSWORD || process.env.DB_PASS,
  database: process.env.DB_DATABASE_NAME || process.env.DB_NAME || "DatabaseParking2",
  connectionLimit: 2,
});

const mongoUri = process.env.DBADMIN || process.env.MONGO_URI;
if (!mongoUri) throw new Error("DBADMIN or MONGO_URI is required");
const mongoClient = new MongoClient(mongoUri);

const clean = (value) => value === undefined ? null : value;
const id = (value) => value == null ? null : String(value);
const isBcryptHash = (value) => /^\$2[aby]\$\d{2}\$/.test(String(value || ""));
const normalizeRole = (name) => ["Client", "Employee", "Admin"].includes(name) ? name : "Client";
const normalizeLotStatus = (status, available) => {
  const value = String(status || "").toLowerCase();
  if (value.includes("maintenance")) return "MAINTENANCE";
  if (value.includes("close")) return "CLOSED";
  if (available <= 0 || value.includes("full") || value.includes("Ä‘áº§y")) return "FULL";
  return "OPEN";
};
const normalizeTransactionType = (value) => {
  const type = String(value || "other").toLowerCase();
  return ["deposit", "withdraw", "send", "receive", "parking", "deduct", "refund"].includes(type) ? type : "other";
};

async function bulkUpsert(collection, docs, key) {
  if (!docs.length) return;
  const operations = docs.map((doc) => ({
    updateOne: { filter: { [key]: doc[key] }, update: { $set: doc }, upsert: true },
  }));
  if (apply) await collection.bulkWrite(operations, { ordered: false });
}

async function main() {
  const sql = await sqlPool.getConnection();
  await mongoClient.connect();
  const mongo = mongoClient.db(process.env.MONGO_DATABASE || process.env.DB_DATABASE_NAME || "DatabaseParking2");

  try {
    const [users, userAccounts, wallets, groups, groupRoles, roles, parkingLots] = await Promise.all([
      sql.query("SELECT * FROM `User`"),
      sql.query("SELECT * FROM `UserAccount`"),
      sql.query("SELECT * FROM `Ewallet`"),
      sql.query("SELECT * FROM `Group`"),
      sql.query("SELECT * FROM `Group_Role`"),
      sql.query("SELECT * FROM `Role`"),
      sql.query("SELECT * FROM `ParkingLot`"),
    ]);

    const [userDetails, employeeDetails, admins, oldTransactions, oldSessions, oldVehicleOwners] = await Promise.all([
      mongo.collection("userDetail").find({}).toArray(),
      mongo.collection("employeeDetail").find({}).toArray(),
      mongo.collection("admin").find({}).toArray(),
      mongo.collection("historyTransaction").find({}).toArray(),
      mongo.collection("historyInOut").find({}).toArray(),
      mongo.collection("vehicleInfos").find({}).toArray(),
    ]);

    const byId = (rows, field) => new Map(rows.map((row) => [id(row[field]), row]));
    const accountsByUserId = byId(userAccounts, "userId");
    const walletsById = byId(wallets, "ewalletId");
    const groupsById = byId(groups, "id");
    const lotsById = byId(parkingLots, "parkingLotId");
    const rolesById = byId(roles, "id");
    const permissionsByGroup = new Map();
    for (const link of groupRoles) {
      const groupId = id(link.groupId);
      const role = rolesById.get(id(link.roleId));
      if (!role?.url) continue;
      permissionsByGroup.set(groupId, [...(permissionsByGroup.get(groupId) || []), role.url]);
    }

    const detailsByCode = new Map();
    for (const detail of [...userDetails, ...employeeDetails]) detailsByCode.set(String(detail.userCode).toUpperCase(), detail);
    for (const detail of admins) detailsByCode.set(String(detail.adminCode || detail.userCode).toUpperCase(), detail);

    const accountDocs = users.filter((user) => user.userCode).map((user) => {
      const account = accountsByUserId.get(id(user.userId)) || {};
      const wallet = walletsById.get(id(account.ewalletId)) || {};
      const group = groupsById.get(id(user.groupId)) || {};
      const detail = detailsByCode.get(String(user.userCode).toUpperCase()) || {};
      const lot = lotsById.get(id(user.parkingLotId));
      const hasValidPassword = isBcryptHash(account.password);
      const hasValidWalletPassword = isBcryptHash(wallet.password);
      return {
        userCode: String(user.userCode).toUpperCase(),
        passwordHash: hasValidPassword ? account.password : null,
        requiresPasswordReset: !hasValidPassword,
        role: normalizeRole(group.name),
        permissions: [...new Set(permissionsByGroup.get(id(user.groupId)) || [])],
        rfidCard: clean(user.rfidCard || detail.rfidCard),
        parkingLotCode: clean(lot?.parkingLotName),
        status: hasValidPassword ? "Active" : "Locked",
        profile: {
          name: detail.name || "",
          phoneNumber: detail.phoneNumber || "",
          email: detail.email || "",
          gender: clean(detail.gender),
          dateOfBirth: clean(detail.dateOfBirth),
          address: detail.address || "",
          faceImage: clean(detail.faceImage),
          activePackage: clean(detail.activePackage),
        },
        wallet: {
          legacyEwalletId: id(account.ewalletId),
          balance: Number(wallet.balance || 0),
          status: ["Active", "Locked", "Disabled"].includes(wallet.status) ? wallet.status : "Active",
          securityCodeHash: null,
          requiresSecurityReset: Boolean(wallet.securityCode),
          passwordHash: hasValidWalletPassword ? wallet.password : null,
          requiresPasswordReset: !hasValidWalletPassword,
          lastTransactionAt: clean(wallet.lastTransactionDate),
        },
        legacy: { userId: id(user.userId), groupId: id(user.groupId) },
        schemaVersion: 2,
        migratedAt: new Date(),
      };
    });

    const parkingLotDocs = parkingLots.map((lot) => ({
      code: String(lot.parkingLotName || lot.parkingLotId).toUpperCase(),
      capacity: Number(lot.capacity || 0),
      availableSlots: Math.max(0, Number(lot.capacity || 0)),
      status: normalizeLotStatus(lot.status, lot.capacity),
      description: lot.description || "",
      legacyParkingLotId: id(lot.parkingLotId),
      schemaVersion: 2,
      migratedAt: new Date(),
    }));

    const policyDocs = groups.map((group) => ({
      role: normalizeRole(group.name),
      description: group.description || "",
      permissions: [...new Set(permissionsByGroup.get(id(group.id)) || [])],
      legacyGroupId: id(group.id),
      schemaVersion: 2,
      migratedAt: new Date(),
    }));

    const transactionDocs = oldTransactions.flatMap((history) =>
      (history.detailTransaction || []).map((item, index) => ({
        migrationKey: `${history._id}:${index}`,
        userCode: null,
        walletId: String(history.ewalletId),
        type: normalizeTransactionType(item.type),
        amount: Math.abs(Number(item.amount || 0)),
        balanceAfter: clean(item.balance == null ? null : Number(item.balance)),
        description: item.description || "",
        referenceId: clean(item.referenceId),
        parkingLotCode: clean(item.parkingLotName),
        licensePlate: clean(item.licensePlate),
        occurredAt: new Date(item.date || history.createdAt || Date.now()),
        metadata: { packageName: clean(item.packageName) },
        schemaVersion: 2,
      }))
    );

    const sessionDocs = oldSessions.flatMap((history) =>
      (history.detailInOut || []).map((item, index) => ({
        migrationKey: `${history._id}:${index}`,
        userCode: history.userCode ? String(history.userCode).toUpperCase() : null,
        licensePlate: String(item.vehicle?.plate || "unknown").toLowerCase(),
        vehicleType: item.vehicle?.type || "unknown",
        parkingLotCode: clean(item.parkingLotName),
        stationCode: clean(item.stationary || history.stationId),
        enteredAt: new Date(item.timeIn || history.createdAt || Date.now()),
        exitedAt: item.timeOut ? new Date(item.timeOut) : null,
        status: item.timeOut || item.type === "OUT" ? "OUT" : "IN",
        cost: Math.max(0, Number(item.cost || 0)),
        paymentMethod: clean(item.paymentMethod),
        packageName: clean(item.packageName),
        schemaVersion: 2,
      }))
    );

    const vehicleDocs = oldVehicleOwners.flatMap((owner) =>
      (owner.vehicles || []).filter((vehicle) => vehicle.licensePlate).map((vehicle) => ({
        userCode: String(owner.userCode).toUpperCase(),
        licensePlate: String(vehicle.licensePlate).toLowerCase(),
        ownerName: vehicle.ownerName || "",
        brand: vehicle.brand || "",
        modelCode: vehicle.modelCode || "",
        color: vehicle.color || "",
        engineNumber: vehicle.engineNumber || "",
        chassisNumber: vehicle.chassisNumber || "",
        capacity: clean(vehicle.capacity == null ? null : Number(vehicle.capacity)),
        address: vehicle.address || "",
        images: Array.isArray(vehicle.url) ? vehicle.url : [],
        status: vehicle.status === "inactive" ? "inactive" : "active",
        inStation: clean(vehicle.inStation),
        registrationDate: clean(vehicle.registrationDate),
        legacyVehicleId: id(vehicle._id),
        schemaVersion: 2,
        migratedAt: new Date(),
      }))
    );

    const summary = {
      mode: apply ? "apply" : "dry-run",
      accounts: accountDocs.length,
      parkingLots: parkingLotDocs.length,
      accessPolicies: policyDocs.length,
      vehicles: vehicleDocs.length,
      transactions: transactionDocs.length,
      parkingSessions: sessionDocs.length,
    };
    console.log(JSON.stringify(summary, null, 2));
    if (!apply) {
      console.log("Dry run only. Re-run with --apply after reviewing the counts.");
      return;
    }

    const targetNames = ["accounts", "parkingLots", "accessPolicies", "vehicles", "transactions", "parkingSessions"];
    if (reset) for (const name of targetNames) await mongo.collection(name).deleteMany({});

    await bulkUpsert(mongo.collection("accounts"), accountDocs, "userCode");
    await bulkUpsert(mongo.collection("parkingLots"), parkingLotDocs, "code");
    await bulkUpsert(mongo.collection("accessPolicies"), policyDocs, "role");
    await bulkUpsert(mongo.collection("vehicles"), vehicleDocs, "licensePlate");
    await bulkUpsert(mongo.collection("transactions"), transactionDocs, "migrationKey");
    await bulkUpsert(mongo.collection("parkingSessions"), sessionDocs, "migrationKey");

    await Promise.all([
      mongo.collection("accounts").createIndex({ userCode: 1 }, { unique: true }),
      mongo.collection("accounts").createIndex({ rfidCard: 1 }, { unique: true, partialFilterExpression: { rfidCard: { "$type": "string" } } }),
      mongo.collection("parkingLots").createIndex({ code: 1 }, { unique: true }),
      mongo.collection("accessPolicies").createIndex({ role: 1 }, { unique: true }),
      mongo.collection("vehicles").createIndex({ licensePlate: 1 }, { unique: true }),
      mongo.collection("vehicles").createIndex({ userCode: 1, status: 1 }),
      mongo.collection("transactions").createIndex({ migrationKey: 1 }, { unique: true }),
      mongo.collection("transactions").createIndex({ walletId: 1, occurredAt: -1 }),
      mongo.collection("parkingSessions").createIndex({ migrationKey: 1 }, { unique: true }),
      mongo.collection("parkingSessions").createIndex({ licensePlate: 1, enteredAt: -1 }),
    ]);
    console.log("MongoDB canonical collections migrated successfully.");
  } finally {
    sql.release();
    await sqlPool.end();
    await mongoClient.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
