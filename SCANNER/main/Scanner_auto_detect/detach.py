from flask import Flask, request, jsonify
import cv2
import torch
import numpy as np
import base64
import function.utils_rotate as utils_rotate
import function.helper as helper
from flask_cors import CORS

app = Flask(__name__)
CORS(app, origins=["http://localhost:5173", "http://localhost:3000", "http://localhost:3002"])

# --- Load models ---
# Patch torch.load to use weights_only=False for YOLOv5 compatibility
original_load = torch.load
def patched_load(*args, **kwargs):
    kwargs.setdefault('weights_only', False)
    return original_load(*args, **kwargs)
torch.load = patched_load

import os

yolov5_dir = os.path.join(os.path.dirname(__file__), 'yolov5')
if os.path.exists(os.path.join(yolov5_dir, 'hubconf.py')):
    yolo_LP_detect = torch.hub.load(yolov5_dir, 'custom', path='model/LP_detector.pt', source='local')
    yolo_license_plate = torch.hub.load(yolov5_dir, 'custom', path='model/LP_ocr.pt', source='local')
else:
    yolo_LP_detect = torch.hub.load('ultralytics/yolov5', 'custom', path='model/LP_detector.pt')
    yolo_license_plate = torch.hub.load('ultralytics/yolov5', 'custom', path='model/LP_ocr.pt')
yolo_license_plate.conf = 0.60


@app.route('/detect', methods=['POST'])
def detect_plate():
    file = request.files['image']
    npimg = np.frombuffer(file.read(), np.uint8)
    img = cv2.imdecode(npimg, cv2.IMREAD_COLOR)

    plates = yolo_LP_detect(img, size=640)
    list_plates = plates.pandas().xyxy[0].values.tolist()
    lp = "unknown"

    if len(list_plates) > 0:
        x, y, x2, y2 = map(int, list_plates[0][:4])
        crop_img = img[y:y2, x:x2]

        for cc in range(0, 2):
            for ct in range(0, 2):
                lp = helper.read_plate(yolo_license_plate, utils_rotate.deskew(crop_img, cc, ct))
                if lp != "unknown":
                    cv2.rectangle(img, (x, y), (x2, y2), (0, 0, 255), 2)
                    cv2.putText(img, lp, (x, y - 10), cv2.FONT_HERSHEY_SIMPLEX, 0.9, (36, 255, 12), 2)
                    break

    # encode processed image to base64
    _, buffer = cv2.imencode('.jpg', img)
    jpg_as_text = base64.b64encode(buffer).decode('utf-8')

    return jsonify({"plate": lp, "image": jpg_as_text})


if __name__ == '__main__':
    app.run(host="0.0.0.0", port=5000)
