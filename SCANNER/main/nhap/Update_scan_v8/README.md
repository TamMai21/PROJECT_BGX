# Athletics Bib Number Reader (Single Image MVP)

This module reads bib numbers on athletes from one image.

## What this MVP does

- Detect athletes in image with YOLO person class.
- Auto fallback to OpenCV HOG person detector if YOLO/PyTorch is unavailable.
- OCR uses RapidOCR (ONNX) by default for better Windows compatibility.
- Detect bib region with a custom bib detector if provided.
- Fallback to chest-region heuristic when custom bib model is not provided.
- Run OCR and keep only digits.
- Export results to JSON and a visualized image.

## Setup

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

If your environment has PyTorch DLL issues, the script can still run with OpenCV fallback for person detection.
If PaddleOCR backend has runtime issues, RapidOCR is used as the main OCR backend.

## Run

```bash
python src/run_infer.py --image path\\to\\athletics.jpg
```

## Run with camera (real-time)

```bash
python src/run_camera.py --camera 0 --person-conf 0.25 --ocr-conf 0.10
```

Low-latency preset (recommended):

```bash
python src/run_camera.py --camera 0 --process-every 5 --ocr-every 3 --input-width 480 --max-athletes 1 --person-conf 0.30 --ocr-conf 0.10
```

Multi-athlete preset:

```bash
python src/run_camera.py --camera 0 --max-athletes 6 --process-every 4 --ocr-every 3 --input-width 640 --person-conf 0.25 --ocr-conf 0.10
```

Behavior:

- Open webcam and process each frame.
- If an athlete is detected, the module tries to extract bib number automatically.
- Detected bib numbers are printed in terminal.
- Athlete list is shown live on the camera window (bib, confidence, seen count).
- Snapshot images are saved to `outputs/camera`.
- Final athlete list is exported to `outputs/camera/athletes_summary.json` when you quit.
- Press `q` to stop camera mode.

Useful options:

```bash
python src/run_camera.py --camera 1 --announce-interval 3 --save-dir outputs\\cam_logs
```

If it is still lagging, try:

- Increase `--process-every` to `4` or `5`.
- Increase `--ocr-every` to `3`.
- Reduce `--input-width` to `640`.
- Keep `--full-fallback` OFF (default), because full-image OCR is slow.

## PHP camera module (web page + Python backend)

Folder location recommendation:

- Place PHP module at top-level as a sibling folder: `web_php_camera`.
- This keeps Python core (`src`) and PHP web gateway separated and easier to maintain.
- You can still embed into another existing PHP module later by copying `web_php_camera/api` and `web_php_camera/assets`.

Files:

- `web_php_camera/index.php`: web page to open camera and capture frame.
- `web_php_camera/api/analyze.php`: PHP endpoint to receive image and call Python.
- `web_php_camera/config.php`: bridge config (python path, thresholds, model paths).
- `src/analyze_image_api.py`: Python API bridge script that returns JSON.

Run local PHP server:

```bash
php -S 127.0.0.1:8080 -t web_php_camera
```

Open browser:

```text
http://127.0.0.1:8080
```

Flow:

1. Browser opens camera.
2. Click capture button.
3. Frame is sent to `api/analyze.php`.
4. PHP saves temp image and calls `src/analyze_image_api.py`.
5. Python runs bib detection and returns JSON.
6. Browser shows athlete list.

## Exemple with custom YOLO model:

```bash
python src/run_infer.py --image data\test_images\test1.jpg --person-conf 0.10 --ocr-conf 0.10
```

Optional custom bib model:

```bash
python src/run_infer.py --image path\\to\\athletics.jpg --bib-model models\\bib_detector.pt
```

## Output

- `outputs/predictions.json`
- `outputs/visualized.jpg`

JSON schema:

```json
[
  {
    "athlete_box": {"x1": 0, "y1": 0, "x2": 0, "y2": 0, "confidence": 0.0},
    "bib_box": {"x1": 0, "y1": 0, "x2": 0, "y2": 0, "confidence": 0.0},
    "bib_number": "1234",
    "ocr_confidence": 0.91,
    "method": "bib_model"
  }
]
```

## Notes

- Best quality comes when you train a bib detector on athletics data.
- If image is blurry, number can be missed.
- For better OCR, keep bib height at least 40 pixels in the image.
# Quet_ma_vdv
