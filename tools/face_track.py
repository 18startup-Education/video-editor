"""face-track + cutout: where is the face (keep text off it) and a person mask (text behind me)."""
import argparse
import os
import cv2
import numpy as np
from common import save_json


def main():
    ap = argparse.ArgumentParser(description="Track the face box per sample and optionally write a person-mask video "
                                 "(white = person) for text-behind-me effects. Uses OpenCV; mediapipe segmentation if available.")
    ap.add_argument("video")
    ap.add_argument("--out", default=None, help="default: <video dir>/../work")
    ap.add_argument("--every", type=float, default=0.25, help="seconds between face samples")
    ap.add_argument("--cutout", action="store_true", help="also write cutout_mask.mp4 (needs mediapipe)")
    a = ap.parse_args()

    out = a.out or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(a.video))), "work")
    os.makedirs(out, exist_ok=True)
    cap = cv2.VideoCapture(a.video)
    fps = cap.get(cv2.CAP_PROP_FPS) or 30
    W, H = int(cap.get(3)), int(cap.get(4))
    det = cv2.CascadeClassifier(cv2.data.haarcascades + "haarcascade_frontalface_default.xml")

    seg = None
    if a.cutout:
        try:
            import mediapipe as mp
            seg = mp.solutions.selfie_segmentation.SelfieSegmentation(model_selection=1)
        except Exception as e:  # mediapipe API differs per version
            print("cutout unavailable:", e)
    writer = cv2.VideoWriter(os.path.join(out, "cutout_mask.mp4"), cv2.VideoWriter_fourcc(*"mp4v"), fps, (W, H), False) if seg else None

    boxes, i, step = [], 0, max(1, int(fps * a.every))
    while True:
        ok, fr = cap.read()
        if not ok:
            break
        if i % step == 0:
            g = cv2.cvtColor(fr, cv2.COLOR_BGR2GRAY)
            f = det.detectMultiScale(g, 1.1, 5, minSize=(W // 12, W // 12))
            if len(f):
                x, y, w, h = max(f, key=lambda b: b[2] * b[3])
                boxes.append({"t": round(i / fps, 3), "x": int(x) / W, "y": int(y) / H, "w": int(w) / W, "h": int(h) / H})
        if seg:
            m = seg.process(cv2.cvtColor(fr, cv2.COLOR_BGR2RGB)).segmentation_mask
            writer.write(((m > 0.5) * 255).astype(np.uint8))
        i += 1
    cap.release()
    if writer:
        writer.release()
    save_json(os.path.join(out, "face_track.json"), boxes)
    print(f"{len(boxes)} face samples -> {out}\\face_track.json" + (" + cutout_mask.mp4" if seg else ""))


if __name__ == "__main__":
    main()
