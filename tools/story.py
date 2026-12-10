"""Story animation: consistent illustrated characters, places and shots, made with Gemini image models.

The story bible (projects/<name>/work/story/bible.json) describes every character, place and prop once.
Each character gets a model sheet and each place a plate; every shot is then generated WITH those images
attached as references, so faces, outfits and places stay the same across the whole video.

  python tools\\story.py init  "<project>"                 bible.json + shots.json templates, style frames
  python tools\\story.py sheet "<project>" [ids…]          character model sheets  -> work/story/chars/<id>.png
  python tools\\story.py place "<project>" [ids…]          location plates         -> work/story/places/<id>.png
  python tools\\story.py prop  "<project>" [ids…]          prop / sticker cut-outs  -> work/story/props/<id>.png (transparent)
  python tools\\story.py shots "<project>" [ids…]          shot images             -> work/story/shots/<id>.png
  python tools\\story.py sheetview "<project>"             contact sheet of every character, place and shot -> out/story_sheet.jpg
  python tools\\story.py beats "<audio>"                   beat times (s) for cutting on the beat

Common options: --force (make again even if the file exists), --yes (skip the cost question),
--model pro|flash (pro = gemini-3-pro-image, best consistency; flash = gemini-3.1-flash-image, cheaper),
--note "extra direction for this run" (e.g. "make her smile").
Needs GEMINI_API_KEY in D:\\Editing\\.env.local (or the environment).
"""
import argparse
import base64
import concurrent.futures as cf
import io
import json
import os
import re
import sys
import time

import requests
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from common import ROOT, load_json, project_dir, save_json  # noqa: E402

API = "https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
MODELS = {"pro": "gemini-3-pro-image", "flash": "gemini-3.1-flash-image"}
# Rough list prices per image at 1K-2K (check Google's pricing page; they change).
PRICE = {"pro": 0.14, "flash": 0.07}
MAX_REFS = 14  # Gemini image models take up to 14 reference images per request
STYLE_DIR = os.path.join(ROOT, "assets", "story-style")


# ---------- setup ----------
def load_env():
    for f in (".env", ".env.local"):
        p = os.path.join(ROOT, f)
        if os.path.exists(p):
            for line in open(p, encoding="utf-8-sig"):
                m = re.match(r"\s*([A-Z_][A-Z0-9_]*)\s*=\s*(.*?)\s*$", line)
                if m and m.group(1) not in os.environ:
                    os.environ[m.group(1)] = m.group(2).strip().strip('"').strip("'")


def api_key():
    load_env()
    k = next((os.environ[n] for n in ("GEMINI_API_KEY", "GOOGLE_AI_API_KEY", "GOOGLE_GENERATIVE_AI_API_KEY", "GOOGLE_API_KEY") if os.environ.get(n)), None)
    if not k:
        sys.exit("GEMINI_API_KEY is missing: add the line GEMINI_API_KEY=<your key> to D:\\Editing\\.env.local")
    return k


def story_dir(pd, *parts):
    return os.path.join(pd, "work", "story", *parts)


def rel(path):
    return os.path.relpath(path, ROOT).replace("\\", "/")


def confirm(n, model, yes):
    cost = n * PRICE[model]
    print(f"{n} image(s) with {MODELS[model]}: about ${cost:.2f} (rough list price)")
    if not yes and n and input("Go ahead? [y/N] ").strip().lower() != "y":
        sys.exit("Stopped.")


# ---------- Gemini ----------
def to_part(path, max_side=1536):
    im = Image.open(path)
    im = im.convert("RGBA") if im.mode in ("RGBA", "LA", "P") else im.convert("RGB")
    if im.mode == "RGBA":  # references on white, so cut-outs read cleanly
        bg = Image.new("RGB", im.size, "white")
        bg.paste(im, mask=im.split()[-1])
        im = bg
    im.thumbnail((max_side, max_side))
    buf = io.BytesIO()
    im.save(buf, "JPEG", quality=90)
    return {"inline_data": {"mime_type": "image/jpeg", "data": base64.b64encode(buf.getvalue()).decode()}}


