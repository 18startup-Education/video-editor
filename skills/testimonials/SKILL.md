---
name: testimonials
description: Edit a two-person testimonial / founder-chat interview into a 9:16 Instagram reel - podcast-style camera that cuts to whoever is speaking (sometimes both), full-frame B-roll on program-experience lines, a whiteboard that jump-cuts in over the top half (both speakers in the bottom half) only when the founder explains the startup or the roadmap / next steps, black-box captions with yellow keywords inside the Instagram safe zone, the 18» logo top-right and a low BGM. Use for any testimonial or founder-chat clip (e.g. projects/Testimonials/<name>).
---

# Testimonials (9:16 founder-chat reel)

Created 2026-11-26 from the user's brief on `projects/Testimonials/Parth`, updated with every round of feedback on that video (storyboards 1-6, previews 1-5), and on `projects/Testimonials/Shubham` (2026-12-03). Works together with `long-form-whiteboard-animation` (intake, cut rules, caption review, storyboard gate, whiteboard style, brand, transition/SFX whitelists still apply; where they differ, THIS skill wins for testimonials). Reference build: `projects/Testimonials/Parth/work/` (`make_source.py`, `build_testimonial.py`, `testimonial.json`, `caption_review.md`).

## 1. Framing
- **Scale in so both speakers fit the frame perfectly**: no awkward empty space at the sides or above the heads. Two-shot = the widest crop that still holds both people (Parth: 1080x1920 source, `s 1.12, cx 582, cy 1063`, ceiling cropped away).
- **Close-ups** ~1.8x from the same wide source, face around y 620-700, look room towards the other person (Parth: interviewer `s 1.8, cx 380, cy 949`; founder `s 1.8, cx 780, cy 949`).
- Camera framing drifts in handheld/re-framed sources: check close-ups on stills from several points.

## 2. Podcast camera (who is on screen, and how it changes)
- **Show only the person speaking**; sometimes both in one frame (opening line, a question for variety, the ending).
- **Cut on the other person's first word, never before**: stay on the current speaker until the other person has actually started talking. Cut 2 frames before the first word of the new turn (CTC word times).
- **No 1-second bounces**: a turn shorter than ~1.5 s gets no close-up of its own; keep it in a two-shot with the line next to it (Parth: "I'm from Hyderabad" stays in the opening two-shot; "Batman" + "Thank you" share the closing two-shot).
- **Slide only left <-> right**: a move between the left speaker and the right speaker is a 0.4 s eased horizontal slide with a SLIGHT motion blur (`pan: 0.4` on the shot, `blur: 0.15`; 0.3 was too strong). Every other change (two-shot <-> close-up, into/out of a board, into/out of B-roll) is a jump cut.
- **Out of a whiteboard = always a jump cut, never a slide** (Shubham, 2026-12-03): the shot after a board must not carry `pan`, even when it switches speaker (a slide from Shubham to the interviewer right after the board looked awkward). The builder drops `pan` on any shot starting within 0.5 s of a board's end.
- **No half-second shot before a whiteboard or B-roll**: if a speaker change falls less than ~1 s before a whiteboard or B-roll, drop it. Stay on the previous speaker and go straight to the board / B-roll (a board opens exactly on that speaker change). The builder merges these shots and re-derives the slides afterwards.

## 3. B-roll
- On **program-experience lines** (bootcamp, sessions, cohort, "what I learned here", becoming fundable), from the folder the user gives (Parth: `raw/brolls`, iPhone .MOV with rotation: ffmpeg auto-rotates).
- **Strictly FULL FRAME** 1080x1920 (user said it twice): never tiles, never inside a whiteboard. This overrides the main skill's "tiles" rule for testimonials.
- Muted, ~2 s per clip, two clips per run with a hard cut between them, dissolve IN from the speaker (8 frames), **clean cut OUT** timed exactly to the next camera cut (a fade-out showed the old shot for a few frames). Captions and logo stay on top.
- **Start B-roll on the line it illustrates** (Shubham): the mentor clip begins on "Definitely Prakash" (the moment the person is named), not a beat later. B-roll can follow B-roll with a hard cut (`fadeIn: 0`) so the speaker never flashes between two clips.
- **No flicker at B-roll starts / handoffs**: in the editor's player a B-roll that mounted on its first frame showed the speaker for a frame or two. `Testimonial.tsx` now premounts each B-roll 1 s early (`premountFor={fps}`, hidden until its start) and keeps the outgoing clip 3 frames longer underneath when another B-roll starts at its end. Keep this when touching the B-roll layer.
- User-supplied clips can be 4K portrait with a rotation tag (3840x2160, rotation -90): ffmpeg auto-rotates; check one full frame after encoding.
- Encode: `scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30`, crf 14, `-an`.
- Review sheets: keep B-roll frames on their own sheet (`broll_fullframe.jpg`); mixing them into `whiteboard_scenes.jpg` made the user think B-roll was inside the whiteboard.

