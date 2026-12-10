"""AI avatar ("clone me"): your voice + your face saying any script.

Pipeline (same shape as HeyGen's digital twin):
    base clip of you  +  ElevenLabs voice clone  ->  script -> speech  ->  hosted lip-sync (fal.ai)  ->  raw/avatar_*.mp4

Commands
    base   <video> --name me [--start S --end S]       cut a clean base clip + voice sample into assets/avatar/<name>/
    voice  --name me [--audio FILE] --yes              make the ElevenLabs Instant Voice Clone (saves voice_id)
    speak  --name me --script FILE --lang te|en        script -> mp3 in the cloned voice
    sync   --video V --audio A [--model M] --yes       lip-sync any clip to any audio
    make   --name me --script FILE --lang te --project "Ads/My video" [--model M] --yes
                                                        speak + sync, result lands in the project's raw/ as footage

Keys live in D:\\Editing\\.env (the user adds them; never print them):
    ELEVENLABS_API_KEY=...      FAL_KEY=...

Paid calls (voice clone, lip-sync) print their cost first and only run with --yes.
"""
import argparse
import json
import os
import re
import shutil
import sys
import tempfile
import time

import requests

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT, exe, load_json, probe, run, save_json  # noqa: E402

AVATAR_DIR = os.path.join(ROOT, "assets", "avatar")
XI = "https://api.elevenlabs.io/v1"

# Telugu is only in eleven_v3 / eleven_v4 (not multilingual_v2 or flash_v2_5).
TTS_MODEL = {"te": "eleven_v3", "en": "eleven_multilingual_v2"}
TTS_CHAR_LIMIT = {"eleven_v3": 4500, "eleven_multilingual_v2": 9500, "eleven_flash_v2_5": 38000, "eleven_v4": 95000}

LIPSYNC = {
    # name: (fal model id, short description)
    "latentsync": ("fal-ai/latentsync", "mouth only, keeps your real footage (Instant Avatar style)"),
    "sync": ("fal-ai/sync-lipsync", "sync.so lipsync, mouth only"),
    "infinitalk": ("fal-ai/infinitalk/video-to-video", "re-animates head + body from the audio (Avatar V style)"),
}


# ---------- helpers ----------

def load_env():
    for f in (".env", ".env.local"):
        p = os.path.join(ROOT, f)
        if os.path.exists(p):
            for line in open(p, encoding="utf-8-sig"):
                m = re.match(r"\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$", line)
                if m and m.group(1) not in os.environ:
                    os.environ[m.group(1)] = m.group(2).strip().strip('"').strip("'")


def need_key(name):
    v = os.environ.get(name, "").strip()
    if not v:
        sys.exit(f"{name} is missing. Add a line  {name}=...  to {os.path.join(ROOT, '.env')} (don't paste it in chat).")
    return v


def duration(path):
    return float(probe(path)["format"]["duration"])


def profile_path(name):
    return os.path.join(AVATAR_DIR, name, "profile.json")


def load_profile(name):
    p = profile_path(name)
    if not os.path.exists(p):
        sys.exit(f"No avatar '{name}' yet. Run:  python tools/avatar.py base <your video> --name {name}")
    return load_json(p)


def confirm(yes, cost_line):
    print(cost_line)
    if not yes:
        sys.exit("Not sent. Re-run with --yes to go ahead.")


def read_script(a):
    if getattr(a, "text", None):
        return a.text.strip()
    if not a.script:
        sys.exit("Give --script FILE or --text \"...\"")
    with open(a.script, encoding="utf-8-sig") as f:
        return f.read().strip()


# ---------- base: cut a clean base clip + voice sample ----------

