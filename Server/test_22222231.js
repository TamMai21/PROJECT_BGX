import mongoose from 'mongoose';
import db from './src/data/index';
import { updateEwalletUser } from './src/services/userServices';
import accountServices from './src/services/advanceServices/accountServices';

async function main() {
  const uri = process.env.MONGO_URI || 'mongodb://root:password12345@localhost:27018/DatabaseParking2?authSource=admin';
  await mongoose.connect(uri);

  console.log('--- Account info for 22222231 ---');
  const accInfo = await accountServices.handleRefreshAccount({ valueLogin: '22222231' });
  console.log('accInfo.DT.userData:', accInfo?.DT?.userData);

  const ewalletId = accInfo?.DT?.userData?.ewalletId || '22222231';
  console.log('Detected ewalletId:', ewalletId);

  console.log('--- Executing updateEwalletUser ---');
  const res = await updateEwalletUser({ userEwalletId: ewalletId, amount: 100000 });
  console.log('updateEwalletUser res:', res);

  const accInfoAfter = await accountServices.handleRefreshAccount({ valueLogin: '22222231' });
  console.log('Balance after:', accInfoAfter?.DT?.userData?.balance);

  process.exit(0);
}

main().catch(console.error);
