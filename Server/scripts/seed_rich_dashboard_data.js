/**
 * Seed Rich Realtime Dashboard & Vehicle History Data
 * Dành cho:
 * - Admin Dashboard (KPI 4 thẻ, Biểu đồ tuần/tháng, Bảng hoạt động thời gian thực, 9 khu vực đỗ xe)
 * - Scanner Employee History (Hình 4.3: Mã thẻ, Biển số, Vào/Ra, Đối soát thành công / Cảnh báo nghi vấn)
 */

const mongoose = require('mongoose');

const MONGO_URI = process.env.DBADMIN || 'mongodb://root:password12345@127.0.0.1:27018/DatabaseParking2?authSource=admin';

async function seedData() {
  console.log('Connecting to MongoDB at:', MONGO_URI);
  await mongoose.connect(MONGO_URI);
  const db = mongoose.connection.db;

  const now = new Date();

  console.log('=== 1. Cập nhật sức chứa & số xe đang đỗ thực tế cho 9 khu vực đỗ xe ===');
  const parkingLotsData = [
    { code: 'T', name: 'Bãi xe sân thượng', capacity: 2002, occupied: 142, description: 'Bãi xe sân thượng tòa nhà trung tâm' },
    { code: 'VL', name: 'Bãi xe nhà V (bên trái)', capacity: 495, occupied: 78, description: 'Bãi xe máy sinh viên nhà V' },
    { code: 'VR', name: 'Bãi xe nhà V (bên phải)', capacity: 498, occupied: 65, description: 'Bãi xe ô tô & cán bộ nhà V' },
    { code: 'GL', name: 'Bãi xe trung tâm (bên trái)', capacity: 500, occupied: 82, description: 'Bãi xe tầng trệt khu G' },
    { code: 'GR', name: 'Bãi xe trung tâm (bên phải)', capacity: 500, occupied: 64, description: 'Bãi xe khuôn viên khu G' },
    { code: 'BL', name: 'Bãi xe dưới hầm trung tâm (bên trái)', capacity: 500, occupied: 95, description: 'Bãi xe hầm B1 trung tâm' },
    { code: 'BR', name: 'Bãi xe dưới hầm trung tâm (bên phải)', capacity: 500, occupied: 71, description: 'Bãi xe hầm B2 trung tâm' },
    { code: 'G1L', name: 'Bãi xe trên hầm trung tâm (bên trái)', capacity: 500, occupied: 53, description: 'Bãi xe nổi tầng 1 bên trái' },
    { code: 'G1R', name: 'Bãi xe trên hầm trung tâm (bên phải)', capacity: 500, occupied: 49, description: 'Bãi xe nổi tầng 1 bên phải' },
  ];

  for (const lot of parkingLotsData) {
    const available = lot.capacity - lot.occupied;
    await db.collection('parkingLots').updateOne(
      { code: lot.code },
      {
        $set: {
          code: lot.code,
          name: lot.name,
          capacity: lot.capacity,
          currentVehicles: lot.occupied,
          availableSpots: available,
          description: lot.description,
          status: 'OPEN',
          updatedAt: now
        }
      },
      { upsert: true }
    );
    console.log(`Updated Lot ${lot.code}: cap=${lot.capacity}, occupied=${lot.occupied}, avail=${available}`);
  }

  console.log('\n=== 2. Cập nhật phương tiện đăng ký của người dùng (UserDetail.vehicles) ===');
  const userVehiclesMap = {
    '22222231': [
      {
        plate: '59T1-461.01',
        licensePlate: '59T1-461.01',
        type: 'Xe máy',
        vehicleType: 'Xe máy',
        brand: 'Honda',
        model: 'Air Blade 160',
        color: 'Xanh Đen',
        status: 'active',
        rfidCard: 'F464DE00',
        ownerName: 'Nguyễn Văn Kha'
      },
      {
        plate: '51F-069.48',
        licensePlate: '51F-069.48',
        type: 'Xe máy',
        vehicleType: 'Xe máy',
        brand: 'Honda',
        model: 'SH 150i ABS',
        color: 'Trắng',
        status: 'active',
        rfidCard: 'F464DE00',
        ownerName: 'Nguyễn Văn Kha'
      },
      {
        plate: '86B3-999.99',
        licensePlate: '86B3-999.99',
        type: 'Xe máy',
        vehicleType: 'Xe máy',
        brand: 'Honda',
        model: 'SH 150i',
        color: 'Đen nhám',
        status: 'active',
        rfidCard: 'F464DE00',
        ownerName: 'Nguyễn Văn Kha'
      }
    ],
    '21212121': [
      {
        plate: '59B2-987.65',
        licensePlate: '59B2-987.65',
        type: 'Xe máy',
        vehicleType: 'Xe máy',
        brand: 'Yamaha',
        model: 'Exciter 155 VVA',
        color: 'Xanh GP',
        status: 'active',
        rfidCard: '21212121',
        ownerName: 'Lê Hoàng Nam'
      },
      {
        plate: '51H-892.12',
        licensePlate: '51H-892.12',
        type: 'Ô tô',
        vehicleType: 'Ô tô',
        brand: 'Mazda',
        model: 'CX-5 2.0 Premium',
        color: 'Đỏ Pha Lê',
        status: 'active',
        rfidCard: '21212121',
        ownerName: 'Lê Hoàng Nam'
      }
    ],
    '20000000': [
      {
        plate: '50N1-888.22',
        licensePlate: '50N1-888.22',
        type: 'Xe máy',
        vehicleType: 'Xe máy',
        brand: 'Honda',
        model: 'Vision 110',
        color: 'Trắng Ngọc Trai',
        status: 'active',
        rfidCard: '20000000',
        ownerName: 'Trần Thị Thu'
      }
    ],
    '5D54C101': [
      {
        plate: '72F1-952.31',
        licensePlate: '72F1-952.31',
        type: 'Xe máy',
        vehicleType: 'Xe máy',
        brand: 'Honda',
        model: 'Winner X 150',
        color: 'Đỏ Đen',
        status: 'active',
        rfidCard: '5D54C101',
        ownerName: 'Vũ Hoàng Quân'
      }
    ],
    '35A1EE73': [
      {
        plate: '60B3-445.67',
        licensePlate: '60B3-445.67',
        type: 'Xe máy',
        vehicleType: 'Xe máy',
        brand: 'Yamaha',
        model: 'Grande Hybrid',
        color: 'Xanh Pastel',
        status: 'active',
        rfidCard: '35A1EE73',
        ownerName: 'Phạm Phương Thảo'
      }
    ],
    '95727773': [
      {
        plate: '30F-123.45',
        licensePlate: '30F-123.45',
        type: 'Ô tô',
        vehicleType: 'Ô tô',
        brand: 'Toyota',
        model: 'Camry 2.5Q',
        color: 'Đen Ánh Kim',
        status: 'active',
        rfidCard: '95727773',
        ownerName: 'Đặng Quốc Huy'
      }
    ],
    '3B64F2D4': [
      {
        plate: '67L2-789.01',
        licensePlate: '67L2-789.01',
        type: 'Xe máy',
        vehicleType: 'Xe máy',
        brand: 'VinFast',
        model: 'Feliz S',
        color: 'Xám Bạc',
        status: 'active',
        rfidCard: '3B64F2D4',
        ownerName: 'Ngô Thanh Tùng'
      }
    ]
  };

  for (const [userCode, vehicles] of Object.entries(userVehiclesMap)) {
    await db.collection('userDetail').updateOne(
      { userCode },
      { $set: { vehicles: vehicles, updatedAt: now } },
      { upsert: false }
    );
  }
  console.log('Updated registered vehicles for 7 users.');

  console.log('\n=== 3. Cập nhật gói dịch vụ thành viên có doanh thu (activePackage) ===');
  await db.collection('userDetail').updateOne(
    { userCode: '22222231' },
    {
      $set: {
        activePackage: {
          packageId: 'standard_30d',
          packageName: 'GÓI TIẾT KIỆM (30 NGÀY)',
          price: 120000,
          status: 'ACTIVE',
          registeredAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 3),
          expiresAt: new Date(now.getFullYear(), now.getMonth() + 1, now.getDate())
        }
      }
    }
  );

  await db.collection('userDetail').updateOne(
    { userCode: '21212121' },
    {
      $set: {
        activePackage: {
          packageId: 'vip_90d',
          packageName: 'Gói Cán Bộ / Giảng Viên (90 Ngày)',
          price: 450000,
          status: 'ACTIVE',
          registeredAt: new Date(now.getFullYear(), now.getMonth(), now.getDate() - 12),
          expiresAt: new Date(now.getFullYear(), now.getMonth() + 3, now.getDate())
        }
      }
    }
  );

  console.log('\n=== 4. Tạo bộ dữ liệu nhật ký xe ra vào phong phú (historyInOut) ===');
  // Dọn dẹp các bản ghi giả lập trước đó do script tạo để không bị trùng lặp
  await db.collection('historyInOut').deleteMany({ isSeededRecord: true });

  const sampleRecords = [
    // --- CA HÔM NAY (BÃI T - SÂN THƯỢNG) ---
    {
      userCode: '22222231',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 15, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11, 45, 0),
        type: 'OUT',
        vehicle: { plate: '59T1-461.01', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: 'GÓI TIẾT KIỆM (30 NGÀY)',
        rfidCard: 'F464DE00',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công: Thẻ và biển số trùng khớp 100%'
      }
    },
    {
      userCode: '22222231',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 20, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 10, 0),
        type: 'OUT',
        vehicle: { plate: '51F-069.48', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: 'GÓI TIẾT KIỆM (30 NGÀY)',
        rfidCard: 'F464DE00',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công: Thẻ và biển số hợp lệ'
      }
    },
    {
      userCode: 'GUEST_KHACH_VANGLAI',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 30, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 25, 0),
        type: 'OUT',
        vehicle: { plate: '68D1-234.56', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Tiền mặt / QR',
        packageName: null,
        rfidCard: 'Thẻ vãng lai',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công: Khách vãng lai thanh toán tiền mặt'
      }
    },
    {
      userCode: 'GUEST_KHACH_VANGLAI',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 0, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 40, 0),
        type: 'OUT',
        vehicle: { plate: '59P2-334.88', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Tiền mặt / QR',
        packageName: null,
        rfidCard: 'Thẻ vãng lai',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    {
      userCode: 'GUEST_KHACH_VANGLAI',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 9, 15, 0),
        timeOut: null, // Đang trong bãi
        type: 'IN',
        vehicle: { plate: '60F2-123.99', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Tiền mặt / QR',
        packageName: null,
        rfidCard: 'Thẻ vãng lai',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công: Xe đang trong bãi'
      }
    },
    {
      userCode: '20000000',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 45, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11, 30, 0),
        type: 'OUT',
        vehicle: { plate: '50N1-888.22', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '20000000',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    {
      // 1 lượt cảnh báo nghi vấn để test bộ lọc cảnh báo
      userCode: 'GUEST_KHACH_VANGLAI',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 0, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 15, 0),
        type: 'OUT',
        vehicle: { plate: '51F-999.01', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Tiền mặt / QR',
        packageName: null,
        rfidCard: 'Thẻ vãng lai',
        verificationStatus: 'WARNING',
        verificationNote: 'Cảnh báo nghi vấn: Biển số lúc ra lệch ký tự so với ảnh chụp lúc vào, nhân viên đã kiểm tra đối chiếu CMND/CCCD'
      }
    },
    {
      userCode: '22222231',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 10, 30, 0),
        timeOut: null, // Đang gửi
        type: 'IN',
        vehicle: { plate: '86B3-999.99', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: 'GÓI TIẾT KIỆM (30 NGÀY)',
        rfidCard: 'F464DE00',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công: Phương tiện đang đỗ trong ca trực'
      }
    },

    // --- CÁC BÃI XE KHÁC (VL, VR, GL, GR, BL, BR, G1L, G1R) ---
    {
      userCode: '5D54C101',
      stationId: 'VL',
      detail: {
        parkingLotName: 'Bãi xe nhà V (bên trái)',
        stationary: 'VL',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 50, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11, 55, 0),
        type: 'OUT',
        vehicle: { plate: '72F1-952.31', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '5D54C101',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    {
      userCode: '35A1EE73',
      stationId: 'GL',
      detail: {
        parkingLotName: 'Bãi xe trung tâm (bên trái)',
        stationary: 'GL',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 10, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0),
        type: 'OUT',
        vehicle: { plate: '60B3-445.67', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '35A1EE73',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    {
      userCode: '95727773',
      stationId: 'VR',
      detail: {
        parkingLotName: 'Bãi xe nhà V (bên phải)',
        stationary: 'VR',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 7, 30, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 30, 0),
        type: 'OUT',
        vehicle: { plate: '30F-123.45', type: 'Ô tô' },
        cost: 20000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '95727773',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    {
      userCode: '21212121',
      stationId: 'VR',
      detail: {
        parkingLotName: 'Bãi xe nhà V (bên phải)',
        stationary: 'VR',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 0, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 45, 0),
        type: 'OUT',
        vehicle: { plate: '51H-892.12', type: 'Ô tô' },
        cost: 20000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: 'Gói Cán Bộ / Giảng Viên (90 Ngày)',
        rfidCard: '21212121',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công: Thẻ giảng viên hợp lệ'
      }
    },
    {
      userCode: '3B64F2D4',
      stationId: 'BL',
      detail: {
        parkingLotName: 'Bãi xe dưới hầm trung tâm (bên trái)',
        stationary: 'BL',
        timeIn: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 8, 30, 0),
        timeOut: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 11, 40, 0),
        type: 'OUT',
        vehicle: { plate: '67L2-789.01', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '3B64F2D4',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },

    // --- DỮ LIỆU CÁC NGÀY TRƯỚC (CHO BIỂU ĐỒ TUẦN & THÁNG) ---
    // 1 ngày trước
    {
      userCode: 'F464DE00',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getTime() - 1 * 86400000 + 7 * 3600000),
        timeOut: new Date(now.getTime() - 1 * 86400000 + 11 * 3600000),
        type: 'OUT',
        vehicle: { plate: '59T1-461.01', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: 'F464DE00',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    {
      userCode: 'GUEST_KHACH_VANGLAI',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getTime() - 1 * 86400000 + 13 * 3600000),
        timeOut: new Date(now.getTime() - 1 * 86400000 + 17 * 3600000),
        type: 'OUT',
        vehicle: { plate: '84E1-332.11', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Tiền mặt / QR',
        packageName: null,
        rfidCard: 'Thẻ vãng lai',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    // 2 ngày trước
    {
      userCode: 'F464DE00',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getTime() - 2 * 86400000 + 7 * 3600000),
        timeOut: new Date(now.getTime() - 2 * 86400000 + 16 * 3600000),
        type: 'OUT',
        vehicle: { plate: '51F-069.48', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: 'F464DE00',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    {
      userCode: 'GUEST_KHACH_VANGLAI',
      stationId: 'VR',
      detail: {
        parkingLotName: 'Bãi xe nhà V (bên phải)',
        stationary: 'VR',
        timeIn: new Date(now.getTime() - 2 * 86400000 + 9 * 3600000),
        timeOut: new Date(now.getTime() - 2 * 86400000 + 14 * 3600000),
        type: 'OUT',
        vehicle: { plate: '51H-892.12', type: 'Ô tô' },
        cost: 20000,
        paymentMethod: 'Tiền mặt / QR',
        packageName: null,
        rfidCard: 'Thẻ vãng lai',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    // 3 ngày trước
    {
      userCode: '21212121',
      stationId: 'GL',
      detail: {
        parkingLotName: 'Bãi xe trung tâm (bên trái)',
        stationary: 'GL',
        timeIn: new Date(now.getTime() - 3 * 86400000 + 8 * 3600000),
        timeOut: new Date(now.getTime() - 3 * 86400000 + 12 * 3600000),
        type: 'OUT',
        vehicle: { plate: '59B2-987.65', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '21212121',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    // 4 ngày trước
    {
      userCode: '20000000',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getTime() - 4 * 86400000 + 7 * 3600000),
        timeOut: new Date(now.getTime() - 4 * 86400000 + 11 * 3600000),
        type: 'OUT',
        vehicle: { plate: '50N1-888.22', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '20000000',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    // 5 ngày trước
    {
      userCode: '5D54C101',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getTime() - 5 * 86400000 + 8 * 3600000),
        timeOut: new Date(now.getTime() - 5 * 86400000 + 17 * 3600000),
        type: 'OUT',
        vehicle: { plate: '72F1-952.31', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '5D54C101',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    // 6 ngày trước
    {
      userCode: '35A1EE73',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(now.getTime() - 6 * 86400000 + 7 * 3600000),
        timeOut: new Date(now.getTime() - 6 * 86400000 + 11 * 3600000),
        type: 'OUT',
        vehicle: { plate: '60B3-445.67', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '35A1EE73',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },

    // --- CÁC THÁNG TRƯỚC (DÀNH CHO BIỂU ĐỒ THEO THÁNG) ---
    // Tháng 10
    {
      userCode: 'F464DE00',
      stationId: 'T',
      detail: {
        parkingLotName: 'Bãi xe sân thượng',
        stationary: 'T',
        timeIn: new Date(2026, 9, 20, 8, 0, 0),
        timeOut: new Date(2026, 9, 20, 16, 30, 0),
        type: 'OUT',
        vehicle: { plate: '59T1-461.01', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: 'F464DE00',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    {
      userCode: 'GUEST_KHACH_VANGLAI',
      stationId: 'VR',
      detail: {
        parkingLotName: 'Bãi xe nhà V (bên phải)',
        stationary: 'VR',
        timeIn: new Date(2026, 9, 15, 9, 0, 0),
        timeOut: new Date(2026, 9, 15, 17, 0, 0),
        type: 'OUT',
        vehicle: { plate: '51H-892.12', type: 'Ô tô' },
        cost: 20000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: 'Thẻ vãng lai',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    // Tháng 9
    {
      userCode: 'F464DE00',
      stationId: 'VL',
      detail: {
        parkingLotName: 'Bãi xe nhà V',
        stationary: 'VL',
        timeIn: new Date(2026, 8, 15, 8, 0, 0),
        timeOut: new Date(2026, 8, 15, 17, 0, 0),
        type: 'OUT',
        vehicle: { plate: '59T1-461.01', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: 'F464DE00',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    // Tháng 8
    {
      userCode: 'GUEST_KHACH_VANGLAI',
      stationId: 'VR',
      detail: {
        parkingLotName: 'Bãi xe nhà V (bên phải)',
        stationary: 'VR',
        timeIn: new Date(2026, 7, 10, 9, 0, 0),
        timeOut: new Date(2026, 7, 10, 16, 0, 0),
        type: 'OUT',
        vehicle: { plate: '51H-892.12', type: 'Ô tô' },
        cost: 20000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: 'Thẻ vãng lai',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    // Tháng 7
    {
      userCode: '35A1EE73',
      stationId: 'GL',
      detail: {
        parkingLotName: 'Bãi xe trung tâm',
        stationary: 'GL',
        timeIn: new Date(2026, 6, 25, 8, 0, 0),
        timeOut: new Date(2026, 6, 25, 12, 0, 0),
        type: 'OUT',
        vehicle: { plate: '60B3-445.67', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '35A1EE73',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    },
    // Tháng 6
    {
      userCode: '5D54C101',
      stationId: 'BL',
      detail: {
        parkingLotName: 'Bãi xe hầm trung tâm',
        stationary: 'BL',
        timeIn: new Date(2026, 5, 18, 9, 0, 0),
        timeOut: new Date(2026, 5, 18, 17, 0, 0),
        type: 'OUT',
        vehicle: { plate: '72F1-952.31', type: 'Xe máy' },
        cost: 4000,
        paymentMethod: 'Ví điện tử SmartPark',
        packageName: null,
        rfidCard: '5D54C101',
        verificationStatus: 'SUCCESS',
        verificationNote: 'Đối soát thành công'
      }
    }
  ];

  // Nhóm các bản ghi theo userCode và stationId để đảm bảo đúng thiết kế chuẩn: 1 document cho mỗi (userCode, stationId)
  const groupedRecords = {};
  for (const item of sampleRecords) {
    const key = `${item.userCode}__${item.stationId}`;
    if (!groupedRecords[key]) {
      groupedRecords[key] = {
        userCode: item.userCode,
        stationId: item.stationId,
        detailInOut: [],
        createdAt: item.detail.timeIn,
        updatedAt: item.detail.timeOut || item.detail.timeIn,
        isSeededRecord: true
      };
    }
    groupedRecords[key].detailInOut.push(item.detail);
    if (new Date(item.detail.timeIn) < new Date(groupedRecords[key].createdAt)) {
      groupedRecords[key].createdAt = item.detail.timeIn;
    }
    const itemOut = item.detail.timeOut || item.detail.timeIn;
    if (new Date(itemOut) > new Date(groupedRecords[key].updatedAt)) {
      groupedRecords[key].updatedAt = itemOut;
    }
  }

  for (const group of Object.values(groupedRecords)) {
    const existing = await db.collection('historyInOut').findOne({
      userCode: group.userCode,
      stationId: group.stationId
    });

    if (existing) {
      const existingDetails = existing.detailInOut || [];
      const seen = new Set(existingDetails.map(d => `${(d.vehicle?.plate || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}_${d.timeIn ? new Date(d.timeIn).toISOString() : ''}`));
      const toAdd = group.detailInOut.filter(d => !seen.has(`${(d.vehicle?.plate || '').replace(/[^a-zA-Z0-9]/g, '').toLowerCase()}_${d.timeIn ? new Date(d.timeIn).toISOString() : ''}`));

      if (toAdd.length > 0) {
        await db.collection('historyInOut').updateOne(
          { _id: existing._id },
          {
            $push: { detailInOut: { $each: toAdd } },
            $set: { updatedAt: group.updatedAt }
          }
        );
      }
    } else {
      await db.collection('historyInOut').insertOne(group);
    }
  }
  console.log(`Successfully seeded ${sampleRecords.length} rich history & transaction records!`);

  const finalLots = await db.collection('parkingLots').find({}).toArray();
  const totalOccupied = finalLots.reduce((sum, l) => sum + (l.currentVehicles || 0), 0);
  const totalCap = finalLots.reduce((sum, l) => sum + (l.capacity || 0), 0);
  console.log(`\nDONE! Total Capacity: ${totalCap}, Total Occupied: ${totalOccupied} (${((totalOccupied / totalCap) * 100).toFixed(1)}%)`);

  await mongoose.disconnect();
  console.log('Database disconnected successfully.');
}

seedData().catch(console.error);
