const mongoose = require('mongoose');
const { Op } = require('sequelize');
const { Account } = require('../modelsMongo/Account');
const { MongoParkingLot } = require('../modelsMongo/MongoParkingLot');
const { Vehicle: MongoVehicle } = require('../modelsMongo/Vehicle');
const { ParkingSession } = require('../modelsMongo/ParkingSession');
const { AccessPolicy } = require('../modelsMongo/AccessPolicy');
const { createStationEvidencePrefixes } = require('../services/s3EvidenceService');
const { areLicensePlatesEqual } = require('../shared/licensePlate');

const id = value => value == null ? null : String(value);
const numberOrString = value => value == null ? value : (/^\d+$/.test(String(value)) ? Number(value) : value);
const symbolName = symbol => String(symbol).replace(/^Symbol\((.*)\)$/, '$1').replace(/^sequelize\.operator\./, '');
const entries = object => [
  ...Object.entries(object || {}),
  ...Object.getOwnPropertySymbols(object || {}).map(key => [symbolName(key), object[key]]),
];

function matchValue(actual, expected) {
  if (Array.isArray(expected)) return expected.map(String).includes(String(actual));
  if (expected && typeof expected === 'object' && !(expected instanceof Date)) {
    return entries(expected).every(([operator, value]) => {
      if (operator === 'in') return (value || []).map(String).includes(String(actual));
      if (operator === 'notIn') return !(value || []).map(String).includes(String(actual));
      if (operator === 'ne' || operator === 'not') return String(actual) !== String(value);
      if (operator === 'gte') return new Date(actual) >= new Date(value);
      if (operator === 'lte') return new Date(actual) <= new Date(value);
      if (operator === 'gt') return actual > value;
      if (operator === 'lt') return actual < value;
      if (operator === 'between') return new Date(actual) >= new Date(value[0]) && new Date(actual) <= new Date(value[1]);
      if (operator === 'like' || operator === 'iLike') {
        const pattern = String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/%/g, '.*');
        return new RegExp(`^${pattern}$`, operator === 'iLike' ? 'i' : '').test(String(actual || ''));
      }
      return true;
    });
  }
  return expected == null ? actual == null : String(actual) === String(expected);
}

function matches(row, where) {
  if (!where) return true;
  return entries(where).every(([key, expected]) => {
    if (key === 'or') return (expected || []).some(condition => matches(row, condition));
    if (key === 'and') return (expected || []).every(condition => condition && condition.leftOperand ? true : matches(row, condition));
    if (key === 'not') return !(expected || []).every(condition => condition && condition.leftOperand ? true : matches(row, condition));
    if (key === 'userCode') {
      return matchValue(row.userCode, expected) || matchValue(row.legacyUserAccountCode, expected) || matchValue(row.rawUserCode, expected) || matchValue(row.rfidCard, expected);
    }
    if (key === 'rfidCard') {
      return matchValue(row.rfidCard, expected) || matchValue(row.rawUserCode, expected) || matchValue(row.userCode, expected);
    }
    if ((key === 'license_plate' || key === 'licensePlate') && typeof expected === 'string') {
      return areLicensePlatesEqual(row[key], expected);
    }
    return matchValue(row[key], expected);
  });
}


function decorate(row, operations = {}) {
  if (!row) return row;
  const target = { ...row };
  Object.defineProperty(target, 'dataValues', { enumerable: false, get: () => target });
  Object.defineProperty(target, 'toJSON', { enumerable: false, value: () => ({ ...target }) });
  Object.defineProperty(target, 'update', { enumerable: false, value: async values => operations.update ? operations.update(values) : target });
  Object.defineProperty(target, 'save', { enumerable: false, value: async () => operations.update ? operations.update(target) : target });
  Object.defineProperty(target, 'destroy', { enumerable: false, value: async () => operations.destroy ? operations.destroy() : true });
  return target;
}

async function rawAccounts() {
  return Account.find({}).select('+passwordHash +wallet.passwordHash +wallet.securityCodeHash').lean();
}

