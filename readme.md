# 🚗 HỆ THỐNG QUẢN LÝ BÃI ĐỖ XE THÔNG MINH - IUH PARKING

> Hệ thống quản lý bãi giữ xe thông minh tích hợp công nghệ **Nhận diện biển số xe AI (Computer Vision)**, **Thẻ từ RFID**, **Ví điện tử tự động** và **Socket.io Realtime Notifications** dành cho Trường Đại học Công nghiệp TP.HCM (IUH).

## Trợ lý AI IUH Parking

Web người dùng có chatbot hỗ trợ tra cứu chỉ đọc: số dư và giao dịch ví, phương tiện, lịch sử gửi xe, gói thành viên, chỗ trống bãi xe và hướng dẫn xử lý lỗi RFID/camera. Danh tính người dùng luôn được lấy từ JWT; chatbot không tự chuyển tiền, mở cổng hoặc sửa/xóa dữ liệu.

Chatbot còn hỗ trợ câu hỏi nối tiếp theo ngữ cảnh, hiển thị card dữ liệu và nút mở nhanh đúng màn hình. Khi người dùng báo sự cố, chatbot chuẩn bị phiếu hỗ trợ và chỉ gửi sau khi người dùng xác nhận. Lịch sử chat được lưu riêng theo tài khoản trong phiên trình duyệt. Backend giới hạn tần suất gọi API và ghi audit vào MongoDB trong 90 ngày.

Các API liên quan:

- `POST /api/user/chat`: gửi câu hỏi (tối đa 20 yêu cầu/phút/tài khoản).
- `POST /api/user/support-tickets`: tạo phiếu sau khi xác nhận (tối đa 5 phiếu/10 phút/tài khoản).
- `GET /api/user/support-tickets`: lấy 20 phiếu gần nhất của chính tài khoản đăng nhập.

Chạy test nhận diện ý định và ngữ cảnh:

```powershell
npm --prefix Server test
```

### Cài đặt chatbot AI miễn phí với Ollama trên Windows

Chatbox đã được tích hợp sẵn trong `UI/user`. Các chức năng tra cứu dữ liệu nội bộ vẫn hoạt động khi chưa cài model. Ollama được dùng để bổ sung khả năng trả lời các câu hỏi tự do mà bộ nhận diện ý định nội bộ chưa xử lý được.

#### 1. Cài Ollama

