import os
import time
import base64
import signal
import atexit
import logging
from dataclasses import dataclass
from typing import Optional, Dict, Any, List, Set

import cv2
import numpy as np
from flask import Flask, jsonify
from flask_socketio import SocketIO, emit
from ultralytics import YOLO
from flask_socketio import join_room
# -----------------------
# Config & Constants
# -----------------------
@dataclass
class StreamConfig:
    model_path: str = os.getenv("YOLO_MODEL", "best.pt")
    default_source: str = os.getenv("VIDEO_SRC", "0")  # camera index or rtsp/http url
    conf_threshold: float = float(os.getenv("CONF_THRES", "0.25"))
    iou_threshold: float = float(os.getenv("IOU_THRES", "0.45"))
    max_fps: int = int(os.getenv("MAX_FPS", "25"))
    frame_width: int = int(os.getenv("FRAME_WIDTH", "960"))
    frame_height: int = int(os.getenv("FRAME_HEIGHT", "540"))
    jpeg_quality: int = int(os.getenv("JPEG_QUALITY", "80"))

config = StreamConfig()

VEHICLE_CLASSES: Set[int] = {0, 1, 2, 3}

# A rectangular ROI near the bottom (edit to your gate position)
ROI_POLY = np.array([[0, 0], [960, 0], [960, 540], [0, 540]], dtype=np.int32)
ARRIVAL_COOLDOWN_SEC = float(os.getenv("ARRIVAL_COOLDOWN", "2.0"))
MIN_BOX_AREA = int(os.getenv("MIN_BOX_AREA", "5000"))

# Socket events
class Events:
    FRAME = "frame"
    DETECTIONS = "detections"
    STATUS = "status"
    STATS = "stats"
    ERROR = "error"
    VEHICLE_ARRIVAL = "vehicle_arrival"

# Logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("smartgate")

# -----------------------
# Flask & Socket.IO
# -----------------------
app = Flask(__name__)
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "secret-stream-key")
socketio = SocketIO(
    app,
    cors_allowed_origins="*",
    async_mode="threading",
    ping_timeout=60,
    ping_interval=25,
    # logger=True,
    # engineio_logger=True,
)

# Lazy model
_model: Optional[YOLO] = None

def get_model() -> YOLO:
    global _model
    if _model is None:
        logger.info(f"Loading YOLO model: {config.model_path}")
        _model = YOLO(config.model_path)
    return _model

# -----------------------
# Utilities
# -----------------------

def point_in_roi(x1: int, y1: int, x2: int, y2: int) -> bool:
    cx, cy = (x1 + x2) // 2, (y1 + y2) // 2
    return cv2.pointPolygonTest(ROI_POLY, (int(cx), int(cy)), False) >= 0


def device_index():
    try:
        import torch  # type: ignore
        return 0 if torch.cuda.is_available() else "cpu"
    except Exception:
        return "cpu"

# -----------------------
# Streaming Worker
# -----------------------
import threading

