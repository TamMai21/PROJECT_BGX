"""
python_server.py – Python HTTP API server cho hệ thống quét Biển Số Xe.

Chạy server:
    python src/python_server.py [--host 127.0.0.1] [--port 5001] [--vehicle-model yolov8n.pt]

Endpoints:
    GET  /health    – kiểm tra server còn sống
    POST /analyze   – nhận { "image_base64": "..." }, trả JSON kết quả biển số xe
"""

from __future__ import annotations

import argparse
import base64
import logging
import os
import sys
import traceback
from contextlib import asynccontextmanager
from typing import Any, Optional

import cv2
import numpy as np

# ---------------------------------------------------------------------------
# Thêm thư mục src vào sys.path để import LicensePlateReader
# ---------------------------------------------------------------------------
_SRC_DIR = os.path.dirname(os.path.abspath(__file__))
if _SRC_DIR not in sys.path:
    sys.path.insert(0, _SRC_DIR)

try:
    from fastapi import FastAPI, HTTPException, UploadFile, File
    from fastapi.middleware.cors import CORSMiddleware
    from fastapi.responses import FileResponse
    from fastapi.staticfiles import StaticFiles
    import uvicorn
    from pydantic import BaseModel
except ImportError:
    print(
        "[ERROR] Thiếu thư viện. Vui lòng chạy:\n"
        "  pip install fastapi uvicorn pydantic python-multipart",
        file=sys.stderr,
    )
    sys.exit(1)

from license_plate_reader import LicensePlateReader

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%H:%M:%S",
)
log = logging.getLogger("python_server")

# ---------------------------------------------------------------------------
# Argument parsing
# ---------------------------------------------------------------------------

def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="LicensePlateReader HTTP API Server")
    parser.add_argument("--host", default="0.0.0.0", help="Địa chỉ lắng nghe")
    parser.add_argument("--port", type=int, default=5000, help="Port lắng nghe")

    # Tìm model: ưu tiên .onnx (nhẹ hơn) rồi mới .pt
    _root        = os.path.dirname(_SRC_DIR)
    _default_pt  = os.path.join(_root, "yolov8n.pt")
    _default_onnx = os.path.join(_root, "yolov8n.onnx")
    _default_vehicle_model = _default_onnx if os.path.exists(_default_onnx) else _default_pt
    
    _default_plate_onnx = os.path.join(_root, "plate_model.onnx")

    parser.add_argument("--vehicle-model", default=_default_vehicle_model,
                        help="Đường dẫn tới vehicle model (.pt hoặc .onnx)")
    parser.add_argument("--plate-model", default=_default_plate_onnx if os.path.exists(_default_plate_onnx) else None, 
                        help="Đường dẫn tới plate model (.onnx)")
    parser.add_argument("--vehicle-conf", type=float, default=0.25)
    parser.add_argument("--plate-conf",   type=float, default=0.25)
    parser.add_argument("--ocr-conf",     type=float, default=0.10)
    parser.add_argument(
        "--static-dir",
        default=os.path.join(_SRC_DIR, "static"),
        help="Thư mục chứa static HTML/JS (sử dụng trên Render)",
    )
    return parser.parse_args()


# ---------------------------------------------------------------------------
# Global state – model được load một lần khi server khởi động
# ---------------------------------------------------------------------------
_args: argparse.Namespace | None = None
_reader: LicensePlateReader | None = None


# ---------------------------------------------------------------------------
# Pydantic schemas
# ---------------------------------------------------------------------------

class AnalyzeRequest(BaseModel):
    image_base64: str           # raw base64 hoặc data URI "data:image/jpeg;base64,..."
    fast_mode: bool = True      # True: 1 OCR variant (nhanh), False: đa variants (chính xác hơn)
    max_width: int = 800        # Resize ảnh nếu rộng hơn (px), 0 = không resize


class Box(BaseModel):
    x1: float
    y1: float
    x2: float
    y2: float
    confidence: float


class Prediction(BaseModel):
    plate_number: str
    ocr_confidence: float
    method: str
    vehicle_box: Box
    plate_box: Box


class AnalyzeResponse(BaseModel):
    ok: bool
    count: int = 0
    predictions: list[Prediction] = []
    error: str | None = None


# ---------------------------------------------------------------------------
# FastAPI app
# ---------------------------------------------------------------------------

