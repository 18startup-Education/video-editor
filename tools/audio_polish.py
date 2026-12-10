"""audio-polish: clean the voice and normalise to -14 LUFS."""
import argparse
import re
from common import exe, run


def main():
    ap = argparse.ArgumentParser(description="Voice clean-up (high-pass, denoise, gentle compression) + loudnorm to -14 LUFS.")
    ap.add_argument("video")
    ap.add_argument("out")
    ap.add_argument("--lufs", type=float, default=-14)
    ap.add_argument("--speed", type=float, default=1.0, help="e.g. 1.1; applied last on audio and video")
    ap.add_argument("--raw-tone", action="store_true", help="keep the original voice tone: no denoise/high-pass/compression/loudnorm, gain only")
    ap.add_argument("--peak", type=float, default=-5.0, help="with --raw-tone: peak level in dBFS (99.99th percentile is set to this; a limiter catches rare over-peaks)")
    a = ap.parse_args()
    if a.raw_tone:
        import subprocess
        import numpy as np
        raw = subprocess.run([exe("ffmpeg"), "-v", "error", "-i", a.video, "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"], capture_output=True).stdout
        x = np.abs(np.frombuffer(raw, dtype=np.float32))
        ref = 20 * np.log10(np.percentile(x, 99.99) + 1e-9)   # robust peak: a few over-range samples must not set the gain
        gain = a.peak - ref
        lim = 10 ** (a.peak / 20)
        af = f"volume={gain:.2f}dB,alimiter=limit={lim:.4f}:level=disabled"
        print(f"raw-tone: 99.99th pct {ref:.1f} dB, true max {20 * np.log10(x.max() + 1e-9):.1f} dB -> gain {gain:+.2f} dB, limiter at {a.peak} dBFS")
    else:
        af = f"highpass=f=80,afftdn=nf=-25,acompressor=threshold=-18dB:ratio=3:attack=5:release=80,loudnorm=I={a.lufs}:TP=-1.5:LRA=11"
    cmd = [exe("ffmpeg"), "-y", "-v", "error", "-i", a.video]
    if a.speed != 1.0:
        cmd += ["-filter_complex", f"[0:v]setpts=PTS/{a.speed}[v];[0:a]{af},atempo={a.speed}[a]", "-map", "[v]", "-map", "[a]", "-c:v", "libx264", "-crf", "16"]
    else:
        cmd += ["-af", af, "-c:v", "copy"]
    run(cmd + ["-c:a", "aac", "-b:a", "192k", a.out])
    print("wrote", a.out)


if __name__ == "__main__":
    main()
