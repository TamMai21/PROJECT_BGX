import os
import time
import base64
import signal
import atexit
import logging
from collections import deque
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

import function.utils_rotate as utils_rotate
import function.helper as helper

# -----------------------
# Config & Constants
# -----------------------

def _frame_spatial_std(frame) -> float:
    """Measure image detail without treating RGB channel differences as detail."""
    if frame is None or not frame.size:
        return 0.0
    gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
    return float(gray.std())


def _read_usable_camera_frame(cap, attempts=10):
    """Warm up camera and reject blank/solid-color frames."""
    last_frame = None
    for _ in range(attempts):
        ok, frame = cap.read()
        if ok and frame is not None and frame.size:
            last_frame = frame
            # A real camera image has luminance/color variation. Solid blue or
            # black virtual-camera placeholders have a near-zero std deviation.
            if _frame_spatial_std(frame) >= 5.0:
                return True, frame
        time.sleep(0.05)
    return False, last_frame


def get_default_camera():
    """Tìm OBS Virtual Camera hoặc camera tốt nhất có sẵn"""
    obs_virtual_id = "9b7e2555fd243b20147d67964495a04275e15afa27fe4c5b400983d49cd34dba"
    
    try:
        print(f"Trying OBS Virtual Camera (ID: {obs_virtual_id})...")
        cap = cv2.VideoCapture(obs_virtual_id, cv2.CAP_DSHOW)
        
        if cap.isOpened():
            ret, frame = _read_usable_camera_frame(cap)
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
    
    # Fallback: Thử các index camera khác
    # Webcam tích hợp thường là index 0. Chỉ chọn camera khi frame
    # có nội dung thật; cap.isOpened() không đủ vì camera ảo có thể
    # mở thành công nhưng chỉ trả màn hình xanh.
    camera_priorities = [0, 1, 2, 3]
    
    for cam_index in camera_priorities:
        try:
            print(f"Testing camera index {cam_index}...")
            cap = cv2.VideoCapture(cam_index, cv2.CAP_DSHOW)
            
            if cap.isOpened():
                ret, frame = _read_usable_camera_frame(cap)
                cap.release()
                
                if ret and frame is not None:
                    print(
                        f"✅ Successfully using camera index {cam_index} "
                        f"({frame.shape[1]}x{frame.shape[0]}, spatial_std={_frame_spatial_std(frame):.1f})"
                    )
                    return str(cam_index)
                else:
                    print(f"❌ Camera {cam_index} opened but cannot read frame")
            else:
                print(f"❌ Cannot open camera {cam_index}")
        except Exception as e:
            print(f"❌ Error testing camera {cam_index}: {e}")
            continue
    
    print("⚠️ No working camera found, defaulting to '0'")
    return "0"

@dataclass
class StreamConfig:
    model_path: str = os.getenv("YOLO_MODEL", "yolov8n.pt")
    default_source: str = os.getenv("VIDEO_SRC") or get_default_camera()
    conf_threshold: float = float(os.getenv("CONF_THRES", "0.25"))
    iou_threshold: float = float(os.getenv("IOU_THRES", "0.45"))
    max_fps: int = int(os.getenv("MAX_FPS", "25"))
    frame_width: int = int(os.getenv("FRAME_WIDTH", "960"))
    frame_height: int = int(os.getenv("FRAME_HEIGHT", "540"))
    jpeg_quality: int = int(os.getenv("JPEG_QUALITY", "85"))

config = StreamConfig()

VEHICLE_CLASSES: Set[int] = {2, 3, 5, 7}

ROI_POLY = np.array([[0, 0], [960, 0], [960, 540], [0, 540]], dtype=np.int32)
ARRIVAL_COOLDOWN_SEC = float(os.getenv("ARRIVAL_COOLDOWN", "15.0"))
MIN_BOX_AREA = int(os.getenv("MIN_BOX_AREA", "5000"))
CLASS_CONFIDENCE = {
    "bicycle": float(os.getenv("BICYCLE_CONF_THRES", "0.45")),
    "car": float(os.getenv("CAR_CONF_THRES", "0.45")),
    "motorcycle": float(os.getenv("MOTORCYCLE_CONF_THRES", "0.35")),
    # COCO YOLO nano commonly confuses close-up motorcycle fronts with these
    # large-vehicle classes, so require stronger evidence for them.
    "bus": float(os.getenv("BUS_CONF_THRES", "0.65")),
    "truck": float(os.getenv("TRUCK_CONF_THRES", "0.70")),
}
CLASSIFICATION_WINDOW = int(os.getenv("CLASSIFICATION_WINDOW", "8"))
MIN_CONFIRM_FRAMES = int(os.getenv("MIN_CONFIRM_FRAMES", "5"))