Tải `OllamaSetup.exe` tại [trang tải Ollama cho Windows](https://ollama.com/download/windows), sau đó chạy file cài đặt.

Muốn cài chương trình sang ổ khác, mở PowerShell tại thư mục chứa bộ cài và chạy, ví dụ:

```powershell
.\OllamaSetup.exe /DIR="E:\Ollama\App"
```

Sau khi cài xong, đóng và mở lại PowerShell rồi kiểm tra:

```powershell
ollama --version
```

#### 2. Chuyển nơi lưu model sang ổ khác (khuyến nghị)

Model chiếm phần lớn dung lượng. Ví dụ, để lưu model tại ổ E:

```powershell
New-Item -ItemType Directory -Force "E:\Ollama\Models"
setx OLLAMA_MODELS "E:\Ollama\Models"
```

Thoát hoàn toàn Ollama ở khay hệ thống, mở lại Ollama từ Start Menu, sau đó mở một cửa sổ PowerShell mới và kiểm tra:

```powershell
$env:OLLAMA_MODELS
```

Kết quả mong đợi là `E:\Ollama\Models`.

#### 3. Tải model miễn phí

Cấu hình khuyến nghị cho máy có khoảng 16 GB RAM:

```powershell
ollama pull qwen3:4b
```

Nếu máy có RAM thấp hoặc phản hồi chậm, có thể dùng model nhẹ hơn:

```powershell
ollama pull qwen2.5:1.5b
```

Kiểm tra model đã tải:

```powershell
ollama list
ollama run qwen3:4b
```

Nhập một câu hỏi để thử, sau đó gõ `/bye` để thoát chế độ trò chuyện.

#### 4. Kết nối Ollama với Backend

Thêm hoặc cập nhật các biến sau trong `Server/.env`:

```env
OLLAMA_ENABLED=true
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3:4b
OLLAMA_TIMEOUT_MS=120000
```

Tên trong `OLLAMA_MODEL` phải trùng với model hiển thị bởi `ollama list`. Nếu dùng model nhẹ, thay giá trị thành `qwen2.5:1.5b`.

Khởi động lại backend để nhận cấu hình mới:

```powershell
npm --prefix Server start
```

Sau đó chạy giao diện người dùng nếu chưa chạy:

```powershell
npm --prefix UI/user run dev
```

Đăng nhập tại [http://localhost:3000](http://localhost:3000), mở biểu tượng chat ở góc màn hình và gửi câu hỏi kiểm tra.

Trên ứng dụng Expo mobile, sau khi đăng nhập nhấn nút robot AI nổi ở góc dưới bên phải, phía trên thanh điều hướng để mở Trợ lý. Mobile dùng chung API và cookie HttpOnly với website; JWT không được lưu trong `AsyncStorage`. Ứng dụng lưu tối đa 30 tin nhắn gần nhất theo từng tài khoản trong `AsyncStorage`, hỗ trợ card dữ liệu, điều hướng nhanh và xác nhận tạo phiếu hỗ trợ. Khi kiểm tra trên điện thoại thật, `API_URL` trong `UI/mobile/.env` phải là IP LAN của máy chạy Backend, không dùng `localhost`.

#### 5. Kiểm tra và xử lý lỗi

Kiểm tra Ollama đang cung cấp API tại cổng `11434`:

```powershell
Invoke-RestMethod http://127.0.0.1:11434/api/tags
```

- Nếu không nhận diện lệnh `ollama`, đóng PowerShell và mở lại.
- Nếu không kết nối được cổng `11434`, mở Ollama từ Start Menu. Chỉ chạy `ollama serve` khi ứng dụng nền chưa chạy.
- Nếu báo không tìm thấy model, kiểm tra `ollama list` và sửa `OLLAMA_MODEL` cho đúng tên.
- Nếu lần trả lời đầu tiên bị timeout, giữ `OLLAMA_TIMEOUT_MS=120000`; lần đầu thường chậm hơn vì Ollama phải nạp model vào bộ nhớ.
- Nếu Ollama gặp lỗi hoặc đang tắt, chatbot tự chuyển về bộ xử lý nghiệp vụ nội bộ; các chức năng tra cứu dữ liệu vẫn sử dụng được.

---

## 📐 Cấu Trúc Dự Án

```text
PROJECT_BGX/
├── UI/
│   ├── admin/               # Frontend Quản trị viên Admin (React + Vite)
│   ├── user/                # Frontend Người dùng User / Sinh viên (React + Vite)
│   └── mobile/              # Ứng dụng Mobile (Expo / React Native)
├── SCANNER/
│   └── main/               # Scanner_BE, Scanner_FE, Plate Reader và Auto Detect
├── Server/                  # API chính + Notification REST/Socket.IO + VNPay
└── docker-compose.yml      # Cấu hình containerization toàn bộ hệ thống
```

---

## 🌐 Các Dịch Vụ & Cổng Truỳ Cập (Ports)

| Tên Dịch Vụ | Cổng (Port) | Mô Tả Dịch Vụ | Địa Chỉ Truy Cập |
|:---|:---:|:---|:---|
| **User Frontend** | `3000` | Giao diện đăng ký xe, xem ví, lịch sử đỗ xe | [http://localhost:3000](http://localhost:3000) |
| **Admin Frontend** | `4000` | Giao diện quản trị viên, doanh thu, quản lý xe | [http://localhost:4000](http://localhost:4000) |
| **RFID Scanner FE** | `3002` | Giao diện cho nhân viên soát vé tại cổng | [http://localhost:3002](http://localhost:3002) |
| **Main API Server** | `1014` | API chính, Notification REST và VNPay | [http://localhost:1014](http://localhost:1014) |
| **Notification Socket.IO**| `3001` | Socket realtime do tiến trình Server mở | `http://localhost:3001` |
| **Vision AI Engine** | `8000` | Engine AI nhận diện biển số & nhận diện khuôn mặt | `http://localhost:8000` |
| **Scanner Backend** | `8386` | Backend hợp nhất RFID và Auto Detect | `http://localhost:8386` |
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

### 🔹 **Cập nhật User Frontend (`UI/user`):**
```powershell
docker rm -f uservite2 ; docker compose -p bgx-final up -d --no-deps --build uservite2
```

### 🔹 **Cập nhật Admin Frontend (`UI/admin`):**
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

## CÁCH CHẠY TOÀN BỘ

Phần này hướng dẫn chạy dự án **thủ công trên Windows PowerShell**. Docker chỉ chạy MariaDB, MongoDB và Redis; các backend, frontend và Python AI chạy trực tiếp trên máy. Mỗi dịch vụ bên dưới phải mở trong **một cửa sổ Terminal riêng** và giữ Terminal đó hoạt động.

### 1. Phần mềm cần cài

- Node.js (khuyến nghị Node.js 20 hoặc 22) và npm.
- Python 3.12.
- Docker Desktop đang chạy.
- Git.
- Microsoft Visual C++ Redistributable nếu thư viện Python/OpenCV yêu cầu.
- Expo Go trên điện thoại nếu chạy ứng dụng mobile bằng thiết bị thật.

Kiểm tra phiên bản:

```powershell
node -v
npm -v
python --version
docker --version
```

Tất cả lệnh dưới đây bắt đầu từ thư mục gốc:

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX"
```

Nếu project nằm ở nơi khác, thay đường dẫn trên bằng đường dẫn thực tế.

### 2. Chạy MariaDB, MongoDB và Redis bằng Docker

Chỉ cần chạy ba service cơ sở dữ liệu:

```powershell
docker compose -p bgx-final up -d db mongodb redis
docker compose -p bgx-final ps
```

Cổng sử dụng:

- MariaDB: `localhost:3307`
- MongoDB: `localhost:27018`
- Redis: `localhost:6379`

Nếu Docker báo tên container đã tồn tại, không chạy lại `docker compose up`; khởi động các container có sẵn:

```powershell
docker start mariadb-server mongo-server redis-server
```

Kiểm tra nhanh Redis:

```powershell
docker exec -it redis-server redis-cli PING
```

Kết quả đúng là `PONG`.

### 3. Cài dependencies Node.js lần đầu

Mỗi thư mục Node.js có `package.json` riêng, vì vậy phải chạy `npm install` trong từng thư mục cần sử dụng:

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\Server"
npm install

cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\UI\user"
npm install

cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\UI\admin"
npm install

cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\SCANNER\main\Scanner_FE"
npm install

cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\SCANNER\main\Scanner_BE"
npm install

cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\UI\mobile"
npm install
```

Các lệnh này chỉ cần chạy lần đầu, hoặc chạy lại khi `package.json`/`package-lock.json` thay đổi.

### 4. Cài Python `Scanner_Detect_plate_v8` (cổng 5000)

Python phải chạy trong virtual environment. Tạo `.venv` riêng cho `Scanner_Detect_plate_v8`:

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\SCANNER\main\Scanner_Detect_plate_v8"
python -m venv .venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip install onnx onnxruntime
```

Mỗi lần chạy lại service này:

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\SCANNER\main\Scanner_Detect_plate_v8"
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
python src\python_server.py
```

Kết quả mong đợi:

```text
Python PlateReader Server khởi động tại http://0.0.0.0:5000
Model đã sẵn sàng. Server đang chạy.
```

Kiểm tra: [http://localhost:5000/health](http://localhost:5000/health).

### 5. Cài Python SmartGate YOLO/Socket (cổng 8000)

Service cổng 8000 import engine từ `Scanner_Detect_plate_v8`, nhưng sử dụng `.venv` riêng trong `Scanner_auto_detect`. Vì vậy cần cài cả dependencies của SmartGate và dependencies nhận diện biển số vào môi trường này:

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\SCANNER\main\Scanner_auto_detect"
python -m venv .venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirement.txt
python -m pip install -r "..\Scanner_Detect_plate_v8\requirements.txt"
python -m pip install onnx onnxruntime
```

Mỗi lần chạy lại SmartGate:

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\SCANNER\main\Scanner_auto_detect"
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
python detect.py
```

Kết quả mong đợi:

```text
Starting SmartGate on port 8000
Running on http://127.0.0.1:8000
```

Kiểm tra: [http://localhost:8000/health](http://localhost:8000/health).

### 6. Thứ tự mở các Terminal để chạy toàn bộ

Sau khi đã cài dependencies và bật ba database, mở lần lượt các Terminal sau.

#### Terminal 1 — Main Server (HTTP 1014, Notification Socket.IO 3001)

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\Server"
npm start
```

Phải thấy MariaDB, MongoDB kết nối thành công và Socket.IO chạy ở cổng `3001`.

#### Terminal 3 — User Frontend (cổng 3000)

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\UI\user"
npm run dev
```

Truy cập [http://localhost:3000](http://localhost:3000).

#### Terminal 4 — Admin Frontend (cổng 4000)

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\UI\admin"
npm run dev
```

Truy cập [http://localhost:4000](http://localhost:4000).

#### Terminal 5 — `Scanner_Detect_plate_v8` Plate Reader (cổng 5000)

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\SCANNER\main\Scanner_Detect_plate_v8"
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
python src\python_server.py
```

#### Terminal 6 — SmartGate YOLO + Socket.IO (cổng 8000)

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\SCANNER\main\Scanner_auto_detect"
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
python detect.py
```

#### Terminal 7 — Scanner Backend hợp nhất RFID + Auto Detect (cổng 8386)

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\SCANNER\main\Scanner_BE"
npm start
```

Phải thấy:

```text
Server is running at http://localhost:8386
Redis connected
```

RFID WebSocket chạy chung tại `ws://localhost:8386/rfid`.

Nếu dùng đầu đọc RFID thật, kiểm tra `RFID_SERIAL_PORT` trong `.env` đúng với cổng COM của máy, ví dụ `COM9`. Nếu không có đầu đọc, đặt:

```env
RFID_SERIAL_ENABLED=false
```

#### Terminal 9 — Scanner Web Frontend (cổng 3002)

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\SCANNER\main\Scanner_FE"
npm start
```

Truy cập [http://localhost:3002](http://localhost:3002). Giao diện này chứa cả tab RFID Scan và Auto Detect.

#### Terminal 11 — Mobile Expo (tùy chọn)

Trước tiên cấu hình `UI/mobile/.env` theo IP LAN như phần hướng dẫn mobile bên dưới, sau đó chạy:

```powershell
cd "D:\Project - BaiXe_nodejs\PRJ_BGX_MAIN\PRJ_BGX_F2\PROJECT_BGX\UI\mobile"
npx expo start -c
```

### 7. Những service tối thiểu theo chức năng

| Chức năng cần chạy | Service bắt buộc |
|:---|:---|
| Website User | Database + Server 1014 + UI/user 3000 |
| Website Admin | Database + Server 1014 + UI/admin 4000 |
| Thông báo mobile/realtime | MongoDB + Notification 3001 + Server 1014 |
| RFID Scan | Database + Redis + Server 1014 + Scanner_Detect_plate_v8 5000 + Scanner_BE 8386 + Scanner_FE 3002 |
| Auto Detect | Database + Redis + Server 1014/3001 + Scanner_Detect_plate_v8 5000 + Scanner_auto_detect 8000 + Scanner_BE 8386 + Scanner_FE 3002 |
| Nạp tiền VNPay | Server 1014 + UI/user/UI/mobile |

### 8. Dừng dịch vụ

- Với các Terminal đang chạy Node/Python/Expo: nhấn `Ctrl+C` trong từng Terminal.
- Dừng database Docker nhưng giữ dữ liệu:

```powershell
docker compose -p bgx-final stop db mongodb redis
```

- Chỉ dùng `docker compose down -v` khi thật sự muốn xóa cả volume và toàn bộ dữ liệu database.

---

## 📱 6. Hướng Dẫn Chạy Ứng Dụng Mobile (`UI/mobile`)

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

### 📌 Bước 2: Tạo file `.env` trong thư mục `UI/mobile`

Tạo file `.env` tại `UI/mobile/.env` với nội dung sau (**thay `192.168.x.x` bằng IP thực của bạn**):

```env
API_URL="http://192.168.x.x:1014"
NOTIFICATION_URL="http://192.168.x.x:3001"
VNPAY_URL="http://192.168.x.x:1014"
PAYMENT_URL="http://192.168.x.x:1014"
```

**Ví dụ thực tế** (nếu IP của bạn là `192.168.1.42`):

```env
API_URL="http://192.168.1.42:1014"
NOTIFICATION_URL="http://192.168.1.42:3001"
VNPAY_URL="http://192.168.1.42:1014"
PAYMENT_URL="http://192.168.1.42:1014"
```

| Biến môi trường | Cổng | Dịch vụ tương ứng |
|:---|:---:|:---|
| `API_URL` | `1014` | Main Backend API (đăng nhập, dữ liệu bãi xe, ví) |
| `NOTIFICATION_URL` | `3001` | Notification Socket.IO realtime |
| `VNPAY_URL` | `1014` | VNPay routes trong Main Server |
| `PAYMENT_URL` | `1014` | Trang thanh toán trong Main Server |

> 💡 **Lưu ý**: Nếu **không có file `.env`**, ứng dụng sẽ dùng IP fallback mặc định `192.168.1.40` được khai báo trong `customize/axios.js`. Nếu IP này không đúng, bạn sẽ **không thể đăng nhập**.

---

### 📌 Bước 3: Cài đặt dependencies (chỉ cần làm lần đầu)

```bash
cd UI\mobile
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

### 🧹 Hướng dẫn xóa dữ liệu tạm Redis (Clear Redis Cache)

Trong quá trình kiểm thử quẹt thẻ RFID nhiều lần (Xe VÀO / Xe RA), nếu cần **xóa vết xe tạm lưu trong Redis** để test lại từ đầu, bạn có thể thực hiện theo các cách sau:

#### Cách 1: Xóa toàn bộ dữ liệu Redis (Khuyên dùng khi test)
- **Nếu đang chạy Redis qua Docker Container**:
  ```bash
  docker exec -it <tên_container_redis> redis-cli FLUSHALL
  ```
  *(Ví dụ: `docker exec -it redis redis-cli FLUSHALL` hoặc `docker exec -it redis-container redis-cli FLUSHALL`)*

- **Nếu chạy Redis trực tiếp trên máy**:
  ```bash
  redis-cli FLUSHALL
  ```

#### Cách 2: Xóa vết xe của một thẻ RFID cụ thể
- **Xem danh sách các thẻ đang lưu tạm trong Redis**:
  ```bash
  docker exec -it <tên_container_redis> redis-cli KEYS "*"
  ```
- **Xóa vết xe của thẻ RFID cụ thể (Ví dụ UID `F464DE00`)**:
  ```bash
  docker exec -it <tên_container_redis> redis-cli DEL "F464DE00"
  ```

#### Cách 3: Restart lại Docker Container Redis
```bash
docker restart <tên_container_redis>
```

---

## 📝 Bản Quyền

© **IUH Parking** — Hệ thống Quản lý Bãi đỗ xe Thông minh Trường Đại học Công nghiệp TP.HCM.

### Tác giả

- Mai Chí Tâm
- Trương Thành Tùng
- Vũ Nguyễn Minh Đức