def cmd_base(a):
    src = os.path.abspath(a.video)
    d = os.path.join(AVATAR_DIR, a.name)
    os.makedirs(d, exist_ok=True)
    cut = []
    if a.start is not None:
        cut += ["-ss", str(a.start)]
    if a.end is not None:
        cut += ["-to", str(a.end)]
    base = os.path.join(d, "base.mp4")
    # Long side max 1920, 25 fps, H.264 + AAC: what every lip-sync model accepts.
    vf = "scale='if(gt(iw,ih),min(1920,iw),-2)':'if(gt(iw,ih),-2,min(1920,ih))',fps=25,format=yuv420p"
    run([exe("ffmpeg"), "-y", "-v", "error", *cut, "-i", src, "-vf", vf,
         "-c:v", "libx264", "-crf", "16", "-preset", "medium", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", base])
    sample = os.path.join(d, "voice_sample.mp3")
    run([exe("ffmpeg"), "-y", "-v", "error", "-i", base, "-vn", "-ac", "1", "-ar", "44100",
         "-af", "highpass=f=70,loudnorm=I=-16:TP=-1.5", "-b:a", "192k", sample])
    p = profile_path(a.name)
    prof = load_json(p) if os.path.exists(p) else {"name": a.name}
    prof.update({"base": base, "voice_sample": sample, "source": src, "base_seconds": round(duration(base), 2)})
    save_json(p, prof)
    print(f"Base clip: {base}  ({prof['base_seconds']} s)")
    print(f"Voice sample: {sample}")
    if prof["base_seconds"] < 10:
        print("Note: under 10 s of footage. 30 s - 2 min works better (more natural movement to loop).")


# ---------- voice: ElevenLabs Instant Voice Clone ----------

def cmd_voice(a):
    prof = load_profile(a.name)
    audio = os.path.abspath(a.audio) if a.audio else prof.get("voice_sample")
    if not audio or not os.path.exists(audio):
        sys.exit("No voice sample. Run `base` first or pass --audio.")
    secs = duration(audio)
    if prof.get("voice_id") and not a.replace:
        sys.exit(f"Avatar '{a.name}' already has a voice ({prof['voice_id']}). Use --replace to make a new one.")
    confirm(a.yes, f"Instant Voice Clone from {os.path.basename(audio)} ({secs:.0f} s). Uses one voice slot on your "
                   "ElevenLabs plan (Starter or higher); no per-use credit charge.")
    key = need_key("ELEVENLABS_API_KEY")
    with open(audio, "rb") as f:
        r = requests.post(f"{XI}/voices/add", headers={"xi-api-key": key},
                          data={"name": f"Avatar - {a.name}", "remove_background_noise": "true",
                                "description": "Own voice, cloned for the AI avatar tool"},
                          files=[("files", (os.path.basename(audio), f, "audio/mpeg"))], timeout=300)
    if r.status_code >= 300:
        sys.exit(f"ElevenLabs voice clone failed ({r.status_code}): {r.text[:500]}")
    prof["voice_id"] = r.json()["voice_id"]
    save_json(profile_path(a.name), prof)
    print(f"Voice cloned. voice_id saved to {profile_path(a.name)}")


# ---------- speak: script -> mp3 ----------

def split_text(text, limit):
    if len(text) <= limit:
        return [text]
    parts, cur = [], ""
    for sent in re.split(r"(?<=[.!?।\n])\s+", text):
        if len(cur) + len(sent) + 1 > limit and cur:
            parts.append(cur.strip())
            cur = ""
        cur += sent + " "
    if cur.strip():
        parts.append(cur.strip())
    return parts


def tts(prof, text, lang, out, model=None):
    key = need_key("ELEVENLABS_API_KEY")
    vid = prof.get("voice_id") or sys.exit("No cloned voice yet. Run:  python tools/avatar.py voice --name "
                                           f"{prof['name']} --yes")
    model = model or TTS_MODEL.get(lang, "eleven_v3")
    chunks = split_text(text, TTS_CHAR_LIMIT.get(model, 4500))
    tmp = tempfile.mkdtemp(prefix="avatar_tts_")
    files = []
    print(f"Speaking {len(text)} characters with {model} ({len(chunks)} part(s)); uses that many ElevenLabs credits.")
    for i, chunk in enumerate(chunks):
        body = {"text": chunk, "model_id": model,
                "voice_settings": {"stability": 0.5, "similarity_boost": 0.85, "style": 0.0, "use_speaker_boost": True}}
        if model != "eleven_multilingual_v2":
            body["language_code"] = lang
        r = requests.post(f"{XI}/text-to-speech/{vid}?output_format=mp3_44100_192",
                          headers={"xi-api-key": key, "Content-Type": "application/json"}, json=body, timeout=600)
        if r.status_code >= 300:
            sys.exit(f"ElevenLabs TTS failed ({r.status_code}): {r.text[:500]}")
        p = os.path.join(tmp, f"{i:03d}.mp3")
        open(p, "wb").write(r.content)
        files.append(p)
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    if len(files) == 1:
        shutil.copyfile(files[0], out)
    else:
        lst = os.path.join(tmp, "list.txt")
        open(lst, "w", encoding="utf-8").write("".join(f"file '{f}'\n" for f in files))
        run([exe("ffmpeg"), "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", lst, "-c:a", "libmp3lame",
             "-b:a", "192k", out])
    shutil.rmtree(tmp, ignore_errors=True)
    print(f"Speech: {out}  ({duration(out):.1f} s)")
    return out


def cmd_speak(a):
    prof = load_profile(a.name)
    out = a.out or os.path.join(AVATAR_DIR, a.name, "speech", f"speech_{time.strftime('%Y%m%d_%H%M%S')}.mp3")
    tts(prof, read_script(a), a.lang, out, a.tts_model)


# ---------- sync: lip-sync on fal.ai ----------

def cost_of(model, audio_secs, resolution):
    if model == "latentsync":
        return 0.20 + max(0.0, audio_secs - 40) * 0.005
    if model == "sync":
        return audio_secs / 60 * 0.7
    if model == "infinitalk":
        return audio_secs * 0.3 * (2 if resolution == "720p" else 1)
    return 0.0


def lipsync(video, audio, out, model, yes, resolution="480p", prompt=None):
    if model not in LIPSYNC:
        sys.exit(f"--model must be one of {', '.join(LIPSYNC)}")
    fal_id, desc = LIPSYNC[model]
    asecs, vsecs = duration(audio), duration(video)
    confirm(yes, f"Lip-sync with {model} ({desc}) on fal.ai: {asecs:.1f} s of speech over a {vsecs:.1f} s base clip. "
                 f"Estimated cost about ${cost_of(model, asecs, resolution):.2f} (check fal.ai for live prices).")
    os.environ["FAL_KEY"] = need_key("FAL_KEY")
    import fal_client

    print("Uploading base clip and audio to fal.ai ...")
    v_url = fal_client.upload_file(video)
    a_url = fal_client.upload_file(audio)
    args = {"video_url": v_url, "audio_url": a_url}
    if model == "latentsync":
        args.update({"loop_mode": "pingpong", "guidance_scale": 1.5})
    elif model == "sync":
        args.update({"sync_mode": "bounce"})
    elif model == "infinitalk":
        args.update({"resolution": resolution,
                     "prompt": prompt or "A person talking naturally to the camera, calm natural head and hand "
                                         "movement, same clothes, same room, steady camera."})

    t0 = time.time()
    handle = fal_client.submit(fal_id, arguments=args)
    print(f"Queued on fal.ai (request {handle.request_id}). Waiting ...")
    last = None
    while True:
        st = handle.status(with_logs=False)
        name = type(st).__name__
        if name != last:
            print(f"  {name} ({time.time() - t0:.0f} s)")
            last = name
        if isinstance(st, fal_client.Completed):
            break
        time.sleep(5)
    res = handle.get()
    url = (res.get("video") or {}).get("url")
    if not url:
        sys.exit(f"fal.ai returned no video: {json.dumps(res)[:800]}")
    os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True)
    with requests.get(url, stream=True, timeout=600) as r:
        r.raise_for_status()
        with open(out, "wb") as f:
            for b in r.iter_content(1 << 20):
                f.write(b)
    print(f"Avatar video: {out}  ({duration(out):.1f} s, took {time.time() - t0:.0f} s)")
    return out


def cmd_sync(a):
    out = a.out or os.path.splitext(a.audio)[0] + f"_{a.model}.mp4"
    lipsync(os.path.abspath(a.video), os.path.abspath(a.audio), out, a.model, a.yes, a.resolution, a.prompt)


# ---------- make: script -> avatar clip in a project ----------

def cmd_make(a):
    prof = load_profile(a.name)
    proj = os.path.join(ROOT, "projects", a.project)
    if not os.path.isdir(proj):
        sys.exit(f"No project folder {proj}")
    stamp = time.strftime("%Y%m%d_%H%M%S")
    stem = a.out_name or f"avatar_{stamp}"
    work = os.path.join(proj, "work", "avatar")
    os.makedirs(work, exist_ok=True)
    text = read_script(a)
    open(os.path.join(work, f"{stem}.txt"), "w", encoding="utf-8").write(text)  # exact caption text for later
    # Show the lip-sync cost before spending TTS credits.
    if not a.yes:
        est_secs = len(text) / (13 if a.lang == "te" else 15)
        confirm(False, f"About {est_secs:.0f} s of speech. TTS uses about {len(text)} ElevenLabs credits; lip-sync with "
                       f"{a.model} about ${cost_of(a.model, est_secs, a.resolution):.2f}.")
    audio = tts(prof, text, a.lang, os.path.join(work, f"{stem}.mp3"), a.tts_model)
    out = os.path.join(proj, "raw", f"{stem}.mp4")
    lipsync(prof["base"], audio, out, a.model, True, a.resolution, a.prompt)
    print(f"Script saved next to it (use it as the caption text): {os.path.join(work, stem + '.txt')}")


def main():
    load_env()
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)

    b = sub.add_parser("base", help="cut a base clip + voice sample from a video of you")
    b.add_argument("video"); b.add_argument("--name", default="me")
    b.add_argument("--start", type=float); b.add_argument("--end", type=float)

    v = sub.add_parser("voice", help="ElevenLabs Instant Voice Clone")
    v.add_argument("--name", default="me"); v.add_argument("--audio")
    v.add_argument("--replace", action="store_true"); v.add_argument("--yes", action="store_true")

    def script_args(p):
        p.add_argument("--script"); p.add_argument("--text")
        p.add_argument("--lang", default="te", choices=["te", "en", "hi", "ta", "kn"])
        p.add_argument("--tts-model", help="override the ElevenLabs model id")

    def sync_args(p):
        p.add_argument("--model", default="latentsync", choices=list(LIPSYNC))
        p.add_argument("--resolution", default="480p", choices=["480p", "720p"], help="infinitalk only")
        p.add_argument("--prompt", help="infinitalk only: describe the scene/motion")
        p.add_argument("--yes", action="store_true")

    s = sub.add_parser("speak", help="script -> mp3 in your cloned voice")
    s.add_argument("--name", default="me"); s.add_argument("--out"); script_args(s)

    y = sub.add_parser("sync", help="lip-sync a clip to an audio file")
    y.add_argument("--video", required=True); y.add_argument("--audio", required=True); y.add_argument("--out")
    sync_args(y)

    m = sub.add_parser("make", help="script -> avatar clip in a project's raw/")
    m.add_argument("--name", default="me"); m.add_argument("--project", required=True)
    m.add_argument("--out-name"); script_args(m); sync_args(m)

    a = ap.parse_args()
    {"base": cmd_base, "voice": cmd_voice, "speak": cmd_speak, "sync": cmd_sync, "make": cmd_make}[a.cmd](a)


if __name__ == "__main__":
    main()
