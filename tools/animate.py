"""Animate story shots with Gemini Omni (image -> video). Keeps the shot's look: the still is the first frame.

  python tools\animate.py "<project>" [shot ids...] [--dur 5] [--res 720p] [--force]
Reads work/story/shots.json (each shot's "move" = what moves; falls back to "action"),
writes work/story/anim/<id>.mp4. About $0.07 per second at 720p (gemini-omni-1.2-flash).
"""
import argparse, base64, concurrent.futures as cf, json, os, sys, time
import requests
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import story  # noqa: E402
from common import load_json, project_dir  # noqa: E402

URL = "https://generativelanguage.googleapis.com/v1beta/interactions"
MODEL = "gemini-omni-1.2-flash"


def prompt_for(s):
    move = s.get("move") or s.get("action")
    return ("Animate this exact 2D illustration as a hand-drawn anime-style animated story shot. Keep the same art style, colours, "
            "character designs, faces, outfits and background; do not add or remove people. "
            f"{move}. Characters blink and breathe naturally; small natural secondary motion (hair, cloth, background life). "
            f"Camera: {s.get('camera', 'gentle slow push-in')}. {s.get('sound', 'Soft natural ambient sound')}. No text, no dialogue, no music.")


def animate(key, img_path, prompt, out, dur, res, aspect):
    img = base64.b64encode(open(img_path, "rb").read()).decode()
    body = {"model": MODEL,
            "input": [{"type": "image", "data": img, "mime_type": "image/png"}, {"type": "text", "text": prompt}],
            "generation_config": {"video_config": {"task": "image_to_video"}},
            "response_format": {"type": "video", "aspect_ratio": aspect, "duration": f"{dur}s", "resolution": res}}
    for attempt in range(3):
        r = requests.post(URL, headers={"x-goog-api-key": key}, json=body, timeout=900)
        if r.status_code == 200:
            for st in r.json().get("steps", []):
                if st.get("type") == "model_output":
                    for c in st.get("content", []):
                        if c.get("type") == "video" and c.get("data"):
                            open(out, "wb").write(base64.b64decode(c["data"]))
                            return out
            raise RuntimeError("no video in response")
        if r.status_code in (429, 500, 503) and attempt < 2:
            time.sleep(20 * (attempt + 1)); continue
        raise RuntimeError(f"{r.status_code}: {r.text[:300]}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("project"); ap.add_argument("ids", nargs="*")
    ap.add_argument("--dur", type=int, default=5); ap.add_argument("--res", default="720p")
    ap.add_argument("--force", action="store_true"); ap.add_argument("--workers", type=int, default=4)
    a = ap.parse_args()
    pd = project_dir(a.project)
    sd = os.path.join(pd, "work", "story")
    b = load_json(os.path.join(sd, "bible.json"))
    shots = load_json(os.path.join(sd, "shots.json"))
    os.makedirs(os.path.join(sd, "anim"), exist_ok=True)
    key = story.api_key()
    todo = [s for s in shots if (not a.ids or s["id"] in a.ids) and (a.force or not os.path.exists(os.path.join(sd, "anim", f"{s['id']}.mp4")))]
    print(f"{len(todo)} clip(s) x {a.dur}s with {MODEL}: about ${0.07 * a.dur * len(todo):.2f}")
    with cf.ThreadPoolExecutor(a.workers) as ex:
        fut = {ex.submit(animate, key, os.path.join(sd, "shots", f"{s['id']}.png"), prompt_for(s),
                         os.path.join(sd, "anim", f"{s['id']}.mp4"), s.get("dur", a.dur), a.res, b.get("format", "16:9")): s["id"] for s in todo}
        for f in cf.as_completed(fut):
            try: print("ok  ", f.result())
            except Exception as e: print("FAIL", fut[f], e)


if __name__ == "__main__":
    main()
