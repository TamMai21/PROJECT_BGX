from __future__ import annotations

import argparse
import json
import os
import traceback

from license_plate_reader import LicensePlateReader


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Analyze one image and export JSON for PHP API")
    parser.add_argument("--image", required=True, help="Input image path")
    parser.add_argument("--out-json", required=True, help="Output JSON path")
    parser.add_argument("--vehicle-model", default="yolov8n.pt", help="Path to vehicle model")
    parser.add_argument("--plate-model", default=None, help="Path to plate model")
    parser.add_argument("--vehicle-conf", type=float, default=0.25, help="Vehicle confidence")
    parser.add_argument("--plate-conf", type=float, default=0.25, help="Plate confidence")
    parser.add_argument("--ocr-conf", type=float, default=0.10, help="OCR confidence")
    return parser.parse_args()


def write_json(path: str, payload: dict) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)


def main() -> int:
    args = parse_args()

    try:
        reader = LicensePlateReader(
            vehicle_model_path=args.vehicle_model,
            plate_model_path=args.plate_model,
            vehicle_conf=args.vehicle_conf,
            plate_conf=args.plate_conf,
            ocr_conf=args.ocr_conf,
        )
        predictions = reader.read_plates(args.image)

        payload = {
            "ok": True,
            "count": len(predictions),
            "predictions": [
                {
                    "plate_number": pred.plate_number,
                    "ocr_confidence": pred.ocr_confidence,
                    "method": pred.method,
                    "vehicle_box": {
                        "x1": pred.vehicle_box.x1,
                        "y1": pred.vehicle_box.y1,
                        "x2": pred.vehicle_box.x2,
                        "y2": pred.vehicle_box.y2,
                        "confidence": pred.vehicle_box.confidence,
                    },
                    "plate_box": {
                        "x1": pred.plate_box.x1,
                        "y1": pred.plate_box.y1,
                        "x2": pred.plate_box.x2,
                        "y2": pred.plate_box.y2,
                        "confidence": pred.plate_box.confidence,
                    },
                }
                for pred in predictions
            ],
        }
        write_json(args.out_json, payload)
        return 0
    except Exception as exc:
        payload = {
            "ok": False,
            "error": str(exc),
            "trace": traceback.format_exc(),
        }
        write_json(args.out_json, payload)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
