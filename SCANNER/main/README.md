# Scanner Main

Thư mục scanner đã được chuẩn hóa thành bốn ứng dụng độc lập:

```text
SCANNER/main/
├── Scanner_BE/               Node backend RFID + Auto Detect, HTTP/WS 8386
├── Scanner_FE/               React frontend vận hành scanner, cổng 3002
├── Scanner_Detect_plate_v8/  Python nhận diện biển số, cổng 5000
└── Scanner_auto_detect/      Python YOLO/Socket.IO phát hiện xe, cổng 8000
```

## Kết nối

- `Scanner_FE` gọi Auto Detect Node qua `POST http://localhost:8386/recognize-plate`.
- `Scanner_FE` gọi RFID Node qua `POST http://localhost:8386/rfid/recognize-plate`.
- RFID WebSocket dùng `ws://localhost:8386/rfid`.
- `Scanner_BE` gọi Plate Reader qua `http://localhost:5000/detect`.
- `Scanner_auto_detect` phát hiện xe và cung cấp API/Socket.IO tại `http://localhost:8000`.
- Cả hai luồng nghiệp vụ trong `Scanner_BE` dùng Redis và gọi backend chính tại `http://localhost:1014`.

## Chạy thủ công

Mở bốn terminal riêng:

```powershell
# Terminal 1: Plate Reader
cd SCANNER\main\Scanner_Detect_plate_v8
.\.venv\Scripts\Activate.ps1
python src\python_server.py

# Terminal 2: Auto Detect
cd SCANNER\main\Scanner_auto_detect
.\.venv\Scripts\Activate.ps1
python detect.py

# Terminal 3: Backend hợp nhất
cd SCANNER\main\Scanner_BE
npm start

# Terminal 4: Frontend
cd SCANNER\main\Scanner_FE
npm start
```

Nếu không dùng đầu đọc RFID thật, đặt `RFID_SERIAL_ENABLED=false` trong `Scanner_BE/.env`. Khi dùng thiết bị thật, cấu hình đúng `RFID_SERIAL_PORT` và `RFID_BAUD_RATE`.