async function policies() { return AccessPolicy.find({}).lean(); }
async function lots() { return MongoParkingLot.find({}).lean(); }

function legacyWallet(account) {
  return {
    ewalletId: numberOrString(account.wallet?.legacyEwalletId),
    balance: account.wallet?.balance || 0,
    lastTransactionDate: account.wallet?.lastTransactionAt || null,
    status: account.wallet?.status || 'Active',
    securityCode: account.wallet?.securityCodeHash || null,
    password: account.wallet?.passwordHash || null,
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  };
}

async function legacyAccount(account) {
  const allPolicies = await policies();
  const allLots = await lots();
  const policy = allPolicies.find(item => item.role === account.role) || {};
  const lot = allLots.find(item => item.code === account.parkingLotCode);
  const rawWallet = legacyWallet(account);
  const wallet = decorate(rawWallet, { update: values => updateAccountByLegacy('Ewallet', { ewalletId: rawWallet.ewalletId }, values) });
  const groupId = numberOrString(account.legacy?.groupId || policy.legacyGroupId);
  const userId = numberOrString(account.legacy?.userId);
  const userAccount = decorate({
    id: numberOrString(account.legacy?.userAccountId), userCode: account.legacy?.userAccountCode || account.userCode,
    password: account.passwordHash, ewalletId: wallet.ewalletId, userId, Ewallet: wallet,
    createdAt: account.createdAt, updatedAt: account.updatedAt,
  }, { update: values => updateAccountByLegacy('UserAccount', { userCode: account.userCode }, values) });
  const isHexRfid = (val) => typeof val === 'string' && /^[0-9A-Fa-f]{8}$/.test(val) && /[A-Fa-f]/.test(val);
  const effectiveRfid = account.rfidCard || (isHexRfid(account.userCode) ? account.userCode : null);
  const effectiveUserCode = (account.legacy?.userAccountCode && isHexRfid(account.userCode))
    ? account.legacy.userAccountCode
    : account.userCode;

  return {
    userId,
    userCode: effectiveUserCode,
    rawUserCode: account.userCode,
    legacyUserAccountCode: account.legacy?.userAccountCode,
    rfidCard: effectiveRfid,
    groupId,
    parkingLotId: numberOrString(account.legacy?.parkingLotId || lot?.legacyParkingLotId),
    accountPassword: account.passwordHash,
    ewalletId: wallet.ewalletId,
    balance: wallet.balance,
    lastTransactionDate: wallet.lastTransactionDate,
    status: wallet.status,
    securityCode: wallet.securityCode,
    ewalletPassword: wallet.password,
    createdAt: account.createdAt, updatedAt: account.updatedAt,
    UserAccount: userAccount,
    Group: { id: groupId, name: account.role, description: policy.description || '', Roles: (policy.roles || []).map(role => ({ id: numberOrString(role.legacyRoleId), url: role.url, description: role.description })) },
    ParkingLot: lot ? legacyLot(lot) : null,
  };
}


function legacyLot(lot) {
  const totalCap = lot.capacity || 500;
  const avail = lot.availableSpots !== undefined 
    ? lot.availableSpots 
    : (lot.availableSlots !== undefined ? lot.availableSlots : totalCap);
  const currentVehicles = lot.currentVehicles !== undefined 
    ? lot.currentVehicles 
    : Math.max(0, totalCap - avail);

  return {
    parkingLotId: numberOrString(lot.legacyParkingLotId),
    capacity: totalCap,
    totalCapacity: totalCap,
    availableSlots: avail,
    currentVehicles: currentVehicles,
    occupiedSpot: currentVehicles,
    parkingLotName: lot.code,
    name: lot.name || lot.description || lot.code,
    status: lot.status || 'OPEN',
    description: lot.description,
    createdAt: lot.createdAt,
    updatedAt: lot.updatedAt
  };
}

