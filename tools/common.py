"""Shared helpers for the Video-Studio tools."""
import json
import os
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WHISPER = os.path.join(ROOT, "tools", "whisper.cpp", "Release", "whisper-cli.exe")
# Cloud server (Linux container): whisper.cpp is built into the image and on PATH.
if os.name != "nt":
    WHISPER = os.environ.get("WHISPER_CLI") or shutil.which("whisper-cli") or WHISPER
MODEL = os.path.join(ROOT, "models", "ggml-large-v3-turbo-q5_0.bin")


def exe(name):
    p = shutil.which(name)
    if not p:
        sys.exit(f"{name} not found on PATH (restart the terminal after install)")
    return p


def run(cmd, capture=True):
    r = subprocess.run(cmd, capture_output=capture, text=True, encoding="utf-8", errors="replace")
    if r.returncode != 0:
        sys.exit(f"command failed: {' '.join(map(str, cmd))}\n{r.stderr[-2000:] if capture else ''}")
    return r


def probe(path):
    r = run([exe("ffprobe"), "-v", "error", "-print_format", "json", "-show_format", "-show_streams", path])
    return json.loads(r.stdout)


def project_dir(name):
    return os.path.join(ROOT, "projects", name)


def load_json(path):
    with open(path, encoding="utf-8-sig") as f:
        return json.load(f)


def save_json(path, data):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def remotion_temp():
    """Give this run's Remotion its own temp folder (%TEMP%/edrun-<pid>-<time>), so several videos can render at the
    same time and one run's clean-up never deletes another's files. Call before starting Remotion; the folder goes in
    clean_remotion_temp()."""
    import tempfile, time
    if os.environ.get("EDRUN_DIR"):
        return os.environ["EDRUN_DIR"]
    base = os.environ.get("EDRUN_BASE") or tempfile.gettempdir()
    d = os.path.join(base, f"edrun-{os.getpid()}-{int(time.time())}")
    os.makedirs(d, exist_ok=True)
    os.environ.update(EDRUN_BASE=base, EDRUN_DIR=d, TEMP=d, TMP=d)
    return d


def clean_remotion_temp():
    """Remotion copies every asset (the whole source video) into %TEMP%/remotion-v*-assets* for each still/render and never
    deletes it: 1,037 leftover copies filled C: (200 GB) on Orientation. Call after every render/still batch.
    Deletes this run's own folder (remotion_temp) at once; other runs' leftovers only once they are 6 hours old, so a
    render running in parallel for another video keeps its files."""
    import glob, shutil, tempfile, time
    n = 0
    own = os.environ.get("EDRUN_DIR")
    base = os.environ.get("EDRUN_BASE") or tempfile.gettempdir()
    if own:
        shutil.rmtree(own, ignore_errors=True); n += 1
    old = time.time() - 6 * 3600
    for d in glob.glob(os.path.join(base, "remotion-*")) + glob.glob(os.path.join(base, "edrun-*")):
        try:
            if os.path.getmtime(d) < old:
                shutil.rmtree(d, ignore_errors=True); n += 1
        except OSError:
            pass
    return n
