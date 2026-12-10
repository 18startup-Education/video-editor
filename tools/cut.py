"""cut: drop silences, fillers and retakes; cut only at real silence. Writes segments for edit.json."""
import argparse
import os
import re
from common import load_json, save_json, project_dir

FILLERS = {"um", "uh", "umm", "uhh", "er", "erm", "ah", "hmm", "mm"}


def main():
    ap = argparse.ArgumentParser(description="Compute keep-segments from words.json: tight pauses, no fillers, later take wins.")
    ap.add_argument("words_json")
    ap.add_argument("--video", required=True, help="path of the raw video (stored in segments, relative to D:\\Editing)")
    ap.add_argument("--out", default=None, help="default: segments.json next to words.json")
    ap.add_argument("--max-gap", type=float, default=0.25, help="longest pause kept (s)")
    ap.add_argument("--pad", type=float, default=0.06, help="padding around speech so no word is clipped")
    ap.add_argument("--min-seg", type=float, default=0.3, help="drop leftovers shorter than this")
    ap.add_argument("--retake-window", type=int, default=6, help="words compared to detect a repeated start")
    a = ap.parse_args()

    words = [w for w in load_json(a.words_json)]
    clean = lambda s: re.sub(r"[^a-z0-9']", "", s.lower())
    # 1. remove fillers
    words = [w for w in words if clean(w["word"]) not in FILLERS]
    # 2. retakes: if a run of N words repeats later, drop the earlier occurrence (later take wins)
    n = a.retake_window
    drop = set()
    keys = [clean(w["word"]) for w in words]
    for i in range(len(words) - n):
        for j in range(i + 1, min(len(words) - n, i + 60)):
            if keys[i:i + n] == keys[j:j + n] and all(keys[i:i + n]):
                drop.update(range(i, j))
                break
    words = [w for k, w in enumerate(words) if k not in drop]
    # 3. group into segments split on gaps longer than max_gap
    segs = []
    for w in words:
        if segs and w["start"] - segs[-1][1] <= a.max_gap:
            segs[-1][1] = w["end"]
        else:
            segs.append([w["start"], w["end"]])
    out_segs = [{"src": a.video.replace("\\", "/"), "from": max(0, s - a.pad), "to": e + a.pad} for s, e in segs if e - s >= a.min_seg]
    out = a.out or os.path.join(os.path.dirname(os.path.abspath(a.words_json)), "segments.json")
    save_json(out, out_segs)
    total = sum(s["to"] - s["from"] for s in out_segs)
    print(f"{len(out_segs)} segments, {total:.1f}s kept -> {out}")
    print("Note: pass 1.1x speed and -14 LUFS in the final render/audio-polish step, not here.")


if __name__ == "__main__":
    main()