def generate(prompt, refs, out, model="pro", aspect="16:9", size="2K", tries=3):
    """One image from text + reference images (list of (label, path)). Writes PNG to `out`."""
    key = api_key()
    parts = []
    for label, path in refs[:MAX_REFS]:
        parts.append({"text": label})
        parts.append(to_part(path))
    parts.append({"text": prompt})
    body = {
        "contents": [{"role": "user", "parts": parts}],
        "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": aspect, "imageSize": size}},
    }
    last = ""
    for attempt in range(1, tries + 1):
        try:
            r = requests.post(API.format(model=MODELS[model]), headers={"x-goog-api-key": key, "Content-Type": "application/json"},
                              json=body, timeout=300)
            if r.status_code in (429, 500, 502, 503, 504):
                last = f"HTTP {r.status_code}: {r.text[:200]}"
                time.sleep(8 * attempt)
                continue
            r.raise_for_status()
            d = r.json()
            for c in d.get("candidates", []):
                for p in (c.get("content") or {}).get("parts", []):
                    blob = p.get("inline_data") or p.get("inlineData")
                    if blob and blob.get("data"):
                        os.makedirs(os.path.dirname(out), exist_ok=True)
                        Image.open(io.BytesIO(base64.b64decode(blob["data"]))).save(out)
                        return out
            reason = (d.get("candidates") or [{}])[0].get("finishReason") or d.get("promptFeedback", {}).get("blockReason")
            last = f"no image returned ({reason})"
        except requests.RequestException as e:
            last = str(e)[:300]
            time.sleep(5 * attempt)
    raise RuntimeError(f"{os.path.basename(out)}: {last}")


def run_jobs(jobs, workers=3):
    """jobs: list of (name, fn). Runs a few at a time; reports each."""
    failed = []
    with cf.ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(fn): name for name, fn in jobs}
        for f in cf.as_completed(futs):
            try:
                print("ok  ", rel(f.result()))
            except Exception as e:  # noqa: BLE001
                failed.append(futs[f])
                print("FAIL", futs[f], str(e)[:300])
    if failed:
        print("failed:", ", ".join(failed), "(run the same command again to retry only those)")


# ---------- bible ----------
def bible_of(pd):
    p = story_dir(pd, "bible.json")
    if not os.path.exists(p):
        sys.exit(f"No story bible yet: python tools\\story.py init \"{os.path.basename(pd)}\"")
    return load_json(p)


def style_refs(b, n=3):
    paths = [os.path.join(ROOT, *s.split("/")) for s in b.get("styleRefs", [])]
    return [("STYLE REFERENCE (match this art style, line quality, shading and palette only; do not copy its people, places or layout):", p)
            for p in paths if os.path.exists(p)][:n]


def by_id(items):
    return {x["id"]: x for x in items}


def char_ref(pd, c):
    p = story_dir(pd, "chars", f"{c['id']}.png")
    return p if os.path.exists(p) else None


def style_text(b):
    return b.get("style", "")


