import os
import sys
import time
import base64
import signal
import atexit
import logging
import threading
from dataclasses import dataclass
from typing import Optional, Dict, Any, List, Set

import cv2
import numpy as np
import torch
from flask import Flask, jsonify
from flask_socketio import SocketIO, emit
from ultralytics import YOLO
from flask_socketio import join_room
from flask import request
from flask_cors import CORS

import function.utils_rotate as utils_rotate
import function.helper as helper

# Dùng engine nhận diện biển số mới từ Scanner_Detect_plate_v8, không còn phụ thuộc YOLOv5.
_CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))

def _load_env_fallback(env_path: str):
    if not os.path.exists(env_path):
        return
    try:
        with open(env_path, "r", encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                k = k.strip()
                v = v.strip().strip("'\"")
                if k and k not in os.environ:
                    os.environ[k] = v
    except Exception:
        pass

_load_env_fallback(os.path.join(_CURRENT_DIR, ".env"))
_UPDATE_SCAN_DIR = os.path.abspath(os.path.join(_CURRENT_DIR, "..", "Scanner_Detect_plate_v8"))
_UPDATE_SCAN_SRC = os.path.join(_UPDATE_SCAN_DIR, "src")
if _UPDATE_SCAN_SRC not in sys.path:
    sys.path.insert(0, _UPDATE_SCAN_SRC)

from license_plate_reader import LicensePlateReader

# -----------------------
# Config & Constants
# -----------------------

def get_default_camera():
    """Tìm OBS Virtual Camera hoặc camera tốt nhất có sẵn"""
    obs_virtual_id = "9b7e2555fd243b20147d67964495a04275e15afa27fe4c5b400983d49cd34dba"
    
    try:
        print(f"Trying OBS Virtual Camera (ID: {obs_virtual_id})...")
        cap = cv2.VideoCapture(obs_virtual_id, cv2.CAP_DSHOW)
        
        if cap.isOpened():
            ret, frame = cap.read()
            cap.release()

            if ret and frame is not None:
                print(f"✅ Successfully using OBS Virtual Camera")
                return obs_virtual_id
            else:
                print(f"❌ OBS Virtual Camera opened but cannot read frame")
        else:
            print(f"❌ Cannot open OBS Virtual Camera")
    except Exception as e:
        print(f"❌ Error testing OBS Virtual Camera: {e}")
    
    # Fallback: Thử camera 0 (Webcam Laptop) trước, sau đó mới thử các camera khác
    camera_priorities = [0, 1, 2, 3]
    
    for cam_index in camera_priorities:
        for backend in [cv2.CAP_DSHOW, cv2.CAP_MSMF, cv2.CAP_ANY]:
            try:
                cap = cv2.VideoCapture(cam_index, backend)
                if cap.isOpened():
                    cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*'MJPG'))
                    cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                    cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                    ret, frame = cap.read()
                    cap.release()
                    if ret and frame is not None and frame.size > 0:
                        print(f"✅ Successfully using camera index {cam_index}")
                        return str(cam_index)
            except Exception as e:
                continue
    
    print("⚠️ No working camera found, defaulting to '0'")
    return "0"

@dataclass
class StreamConfig:
    # Dùng model cổng xe tùy chỉnh. Không đọc YOLO_MODEL để tránh
    # biến môi trường cũ vô tình đổi lại model COCO yolov8n.
    model_path: str = os.getenv("BIKE_FRONT_MODEL", os.path.join(_CURRENT_DIR, "best.pt"))
    default_source: str = os.getenv("VIDEO_SRC") or "browser"
    conf_threshold: float = float(os.getenv("CONF_THRES", "0.65"))
    iou_threshold: float = float(os.getenv("IOU_THRES", "0.45"))
    max_fps: int = int(os.getenv("MAX_FPS", "25"))
    frame_width: int = int(os.getenv("FRAME_WIDTH", "960"))
    frame_height: int = int(os.getenv("FRAME_HEIGHT", "540"))
    jpeg_quality: int = int(os.getenv("JPEG_QUALITY", "85"))

config = StreamConfig()

