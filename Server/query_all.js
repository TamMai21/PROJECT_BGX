const mongoose = require('mongoose');
const fs = require('fs');

async function main() {
  const uri = 'mongodb://root:password12345@localhost:27018/DatabaseParking2?authSource=admin';
  await mongoose.connect(uri);
  const Account = mongoose.connection.collection('accounts');
  const accounts = await Account.find({}).toArray();
  const summary = accounts.map(a => ({
    _id: a._id,
    userCode: a.userCode,
    rfidCard: a.rfidCard,
    legacyUserAccountCode: a.legacy?.userAccountCode,
    legacyUserId: a.legacy?.userId
  }));
  fs.writeFileSync('accounts_dump.json', JSON.stringify(summary, null, 2));

  const UserDetail = mongoose.connection.collection('userdetails');
  const uds = await UserDetail.find({}).toArray();
  const udSummary = uds.map(u => ({
    _id: u._id,
    userCode: u.userCode,
    rfidCard: u.rfidCard,
    name: u.name
  }));
  fs.writeFileSync('userdetails_dump.json', JSON.stringify(udSummary, null, 2));

  console.log('Dumped accounts to accounts_dump.json and userdetails_dump.json');
  process.exit(0);
}

main().catch(console.error);