# ---------- commands ----------
TEMPLATE_BIBLE = {
    "title": "Story title",
    "format": "16:9",
    "language": "hi",
    "style": (
        "Soft 2D anime-inspired illustration in a warm Indian slice-of-life style: clean thin dark-brown line art, flat cel colours with "
        "gentle soft shading, large expressive brown eyes with catchlights, natural Indian skin tones, wavy dark hair with "
        "simple strand detail. Rich warm palette: maroon, mustard, terracotta and cream against teal, sky blue and deep night blue, with "
        "sunflower yellow as the accent. Painted, detailed backgrounds (Indian streets, shops, verandas, fields, night skies). "
        "Cinematic 16:9 framing, calm and dreamy mood, no text, no captions, no watermark."
    ),
    "styleRefs": [],
    "characters": [
        {
            "id": "meera", "name": "Meera", "role": "the girl the story is about",
            "look": "Indian woman, early 20s, slim, oval face, warm medium-brown skin, large brown eyes, small red bindi, long wavy dark-brown hair loose past the shoulders with a few strands on the face, gentle smile",
            "outfits": {"default": "maroon saree with a thin gold border and a dark-red blouse, small gold jhumka earrings, thin gold chain"},
        },
        {
            "id": "arjun", "name": "Arjun", "role": "the boy who falls for her",
            "look": "Indian man, early 20s, lean, warm brown skin, thick curly dark hair, soft dark eyes, light stubble",
            "outfits": {"default": "rust-brown cotton shirt with rolled sleeves, dark trousers, simple black watch"},
        },
    ],
    "places": [
        {"id": "sweetshop", "look": "old Indian sweet shop (mithai bhandar) with a hand-painted sign, glass counters, stacked orange laddoos, warm bulb light, busy lane outside"},
    ],
    "props": [
        {"id": "sunflower", "look": "a single bright sunflower with a short stem", "sticker": True},
    ],
}
TEMPLATE_SHOTS = [
    {"id": "s01", "line": "Jab koi aaya tha", "chars": ["meera"], "place": "sweetshop",
     "action": "Meera stands in front of the sweet shop counter, glancing shyly towards camera", "framing": "medium wide, eye level"},
    {"id": "s02", "line": "Kaise main bataun tumhe", "chars": ["arjun"], "place": None,
     "action": "Arjun, chin on his hand, lost in thought, on a plain teal damask wallpaper background", "framing": "medium close-up"},
]


def cmd_init(a):
    pd = project_dir(a.project)
    os.makedirs(story_dir(pd), exist_ok=True)
    bp, sp = story_dir(pd, "bible.json"), story_dir(pd, "shots.json")
    b = dict(TEMPLATE_BIBLE)
    if os.path.isdir(STYLE_DIR):
        b["styleRefs"] = [rel(os.path.join(STYLE_DIR, f)) for f in sorted(os.listdir(STYLE_DIR)) if f.lower().endswith((".jpg", ".png"))][:3]
    b["format"] = a.format
    if os.path.exists(bp) and not a.force:
        print("kept", rel(bp), "(exists; --force to replace)")
    else:
        save_json(bp, b)
        print("wrote", rel(bp))
    if os.path.exists(sp) and not a.force:
        print("kept", rel(sp))
    else:
        save_json(sp, TEMPLATE_SHOTS)
        print("wrote", rel(sp))


def sheet_prompt(b, c, note):
    outfits = "; ".join(f"{k}: {v}" for k, v in (c.get("outfits") or {}).items())
    return (
        f"Character model sheet for an animated story. Character: {c['name']} ({c.get('role', '')}). Look: {c['look']}. "
        f"Outfit(s): {outfits}. Art style: {style_text(b)}\n"
        "The attached style images show only the drawing style: do not copy their backgrounds, places or people. "
        "Layout on a plain flat warm-white background (no scenery, no patterns, no panels behind the figures), no text or labels: a full-body turnaround in the default outfit (front, three-quarter, "
        "side, back) across the top, and a row of 5 head close-ups with different expressions (neutral, warm smile, shy, laughing, "
        "thoughtful) across the bottom. Same face, hairstyle, proportions and outfit in every view. Draw only the features listed in Look (no bindi, jewellery or facial hair unless listed). Even lighting, no shadows on the background."
        + (f"\nExtra direction: {note}" if note else "")
    )


