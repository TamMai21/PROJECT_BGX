const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');

const uri = process.env.DBADMIN || 'mongodb://root:password12345@127.0.0.1:27018/DatabaseParking2?authSource=admin';
const backupDir = path.join(__dirname, '..', 'backup');

async function restoreHistory() {
  console.log('=== BẮT ĐẦU KHÔI PHỤC DỮ LIỆU LỊCH SỬ RA VÀO TỪ BẢN SAO LƯU ===\n');

  const backupHistoryPath = path.join(backupDir, 'historyInOut_backup.json');
  const backupSessionsPath = path.join(backupDir, 'parkingSessions_backup.json');

  if (!fs.existsSync(backupHistoryPath)) {
    console.error(`❌ Không tìm thấy file backup: ${backupHistoryPath}`);
    process.exit(1);
  }

  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  // 1. Khôi phục historyInOut
  const historyRaw = fs.readFileSync(backupHistoryPath, 'utf-8');
  const historyDocs = JSON.parse(historyRaw);

  if (Array.isArray(historyDocs) && historyDocs.length > 0) {
    // Chuyển lại _id thành ObjectId và các trường ngày tháng thành Date
    const formattedDocs = historyDocs.map(doc => {
      const copy = { ...doc };
      if (copy._id && typeof copy._id === 'string') {
        copy._id = new mongoose.Types.ObjectId(copy._id);
      }
      if (copy.createdAt) copy.createdAt = new Date(copy.createdAt);
      if (copy.updatedAt) copy.updatedAt = new Date(copy.updatedAt);
      if (Array.isArray(copy.detailInOut)) {
        copy.detailInOut = copy.detailInOut.map(d => ({
          ...d,
          timeIn: d.timeIn ? new Date(d.timeIn) : new Date(),
          timeOut: d.timeOut ? new Date(d.timeOut) : null
        }));
      }
      return copy;
    });

    await db.collection('historyInOut').deleteMany({});
    const resH = await db.collection('historyInOut').insertMany(formattedDocs);
    console.log(`✅ Đã khôi phục thành công ${resH.insertedCount} documents vào collection historyInOut.`);
  }

  // 2. Khôi phục parkingSessions (nếu có)
  if (fs.existsSync(backupSessionsPath)) {
    const sessionsRaw = fs.readFileSync(backupSessionsPath, 'utf-8');
    const sessionDocs = JSON.parse(sessionsRaw);
    if (Array.isArray(sessionDocs) && sessionDocs.length > 0) {
      const formattedSessions = sessionDocs.map(doc => {
        const copy = { ...doc };
        if (copy._id && typeof copy._id === 'string') {
          copy._id = new mongoose.Types.ObjectId(copy._id);
        }
        if (copy.enteredAt) copy.enteredAt = new Date(copy.enteredAt);
        if (copy.exitedAt) copy.exitedAt = new Date(copy.exitedAt);
        if (copy.createdAt) copy.createdAt = new Date(copy.createdAt);
        if (copy.updatedAt) copy.updatedAt = new Date(copy.updatedAt);
        return copy;
      });

      await db.collection('parkingSessions').deleteMany({});
      const resS = await db.collection('parkingSessions').insertMany(formattedSessions);
      console.log(`✅ Đã khôi phục thành công ${resS.insertedCount} documents vào collection parkingSessions.`);
    }
  }

  await mongoose.disconnect();
  console.log('\n🎉 Hoàn tất khôi phục dữ liệu lịch sử!');
}

restoreHistory().catch(console.error);