async function accountByLegacy(where, kind = 'User') {
  const accounts = await rawAccounts();
  const rows = await Promise.all(accounts.map(legacyAccount));
  if (kind === 'User') return rows.filter(row => matches(row, where));
  if (kind === 'UserAccount') return rows.map(row => row.UserAccount).filter(row => matches(row, where));
  if (kind === 'Ewallet') return rows.map(row => row.UserAccount.Ewallet).filter(row => matches(row, where));
  return [];
}

async function updateAccountByLegacy(kind, where, values) {
  const candidates = await accountByLegacy(where, kind);
  if (!candidates.length) return [0];
  let changed = 0;
  for (const row of candidates) {
    const account = kind === 'User' ? await Account.findOne({ userCode: row.userCode }).select('+passwordHash +wallet.passwordHash +wallet.securityCodeHash')
      : kind === 'UserAccount' ? await Account.findOne({ userCode: row.userCode }).select('+passwordHash +wallet.passwordHash +wallet.securityCodeHash')
      : await Account.findOne({ 'wallet.legacyEwalletId': id(row.ewalletId) }).select('+passwordHash +wallet.passwordHash +wallet.securityCodeHash');
    if (!account) continue;
    if (kind === 'User') {
      if ('userCode' in values) account.userCode = String(values.userCode).toUpperCase();
      if ('rfidCard' in values) account.rfidCard = values.rfidCard;
      if ('groupId' in values) account.legacy.groupId = id(values.groupId);
      if ('parkingLotId' in values) {
        account.legacy.parkingLotId = id(values.parkingLotId);
        const lot = await MongoParkingLot.findOne({ legacyParkingLotId: id(values.parkingLotId) });
        account.parkingLotCode = lot?.code || null;
      }
    } else if (kind === 'UserAccount') {
      if ('password' in values) account.passwordHash = values.password;
      if ('userCode' in values) account.legacy.userAccountCode = String(values.userCode).toUpperCase();
      if ('ewalletId' in values) account.wallet.legacyEwalletId = id(values.ewalletId);
    } else {
      const mapping = { balance: 'balance', status: 'status', lastTransactionDate: 'lastTransactionAt', password: 'passwordHash', securityCode: 'securityCodeHash' };
      for (const [source, target] of Object.entries(mapping)) if (source in values) account.wallet[target] = values[source];
    }
    await account.save(); changed += 1;
  }
  return [changed];
}