def cmd_sheet(a):
    pd = project_dir(a.project)
    b = bible_of(pd)
    chars = [c for c in b["characters"] if not a.ids or c["id"] in a.ids]
    todo = [c for c in chars if a.force or not char_ref(pd, c)]
    confirm(len(todo), a.model, a.yes)
    jobs = []
    for c in todo:
        out = story_dir(pd, "chars", f"{c['id']}.png")
        refs = style_refs(b) + [(f"EARLIER LOOK OF {c['name'].upper()} (keep this face):", os.path.join(ROOT, *c["ref"].split("/")))] if c.get("ref") else style_refs(b)
        jobs.append((c["id"], lambda c=c, out=out, refs=refs: generate(sheet_prompt(b, c, a.note), refs, out, a.model, "16:9", a.size)))
    run_jobs(jobs, a.workers)


def cmd_place(a):
    pd = project_dir(a.project)
    b = bible_of(pd)
    aspect = b.get("format", "16:9")
    places = [p for p in b.get("places", []) if not a.ids or p["id"] in a.ids]
    todo = [p for p in places if a.force or not os.path.exists(story_dir(pd, "places", f"{p['id']}.png"))]
    confirm(len(todo), a.model, a.yes)
    jobs = []
    for p in todo:
        out = story_dir(pd, "places", f"{p['id']}.png")
        prompt = (f"Location plate (empty background, no people) for an animated story: {p['look']}. Art style: {style_text(b)} "
                  "Wide establishing view with room for characters in the middle ground. No text."
                  + (f"\nExtra direction: {a.note}" if a.note else ""))
        jobs.append((p["id"], lambda p=p, out=out, prompt=prompt: generate(prompt, style_refs(b), out, a.model, aspect, a.size)))
    run_jobs(jobs, a.workers)


def key_green(src, out):
    """Pure-green background -> transparent PNG (soft edge, green spill removed)."""
    import numpy as np
    im = np.asarray(Image.open(src).convert("RGB")).astype(np.float32)
    r, g, bl = im[..., 0], im[..., 1], im[..., 2]
    greenness = g - np.maximum(r, bl)  # how much greener than the other channels
    alpha = 1.0 - np.clip((greenness - 40) / 80, 0, 1)
    spill = np.clip(g - np.maximum(r, bl), 0, None)
    g2 = np.where(spill > 0, np.maximum(r, bl) + spill * 0.15, g)
    rgba = np.dstack([r, g2, bl, alpha * 255]).clip(0, 255).astype(np.uint8)
    img = Image.fromarray(rgba, "RGBA")
    bbox = img.getchannel("A").point(lambda v: 255 if v > 24 else 0).getbbox()
    if bbox:
        img = img.crop(bbox)
    img.save(out)
    return out


def cmd_prop(a):
    pd = project_dir(a.project)
    b = bible_of(pd)
    chars = by_id(b["characters"])
    props = [p for p in b.get("props", []) if not a.ids or p["id"] in a.ids]
    todo = [p for p in props if a.force or not os.path.exists(story_dir(pd, "props", f"{p['id']}.png"))]
    confirm(len(todo), a.model, a.yes)
    jobs = []
    for p in todo:
        raw = story_dir(pd, "props", f"{p['id']}_raw.png")
        out = story_dir(pd, "props", f"{p['id']}.png")
        refs = style_refs(b, 2)
        for cid in p.get("chars", []):  # a sticker of a character (e.g. her eyes in a torn photo) uses the sheet
            cr = char_ref(pd, chars[cid]) if cid in chars else None
            if cr:
                refs.append((f"CHARACTER SHEET of {chars[cid]['name'].upper()} (same face):", cr))
        prompt = (f"A single isolated sticker / cut-out for collage animation: {p['look']}. Art style: {style_text(b)} "
                  "Centered, whole object visible with a little margin, on a perfectly flat pure green (#00FF00) background, "
                  "no shadow on the background, no green anywhere on the object, no text."
                  + (f"\nExtra direction: {a.note}" if a.note else ""))
        jobs.append((p["id"], lambda raw=raw, out=out, prompt=prompt, refs=refs: key_green(generate(prompt, refs, raw, a.model, "1:1", "1K"), out)))
    run_jobs(jobs, a.workers)


