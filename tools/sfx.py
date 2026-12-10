"""Search Freesound for short SFX of an allowed type and download HQ previews as candidates.

  python tools\\sfx.py search woosh --n 3

Allowed types only: swish, swoosh, woosh, pop, slide. Files go to assets/sfx/ and are logged in
assets/sfx/index.json with approved=false until the user approves them.
Key: FREESOUND_API_KEY in D:\\Editing\\.env.local (never printed).
"""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

from common import ROOT, load_json, save_json
from broll import load_env, download

ALLOWED = ("swish", "swoosh", "woosh", "pop", "slide")
SFX_DIR = os.path.join(ROOT, "assets", "sfx")


def api(params, key):
    url = "https://freesound.org/apiv2/search/text/?" + urllib.parse.urlencode({**params, "token": key})
    req = urllib.request.Request(url, headers={"User-Agent": "Video-Studio-sfx/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code} from freesound.org: {e.read().decode('utf-8', 'replace')[:200]}")


def main():
    if hasattr(sys.stdout, "reconfigure"):
        sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    s = sub.add_parser("search")
    s.add_argument("type", choices=ALLOWED)
    s.add_argument("--query", help="extra words, e.g. 'soft'")
    s.add_argument("--n", type=int, default=3)
    s.add_argument("--max-dur", type=float, default=2.0)
    a = ap.parse_args()

    key = load_env().get("FREESOUND_API_KEY")
    if not key:
        sys.exit("FREESOUND_API_KEY is empty in D:\\Editing\\.env.local")
    q = f"{a.type} {a.query or ''}".strip()
    data = api({"query": q, "filter": f'duration:[0.1 TO {a.max_dur}] license:"Creative Commons 0"',
                "sort": "rating_desc", "page_size": 20,
                "fields": "id,name,duration,license,username,url,previews,tags"}, key)
    os.makedirs(SFX_DIR, exist_ok=True)
    ipath = os.path.join(SFX_DIR, "index.json")
    index = load_json(ipath) if os.path.exists(ipath) else []
    have = {str(x.get("id")) for x in index}
    got = 0
    for it in data.get("results", []):
        if got >= a.n:
            break
        name = re.sub(r"[^a-z0-9]+", "-", it["name"].lower()).strip("-")[:40]
        fname = f"{a.type}_{it['id']}_{name}.mp3"
        dest = os.path.join(SFX_DIR, fname)
        if not download(it["previews"]["preview-hq-mp3"], dest):
            continue
        got += 1
        print(f"{fname}  {it['duration']:.2f}s  by {it['username']}  {it['url']}")
        if str(it["id"]) not in have:
            index.append({"file": fname, "id": it["id"], "category": a.type, "duration": round(it["duration"], 2),
                          "credit": f"{it['name']} by {it['username']} (Freesound, CC0)", "url": it["url"],
                          "approved": False})
    save_json(ipath, index)
    if not got:
        sys.exit("no results; try --query with other words or a larger --max-dur")


if __name__ == "__main__":
    main()
