"""transcribe: ElevenLabs Scribe (online, default) or whisper.cpp on this PC -> words.json + captions.srt.

Scribe runs online, so this PC's CPU and GPU stay free; only a small audio file is uploaded.
It is used whenever ELEVENLABS_API_KEY is set (environment, or .env / .env.local in the editing
folder). Without a key, or with --engine whisper, whisper.cpp runs here as before (English only).
"""
import argparse
import json
import os
import tempfile
import urllib.error
import urllib.request
import uuid
from common import exe, run, load_json, save_json, WHISPER, MODEL

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SCRIBE_URL = "https://api.elevenlabs.io/v1/speech-to-text"
LANGS = {"en": "eng", "te": "tel", "hi": "hin"}


def eleven_key():
    k = os.environ.get("ELEVENLABS_API_KEY")
    if k:
        return k.strip()
    for name in (".env.local", ".env"):
        f = os.path.join(ROOT, name)
        if os.path.exists(f):
            for line in open(f, encoding="utf-8", errors="ignore"):
                if line.startswith("ELEVENLABS_API_KEY="):
                    v = line.split("=", 1)[1].strip().strip('"').strip("'")
                    if v:
                        return v
    return None


def scribe(audio, lang, key):
    """Word timings from ElevenLabs Scribe: [{word, start, end}]."""
    b = uuid.uuid4().hex
    parts = []
    def field(n, v):
        parts.append(f"--{b}\r\nContent-Disposition: form-data; name=\"{n}\"\r\n\r\n{v}\r\n".encode())
    field("model_id", os.environ.get("ELEVENLABS_STT_MODEL", "scribe_v1"))
    field("timestamps_granularity", "word")
    field("tag_audio_events", "false")
    if lang in LANGS:
        field("language_code", LANGS[lang])
    parts.append(f"--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"audio.mp3\"\r\nContent-Type: audio/mpeg\r\n\r\n".encode())
    parts.append(open(audio, "rb").read())
    parts.append(f"\r\n--{b}--\r\n".encode())
    req = urllib.request.Request(SCRIBE_URL, data=b"".join(parts), method="POST",
                                 headers={"xi-api-key": key, "Content-Type": f"multipart/form-data; boundary={b}"})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            data = json.loads(r.read().decode("utf-8"))
    except Exception as e:
        # Lets render-guard.mjs allow the local Whisper / CTC fallback for the next 30 minutes.
        open(os.path.join(ROOT, ".speech-online-failed"), "w").write(str(e)[:300])
        detail = e.read().decode('utf-8', 'ignore')[:300] if isinstance(e, urllib.error.HTTPError) else str(e)
        raise SystemExit(f"ElevenLabs Scribe failed: {detail}. Local Whisper / CTC is allowed for 30 minutes as a fallback.")
    words = []
    for w in data.get("words", []):
        if w.get("type", "word") != "word":
            continue
        t = (w.get("text") or "").strip()
        if not t:
            continue
        if words and t[0] in ".,!?;:":
            words[-1]["word"] += t
            continue
        words.append({"word": t, "start": round(float(w["start"]), 3), "end": round(float(w["end"]), 3)})
    return words


def srt_time(t):
    ms = int(round(t * 1000))
    return f"{ms // 3600000:02}:{ms // 60000 % 60:02}:{ms // 1000 % 60:02},{ms % 1000:03}"


def main():
    ap = argparse.ArgumentParser(description="Transcribe speech into words.json and captions.srt, online with ElevenLabs "
                                 "Scribe (default when ELEVENLABS_API_KEY is set) or with whisper.cpp on this PC.")
    ap.add_argument("video")
    ap.add_argument("--out", default=None, help="output dir (default: <video dir>/../work)")
    ap.add_argument("--lang", default="en")
    ap.add_argument("--words-per-line", type=int, default=4)
    ap.add_argument("--engine", choices=["auto", "scribe", "whisper"], default="auto",
                    help="auto (default): Scribe online when ELEVENLABS_API_KEY is set, else whisper.cpp on this PC")
    ap.add_argument("--start", type=float, default=None, help="only this part of the file: start seconds")
    ap.add_argument("--end", type=float, default=None, help="only this part of the file: end seconds")
    a = ap.parse_args()

    out = a.out or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(a.video))), "work")
    os.makedirs(out, exist_ok=True)
    cut = (["-ss", str(a.start)] if a.start is not None else []) + (["-to", str(a.end)] if a.end is not None else [])
    key = eleven_key() if a.engine != "whisper" else None
    if a.engine == "scribe" and not key:
        raise SystemExit("ELEVENLABS_API_KEY is not set (add it to D:\\Editing\\.env.local).")
    if key:
        mp3 = os.path.join(tempfile.gettempdir(), f"vs_scribe_{os.getpid()}.mp3")
        # Small upload: mono 64 kbps mp3 (about 0.5 MB a minute).
        run([exe("ffmpeg"), "-y", "-v", "error", *cut, "-i", a.video, "-vn", "-ac", "1", "-ar", "22050", "-b:a", "64k", mp3])
        try:
            words = scribe(mp3, a.lang, key)
        finally:
            try:
                os.remove(mp3)
            except OSError:
                pass
        engine = "ElevenLabs Scribe (online)"
    else:
        if a.lang != "en":
            raise SystemExit("Whisper on this PC is English only. Add ELEVENLABS_API_KEY to use Scribe for Telugu.")
        words = whisper_words(a, out, cut)
        engine = "whisper.cpp on this PC"
    if a.start:
        for w in words:
            w["start"] = round(w["start"] + a.start, 3)
            w["end"] = round(w["end"] + a.start, 3)
    finish(a, out, words, engine)


def whisper_words(a, out, cut):
    wav = os.path.join(tempfile.gettempdir(), "vs_transcribe.wav")
    run([exe("ffmpeg"), "-y", "-v", "error", *cut, "-i", a.video, "-ar", "16000", "-ac", "1", wav])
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
    return words


def finish(a, out, words, engine):
    save_json(os.path.join(out, "words.json"), words)

    lines = []
    for i in range(0, len(words), a.words_per_line):
        g = words[i:i + a.words_per_line]
        lines.append(f"{len(lines) + 1}\n{srt_time(g[0]['start'])} --> {srt_time(g[-1]['end'])}\n{' '.join(w['word'] for w in g)}\n")
    with open(os.path.join(out, "captions.srt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print(f"{len(words)} words ({engine}) -> {out}\\words.json, captions.srt")


if __name__ == "__main__":
    main()