class StreamWorker(threading.Thread):
    def __init__(self, source: str, room: Optional[str] = None):
        super().__init__(daemon=True)
        self.source = int(source) if source.isdigit() else source
        self.room = room
        self.stop_event = threading.Event()
        self.cap: Optional[cv2.VideoCapture] = None
        self.last_frame_time = 0.0
        self.frame_interval = 1.0 / config.max_fps
        self._last_arrival_ts = 0.0

    def run(self):
        try:
            self._init_capture()
            while not self.stop_event.is_set():
                ok = self._process_frame()
                if not ok:
                    break
                self._throttle()
        except Exception as e:
            logger.exception("Worker error")
            self._emit_error(f"Worker error: {str(e)}")
        finally:
            self._cleanup()

    def _init_capture(self):
        max_retries = 3
        for i in range(max_retries):
            # MSMF thường mở được camera nhưng sau đó lỗi OnReadSample khi
            # chạy đồng thời với camera browser. DirectShow ổn định hơn trên
            # Windows; URL/RTSP và hệ điều hành khác giữ backend mặc định.
            if os.name == "nt" and isinstance(self.source, int):
                self.cap = cv2.VideoCapture(self.source, cv2.CAP_DSHOW)
            else:
                self.cap = cv2.VideoCapture(self.source)
            if self.cap.isOpened():
                self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                self.cap.set(cv2.CAP_PROP_FPS, config.max_fps)
                socketio.emit(Events.STATUS, {"ok": True, "msg": f"Streaming {self.source}", "room_id": self.room}, room=self.room)
                return
            time.sleep(1)
        raise RuntimeError("Failed to open video source")

    def _process_frame(self) -> bool:
        assert self.cap is not None
        ret, frame = self.cap.read()
        if not ret:
            logger.warning("❌ Failed to read frame from camera")
            return False
        
        logger.info(f"✅ Frame captured: {frame.shape}")
        
        # Debug configuration
        logger.info(f"🔧 Config: conf_threshold={config.conf_threshold}, iou_threshold={config.iou_threshold}")
        try:
            logger.info(f"🔧 VEHICLE_CLASSES={VEHICLE_CLASSES}")
            logger.info(f"🔧 MIN_BOX_AREA={MIN_BOX_AREA}")
            logger.info(f"🔧 ARRIVAL_COOLDOWN_SEC={ARRIVAL_COOLDOWN_SEC}")
        except NameError as e:
            logger.error(f"❌ Config variable not defined: {e}")

        # Inference
        t0 = time.time()
        try:
            results = get_model().predict(
                frame,
                conf=config.conf_threshold,
                iou=config.iou_threshold,
                verbose=False,
                device=device_index(),
            )
        except Exception as e:
            logger.error(f"Inference error: {e}")
            return True
        infer_ms = (time.time() - t0) * 1000.0

        result = results[0]
        detections: List[Dict[str, Any]] = []
        if result.boxes is not None:
            logger.info(f"🔍 Total raw detections: {len(result.boxes)}")
            
            for i, box in enumerate(result.boxes):
                cls_id = int(box.cls[0])
                conf = float(box.conf[0])
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                area = (x2 - x1) * (y2 - y1)
                class_name = result.names[cls_id] if hasattr(result, "names") and cls_id in result.names else str(cls_id)
                
                logger.info(f"  Detection {i}: class_id={cls_id}, class_name={class_name}, conf={conf:.3f}, area={area}, bbox=[{x1},{y1},{x2},{y2}]")
                
                # Check vehicle class
                if cls_id not in VEHICLE_CLASSES:
                    logger.info(f"    ❌ Skipped: class_id {cls_id} not in VEHICLE_CLASSES {VEHICLE_CLASSES}")
                    continue
                
                # Check area
                if area < MIN_BOX_AREA:
                    logger.info(f"    ❌ Skipped: area {area} < MIN_BOX_AREA {MIN_BOX_AREA}")
                    continue
                
                # Check ROI
                roi_result = point_in_roi(x1, y1, x2, y2)
                if not roi_result:

                    logger.info(f"    ❌ Skipped: bbox not in ROI {x1, y1, x2, y2}")
                    continue
                
                logger.info(f"    ✅ Passed all filters")
                
                det = {
                    "class_id": cls_id,
                    "class_name": class_name,
                    "confidence": round(conf, 3),
                    "bbox": [x1, y1, x2, y2],
                    "area": area,
                }
                detections.append(det)

        logger.info(f"📊 Final detections count: {len(detections)}")
        logger.info(f"📊 Detections by class: {[det['class_name'] for det in detections]}")

        # Lọc detections chỉ cho xe máy (class_id=3) hoặc xe hơi (class_id=2)
        relevant_detections = [det for det in detections if det["class_id"] in [2, 3]]  # 2: car, 3: motorcycle
        logger.info(f"🎯 Relevant detections (cars/motorcycles): {len(relevant_detections)}")
        logger.info(f"🎯 Relevant vehicle types: {[det['class_name'] for det in relevant_detections]}")

        # Emit arrival (debounced) chỉ khi có xe máy hoặc xe hơi
        now = time.time()
        time_since_last = now - self._last_arrival_ts
        logger.info(f"⏱️  Time since last arrival: {time_since_last:.1f}s, cooldown: {ARRIVAL_COOLDOWN_SEC}s")
        
        if relevant_detections:
            logger.info(f"🚗 Found {len(relevant_detections)} relevant vehicles")
            if time_since_last >= ARRIVAL_COOLDOWN_SEC:
                logger.info(f"✅ Cooldown passed, sending notification...")
                try:
                    preview = cv2.resize(frame, (480, 270))
                    _, buf = cv2.imencode(".jpg", preview, [int(cv2.IMWRITE_JPEG_QUALITY), 70])
                    b64_preview = base64.b64encode(buf).decode("utf-8")
                except Exception as e:
                    logger.error(f"Preview encoding error: {e}")
                    b64_preview = ""
                
                # Thêm thông tin loại xe vào payload để làm rõ thông báo
                vehicle_types = list(set(det["class_name"] for det in relevant_detections))
                
                socketio.emit(
                    Events.VEHICLE_ARRIVAL,
                    {
                        "room_id": self.room,
                        "timestamp": int(now * 1000),
                        "count": len(relevant_detections),
                        "vehicle_types": vehicle_types,  # Ví dụ: ["car", "motorcycle"]
                        "detections": relevant_detections[:5],
                        "preview": b64_preview,
                        "inference_ms": round(infer_ms, 2),
                    },
                    room=self.room,
                )
                self._last_arrival_ts = now
                logger.info(f"🚗 Thông báo gửi: Phát hiện {len(relevant_detections)} xe (loại: {vehicle_types})")
            else:
                logger.info(f"⏸️  Skipped notification due to cooldown ({time_since_last:.1f}s < {ARRIVAL_COOLDOWN_SEC}s)")
        else:
            logger.info(f"🚫 No relevant vehicles detected")

        # Stream plotted frame (giữ nguyên, plot tất cả detections)
        try:
            plotted = result.plot()
            plotted = cv2.resize(plotted, (config.frame_width, config.frame_height))

            # === VẼ ROI LÊN ẢNH ===
            # Nếu ROI_POLY được định nghĩa theo kích thước 960x540 giống config mặc định
            roi_poly_vis = ROI_POLY.copy()
            cv2.polylines(plotted, [roi_poly_vis], isClosed=True, color=(0, 255, 255), thickness=2)
            cv2.putText(plotted, "ROI", tuple(ROI_POLY[0]), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2, cv2.LINE_AA)
            # === HẾT VẼ ROI ===

            _, buffer = cv2.imencode('.jpg', plotted, [int(cv2.IMWRITE_JPEG_QUALITY), config.jpeg_quality])
            frame_b64 = base64.b64encode(buffer).decode("utf-8")
            logger.info(f"📤 Emitting frame to room: {self.room}, size: {len(frame_b64)} bytes")
            socketio.emit(Events.FRAME, {"image": f"{frame_b64}"}, room=self.room)

            # Save frame to disk for debugging
            # filename = f"frame_{int(time.time())}.jpg"
            # cv2.imwrite(filename, plotted)
            # logger.info(f"💾 Frame saved to {filename}")
        except Exception as e:
            logger.error(f"❌ Frame emission error: {e}")
            self._emit_error(f"Frame emission error: {str(e)}")

        # Emit detections (giữ nguyên tất cả detections, nhưng có thể lọc nếu cần)
        socketio.emit(Events.DETECTIONS, {
            "room_id": self.room,
            "timestamp": int(time.time() * 1000),
            "inference_ms": round(infer_ms, 2),
            "detection_count": len(detections),
            "detections": detections,
        }, room=self.room)

        return True

    def _throttle(self):
        now = time.time()
        elapsed = now - self.last_frame_time
        if elapsed < (self.frame_interval):
            socketio.sleep(self.frame_interval - elapsed)
        self.last_frame_time = time.time()

    def _emit_error(self, message: str):
        socketio.emit(Events.ERROR, {"msg": message, "room_id": self.room}, room=self.room)

    def _cleanup(self):
        if self.cap is not None:
            self.cap.release()
        socketio.emit(Events.STATUS, {"ok": True, "msg": "Streaming stopped", "room_id": self.room}, room=self.room)

    def stop(self):
        self.stop_event.set()

