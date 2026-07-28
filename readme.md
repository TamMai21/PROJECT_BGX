# 🚗 HỆ THỐNG QUẢN LÝ BÃI ĐỖ XE THÔNG MINH - IUH PARKING

> Hệ thống quản lý bãi giữ xe thông minh tích hợp công nghệ **Nhận diện biển số xe AI (Computer Vision)**, **Thẻ từ RFID**, **Ví điện tử tự động** và **Socket.io Realtime Notifications** dành cho Trường Đại học Công nghiệp TP.HCM (IUH).

---

## 📐 Cấu Trúc Dự Án

```text
PROJECT_BGX/
├── AdminVite2/              # Frontend Quản trị viên Admin (React + Vite)
├── UserVite2/               # Frontend Người dùng User / Sinh viên (React + Vite)  
├── SCANNER/
│   ├── main/               # Các module Scanner đang hoạt động (Vision AI, RFID, Auto Detect)
│   └── reference/          # Phiên bản thử nghiệm và tài liệu tham khảo
├── Server/                  # Main Backend API Server (Node.js, Express, Sequelize, MongoDB)
├── server_notification/     # Service Thông báo Realtime (Socket.io)
├── VNPAY_SERVICES/         # Service Thanh toán Ví điện tử VNPay
└── docker-compose.yml      # Cấu hình containerization toàn bộ hệ thống
```

---

## 🌐 Các Dịch Vụ & Cổng Truỳ Cập (Ports)

