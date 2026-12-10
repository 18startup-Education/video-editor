"""analyze-reference: download a reference video (yt-dlp) and measure pace, cuts, colours."""
import argparse
import os
import re
from common import ROOT, exe, run, probe, save_json


def main():
    ap = argparse.ArgumentParser(description="yt-dlp link -> cut pace, dominant colours, frames, and a STYLE.md draft in styles/<name>/.")
    ap.add_argument("url")
    ap.add_argument("name", help="style name, folder created under styles/")
    ap.add_argument("--scene", type=float, default=0.3)
    a = ap.parse_args()

    d = os.path.join(ROOT, "styles", a.name)
    os.makedirs(os.path.join(d, "frames"), exist_ok=True)
    vid = os.path.join(d, "reference.mp4")
    run([exe("yt-dlp"), "-f", "bv*[height<=1080]+ba/b", "--merge-output-format", "mp4", "-o", vid, a.url])
    dur = float(probe(vid)["format"]["duration"])
    r = run([exe("ffmpeg"), "-hide_banner", "-i", vid, "-vf", f"select='gt(scene,{a.scene})',showinfo", "-an", "-f", "null", "-"])
    cuts = [float(x) for x in re.findall(r"pts_time:([\d.]+)", r.stderr)]
    run([exe("ffmpeg"), "-y", "-v", "error", "-i", vid, "-vf", "fps=1/2,scale=640:-1", os.path.join(d, "frames", "f_%03d.jpg")])
    # dominant palette from a downscaled sample
    pal = run([exe("ffmpeg"), "-y", "-v", "error", "-i", vid, "-vf", "fps=1,scale=64:-1,tile=1x1:nb_frames=1", "-frames:v", "1", os.path.join(d, "avg.png")])
    pace = dur / max(1, len(cuts) + 1)
    save_json(os.path.join(d, "metrics.json"), {"duration": dur, "cuts": cuts, "avg_shot_seconds": pace})
    with open(os.path.join(d, "STYLE.md"), "w", encoding="utf-8") as f:
        f.write(f"# STYLE: {a.name}\n\nSource: {a.url}\n\n- Duration: {dur:.1f}s\n- Cuts detected: {len(cuts)} (avg shot {pace:.1f}s)\n"
                "- Frames: styles/%s/frames (review them to fill in fonts, caption look, colours)\n\n"
                "## To fill in (Claude: view frames/ and write exact values)\n- Caption font/size/position/colours\n- Text animation\n- Zooms\n- B-roll & graphics\n- Transitions & SFX\n- Music level\n- Colour grade\n" % a.name)
    print(f"{len(cuts)} cuts, avg shot {pace:.1f}s -> {d}\\STYLE.md")


if __name__ == "__main__":
    main()
