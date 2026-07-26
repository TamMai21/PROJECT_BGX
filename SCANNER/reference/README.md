# Scanner Reference

Thư mục này chỉ chứa mã tham khảo. Các folder bên dưới không được
`docker-compose.yml` khởi động trực tiếp.

## `Scanner_License-Plate-Recognition_BE_TUNG`

Bản nhận diện biển số độc lập:

- YOLOv5 phát hiện vùng biển số;
- OCR ký tự biển số;
- script ảnh tĩnh và webcam;
- model và notebook training.

Logic cần thiết đã được tích hợp vào:

```text
SCANNER/main/Scanner_BE_yolo_DUC/detect.py
```

## `ReactRFID_SCAN`

Kho tổng hợp các phiên bản thử nghiệm/cũ:

- `Detect_motorcycle_with_YOLO_FULLSTACK_DUC`: bản SmartGate/YOLO ban đầu;
- `scan_new_TUNG`: frontend và thử nghiệm nhận diện biển số;
- `rfid_app_desktop_FE`: ứng dụng RFID WinForms cũ.

Các bản này được giữ để đối chiếu thuật toán, giao diện hoặc hỗ trợ thiết bị cũ.
Không chỉnh sửa chúng để triển khai tính năng mới nếu chức năng tương ứng đã có
trong `SCANNER/main`.
