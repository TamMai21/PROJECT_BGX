## NOTE
- kill port powershell:  Get-Process -Id (Get-NetTCPConnection -LocalPort 1014).OwningProcess | Stop-Process -Force
- migrate Server bằng git bash: npx sequelize db:migrate --migrations-path src/migrations

# Dự án Quản Lý Bãi Xe (BGX Final)

Hệ thống quản lý bãi xe với nhiều service bao gồm frontend, backend, RFID scanning, thanh toán VNPay và notification.

## Cấu trúc dự án

```
PRJ_baixe_f1/
├── AdminVite2/              # Admin frontend (React + Vite)
├── UserVite2/               # User frontend (React + Vite)  
├── SCANNER/
│   ├── main/               # Scanner đang chạy: Auto Detect, Vision và RFID
│   └── reference/          # Phiên bản cũ, thử nghiệm và tài liệu tham khảo
├── Server/                  # Main API server (Node.js + Sequelize)
├── server_notification/     # Notification service (Socket.io)
├── VNPAY_SERVICES/         # VNPay payment service
└── docker-compose.yml      # Docker configuration
```

## Services và Ports

| Service | Port | Mô tả |
|---------|------|-------|
| AdminVite2 | 4000 | Admin dashboard |
| UserVite2 | 3000 | User interface |
| RFID FE | 3002 | RFID scanning interface |
| Server | 1014 | Main API server |
| Scanner BE | 8385 | RFID backend service |
| Notification | 3001 | Real-time notification |
| VNPay Service | 8888 | Payment processing |
| MariaDB | 3307 | Database |
| Redis | 6379 | Cache & session |
| MongoDB | 27017 | Document database |

## Yêu cầu hệ thống

- Docker Desktop
- Git (để clone project)
- Windows PowerShell hoặc Git Bash

## Khởi chạy toàn bộ hệ thống

### 1. Clone và chuẩn bị project
```bash
git clone <repository-url>
cd PRJ_baixe_f1
```

### 2. Khởi chạy tất cả services
```bash
docker compose -p bgx-final up -d --build
```

### 3. Kiểm tra trạng thái
```bash
# Xem tất cả containers
docker ps

# Xem logs của tất cả services
docker compose -p bgx-final logs

# Xem logs của service cụ thể
docker logs <container_name>
```

### 4. Truy cập ứng dụng
- **Admin Dashboard**: http://localhost:4000
- **User Interface**: http://localhost:3000
- **RFID Scanner**: http://localhost:3002
- **API Server**: http://localhost:1014
- **VNPay Service**: http://localhost:8888

## Quản lý khi có thay đổi

### Thay đổi code trong service cụ thể

**Rebuild một service:**
```bash
# Stop service cụ thể
docker compose -p bgx-final stop <service_name>

# Rebuild và start lại
docker compose -p bgx-final up -d --build <service_name>
```

**Ví dụ:**
```bash
# Thay đổi code trong Server
docker compose -p bgx-final stop server
docker compose -p bgx-final up -d --build server

# Thay đổi code trong AdminVite2
docker compose -p bgx-final stop adminvite2
docker compose -p bgx-final up -d --build adminvite2
```

### Thay đổi nhiều services
```bash
# Rebuild tất cả
docker compose -p bgx-final down
docker compose -p bgx-final up -d --build
```

### Force rebuild (xóa cache)
```bash
# Rebuild service với no-cache
docker compose -p bgx-final build --no-cache <service_name>
docker compose -p bgx-final up -d <service_name>
```

### Thay đổi Dockerfile
```bash
# Sau khi sửa Dockerfile, chạy:
docker compose -p bgx-final build --no-cache <service_name>
docker compose -p bgx-final up -d <service_name>
```

### Thay đổi docker-compose.yml
```bash
# Áp dụng thay đổi cấu hình
docker compose -p bgx-final down
docker compose -p bgx-final up -d
```

## Quản lý Database

### Server service tự động chạy migration
Server sẽ tự động chạy database migration khi khởi động:
```bash
# Migration tự động chạy trong container server
npx sequelize db:migrate --migrations-path src/migrations
```

### Thao tác database thủ công
```bash
# Truy cập container server
docker exec -it server bash

# Chạy migration thủ công
npx sequelize db:migrate --migrations-path src/migrations

# Rollback migration
npx sequelize db:migrate:undo --migrations-path src/migrations
```

## Troubleshooting

### Kiểm tra logs khi có lỗi
```bash
# Xem logs của service có vấn đề
docker logs <container_name> -f

# Xem logs của tất cả services
docker compose -p bgx-final logs -f
```

### Restart services
```bash
# Restart một service
docker compose -p bgx-final restart <service_name>

# Restart tất cả
docker compose -p bgx-final restart
```

### Dọn dẹp khi cần
```bash
# Stop tất cả containers
docker compose -p bgx-final down

# Xóa volumes (cẩn thận - sẽ mất data)
docker compose -p bgx-final down -v

# Xóa images không sử dụng
docker image prune -f
```

### Kết nối database từ bên ngoài
- **MariaDB**: localhost:3307 (user: admin, pass: adminpassword123)
- **MongoDB**: localhost:27017 (user: root, pass: password12345)
- **Redis**: localhost:6379

### Port conflicts
Nếu port bị xung đột, sửa trong `docker-compose.yml`:
```yaml
ports:
  - "4001:4000"  # Thay 4000 thành 4001
```

## Environment Variables

Các file `.env` cần có trong:
- `Server/.env` - Cấu hình main API server
- `SCANNER/main/SCANNER_SERVICES_BE/.env` - Cấu hình RFID scanner
- `SCANNER/main/Scanner_BE_yolo_DUC/.env` - Cấu hình Auto Scanner API

## Development Workflow

1. **Khởi chạy lần đầu**: `docker compose -p bgx-final up -d --build`
2. **Phát triển code**: Sửa code trong thư mục tương ứng
3. **Test thay đổi**: `docker compose -p bgx-final up -d --build <service_name>`


## Lưu ý quan trọng

- ⚠️ Luôn backup database trước khi thay đổi lớn
- 🔒 Không commit file `.env` lên Git
- 🚀 Sử dụng `--build` khi có thay đổi code
- 📊 Kiểm tra logs thường xuyên để phát hiện lỗi sớm
- 🔄 Restart services khi cần thiết

---