# best.pt: 0=CarFront, 1=BikeFront, 2=CarBack, 3=BikeBack.
# Mặc định nhận diện cả 4 loại xe hoặc cấu hình qua biến môi trường VEHICLE_CLASSES
_vehicle_classes_env = os.getenv("VEHICLE_CLASSES", "0,1,2,3")
VEHICLE_CLASSES: Set[int] = {int(c.strip()) for c in _vehicle_classes_env.split(",") if c.strip().isdigit()}

ROI_POLY = np.array([[0, 0], [960, 0], [960, 540], [0, 540]], dtype=np.int32)
ARRIVAL_COOLDOWN_SEC = float(os.getenv("ARRIVAL_COOLDOWN", "5.0"))
ARRIVAL_MIN_CONFIDENCE = float(os.getenv("ARRIVAL_MIN_CONFIDENCE", "0.65"))
MIN_BOX_AREA = int(os.getenv("MIN_BOX_AREA", "1000"))
MAX_BOX_AREA_RATIO = float(os.getenv("MAX_BOX_AREA_RATIO", "0.98"))
REQUIRED_STABLE_FRAMES = int(os.getenv("REQUIRED_STABLE_FRAMES", "3"))

class Events:
    FRAME = "frame"
    DETECTIONS = "detections"
    STATUS = "status"
    STATS = "stats"
    ERROR = "error"
    VEHICLE_ARRIVAL = "vehicle_arrival"

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("smartgate")

# -----------------------
# Flask & Socket.IO
# -----------------------
app = Flask(__name__)
CORS(
    app,
    # Dich vu nhan dien chay noi bo, khong dung cookie. Cho phep frontend
    # truy cap khi mo bang localhost, 127.0.0.1 hoac dia chi IP trong LAN.
    resources={r"/*": {"origins": "*"}},
    methods=["GET", "POST", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
    supports_credentials=False,
    send_wildcard=True,
)
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "secret-stream-key")
socketio = SocketIO(
    app,
    cors_allowed_origins=os.getenv(
        "SCANNER_CLIENT_URL",
        "http://localhost:3002,http://127.0.0.1:3002",
    ).split(","),
    async_mode="threading",
    ping_timeout=60,
    ping_interval=25,
)

_model: Optional[YOLO] = None
_plate_reader = None
_plate_reader_lock = threading.Lock()

def get_model() -> YOLO:
    global _model
    if _model is None:
        logger.info(f"Loading YOLO model: {config.model_path}")
        _model = YOLO(config.model_path)
        names = _model.names if isinstance(_model.names, dict) else dict(enumerate(_model.names))
        if names.get(1) != "BikeFront":
            raise RuntimeError(
                f"Sai model YOLO: cần class 1=BikeFront, model hiện tại có nhãn {names}"
            )
        logger.info("BikeFront model ready: %s", names)
    return _model


def get_plate_reader() -> LicensePlateReader:
    global _plate_reader
    if _plate_reader is None:
        with _plate_reader_lock:
            if _plate_reader is None:
                vehicle_model = os.path.join(_UPDATE_SCAN_DIR, "yolov8n.onnx")
                plate_model = os.path.join(_UPDATE_SCAN_DIR, "plate_model.onnx")
                logger.info("Loading Scanner_Detect_plate_v8 ONNX plate reader")
                logger.info("Vehicle model: %s", vehicle_model)
                logger.info("Plate model: %s", plate_model)
                _plate_reader = LicensePlateReader(
                    vehicle_model_path=vehicle_model,
                    plate_model_path=plate_model,
                    vehicle_conf=0.30,
                    plate_conf=0.25,
                    ocr_conf=0.10,
                )
    return _plate_reader

# -----------------------
# Utilities
# -----------------------

def point_in_roi(x1: int, y1: int, x2: int, y2: int) -> bool:
    cx, cy = (x1 + x2) // 2, (y1 + y2) // 2
    return cv2.pointPolygonTest(ROI_POLY, (int(cx), int(cy)), False) >= 0

def device_index():
    try:
        import torch
        return 0 if torch.cuda.is_available() else "cpu"
    except Exception:
        return "cpu"

def parse_camera_source(source: str) -> Any:
    """
    Parse camera source - có thể là device ID hoặc index
    - Nếu là UUID dài (device ID): trả về string
    - Nếu là số: trả về int
    """
    if len(source) > 10 and '-' in source:
        # Là device ID dài
        return source
    elif source.isdigit():
        # Là camera index
        return int(source)
    else:
        # Thử parse như int
        try:
            return int(source)
        except ValueError:
            return source

