"""align-script: put the creator's OWN script text onto spoken word timings."""
import argparse
import difflib
import os
import re
from common import load_json, save_json


def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


def main():
    ap = argparse.ArgumentParser(description="Align your script words to the timings in words.json. "
                                 "Script spelling is kept exactly; only timing comes from the audio.")
    ap.add_argument("words_json", help="words.json from transcribe (or Scribe)")
    ap.add_argument("script_txt")
    ap.add_argument("--out", default=None, help="default: aligned.json next to words.json")
    a = ap.parse_args()

    spoken = load_json(a.words_json)
    script = open(a.script_txt, encoding="utf-8").read().split()
    sm = difflib.SequenceMatcher(None, [norm(w["word"]) for w in spoken], [norm(w) for w in script], autojunk=False)
    aligned = [None] * len(script)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == "equal":
            for k in range(i2 - i1):
                aligned[j1 + k] = {"word": script[j1 + k], "start": spoken[i1 + k]["start"], "end": spoken[i1 + k]["end"]}
        elif tag == "replace" and (i2 - i1) > 0:
            n, m = i2 - i1, j2 - j1
            for k in range(m):  # spread script words across the spoken span
                s = spoken[i1 + min(n - 1, k * n // m)]
                aligned[j1 + k] = {"word": script[j1 + k], "start": s["start"], "end": s["end"], "approx": True}
    # fill gaps by interpolating between neighbours
    for i, w in enumerate(aligned):
        if w is None:
            prev = next((aligned[j] for j in range(i - 1, -1, -1) if aligned[j]), None)
            nxt = next((aligned[j] for j in range(i + 1, len(aligned)) if aligned[j]), None)
            t = prev["end"] if prev else (nxt["start"] if nxt else 0)
            aligned[i] = {"word": script[i], "start": t, "end": t + 0.2, "approx": True}
    out = a.out or os.path.join(os.path.dirname(os.path.abspath(a.words_json)), "aligned.json")
    save_json(out, aligned)
    diff = [w["word"] for w in aligned if w.get("approx")]
    print(f"aligned {len(aligned)} words; {len(diff)} not matched exactly (said differently or unclear):")
    print(" ".join(diff[:60]))


if __name__ == "__main__":
    main()
