import mongoose from 'mongoose';
import { HistoryTransaction } from './src/modelsMongo/HistoryTransaction';
import db from './src/data/index';

async function main() {
  const uri = process.env.MONGO_URI || 'mongodb://root:password12345@localhost:27018/DatabaseParking2?authSource=admin';
  await mongoose.connect(uri);

  const wallet = await db.Ewallet.findOne({ where: { ewalletId: "112" } });
  console.log('Wallet 112 Current Balance in DB:', wallet.balance);

  const tx = await HistoryTransaction.find({}).lean();
  console.log('HistoryTransaction records:', JSON.stringify(tx, null, 2));

  process.exit(0);
}

main().catch(console.error);