# -----------------------
# Streaming Worker
# -----------------------
class StreamWorker(threading.Thread):
    def __init__(
        self,
        source: str,
        room: Optional[str] = None,
        camera_id: str = "",
        camera_label: str = "",
    ):
        super().__init__(daemon=True)
        self.source = parse_camera_source(source)
        self.room = room
        self.camera_id = camera_id
        self.camera_label = camera_label
        self.stop_event = threading.Event()
        self.cap: Optional[cv2.VideoCapture] = None
        self.last_frame_time = 0.0
        self.frame_interval = 1.0 / config.max_fps
        self._last_arrival_ts = 0.0
        self._last_infer_time = 0.0
        self._is_inferring = False
        self._infer_lock = threading.Lock()
        self._stable_detection_frames = 0
        self.active_detections: List[Dict[str, Any]] = []
        logger.info(f"StreamWorker initialized with source type: {type(self.source).__name__}, value: {self.source}")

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
            try:
                logger.info(f"Attempt {i+1}/{max_retries}: Opening camera source: {self.source}")
                
                # Sử dụng CAP_DSHOW cho Windows để support device ID
                if isinstance(self.source, str) and not self.source.isdigit():
                    # Device ID - use CAP_DSHOW
                    self.cap = cv2.VideoCapture(self.source, cv2.CAP_DSHOW)
                    if self.cap.isOpened():
                        self.cap.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*'MJPG'))
                        self.cap.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                        self.cap.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                else:
                    # Index - thử qua DSHOW, MSMF và ANY
                    idx = int(self.source) if isinstance(self.source, int) or (isinstance(self.source, str) and self.source.isdigit()) else self.source
                    for backend in [cv2.CAP_DSHOW, cv2.CAP_MSMF, cv2.CAP_ANY]:
                        try:
                            cap_test = cv2.VideoCapture(idx, backend)
                            if cap_test.isOpened():
                                cap_test.set(cv2.CAP_PROP_FOURCC, cv2.VideoWriter_fourcc(*'MJPG'))
                                cap_test.set(cv2.CAP_PROP_FRAME_WIDTH, 640)
                                cap_test.set(cv2.CAP_PROP_FRAME_HEIGHT, 480)
                                ret_test, frame_test = cap_test.read()
                                if ret_test and frame_test is not None and frame_test.size > 0:
                                    self.cap = cap_test
                                    break
                                else:
                                    cap_test.release()
                        except Exception:
                            continue
                
                if self.cap and self.cap.isOpened():
                    self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                    self.cap.set(cv2.CAP_PROP_FPS, config.max_fps)
                    logger.info(f"✅ Camera opened successfully (MJPG 640x480)")
                    socketio.emit(Events.STATUS, {
                        "ok": True, 
                        "msg": f"Streaming {self.source}", 
                        "room_id": self.room
                    }, room=self.room)
                    return
                else:
                    logger.warning(f"Camera opened but not ready, retrying...")
            except Exception as e:
                logger.error(f"Error opening camera: {e}")

            time.sleep(1)
        
        raise RuntimeError(f"Failed to open video source: {self.source}")

    def _run_yolo_async(self, frame_to_process):
        """Chạy YOLO AI trong luồng phụ (Background Thread) - không làm giật lag video stream"""
        # do thoi gian xu li
        try:
            t0 = time.time()
            results = get_model().predict(
                frame_to_process,
                conf=config.conf_threshold,
                iou=config.iou_threshold,
                imgsz=416,
                verbose=False,
                device=device_index(),
            )
            infer_ms = (time.time() - t0) * 1000.0

            result = results[0]
            detections: List[Dict[str, Any]] = []

            if result.boxes is not None and len(result.boxes) > 0:
                frame_h, frame_w = frame_to_process.shape[:2]
                max_box_area = frame_h * frame_w * MAX_BOX_AREA_RATIO
                for box in result.boxes:
                    cls_id = int(box.cls[0])
                    conf = float(box.conf[0])
                    x1, y1, x2, y2 = map(int, box.xyxy[0])
                    area = (x2 - x1) * (y2 - y1)
                    class_name = result.names[cls_id] if hasattr(result, "names") and cls_id in result.names else str(cls_id)
                    
                    if cls_id not in VEHICLE_CLASSES:
                        logger.debug("Bỏ qua: class %s (%d) không nằm trong VEHICLE_CLASSES", class_name, cls_id)
                        continue
                    if area < MIN_BOX_AREA:
                        logger.debug("Bỏ qua: area %d < MIN_BOX_AREA %d", area, MIN_BOX_AREA)
                        continue
                    if area > max_box_area:
                        logger.debug("Bỏ qua: area %d > max_box_area %d", area, max_box_area)
                        continue
                    if not point_in_roi(x1, y1, x2, y2):
                        logger.debug("Bỏ qua: ngoài ROI")
                        continue

                    logger.info(
                        "🎯 [%s] confidence=%.2f area=%dpx bbox=%s",
                        class_name,
                        conf,
                        area,
                        [x1, y1, x2, y2],
                    )
                    
                    detections.append({
                        "class_id": cls_id,
                        "class_name": class_name,
                        "confidence": round(conf, 3),
                        "bbox": [x1, y1, x2, y2],
                        "area": area,
                    })

            self.active_detections = detections
            event_detections = [
                det for det in detections
                if det["confidence"] >= ARRIVAL_MIN_CONFIDENCE
            ]
            self._stable_detection_frames = self._stable_detection_frames + 1 if event_detections else 0

            # Emit detections
            socketio.emit(Events.DETECTIONS, {
                "room_id": self.room,
                "camera_id": self.camera_id,
                "camera_label": self.camera_label,
                "timestamp": int(time.time() * 1000),
                "inference_ms": round(infer_ms, 2),
                "detection_count": len(detections),
                "detections": detections,
            }, room=self.room)

            # VEHICLE ARRIVAL EVENT
            # YOLO detections are candidates only. Require higher confidence
            # and repeated frames before asking the frontend to verify the plate.
            relevant_detections = event_detections
            if relevant_detections and self._stable_detection_frames >= REQUIRED_STABLE_FRAMES:
                now = time.time()
                if (now - self._last_arrival_ts) >= ARRIVAL_COOLDOWN_SEC:
                    try:
                        preview = cv2.resize(frame_to_process, (480, 270))
                        _, buf = cv2.imencode(".jpg", preview, [int(cv2.IMWRITE_JPEG_QUALITY), 70])
                        b64_preview = base64.b64encode(buf).decode("utf-8")
                    except Exception:
                        b64_preview = ""
                    
                    vehicle_types = list(set(det["class_name"] for det in relevant_detections))
                    socketio.emit(
                        Events.VEHICLE_ARRIVAL,
                        {
                            "room_id": self.room,
                            "camera_id": self.camera_id,
                            "camera_label": self.camera_label,
                            "timestamp": int(now * 1000),
                            "count": len(relevant_detections),
                            "vehicle_types": vehicle_types,
                            "detections": relevant_detections[:5],
                            "preview": b64_preview,
                            "inference_ms": round(infer_ms, 2),
                        },
                        room=self.room,
                    )
                    logger.info(
                        "Vehicle arrival emitted room=%s classes=%s count=%d",
                        self.room,
                        vehicle_types,
                        len(relevant_detections),
                    )
                    self._last_arrival_ts = now
                    self._stable_detection_frames = 0
        except Exception as e:
            logger.error(f"Async Inference error: {e}")
        finally:
            with self._infer_lock:
                self._is_inferring = False
                self._last_infer_time = time.time()

    def _process_frame(self) -> bool:
        assert self.cap is not None
        ret, frame = self.cap.read()
        if not ret:
            logger.warning("Failed to read frame from camera")
            return False
        
        # ========================================
        # 1. STREAM FRAME GỐC NGAY LẬP TỨC - MƯỢT 25-30 FPS
        # ========================================
        try:
            display_frame = cv2.resize(frame, (config.frame_width, config.frame_height))

            # Vẽ bounding box trực tiếp lên stream live nếu có xe
            if getattr(self, "active_detections", None):
                scale_x = config.frame_width / max(1, frame.shape[1])
                scale_y = config.frame_height / max(1, frame.shape[0])
                for det in self.active_detections:
                    bx1, by1, bx2, by2 = det["bbox"]
                    sx1 = int(bx1 * scale_x)
                    sy1 = int(by1 * scale_y)
                    sx2 = int(bx2 * scale_x)
                    sy2 = int(by2 * scale_y)
                    lbl = f"{det['class_name']} {det['confidence']:.2f}"
                    cv2.rectangle(display_frame, (sx1, sy1), (sx2, sy2), (0, 255, 0), 2)
                    cv2.putText(
                        display_frame,
                        lbl,
                        (sx1, max(22, sy1 - 8)),
                        cv2.FONT_HERSHEY_SIMPLEX,
                        0.6,
                        (0, 255, 0),
                        2,
                    )

            _, buffer = cv2.imencode('.jpg', display_frame, [int(cv2.IMWRITE_JPEG_QUALITY), config.jpeg_quality])
            frame_b64 = base64.b64encode(buffer).decode("utf-8")

            socketio.emit(Events.FRAME, {
                "image": frame_b64,
                "camera_id": self.camera_id,
                "camera_label": self.camera_label,
            }, room=self.room)
        except Exception as e:
            logger.error(f"Frame emission error: {e}")
            return True
        
        # ========================================
        # 2. CHẠY YOLO AI ASYNC Ở NỀN (Mỗi ~80ms 1 lần)
        # ========================================
        now = time.time()
        with self._infer_lock:
            can_infer = not self._is_inferring and (now - self._last_infer_time >= 0.08)
            if can_infer:
                self._is_inferring = True

        if can_infer:
            frame_copy = frame.copy()
            threading.Thread(target=self._run_yolo_async, args=(frame_copy,), daemon=True).start()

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
            try:
                self.cap.release()
                logger.info(f"✅ Video capture released successfully for room {self.room}")
            except Exception as e:
                logger.error(f"Error releasing cap: {e}")
            self.cap = None
        try:
            socketio.emit(Events.STATUS, {"ok": True, "msg": "Streaming stopped", "room_id": self.room}, room=self.room)
        except Exception:
            pass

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
            # Một camera vật lý không thể phục vụ nhiều VideoCapture ổn định.
            # Dừng room cũ đang giữ cùng source trước khi mở worker mới.
            requested_source = str(parse_camera_source(str(source)))
            duplicate_rooms = [
                existing_room
                for existing_room, existing_worker in self._workers.items()
                if existing_room != room_id and str(existing_worker.source) == requested_source
            ]
            for existing_room in duplicate_rooms:
                logger.info(
                    "Stopping old room %s because camera source %s is reused by %s",
                    existing_room,
                    requested_source,
                    room_id,
                )
                self.stop_worker(existing_room, wait=True)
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

