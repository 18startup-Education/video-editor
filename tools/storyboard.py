"""Storyboard sheet: one frame every N seconds from edit.json, tiled 4 per row with timestamps.

  python tools\\storyboard.py "The Startup Manual"            -> projects/<name>/out/storyboard.jpg
"""
import argparse
import glob
import math
import os
import shutil
import subprocess

from common import ROOT, exe, load_json, project_dir
from render import stage_public


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("project")
    ap.add_argument("--every", type=float, default=5.0)
    ap.add_argument("--cols", type=int, default=4)
    ap.add_argument("--thumb", type=int, default=440, help="thumbnail width in px")
    ap.add_argument("--times", help="comma-separated seconds to grab instead of every N s, e.g. B-roll midpoints")
    ap.add_argument("--name", default="storyboard", help="output file name (no extension)")
    ap.add_argument("--speed", type=float, default=1.0, help="label frames in final-video time (source s / speed), e.g. 1.1; --every stays in final seconds")
    ap.add_argument("--per-sheet", type=int, default=48, help="frames per sheet; longer runs are split into numbered sheets <name>_1.jpg, <name>_2.jpg ...")
    ap.add_argument("--props", help="props json (default projects/<name>/work/edit.json), e.g. work/testimonial.json")
    ap.add_argument("--comp", default="Edit", help="Remotion composition id, e.g. Testimonial")
    ap.add_argument("--tile-only", action="store_true", help="re-tile the frames already in work/storyboard_frames (no rendering)")
    a = ap.parse_args()

    pd = project_dir(a.project)
    props = os.path.abspath(os.path.join(pd, a.props)) if a.props else os.path.join(pd, "work", "edit.json")
    edit = load_json(props)
    frames_dir = os.path.join(pd, "work", "storyboard_frames")
    if not a.tile_only:
        shutil.rmtree(frames_dir, ignore_errors=True)
        stage_public(edit)
        from common import remotion_temp
        remotion_temp()
        node = shutil.which("node")
        cmd = [node, "storyboard.js", props, frames_dir, str(a.every * a.speed)] + ([a.times] if a.times else [])
        subprocess.run(cmd, cwd=os.path.join(ROOT, "remotion"), check=True, env={**os.environ, "COMP": a.comp})

    files = sorted(glob.glob(os.path.join(frames_dir, "f_*.jpg")))
    n = len(files)
    rows = math.ceil(n / a.cols)
    portrait = edit.get("format") == "9:16" or a.comp in ("Testimonial", "AlumniStory")
    w = a.thumb if not portrait else a.thumb // 2
    secs = [float(s) / a.speed for s in a.times.split(",")] if a.times else [k * a.every for k in range(n)]
    labels = [f"{int(s // 60)}:{s % 60:05.2f}" if a.times else f"{int(s // 60)}:{int(s % 60):02d}" for s in secs]
    # PIL tiling (ffmpeg with ~200 inputs exceeds the Windows command-line limit): white sheet, thin black border, m:ss under each frame
    from PIL import Image, ImageDraw, ImageFont
    fnt = ImageFont.truetype("C:/Windows/Fonts/arialbd.ttf", 26)
    os.makedirs(os.path.join(pd, "out"), exist_ok=True)
    chunks = [list(range(k, min(n, k + a.per_sheet))) for k in range(0, n, a.per_sheet)]
    for ci, idx in enumerate(chunks):
        ims = [Image.open(files[k]).convert("RGB") for k in idx]
        th = round(w * ims[0].height / ims[0].width)
        cw, ch = w + 8, th + 8 + 44
        r = math.ceil(len(idx) / a.cols)
        sheet = Image.new("RGB", (60 * 2 + a.cols * cw + (a.cols - 1) * 40, 60 * 2 + r * ch + (r - 1) * 40), "white")
        d = ImageDraw.Draw(sheet)
        for m, (k, im) in enumerate(zip(idx, ims)):
            x, y = 60 + (m % a.cols) * (cw + 40), 60 + (m // a.cols) * (ch + 40)
            d.rectangle([x, y, x + w + 7, y + th + 7], fill="black")
            sheet.paste(im.resize((w, th), Image.LANCZOS), (x + 4, y + 4))
            d.text((x + 4, y + th + 8 + 6), labels[k], font=fnt, fill="black")
        out = os.path.join(pd, "out", f"{a.name}.jpg" if len(chunks) == 1 else f"{a.name}_{ci + 1}.jpg")
        sheet.save(out, quality=90)
        print(f"{len(idx)} frames, {a.cols}x{r} -> {out}")
    from common import clean_remotion_temp
    clean_remotion_temp()


if __name__ == "__main__":
    main()
