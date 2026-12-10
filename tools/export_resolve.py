"""export-resolve: EDL + SRT + transparent graphics layer for DaVinci Resolve (free)."""
import argparse
import os
import shutil
import subprocess
from common import ROOT, project_dir, load_json


def tc(sec, fps):
    f = int(round(sec * fps))
    return f"{f // (fps * 3600):02}:{f // (fps * 60) % 60:02}:{f // fps % 60:02}:{f % fps:02}"


def main():
    ap = argparse.ArgumentParser(description="Write cut.edl, copy captions.srt and render a transparent graphics layer (ProRes 4444).")
    ap.add_argument("project")
    ap.add_argument("--fps", type=int, default=30)
    a = ap.parse_args()
    pd = project_dir(a.project)
    work, out = os.path.join(pd, "work"), os.path.join(pd, "out", "resolve")
    os.makedirs(out, exist_ok=True)
    edit = load_json(os.path.join(work, "edit.json"))

    lines = [f"TITLE: {a.project}", "FCM: NON-DROP FRAME", ""]
    rec = 0.0
    for n, s in enumerate(edit["segments"], 1):
        ln = s["to"] - s["from"]
        reel = os.path.splitext(os.path.basename(s["src"]))[0][:8].upper()
        lines.append(f"{n:03}  {reel:<8} V     C        {tc(s['from'], a.fps)} {tc(s['to'], a.fps)} {tc(rec, a.fps)} {tc(rec + ln, a.fps)}")
        lines.append(f"* FROM CLIP NAME: {os.path.basename(s['src'])}")
        rec += ln
    with open(os.path.join(out, "cut.edl"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines) + "\n")
    srt = os.path.join(work, "captions.srt")
    if os.path.exists(srt):
        shutil.copy(srt, os.path.join(out, "captions.srt"))

    # graphics-only layer: same props with the video segments removed, rendered with alpha
    gfx = dict(edit, segments=[])
    gp = os.path.join(work, "edit_graphics.json")
    import json
    json.dump(gfx, open(gp, "w", encoding="utf-8"))
    npx = shutil.which("npx.cmd") or shutil.which("npx")
    subprocess.run([npx, "remotion", "render", "src/index.ts", "Edit", os.path.join(out, "graphics.mov"),
                    f"--props={gp}", "--codec=prores", "--prores-profile=4444", "--pixel-format=yuva444p10le", "--image-format=png"],
                   cwd=os.path.join(ROOT, "remotion"), check=True)
    print("Resolve files in", out)


if __name__ == "__main__":
    main()