function accountModel(kind) {
  return {
    async findAll(options = {}) {
      let rows = await accountByLegacy(options.where, kind);
      const include = Array.isArray(options.include) ? options.include : options.include ? [options.include] : [];
      for (const relation of include) {
        if (relation?.where?.name && kind === 'User') rows = rows.filter(row => matches(row.Group, relation.where));
      }
      if (options.order?.[0]) {
        const [field, direction] = options.order[0];
        rows.sort((a, b) => (a[field] > b[field] ? 1 : -1) * (String(direction).toUpperCase() === 'DESC' ? -1 : 1));
      }
      if (options.offset) rows = rows.slice(Number(options.offset));
      if (options.limit != null) rows = rows.slice(0, Number(options.limit));
      return rows.map(row => decorate(row, { update: values => updateAccountByLegacy(kind, row, values) }));
    },
    async find(options = {}) { return this.findAll(options); },
    async findAndCountAll(options = {}) {
      const countOptions = { ...options }; delete countOptions.offset; delete countOptions.limit;
      const count = (await this.findAll(countOptions)).length;
      const rows = await this.findAll(options);
      return { count, rows };
    },
    async findOne(options = {}) {
      const rows = await this.findAll(options);
      if (!rows.length) return null;
      if (options.where?.rfidCard) {
        const searchCard = String(options.where.rfidCard).toUpperCase();
        const exactRfid = rows.find(r => r.rfidCard && String(r.rfidCard).toUpperCase() === searchCard && String(r.rawUserCode).toUpperCase() !== searchCard);
        if (exactRfid) return exactRfid;
      }
      return rows[0] || null;
    },
    async findByPk(pk) { return this.findOne({ where: kind === 'User' ? { userId: pk } : { id: pk } }); },
    update(values, options = {}) { return updateAccountByLegacy(kind, options.where, values); },
    async destroy(options = {}) {
      const rows = await accountByLegacy(options.where, kind);
      const codes = kind === 'User' || kind === 'UserAccount' ? rows.map(row => row.userCode) : [];
      const result = kind === 'Ewallet'
        ? await Account.updateMany({ 'wallet.legacyEwalletId': { $in: rows.map(row => id(row.ewalletId)) } }, { $set: { wallet: {} } })
        : await Account.deleteMany({ userCode: { $in: codes } });
      return result.deletedCount || result.modifiedCount || 0;
    },
    async create(values) {
      const staging = mongoose.connection.collection('migrationStaging');
      if (kind === 'Ewallet') {
        const accounts = await rawAccounts();
        const currentIds = accounts.map(account => Number(account.wallet?.legacyEwalletId || 0));
        const staged = await staging.find({ kind: 'Ewallet' }).toArray();
        const ewalletId = values.ewalletId || Math.max(0, ...currentIds, ...staged.map(item => Number(item.values?.ewalletId || 0))) + 1;
        const stagedValues = { ...values, ewalletId };
        await staging.updateOne({ key: `Ewallet:${ewalletId}` }, { $set: { key: `Ewallet:${ewalletId}`, kind, values: stagedValues, updatedAt: new Date() } }, { upsert: true });
        return decorate(stagedValues);
      }
      if (kind === 'UserAccount') {
        const account = await Account.findOne(values.userId ? { 'legacy.userId': id(values.userId) } : { userCode: String(values.userCode).toUpperCase() }).select('+passwordHash +wallet.passwordHash +wallet.securityCodeHash');
        if (!account) throw new Error('Cannot create UserAccount before User');
        const pending = await staging.findOne({ key: `Ewallet:${values.ewalletId}` });
        account.passwordHash = values.password || null;
        account.requiresPasswordReset = !values.password;
        account.legacy.userAccountId = id(values.id || values.userId);
        account.legacy.userAccountCode = values.userCode || account.userCode;
        account.wallet.legacyEwalletId = id(values.ewalletId);
        if (pending?.values) {
          account.wallet.balance = Number(pending.values.balance || 0);
          account.wallet.status = pending.values.status || 'Active';
          account.wallet.lastTransactionAt = pending.values.lastTransactionDate || null;
          account.wallet.passwordHash = pending.values.password || null;
          account.wallet.securityCodeHash = pending.values.securityCode || null;
        }
        await account.save();
        if (pending) await staging.deleteOne({ _id: pending._id });
        return decorate((await legacyAccount(account.toObject())).UserAccount);
      }
      const policy = await AccessPolicy.findOne({ legacyGroupId: id(values.groupId) }).lean();
      const lot = await MongoParkingLot.findOne({ legacyParkingLotId: id(values.parkingLotId) }).lean();
      const accounts = await rawAccounts();
      const userId = values.userId || Math.max(0, ...accounts.map(account => Number(account.legacy?.userId || 0))) + 1;
      const created = await Account.create({
        userCode: String(values.userCode).toUpperCase(), role: policy?.role || 'Client', permissions: policy?.permissions || [],
        rfidCard: values.rfidCard || null, parkingLotCode: lot?.code || null,
        legacy: { userId: id(userId), groupId: id(values.groupId), parkingLotId: id(values.parkingLotId) },
      });
      return decorate(await legacyAccount(created.toObject()));
    },
  };
}

const User = accountModel('User');
const UserAccount = accountModel('UserAccount');
const Ewallet = accountModel('Ewallet');