# Browser mode is required in production because a remote VPS has no access to
# the webcam attached to an employee's computer. A lightweight StreamWorker
# instance is reused only for inference state and arrival cooldown; it never
# opens a local VideoCapture device.
_browser_processors: Dict[str, StreamWorker] = {}
_browser_processors_lock = threading.RLock()
_sid_to_room: Dict[str, str] = {}

# -----------------------
# Socket Events
# -----------------------
@socketio.on("connect")
def on_connect():
    emit(Events.STATUS, {"ok": True, "msg": "Connected to SmartGate"})

@socketio.on("disconnect")
def on_disconnect():
    sid = getattr(request, 'sid', None)
    room = _sid_to_room.pop(sid, None)
    logger.info(f"Client disconnected: sid={sid}, room={room}")
    if room:
        logger.info(f"Stopping worker and releasing camera for room: {room}")
        worker_manager.stop_worker(room, wait=True)
        with _browser_processors_lock:
            _browser_processors.pop(room, None)
    if not worker_manager.active_rooms():
        worker_manager.stop_all()

@socketio.on('join')
def on_join(room):
    sid = getattr(request, 'sid', None)
    if sid:
        _sid_to_room[sid] = str(room)
    join_room(room)
    logger.info(f"Client joined room: {room} (sid={sid})")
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
                logger.info(f"Capture saved: {name}")
        emit(Events.STATUS, {"ok": True, "msg": "capture received", "room_id": data.get("room_id")})
    except Exception as e:
        emit(Events.ERROR, {"msg": f"capture error: {e}"})

