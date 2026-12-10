"""analyze: probe a video, measure loudness, find silences, make a contact sheet."""
import argparse
import os
import re
from common import exe, run, probe, save_json


def main():
    ap = argparse.ArgumentParser(description="Probe, loudness, silences and contact sheet for a video.")
    ap.add_argument("video")
    ap.add_argument("--out", default=None, help="output dir (default: <video dir>/../work)")
    ap.add_argument("--silence-db", type=float, default=-35)
    ap.add_argument("--silence-min", type=float, default=0.25)
    a = ap.parse_args()

    out = a.out or os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(a.video))), "work")
    os.makedirs(out, exist_ok=True)
    info = probe(a.video)
    v = next((s for s in info["streams"] if s["codec_type"] == "video"), {})
    hdr = v.get("color_transfer") in ("smpte2084", "arib-std-b67")

    r = run([exe("ffmpeg"), "-hide_banner", "-i", a.video, "-af", f"silencedetect=n={a.silence_db}dB:d={a.silence_min},loudnorm=print_format=json", "-f", "null", "-"])
    err = r.stderr
    starts = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", err)]
    ends = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", err)]
    silences = [{"start": s, "end": e} for s, e in zip(starts, ends)]
    lufs = re.search(r'"input_i"\s*:\s*"([-\d.]+)"', err)

    sheet = os.path.join(out, "contact_sheet.jpg")
    run([exe("ffmpeg"), "-y", "-v", "error", "-i", a.video, "-vf", "fps=1/5,scale=320:-1,tile=5x4", "-frames:v", "1", sheet])

    res = {
        "file": a.video, "duration": float(info["format"]["duration"]),
        "width": v.get("width"), "height": v.get("height"), "fps": v.get("r_frame_rate"),
        "hdr": hdr, "loudness_lufs": float(lufs.group(1)) if lufs else None,
        "silences": silences, "contact_sheet": sheet,
    }
    save_json(os.path.join(out, "analysis.json"), res)
    print(f"{res['width']}x{res['height']} {res['duration']:.1f}s HDR={hdr} LUFS={res['loudness_lufs']} silences={len(silences)}")
    print("wrote", os.path.join(out, "analysis.json"))


if __name__ == "__main__":
    main()
