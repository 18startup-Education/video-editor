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
- **Cut on the other person's first word, never before**: stay on the current speaker until the other person has actually started talking. Cut 2 frames before the first word of the new turn (Scribe word times).
- **Laughs = two-shot** (Tushar, 2026-12-15): whenever the speakers laugh, show BOTH in frame. Find laughs with Scribe audio events (`tag_audio_events: true` on the cut source, `[laughs]`), jump cut to the two-shot ~2 frames before the laugh and hold it into the next shot change, B-roll or board (no short close-up in between).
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

## 4b. Superhero question ("if your startup was a superhero, who would it be?") (Aditya, 2026-12-15)
- **Two-shot, not a close-up**: while the founder names and explains the superhero, show BOTH speakers. Jump cut to the two-shot on the founder's first word and hold it through to the end ("Thank you"), one shot, no more cuts. Frame it a bit wider so there is room above the heads (Aditya: shot `full` override `s 1.12, cx 560, cy 1063`).
- **No whiteboard panel**: on the hero's name, a white circle (black 8 px ring, soft shadow) pops in ABOVE both heads, and only that character is drawn inside it. In `testimonial.json`: `circles: [{start, end, x, y, r, scale, cx, cy, popIn, popOut, scene}]` (Aditya: `x 540, y 455, r 215, scale 1.07`, `popIn 0.25`); the scene is a normal whiteboard scene with just the character art. Keep the circle clear of both faces and inside the safe zone.
- **Short**: the circle pops in on the name itself and goes away about a second after the name, shrinking out (`popOut: 0.2`), while the two-shot carries on with nothing on top (Aditya: name at 54.72 s, circle 54.70-56.67 after the user's own trim). The character must be fully drawn before it shrinks (draw-on ~1 s, starting on the name).
- **Heads high in the frame** (Tushar): use the widest two-shot that still covers the frame (`s 1.12`, `cy` as low as the cover clamp allows, so the ceiling shows) and fit the circle into the room between and above the heads (Tushar: `x 575, y 405, r 180, scale 0.8`, top edge at the 220 px safe line).
- **A named cartoon / game character** (e.g. Pikachu): the user wants the REAL character, not a made-up mascot (Tushar, 2026-12-15: an original chick was rejected). Ask for / use the user's picture of it (they supplied `raw/Brolls/<pikachu>.jpg`), crop it square around the character and show it filling the circle: `circles[].img` (Testimonial.tsx) instead of a drawn scene. Never draw a copy of the character yourself.
- **Draw an original look-alike, never the real logo or character art**: e.g. `hero` in `TestimonialArt.tsx` = caped masked hero with pointed ears, grey suit, plain yellow chest oval and belt, orange energy ticks (brand colours only). For another hero, add a new original art piece in the same style.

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
- **Speech to text and word times run online (ElevenLabs Scribe), not on this PC** (user, Dec 2026). `python tools/transcribe.py <file> --out <dir> [--start S --end E]` gives words with start/end times in about 2 s, with no graphics card, processor or memory used here. Use it for the full transcript, for every short-window re-listen (`--start/--end`, no need to cut a file first) and for caption word times. Its times matched the local CTC alignment within 0.04 s (median; none over 0.15 s on 2-day-13-#1), so do NOT run `align_ctc.py` / `ctc_windows.py` / `win_stt.py` (CPU) or whisper-cli (graphics card) any more. Fall back to them only when Scribe fails (no internet, no credits), and say so in chat.
- **Cut source on Lambda (RULE).** Build the cut source with `tools/cut_source.py` (AWS Lambda, composition `CutSource`), never a hand-written ffmpeg trim/concat + libx264 encode on this PC: in `make_source.py` call `sys.path.insert(0, r'D:/Editing/tools'); from cut_source import build; build('sdr.mp4', segs, 'source_30cfr.mp4', fps=FPS)` (segs = frame-snapped `{'from','to'}` seconds; keep writing `cut.json` / `words_out.json` yourself). It falls back to the graphics card (NVENC) by itself if the cloud fails; say so in chat if it prints that. The render guard refuses the old local encode.
1. Intake per long-form-whiteboard-animation; save `work/brief.md`. Ask for the BGM file and logo if not given.
2. Transcribe online (`tools/transcribe.py`), re-listen doubtful spots in <= 6 s windows (`--start/--end`, online), and take the word times from Scribe. Label the speaker turns (interviewer asks, founder answers).
3. Cut (raw-cut rules). The user's Content Studio silence cut is only a starting point: it clipped word starts ("That", "Try") and kept stutters / extra hellos. `make_source.py` = cut list -> frame-snapped CFR source + `cut.json` + `words_out.json`.
   **Never trim a "pause" without looking at its frames** (Shubham): a quiet 1.6 s before "Thank you" was both people laughing, and the user asked for it back. Laughs and reactions stay in, especially in the closing two-shot.
   **The user's timeline edits win**: once the user has changed `testimonial.json` in the editor (voice volume, clip lengths, ...), make small changes directly in that file and copy the user's values into the builder, so a rebuild never undoes them.
4. Plan (two-column table) -> `work/plan.md`.
5. Captions + automatic review in chat.
6. Storyboard: `python tools\storyboard.py "<project>" --props work/testimonial.json --comp Testimonial --every 2 --cols 6 --thumb 640`, plus `whiteboard_scenes.jpg` (each board finished), `broll_fullframe.jpg`, `insta_safe_zone_check.jpg`. Check frames around every cut, board and B-roll edge for one-frame flashes.
7. Preview: `npx remotion render src/index.ts Testimonial <out> --props=<json> --scale=1 --crf=18 --concurrency=4 --offthreadvideo-cache-size-in-bytes=2000000000` (default concurrency repeated ~1 in 10 frames). Compare mpdecimate counts with the source on several windows; check length and loudness. Delete the previous preview when sending a new one.
8. Final: HQ render (crf 14, `--x264-preset=slow`, `--jpeg-quality=100`) after approval, same concurrency settings.

## 9. Building blocks
- Remotion composition **`Testimonial`** (`remotion/src/Testimonial.tsx`), props from `work/testimonial.json`: `framings` {kind: {full, split}} `{s, cx, cy}` (auto-clamped so the window is always covered); `shots` [{start, end, kind, pan?}]; `panels` [{start, end, inDur, outDur, top, dx, scene}] (scene = normal whiteboard on a 1440 x 960 canvas); `panelFraming`; `brolls` [{start, end, src, fadeIn, fadeOut}]; `circles` [{start, end, x, y, r, scale, cx, cy, popIn, popOut, scene}] (white drawing circle over the video, no panel; section 4b); `captions` [{start, end, text with *keyword*}]; `capBottom`, `capSize`, `hl`; `logo` {src, w, h, right, top}; `music` {src, volume}; `blur`.
- `tools/storyboard.py` takes `--props` and `--comp` for this composition.