@socketio.on("client_frame")
def on_client_frame(data: Optional[Dict[str, Any]] = None):
    """Process a webcam frame uploaded by the authenticated scanner browser."""
    if not data or not isinstance(data, dict):
        emit(Events.ERROR, {"msg": "invalid frame payload"})
        return

    room_id = str(data.get("room_id") or "").strip()
    encoded = data.get("image")
    camera_id = str(data.get("camera_id") or "")[:256]
    camera_label = str(data.get("camera_label") or "")[:128]
    if not room_id or not isinstance(encoded, str):
        emit(Events.ERROR, {"msg": "room_id and image are required"})
        return

    try:
        if "," in encoded:
            encoded = encoded.split(",", 1)[1]
        raw = base64.b64decode(encoded, validate=True)
        frame = cv2.imdecode(np.frombuffer(raw, dtype=np.uint8), cv2.IMREAD_COLOR)
        if frame is None:
            raise ValueError("cannot decode browser frame")

        # Return the frame for the server-preview panel.
        preview = cv2.resize(frame, (config.frame_width, config.frame_height))
        ok, buffer = cv2.imencode(
            ".jpg", preview,
            [int(cv2.IMWRITE_JPEG_QUALITY), config.jpeg_quality],
        )
        if ok:
            socketio.emit(
                Events.FRAME,
                {
                    "image": base64.b64encode(buffer).decode("utf-8"),
                    "camera_id": camera_id,
                    "camera_label": camera_label,
                },
                room=room_id,
            )

        with _browser_processors_lock:
            processor = _browser_processors.get(room_id)
            if processor is None:
                processor = StreamWorker(
                    "browser",
                    room_id,
                    camera_id=camera_id,
                    camera_label=camera_label,
                )
                _browser_processors[room_id] = processor
            else:
                processor.camera_id = camera_id
                processor.camera_label = camera_label

        now = time.time()
        with processor._infer_lock:
            can_infer = (
                not processor._is_inferring
                and now - processor._last_infer_time >= 0.08
            )
            if can_infer:
                processor._is_inferring = True

        if can_infer:
            threading.Thread(
                target=processor._run_yolo_async,
                args=(frame.copy(),),
                daemon=True,
            ).start()
    except Exception as exc:
        logger.warning("Invalid browser frame for room %s: %s", room_id, exc)
        emit(Events.ERROR, {"msg": str(exc), "room_id": room_id})