class Events:
    FRAME = "frame"
    DETECTIONS = "detections"
    STATUS = "status"
    STATS = "stats"
    ERROR = "server_error"
    VEHICLE_ARRIVAL = "vehicle_arrival"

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
)

_model: Optional[YOLO] = None
_plate_detector = None
_plate_reader = None

# YOLOv5 weights cũ cần cơ chế unpickle đầy đủ. PyTorch mới đổi
# weights_only=True mặc định nên cần đặt lại khi load model local tin cậy.
_original_torch_load = torch.load

def _load_legacy_yolov5_weights(*args, **kwargs):
    kwargs.setdefault("weights_only", False)
    return _original_torch_load(*args, **kwargs)

def get_model() -> YOLO:
    global _model
    if _model is None:
        logger.info(f"Loading YOLO model: {config.model_path}")
        _model = YOLO(config.model_path)
    return _model


def get_plate_models():
    global _plate_detector, _plate_reader
    if _plate_detector is None:
        logger.info("Loading plate detection models from local yolov5 weights")
        torch.load = _load_legacy_yolov5_weights
        _plate_detector = torch.hub.load('yolov5', 'custom', path='model/LP_detector.pt', source='local')
        _plate_reader = torch.hub.load('yolov5', 'custom', path='model/LP_ocr.pt', source='local')
        _plate_reader.conf = 0.60
    return _plate_detector, _plate_reader

# -----------------------
# Utilities
# -----------------------

def point_in_roi(x1: int, y1: int, x2: int, y2: int, frame_width: int, frame_height: int) -> bool:
    cx, cy = (x1 + x2) // 2, (y1 + y2) // 2
    roi = ROI_POLY.astype(np.float32).copy()
    roi[:, 0] *= frame_width / config.frame_width
    roi[:, 1] *= frame_height / config.frame_height
    return cv2.pointPolygonTest(roi, (int(cx), int(cy)), False) >= 0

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
import threading

