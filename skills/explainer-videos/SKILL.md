---
name: explainer-videos
description: Edit a talking-head clip (9:16 reel, or 16:9) into an explainer video in the black-and-white stick-figure whiteboard style - expressive stick figures (explaining, hand on chin, "aha!" with a glowing bulb bubble) that blink, breathe, lip-sync and pop speech bubbles, whiteboards over the top half with the speaker below, at least two full-screen boards, quick zoom-ins on the speaker, captions with orange keywords and the explainer BGM. Use when the user asks for an explainer video, explainer short, stick-figure / stick-man animation, or this reference style.
---

# Explainer videos (stick-figure whiteboard style)

Created 2026-12-11 from `projects/Ads/Perfect Product Building Trap` (first video in this style; template scripts in its `work/`). Style reference: `reference_stick_figures.png` in this folder (three stick figures: left explaining with palm up, centre hand on chin, right finger up with a bulb speech bubble). Read it before designing.

Works with `long-form-whiteboard-animation` (intake, cut rules, caption review, approval gates, brand, SFX / transition whitelists). A 9:16 talking-head reel uses the Remotion `Testimonial` composition (same layout engine as the ads / testimonials skills). Where they differ, THIS skill wins for explainer videos.

## 1. Look
- Pure white boards, thick smooth black ink (round caps and joins), soft light-grey oval ground shadow under each figure. Black and white first; brand yellow `#FFF392` / orange `#F37335` only for the bulb glow, label swashes and key icons (rupee, pain bolt, crosses, ticks, arrows, vehicles).
- Stick figures: big round head, oval dot eyes, curved brows, open-mouth smile, articulated arms with hands / fingers, oval shoes.
- Motion lines: three short radiating ticks beside a head or hand for energy, a reaction or a sudden idea.
- Labels: Lato on a yellow / orange highlighter swash (alternate colours), size 80+ on the 1440-wide canvas (64-72 is too small on a phone).
- **Every scene must show the idea itself.** Generic figures standing around do not explain anything: the user rejected a 3-figure trio for "MVP" and approved skateboard -> scooter -> bike -> car. Ask "what picture makes this word obvious?" before reaching for the trio.

