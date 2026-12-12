---
name: explainer-videos
description: Edit a talking-head clip (9:16 reel or 16:9) into an explainer video in the black-and-white stick-figure whiteboard style - expressive stick figures (explaining, hand on chin, "aha!" with a glowing bulb bubble) that blink, breathe, lip-sync and pop speech bubbles, on white boards over the top half with the speaker below, plus captions. Use when the user asks for an explainer video, stick-figure / stick-man animation, or this reference style.
---

# Explainer videos (stick-figure whiteboard style)

Created 2026-12-11 from `projects/Ads/Perfect Product Building Trap` (first video in this style). Style reference: `reference_stick_figures.png` in this folder (three stick figures: left explaining with palm up, centre hand on chin, right finger up with a bulb speech bubble). Read it before designing.

Works with `long-form-whiteboard-animation` (intake, cut rules, caption review, approval gates, brand, SFX/transition whitelists). For a 9:16 talking-head reel it reuses the ads/testimonials layout (Remotion `Testimonial` composition). Where they differ, THIS skill wins for explainer videos.

## 1. Look
- Pure white boards, thick smooth black ink (round caps and joins), soft light-grey oval ground shadow under each figure. Black and white first; brand yellow `#FFF392` / orange `#F37335` only for the bulb glow, label swashes, key icons (rupee, pain bolt, crosses, arrows).
- Stick figures: big round head, oval dot eyes, curved brows, open-mouth smile, articulated arms with hands / fingers, oval shoes.
- Motion lines: three short radiating ticks beside a head or hand for energy, a reaction or a sudden idea.
- Labels: Lato on a yellow / orange highlighter swash (alternate colours), at least size 80 on the 1440-wide canvas (64-72 read too small on a phone).

## 2. Characters (`stick` art, `remotion/src/wb/StickArt.tsx`)
`{kind: 'stick', x, y, s, at, pose, flip?, talk?: [[from, to]], mood?, ticks?, bubble?: {kind, at, side}, seed?}` - feet on `y`, ~320 local units tall.
- Poses: `explain` (hand on hip, other palm up, gestures), `think` (hand on chin, slow nod), `aha` (index finger up), `point`, `stop`, `scratch` (hand on head), `shrug`, `carry`, `run`.
- Always alive: breathing bob, blink every ~3.4 s (different `seed` per figure so they don't blink together), mouth lip-syncs inside `talk` windows.
- `mood`: happy (open smile) / calm / worried (wavy mouth).
- `bubble` springs in with a small overshoot: `bulb` (glowing, with radiating lines), `q`, `rupee`, `pain` (orange bolt), `heart`, `box`. `side` 1 / -1 = screen side.
- `ticks: <time>` pops the three motion lines.
- Prop: `productbox` (shiny product with sparkles; `basic: true` = plain "v1" box). Reuse other library art (phone, laptop, coins, shop, trend, cross, tick, speech) next to the figures.

## 3. Scene patterns that worked
- The reference trio for a concept reveal: explainer talking (left), thinker (centre), "aha" with the bulb on the key word (right), concept as a big label on top.
- Two-column "for X / for Y": a figure under each heading, its point as a bottom label.
- Before -> after: thing A, orange arrow with a small note, thing B (WhatsApp group -> app).
- "Not this, but that": object crossed out + a figure doing the real thing (carrying the parcel = "service is the product").
- Conversation: two figures facing each other (`flip` the right one), talk windows alternating with the speech, the listener's bubble showing their problem.

## 4. Layout (9:16 reel)
- Top-half board (canvas 1440 x 960, `boardScale 0.7`, `top 225`), speaker in the bottom half; board slides down (`inDur 0.4`) and cuts out. A board that follows another board directly comes in on a hard cut (`inDur 0`).
- Speaker framing under a board: `split` cy **920** (s 1.0) so the head sits just under the seam; cy 820 left too much empty space above the head (user, 2026-12-11).
- **At least 2 boards full screen** (user, 2026-12-11): the whole frame is the whiteboard, speaker hidden, voice continues. Use for the key concept reveal (the 3-figure trio) and a conversation scene. Props: `full: true, scale: 1.1, top: 230` -> visible canvas x 229-1211 (lay content out in x 240-1200, centred on 720), y 0-980 = screen 230-1310, caption sits under it at `capBottom`. Slides down full height, cuts out.
- **At least 2 quick zoom-ins on the speaker**, only when no board is on screen (user, 2026-12-11): split the shot at the key word and add a shot with framing `zoom` (`full: s 1.25, cx 540, cy 850`; 1.4 was too strong) and `pan: 0.35` (eased push-in), held to the next cut; set `blur: 0.05` so the push has almost no motion blur. Good spots: the strongest claim and the last line.
- Speaker full frame for the hook, the strongest claims and the last line; boards on every line that explains something (~75% of the runtime was boards on the first video).
- Keep feet at canvas y <= 845 and bottom labels at y <= 790: lower, the white caption box covers the shoes.
- Bubbles must not hit the top labels: put them on the free side (`side`), check the finished frame.
- Captions: white box, black Lato 900, orange keywords; they ride in with the board (`capBottomPanel 985`).

## 4b. Music (user, 2026-12-11)
- BGM for every explainer video: `projects/Explainer Shorts/sub_clair-upbeat.mp3` (2:18, upbeat) at **-32 dB** = `music.volume 0.0251` (10^(-32/20)), fade in 0.5 s / out 0.2 s. Not the ads BGM.
- In props: `'music': {'src': 'projects/Explainer Shorts/sub_clair-upbeat.mp3', 'volume': 0.0251, 'fadeIn': 0.5, 'fadeOut': 0.2}`. If the user later changes the level on the editor timeline, their value wins: render exactly what is set.

## 5. Pipeline
1. Intake (long-form-whiteboard-animation Part 1) -> `work/brief.md`. Ask: captions, call to action, B-roll (BGM is fixed, see 4b).
2. HDR -> SDR (`tools/hdr_to_sdr.py`), short-window transcripts of every piece of the user's cut, CTC word times (`ctc_windows.py`), cut source (`make_source.py`), re-transcribe the cut. Template scripts: `projects/Ads/Perfect Product Building Trap/work/`.
   - Watch the piece ends: padding to silence can grab the start of a doubled word in the next take ("they", "the", "find"); pin those ends at the user's cut point.
   - CTC can lose a word at a window edge (time far past the piece end); add it back by hand from the audio energy.
3. Captions (`captions.py`) + before/after table in chat.
4. Plan table (`work/plan.md`), then build (`build_ad.py` -> `testimonial.json`).
5. Storyboard: `storyboard.py --props work/testimonial.json --comp Testimonial --every 1.5`, plus the finished frame of every scene (`--name whiteboard_scenes`), a slide-in frame-by-frame sheet, and a full-size close-up of the figures' faces and hands. Self-check: no blank board for the first second (an element starting on the board's first frame is pre-drawn; on a back-to-back board start the first figure ON the board start), every label finished before the cut, shoes not under the caption.
6. Preview, then final (ads skill render settings) only after approval.

## 6. Standalone HTML scene (only if asked)
The same characters can be delivered as a single-file HTML/CSS/JS scene (16:9 1280x720 stage centred for screen recording, CSS keyframes, stroke-dashoffset draw-on, spring pop-ins, a floating toolbar with Play/Pause, Restart, Speed 1x/1.5x, Scene selector and a hide toggle). Default is to animate inside the video itself, so nothing has to be screen-recorded.
