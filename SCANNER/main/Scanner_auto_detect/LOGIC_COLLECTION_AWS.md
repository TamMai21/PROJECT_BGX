# 🚗 LOGIC MỚI: AWS COLLECTION THEO TRẠM + BIỂN SỐ

## 📋 Tổng quan

Hệ thống sử dụng **AWS Rekognition Collections** để quản lý trạng thái xe VÀO/RA thay vì chỉ dựa vào Redis.

### Ý tưởng chính:
- **Mỗi xe tại mỗi trạm = 1 collection riêng**
- **Tên collection = `stationCode-licensePlate`**
- **Kiểm tra collection có tồn tại → Xác định VÀO/RA**

---

## 🔄 Quy trình hoạt động

### 1️⃣ **XE VÀO (Collection chưa tồn tại)**

```
🚗 Xe: 51A-12345 đến trạm M001
🔍 Kiểm tra collection: "M001-51A-12345"
❌ Collection KHÔNG tồn tại
✅ Đây là xe VÀO

→ Tạo collection mới: "M001-51A-12345"
→ Lưu khuôn mặt của người lái vào collection này
→ Lưu thông tin vào Redis (backup)
→ Mở cổng VÀO
```

### 2️⃣ **XE RA (Collection đã tồn tại)**

```
🚗 Xe: 51A-12345 quay lại trạm M001
🔍 Kiểm tra collection: "M001-51A-12345"
✅ Collection ĐÃ tồn tại
🔴 Đây là xe RA

→ So sánh khuôn mặt hiện tại với collection "M001-51A-12345"
→ Nếu khớp (>95% similarity):
   - Xóa face khỏi collection (tự động bởi compareAndRemoveSimilarFace)
   - Tính phí đậu xe (nếu có)
   - Xóa Redis key
   - Mở cổng RA
→ Nếu không khớp:
   - CHẶN XE - Khuôn mặt không đúng!
```

---

## 🎯 Ưu điểm của logic này

### ✅ **1. Cùng 1 người đi nhiều xe khác nhau - OK!**
```
👤 Người A:
   - Đi xe 51A-12345 tại trạm M001 → Collection: M001-51A-12345
   - Đi xe 60B-67890 tại trạm M001 → Collection: M001-60B-67890
   - Đi xe 51A-12345 tại trạm M002 → Collection: M002-51A-12345

→ KHÔNG XỬN G ĐỘT! Mỗi collection độc lập
```

### ✅ **2. Tự động phát hiện VÀO/RA**
- **Không cần** client gửi `mode=IN/OUT`
- **Không sợ** Redis hết TTL (vì dựa vào AWS Collection)
- **Không lo** người dùng quên "check out"

### ✅ **3. Bảo mật cao**
- Face recognition bắt buộc khi RA
- Không thể dùng khuôn mặt khác để lấy xe
- Mỗi trạm có collection riêng (không lẫn data)

---

## 🔧 Cấu trúc Code

### 📂 `recognizeFaceServices.js` (New Functions)

```javascript
// ✨ Hàm mới 1: Kiểm tra collection có tồn tại không
async function checkCollectionExists(collectionId)
// Returns: true/false

// ✨ Hàm mới 2: Tạo collection với ID tùy chỉnh
async function createCollection(collectionId)
// Returns: true (thành công hoặc đã tồn tại)

// 🔄 Hàm cập nhật: Train face vào collection động
async function trainFaceFromLocalImage(imagePath, collectionId)
// Parameters:
//   - imagePath: Đường dẫn ảnh
//   - collectionId: ID collection (VD: "M001-51A-12345")

// 🔄 Hàm cập nhật: So sánh và xóa face từ collection động
async function compareAndRemoveSimilarFace(imagePath, threshold, collectionId)
// Parameters:
//   - imagePath: Đường dẫn ảnh
//   - threshold: Ngưỡng similarity (default: 95)
//   - collectionId: ID collection để so sánh
```

### 📂 `recognizePlate2` (Updated Logic)

```javascript
// BƯỚC 1: Nhận diện biển số
const licensePlate = "51A-12345";

// BƯỚC 2: Tìm user (optional)
const userInfo = await findByLicensePlate(licensePlate);

// BƯỚC 3: Xác định VÀO/RA qua AWS Collection
const stationCode = "M001";
const collectionId = "M001-51A-12345";
const collectionExists = await checkCollectionExists(collectionId);

if (!collectionExists) {
    mode = 'IN';  // Collection chưa có → Xe VÀO
} else {
    mode = 'OUT'; // Collection đã có → Xe RA
}

// BƯỚC 4a: XỬ LÝ XE VÀO
if (mode === 'IN') {
    await trainFaceFromLocalImage(frontImage, collectionId);
    // Tạo collection mới và lưu face
}

// BƯỚC 4b: XỬ LÝ XE RA
if (mode === 'OUT') {
    const faceMatch = await compareAndRemoveSimilarFace(frontImage, 95, collectionId);
    if (faceMatch.EC === 1) {
        // Face khớp → Mở cổng RA
        // Face đã tự động xóa khỏi collection
    } else {
        // Face không khớp → Chặn xe
    }
}
```

---

## 📊 Ví dụ thực tế

### Scenario 1: Anh A đi xe máy 51A-12345

