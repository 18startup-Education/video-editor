---
name: resolve-handoff
description: Export the cut, subtitles and graphics layer so the edit can be finished in DaVinci Resolve (free edition).
---

# resolve-handoff

1. Make sure `projects/<name>/work/edit.json` (and `captions.srt`) are final.
2. Run `python tools\export_resolve.py <name>`. Output in `projects/<name>/out/resolve/`: `cut.edl`, `captions.srt`, `graphics.mov` (transparent ProRes 4444).
3. In Resolve: import the raw clip, File > Import > Timeline > EDL (`cut.edl`), import `captions.srt` as subtitles, place `graphics.mov` on a track above V1.
4. Tell the user these steps and the output folder.
