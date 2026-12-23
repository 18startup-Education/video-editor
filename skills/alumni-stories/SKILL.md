---
name: alumni-stories
description: Edit an 18startup "Alumni Stories" clip - ONE person talking to camera about another person (an alumnus/founder) - into a 9:16 Instagram reel. Same pipeline as the testimonials skill, but with BLACKBOARD animation (pitch-black #000000 background, thin white hand-drawn lines, a slender male character, orange #F37335 only on the focal point), the user's B-roll full frame on black with slightly rounded corners, a name card for the alumnus, the company logo on every mention, auto captions with automatic spelling review, the 18» logo top-right, BGM, a storyboard before any render, and an optional short version. Use for any projects/Alumni Stories/<name> video.
---

# Alumni Stories (9:16 reel, one speaker, blackboard animation)

Created 2026-11-27 from the user's brief on `projects/Alumni Stories/Vishnu`, updated with every round of feedback on that video (storyboards 1-5, previews 1-3, two finals, 2026-11-30). It is the `testimonials` skill adapted for one speaker: read that skill too and follow it wherever this file says nothing. `long-form-whiteboard-animation` still gives the intake, cut rules, caption review, storyboard gate, brand, transition and SFX whitelists. Where they differ, THIS skill wins for Alumni Stories.

Reference build: `projects/Alumni Stories/Vishnu/work/` - `make_source.py` (cut + colour conversion), word times from `tools/transcribe.py` (online; `align_ctc.py` only as the offline fallback), `build_alumni.py` (captions, review, boards, B-roll -> `alumni.json`), `alumni_short.json` (short version), `tools/transcribe.py --start --end` (short-window re-listening, online; `win_stt.py` only as the offline fallback). Remotion: composition `AlumniStory` (`remotion/src/AlumniStory.tsx`) + blackboard art `remotion/src/wb/Blackboard.tsx`.

## 1. What the video is
- **One person talking to the camera, describing another person** (the alumnus: who they are, what they built, how they grew in the programme, what they achieved). NOT a two-person chat: no podcast camera, no speaker turns, no left/right slides.
- Camera: the single speaker full frame 9:16. Alternate a wide (`s 1.0`) and a slightly closer (`s ~1.14`) framing on each editor join to hide the jump cuts (zoom-in only, never a zoom-out right before a cut).

## 2. Colour (learned the hard way on Vishnu - follow exactly)
- iPhone footage is HLG HDR (`color_transfer=arib-std-b67`, primaries bt2020) and stored rotated (-90; ffmpeg auto-rotates).
- Convert speaker AND every iPhone B-roll clip with the standard colour-managed chain, and end it with `setparams` so the HLG tags do not stay on the frames:
  `zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p,...,setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709`.
  The `-color_*` output flags alone are NOT enough: ffmpeg copies the HLG tags from the frames and Chrome/Remotion then converts the colours a second time (much too saturated).
- **No grade on top.** The user's final word: "maintain the colour grade of the video source itself, no addition no subtraction". What went wrong on the way: +12 % saturation and +6 % contrast = "too saturated"; contrast-only was also rejected; a plain re-tag WITHOUT the conversion looked flat and grey = "messed up".
- Verify colour on a still of the actual Remotion render (not a Python simulation) against the converted source at the same moment (mean RGB of a skin/shirt crop should match within 1-2).

## 3. Cut
- **Speech to text and word times run online (ElevenLabs Scribe), not on this PC** (user, Dec 2026). `python tools/transcribe.py <file> --out <dir> [--start S --end E]` gives words with start/end times in about 2 s, with no graphics card, processor or memory used here. Use it for the full transcript, for every short-window re-listen (`--start/--end`, no need to cut a file first) and for caption word times. Its times matched the local CTC alignment within 0.04 s (median; none over 0.15 s on 2-day-13-#1), so do NOT run `align_ctc.py` / `ctc_windows.py` / `win_stt.py` (CPU) or whisper-cli (graphics card) any more. Fall back to them only when Scribe fails (no internet, no credits), and say so in chat.
- **Cut source on Lambda (RULE).** Build the cut source with `tools/cut_source.py` (AWS Lambda, composition `CutSource`), never a hand-written ffmpeg trim/concat + libx264 encode on this PC: in `make_source.py` call `sys.path.insert(0, r'D:/Editing/tools'); from cut_source import build; build('sdr.mp4', segs, 'source_30cfr.mp4', fps=FPS)` (segs = frame-snapped `{'from','to'}` seconds; keep writing `cut.json` / `words_out.json` yourself). It falls back to the graphics card (NVENC) by itself if the cloud fails; say so in chat if it prints that. The render guard refuses the old local encode.
- The user's Content Studio editor cut (`work/edit.json` segments) is the starting point. Transcribe EVERY piece and ALSO the dropped stretches in short (<= 4-8 s) windows (`tools/transcribe.py --start --end`, online); full-file Whisper looped on this footage ("Fly it is a platform..." x50).
- **The editor cut can drop a phrase the user wants** (Vishnu: "in a way that they understand what they were building"). When asked to bring a line back: find every retake in the dropped stretch, take the candidates' word times from Scribe, splice the cleanest pieces at real silences (`silencedetect -38 dB`), re-listen across the joins, and tell the user if the exact words they quoted were never said in one take (caption = what is actually said). Keep the user's `edit.json` untouched; apply changes as overrides in `make_source.py`.
- **User trims from the Video Editor** ("cut 0:44.07-0:44.23 on the timeline"): snap to whole frames (say so if it differs from their number, e.g. 0.69 s -> 0.667 s so the first word is not clipped), remove it in `make_source.py`, then move EVERYTHING after it by the same amount (boards, B-roll, element times, captions re-aligned from the new audio, shots from `cut.json`), regenerate the BGM to the new length with the same fades, and re-listen across the cut.

## 4. Blackboard animation (replaces the whiteboard for this skill)
Reference image: `projects/Alumni Stories/Vishnu/work/attachments/Black Board Animation.png`. The user's style prompt, to follow exactly:
- **Colours**: pure pitch-black `#000000`, clean stark white lines `#FFFFFF`, vibrant orange `#F37335` ONLY on the key focal point, active screen or important action. No other colours, no yellow swashes.
- **Art style**: thin, consistent, slightly organic lines (minimalist indie 2D, subtle hand-drawn wobble: a turbulence displacement that "boils" at ~6 fps). Simple geometric objects, lots of empty black space, slender characters with minimal faces.
- **The character is MALE** (user: the hooded reference figure "looks like a female"): short hair, square jaw, short beard, broad shoulders, shirt with a small V collar, no hood. Poses in `Blackboard.tsx`: stand, look, tap, point, sad (head drops), cheer (both arms up), walk (with `walkTo`).
- **Motion**: smooth looping idle (breathing, slight sway, slow pulse on the orange element) + crisp actions on the spoken words. Write each scene in the plan in the prompt format: what the character does + what glows orange.
- Text: Lato, white; the key word may be orange. 1-4 words, phone-readable (canvas 76-124). A company name on a board = its logo in white with the brand accent kept (Flyett: white wordmark, orange dot), not typed text.
- Layout: board in the TOP half (seam y 960, `boardScale 0.75`, `boardTop 225`), jump cut in/out, speaker in the bottom half (`split` framing `s 1.0, cy ~900` so the head is not cut at the seam). **While a board is in, captions sit on the seam (`capBottomBoard 920`)** - at the normal height they covered the speaker's face.
- Every element finishes >= 0.3 s before the board cuts out (builder audit).
- 3-4 boards in a ~60-70 s reel. Approved on Vishnu: product (character taps a glowing orange tablet on a pedestal; clock, "45 min" struck through, arrow, "90 sec" in orange); setback (head drops while rows of orange crosses fill the board, "Hundreds of rejections", "since 2023"); turning point (walks along a line, "January 2026" + "18startup" in orange, old path crossed out, new orange arrow curves up); result (cheers, orange arrow rises, "July 2026") followed by the real funding photo.

## 5. B-roll (the user's files, e.g. `raw/Brolls`)
- **Full frame on black with slightly rounded corners** (user: "very importantly"): frame width minus ~32 px margin each side, radius ~28 px, on `#000000`. Never a small tile, never inside the blackboard. Captions and the logo stay on top.
- Videos muted, pre-scaled with ffmpeg to the box size (1016 x 1856, crf 14, `-an`, same colour chain as section 2). Photos (HEIC -> convert with ffmpeg; jfif/png fine) pre-cropped to the box with PIL; slow eased zoom 3-4 %.
- Words-matched placement, all used on Vishnu:
  - **Introducing the alumnus** -> their photo with a name card on a dark fade at the bottom: name (Lato 900, white) + role in orange, exactly as the user writes it ("Sai Vishnu" / "Cofounder & CTO - Flyett").
  - **Company name** -> the company logo, every time it is named (logo card as B-roll, or the white logo as the board heading).
  - **Working with customers / communicating** -> the alumnus's own clips (Vishnu 1/2.MOV).
  - **Mentor names** -> each mentor's session clip on their name (prakash.MOV, pranav.MOV), hard cut between them.
  - **Money raised** -> the user's funding photo with "₹X crore raised" in orange on the card.
  - **"Proud of"** -> a group photo.
- The user removed the website screenshot: prefer real photos/clips of the people; use a screenshot only if asked.
- Ask for missing B-roll by name (the alumnus's photo, a funding photo, clips of the alumnus) - the user adds files to `raw/Brolls` during review; check the folder again each round.
- **No flicker (learned on preview 3)**: (1) B-roll visibility and its video `Sequence` must use the SAME frame rounding (`f0 = round(start*fps)`, `f1 = round(end*fps)`, visible while `f0 <= frame < f1`) - a mismatch left a one-frame black box; (2) a B-roll that starts where another B-roll or a board ends gets `fadeIn: 0` (hard cut) - a dissolve let the speaker flash through. Make every video clip at least as long as its slot. After each render, scan every frame for black frames and one-frame flashes (mean-luma + frame-difference check) and list only the planned cuts.

## 6. Captions (auto captions + auto correction)
- Look as in testimonials: black rounded box, white Lato 900 (~64 px), keywords yellow `#FFE066`, inside the Instagram safe zone (box bottom y 1430; on boards see section 4).
- **One line only**: max ~22-24 characters per cue; split longer cues ("in a way that they understand" wrapped to two lines -> "in a way that" / "they understand").
- Auto captions: windowed Scribe transcripts (online) -> correct by meaning (names from the B-roll file names / logos: "Flyett" not "Fly It"; "18startup") -> word times from Scribe (`align_ctc.py` only as the offline fallback). Never split a name across cues.
- Auto correction in chat right after building: pyspellchecker over every word + `| # | Before (speech-to-text) | After (caption) | Change | Note |` (only real changes), and save `out/<name>.srt`.
- Drop small fillers and stutters from the captions only ("in a way," was dropped once; restore it if the user asks for the line).

## 7. Safe zone, logo, music
- Instagram safe zone: top 220, bottom 450, sides 35 px; send `out/insta_safe_zone_check.jpg` with the first storyboard.
- **Logo**: orange "18»" icon (`assets/brand/18 no BG.png` cropped to its ink, 150 x 85 px, no background), top-right, 30 px from top and right, on every frame.
- **BGM**: the track the user gives for this video (Vishnu: `work/attachments/BGM.mp3` at **-15 dB**, user's choice), trimmed to the video, 0.5 s fade in, 2 s fade out, voice untouched. Measure music vs voice (ebur128) and tell the user the gap (at -15 dB this track sat only ~2.5 LU under the voice). Regenerate the trimmed BGM whenever the length changes.

## 8. Review and delivery
1. Intake (long-form-whiteboard-animation Step 0) -> `work/brief.md`: alumnus name + role spelling, company name, speaker, BGM + level, B-roll files, short version wanted?
2. Source (sections 2-3), transcribe online (word times included), captions + automatic review in chat.
3. Plan (two-column table: seconds | what appears) -> `work/plan.md`, boards written in the prompt format.
4. Storyboard from stills (`tools/storyboard.py "<project>" --props work/alumni.json --comp AlumniStory --every 2 --cols 6 --thumb 640`) + `blackboard_scenes.jpg` (finished boards), `broll_fullframe.jpg` (every B-roll), and for any fix a close-up sheet of that spot. Regenerate the storyboard after every visual change; the user asks for it.
5. Preview: stage the files (`render.stage_public(props)`), `npx remotion render src/index.ts AlumniStory <out> --props=<json> --scale=1 --crf=18 --concurrency=4 --offthreadvideo-cache-size-in-bytes=2000000000`. QA: mpdecimate vs source, black/flash scan, length, loudness (preview ~-25.5 LUFS, peak ~-7.5). Delete the previous preview. Files over 30 MB are desktop-only (say so).
6. Small fixes after the storyboard is approved (flicker, trims, B-roll swaps): fix, show a close-up sheet, render the next preview directly.
7. **Final** after approval: HQ render (`--crf=14 --x264-preset=slow --jpeg-quality=100`, same concurrency). **Check its loudness against the preview**: on Vishnu the Video Editor had changed `AlumniStory.tsx` audio (voice volume / amplification) and the final came out +8 dB and clipping (peak +0.1 dBFS). Fix by re-muxing the audio with ffmpeg: source audio + trimmed BGM, `amix=inputs=2:normalize=0`, video stream copied. Final level must match the preview.
8. **Short version** (user: "another version that ends at this line"): cut after the chosen line's last word and before the next word (Scribe word times + silencedetect), fade the voice out over ~0.12 s just before the next word, hold the last B-roll to the end (~0.8 s), separate BGM trim with a 1.7 s fade out, captions cut to that line, its own `.srt`. Props copy `alumni_short.json`, source `source_short.mp4`. Names: `<Name>.mp4` and `<Name> - ends at <line>.mp4`.
9. When the video is done: keep only the finals and their `.srt` files in `out/`; delete previews and storyboard sheets.

## 9. Building blocks
- `AlumniStory` props: `src`, `srcW/srcH`, `framings` {w, c: {full, split}}, `shots` (from `cut.json` joins), `boards` [{start, end, scene: {els}}], `boardFraming`, `brolls` [{start, end, src, kind: video|photo, boxH, boxTop?, zoom, fadeIn, label?: {at, lines: [{text, size, color, weight}]}}], `captions`, `capBottom 490`, `capBottomBoard 920`, `logo`, `music`, `seam 960`, `boardScale 0.75`, `boardTop 225`, `margin 32`, `radius 28`.
- Blackboard elements: `text`, `person` (pose, from, poseAt, flip, walkTo/walkDur), `pedestal` (glowAt, tapAt), `clock` (spin), `arrow` (from, to, bend, color), `cross`, `xgrid`, `path` (dash, width), `coin`, `image` (e.g. white company logo).
- Skills live in `skills/` in the editing folder. After changing one, rebuild `Skills.docx` and tell the user to commit the change to git, so the other editors get it.