@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load model khi server khởi động."""
    global _reader
    assert _args is not None
    log.info("Đang load model, vui lòng chờ...")
    _reader = LicensePlateReader(
        vehicle_model_path=_args.vehicle_model,
        plate_model_path=_args.plate_model,
        vehicle_conf=_args.vehicle_conf,
        plate_conf=_args.plate_conf,
        ocr_conf=_args.ocr_conf,
    )
    log.info("Model đã sẵn sàng. Server đang chạy.")
    yield
    log.info("Server tắt.")


app = FastAPI(title="LicensePlateReader API Server", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Static file serving (Render deployment)
# ---------------------------------------------------------------------------

def _mount_static(application: FastAPI, static_dir: str) -> None:
    """Mount static/ folder và serve index.html tại /."""
    if not os.path.isdir(static_dir):
        log.warning("static-dir không tồn tại: %s (chế độ API-only)", static_dir)
        return

    assets_dir = os.path.join(static_dir, "assets")
    if os.path.isdir(assets_dir):
        application.mount("/assets", StaticFiles(directory=assets_dir), name="assets")

    index_file = os.path.join(static_dir, "index.html")

    @application.get("/", include_in_schema=False)
    def serve_index():
        if os.path.exists(index_file):
            return FileResponse(index_file)
        return {"message": "LicensePlateReader API – no frontend mounted"}


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------

@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "model_loaded": _reader is not None,
    }


@app.get("/", include_in_schema=False)
def root():
    """Root endpoint – Render sử dụng để health check."""
    return {"status": "ok", "service": "LicensePlateReader API"}


@app.post("/analyze", response_model=AnalyzeResponse)
def analyze(req: AnalyzeRequest) -> AnalyzeResponse:
    if _reader is None:
        raise HTTPException(status_code=503, detail="Model chưa được load")

    # ── 1. Giải mã base64 → numpy (không ghi disk) ───────────────────────
    b64 = req.image_base64
    if b64.startswith("data:image"):
        _, b64 = b64.split(",", 1)

    try:
        image_bytes = base64.b64decode(b64)
        arr = np.frombuffer(image_bytes, dtype=np.uint8)
        frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
    except Exception:
        raise HTTPException(status_code=400, detail="image_base64 không hợp lệ")

    if frame is None:
        raise HTTPException(status_code=400, detail="Không decode được ảnh")

    # ── 2. Resize ảnh quá lớn trước khi YOLO (giảm thời gian inference) ──
    max_w = req.max_width
    if max_w > 0 and frame.shape[1] > max_w:
        scale = max_w / frame.shape[1]
        new_h = int(frame.shape[0] * scale)
        frame = cv2.resize(frame, (max_w, new_h), interpolation=cv2.INTER_LINEAR)
        log.debug("Resized to %dx%d", max_w, new_h)

    # ── 3. Phân tích ────────────────────────────────────────────────────
    try:
        predictions = _reader.read_plates_from_frame(
            frame,
            fast_mode=req.fast_mode,
        )
        return AnalyzeResponse(
            ok=True,
            count=len(predictions),
            predictions=[
                Prediction(
                    plate_number=p.plate_number,
                    ocr_confidence=p.ocr_confidence,
                    method=p.method,
                    vehicle_box=Box(
                        x1=p.vehicle_box.x1,
                        y1=p.vehicle_box.y1,
                        x2=p.vehicle_box.x2,
                        y2=p.vehicle_box.y2,
                        confidence=p.vehicle_box.confidence,
                    ),
                    plate_box=Box(
                        x1=p.plate_box.x1,
                        y1=p.plate_box.y1,
                        x2=p.plate_box.x2,
                        y2=p.plate_box.y2,
                        confidence=p.plate_box.confidence,
                    ),
                )
                for p in predictions
            ],
        )
    except Exception as exc:
        log.error("Lỗi phân tích: %s\n%s", exc, traceback.format_exc())
        return AnalyzeResponse(ok=False, error=str(exc))


@app.post("/detect")
async def detect_plate(image: Optional[UploadFile] = File(None), file: Optional[UploadFile] = File(None)):
    if _reader is None:
        raise HTTPException(status_code=503, detail="Model chưa được load")
    
    upload_target = image or file
    if upload_target is None:
        return {"plate": "unknown", "EC": -1}
    
    try:
        contents = await upload_target.read()
        arr = np.frombuffer(contents, dtype=np.uint8)
        frame = cv2.imdecode(arr, cv2.IMREAD_COLOR)
        if frame is None:
            return {"plate": "unknown", "EC": -1}
        
        predictions = _reader.read_plates_from_frame(frame, fast_mode=False)
        if predictions and len(predictions) > 0:
            # Ưu tiên lấy biển đầy đủ ký tự (≥7 ký tự như 30F55775) và có độ tin cậy cao nhất
            predictions.sort(key=lambda p: (len(p.plate_number) >= 7, len(p.plate_number), p.ocr_confidence), reverse=True)
            best = predictions[0]
            plate_str = best.plate_number
            v_type = getattr(best, 'vehicle_type', 'Xe máy')
            log.info("✅ [YOLOv8 DETECT] Phát hiện biển số: %s - Loai xe: %s", plate_str, v_type)
            
            return {
                "plate": plate_str,
                "EC": 1,
                "vehicle": {
                    "type": v_type,
                    "score": round(best.ocr_confidence, 2)
                },
                "DT": {
                    "plate": plate_str,
                    "vehicle": {
                        "type": v_type,
                        "score": round(best.ocr_confidence, 2)
                    }
                }
            }
        return {"plate": "unknown", "EC": -1}
    except Exception as exc:
        log.error("Lỗi detect: %s", exc)
        return {"plate": "unknown", "EC": -1, "error": str(exc)}


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

if __name__ == "__main__":
    _args = parse_args()
    log.info("Python PlateReader Server khởi động tại http://%s:%d", _args.host, _args.port)
    log.info("Vehicle Model: %s", _args.vehicle_model)
    log.info("Plate Model: %s", _args.plate_model)
    log.info("Static dir: %s", _args.static_dir)
    _mount_static(app, _args.static_dir)
    uvicorn.run(app, host=_args.host, port=_args.port, log_level="warning")
