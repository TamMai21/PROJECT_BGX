from __future__ import annotations

import argparse
import json
import os
import time
from typing import Dict

import cv2

from bib_reader import BibNumberReader


def to_hms(unix_ts: float) -> str:
    return time.strftime("%H:%M:%S", time.localtime(unix_ts))


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Real-time bib number reader from camera")
    parser.add_argument("--camera", type=int, default=0, help="Camera index")
    parser.add_argument("--bib-model", default=None, help="Path to custom bib detector model")
    parser.add_argument("--person-model", default="yolov8n.pt", help="Path to person detector model")
    parser.add_argument("--person-conf", type=float, default=0.25, help="Person detector confidence")
    parser.add_argument("--bib-conf", type=float, default=0.25, help="Bib detector confidence")
    parser.add_argument("--ocr-conf", type=float, default=0.10, help="OCR confidence")
    parser.add_argument("--announce-interval", type=float, default=2.0, help="Seconds between repeated same bib outputs")
    parser.add_argument("--process-every", type=int, default=3, help="Run inference every N frames")
    parser.add_argument("--ocr-every", type=int, default=2, help="Run OCR every N inference cycles")
    parser.add_argument("--input-width", type=int, default=960, help="Resize width before inference (0 = keep original)")
    parser.add_argument("--max-athletes", type=int, default=4, help="Maximum athlete boxes per frame")
    parser.add_argument("--full-fallback", action="store_true", help="Enable full-frame OCR fallback (slower)")
    parser.add_argument("--save-dir", default="outputs/camera", help="Folder for snapshots and logs")
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    os.makedirs(args.save_dir, exist_ok=True)

    reader = BibNumberReader(
        person_model_path=args.person_model,
        bib_model_path=args.bib_model,
        person_conf=args.person_conf,
        bib_conf=args.bib_conf,
        ocr_conf=args.ocr_conf,
    )

    cap = cv2.VideoCapture(args.camera)
    if not cap.isOpened():
        raise RuntimeError(f"Cannot open camera index {args.camera}")

    print("Camera started. Press 'q' to quit.")

    last_seen: Dict[str, float] = {}
    athlete_summary: Dict[str, Dict[str, float | int | str]] = {}
    frame_count = 0
    last_predictions = []

    while True:
        ok, frame = cap.read()
        if not ok:
            print("Cannot read frame from camera.")
            break

        frame_count += 1
        process_frame = frame
        if args.input_width > 0 and frame.shape[1] > args.input_width:
            new_h = int(frame.shape[0] * (args.input_width / frame.shape[1]))
            process_frame = cv2.resize(frame, (args.input_width, new_h), interpolation=cv2.INTER_AREA)

        process_every = max(1, args.process_every)
        ocr_every = max(1, args.ocr_every)
        should_process = frame_count % process_every == 0
        should_run_ocr = frame_count % (process_every * ocr_every) == 0

        if should_process and should_run_ocr:
            predictions = reader.read_bibs_from_frame(
                process_frame,
                fast_mode=True,
                enable_full_fallback=args.full_fallback,
                max_athletes=max(1, args.max_athletes),
            )
            last_predictions = predictions
        else:
            predictions = last_predictions

        now = time.time()
        updated_this_round = False
        for pred in predictions:
            bib = pred.bib_number
            last_time = last_seen.get(bib, 0.0)
            if now - last_time < args.announce_interval:
                continue

            last_seen[bib] = now
            updated_this_round = True

            entry = athlete_summary.get(bib)
            if entry is None:
                entry = {
                    "bib": bib,
                    "count": 0,
                    "best_conf": 0.0,
                    "last_conf": 0.0,
                    "last_method": "",
                    "last_seen_unix": 0.0,
                    "last_seen_hms": "",
                }
                athlete_summary[bib] = entry

            entry["count"] = int(entry["count"]) + 1
            entry["last_conf"] = float(pred.ocr_confidence)
            entry["last_method"] = pred.method
            entry["last_seen_unix"] = now
            entry["last_seen_hms"] = to_hms(now)
            if float(pred.ocr_confidence) > float(entry["best_conf"]):
                entry["best_conf"] = float(pred.ocr_confidence)

            print(
                f"[DETECTED] bib={bib} conf={pred.ocr_confidence:.2f} method={pred.method} "
                f"athlete_box=({pred.athlete_box.x1},{pred.athlete_box.y1},{pred.athlete_box.x2},{pred.athlete_box.y2})"
            )

            snapshot_name = f"bib_{bib}_{int(now)}_{frame_count}.jpg"
            snapshot_path = os.path.join(args.save_dir, snapshot_name)
            vis = reader.visualize_frame(process_frame.copy(), [pred])
            cv2.imwrite(snapshot_path, vis)

        if updated_this_round:
            ranked = sorted(
                athlete_summary.values(),
                key=lambda item: float(item["last_seen_unix"]),
                reverse=True,
            )
            print("[ATHLETE LIST]")
            for idx, item in enumerate(ranked, start=1):
                print(
                    f"{idx}. bib={item['bib']} count={item['count']} "
                    f"best_conf={float(item['best_conf']):.2f} method={item['last_method']} "
                    f"last_seen={item['last_seen_hms']}"
                )

        vis_frame = reader.visualize_frame(process_frame.copy(), predictions)
        cv2.putText(
            vis_frame,
            f"process_every={process_every} ocr_every={ocr_every} full_fallback={'on' if args.full_fallback else 'off'}",
            (10, 24),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            (255, 255, 0),
            2,
            cv2.LINE_AA,
        )

        ranked_for_overlay = sorted(
            athlete_summary.values(),
            key=lambda item: float(item["last_seen_unix"]),
            reverse=True,
        )
        cv2.putText(
            vis_frame,
            f"athletes={len(ranked_for_overlay)}",
            (10, 50),
            cv2.FONT_HERSHEY_SIMPLEX,
            0.6,
            (0, 255, 255),
            2,
            cv2.LINE_AA,
        )
        for idx, item in enumerate(ranked_for_overlay[:8], start=1):
            line_y = 50 + idx * 22
            text = (
                f"{idx}. bib {item['bib']} conf {float(item['last_conf']):.2f} "
                f"seen {item['count']} last {item['last_seen_hms']}"
            )
            cv2.putText(
                vis_frame,
                text,
                (10, line_y),
                cv2.FONT_HERSHEY_SIMPLEX,
                0.55,
                (255, 255, 255),
                2,
                cv2.LINE_AA,
            )
        cv2.imshow("Bib Reader Camera", vis_frame)

        key = cv2.waitKey(1) & 0xFF
        if key == ord("q"):
            break

    cap.release()
    cv2.destroyAllWindows()

    summary_path = os.path.join(args.save_dir, "athletes_summary.json")
    ranked_final = sorted(
        athlete_summary.values(),
        key=lambda item: float(item["last_seen_unix"]),
        reverse=True,
    )
    with open(summary_path, "w", encoding="utf-8") as f:
        json.dump(ranked_final, f, indent=2)

    print(f"Saved athlete list to: {summary_path}")


if __name__ == "__main__":
    main()