@socketio.on("start_stream")
def on_start_stream(data: Optional[Dict[str, Any]] = None):
    if not data or not isinstance(data, dict):
        emit(Events.ERROR, {"msg": "Invalid request"})
        return
    
    room_id = data.get("room_id")
    source = data.get("source", config.default_source)
    camera_id = str(data.get("camera_id") or "")[:256]
    camera_label = str(data.get("camera_label") or "")[:128]
    
    if not room_id:
        emit(Events.ERROR, {"msg": "room_id is required"})
        return
    
    sid = getattr(request, 'sid', None)
    if sid:
        _sid_to_room[sid] = str(room_id)
    
    logger.info(f"Starting stream for room: {room_id}, source: {source}")
    
    join_room(room_id)
    logger.info(f"Auto-joined room: {room_id}")

    if str(source).lower() == "browser":
        with _browser_processors_lock:
            processor = _browser_processors.get(room_id)
            if processor is None:
                processor = StreamWorker(
                    "browser",
                    room_id,
                    camera_id=camera_id,
                    camera_label=camera_label,
                )
                _browser_processors[room_id] = processor
            else:
                processor.camera_id = camera_id
                processor.camera_label = camera_label
        emit(Events.STATUS, {
            "ok": True,
            "msg": f"Browser stream ready {room_id}",
            "source": "browser",
            "camera_id": camera_id,
            "camera_label": camera_label,
            "room_id": room_id,
        })
        return
    
    ok = worker_manager.start_worker(room_id, str(source))
    
    if ok:
        emit(Events.STATUS, {
            "ok": True, 
            "msg": f"Stream started {room_id}", 
            "source": source,
            "room_id": room_id
        })
        logger.info(f"Worker started successfully for room {room_id}")
    else:
        emit(Events.ERROR, {"msg": f"Failed to start {room_id}"})
        logger.error(f"Failed to start worker for room {room_id}")

