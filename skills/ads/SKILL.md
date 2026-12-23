---
name: ads
description: Edit a talking-head clip into a 9:16 promotional ad reel for 18startup (e.g. projects/Ads/<name>) - testimonials-style editing but B-roll-heavy (full-frame B-roll on most program / benefit / offer lines), white-box captions with black text and orange keywords, a whiteboard only where a point needs explaining, and a full-screen hand-drawn "Register Now" button as the call to action. Captions are generated and auto-corrected first, then the storyboard, then preview / final. Use for any ad / promo video.
---

# Ads (9:16 promotional reel)

Created 2026-11-30 from the user's brief on `projects/Ads/1 on 1` and updated with every round of feedback on it (final exported 2026-12-01). Works together with `testimonials` (camera, safe zone, logo, render settings) and `long-form-whiteboard-animation` (intake, cut rules, caption review, approval gates, whiteboard style, brand, SFX/transition whitelists). Where they differ, THIS skill wins for ads.

Reference build: `projects/Ads/1 on 1/work/` - `make_source.py` (cut -> CFR source), word times from `tools/transcribe.py` (online; `ctc_windows.py` + `align_ctc.py` only as the offline fallback), `captions.py` (cues + review), `build_ad.py` (props -> `testimonial.json`), `ads_SKILL.md` (this file).

## 1. Style
- If the user zoomed the speaker on the timeline (Edit tab `fx.scale`), that zoom IS the full framing (not s 1.0); see section 5 for keeping it under the boards.
- Edit it **like a promotional video**: testimonials look (speaker on camera, jump cuts, Instagram safe zone, 18» logo top-right, low BGM), but punchier and **B-roll-heavy**: B-roll on most lines about the program, offer, benefit, experience or result. Speaker on screen for the hook, the key claims and the money line (e.g. "raise up to 5 crores"). About 40-50% of the runtime as B-roll.
- One-speaker source already 9:16 (iPhone 1080x1920): `full` framing s 1.0, a slight punch-in (`close`, s 1.15) on a jump cut for variety.

