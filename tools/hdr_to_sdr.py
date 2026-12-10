"""hdr-to-sdr: tone-map iPhone HDR footage to Rec.709 SDR."""
import argparse
from common import exe, run


def main():
    ap = argparse.ArgumentParser(description="Convert HDR (HLG/PQ) video to SDR Rec.709 H.264.")
    ap.add_argument("video")
    ap.add_argument("out")
    ap.add_argument("--crf", type=int, default=16)
    a = ap.parse_args()
    vf = ("zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,"
          "zscale=t=bt709:m=bt709:r=tv,format=yuv420p")
    run([exe("ffmpeg"), "-y", "-v", "error", "-i", a.video, "-vf", vf, "-c:v", "libx264", "-crf", str(a.crf),
         "-preset", "medium", "-c:a", "copy", a.out], capture=True)
    print("wrote", a.out)


if __name__ == "__main__":
    main()