def shot_prompt(b, s, chars, places, note):
    who = []
    for cid in s.get("chars", []):
        c = chars[cid]
        outfit_key = (s.get("outfit") or {}).get(cid, "default")
        outfit = (c.get("outfits") or {}).get(outfit_key, "")
        who.append(f"{c['name']} ({c['look']}; wearing {outfit})")
    place = places.get(s.get("place")) if s.get("place") else None
    lines = [
        f"One frame of an animated story ({b.get('format', '16:9')}). Art style: {style_text(b)}",
        f"Scene: {s['action']}.",
        f"Framing: {s.get('framing', 'medium shot')}.",
    ]
    if who:
        lines.append("Characters (draw each EXACTLY as on their character sheet: same face, hair, proportions and outfit): " + "; ".join(who) + ".")
    else:
        lines.append("No people in this frame unless the scene says so.")
    if place:
        lines.append(f"Location: {place['look']} (match the location plate).")
    if s.get("mood"):
        lines.append(f"Mood and light: {s['mood']}.")
    if s.get("art"):
        lines.append(f"Rendering for this shot: {s['art']}.")
    lines.append("No text, captions, speech bubbles, logos or watermarks.")
    if note or s.get("note"):
        lines.append(f"Extra direction: {note or s.get('note')}")
    return "\n".join(lines)


def cmd_shots(a):
    pd = project_dir(a.project)
    b = bible_of(pd)
    shots = load_json(story_dir(pd, "shots.json"))
    chars, places, props = by_id(b["characters"]), by_id(b.get("places", [])), by_id(b.get("props", []))
    pick = [s for s in shots if not a.ids or s["id"] in a.ids]
    missing = [cid for s in pick for cid in s.get("chars", []) if cid not in chars or not char_ref(pd, chars[cid])]
    if missing:
        sys.exit(f"Make (and approve) these character sheets first: {', '.join(sorted(set(missing)))}  (story.py sheet)")
    todo = [s for s in pick if a.force or not os.path.exists(story_dir(pd, "shots", f"{s['id']}.png"))]
    confirm(len(todo), a.model, a.yes)
    jobs = []
    for s in todo:
        refs = style_refs(b, 2)
        for cid in s.get("chars", [])[:5]:
            refs.append((f"CHARACTER SHEET of {chars[cid]['name'].upper()} (keep face, hair, body and outfit identical):", char_ref(pd, chars[cid])))
        if s.get("place") and os.path.exists(story_dir(pd, "places", f"{s['place']}.png")):
            refs.append(("LOCATION PLATE (same place, same architecture and colours):", story_dir(pd, "places", f"{s['place']}.png")))
        for pid in s.get("props", []):
            pp = story_dir(pd, "props", f"{pid}.png")
            if pid in props and os.path.exists(pp):
                refs.append((f"PROP: {props[pid]['look']} (same design):", pp))
        for extra in s.get("refs", []):  # e.g. the previous shot, for continuity within a scene
            ep = story_dir(pd, "shots", f"{extra}.png") if not extra.endswith((".png", ".jpg")) else os.path.join(ROOT, *extra.split("/"))
            if os.path.exists(ep):
                refs.append(("PREVIOUS SHOT OF THIS SCENE (continuity: same light, positions and clothes):", ep))
        out = story_dir(pd, "shots", f"{s['id']}.png")
        prompt = shot_prompt(b, s, chars, places, a.note)
        jobs.append((s["id"], lambda prompt=prompt, refs=refs, out=out: generate(prompt, refs, out, a.model, b.get("format", "16:9"), a.size)))
    run_jobs(jobs, a.workers)


