"""
yolo_onnx.py – YOLOv8 person detection via onnxruntime (no torch required).

Replaces ultralytics.YOLO for person detection only.
Expected model output shape: (1, 84, 8400)  [cx, cy, w, h, 80 class scores]
"""

from __future__ import annotations

from typing import List, Tuple

import cv2
import numpy as np

try:
    import onnxruntime as ort
except ImportError:
    ort = None  # type: ignore


class YoloOnnx:
    """Minimal YOLOv8n ONNX inference for person (class 0) detection."""

    INPUT_SIZE = 640  # The model expects 640x640 input

    def __init__(self, model_path: str) -> None:
        if ort is None:
            raise RuntimeError("onnxruntime is not installed")
        sess_opts = ort.SessionOptions()
        sess_opts.graph_optimization_level = ort.GraphOptimizationLevel.ORT_ENABLE_ALL
        sess_opts.intra_op_num_threads = 2
        self.session = ort.InferenceSession(
            model_path,
            sess_options=sess_opts,
            providers=["CPUExecutionProvider"],
        )
        self.input_name  = self.session.get_inputs()[0].name
        self.output_name = self.session.get_outputs()[0].name

    # ------------------------------------------------------------------
    # Public API
    # ------------------------------------------------------------------

    def detect_persons(
        self,
        frame: np.ndarray,
        conf_thresh: float = 0.25,
        iou_thresh: float = 0.45,
    ) -> List[Tuple[int, int, int, int, float]]:
        """Return list of (x1, y1, x2, y2, confidence) for detected persons."""
        img, ratio, (dw, dh) = self._letterbox(frame)
        blob = self._preprocess(img)

        raw = self.session.run([self.output_name], {self.input_name: blob})[0]
        # raw shape: (1, 84, 8400)
        predictions = raw[0].T  # → (8400, 84)

        boxes, scores = self._postprocess(predictions, conf_thresh)
        if len(boxes) == 0:
            return []

        # NMS
        indices = cv2.dnn.NMSBoxes(
            [[b[0], b[1], b[2] - b[0], b[3] - b[1]] for b in boxes],
            [float(s) for s in scores],
            conf_thresh,
            iou_thresh,
        )
        if len(indices) == 0:
            return []

        results = []
        h, w = frame.shape[:2]
        for i in indices:
            idx = int(i)
            x1, y1, x2, y2 = boxes[idx]
            # Reverse the letterbox transform
            x1 = max(0, int((x1 - dw) / ratio))
            y1 = max(0, int((y1 - dh) / ratio))
            x2 = min(w,  int((x2 - dw) / ratio))
            y2 = min(h,  int((y2 - dh) / ratio))
            if x2 > x1 and y2 > y1:
                results.append((x1, y1, x2, y2, float(scores[idx])))

        return results

    # ------------------------------------------------------------------
    # Private helpers
    # ------------------------------------------------------------------

    def _letterbox(
        self,
        img: np.ndarray,
        new_shape: int = 640,
        color: Tuple[int, int, int] = (114, 114, 114),
    ) -> Tuple[np.ndarray, float, Tuple[float, float]]:
        h, w = img.shape[:2]
        ratio = min(new_shape / h, new_shape / w)
        new_w, new_h = int(round(w * ratio)), int(round(h * ratio))
        img = cv2.resize(img, (new_w, new_h), interpolation=cv2.INTER_LINEAR)

        # Pad to square
        dw = (new_shape - new_w) / 2
        dh = (new_shape - new_h) / 2
        top, bottom = int(round(dh - 0.1)), int(round(dh + 0.1))
        left, right  = int(round(dw - 0.1)), int(round(dw + 0.1))
        img = cv2.copyMakeBorder(img, top, bottom, left, right, cv2.BORDER_CONSTANT, value=color)
        return img, ratio, (left, top)

    @staticmethod
    def _preprocess(img: np.ndarray) -> np.ndarray:
        img = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
        img = img.astype(np.float32) / 255.0
        return img.transpose(2, 0, 1)[np.newaxis]  # NCHW

    @staticmethod
    def _postprocess(
        predictions: np.ndarray,
        conf_thresh: float,
    ) -> Tuple[List[List[float]], List[float]]:
        """Extract person (class 0) boxes and scores."""
        # predictions: (8400, 84)  cols: cx,cy,w,h + 80 class scores
        class_scores = predictions[:, 4:]          # (8400, 80)
        person_scores = class_scores[:, 0]         # class 0 = person
        mask = person_scores >= conf_thresh

        filtered = predictions[mask]
        p_scores  = person_scores[mask]

        boxes: List[List[float]] = []
        scores: List[float]      = []
        for pred, score in zip(filtered, p_scores):
            cx, cy, bw, bh = pred[:4]
            x1 = cx - bw / 2
            y1 = cy - bh / 2
            x2 = cx + bw / 2
            y2 = cy + bh / 2
            boxes.append([x1, y1, x2, y2])
            scores.append(float(score))

        return boxes, scores
