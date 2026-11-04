const mongoose = require('mongoose');
const uri = 'mongodb://root:password12345@127.0.0.1:27018/DatabaseParking2?authSource=admin';

async function syncRfid() {
  await mongoose.connect(uri);
  const db = mongoose.connection.db;
  const accounts = await db.collection('accounts').find({ rfidCard: { $exists: true, $ne: null } }).toArray();
  console.log('Found accounts with rfidCard:', accounts.length);
  for (const acc of accounts) {
    if (acc.userCode && acc.rfidCard) {
      await db.collection('userDetail').updateOne(
        { userCode: acc.userCode },
        { $set: { rfidCard: acc.rfidCard } }
      );
      console.log('Updated userDetail for', acc.userCode, '-> RFID:', acc.rfidCard);
    }
  }
  process.exit(0);
}

syncRfid().catch(err => {
  console.error(err);
  process.exit(1);
});