const ParkingLot = {
  async findAll(options = {}) { return (await MongoParkingLot.find({}).lean()).map(legacyLot).filter(row => matches(row, options.where)).map(row => decorate(row)); },
  async findOne(options = {}) { return (await this.findAll(options))[0] || null; },
  async findByPk(pk) { return this.findOne({ where: { parkingLotId: pk } }); },
  async create(values) {
    const row = await MongoParkingLot.create({ code: values.parkingLotName, capacity: values.capacity, availableSlots: values.capacity, status: values.status || 'OPEN', description: values.description || '', legacyParkingLotId: id(values.parkingLotId) });
    try {
      await createStationEvidencePrefixes(row.code);
    } catch (error) {
      console.error(`S3 folder marker provisioning failed for station ${row.code}:`, error.message);
    }
    return decorate(legacyLot(row.toObject()));
  },
  async update(values, options = {}) { const rows = await this.findAll(options); for (const row of rows) await MongoParkingLot.updateOne({ legacyParkingLotId: id(row.parkingLotId) }, { $set: { ...(values.capacity != null && { availableSlots: values.capacity }), ...(values.parkingLotName && { code: values.parkingLotName }), ...(values.status && { status: values.status }), ...(values.description != null && { description: values.description }) } }); return [rows.length]; },
  async destroy(options = {}) { const rows = await this.findAll(options); const result = await MongoParkingLot.deleteMany({ legacyParkingLotId: { $in: rows.map(row => id(row.parkingLotId)) } }); return result.deletedCount; },
};

async function legacyVehicles() {
  const [vehicles, accounts] = await Promise.all([MongoVehicle.find({}).lean(), rawAccounts()]);
  const byCode = new Map(accounts.map(account => [account.userCode, account]));
  return vehicles.map(vehicle => ({ vehicleId: numberOrString(vehicle.legacyVehicleId || vehicle._id), userId: numberOrString(byCode.get(vehicle.userCode)?.legacy?.userId), license_plate: vehicle.licensePlate, licensePlate: vehicle.licensePlate, model: vehicle.modelCode, manufacture: vehicle.brand, color: vehicle.color, status: vehicle.status, createdAt: vehicle.createdAt, updatedAt: vehicle.updatedAt, User: byCode.get(vehicle.userCode) ? { userId: numberOrString(byCode.get(vehicle.userCode).legacy?.userId), userCode: vehicle.userCode } : null }));
}
const Vehicle = {
  async findAll(options = {}) { return (await legacyVehicles()).filter(row => matches(row, options.where)).map(row => decorate(row)); },
  async findOne(options = {}) { return (await this.findAll(options))[0] || null; },
  async destroy(options = {}) { const rows = await this.findAll(options); const result = await MongoVehicle.deleteMany({ legacyVehicleId: { $in: rows.map(row => id(row.vehicleId)) } }); return result.deletedCount; },
};

async function legacySessions() {
  const [sessions, vehicles, allLots] = await Promise.all([ParkingSession.find({}).lean(), legacyVehicles(), lots()]);
  return sessions.map(session => {
    const vehicle = vehicles.find(item => String(item.licensePlate).toLowerCase() === String(session.licensePlate).toLowerCase());
    const lot = allLots.find(item => item.code === session.parkingLotCode);
    return { id: numberOrString(session._id), vehicleId: vehicle?.vehicleId, parkingLotId: numberOrString(lot?.legacyParkingLotId), price: session.cost, createdAt: session.enteredAt, updatedAt: session.exitedAt || session.updatedAt, Vehicle: vehicle || null, ParkingLot: lot ? legacyLot(lot) : null };
  });
}
const ParkingLot_Vehicle = {
  async findAll(options = {}) { let rows = (await legacySessions()).filter(row => matches(row, options.where)); if (options.order?.[0]?.[1] === 'DESC') rows.sort((a,b) => new Date(b[options.order[0][0]]) - new Date(a[options.order[0][0]])); return rows.map(row => decorate(row)); },
  async findOne(options = {}) { return (await this.findAll(options))[0] || null; },
  async create(values) { const vehicles = await legacyVehicles(); const vehicle = vehicles.find(item => String(item.vehicleId) === String(values.vehicleId)); const allLots = await lots(); const lot = allLots.find(item => String(item.legacyParkingLotId) === String(values.parkingLotId)); const row = await ParkingSession.create({ migrationKey: `runtime:${new mongoose.Types.ObjectId()}`, userCode: vehicle?.User?.userCode, licensePlate: vehicle?.licensePlate || 'unknown', parkingLotCode: lot?.code, enteredAt: new Date(), status: 'IN', cost: values.price || 0 }); return decorate((await legacySessions()).find(item => String(item.id) === String(row._id))); },
  async update(values, options = {}) { const rows = await this.findAll(options); for (const row of rows) await ParkingSession.updateOne({ _id: row.id }, { $set: { ...(values.price != null && { cost: values.price }), ...(values.updatedAt && { exitedAt: values.updatedAt, status: 'OUT' }) } }); return [rows.length]; },
};

