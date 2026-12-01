const mongoose = require('mongoose');
const fs = require('fs');
const path = require('path');
const redis = require('../src/config/parkingEvidenceRedis');

const uri = process.env.DBADMIN || 'mongodb://root:password12345@127.0.0.1:27018/DatabaseParking2?authSource=admin';
const backupDir = path.join(__dirname, '..', 'backup');

async function backupAndClearHistory() {
  console.log('=== BẮT ĐẦU SAO LƯU & XÓA SẠCH DỮ LIỆU LỊCH SỬ RA VÀO ===\n');

  // 1. Tạo thư mục backup nếu chưa có
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
  }

  // 2. Kết nối MongoDB
  await mongoose.connect(uri);
  const db = mongoose.connection.db;

  // 3. Sao lưu historyInOut
  const historyDocs = await db.collection('historyInOut').find({}).toArray();
  const backupHistoryPath = path.join(backupDir, 'historyInOut_backup.json');
  fs.writeFileSync(backupHistoryPath, JSON.stringify(historyDocs, null, 2), 'utf-8');
  console.log(`✅ [1/5] Đã sao lưu ${historyDocs.length} bản ghi historyInOut vào:\n    ${backupHistoryPath}`);

  // 4. Sao lưu parkingSessions (nếu có)
  const sessionDocs = await db.collection('parkingSessions').find({}).toArray();
  const backupSessionsPath = path.join(backupDir, 'parkingSessions_backup.json');
  fs.writeFileSync(backupSessionsPath, JSON.stringify(sessionDocs, null, 2), 'utf-8');
  console.log(`✅ [2/5] Đã sao lưu ${sessionDocs.length} bản ghi parkingSessions vào:\n    ${backupSessionsPath}`);

  // 5. Xóa sạch collections lịch sử trong MongoDB
  const delHistory = await db.collection('historyInOut').deleteMany({});
  const delSessions = await db.collection('parkingSessions').deleteMany({});
  console.log(`🗑️  [3/5] Đã xóa toàn bộ MongoDB:`);
  console.log(`    - historyInOut: ${delHistory.deletedCount} documents đã xóa.`);
  console.log(`    - parkingSessions: ${delSessions.deletedCount} documents đã xóa.`);

  // 6. Xóa các active session tạm trong Redis để tránh báo "Đã tồn tại xe trong bãi" khi test lại
  try {
    const client = await redis.getParkingEvidenceRedis();
    const redisKeys = await client.keys('bgx:*');
    const resultKeys = await client.keys('result:*');
    const allKeys = [...redisKeys, ...resultKeys];
    if (allKeys.length > 0) {
      await client.del(allKeys);
      console.log(`🧹 [4/5] Đã dọn sạch ${allKeys.length} active sessions trong Redis cache.`);
    } else {
      console.log(`🧹 [4/5] Redis cache sạch sẽ, không có active session tồn đọng.`);
    }
    await client.quit();
  } catch (err) {
    console.log('⚠️ [4/5] Lỗi dọn Redis (bỏ qua):', err.message);
  }

  // 7. Cập nhật lại số xe trong các bãi về 0 và số chỗ trống bằng capacity
  const lots = await db.collection('parkingLots').find({}).toArray();
  for (const lot of lots) {
    await db.collection('parkingLots').updateOne(
      { _id: lot._id },
      {
        $set: {
          currentVehicles: 0,
          availableSpots: lot.capacity || 500,
          updatedAt: new Date()
        }
      }
    );
  }
  console.log(`🅿️  [5/5] Đã reset trạng thái ${lots.length} bãi xe về: Số xe = 0, Chỗ trống = Toàn bộ sức chứa.`);

  await mongoose.disconnect();
  console.log('\n=============================================================');
  console.log('🎉 HOÀN TẤT! Toàn bộ lịch sử xe ra vào đã được dọn sạch.');
  console.log('👉 Bây giờ bạn có thể test quẹt thẻ và nhập thủ công xe vào/ra mới 100%.');
  console.log('👉 Khi muốn khôi phục lại dữ liệu cũ, chỉ cần chạy script:');
  console.log('   node Server/scripts/restore_history.js');
  console.log('=============================================================');
}

backupAndClearHistory().catch(console.error);