def cmd_sheetview(a):
    """One review image: character sheets, places, props and every shot in order, labelled."""
    pd = project_dir(a.project)
    b = bible_of(pd)
    shots = load_json(story_dir(pd, "shots.json")) if os.path.exists(story_dir(pd, "shots.json")) else []
    items = [(f"char: {c['name']}", story_dir(pd, "chars", f"{c['id']}.png")) for c in b["characters"]]
    items += [(f"place: {p['id']}", story_dir(pd, "places", f"{p['id']}.png")) for p in b.get("places", [])]
    items += [(f"prop: {p['id']}", story_dir(pd, "props", f"{p['id']}.png")) for p in b.get("props", [])]
    items += [(f"{s['id']}: {s.get('line', '')[:40]}", story_dir(pd, "shots", f"{s['id']}.png")) for s in shots]
    items = [(t, p) for t, p in items if os.path.exists(p)]
    if not items:
        sys.exit("Nothing made yet.")
    cols, tw, th, cap, gap, pad = 4, 480, 270, 28, 12, 30
    rows = -(-len(items) // cols)
    sheet = Image.new("RGB", (pad * 2 + cols * tw + (cols - 1) * gap, pad * 2 + rows * (th + cap) + (rows - 1) * gap), (20, 20, 22))
    d = ImageDraw.Draw(sheet)
    font = ImageFont.truetype("C:/Windows/Fonts/segoeui.ttf", 17)
    for i, (t, p) in enumerate(items):
        x, y = pad + (i % cols) * (tw + gap), pad + (i // cols) * (th + cap + gap)
        im = Image.open(p).convert("RGBA")
        im.thumbnail((tw, th))
        bg = Image.new("RGB", (tw, th), (40, 40, 44))
        bg.paste(im, ((tw - im.width) // 2, (th - im.height) // 2), im)
        sheet.paste(bg, (x, y))
        d.text((x + 2, y + th + 4), t, font=font, fill=(210, 210, 215))
    out = os.path.join(pd, "out", "story_sheet.jpg")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    sheet.save(out, quality=90)
    print("wrote", rel(out))


def cmd_beats(a):
    import librosa
    y, sr = librosa.load(a.audio, sr=22050, mono=True)
    tempo, beats = librosa.beat.beat_track(y=y, sr=sr, units="time")
    onsets = librosa.onset.onset_detect(y=y, sr=sr, units="time", backtrack=True)
    data = {"tempo": round(float(tempo if not hasattr(tempo, "__len__") else tempo[0]), 1),
            "beats": [round(float(t), 3) for t in beats], "onsets": [round(float(t), 3) for t in onsets]}
    if a.out:
        save_json(a.out, data)
        print("wrote", a.out)
    print(f"tempo {data['tempo']} bpm, {len(data['beats'])} beats, {len(data['onsets'])} onsets")


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)

    def common(p):
        p.add_argument("project")
        p.add_argument("ids", nargs="*")
        p.add_argument("--force", action="store_true")
        p.add_argument("--yes", action="store_true")
        p.add_argument("--model", choices=list(MODELS), default="pro")
        p.add_argument("--size", choices=["1K", "2K", "4K"], default="2K")
        p.add_argument("--note", default="")
        p.add_argument("--workers", type=int, default=3)

    p = sub.add_parser("init"); p.add_argument("project"); p.add_argument("--format", choices=["16:9", "9:16"], default="16:9"); p.add_argument("--force", action="store_true"); p.set_defaults(fn=cmd_init)
    for name, fn in (("sheet", cmd_sheet), ("place", cmd_place), ("prop", cmd_prop), ("shots", cmd_shots)):
        p = sub.add_parser(name); common(p); p.set_defaults(fn=fn)
    p = sub.add_parser("sheetview"); p.add_argument("project"); p.set_defaults(fn=cmd_sheetview)
    p = sub.add_parser("beats"); p.add_argument("audio"); p.add_argument("--out"); p.set_defaults(fn=cmd_beats)
    a = ap.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
