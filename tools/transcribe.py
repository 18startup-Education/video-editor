"""transcribe: whisper.cpp (English) -> words.json + captions.srt."""
import argparse
import os
import tempfile
from common import exe, run, load_json, save_json, WHISPER, MODEL


def srt_time(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def main():
    ap = argparse.ArgumentParser(description="Transcribe English speech with whisper.cpp into words.json and captions.srt. "
                                 "For Telugu use the telugu-captions skill (ElevenLabs Scribe), not this tool.")
    ap.add_argument("video")
    ap.add_argument("--out", default=None, help="output dir (default: <video dir>/../work)")
    ap.add_argument("--lang", default="en")
    ap.add_argument("--words-per-line", type=int, default=4)
    a = ap.parse_args()
    if a.lang != "en":
        raise SystemExit("Only English is supported here; Whisper is unreliable for Telugu.")

    out = a.out or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(a.video))), "work")
    os.makedirs(out, exist_ok=True)
    wav = os.path.join(tempfile.gettempdir(), "vs_transcribe.wav")
    run([exe("ffmpeg"), "-y", "-v", "error", "-i", a.video, "-ar", "16000", "-ac", "1", wav])
    base = os.path.join(out, "whisper")
    # -ml 1 -sow: one token per segment gives word-level timings; -oj writes JSON
    run([WHISPER, "-m", MODEL, "-f", wav, "-l", a.lang, "-ml", "1", "-sow", "-oj", "-of", base])
    data = load_json(base + ".json")
    words = []
    for seg in data.get("transcription", []):
        txt = seg["text"].strip()
        if not txt or txt.startswith("["):
            continue
        s, e = seg["offsets"]["from"] / 1000, seg["offsets"]["to"] / 1000
        if words and not seg["text"].startswith(" ") and not txt[0] in ".,!?":
            words[-1]["word"] += txt
            words[-1]["end"] = e
        elif txt[0] in ".,!?" and words:
            words[-1]["word"] += txt
        else:
            words.append({"word": txt, "start": s, "end": e})
    save_json(os.path.join(out, "words.json"), words)

    lines = []
    for i in range(0, len(words), a.words_per_line):
        g = words[i:i + a.words_per_line]
        lines.append(f"{len(lines) + 1}\n{srt_time(g[0]['start'])} --> {srt_time(g[-1]['end'])}\n{' '.join(w['word'] for w in g)}\n")
    with open(os.path.join(out, "captions.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"{len(words)} words -> {out}\\words.json, captions.srt")


if __name__ == "__main__":
    main()
