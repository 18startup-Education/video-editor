"""B-roll finder: search Pexels and Pixabay, download candidates into the project, log credits.

  python tools\broll.py search "team brainstorming" --project "The Startup Manual" --kind video --orientation landscape --n 6 --download 3 --slot s04

Keys come from D:\\Editing\\.env.local (or .env): PEXELS_API_KEY, PIXABAY_API_KEY. Keys are never printed.
Pixabay rules honoured: responses cached 24 h, files downloaded (no hotlinking), source shown in every listing.
"""
import argparse
import hashlib
import itertools
import json
import os
import re
import shutil
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

from common import ROOT, load_json, project_dir, save_json

UA = "Video-Studio-broll/1.0"
CACHE = os.path.join(ROOT, ".cache", "broll")
TTL = 24 * 3600
SOURCES = {"pexels": "PEXELS_API_KEY", "pixabay": "PIXABAY_API_KEY"}


def load_env():
    env = {}
    for name in (".env", ".env.local"):
        p = os.path.join(ROOT, name)
        if not os.path.exists(p):
            continue
        with open(p, encoding="utf-8") as f:
            for line in f:
                line = line.strip()
                if not line or line.startswith("#") or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                v = v.strip().strip('"').strip("'")
                if v:
                    env[k.strip()] = v
    for k in SOURCES.values():
        if os.environ.get(k):
            env[k] = os.environ[k]
    return env


def http_json(url, headers=None):
    safe = re.sub(r"(key=)[^&]+", r"\1X", url)
    path = os.path.join(CACHE, hashlib.sha1(safe.encode()).hexdigest() + ".json")
    if os.path.exists(path) and time.time() - os.path.getmtime(path) < TTL:
        return load_json(path)
    req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
    host = urllib.parse.urlsplit(url).netloc
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            data = json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code} from {host}: {e.read().decode('utf-8', 'replace')[:200]}")
    except urllib.error.URLError as e:
        sys.exit(f"network error talking to {host}: {e.reason}")
    save_json(path, data)
    return data


def orientation(w, h):
    return "portrait" if h > w else "landscape" if w > h else "square"


def pick_file(files, min_res):
    """files = [(url, w, h)]. Smallest file whose short side >= min_res, else the largest."""
    if not files:
        return None
    ok = [f for f in files if min(f[1], f[2]) >= min_res]
    return min(ok, key=lambda f: f[1] * f[2]) if ok else max(files, key=lambda f: f[1] * f[2])


def pexels_search(key, q, kind, ori, n, min_res):
    p = {"query": q, "per_page": min(80, max(n * 3, 15))}
    if ori != "any":
        p["orientation"] = ori
    base = "https://api.pexels.com/videos/search" if kind == "video" else "https://api.pexels.com/v1/search"
    data = http_json(base + "?" + urllib.parse.urlencode(p), {"Authorization": key})
    out = []
    for it in data.get("videos" if kind == "video" else "photos", []):
        if kind == "video":
            files = [(f["link"], f["width"], f["height"]) for f in it.get("video_files", [])
                     if f.get("file_type") == "video/mp4" and f.get("link") and f.get("width") and f.get("height")]
            pick = pick_file(files, min_res)
            if not pick:
                continue
            url, w, h = pick
            out.append(dict(source="pexels", kind="video", id=it["id"], page_url=it["url"],
                            author=(it.get("user") or {}).get("name", ""), duration=it.get("duration", 0),
                            width=w, height=h, file_url=url, thumb_url=it.get("image"), tags=""))
        else:
            w, h = it["width"], it["height"]
            out.append(dict(source="pexels", kind="photo", id=it["id"], page_url=it["url"],
                            author=it.get("photographer", ""), duration=0, width=w, height=h,
                            file_url=it["src"]["original"], thumb_url=it["src"]["medium"], tags=it.get("alt", "")))
    return out


def pixabay_search(key, q, kind, ori, n, min_res):
    p = {"key": key, "q": q[:100], "per_page": min(200, max(n * 3, 15)), "safesearch": "true"}
    if kind == "photo":
        p["image_type"] = "photo"
        if ori != "any":
            p["orientation"] = "vertical" if ori == "portrait" else "horizontal"
        base = "https://pixabay.com/api/"
    else:
        base = "https://pixabay.com/api/videos/"
    data = http_json(base + "?" + urllib.parse.urlencode(p))
    out = []
    for it in data.get("hits", []):
        if kind == "video":
            vids = it.get("videos", {})
            files = [(v["url"], v["width"], v["height"]) for v in vids.values() if v.get("url") and v.get("width")]
            pick = pick_file(files, min_res)
            if not pick:
                continue
            url, w, h = pick
            thumb = next((v.get("thumbnail") for v in vids.values() if v.get("url") == url), None)
            out.append(dict(source="pixabay", kind="video", id=it["id"], page_url=it["pageURL"],
                            author=it.get("user", ""), duration=it.get("duration", 0),
                            width=w, height=h, file_url=url, thumb_url=thumb, tags=it.get("tags", "")))
        else:
            # fullHDURL (1920 px) needs approved full API access; otherwise largeImageURL (1280 px).
            url = it.get("fullHDURL") or it["largeImageURL"]
            cap = 1920 if it.get("fullHDURL") else 1280
            ow, oh = it["imageWidth"], it["imageHeight"]
            s = min(1.0, cap / max(ow, oh))
            out.append(dict(source="pixabay", kind="photo", id=it["id"], page_url=it["pageURL"],
                            author=it.get("user", ""), duration=0, width=round(ow * s), height=round(oh * s),
                            file_url=url, thumb_url=it.get("webformatURL"), tags=it.get("tags", "")))
    return out


