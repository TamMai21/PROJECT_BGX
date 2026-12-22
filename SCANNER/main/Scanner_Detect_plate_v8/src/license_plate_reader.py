from __future__ import annotations

import json
import os
import re
from itertools import combinations
from dataclasses import asdict, dataclass
from typing import List, Optional, Tuple

import cv2
import numpy as np
# tien xu ly
try:
    from rapidocr_onnxruntime import RapidOCR
except Exception:
    RapidOCR = None

try:
    from ultralytics import YOLO
except Exception:
    YOLO = None

try:
    from yolo_onnx import YoloOnnx
except Exception:
    YoloOnnx = None  # type: ignore


@dataclass
class Detection:
    x1: int
    y1: int
    x2: int
    y2: int
    confidence: float
    cls_id: int = 3
    cls_name: str = "Xe máy"


@dataclass
class PlatePrediction:
    vehicle_box: Detection
    plate_box: Detection
    plate_number: str
    ocr_confidence: float
    method: str
    vehicle_type: str = "Xe máy"

# nguong tin cay
class LicensePlateReader:
    def __init__(
        self,
        vehicle_model_path: str = "yolov8n.pt",
        plate_model_path: Optional[str] = None,
        vehicle_conf: float = 0.35,
        plate_conf: float = 0.25,
        ocr_conf: float = 0.40,
    ) -> None:
        self.vehicle_model   = None
        self.vehicle_onnx    = None   # YoloOnnx fallback
        self.plate_model     = None

        # ── 1. ultralytics YOLO (local dev, needs torch) ──────────────
        if YOLO is not None:
            try:
                self.vehicle_model = YOLO(vehicle_model_path, task="detect")
            except Exception:
                self.vehicle_model = None

            if plate_model_path:
                try:
                    self.plate_model = YOLO(plate_model_path, task="detect")
                except Exception:
                    self.plate_model = None

        # ── 2. ONNX Runtime YOLOv8n (Render / no-torch) ───────────────
        if self.vehicle_model is None and YoloOnnx is not None:
            onnx_candidates = [
                os.path.splitext(vehicle_model_path)[0] + ".onnx",
                os.path.join(os.path.dirname(vehicle_model_path), "yolov8n.onnx"),
            ]
            for onnx_path in onnx_candidates:
                if os.path.exists(onnx_path):
                    try:
                        self.vehicle_onnx = YoloOnnx(onnx_path)
                        break
                    except Exception:
                        pass

        # Load plate_model ONNX
        self.plate_onnx = None
        if self.plate_model is None and YoloOnnx is not None and plate_model_path:
            onnx_candidates = [
                os.path.splitext(plate_model_path)[0] + ".onnx",
            ]
            for onnx_path in onnx_candidates:
                if os.path.exists(onnx_path):
                    try:
                        self.plate_onnx = YoloOnnx(onnx_path)
                        break
                    except Exception:
                        pass

        self.vehicle_conf = vehicle_conf
        self.plate_conf   = plate_conf
        self.ocr_conf     = ocr_conf
        self.rapid_ocr    = None
        self.ocr          = None

        if RapidOCR is not None:
            try:
                self.rapid_ocr = RapidOCR()
            except Exception:
                self.rapid_ocr = None

        if self.rapid_ocr is None:
            try:
                from paddleocr import PaddleOCR as _PaddleOCR
                self.ocr = _PaddleOCR(use_angle_cls=False, lang="en", show_log=False)
            except Exception:
                self.ocr = None

    def read_plates(self, image_path: str, save_visualization_to: Optional[str] = None) -> List[PlatePrediction]:
        frame = cv2.imread(image_path)
        if frame is None:
            raise FileNotFoundError(f"Cannot open image: {image_path}")

        predictions = self.read_plates_from_frame(frame)

        if save_visualization_to:
            vis = self.visualize_frame(frame.copy(), predictions)
            os.makedirs(os.path.dirname(save_visualization_to), exist_ok=True)
            cv2.imwrite(save_visualization_to, vis)

        return predictions

    def read_plates_from_frame(
        self,
        frame: np.ndarray,
        fast_mode: bool = False,
        enable_full_fallback: bool = True,
        max_vehicles: int = 6,
        skip_vehicle_detect: bool = False,
    ) -> List[PlatePrediction]:
        if frame is None or frame.size == 0:
            return []

        # 1. Tìm biển số bằng model trực tiếp trên toàn ảnh trước
        plate_candidates = self._detect_plate_regions(frame)

        # 2. Chỉ chạy vehicle detection khi cần (không bỏ qua và chưa có plate candidate hoặc cần xác định loại xe ngoài chế độ Camera 1 chuyên dụng)
        vehicle_boxes: List[Detection] = []
        if not skip_vehicle_detect:
            vehicle_boxes = self._detect_vehicles(frame)
            if max_vehicles > 0 and len(vehicle_boxes) > max_vehicles:
                vehicle_boxes = sorted(
                    vehicle_boxes,
                    key=lambda b: (b.x2 - b.x1) * (b.y2 - b.y1),
                    reverse=True,
                )[:max_vehicles]

        predictions: List[PlatePrediction] = []

        # Nếu model không thấy biển, thử heuristic hoặc bright patch trong vùng xe (nếu có)
        if not plate_candidates and vehicle_boxes:
            for vehicle in vehicle_boxes:
                vehicle_crop = frame[vehicle.y1 : vehicle.y2, vehicle.x1 : vehicle.x2]
                if vehicle_crop.size == 0:
                    continue
                bright = self._find_bright_plate_region(vehicle_crop)
                if bright:
                    b_box, method = bright
                    b_box.x1 += vehicle.x1
                    b_box.y1 += vehicle.y1
                    b_box.x2 += vehicle.x1
                    b_box.y2 += vehicle.y1
                    plate_candidates.append((b_box, method))
                else:
                    heuristics = self._heuristic_plate_regions(vehicle_crop)
                    for c_box, method in heuristics:
                        c_box.x1 += vehicle.x1
                        c_box.y1 += vehicle.y1
                        c_box.x2 += vehicle.x1
                        c_box.y2 += vehicle.y1
                        plate_candidates.append((c_box, method))

        # Thử fallback vùng sáng trên TOÀN ẢNH nếu xe không có (ảnh chụp cận cảnh)
        if not plate_candidates and enable_full_fallback:
            bright = self._find_bright_plate_region(frame)
            if bright is not None:
                plate_candidates.append(bright)

        for plate_box, method in plate_candidates:
            # Gắn plate vào vehicle nếu có
            parent_vehicle = None
            cx = (plate_box.x1 + plate_box.x2) / 2
            cy = (plate_box.y1 + plate_box.y2) / 2
            for v in vehicle_boxes:
                if v.x1 <= cx <= v.x2 and v.y1 <= cy <= v.y2:
                    parent_vehicle = v
                    break
            
            if parent_vehicle is None:
                # Khung biển tự làm vehicle (khi chụp sát)
                h, w = frame.shape[:2]
                parent_vehicle = Detection(
                    max(0, plate_box.x1 - 10), max(0, plate_box.y1 - 10),
                    min(w, plate_box.x2 + 10), min(h, plate_box.y2 + 10), 0.20
                )

            crop = frame[plate_box.y1 : plate_box.y2, plate_box.x1 : plate_box.x2]
            text, conf = self._ocr_digits(crop, fast_mode=fast_mode)
            if not text:
                continue

            text_clean = text.upper()
            if not self._is_valid_plate_number(text_clean):
                continue
            
            v_type = parent_vehicle.cls_name if parent_vehicle else "Xe máy"
            predictions.append(PlatePrediction(
                vehicle_box=parent_vehicle,
                plate_box=plate_box,
                plate_number=text_clean,
                ocr_confidence=conf,
                method=method,
                vehicle_type=v_type,
            ))

        # Nếu tạch toàn bộ, dùng OCR bóc text toàn ảnh phối hợp line (fallback đỉnh cao cho biển 2 dòng)
        if not predictions and enable_full_fallback:
            fallback_preds = self._full_image_ocr_fallback(frame, fast_mode)
            predictions.extend(fallback_preds)

        return predictions

    def _full_image_ocr_fallback_legacy(self, frame: np.ndarray, fast_mode: bool) -> List[PlatePrediction]:
        predictions = []
        # Chạy OCR quét có bật Detection để tự mò biển số
        # Chỉ chạy mảng grayscale để tăng tốc
        gray = cv2.cvtColor(frame, cv2.COLOR_BGR2GRAY)
        gray_bgr = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)

        lines = []
        if self.rapid_ocr is not None:
            try:
                res, _ = self.rapid_ocr(gray_bgr)
                if res:
                    for item in res:
                        lines.append({
                            "box": item[0],
                            "text": str(item[1]),
                            "conf": float(item[2])
                        })
            except Exception:
                pass
        
        # Nếu có nhiều text, gộp các line gần nhau theo trục Y để bắt biển 2 dòng vuông
        # Biển số VN thường chia 2 dòng, vd: "29-G1" và "333.33"
        # Logic gộp đơn giản: ghép tât cả chữ trong khung lại nếu text valid plate
        if not lines:
            return []

        # 1. Thử ghép từ trên xuống dưới
        combined_text = "".join([l["text"] for l in lines]).upper().replace(' ', '').replace('-', '').replace('.', '')
        avg_conf = sum([l["conf"] for l in lines]) / len(lines) if lines else 0

        if self._is_valid_plate_number(combined_text):
            # Khung tổng (bao trọn)
            all_xs = [pt[0] for l in lines for pt in l["box"]]
            all_ys = [pt[1] for l in lines for pt in l["box"]]
            b_box = Detection(int(min(all_xs)), int(min(all_ys)), int(max(all_xs)), int(max(all_ys)), 0.1)
            h, w = frame.shape[:2]
            v_box = Detection(max(0, b_box.x1 - 10), max(0, b_box.y1 - 10), min(w, b_box.x2 + 10), min(h, b_box.y2 + 10), 0.1)

            predictions.append(PlatePrediction(
                vehicle_box=v_box,
                plate_box=b_box,
                plate_number=combined_text,
                ocr_confidence=avg_conf,
                method="full_image_ocr_det",
            ))

        return predictions

    def _is_watermark_noise(self, raw_text: str) -> bool:
        text_upper = str(raw_text or "").strip().upper()
        if not text_upper:
            return True
        if any(token in text_upper for token in ("DROIDCAM", "HTTP", "HTTPS", "WWW", ".APP", ".COM", ".NET", "USING")):
            return True
        alnum = re.sub(r"[^A-Z0-9]", "", text_upper)
        if not alnum:
            return True
        # Biển số luôn phải có chữ số; chuỗi chỉ toàn chữ cái dài >= 3 (như watermark) thì bỏ qua
        if not any(ch.isdigit() for ch in alnum) and len(alnum) >= 3:
            return True
        return False

    def _plate_format_score(self, value: str) -> int:
        # Biển dân sự VN chuẩn luôn có 4-5 chữ số cuối sau series (không có 6 chữ số cuối sau 1 chữ cái)
        if re.fullmatch(r"\d{2}[A-Z][0-9A-Z]\d{4,5}", value):
            return 4
        if re.fullmatch(r"\d{2}[A-Z]{1,2}\d{4,5}", value):
            return 4
        if re.fullmatch(r"\d{2}[A-Z]{2}[0-9A-Z]\d{4,5}", value):
            return 3
        if re.fullmatch(r"\d{2}[A-Z][A-Z0-9]{0,2}\d{4,5}", value):
            return 2
        if re.fullmatch(r"\d{2}[A-Z][A-Z0-9]{0,2}\d{6}", value):
            return 1
        return 0

    def _full_image_ocr_fallback(self, frame: np.ndarray, fast_mode: bool) -> List[PlatePrediction]:
        # Thêm viền trắng mỏng quanh ảnh chụp cận sát mép để không mất ký tự rìa trái/phải
        pad = 16
        padded = cv2.copyMakeBorder(frame, pad, pad, pad, pad, cv2.BORDER_CONSTANT, value=(245, 245, 245))
        gray = cv2.cvtColor(padded, cv2.COLOR_BGR2GRAY)
        gray_bgr = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
        lines = []
        if self.rapid_ocr is not None:
            try:
                result, _ = self.rapid_ocr(gray_bgr)
                for item in result or []:
                    raw_txt = str(item[1])
                    if self._is_watermark_noise(raw_txt):
                        continue
                    lines.append({"box": item[0], "text": raw_txt, "conf": float(item[2])})
            except Exception:
                return []
        if not lines:
            return []

        def normalize(value: str) -> str:
            return re.sub(r"[^A-Z0-9]", "", value.upper())

        ordered = sorted(
            lines[:16],
            key=lambda item: (
                round(sum(float(point[1]) for point in item["box"]) / max(1, len(item["box"])) / 25.0),
                min(float(point[0]) for point in item["box"]),
            ),
        )
        candidates = []
        for size in range(1, min(2, len(ordered)) + 1):
            for group in combinations(ordered, size):
                value = normalize("".join(item["text"] for item in group))
                score = self._plate_format_score(value)
                if score == 0:
                    continue
                xs = [max(0.0, float(point[0]) - pad) for item in group for point in item["box"]]
                ys = [max(0.0, float(point[1]) - pad) for item in group for point in item["box"]]
                aspect = (max(xs) - min(xs)) / max(1.0, max(ys) - min(ys))
                if not 0.55 <= aspect <= 7.0:
                    continue
                confidence = sum(float(item["conf"]) for item in group) / len(group)
                # Ưu tiên đúng chuẩn VN (4-5 số cuối) trước, rồi mới tới confidence
                candidates.append((score, confidence, len(value) in (8, 9), len(value), value, xs, ys))

        if not candidates:
            return []
        candidates.sort(key=lambda item: (item[0], round(item[1], 3), item[2], item[3]), reverse=True)
        _, confidence, _, _, value, xs, ys = candidates[0]
        plate_box = Detection(int(min(xs)), int(min(ys)), int(max(xs)), int(max(ys)), 0.1)
        height, width = frame.shape[:2]
        vehicle_box = Detection(
            max(0, plate_box.x1 - 10), max(0, plate_box.y1 - 10),
            min(width, plate_box.x2 + 10), min(height, plate_box.y2 + 10), 0.1,
        )
        return [PlatePrediction(
            vehicle_box=vehicle_box,
            plate_box=plate_box,
            plate_number=value,
            ocr_confidence=confidence,
            method="full_image_ocr_grouped",
        )]

    def visualize_frame(self, frame: np.ndarray, predictions: List[PlatePrediction]) -> np.ndarray:
        return self._draw_predictions(frame, predictions)

    def save_json(self, predictions: List[PlatePrediction], output_path: str) -> None:
        os.makedirs(os.path.dirname(output_path), exist_ok=True)
        payload = [asdict(item) for item in predictions]
        with open(output_path, "w", encoding="utf-8") as f:
            json.dump(payload, f, indent=2)

    def _detect_vehicles(self, frame: np.ndarray) -> List[Detection]:
        target_classes = {2, 3, 5, 7}
        boxes: List[Detection] = []

        if self.vehicle_model is not None:
            result = self.vehicle_model.predict(frame, conf=self.vehicle_conf, verbose=False)[0]
            if result.boxes is not None:
                for box in result.boxes:
                    cls_id = int(box.cls[0].item())
                    if cls_id not in target_classes:
                        continue
                    conf = float(box.conf[0].item())
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy().astype(int).tolist()
                    x1 = max(0, x1); y1 = max(0, y1)
                    x2 = min(frame.shape[1], x2); y2 = min(frame.shape[0], y2)
                    if x2 > x1 and y2 > y1:
                        cls_name = "Ô tô" if cls_id in (2, 5, 7) else ("Xe máy" if cls_id == 3 else "Unknown")
                        boxes.append(Detection(x1, y1, x2, y2, conf, cls_id, cls_name))
            return boxes

        if self.vehicle_onnx is not None:
            results = self.vehicle_onnx.detect_objects(frame, conf_thresh=self.vehicle_conf)
            for x1, y1, x2, y2, conf, cls_id in results:
                if cls_id in target_classes:
                    cls_name = "Ô tô" if cls_id in (2, 5, 7) else ("Xe máy" if cls_id == 3 else "Unknown")
                    boxes.append(Detection(x1, y1, x2, y2, conf, int(cls_id), cls_name))
            return boxes
            
        return boxes

    def _detect_plate_regions(self, img_crop: np.ndarray) -> List[Tuple[Detection, str]]:
        regions: List[Tuple[Detection, str]] = []
        # Chạy model với img_crop (có thể là full frame)
        if self.plate_model is not None:
            result = self.plate_model.predict(img_crop, conf=self.plate_conf, verbose=False)[0]
            if result.boxes is not None:
                for box in result.boxes:
                    conf = float(box.conf[0].item())
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy().astype(int).tolist()
                    x1 = max(0, x1); y1 = max(0, y1)
                    x2 = min(img_crop.shape[1], x2); y2 = min(img_crop.shape[0], y2)
                    if x2 > x1 and y2 > y1:
                        regions.append((Detection(x1, y1, x2, y2, conf), "plate_model"))
            return regions
            
        if self.plate_onnx is not None:
            results = self.plate_onnx.detect_objects(img_crop, conf_thresh=self.plate_conf)
            for x1, y1, x2, y2, conf, cls_id in results:
                regions.append((Detection(x1, y1, x2, y2, conf), "plate_model_onnx"))

        return regions

    def _heuristic_plate_regions(self, vehicle_crop: np.ndarray) -> List[Tuple[Detection, str]]:
        h, w = vehicle_crop.shape[:2]
        regions: List[Tuple[Detection, str]] = []
        regions.append((
            Detection(int(w * 0.1), int(h * 0.4), int(w * 0.9), int(h * 0.95), 0.20),
            "heuristic_lower_half",
        ))
        regions.append((
            Detection(int(w * 0.2), int(h * 0.5), int(w * 0.8), int(h * 0.9), 0.15),
            "heuristic_center",
        ))
        return regions

    def _find_bright_plate_region(self, img: np.ndarray) -> Optional[Tuple[Detection, str]]:
        h, w = img.shape[:2]
        if h < 40 or w < 40:
            return None

        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        gradX = cv2.Sobel(gray, ddepth=cv2.CV_32F, dx=1, dy=0, ksize=-1)
        gradY = cv2.Sobel(gray, ddepth=cv2.CV_32F, dx=0, dy=1, ksize=-1)
        gradient = cv2.subtract(gradX, gradY)
        gradient = cv2.convertScaleAbs(gradient)

        blurred = cv2.GaussianBlur(gradient, (5, 5), 0)
        _, thresh = cv2.threshold(blurred, 0, 255, cv2.THRESH_BINARY | cv2.THRESH_OTSU)
        
        kernel = cv2.getStructuringElement(cv2.MORPH_RECT, (13, 5))
        closed = cv2.morphologyEx(thresh, cv2.MORPH_CLOSE, kernel)

        contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        best_rect: Optional[Tuple[int, int, int, int]] = None
        best_score = -1.0

        for contour in contours:
            x, y, bw, bh = cv2.boundingRect(contour)
            area = bw * bh
            # Phóng to phạm vi tìm kiếm area (để hỗ trợ ảnh zoom cận biển)
            if area < 0.005 * w * h or area > 0.90 * w * h:
                continue

            aspect = bw / max(1.0, float(bh))
            if aspect < 0.8 or aspect > 6.0:  
                continue

            vertical_bonus = 1.0 
            score = area / (w * h) * vertical_bonus

            if score > best_score:
                best_score = score
                best_rect = (x, y, x + bw, y + bh)

        if best_rect is None:
            return None

        x1, y1, x2, y2 = best_rect
        pad_x = int((x2 - x1) * 0.1)
        pad_y = int((y2 - y1) * 0.15)
        x1 = max(0, x1 - pad_x)
        y1 = max(0, y1 - pad_y)
        x2 = min(w, x2 + pad_x)
        y2 = min(h, y2 + pad_y)
        return Detection(x1, y1, x2, y2, 0.35), "morphological_patch"

    def _ocr_digits(self, crop: np.ndarray, fast_mode: bool = False) -> Tuple[str, float]:
        if crop.size == 0:
            return "", 0.0

        # Nếu ảnh crop lớn sẵn (> 480px) thì không upscale 2x gây chậm và nhòe nét chữ
        ch, cw = crop.shape[:2]
        if cw > 560:
            scale = 560.0 / cw
            work_crop = cv2.resize(crop, (560, max(32, int(ch * scale))), interpolation=cv2.INTER_AREA)
        elif cw < 240:
            scale = min(2.0, 320.0 / max(1, cw))
            work_crop = cv2.resize(crop, (max(32, int(cw * scale)), max(32, int(ch * scale))), interpolation=cv2.INTER_CUBIC)
        else:
            work_crop = crop

        gray = cv2.cvtColor(work_crop, cv2.COLOR_BGR2GRAY)

        if fast_mode:
            variants = [
                work_crop,
                cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR),
            ]
        else:
            enhanced = cv2.equalizeHist(gray)
            blurred = cv2.GaussianBlur(gray, (3, 3), 0)
            binary = cv2.adaptiveThreshold(blurred, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY, 31, 5)
            variants = [
                work_crop,
                cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR),
                cv2.cvtColor(enhanced, cv2.COLOR_GRAY2BGR),
                cv2.cvtColor(binary, cv2.COLOR_GRAY2BGR),
            ]

        candidates: List[Tuple[int, float, int, str]] = []
        for variant in variants:
            lines = []
            if self.rapid_ocr is not None:
                try:
                    rapid_result, _ = self.rapid_ocr(variant)
                except Exception:
                    rapid_result = None

                if isinstance(rapid_result, list):
                    raw_items = []
                    for item in rapid_result:
                        if not isinstance(item, list) or len(item) < 3:
                            continue
                        text = str(item[1])
                        conf = item[2]
                        if not isinstance(conf, (int, float)) or float(conf) < self.ocr_conf:
                            continue
                        if self._is_watermark_noise(text):
                            continue
                        box_pts = item[0] if isinstance(item[0], list) and len(item[0]) >= 4 else [[0, 0]]
                        cy = sum(float(p[1]) for p in box_pts) / len(box_pts)
                        cx = min(float(p[0]) for p in box_pts)
                        raw_items.append((round(cy / 20.0), cx, text, float(conf)))
                    raw_items.sort(key=lambda it: (it[0], it[1]))
                    lines = [(it[2], it[3]) for it in raw_items]

            elif self.ocr is not None:
                try:
                    ocr_result = self.ocr.ocr(variant, det=False, rec=True, cls=False)
                except Exception:
                    continue

                for text, conf in self._extract_ocr_candidates(ocr_result):
                    if not text or conf < self.ocr_conf or self._is_watermark_noise(text):
                        continue
                    lines.append((text, conf))

            if lines:
                combined_text = "".join([l[0] for l in lines])
                combined_text = re.sub(r"[^A-Z0-9]", "", combined_text.upper())
                avg_conf = sum([l[1] for l in lines]) / len(lines)
                fmt_score = self._plate_format_score(combined_text)
                candidates.append((fmt_score, avg_conf, len(combined_text), combined_text))
                # Ở fast_mode, nếu biến thể đầu tiên đã đọc ra biển chuẩn với độ tin cậy cao thì dừng sớm
                if fast_mode and fmt_score >= 4 and avg_conf >= 0.85:
                    break

        if not candidates:
            return "", 0.0

        candidates.sort(key=lambda c: (c[0], c[1], c[2]), reverse=True)
        return candidates[0][3], candidates[0][1]

    def _is_valid_plate_number(self, text: str) -> bool:
        # valid bien so: sau 2 số đầu luôn phải có ít nhất 1 chữ cái series (vd: 12B116888, 30F55775)
        text = re.sub(r"[^A-Z0-9]", "", text.upper())
        return bool(re.fullmatch(r"\d{2}[A-Z][A-Z0-9]{0,2}\d{4,6}", text))

    def _extract_ocr_candidates(self, ocr_result: object) -> List[Tuple[str, float]]:
        parsed: List[Tuple[str, float]] = []
        if not isinstance(ocr_result, list):
            return parsed

        def _try_pair(item: object) -> Optional[Tuple[str, float]]:
            if isinstance(item, (list, tuple)) and len(item) >= 2:
                left, right = item[0], item[1]
                if isinstance(left, str) and isinstance(right, (int, float)):
                    return left, float(right)
            return None

        for item in ocr_result:
            pair = _try_pair(item)
            if pair is not None:
                parsed.append(pair)
                continue

            if isinstance(item, list):
                for sub in item:
                    pair = _try_pair(sub)
                    if pair is not None:
                        parsed.append(pair)

        return parsed

    def _extract_rapid_candidates(self, rapid_result: object) -> List[Tuple[str, float]]:
        parsed: List[Tuple[str, float]] = []
        if not isinstance(rapid_result, list):
            return parsed

        for item in rapid_result:
            if not isinstance(item, list) or len(item) < 3:
                continue
            text = str(item[1])
            score_raw = item[2]
            if not isinstance(score_raw, (int, float)):
                continue
            parsed.append((text, float(score_raw)))

        return parsed

    def _draw_predictions(self, frame: np.ndarray, predictions: List[PlatePrediction]) -> np.ndarray:
        for pred in predictions:
            cv2.rectangle(frame, (pred.vehicle_box.x1, pred.vehicle_box.y1), (pred.vehicle_box.x2, pred.vehicle_box.y2), (0, 255, 255), 2)
            cv2.rectangle(frame, (pred.plate_box.x1, pred.plate_box.y1), (pred.plate_box.x2, pred.plate_box.y2), (0, 255, 0), 2)
            label = f"PLATE: {pred.plate_number} ({pred.ocr_confidence:.2f})"
            cv2.putText(frame, label, (pred.plate_box.x1, max(20, pred.plate_box.y1 - 8)), cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2, cv2.LINE_AA)

        return frame
