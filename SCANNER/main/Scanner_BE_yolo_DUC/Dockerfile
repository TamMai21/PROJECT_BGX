# SCANNER/main/Scanner_BE_yolo_DUC/Dockerfile
FROM python:3.12-slim

WORKDIR /app

# Install system dependencies required for OpenCV, PyTorch, Git
RUN apt-get update && apt-get install -y --no-install-recommends \
    libgl1 \
    libglib2.0-0 \
    libsm6 \
    libxext6 \
    libxrender-dev \
    libgomp1 \
    git \
    && rm -rf /var/lib/apt/lists/*

# Pre-clone YOLOv5 repository for offline torch.hub usage
RUN git clone --depth 1 https://github.com/ultralytics/yolov5 /app/yolov5

COPY requirement.txt .

# Install PyTorch CPU variant to keep image size manageable
RUN pip install --no-cache-dir torch torchvision --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir -r requirement.txt

COPY . .

EXPOSE 8000

CMD ["python", "detect.py"]
