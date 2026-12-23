"""render: preview (1080p), final (4K) and QA stills from projects/<name>/work/edit.json."""
import argparse
import os
import shutil
import subprocess
import sys
from common import ROOT, project_dir, load_json, exe, run


def stage_public(edit):
    """Hard-link every projects/... or assets/... file named in edit.json into D:\\Editing\\public.
    Adds to public/ without clearing it: each project's files sit under their own projects/<name>/ path, so several
    videos can render at the same time. A changed file is re-linked."""
    pub = os.path.join(ROOT, "public")
    os.makedirs(pub, exist_ok=True)
    found = []

    def walk(o):
        if isinstance(o, dict):
            for v in o.values():
                walk(v)
        elif isinstance(o, list):
            for v in o:
                walk(v)
        elif isinstance(o, str) and o.replace("\\", "/").startswith(("projects/", "assets/")):
            found.append(o.replace("\\", "/"))

    walk(edit)
    for rel in set(found):
        src = os.path.join(ROOT, rel)
        dst = os.path.join(pub, rel)
        if not os.path.exists(src):
            continue
        os.makedirs(os.path.dirname(dst), exist_ok=True)
        try:
            if os.path.samefile(src, dst):
                continue
        except OSError:
            pass
        try:
            os.remove(dst)
        except OSError:
            pass
        try:
            os.link(src, dst)
        except OSError:
            shutil.copy2(src, dst)


def main():
    ap = argparse.ArgumentParser(description="Render the Remotion 'Edit' composition for a project.")
    ap.add_argument("project")
    ap.add_argument("--mode", choices=["preview", "final", "stills"], default="preview")
    ap.add_argument("--props", default=None, help="default: projects/<name>/work/edit.json")
    ap.add_argument("--comp", default="Edit", help="Remotion composition id (Edit, Promo, Story)")
    ap.add_argument("--local", action="store_true", help="render on this PC even when cloud rendering (AWS Lambda) is set up")
    a = ap.parse_args()

    pd = project_dir(a.project)
    props = os.path.abspath(a.props or os.path.join(pd, "work", "edit.json"))
    edit = load_json(props)
    rem = os.path.join(ROOT, "remotion")
    npx = shutil.which("npx.cmd") or shutil.which("npx")
    base = [npx, "remotion"]
    out_dir = os.path.join(pd, "out")
    os.makedirs(out_dir, exist_ok=True)
    portrait = edit.get("format") == "9:16"
    stage_public(edit)
    from common import remotion_temp
    remotion_temp()

    if a.mode == "stills":
        dur = edit["durationInFrames"]
        for i, f in enumerate(range(0, dur, max(1, dur // 8))):
            subprocess.run(base + ["still", "src/index.ts", a.comp, os.path.join(out_dir, f"qa_{i:02}.png"), f"--frame={f}", f"--props={props}"], cwd=rem, check=True)
        print("stills in", out_dir)
        from common import clean_remotion_temp
        clean_remotion_temp()
        return
    scale = "2" if a.mode == "final" else "1"  # base comp is 1080p; 4K final = scale 2
    target = os.path.join(out_dir, f"{a.project}_{a.mode}.mp4")
    # Cloud first (AWS Lambda, when .env / .env.local has the REMOTION_* settings): the laptop stays free.
    # Exit 0 = rendered in the cloud; 2 = not set up; 1 = failed. Anything but 0 renders on this PC as before.
    # Local switched on in the AI editor (.compute-local): render on this PC, no cloud.
    if not a.local and not os.path.exists(os.path.join(ROOT, ".compute-local")):
        cli = os.path.join(ROOT, "editor-bridge", "lambda-render-cli.mjs")
        node = shutil.which("node.exe") or shutil.which("node")
        rc = subprocess.run([node, cli, a.comp, props, target, f"--scale={scale}", "--crf=18"], cwd=ROOT).returncode
        if rc == 0:
            print("wrote", target, "(rendered in the cloud)")
            return
        if rc == 1:
            print("The cloud render failed, so it renders on this PC instead.")
    subprocess.run(base + ["render", "src/index.ts", a.comp, target, f"--props={props}", f"--scale={scale}", "--crf=18"], cwd=rem, check=True)
    print("wrote", target)
    from common import clean_remotion_temp
    clean_remotion_temp()


if __name__ == "__main__":
    main()