## 4. Whiteboards
- **Only, and lightly**, when the speaker explains their startup and when they explain their roadmap / next steps. Nowhere else.
- **Jump cut in and out** (no slide): the white panel takes the TOP half (seam y 960) and the video sits in the BOTTOM half showing **both speakers in one frame** (`panelFraming: 'both'`, Parth `s 1.08, cx 590, cy 1020`). `inDur: 0, outDur: 0`.
- **Content centred exactly in the white panel** (equal space above/below and left/right): render the finished frame, measure the ink bounding box, set per-panel `top` / `dx` (Parth: top 152 / 160). Canvas 1440 x 960 drawn at `boardScale: 0.7`.
- **Phone-readable sizes** (canvas units): headings 104-112, item labels 76-84, characters/objects scale 1.2-2.4 (56-76 / 0.9-1.6 was too small).
- The heading starts writing on the board's first frame (no blank white flash after the jump cut). Every element finishes before the board cuts out (builder audit).
- Patterns used: startup = heading "Digitize" + artist with mic <-> app phone <-> stage "Venues" with arrows + "Social networking platform"; roadmap = "Next 30 days" + 2x2 grid (icon + label) with ticks on "implement those". New art: `mic`, `stage` in `remotion/src/wb/TestimonialArt.tsx`.

## 5. Captions
- Black rounded box, white Lato 900 (~64 px), **keywords in yellow** (`#FFE066`), 2-5 words per cue, short pop-in.
- Drop small fillers ("So", "Okay", "the") and stutters; mark them `{x}` and keywords `*x*` in the builder's cue list.
- **Two caption heights** (Shubham): speaker shots (close-ups AND two-shots) keep `capBottom: 490`; only while a whiteboard is on screen do captions drop to `capBottomPanel: 450` (box bottom on the 1470 safe line).
- .srt: ask per video (Parth: no .srt; Shubham: burned in + .srt, written by the builder to `out/<name>_captions.srt`).
- Review: the user didn't want an .srt on Parth. Show the caption list plus the automatic review in chat (pyspellchecker over every word; `| # | Before (speech-to-text) | After (caption) | Change | Note |` with only real changes, not case-only noise), from `work/caption_review.md`.

## 6. Instagram safe zone (user's Reels guide, 1080x1920)
- No-go: top **220 px**, bottom **450 px**, **35 px** each side -> safe box x 35-1045, y 220-1470. Captions, labels and drawings stay inside.
- Captions: box bottom at y 1430 (`capBottom: 490`), max width 900 with 90 px side insets (clear of the like / comment / share icons).
- Send `out/insta_safe_zone_check.jpg` (no-go areas tinted red, safe box outlined) with the storyboard.

## 7. Logo and music
- **Logo**: the orange "18»" icon (user file `18 no BG.png`, also `assets/brand/18 no BG.png`; NOT the full "18startup" wordmark), cropped to its ink, 150 x 85 px, no background, top-right corner **30 px from the top and 30 px from the right**, on every frame including whiteboards and B-roll (user's placement; it overrides the 220 px zone for the logo only). **Opacity 70%** (`logo.opacity: 0.7`, Shubham 2026-12-03).
- **BGM**: the user's track (Parth: "BGM Final.mp3") at **-18 dB gain**, trimmed to the video, 0.5 s fade in, 2 s fade out (`music: {src}`). -10 dB was too loud. Voice untouched. Check the track's loudness (ebur128) first; tracks differ by ~9 LU.

## 8. Pipeline
1. Intake per long-form-whiteboard-animation; save `work/brief.md`. Ask for the BGM file and logo if not given.
2. Transcribe, re-listen doubtful spots in <= 6 s windows, CTC-align the verbatim text (`align_ctc.py`). Label the speaker turns (interviewer asks, founder answers).
3. Cut (raw-cut rules). The user's Content Studio silence cut is only a starting point: it clipped word starts ("That", "Try") and kept stutters / extra hellos. `make_source.py` = cut list -> frame-snapped CFR source + `cut.json` + `words_out.json`.
   **Never trim a "pause" without looking at its frames** (Shubham): a quiet 1.6 s before "Thank you" was both people laughing, and the user asked for it back. Laughs and reactions stay in, especially in the closing two-shot.
   **The user's timeline edits win**: once the user has changed `testimonial.json` in the editor (voice volume, clip lengths, ...), make small changes directly in that file and copy the user's values into the builder, so a rebuild never undoes them.
4. Plan (two-column table) -> `work/plan.md`.
5. Captions + automatic review in chat.
6. Storyboard: `python tools\storyboard.py "<project>" --props work/testimonial.json --comp Testimonial --every 2 --cols 6 --thumb 640`, plus `whiteboard_scenes.jpg` (each board finished), `broll_fullframe.jpg`, `insta_safe_zone_check.jpg`. Check frames around every cut, board and B-roll edge for one-frame flashes.
7. Preview: `npx remotion render src/index.ts Testimonial <out> --props=<json> --scale=1 --crf=18 --concurrency=4 --offthreadvideo-cache-size-in-bytes=2000000000` (default concurrency repeated ~1 in 10 frames). Compare mpdecimate counts with the source on several windows; check length and loudness. Delete the previous preview when sending a new one.
8. Final: HQ render (crf 14, `--x264-preset=slow`, `--jpeg-quality=100`) after approval, same concurrency settings.

## 9. Building blocks
- Remotion composition **`Testimonial`** (`remotion/src/Testimonial.tsx`), props from `work/testimonial.json`: `framings` {kind: {full, split}} `{s, cx, cy}` (auto-clamped so the window is always covered); `shots` [{start, end, kind, pan?}]; `panels` [{start, end, inDur, outDur, top, dx, scene}] (scene = normal whiteboard on a 1440 x 960 canvas); `panelFraming`; `brolls` [{start, end, src, fadeIn, fadeOut}]; `captions` [{start, end, text with *keyword*}]; `capBottom`, `capSize`, `hl`; `logo` {src, w, h, right, top}; `music` {src, volume}; `blur`.
- `tools/storyboard.py` takes `--props` and `--comp` for this composition.