## 2. Cut
- **Speech to text and word times run online (ElevenLabs Scribe), not on this PC** (user, Dec 2026). `python tools/transcribe.py <file> --out <dir> [--start S --end E]` gives words with start/end times in about 2 s, with no graphics card, processor or memory used here. Use it for the full transcript, for every short-window re-listen (`--start/--end`, no need to cut a file first) and for caption word times. Its times matched the local CTC alignment within 0.04 s (median; none over 0.15 s on 2-day-13-#1), so do NOT run `align_ctc.py` / `ctc_windows.py` / `win_stt.py` (CPU) or whisper-cli (graphics card) any more. Fall back to them only when Scribe fails (no internet, no credits), and say so in chat.
- **Cut source on Lambda (RULE).** Build the cut source with `tools/cut_source.py` (AWS Lambda, composition `CutSource`), never a hand-written ffmpeg trim/concat + libx264 encode on this PC: in `make_source.py` call `sys.path.insert(0, r'D:/Editing/tools'); from cut_source import build; build('sdr.mp4', segs, 'source_30cfr.mp4', fps=FPS)` (segs = frame-snapped `{'from','to'}` seconds; keep writing `cut.json` / `words_out.json` yourself). It falls back to the graphics card (NVENC) by itself if the cloud fails; say so in chat if it prints that. The render guard refuses the old local encode.
- The user's Content Studio cut (`work/edit.json` segments) is the starting point: it chose the right takes but **clipped first words** ("But", "It's", "And", "and you get"). Keep the same takes, move the starts earlier to real silence, re-check every join with short-window transcripts.
- Repeated takes: whisper/CTC can place a word in the WRONG take (two "But 90% of the startup founders" takes 4 s apart). Transcribe each piece of the editor cut on its own window (`tools/transcribe.py --start --end`, online) to see which take it holds, and take each kept take's word times from that window.
- iPhone footage is HDR (HLG): `tools/hdr_to_sdr.py` on the main clip AND on every HLG B-roll (check `color_transfer` = arib-std-b67); bt709 clips need no conversion.

## 3. B-roll
- From the folder the user gives (`raw/Brolls`), full frame 1080x1920, muted, cut to the words.
- **Every B-roll slot must be a UNIQUE shot**: no clip that looks like another slot. A second part of the same clip with a different scene is OK; when the folder runs out, ask the user for more (they added IMG_2693 when asked).
- **Two pieces of the same shot back to back must be continuous** (piece 2 starts on the source frame where piece 1 ends). A jump inside the same angle read as a flicker.
- **All B-roll start / end times on exact frames** (`round(t*30)/30`). A boundary between two frames left a one-frame flash of the speaker between B-roll pieces (user: "flickering").
- **A B-roll that follows a speaker jump cut starts ON the cut frame with a hard cut** (no dissolve): the dissolve showed the speaker's jump for a few frames. Find the cut frames in `cut.json` (`out * 30`).
- Members of the B-roll folder that hold private data (an invoice PDF) are not B-roll: leave them out and tell the user.
- Frame-accurate cuts from HLG clips: tone-map a longer stretch first, then cut with `-ss` AFTER `-i` (stream-copy `-ss` snaps to keyframes).
- Check: frame-by-frame sheet at every B-roll join (`storyboard.py --times` on the frames either side of each boundary).

## 4. Captions
- **White rounded box, black Lato 900 (~64 px), keywords orange `#F37335`** (`capBg '#FFFFFF'`, `capColor '#000000'`, `hl '#F37335'`), 2-5 words per cue, box bottom y 1430 (`capBottom 490`).
- Order (user's process): generate captions from the Scribe word times -> auto-correct (pyspellchecker + meaning check: "starter" -> "startup", brand `18startup`) -> show the before/after table in chat -> add them -> storyboard.
- Write **"1:1"**, never "one-on-one", in captions and on boards.
- **No captions over the CTA board** (user removed them); the last caption ends on the cut into the CTA.
- During a top-half whiteboard the speaker fills the bottom half, so the caption would sit on the mouth: move captions into the bottom of the white panel while a board is in (`capBottomPanel: 985`).

## 5. Whiteboards
- **Boards slide DOWN in, then cut out** (user's choice, Pitch Building 3, Dec 2026): every top-half board gets `inDur: 0.4, outDur: 0` (in `build_ad.py`: `panel()` returns `'inDur': 0.4`). The white panel slides from the top to the seam while the speaker video eases down into the bottom half in the same move; it leaves on a hard cut. The full-screen CTA board stays a hard cut (`inDur: 0`) on the cut into the last clip.
  - The caption rides in with the board: `Testimonial.tsx` places it at `capBottomPanel + seam * (1 - k)` while a half board is sliding, so it sits at the bottom of the white panel the whole way. Moving the caption between the two positions crossed the speaker's mouth mid-slide, and jumping it straight up put it on the face.
  - Elements that start on the board's first frame are pre-drawn (`at - 0.7`), so the board slides in already showing its first drawing, never a blank panel.
  - Check: a frame-by-frame sheet of one slide (`--times "<start-0.03>,<+0.1>,<+0.2>,<+0.3>,<+0.43>"`), including one board that follows a B-roll clip.
  - **The speaker keeps the full-frame zoom under the board** (user, 2-day-13-#1, Dec 2026): when a board slides in, the speaker video only slides down into the bottom half, it never zooms back out. The `split` framing gets the SAME scale as the `full` framing (`framings[k].split.s == framings[k].full.s`, e.g. the user's editor zoom 1.59); only `split.cx/cy` change, so head + chest sit just under the seam. A `split` of `s: 1.0` under a zoomed `full` made the speaker visibly zoom out during the slide (the composition eases s, cx, cy together).
  - Carry the user's editor zoom over first: an Edit-tab `fx` of `scale S, x X, y Y` on the clips = `full: {s: S, cx: 540 - X/S, cy: 960 - Y/S}` (e.g. 1.59, -77, 141 -> cx 588, cy 871). Then set `split` from it as above.
  - **Little headroom under the board** (user, 2-day-13-#2, Dec 2026): in the bottom half the speaker's hair sits just under the seam (~40 px), never a band of empty wall above the head. `split.cx/cy` is the source point placed at the CENTRE of the bottom half (y 1440 with seam 960), not the frame centre, so pick `split.cy = hairTopSrcY + 440 / s` (hair-top y read on a source frame; e.g. hair at source y ~420, s 1.0 -> cy 860). A split cy of 470 left ~300 px of brick wall above the head and was flagged. Check it on the whiteboard-scenes sheet.
  - Single storyboard frames hide this (each looks fine on its own): always look at the frame-by-frame slide sheet for a change of speaker size.
- Centre text under a node by measuring the render, not by estimating its width: the `len * size * 0.48` estimate left "Pitch Building Workshop" ~28 px left of the button. Render the frame, find the dark-pixel bounds of the line and the button, and shift `x` by the difference.
- New art: `door` (locked door), `deck` (pitch deck: stacked slides with a bar chart), `videocall` (online group session: mentor tile beside a pitch slide + 2x3 participant grid, LIVE tag), all in `remotion/src/wb/TestimonialArt.tsx`.


## 6. Call to action ("Register Now")
- On the speaker's CTA line ("Tap the link below to book your slot now"): a **FULL-SCREEN whiteboard** (`panels[]` entry with `full: true, scale: 1.0, top: 360`) that hides the speaker while the voice continues, holding ~1.5 s after the voice to the end.
- Content = **just one hand-drawn orange "Register Now" button** (whiteboard node, `color 'orange'`, size 104, 760 x 210) + **one small line under it** (user's words, e.g. "for a 1:1 with an investor", size 64). The user rejected a busy board (heading, founder, phone, clock, arrows) as "messy", and earlier a flat black pill button + white end card.
- The board starts on the **first frame of the last speaker clip** (the cut frame, e.g. `779/30`), not on the first CTA word, so the clip change and the board change are one cut.
- No separate end card.

## 7. Logo, music, grade (the user's own values)
- Logo: orange "18»" icon, 150 x 85, 30 px from top and right, **opacity 0.7** (`logo.opacity`).
- BGM: the user's file in the project media (`raw/BGM.mp3`). First asked for -15 dB; in the editor the user then set music volume **0.03** (~-30 dB), fade-in 0.5 s, fade-out 0.2 s, and voice **2.01x**. Start new ads near those values; always render exactly what is set on the timeline.
- Grade: the user grades in the editor (Color tab). Before regenerating `testimonial.json` from the build script, diff it against the current file and carry over every editor-side value (grade, music, voiceVolume, ...) into the build script; once a rebuild silently replaced the user's grade.

## 8. Pipeline
1. Intake (long-form-whiteboard-animation) -> `work/brief.md`. Ask: B-roll folder, BGM, CTA wording (default "Register Now").
2. HDR -> SDR and transcribe at the same time, verify takes in short windows (online), cut (`make_source.py`), re-transcribe the cut online to confirm every word and take the caption word times from it.
3. Plan (two-column table) -> `work/plan.md`.
4. Captions + auto-correction table in chat; wait for approval.
5. Storyboard sheets: `storyboard.jpg` (every 1.5 s), whiteboard/CTA finished frames, `insta_safe_zone_check.jpg`, frame-by-frame join checks. Fix one-frame flashes before sending.
6. The user then edits clip by clip from the Video Editor ("About this one clip only: ... brolls[4] ..."): change only that entry in `testimonial.json`, mirror it in `build_ad.py`, render a check sheet of that moment.
7. Final: `npx remotion render src/index.ts Testimonial <out> --props=<testimonial.json> --scale=1 --crf=14 --x264-preset=slow --jpeg-quality=100 --concurrency=4 --offthreadvideo-cache-size-in-bytes=2000000000`; compare mpdecimate counts with the source, check length and peak; replace the earlier export of the same name.

## 9. Building blocks (Remotion `Testimonial` composition, props added for ads)
- `capBg`, `capColor` (caption box / text colour), `capBottomPanel` (caption position while a half-screen board is in).
- `panels[].full` (board covers the whole frame), `panels[].scale` (canvas scale for that panel).
- `logo.opacity`.
- Testimonial defaults are unchanged when these are omitted.