| Tên Dịch Vụ | Cổng (Port) | Mô Tả Dịch Vụ | Địa Chỉ Truy Cập |
|:---|:---:|:---|:---|
| **User Frontend** | `3000` | Giao diện đăng ký xe, xem ví, lịch sử đỗ xe | [http://localhost:3000](http://localhost:3000) |
| **Admin Frontend** | `4000` | Giao diện quản trị viên, doanh thu, quản lý xe | [http://localhost:4000](http://localhost:4000) |
| **RFID Scanner FE** | `3002` | Giao diện cho nhân viên soát vé tại cổng | [http://localhost:3002](http://localhost:3002) |
| **Main API Server** | `1014` | Backend Server xử lý logic chính & Auth | [http://localhost:1014](http://localhost:1014) |
| **Notification Service**| `3001` | Server gửi thông báo đẩy Socket.io | `http://localhost:3001` |
| **Vision AI Engine** | `8000` | Engine AI nhận diện biển số & nhận diện khuôn mặt | `http://localhost:8000` |
| **Auto Detect API** | `8386` | Backend tự động quét & trích xuất biển số | `http://localhost:8386` |
| **RFID Backend** | `8385` | Backend xử lý giao tiếp đầu đọc thẻ RFID | `http://localhost:8385` |
| **VNPay Payment** | `8888` | Gate xử lý nạp tiền & thanh toán VNPay | `http://localhost:8888` |
| **MariaDB Database**| `3307` | Cơ sở dữ liệu quan hệ (MariaDB) | `localhost:3307` |
| **MongoDB Database**| `27018`| Cơ sở dữ liệu tài liệu (MongoDB) | `localhost:27018` |
| **Redis Server** | `6379` | Cache bộ nhớ tạm & Session | `localhost:6379` |

---

## 💻 Yêu Cầu Hệ Thống

* **Docker Desktop** (Đã bật WSL 2 Backend trên Windows).
* **Git** (Dùng để clone & pull code).
* **Terminal**: Windows PowerShell, Command Prompt, hoặc Git Bash.

---

## 🚀 1. Khởi Tạo Dự Án Lần Đầu

Nếu bạn vừa clone project về hoặc chạy lần đầu tiên trên máy mới, hãy làm theo các bước sau:

### **Bước 1: Clone Repository**
```bash
git clone <repository-url>
cd PROJECT_BGX
```

### **Bước 2: Khởi chạy toàn bộ hệ thống**
Chạy câu lệnh duy nhất sau để Docker tự động tải image, build code và khởi tạo database:
```bash
docker compose -p bgx-final up -d --build
```

### **Bước 3: Kiểm tra trạng thái chạy**
```bash
docker ps
```
> Tất cả các container như `server`, `uservite2`, `adminvite2`, `scanner_vision`, `mariadb-server`,... đều hiện trạng thái **Up** là hệ thống đã sẵn sàng!

---

## 🔄 2. Cập Nhật Dự Án Lên Phiên Bản Mới Nhất

Khi có cập nhật mới trên GitHub / Gitlab, bạn làm như sau để cập nhật dự án:

### **Bước 1: Lấy code mới về**
```bash
git pull origin main
```

### **Bước 2: Rebuild & Cập nhật tất cả dịch vụ**
```bash
docker compose -p bgx-final up -d --build
```

---

## ⚡ 3. Lệnh Cập Nhật Nhanh Cho Từng Service (Hot Rebuild)

Trong quá trình phát triển hoặc chỉnh sửa code ở 1 module cụ thể, bạn **không cần rebuild lại toàn bộ dự án**, chỉ cần chạy 1 dòng lệnh siêu tốc sau:

### 🔹 **Cập nhật Backend Server (API):**
```powershell
docker rm -f server ; docker compose -p bgx-final up -d --no-deps --build server
```

### 🔹 **Cập nhật User Frontend (`UserVite2`):**
```powershell
docker rm -f uservite2 ; docker compose -p bgx-final up -d --no-deps --build uservite2
```

### 🔹 **Cập nhật Admin Frontend (`AdminVite2`):**
```powershell
docker rm -f adminvite2 ; docker compose -p bgx-final up -d --no-deps --build adminvite2
```

### 🔹 **Cập nhật Scanner Web FE (`Scanner RFID`):**
```powershell
docker rm -f scanner_rfid_web ; docker compose -p bgx-final up -d --no-deps --build scanner_rfid_web
```

---

## 🛠 4. Quản Lý & Xử Lý Lỗi Thường Gặp (Troubleshooting)

### 📌 **Xem Log kiểm tra lỗi:**
```bash
# Xem log toàn bộ hệ thống (Realtime)
docker compose -p bgx-final logs -f

# Xem log riêng của 1 container (ví dụ: server)
docker logs server -f --tail 100
```

### 📌 **Khởi động lại (Restart) container mà không rebuild:**
```bash
docker compose -p bgx-final restart server
```

### 📌 **Dọn dẹp & Reset hoàn toàn hệ thống:**
Nếu cần dừng tất cả và xóa cache Docker:
```bash
# Dừng tất cả container
docker compose -p bgx-final down

# Dọn dẹp cache Docker không dùng
docker system prune -f
```

---

## 🌿 5. Quản Lý Nhánh Git & Đẩy Code Lên Remote (Git Workflow)

Khi bạn muốn tạo nhánh mới (ví dụ `final4`) và đẩy toàn bộ các thay đổi lên:

### **Bước 1: Tạo & chuyển sang nhánh mới (`final4`)**
```bash
git checkout -b final4
```

### **Bước 2: Thêm tất cả các file đã chỉnh sửa**
```bash
git add .
```

### **Bước 3: Lưu lại thay đổi (Commit)**
```bash
git commit -m "Cập nhật thương hiệu IUH Parking, tính năng sửa/xóa xe và nâng cấp giao diện"
```

### **Bước 4: Đẩy nhánh lên Remote (GitHub / GitLab / Bitbucket)**
```bash
git push -u origin final4
```

---

## 🔑 Tài Khoản & Truy Cập Cơ Sở Dữ Liệu

- **MariaDB (Port 3307):**
  - **User:** `admin`
  - **Password:** `adminpassword123`
  - **Database:** `bgx_db`
- **MongoDB (Port 27018):**
  - **User:** `root`
  - **Password:** `password12345`

---

## 📱 6. Hướng Dẫn Chạy Ứng Dụng Mobile (`Mobile_BGX`)

Ứng dụng di động được phát triển bằng **React Native + Expo**. Vì điện thoại (thiết bị thật hoặc máy ảo) **không thể dùng `localhost`** để kết nối tới server trên máy tính, bạn cần **cấu hình đúng địa chỉ IP nội bộ (LAN)**.

---

### 📌 Bước 1: Tìm địa chỉ IP của máy tính (LAN)

Mở **Terminal / Command Prompt / PowerShell** và chạy lệnh:

```bash
ipconfig
```

Tìm dòng **IPv4 Address** trong mục **Wireless LAN adapter Wi-Fi** (hoặc **Ethernet**):

```
Wireless LAN adapter Wi-Fi:
   IPv4 Address. . . . . . . . . . . : 192.168.1.xxx   ← ĐÂY LÀ IP CẦN DÙNG
```

> ⚠️ **Lưu ý quan trọng**: Điện thoại và máy tính phải **kết nối cùng một mạng Wi-Fi** (cùng router/hotspot). IP sẽ thay đổi nếu bạn đổi mạng.

---

### 📌 Bước 2: Tạo file `.env` trong thư mục `Mobile_BGX`

Tạo file `.env` tại `Mobile_BGX/.env` với nội dung sau (**thay `192.168.x.x` bằng IP thực của bạn**):

```env
API_URL="http://192.168.x.x:1014"
NOTIFICATION_URL="http://192.168.x.x:3001"
VNPAY_URL="http://192.168.x.x:8888"
```

**Ví dụ thực tế** (nếu IP của bạn là `192.168.1.42`):

```env
API_URL="http://192.168.1.42:1014"
NOTIFICATION_URL="http://192.168.1.42:3001"
VNPAY_URL="http://192.168.1.42:8888"
```

| Biến môi trường | Cổng | Dịch vụ tương ứng |
|:---|:---:|:---|
| `API_URL` | `1014` | Main Backend API (đăng nhập, dữ liệu bãi xe, ví) |
| `NOTIFICATION_URL` | `3001` | Notification Service (Socket.io thông báo realtime) |
| `VNPAY_URL` | `8888` | VNPay Payment Gateway (nạp tiền, thanh toán) |

> 💡 **Lưu ý**: Nếu **không có file `.env`**, ứng dụng sẽ dùng IP fallback mặc định `192.168.1.40` được khai báo trong `customize/axios.js`. Nếu IP này không đúng, bạn sẽ **không thể đăng nhập**.

---

### 📌 Bước 3: Cài đặt dependencies (chỉ cần làm lần đầu)

```bash
cd Mobile_BGX
npm install
```

---

### 📌 Bước 4: Khởi động Expo Dev Server

```bash
npx expo start
```

Sau khi khởi động:
- **Android (thiết bị thật)**: Mở app **Expo Go** → Quét QR code trên terminal.
- **iOS (thiết bị thật)**: Mở app **Expo Go** (App Store) → Quét QR code bằng Camera.
- **Máy ảo Android (Emulator)**: Nhấn `a` trong terminal.
- **Máy ảo iOS (Simulator)**: Nhấn `i` trong terminal (chỉ trên macOS).

---

### 📌 Xử lý sự cố kết nối thường gặp

| Vấn đề | Nguyên nhân | Cách xử lý |
|:---|:---|:---|
| Không đăng nhập được | IP sai hoặc không có `.env` | Chạy lại `ipconfig`, cập nhật `.env` |
| Thông báo không hoạt động | `NOTIFICATION_URL` sai hoặc server chưa chạy | Kiểm tra server `3001` đang chạy |
| Lỗi CORS | Server chưa cho phép IP di động | Kiểm tra cấu hình CORS trong `Server/` |
| Điện thoại không quét được QR | Điện thoại và máy tính khác mạng | Kết nối cùng Wi-Fi, dùng `npx expo start --tunnel` |

---

### 📌 Khởi động nhanh lại (Reload) khi đổi IP

Sau khi cập nhật file `.env`, cần **dừng Expo và khởi động lại** để đọc biến mới:

```bash
# Nhấn Ctrl+C để dừng expo, sau đó:
npx expo start --clear
```

> Cờ `--clear` sẽ xóa cache Metro bundler, đảm bảo `.env` mới được nạp đúng.

---

## 📝 Bản Quyền

© **IUH Parking** — Hệ thống Quản lý Bãi đỗ xe Thông minh Trường Đại học Công nghiệp TP.HCM.