## 2. Art (`remotion/src/wb/StickArt.tsx`, listed in `remotion/src/wb/library.md`)
`{kind: 'stick', x, y, s, at, pose, flip?, talk?: [[from, to]], mood?, ticks?, bubble?: {kind, at, side}, seed?}` - feet on `y`, ~320 local units tall.
- Poses: `explain` (hand on hip, other palm up, gestures), `think` (hand on chin, slow nod), `aha` (index finger up), `point`, `stop`, `scratch` (hand on head), `shrug` (both arms up, happy), `carry`, `run`.
- Always alive: breathing bob, blink every ~3.4 s (different `seed` per figure so they don't blink together), mouth lip-syncs inside `talk` windows.
- `mood`: happy (open smile) / calm / worried (wavy mouth). `ticks: <time>` pops the three motion lines.
- `bubble` springs in with a small overshoot: `bulb` (glowing, radiating lines), `q`, `rupee`, `pain` (orange bolt), `heart`, `box`. `side` 1 / -1 = screen side.
- Props: `productbox` (shiny product with sparkles; `basic: true` = plain "v1" box), `skateboard` (deck top at local y 14, a figure can stand on it), `bicycle`. Reuse library art next to the figures: `scooter`, `car`, phone, laptop, coins, shop, trend, cross, tick, speech.

## 3. Scene patterns that worked
- **MVP / start small**: row skateboard -> scooter -> bike -> car with orange arrows (each stage works), tick on the skateboard, a happy `shrug` figure riding a big skateboard below.
- Concept reveal with the reference trio: explainer talking (left), thinker (centre), "aha" with the bulb on the key word (right) - only when the idea really is "someone gets it".
- Two-column "for X / for Y": a figure under each heading, its point as a bottom label.
- Before -> after: thing A, orange arrow with a small note, thing B (WhatsApp group -> app).
- "Not this, but that": object crossed out + a figure doing the real thing (carrying the parcel = "service is the product").
- Conversation: two figures facing each other (`flip` the right one), talk windows alternating with the speech, the listener's bubble showing their problem.

## 4. Layout (9:16 reel)
- Top-half board (canvas 1440 x 960, `boardScale 0.7`, `top 225`), speaker in the bottom half; board slides down (`inDur 0.4`) and cuts out. A board that follows another board directly comes in on a hard cut (`inDur 0`).
- Speaker framing under a board: `split` **cy 920** (s 1.0) so the head sits just under the seam; cy 820 left too much empty space above the head.
- **At least 2 full-screen boards**: whole frame is the whiteboard, speaker hidden, voice continues. Use for the key concept and a conversation scene. Props `full: true, scale: 1.1, top: 230` -> visible canvas x 229-1211 (lay content out in x 240-1200, centred on 720), y 0-980 = screen 230-1310; the caption sits under it at `capBottom`. Slides down full height, cuts out.
- **At least 2 quick zoom-ins on the speaker, only when no board is on screen**: split the shot at the key word and add a shot with framing `zoom` (`full: s 1.25, cx 540, cy 850`; 1.4 was too strong) and `pan: 0.35` (eased push-in), held to the next cut; `blur: 0.05` so the push has almost no motion blur. Good spots: the strongest claim and the last line.
- Speaker full frame for the hook, the strongest claims and the last line; boards on every line that explains something (~75% of the runtime on the first video).
- Half boards: feet at canvas y <= 845, bottom labels at y <= 790 (lower, the white caption box covers the shoes). Full boards: feet <= 980.
- Bubbles must not hit the top labels: put them on the free side (`side`), check the finished frame.
- Captions: white box, black Lato 900, orange keywords, 2-5 words per cue; they ride in with a half board (`capBottomPanel 985`).

## 5. Music
- BGM for every explainer video: `projects/Explainer Shorts/sub_clair-upbeat.mp3` (2:18, upbeat, mastered loud) at **-32 dB** = `music.volume 0.0251`, fade in 0.5 s / out 0.2 s: `'music': {'src': 'projects/Explainer Shorts/sub_clair-upbeat.mp3', 'volume': 0.0251, 'fadeIn': 0.5, 'fadeOut': 0.2}`. The user stepped it down from -15 (fought the voice). Not the ads BGM.
- If the user changes any level on the editor timeline, their value wins: render exactly what is set.

## 6. Call to action
- None by default: no "Register Now" board (user, 2026-12-15). Add one only if the user asks.

## 7. Pipeline
1. Intake (long-form-whiteboard-animation Part 1) -> `work/brief.md`. Ask: captions, B-roll. BGM is fixed (5), no CTA (6).
2. HDR -> SDR (`tools/hdr_to_sdr.py`; iPhone MOV is HLG with a rotation tag, the converted file comes out 1080x1920), short-window transcripts of every piece of the user's cut (`seg_check.py`), CTC word times (`ctc_windows.py` + `align_ctc.py`), cut source (`make_source.py`), re-transcribe the cut.
   - Pad piece edges to silence with the audio energy only: padding can grab the start of a doubled word in the next take ("they", "the", "find"); pin those ends at the user's cut point.
   - CTC can lose a word at a window edge (time far past the piece end); add it back by hand from the audio energy.
3. Captions (`captions.py`) + before/after table in chat.
4. Plan table (`work/plan.md`), then build (`build_ad.py` -> `work/testimonial.json`).
5. Storyboard: `python tools/storyboard.py "<project>" --props work/testimonial.json --comp Testimonial --every 1.5`, plus the finished frame of every scene (`--name whiteboard_scenes`), a slide-in frame-by-frame sheet, full-screen board and zoom check sheets, and a full-size close-up of the figures' faces and hands. Self-check: no blank board for the first second (an element starting on the board's first frame is pre-drawn; on a back-to-back board put the first figure ON the board start), every label finished before the cut, shoes not under the caption, labels readable.
6. Clip-by-clip edits from the Video Editor ("About this one clip only: panels[n]"): change it in `build_ad.py`, rebuild, then copy ONLY that entry into `testimonial.json` (keep every other value, incl. editor-side ones), and render a check sheet of that moment.
7. Preview, then final (ads skill render settings) only after approval.

## 8. Standalone HTML scene (only if asked)
The same characters can be delivered as a single-file HTML/CSS/JS scene (16:9 1280x720 stage centred for screen recording, CSS keyframes, stroke-dashoffset draw-on, spring pop-ins, floating toolbar with Play/Pause, Restart, Speed 1x/1.5x, Scene selector and a hide toggle). Default is to animate inside the video, so nothing has to be screen-recorded.
