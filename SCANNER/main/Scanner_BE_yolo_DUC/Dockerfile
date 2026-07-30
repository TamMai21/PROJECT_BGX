FROM python:3.12-slim


WORKDIR /app

# Cài đặt các dependencies hệ thống cần thiết
RUN apt-get update && apt-get install -y \
    libgl1 \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    git \
    && rm -rf /var/lib/apt/lists/*

# Clone repo yolov5 về sẵn để torch.hub dùng local
RUN git clone --depth 1 https://github.com/ultralytics/yolov5 /app/yolov5

# Copy requirements.txt trước để tận dụng cache
COPY requirement.txt .

# Cài đặt PyTorch bản CPU nhẹ (tránh tải bản CUDA >2.5GB gây treo Docker)
RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu

# Cài đặt các Python packages khác
RUN pip install --no-cache-dir -r requirement.txt


# Copy toàn bộ source code
COPY . .

# SmartGate hợp nhất: Socket.IO phát hiện xe + REST nhận diện biển số
EXPOSE 8000

# Chạy backend Python hợp nhất
CMD ["python", "detect.py"]