```
🕐 8:00 AM - VÀO trạm M001
   🔍 Check collection: "M001-51A-12345" → ❌ Chưa có
   ✅ Tạo collection + Lưu face
   🚪 Mở cổng VÀO

🕐 5:00 PM - RA trạm M001
   🔍 Check collection: "M001-51A-12345" → ✅ Đã có
   👤 So sánh face → ✅ Khớp 98%
   💰 Tính phí: 9 giờ x 2000 VNĐ = 18,000 VNĐ
   🗑️ Xóa face khỏi collection
   🚪 Mở cổng RA
```

### Scenario 2: Anh A đổi xe sang ô tô 60B-67890

```
🕐 8:00 AM ngày hôm sau - VÀO trạm M001
   🔍 Check collection: "M001-60B-67890" → ❌ Chưa có
   ✅ Tạo collection MỚI + Lưu face (cùng mặt nhưng khác collection)
   🚪 Mở cổng VÀO

👉 Không bị xung đột với collection "M001-51A-12345"
```

### Scenario 3: Anh B cố lấy xe của Anh A

```
🕐 5:00 PM - RA trạm M001 với xe 51A-12345
   🔍 Check collection: "M001-51A-12345" → ✅ Đã có
   👤 So sánh face Anh B với face Anh A → ❌ Không khớp (similarity: 62%)
   🚫 CHẶN XE - Khuôn mặt không đúng!
```

---

## ⚠️ Lưu ý kỹ thuật

### 1. **Tên Collection hợp lệ**
AWS Rekognition yêu cầu:
- Chỉ chứa: `a-z`, `A-Z`, `0-9`, `_`, `-`, `.`
- Độ dài: 1-255 ký tự

→ Code tự động chuẩn hóa:
```javascript
const collectionId = `${stationCode}-${licensePlate}`.replace(/[^a-zA-Z0-9_.-]/g, '_');
// VD: "M001-51A-12345" → "M001-51A-12345" (OK)
// VD: "M001-51A/12345" → "M001-51A_12345" (Chuẩn hóa)
```

### 2. **Redis vẫn dùng làm gì?**
- **Lưu thời gian VÀO** (để tính phí đậu xe)
- **Backup thông tin** (userInfo, frontImagePath, etc.)
- **TTL: 2 giờ** (tự động xóa nếu xe không RA)

→ AWS Collection = Primary state (VÀO/RA)
→ Redis = Metadata storage

### 3. **Collection có bị đầy không?**
- Mỗi collection chỉ chứa **1 face** (MaxFaces: 1)
- Khi xe RA → Face tự động xóa bởi `compareAndRemoveSimilarFace`
- Collection vẫn tồn tại nhưng **rỗng** (có thể xóa hẳn nếu cần)

### 4. **Chi phí AWS**
- **Free tier**: 1,000 faces stored/month
- **Pricing**: $1/1,000 faces stored
- **Search**: $1/1,000 searches

→ Với bãi xe 100 chỗ/ngày:
  - Lưu: 100 collections x 30 ngày = 3,000 faces/month (~$3)
  - Tìm kiếm: 100 RA/ngày x 30 = 3,000 searches/month (~$3)
  - **Tổng: ~$6/month**

---

## 🚀 Migration từ logic cũ

### Logic cũ (chỉ dùng Redis):
```javascript
❌ Vấn đề:
   - Redis hết TTL → Mất dữ liệu
   - Phải gửi mode=IN/OUT từ client
   - 1 collection chung → Không phân biệt xe
```

### Logic mới (AWS Collection + Redis):
```javascript
✅ Giải quyết:
   - AWS Collection persistent → Không mất dữ liệu
   - Tự động detect VÀO/RA
   - Mỗi xe mỗi trạm = 1 collection → Phân biệt rõ ràng
```

---

## 📝 TODO (Optional)

### 1. **Xóa collection hoàn toàn khi xe RA**
```javascript
// Hiện tại: Chỉ xóa face, collection vẫn tồn tại
// Có thể thêm:
const { DeleteCollectionCommand } = require('@aws-sdk/client-rekognition');

async function deleteCollection(collectionId) {
    const command = new DeleteCollectionCommand({ CollectionId: collectionId });
    await rekognitionClient.send(command);
}

// Gọi trong recognizePlate2 - XE RA:
await deleteCollection(collectionId);
```

### 2. **Cleanup collections cũ**
```javascript
// Định kỳ (cronjob) xóa các collection > 7 ngày không hoạt động
// (Phòng trường hợp xe VÀO nhưng không RA)
```

### 3. **Dashboard monitoring**
```javascript
// API endpoint: GET /api/collections/active
// → Xem danh sách xe đang đậu (collections đang tồn tại)
```

---

## 🎉 Kết luận

Logic mới cho phép:
- ✅ **Cùng 1 người đi nhiều xe** → Không xung đột
- ✅ **Tự động detect VÀO/RA** → Không cần client gửi mode
- ✅ **Bảo mật cao** → Face recognition bắt buộc
- ✅ **Persistent state** → Không sợ Redis hết TTL
- ✅ **Scalable** → Dễ mở rộng nhiều trạm

**Collection name = stationCode-licensePlate = UNIQUE KEY hoàn hảo!** 🚀