# -----------------------
# Worker Manager
# -----------------------
class WorkerManager:
    def __init__(self):
        self._workers: Dict[str, StreamWorker] = {}
        self._lock = threading.RLock()

    def start_worker(self, room_id: str, source: str) -> bool:
        with self._lock:
            self.stop_worker(room_id, wait=True)
            try:
                worker = StreamWorker(source=source, room=room_id)
                self._workers[room_id] = worker
                worker.start()
                logger.info(f"Started worker for room {room_id}")
                return True
            except Exception as e:
                logger.error(f"Failed to start worker {room_id}: {e}")
                return False

    def stop_worker(self, room_id: str, wait: bool = False) -> bool:
        with self._lock:
            worker = self._workers.get(room_id)
            if not worker:
                return False
            worker.stop()
            if wait:
                worker.join(timeout=5)
            self._workers.pop(room_id, None)
            logger.info(f"Stopped worker {room_id}")
            return True

    def active_rooms(self) -> List[str]:
        with self._lock:
            return list(self._workers.keys())

    def stop_all(self):
        with self._lock:
            for rid in list(self._workers.keys()):
                self.stop_worker(rid, wait=True)

worker_manager = WorkerManager()

# -----------------------
# Socket Events
# -----------------------
@socketio.on("connect")
def on_connect():
    emit(Events.STATUS, {"ok": True, "msg": "Connected to SmartGate"})