SEARCH = {"pexels": pexels_search, "pixabay": pixabay_search}


def download(url, dest):
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return True
    tmp = dest + ".part"
    try:
        with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=90) as r, open(tmp, "wb") as f:
            shutil.copyfileobj(r, f)
        os.replace(tmp, dest)
        return True
    except (urllib.error.URLError, OSError) as e:
        print(f"  download failed: {getattr(e, 'reason', e)}")
        if os.path.exists(tmp):
            os.remove(tmp)
        return False


def ext_for(url, kind):
    if kind == "video":
        return ".mp4"
    e = os.path.splitext(urllib.parse.urlsplit(url).path)[1].lower()
    return e if e in (".jpg", ".jpeg", ".png", ".webp") else ".jpg"


def cmd_search(a):
    env = load_env()
    wanted = list(SOURCES) if a.source == "both" else [a.source]
    active = []
    for s in wanted:
        if env.get(SOURCES[s]):
            active.append(s)
        elif a.source != "both":
            sys.exit(f"{SOURCES[s]} is empty. Add it to D:\\Editing\\.env.local")
        else:
            print(f"(skipping {s}: {SOURCES[s]} is empty)")
    if not active:
        sys.exit("No API key found. Fill PEXELS_API_KEY or PIXABAY_API_KEY in D:\\Editing\\.env.local")

    min_res = a.min_res or (1080 if a.kind == "video" else 720)
    per_source = []
    for s in active:
        per_source.append(SEARCH[s](env[SOURCES[s]], a.query, a.kind, a.orientation, a.n, min_res))
    cands = []
    for it in itertools.chain.from_iterable(itertools.zip_longest(*per_source)):
        if it is None:
            continue
        if a.orientation != "any" and orientation(it["width"], it["height"]) != a.orientation:
            continue
        if a.kind == "video" and (it["duration"] < a.min_duration or (a.max_duration and it["duration"] > a.max_duration)):
            continue
        cands.append(it)
    cands = cands[: a.n]
    if not cands:
        sys.exit("No matching results. Try a broader query, lower --min-res or --min-duration, or --orientation any.")

    print(f'Results for "{a.query}" ({a.kind}, from {" + ".join(s.title() for s in active)}):')
    for i, c in enumerate(cands, 1):
        dur = f"{c['duration']}s" if c["kind"] == "video" else "photo"
        print(f"{i:>2}. {c['source']:<7} {c['kind']:<5} #{c['id']:<10} {c['width']}x{c['height']:<5} {dur:<5} by {c['author']}  {c['page_url']}")

    if a.download <= 0:
        return
    if not a.out and not a.project:
        sys.exit("--download needs --project NAME (or --out DIR)")
    out = a.out or os.path.join(project_dir(a.project), "work", "broll")
    if not a.out and not os.path.isdir(project_dir(a.project)):
        sys.exit(f"project folder not found: {project_dir(a.project)}")
    os.makedirs(out, exist_ok=True)
    mpath = os.path.join(out, "manifest.json")
    manifest = load_json(mpath) if os.path.exists(mpath) else []
    seen = {(m["source"], m["kind"], str(m["id"])) for m in manifest}
    prefix = (a.slot + "_") if a.slot else ""
    for c in cands[: a.download]:
        base = f"{prefix}{c['source']}_{c['kind']}_{c['id']}"
        dest = os.path.join(out, base + ext_for(c["file_url"], c["kind"]))
        print(f"downloading {c['source']} {c['kind']} #{c['id']} ...")
        if not download(c["file_url"], dest):
            continue
        thumb = ""
        if c.get("thumb_url"):
            tdest = os.path.join(out, base + "_thumb.jpg")
            if download(c["thumb_url"], tdest):
                thumb = os.path.basename(tdest)
        print(f"  saved {dest}")
        key = (c["source"], c["kind"], str(c["id"]))
        if key not in seen:
            seen.add(key)
            manifest.append({**{k: c[k] for k in ("source", "kind", "id", "page_url", "author", "duration", "width", "height", "tags")},
                             "file": os.path.basename(dest), "thumb": thumb, "query": a.query, "slot": a.slot or "",
                             "credit": f"{c['kind'].title()} by {c['author']} from {c['source'].title()}"})
    save_json(mpath, manifest)
    print(f"manifest: {mpath}")


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("search", help="search stock B-roll and optionally download the top results")
    s.add_argument("query")
    s.add_argument("--source", choices=["both", "pexels", "pixabay"], default="both")
    s.add_argument("--kind", choices=["video", "photo"], default="video")
    s.add_argument("--orientation", choices=["any", "landscape", "portrait"], default="any")
    s.add_argument("--n", type=int, default=8, help="results to list")
    s.add_argument("--download", type=int, default=0, help="download the top K results")
    s.add_argument("--project", help="project folder name under projects/")
    s.add_argument("--out", help="override output folder (default projects/<name>/work/broll)")
    s.add_argument("--slot", help="label prefix for downloaded files, e.g. s04")
    s.add_argument("--min-res", type=int, default=0, help="short-side pixels (default 1080 video, 720 photo)")
    s.add_argument("--min-duration", type=float, default=3)
    s.add_argument("--max-duration", type=float, default=0)
    s.set_defaults(fn=cmd_search)
    a = ap.parse_args()
    a.fn(a)


if __name__ == "__main__":
    main()
