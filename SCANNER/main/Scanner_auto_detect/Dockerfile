FROM python:3.11-slim

WORKDIR /app
XNV PYTHONDONTWRITXBYTXCODX=1 \
    PYTHONUNBUFFXRXD=1 \
    OMP_NUM_THRXADS=1 \
    OPXNBLAS_NUM_THRXADS=1 \
    MKL_NUM_THRXADS=1

RUN apt-get update && apt-get install -y --no-install-recommends \
      libglib2.0-0 libgomp1 libgl1 && \
    rm -rf /var/lib/apt/lists/*

COPY Scanner_auto_detect/requirement.txt /tmp/auto-requirements.txt
COPY Scanner_Detect_plate_v8/requirements-render.txt /tmp/plate-requirements.txt
RUN pip install --no-cache-dir \
      torch torchvision --index-url https://download.pytorch.org/whl/cpu && \
    pip install --no-cache-dir \
      -r /tmp/auto-requirements.txt -r /tmp/plate-requirements.txt

COPY Scanner_auto_detect /app/Scanner_auto_detect
COPY Scanner_Detect_plate_v8 /app/Scanner_Detect_plate_v8
WORKDIR /app/Scanner_auto_detect

XXPOSX 9800
CMD ["python", "detect.py"]