class StreamWorker(threading.Thread):
    def __init__(self, source: str, room: Optional[str] = None):
        super().__init__(daemon=True)
        self.source = parse_camera_source(source)
        self.room = room
        self.stop_event = threading.Event()
        self.cap: Optional[cv2.VideoCapture] = None
        self.last_frame_time = 0.0
        self.frame_interval = 1.0 / config.max_fps
        self._last_arrival_ts = 0.0
        self._frame_count = 0
        self._class_history = deque(maxlen=max(CLASSIFICATION_WINDOW, MIN_CONFIRM_FRAMES))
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
        requested_source = self.source
        candidate_sources = [requested_source]
        if isinstance(requested_source, int):
            candidate_sources.extend(index for index in range(4) if index != requested_source)

        for candidate in candidate_sources:
            try:
                logger.info(f"Opening camera source: {candidate}")
                
                # MSMF thường mở được camera nhưng sau đó không grab được
                # frame. Dùng DirectShow cho cả index camera trên Windows.
                if os.name == "nt":
                    self.cap = cv2.VideoCapture(candidate, cv2.CAP_DSHOW)
                else:
                    self.cap = cv2.VideoCapture(candidate)
                
                if self.cap.isOpened():
                    self.cap.set(cv2.CAP_PROP_BUFFERSIZE, 1)
                    self.cap.set(cv2.CAP_PROP_FPS, config.max_fps)
                    usable, first_frame = _read_usable_camera_frame(self.cap, attempts=15)
                    if not usable or first_frame is None:
                        logger.warning(
                            "Camera source %s opened but returned blank/solid frames; trying another source",
                            candidate,
                        )
                        self.cap.release()
                        self.cap = None
                        continue
                    self.source = candidate
                    logger.info(
                        "Usable frame from camera %s (%sx%s, std=%.1f)",
                        candidate,
                        first_frame.shape[1],
                        first_frame.shape[0],
                        _frame_spatial_std(first_frame),
                    )
                    logger.info(f"✅ Camera opened successfully")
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

            if self.cap is not None:
                self.cap.release()
                self.cap = None
            
            time.sleep(0.2)
        
        raise RuntimeError(
            f"No usable camera found. Requested source {requested_source}; "
            f"tried {candidate_sources}. Close apps using the camera or set VIDEO_SRC."
        )

    def _process_frame(self) -> bool:
        assert self.cap is not None
        ret, frame = self.cap.read()
        if not ret:
            logger.warning("Failed to read frame from camera")
            return False
        
        self._frame_count += 1
        if self._frame_count == 1:
            logger.info(
                "First frame source=%s size=%sx%s mean=%.1f std=%.1f",
                self.source,
                frame.shape[1],
                frame.shape[0],
                float(frame.mean()),
                _frame_spatial_std(frame),
            )
            if _frame_spatial_std(frame) < 5.0:
                self._emit_error(
                    f"Camera source {self.source} returns a blank/solid-color frame; choose another VIDEO_SRC"
                )
        
        # ========================================
        # YOLO INFERENCE - CHẠY BACKGROUND
        # ========================================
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
            return True  # Stream vẫn tiếp tục dù YOLO lỗi
        infer_ms = (time.time() - t0) * 1000.0

        # Parse detections
        result = results[0]
        detections: List[Dict[str, Any]] = []
        
        if result.boxes is not None:
            for box in result.boxes:
                cls_id = int(box.cls[0])
                conf = float(box.conf[0])
                x1, y1, x2, y2 = map(int, box.xyxy[0])
                area = (x2 - x1) * (y2 - y1)
                class_name = result.names[cls_id] if hasattr(result, "names") and cls_id in result.names else str(cls_id)
                
                # Filter: chỉ lấy vehicle classes
                if cls_id not in VEHICLE_CLASSES:
                    continue

                # Different classes need different confidence thresholds. In
                # particular, do not accept a weak truck/bus prediction from a
                # close-up motorcycle front.
                class_threshold = CLASS_CONFIDENCE.get(class_name, config.conf_threshold)
                if conf < class_threshold:
                    continue
                
                # Filter: bỏ box quá nhỏ
                if area < MIN_BOX_AREA:
                    continue
                
                # Filter: chỉ lấy trong ROI
                if not point_in_roi(x1, y1, x2, y2, frame.shape[1], frame.shape[0]):
                    continue
                
                detections.append({
                    "class_id": cls_id,
                    "class_name": class_name,
                    "confidence": round(conf, 3),
                    "bbox": [x1, y1, x2, y2],
                    "area": area,
                })

        # A gate normally contains one approaching vehicle. Confirm its class
        # over several frames before triggering business logic. This suppresses
        # one-frame class jumps such as motorcycle -> truck.
        best_detection = max(detections, key=lambda det: det["confidence"], default=None)
        self._class_history.append(best_detection["class_name"] if best_detection else None)
        stable_class = None
        if best_detection is not None:
            votes = sum(1 for name in self._class_history if name == best_detection["class_name"])
            if votes >= MIN_CONFIRM_FRAMES:
                stable_class = best_detection["class_name"]
        confirmed_detections = (
            [det for det in detections if det["class_name"] == stable_class]
            if stable_class is not None
            else []
        )

        if self._frame_count == 1 or self._frame_count % 30 == 0:
            raw_count = len(result.boxes) if result.boxes is not None else 0
            logger.info(
                "Inference room=%s frame=%s %.1fms raw=%s vehicles=%s classes=%s",
                self.room,
                self._frame_count,
                infer_ms,
                raw_count,
                len(detections),
                [f'{det["class_name"]}:{det["confidence"]:.2f}' for det in detections],
            )

        # Draw only detections that passed our thresholds. result.plot() also
        # draws rejected raw predictions and made false "truck" labels visible.
        try:
            plotted = frame.copy()
            for det in detections:
                x1, y1, x2, y2 = det["bbox"]
                is_confirmed = det["class_name"] == stable_class
                color = (0, 200, 0) if is_confirmed else (0, 165, 255)
                state = "confirmed" if is_confirmed else "checking"
                label = f'{det["class_name"]} {det["confidence"]:.2f} ({state})'
                cv2.rectangle(plotted, (x1, y1), (x2, y2), color, 2)
                cv2.putText(
                    plotted, label, (x1, max(20, y1 - 8)),
                    cv2.FONT_HERSHEY_SIMPLEX, 0.55, color, 2,
                )
            plotted = cv2.resize(plotted, (config.frame_width, config.frame_height))
            cv2.polylines(plotted, [ROI_POLY], isClosed=True, color=(0, 255, 255), thickness=2)
            cv2.putText(plotted, "ROI", tuple(ROI_POLY[0]), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 255), 2)
            _, buffer = cv2.imencode(
                '.jpg', plotted, [int(cv2.IMWRITE_JPEG_QUALITY), config.jpeg_quality]
            )
            frame_b64 = base64.b64encode(buffer).decode("utf-8")
            socketio.emit(Events.FRAME, {"image": frame_b64}, room=self.room)
        except Exception as e:
            logger.error(f"Processed frame emission error: {e}")

        # Emit detections data (FE sẽ vẽ nếu cần)
        socketio.emit(Events.DETECTIONS, {
            "room_id": self.room,
            "timestamp": int(time.time() * 1000),
            "inference_ms": round(infer_ms, 2),
            "detection_count": len(detections),
            "detections": detections,
            "confirmed_class": stable_class,
        }, room=self.room)

        # ========================================
        # VEHICLE ARRIVAL EVENT (Debounced)
        # ========================================
        relevant_detections = confirmed_detections
        
        if relevant_detections:
            now = time.time()
            if (now - self._last_arrival_ts) >= ARRIVAL_COOLDOWN_SEC:
                try:
                    preview = cv2.resize(frame, (480, 270))
                    _, buf = cv2.imencode(".jpg", preview, [int(cv2.IMWRITE_JPEG_QUALITY), 70])
                    b64_preview = base64.b64encode(buf).decode("utf-8")
                except Exception as e:
                    logger.error(f"Preview encoding error: {e}")
                    b64_preview = ""
                
                vehicle_types = list(set(det["class_name"] for det in relevant_detections))
                
                socketio.emit(
                    Events.VEHICLE_ARRIVAL,
                    {
                        "room_id": self.room,
                        "timestamp": int(now * 1000),
                        "count": len(relevant_detections),
                        "vehicle_types": vehicle_types,
                        "detections": relevant_detections[:5],
                        "preview": b64_preview,
                        "inference_ms": round(infer_ms, 2),
                    },
                    room=self.room,
                )
                self._last_arrival_ts = now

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
    logger.info(f"Client joined room: {room}")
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

