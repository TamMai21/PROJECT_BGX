# Scanner Auto Detect

Python service phát hiện phương tiện tự động, chạy tại cổng `8000`.

Service dùng YOLO để phát hiện phương tiện và dùng engine ONNX trong thư mục anh em `Scanner_Detect_plate_v8` để hỗ trợ nhận diện biển số. Phần xử lý nghiệp vụ vào/ra không nằm ở đây mà nằm trong `Scanner_BE` cổng `8386`.

## Cài đặt

```powershell
python -m venv .venv
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirement.txt
python -m pip install -r ..\Scanner_Detect_plate_v8\requirements.txt
python -m pip install onnx onnxruntime
```

## Chạy

```powershell
.\.venv\Scripts\Activate.ps1
python detect.py
```

Kết quả mong đợi có `Starting SmartGate on port 8000` và `Running on http://127.0.0.1:8000`.
