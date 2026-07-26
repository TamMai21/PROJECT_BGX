# Scanner Main

Thư mục này chứa toàn bộ code scanner đang được cấu hình chạy chính.

## Cấu trúc

### `Scanner_rfid-web_FE`

Frontend vận hành scanner, chạy tại cổng `3002`.

- `src/components/auto/SmartGateSystem3.jsx`: màn hình Auto Detect chính.
- `src/components/Scan.jsx`: màn hình quét RFID bổ sung.
- Auto Detect là màn hình mặc định.

### `Scanner_BE_yolo_DUC`

Chứa hai tiến trình độc lập:

1. Python Vision, chạy tại cổng `8000` bằng `detect.py`:
   - camera và Socket.IO;
   - YOLO phát hiện xe;
   - phát sự kiện `vehicle_arrival`;
   - API `POST /detect` nhận diện biển số.
2. Node Auto API, chạy tại cổng `8386` bằng `src/server.js`:
   - nhận kết quả từ Auto Detect;
   - xác định xe vào/ra;
   - xử lý nghiệp vụ biển số, khuôn mặt, Redis và thanh toán.

Docker:

- `Dockerfile`: Python Vision.
- `Dockerfile.node`: Node Auto API.

### `SCANNER_SERVICES_BE`

Node backend RFID độc lập:

- HTTP API: cổng `8385`;
- RFID WebSocket: cổng `8384`;
- đọc UID/mode từ đầu đọc thẻ;
- xử lý lượt vào/ra theo RFID;
- endpoint chính: `POST /rfid/recognize-plate`.

Trong Docker, serial được tắt mặc định vì container Linux không truy cập trực tiếp
`COM5` của Windows. Khi chạy trực tiếp trên Windows, cấu hình:

```env
RFID_SERIAL_ENABLED=true
RFID_SERIAL_PORT=COM5
RFID_BAUD_RATE=115200
REDIS_HOST=localhost
```

## Luồng chạy

```text
Scanner_rfid-web_FE
├── Auto Detect
│   ├── Scanner_BE_yolo_DUC/detect.py :8000
│   └── Scanner_BE_yolo_DUC/src/server.js :8386
└── RFID Scan
    └── SCANNER_SERVICES_BE :8385 / :8384
```

Các service này kết nối tới backend hệ thống `Server` để lấy dữ liệu người dùng,
cập nhật bãi xe và xử lý ví điện tử.