@socketio.on("start_stream")
def on_start_stream(data: Optional[Dict[str, Any]] = None):
    if not data or not isinstance(data, dict):
        emit(Events.ERROR, {"msg": "Invalid request"})
        return
    
    room_id = data.get("room_id")
    source = data.get("source", config.default_source)
    
    if not room_id:
        emit(Events.ERROR, {"msg": "room_id is required"})
        return
    
    logger.info(f"Starting stream for room: {room_id}, source: {source}")
    
    join_room(room_id)
    logger.info(f"Auto-joined room: {room_id}")
    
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
        emit(Events.ERROR, {"msg": "room_id is required"}); return
    ok = worker_manager.stop_worker(room_id, wait=True)
    if ok:
        emit(Events.STATUS, {"ok": True, "msg": f"Stream stopped {room_id}"})
    else:
        # stop_stream có thể được gọi lặp khi React cleanup. Xem nó là
        # thao tác idempotent thay vì phát lỗi giả về frontend.
        emit(Events.STATUS, {"ok": True, "msg": f"Stream already stopped {room_id}"})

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


@app.post("/detect")
def detect_plate():
    try:
        if 'image' not in request.files:
            return jsonify({"EM": "image is required", "EC": -1, "DT": []}), 400

        file = request.files['image']
        npimg = np.frombuffer(file.read(), np.uint8)
        img = cv2.imdecode(npimg, cv2.IMREAD_COLOR)

        if img is None:
            return jsonify({"EM": "invalid image", "EC": -1, "DT": []}), 400

        yolo_LP_detect, yolo_license_plate = get_plate_models()
        plates = yolo_LP_detect(img, size=640)
        list_plates = plates.pandas().xyxy[0].values.tolist()
        lp = "unknown"

        if len(list_plates) > 0:
            x1, y1, x2, y2 = map(int, list_plates[0][:4])
            crop_img = img[y1:y2, x1:x2]

            for cc in range(0, 2):
                for ct in range(0, 2):
                    lp = helper.read_plate(yolo_license_plate, utils_rotate.deskew(crop_img, cc, ct))
                    if lp != "unknown":
                        cv2.rectangle(img, (x1, y1), (x2, y2), (0, 0, 255), 2)
                        cv2.putText(img, lp, (x1, y1 - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (36, 255, 12), 2)
                        break
                if lp != "unknown":
                    break

        _, buffer = cv2.imencode('.jpg', img)
        jpg_as_text = base64.b64encode(buffer).decode('utf-8')

        # Giữ plate/image ở top-level để tương thích frontend SmartGate hiện tại,
        # đồng thời trả DT cho các client dùng response envelope chung.
        return jsonify({
            "EM": "ok",
            "EC": 1,
            "plate": lp,
            "image": jpg_as_text,
            "DT": {"plate": lp, "image": jpg_as_text},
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
    socketio.run(app, host="0.0.0.0", port=port, debug=debug, use_reloader=False)
