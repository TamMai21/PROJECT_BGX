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
    && rm -rf /var/lib/apt/lists/*

# Copy requirements.txt trước để tận dụng cache
COPY requirement.txt .

# Cài đặt Python packages từ requirements.txt
RUN pip install --no-cache-dir -r requirement.txt

# Copy toàn bộ source code
COPY . .

# Expose port
EXPOSE 5001

# Chạy ứng dụng
CMD ["python", "detach.py"]