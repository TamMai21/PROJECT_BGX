from __future__ import annotations

import argparse
import os

from bib_reader import BibNumberReader


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Read athletics bib numbers from a single image")
    parser.add_argument("--image", required=True, help="Input image path")
    parser.add_argument("--bib-model", default=None, help="Path to custom bib detector model")
    parser.add_argument("--person-model", default="yolov8n.pt", help="Path to person detector model")
    parser.add_argument("--out-json", default="outputs/predictions.json", help="Output json path")
    parser.add_argument("--out-image", default="outputs/visualized.jpg", help="Output visualization path")
    parser.add_argument("--person-conf", type=float, default=0.35, help="Person detector confidence")
    parser.add_argument("--bib-conf", type=float, default=0.25, help="Bib detector confidence")
    parser.add_argument("--ocr-conf", type=float, default=0.40, help="OCR confidence")
    return parser.parse_args()


def main() -> None:
    args = parse_args()

    if not os.path.isfile(args.image):
        raise FileNotFoundError(f"Image does not exist: {args.image}")

    reader = BibNumberReader(
        person_model_path=args.person_model,
        bib_model_path=args.bib_model,
        person_conf=args.person_conf,
        bib_conf=args.bib_conf,
        ocr_conf=args.ocr_conf,
    )

    predictions = reader.read_bibs(args.image, save_visualization_to=args.out_image)
    reader.save_json(predictions, args.out_json)

    print(f"Found {len(predictions)} bib predictions")
    for idx, pred in enumerate(predictions, start=1):
        print(
            f"#{idx} bib={pred.bib_number} ocr_conf={pred.ocr_confidence:.2f} "
            f"method={pred.method} athlete_box=({pred.athlete_box.x1},{pred.athlete_box.y1},"
            f"{pred.athlete_box.x2},{pred.athlete_box.y2})"
        )


if __name__ == "__main__":
    main()