const Group = {
  async findAll(options = {}) { return (await policies()).map(policy => ({ id: numberOrString(policy.legacyGroupId), name: policy.role, description: policy.description, Roles: (policy.roles || []).map(role => ({ id: numberOrString(role.legacyRoleId), url: role.url, description: role.description })) })).filter(row => matches(row, options.where)).map(row => decorate(row)); },
  async findOne(options = {}) { return (await this.findAll(options))[0] || null; },
};
const Role = {
  async findAll(options = {}) {
    const embedded = (await policies()).flatMap(policy => policy.roles || []);
    const catalog = await mongoose.connection.collection('accessRoles').find({}).toArray();
    const unique = new Map([...embedded, ...catalog].map(role => [role.url, role]));
    let rows = [...unique.values()].map(role => ({ id: numberOrString(role.legacyRoleId || role.id), url: role.url, description: role.description }));
    rows = rows.filter(row => matches(row, options.where));
    if (options.order?.[0]?.[1] === 'DESC') rows.sort((a,b) => Number(b.id || 0) - Number(a.id || 0));
    return rows.map(row => decorate(row, { destroy: async () => {
      await mongoose.connection.collection('accessRoles').deleteMany({ url: row.url });
      await AccessPolicy.updateMany({}, { $pull: { roles: { url: row.url }, permissions: row.url } });
      return true;
    }}));
  },
  async findOne(options = {}) { return (await this.findAll(options))[0] || null; },
  async bulkCreate(items = []) {
    const current = await this.findAll();
    let next = Math.max(0, ...current.map(role => Number(role.id || 0)));
    const docs = items.filter(item => item.url).map(item => ({ legacyRoleId: id(item.id || ++next), url: item.url, description: item.description || '' }));
    if (docs.length) await mongoose.connection.collection('accessRoles').bulkWrite(docs.map(doc => ({ updateOne: { filter: { url: doc.url }, update: { $set: doc }, upsert: true } })));
    return docs.map(decorate);
  },
};
const Group_Role = {
  async destroy(options = {}) {
    const policy = await AccessPolicy.findOne({ legacyGroupId: id(options.where?.groupId) });
    if (!policy) return 0;
    policy.roles = []; policy.permissions = []; await policy.save(); return 1;
  },
  async bulkCreate(items = []) {
    const allRoles = await Role.findAll();
    for (const item of items) {
      const role = allRoles.find(candidate => String(candidate.id) === String(item.roleId));
      if (!role) continue;
      await AccessPolicy.updateOne({ legacyGroupId: id(item.groupId) }, { $addToSet: { roles: { legacyRoleId: id(role.id), url: role.url, description: role.description || '' }, permissions: role.url } });
    }
    return items;
  },
};

const transaction = async () => ({ commit: async () => {}, rollback: async () => {} });
module.exports = {
  User, UserAccount, Ewallet, ParkingLot, Vehicle, ParkingLot_Vehicle, Group, Role, Group_Role,
  Sequelize: require('sequelize'),
  sequelize: { transaction, col: name => name },
};