@socketio.on('join')
def on_join(room):
    join_room(room)
    logger.info(f"🏠 Client joined room: {room}")
    emit(Events.STATUS, {'ok': True, 'msg': f'Joined room {room}', 'room_id': room})

@socketio.on("app_ping")
def on_app_ping(data):
    emit("app_pong", {"ok": True, "echo": data, "server_ts": int(time.time()*1000)})

@socketio.on("get_stream_status")
def on_get_stream_status(data: Optional[Dict[str, Any]] = None):
    room = (data or {}).get("room_id")
    emit(Events.STATUS, {"ok": True, "msg": "stream status", "active_rooms": worker_manager.active_rooms(), "room_id": room}, room=room)

@socketio.on("license_plate_capture")
def on_license_plate_capture(data: Optional[Dict[str, Any]] = None):
    try:
        if not data or "image" not in data:
            emit(Events.ERROR, {"msg": "invalid capture payload"}); return
        b64 = data["image"]
        ts = data.get("timestamp", int(time.time()*1000))
        if os.getenv("SAVE_CAPTURES", "1") == "1":
            img_bytes = base64.b64decode(b64)
            np_img = np.frombuffer(img_bytes, dtype=np.uint8)
            img = cv2.imdecode(np_img, cv2.IMREAD_COLOR)
            if img is not None:
                name = f"capture_{ts}.jpg"
                cv2.imwrite(name, img)
                logger.info(f"💾 Capture saved: {name}")
        emit(Events.STATUS, {"ok": True, "msg": "capture received", "room_id": data.get("room_id")})
    except Exception as e:
        emit(Events.ERROR, {"msg": f"capture error: {e}"})


@socketio.on("start_stream")
def on_start_stream(data: Optional[Dict[str, Any]] = None):
    # Validation
    if not data or not isinstance(data, dict):
        emit(Events.ERROR, {"msg": "Invalid request"})
        return
    
    room_id = data.get("room_id")
    source = data.get("source", config.default_source)
    
    if not room_id:
        emit(Events.ERROR, {"msg": "room_id is required"})
        return
    
    logger.info(f"🎬 Starting stream for room: {room_id}, source: {source}")
    
    # Join room trước khi start worker
    join_room(room_id)
    logger.info(f"🏠 Auto-joined room: {room_id}")
    
    # Start worker
    ok = worker_manager.start_worker(room_id, str(source))
    
    if ok:
        emit(Events.STATUS, {
            "ok": True, 
            "msg": f"Stream started {room_id}", 
            "source": source,
            "room_id": room_id
        })
        logger.info(f"✅ Worker started successfully for room {room_id}")
    else:
        emit(Events.ERROR, {"msg": f"Failed to start {room_id}"})
        logger.error(f"❌ Failed to start worker for room {room_id}")


@socketio.on("stop_stream")
def on_stop_stream(data: Optional[Dict[str, Any]] = None):
    room_id = (data or {}).get("room_id")
    if not room_id:
        emit(Events.ERROR, {"msg": "room_id is required"}); return
    ok = worker_manager.stop_worker(room_id, wait=True)
    if ok:
        emit(Events.STATUS, {"ok": True, "msg": f"Stream stopped {room_id}"})
    else:
        emit(Events.ERROR, {"msg": f"No active stream for {room_id}"})


# -----------------------
# REST
# -----------------------
@app.get("/health")
def health():
    return jsonify({
        "ok": True,
        "model": os.path.basename(config.model_path),
        "active_streams": len(worker_manager.active_rooms()),
        "conf_threshold": config.conf_threshold,
        "iou_threshold": config.iou_threshold,
    })
@app.get("/")
def hello():
    return jsonify({
        "ok": True,
        "model": os.path.basename(config.model_path),
        "active_streams": len(worker_manager.active_rooms()),
        "conf_threshold": config.conf_threshold,
        "iou_threshold": config.iou_threshold,
    })
# -----------------------
# Shutdown
# -----------------------

def cleanup():
    logger.info("Shutting down workers...")
    worker_manager.stop_all()

atexit.register(cleanup)
signal.signal(signal.SIGTERM, lambda s, f: cleanup())

if __name__ == "__main__":
    port = int(os.getenv("PORT", "8000"))
    debug = os.getenv("DEBUG", "False").lower() == "true"
    logger.info(f"Starting SmartGate on port {port}")
    logger.info(f"Model: {config.model_path}")
    logger.info(f"Default source: {config.default_source}")
    socketio.run(app, host="0.0.0.0", port=port, debug=debug, use_reloader=False)