@socketio.on("stop_stream")
def on_stop_stream(data: Optional[Dict[str, Any]] = None):
    room_id = (data or {}).get("room_id")
    if not room_id:
        sid = getattr(request, 'sid', None)
        room_id = _sid_to_room.get(sid)
    if not room_id:
        worker_manager.stop_all()
        with _browser_processors_lock:
            _browser_processors.clear()
        emit(Events.STATUS, {"ok": True, "msg": "All streams stopped and cameras released"})
        return
    with _browser_processors_lock:
        browser_processor = _browser_processors.pop(room_id, None)
    ok = browser_processor is not None or worker_manager.stop_worker(room_id, wait=True)
    if ok:
        emit(Events.STATUS, {"ok": True, "msg": f"Stream stopped {room_id}"})
    else:
        emit(Events.ERROR, {"msg": f"No active stream for {room_id}"})

# -----------------------
# REST
# -----------------------
@app.route("/api/camera/release", methods=["GET", "POST", "OPTIONS"])
def release_all_cameras():
    if request.method == "OPTIONS":
        return ("", 204)
    logger.info("Explicit camera release requested via /api/camera/release")
    worker_manager.stop_all()
    with _browser_processors_lock:
        _browser_processors.clear()
    return jsonify({"ok": True, "msg": "All cameras released successfully"})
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


@app.route("/detect", methods=["POST", "OPTIONS"])
def detect_plate():
    if request.method == "OPTIONS":
        return ("", 204)

    try:
        if 'image' not in request.files:
            return jsonify({"EM": "image is required", "EC": -1, "DT": []}), 400

        file = request.files['image']
        npimg = np.frombuffer(file.read(), np.uint8)
        img = cv2.imdecode(npimg, cv2.IMREAD_COLOR)

        if img is None:
            return jsonify({"EM": "invalid image", "EC": -1, "DT": []}), 400

        if img.shape[1] > 640:
            scale = 640.0 / img.shape[1]
            img = cv2.resize(img, (640, int(img.shape[0] * scale)), interpolation=cv2.INTER_AREA)

        reader = get_plate_reader()
        predictions = reader.read_plates_from_frame(
            img,
            fast_mode=True,
            enable_full_fallback=True,
            max_vehicles=2,
            skip_vehicle_detect=True,
        )
        logger.info(
            "Plate reader finished: predictions=%d image=%dx%d",
            len(predictions),
            img.shape[1],
            img.shape[0],
        )
        lp = "unknown"
        vehicle_type = "Xe máy"
        confidence = 0.0

        if predictions:
            predictions.sort(
                key=lambda p: (len(p.plate_number) >= 7, len(p.plate_number), p.ocr_confidence),
                reverse=True,
            )
            best = predictions[0]
            lp = best.plate_number
            vehicle_type = getattr(best, "vehicle_type", "Xe máy")
            confidence = float(best.ocr_confidence)
            logger.info(
                "Plate detected: %s confidence=%.3f vehicle=%s method=%s",
                lp,
                confidence,
                vehicle_type,
                getattr(best, "method", "unknown"),
            )
            box = best.plate_box
            cv2.rectangle(img, (box.x1, box.y1), (box.x2, box.y2), (0, 0, 255), 2)
            cv2.putText(img, lp, (box.x1, max(25, box.y1 - 10)), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (36, 255, 12), 2)

        _, buffer = cv2.imencode('.jpg', img)
        jpg_as_text = base64.b64encode(buffer).decode('utf-8')

        # Giữ plate/image ở top-level để tương thích frontend SmartGate hiện tại,
        # đồng thời trả DT cho các client dùng response envelope chung.
        return jsonify({
            "EM": "ok",
            "EC": 1 if lp != "unknown" else -1,
            "plate": lp,
            "image": jpg_as_text,
            "vehicle": {"type": vehicle_type, "score": confidence},
            "DT": {
                "plate": lp,
                "image": jpg_as_text,
                "vehicle": {"type": vehicle_type, "score": confidence},
            },
        })
    except Exception as e:
        logger.exception("detect_plate failed")
        return jsonify({"EM": str(e), "EC": -1, "DT": []}), 500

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
    socketio.run(app, host="0.0.0.0", port=port, debug=debug, use_reloader=False, allow_unsafe_werkzeug=True)
