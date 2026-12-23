---
name: long-form-whiteboard-animation
description: "Long form whiteboard animation - the one skill for every video edit in the editing folder (talking-head, promo, long-form 16:9 or 9:16 Shorts) with Remotion, FFmpeg and the Video-Studio tools: intake, raw cut, plan, storyboard first, preview, final; 18startup brand, white elements, colour grade, Lato font, B-roll tiles, transitions and SFX whitelists, hand-drawn whiteboard motion graphics, testimonial cards, countdown version. Use for ANY edit in the editing folder, and when the user says: edit with my-style, use the 18startup brand, white elements / white style, use the 18s canvas color grade, raw cut, storyboard, B-roll, whiteboard scenes or motion graphics."
---

# Long form whiteboard animation

One merged skill (2026-11-20) built from the skills used across every edit so far: talking-head-editor, raw-cut, storyboard, 18startup-brand, white-elements, 18s-canvas-color-grade, broll-transitions-sfx, 18startup-motion-graphics and my-style. Unused skills stay separate: `telugu-captions` (Telugu videos), `resolve-handoff` (DaVinci Resolve export) and the official `remotion-*` skills.

## How to use this file
- Start every edit at Part 1 (intake, then the pipeline). Load the other parts when the step needs them: B-roll, transitions and SFX in Part 7; whiteboard scenes in Part 8; brand and colours in Parts 4-6.
- **Newer rules win over older ones.** These conflicts are already settled:
  - **Font:** Lato only, everywhere, including whiteboard text. Part 8 still mentions Patrick Hand, and older `Whiteboard.tsx` uses it, but the latest approved videos are all Lato.
  - **B-roll:** small supporting tiles on the whiteboard, never full frame, always muted (Part 1, "Learned on Video for Workshop"). Part 7's full-frame and letterbox notes are older.
  - **Order:** storyboard from stills first, then the preview render (Part 1 pipeline, Part 3).
  - **my-style (Part 9)** is used only when the user asks for it. Its colours, captions and transitions are overridden by Parts 4-7.

## Contents
- Part 1 - Editing workflow (intake, pipeline, rules, per-video learnings)
- Part 2 - Raw cut
- Part 3 - Storyboard before any render or export
- Part 4 - 18startup brand
- Part 5 - White elements style
- Part 6 - 18s Canvas colour grade
- Part 7 - Font, B-roll, transitions, SFX
- Part 8 - Whiteboard motion graphics
- Part 9 - my-style (Ankur Warikoo reference style, only when asked)

---

## Part 1 - Editing workflow (intake, pipeline, rules, per-video learnings)

### talking-head-editor

Workspace: the editing folder, the root of the video-editor repo (tools/, remotion/, styles/, assets/, projects/<name>/raw|work|out). Python: plain `python` on PATH.

#### Step 0 - Intake (ask BEFORE touching any footage)
Ask in one round (AskUserQuestion, max 4 questions per call). Skip anything the user already answered or memory already settles; for the rest, state your default and proceed if unanswered.
Always ask:
1. **Cleanup** - are pauses, fillers, false starts and retakes already removed (I only verify), or should I cut them (Part 2 (raw-cut))?
2. **Colour grade** - already graded (leave untouched), or should I grade it? If me: the approved Part 6 (18s-canvas-color-grade), the Part 9 (my-style) base, or a new look (before/after still for approval).
3. **Subtitles / captions** - should I generate subtitles or captions for this video, or not? Exception: animated kids' stories in the paper-animation style never get captions burned into the video, even when the answer is "yes, burned in"; at most a separate .srt file is delivered beside the video (the user removed burned-in captions from a paper-animation story after its first storyboard).
Ask when relevant:
4. **Format and length** - 9:16 Short, 16:9 long-form or both; target duration (default 1080p mp4).
5. **Language and script** - English, Telugu or Tenglish; is there a script for caption text?
6. **Style** - Part 9 (my-style), 18startup brand, or other; logo bug, lower third (name + role), intro/outro slides.
7. **Audio** - original voice untouched (default), 1.1x speed, music on/off and which track.
8. **B-roll** - none, sparse or heavy; stock via API or the user's own clips; any must-use screenshots or footage.
9. **Transitions and SFX** - which of the allowed ones (fade to black/white, dissolve, film glare; swish, swoosh, woosh, pop, slide), minimal (default) or more.
10. **References** - a link or earlier video to match; anything to avoid; where it will be posted.
Save the answers to `projects/<name>/work/brief.md` and reuse them on re-edits.

#### Pipeline
1. **Analyze** - `tools/analyze.py <raw>`; if `hdr: true`, run `tools/hdr_to_sdr.py` FIRST. Run the HDR conversion and the transcription (`tools/transcribe.py`, online) at the same time (two background commands), not one after the other.
2. **Cut** - apply the Part 2 (raw-cut) (transcribe -> cut), only if the intake says the cleanup is not done.
3. **Plan** - write a graphics plan per spoken line with timestamps (titles, highlights, cards, screenshots, B-roll, transitions, SFX, zooms). Always present it as a two-column table: left column = time in seconds (e.g. `24-30 s`), right column = explanation of what appears and on which words; no other columns. Use the same table in `work/plan.md` and in chat. Show it and wait for approval. B-roll, transitions and SFX follow the Part 7 (broll-transitions-sfx).
4. **3 style frames** - render stills (`tools/render.py <name> --mode stills`) and get approval before the full render.
5. **Storyboard FIRST** - load the Part 3 (storyboard): one frame every 5 s rendered as stills straight from the composition (no video render), tiled into one big sheet, send it, wait for approval. Never start a full render before the storyboard is approved (the user stopped a preview render that skipped this).
6. **Preview + QA** - `tools/render.py <name> --mode preview` only after the storyboard is approved; check smoothness (mpdecimate vs source), length and audio, then send it.
7. **Final** - export (1080p mp4 unless told otherwise) only after the preview is approved.

#### Rules
- **Speech to text and word times run online (ElevenLabs Scribe), not on this PC** (user, Dec 2026). `python tools/transcribe.py <file> --out <dir> [--start S --end E]` gives words with start/end times in about 2 s, with no graphics card, processor or memory used here. Use it for the full transcript, for every short-window re-listen (`--start/--end`, no need to cut a file first) and for caption word times. Its times matched the local CTC alignment within 0.04 s (median; none over 0.15 s on 2-day-13-#1), so do NOT run `align_ctc.py` / `ctc_windows.py` / `win_stt.py` (CPU) or whisper-cli (graphics card) any more. Fall back to them only when Scribe fails (no internet, no credits), and say so in chat.
- **Skills document**: `Skills.docx` in the editing folder (2-column table, Skill | Description) must stay current. Whenever this or any other skill changes (new learnings, new part, new or removed skill), run `node tools\skills_doc\build_skills_doc.js` in the same turn and tell the user. Add a plain-language line to `FRIENDLY` / `PART_SUMMARY` in that script for anything new.
- Text never on the face (use `tools/face_track.py`; captions sit in the lower safe area).
- Platform safe zones for 9:16: top 15% and bottom 20% clear.
- One music track under the voice (~-20 dB, ducked while speaking), from `assets/music`.
- Font: **Lato only** for all text in the video (see Part 7 (broll-transitions-sfx)).
- SFX: only swish, swoosh, woosh, pop, slide; send each file to the user for approval before using it; on graphics and transitions, not on every word.
- Transitions: only fade to black, fade to white, dissolve, film glare. No colourful transitions.
- Convert HDR to SDR first.
- Frame-accurate source before any render: re-encode the source to `work/source_<fps>cfr.mp4` (`-c:v libx264 -crf 12 -g 12 -bf 0 -fps_mode cfr`, audio copied) and point `edit.json` at it. Remotion's OffthreadVideo repeated ~40% of frames from a Filmora h264 export (visible lag). After every render, compare unique frames on a speaker-only stretch: `mpdecimate` count of the render must match the source.
- Do not run `tools/storyboard.py` and `tools/render.py` at the same time (both rebuild `public/`).
- **Renders run in the cloud (AWS Lambda) when `.env`/`.env.local` has the `REMOTION_*` settings** (cloud/AWS-LAMBDA.md), so the laptop stays free: `render.py --mode preview|final` and the editor's Export upload the footage the edit uses to S3 once, render on Lambda and download the MP4 to `out/`. If the cloud render fails it renders on this PC by itself and says so; `--local` forces this PC. Stills and storyboards still render on this PC. **After any change to `remotion/src`** (new composition, new whiteboard art, a style change) run `cd remotion; npm run lambda:site` BEFORE a cloud render, or Lambda renders the old templates (a new composition fails and falls back to this PC). Check it is set up: `node editor-bridge/lambda-render-cli.mjs --check`.
- A re-edit of one section still delivers the FULL video.
- Never invent logos or numbers; use files from `assets/`.
- `projects/<name>/work/edit.json` drives the Remotion composition "Edit" (see `remotion/src/Edit.tsx` for the schema).
- Style: if the user names a style, load that skill (e.g. Part 9 (my-style)).

#### Learned on The Startup Manual (keep doing these)
- Look at what is already in `projects/<name>/` before creating folders or files.
- Grade: if the intake says it is done, never regrade. Reference-matching was rejected twice and undone; if asked again, show one small before/after still and keep the change very subtle.
- Zooms ease in; an opening zoom holds until the next transition covers the frame (no visible zoom-out right before a cut or whiteboard).
- Start sparse: B-roll, SFX and extra cards were all removed by the user. Add only what explains a point.
- Placement for a centred speaker: bottom-centre (caption position, `"side": "bottom"`) or the left side of the frame; never on the face, avoid the right side next to the head.
- Highlighting a list: highlight every item (alternate yellow / orange), not only the first.
- Spacing: logo tight above slide titles; lower third low in the frame (`bottom` ~70 px).
- Commands: "stop" / "wait" = stop the running task and do nothing else; "export now" = export without another storyboard round.
- Files over 30 MB don't reach the user's phone through Remote Control: say the file is desktop-only, or offer a compressed preview copy.

#### Learned on How to build a startup (Nov 2026, keep doing these)
- **Plan format**: the graphics plan is always a two-column table (seconds | explanation), in chat and in `work/plan.md`.
- **Opening** (if the source is sharp; for a blurry webcam/meeting recording see Orientation below: whiteboard opener with the circle): the speaker must be big in the first frames (they build the curiosity). Never open on a full whiteboard with a tiny round PiP. Use the split-screen opener: video starts full-frame on the speaker, a white whiteboard panel slides over the LEFT half with the title wrapped onto 2 lines (yellow / orange swashes, bulb + "?" marks) while the speaker slides to the right half; both slide back by ~4 s. In `edit.json`: `splitIntro: {start, end, lines: [...], at, inDur, outDur, size}` (see `SplitTitle` in `remotion/src/Whiteboard.tsx`). Start the zoom after the split ends.
- **Speaker name + role** go on the split-screen opener panel, written under the title (`splitIntro.sub`), not on a white lower-third card (see "Learned on Program Overview").
- **No list/stat cards beside a centred speaker's face**: white list cards on the left were too close to the face and were replaced. Put lists, checklists, counters and examples in whiteboard scenes; no white cards on speaker shots either: turn those moments into whiteboard scenes (see "Learned on Program Overview").
- **Animate early and often**: no whiteboard in the first ~35 s felt boring. Rhythm that worked: opener (0-4) -> speaker + lower third -> scene -> speaker -> scene -> speaker card -> scene. Roughly half the runtime as whiteboard scenes was approved.
- **Back-to-back whiteboards must not flash the speaker**: the incoming scene gets `fadeIn: 0`, the outgoing scene's `end` overlaps it by ~0.3 s with `fadeOut: 9`, and whiteboards are ordered by start DESCENDING in `edit.json` (later entries render on top), so the old scene dissolves away on white.
- **Icons must match the words**: e.g. a phone with a green check on "no reply" is wrong (use `"blank": true` on the phone).
- **Delivery**: Google Drive "Edited Videos" folder (see memory). The Drive connector refuses files over 10 MB: upload the .srt, tell the user to drag the mp4 in. For phone review over Remote Control make a 720p copy under 30 MB (`-vf scale=1280:720 -b:v 950k -maxrate 1300k -bufsize 2600k -b:a 96k`, ~24 MB for 3 min) and send it with SendUserFile.
- **Shell gotcha**: never run a bare `python -` (Windows store stub hangs); use the full Python path with a heredoc.

#### Learned on Onboarding call (Nov 2026, keep doing these)
- **Cleanup already done** (intake answer): skip Part 2 (raw-cut) and silence removal entirely; still make the frame-accurate CFR source.
- **User screenshots go INSIDE whiteboard scenes**, never as B-roll over the speaker. Read the transcript and put each one on the exact words that mention it. In `edit.json` a whiteboard takes `shots: [{src, x, y, w, h, at, out?, rot?}]` (hand-drawn frame draws on, image eases in; `out` fades it so a second shot can replace it in the same scene). Keep the source aspect ratio when sizing `w`/`h`.
- **Highlights on screenshots = a tight rectangular box on exactly the item named** (`rings: [{x, y, w, h, at, out?, shape: "box"}]`), never a large circle: a big ring on the cohort tab also covered "Workshops" and was rejected. Measure the item's pixel box in the image, scale it by `w / image width` and offset by the shot's x/y, pad ~6-10 px. The ellipse ring (`shape` omitted) is only for round targets such as a score dial.
- **Blur private data in screenshots** (reports, scores, personal details): PIL `GaussianBlur(5)` on a copy in `work/shots/`, pasting back sharp only the element being talked about. Say what stays readable in the plan.
- **Split-screen opener title = exactly the user's words** (e.g. "Welcome to / 18startup"), no added words; set `qmarks: false` when the title is not a question.
- **Screenshots sent during review**: add each one to the whiteboard where its moment is spoken (fade out the previous shot with `out`, then bring in the new one).
- **Bottom cards**: superseded on Program Overview. No white cards above the captions; use whiteboard scenes.
- **Final export = its own HQ render** (replaced on Understanding Investors): never rename the preview to the final. Render the final at 1080p in the cloud with `node editor-bridge/lambda-render-cli.mjs Edit <edit.json> <out> --scale=1 --crf=14 --x264-preset=slow --jpeg-quality=100` (exit 1 = cloud failed: rerun the same flags with `npx remotion render src/index.ts Edit <out> --props=<edit.json> ...` on this PC) (`render.py --mode final` renders 4K, scale 2), then audio_polish, re-check resolution, mpdecimate count and peak, copy the captions .srt beside it, then delete the previews and storyboard sheets. The user asked "did you export HD quality?" after a preview-settings final (CRF 18) and had it re-rendered.

#### Learned on Orientation (Nov 2026, keep doing these)
- **Caption order (always, two steps)**: 1) generate the .srt file FIRST and send it; 2) THEN show the comparison table `| # | Before (speech-to-text) | After (caption) | Change | Note |` in chat. Never the table without the .srt, never the table first.
- **Captions = a real .srt** (numbered cues, `00:00:00,000 --> ...` times on the FINAL 1.1x timeline, one line per cue), never a .txt script. The user approves the .srt for spelling BEFORE any graphics are built.
- **Right after writing the .srt, unasked**: run a spelling check (`pyspellchecker` over every caption word; list the unknown words and say which are intended names/terms) AND show IN CHAT (not just as a file) a per-cue before/after table: `| # | Before (speech-to-text) | After (caption) | Change | Note |` (keep Change and Note), each Before/After cell = the srt time line (`00:05:15,580 --> 00:05:17,200`, times of the srt the user is checking, usually the raw 1.0x one) + `<br>` + that cue text; only cues that changed (template: `projects/Orientation/work/caption_review.py` -> `work/caption_review.md`). Flag unsure words in the Note column with the time to listen at.
- **Caption timing = Scribe word times (online) or CTC forced alignment, never Whisper word times**: Whisper's word times were off by ~0.25 s (41% of words > 0.3 s) and the user caught it. Run `projects/Orientation/work/align_ctc.py` (torchaudio wav2vec2 base 960h, CPU, ~2 min for 9 min) on the corrected script: 99% of word starts land on speech. Snapping Whisper times to pauses made it worse. Also send a 1.0x srt (`captions_raw_1x.srt`) when the user checks against the raw file.
- **Disk**: every Remotion still/render copies the whole source video into `%TEMP%\remotion-v*-assets*` and never deletes it; on Orientation 1,037 copies (816 MB each) filled C: and renders failed with ENOSPC. `render.py`, `storyboard.py` and `style_frames.py` now call `common.clean_remotion_temp()`; check `df -h /c` before long renders.
emotion-v*-assets*` and never deletes it; on Orientation 1,037 copies (816 MB each) filled C: and renders failed with ENOSPC. `render.py`, `storyboard.py` and `style_frames.py` now call `common.clean_remotion_temp()`; check `df -h /c` before long renders.
- **Whisper drifts on long runs**: it looped the last sentence 8 times and doubled words. Verify doubtful spots and the ending with short (<= 6 s) window transcripts and use those as the reference.
- **Blurry source -> whiteboard opener**: the user won't risk showing a low-quality recording full frame. Open on a whiteboard scene (title, programme name, speaker name + role written on, a drawn figure) with the speaker circle bottom-right from frame 0, like the rest of the video. No `splitIntro`, no full-frame zoom, no lower third.
- **Animations finish before the cut, always**: when the dialogue ends a scene early, start the element earlier so it is fully drawn ~0.4 s before the scene fades; never let the cut land mid-write or mid-draw (it reads as a hard cut). `build_edit.py` has a timing audit that pulls late elements earlier and prints them; then render each scene's last frame (fade start - 0.04 s) into one sheet and check every element is complete.
- **Speaker circle must have no black gap**: meeting recordings have black edge rows/columns (Orientation: top ~5 rows, right edge from x=1900) and a burned-in name tag; the circle magnified the top strip into a visible black band. Measure the clean area and the name-tag box on a source frame, then pick `pipScale/pipCx/pipCy` so the whole circle (radius 220/scale in source px) stays inside the clean picture and clear of the name. Also scan the whole source for frames where the call switches to another participant's tile and hold a good frame over them (`pipHolds: [[from, to, holdAt]]`).
- **"Whiteboard only" means**: back-to-back whiteboard scenes with the round speaker circle constant to the end; the speaker never returns full-frame. Keep scene drawings out of the bottom-right circle area.

#### Learned on Video for Workshop (Nov 2026, keep doing these)
Promo of VO + BGM over black with testimonial clips; the whole video was built as whiteboard scenes in a separate Remotion composition (`remotion/src/Promo.tsx`, composition "Promo", driven by `projects/<name>/work/promo.json` from `work/build_promo.py` + `work/scenes.py`; render with `work/render_promo.py`, storyboard with `work/storyboard_promo.py`). Reuse it for any VO-plus-clips promo.
- **Locked timeline**: when the user says the duration must not change and clips must not be cut, replaced or swapped, keep source time = output time and only lay graphics over it. Detach the audio (`work/audio.wav`) and put it back untouched. Find testimonial windows with `blackdetect` + scene cuts on the crop box (`cropdetect` gives the box), and check the user's start times against them.
- **Testimonial card**: the 9:16 crop in a hand-drawn frame on the left (h 810), with Name (Lato 900) / pin + City / Cohort (yellow swash) writing on at the right. Testimonial-to-testimonial = hard cut with the frame kept, card swapped. Names exactly as the user writes them; confirm doubtful spellings (file names differed).
- **B-roll = small supporting tiles, never full frame** (see memory): narrative words written on the board + framed, slightly rotated tiles appearing on their words. A scene can hold several small photos, one 16:9 video, or two 9:16 videos side by side. B-roll always muted (`-an` on transcode + `muted`).
- **Tiles never vanish before the scene ends**: if a clip is shorter than its slot, slow it (`playbackRate` 0.85-0.99, computed in the builder) or hand off to another tile in the same spot. A tile fading out on a half-empty board was flagged as awkward.
- **B-roll must match the words**: teaching / addressing-a-crowd shots on learning lines, community photos on community lines. Irrelevant picks (board-game table, random table photo) were swapped out.
- **Raw event footage that is inside the raw** (not B-roll) goes in one big whiteboard frame, ~80% of the screen (1536x864), never full-bleed.
- **Every spoken idea in a text scene gets written**: list every point the VO makes (a missed "you don't have to learn the hard way" was flagged).
- **Text-only openers get drawn elements** (rocket, bulb, person + heart from `wb/Illustrations`) relevant to each line.
- **Brand moment** ("that's why 18startup exists"): a real group photo framed beside the logo, not the logo alone. Tagline: "Doing is Everything." (capital E).
- **Sharpness**: Chrome downscaling video inside Remotion softens it (608 -> 456 px testimonials looked blurry; `--jpeg-quality` alone did not help). Pre-scale crops to the exact display size with ffmpeg (`scale=W:H:flags=lanczos,unsharp=5:5:0.35`, crf 10) and draw them 1:1. Render finals with `--crf=14 --x264-preset=slow --jpeg-quality=100`. Phone copies under 30 MB are always soft; say so, and have the user judge on the 1080p file.
- **Pre-session countdown version**: a second export with a timer counting down the video's remaining time (`timer: {label}` in the props). Approved style: bottom-left at `left 36, bottom 30`, faint pill (`rgba(23,23,23,0.07)`), orange clock icon whose hand moves, "Session is starting in" (27 px) above the time (44 px). Send one frame and wait for a go-ahead before exporting.
- **Don't move other elements unasked**: when an overlay collides with something, point it out and ask. My unasked shrink of the big frames for the timer was undone.

#### Learned on Program Overview (Nov 2026, keep doing these)
- **No white cards above the captions, ever**: no white bottom/question cards (`cards` with `side: "bottom"`) and no white lower-third card (`lowerThirds`) on speaker shots. The user asked to remove them all and turn each one into a whiteboard animation. A full-frame speaker stretch that needs a caption-like label becomes a whiteboard scene (with the speaker circle) that writes the same words on with drawings: the question, the answer, the list. Keep the speaker full frame only in the opener, with no cards.
- **Name + role go on the opener whiteboard**: `splitIntro.sub: [{text: name, at, size: 50}, {text: role, at, size: 36, color: "grey"}]` writes them under the title on the split panel. Hold the split panel until the name has been read (~11 s), then slide back to the speaker.
- **Meet recordings**: Google Meet mp4s carry a speaker-labelled transcript as a subtitle stream (`ffmpeg -i raw.mp4 -map 0:s:0 out.srt`), which is useful to find where each talk starts and to cross-check Whisper. One raw file can hold two talks; build the one that the deck and the user's editor cut cover, and say so.
- **Cut source on Lambda (RULE).** Build the cut source with `tools/cut_source.py` (AWS Lambda, composition `CutSource`), never a hand-written ffmpeg trim/concat + libx264 encode on this PC: in `make_source.py` call `sys.path.insert(0, r'D:/Editing/tools'); from cut_source import build; build('sdr.mp4', segs, 'source_30cfr.mp4', fps=FPS)` (segs = frame-snapped `{'from','to'}` seconds; keep writing `cut.json` / `words_out.json` yourself). It falls back to the graphics card (NVENC) by itself if the cloud fails; say so in chat if it prints that. The render guard refuses the old local encode.
- **Content Studio editor cut**: when `work/edit.json` already holds the user's `segments`, that is their cleanup. Rebuild the frame-accurate source from it (frame-snapped pieces + sample-exact audio, built on Lambda by `tools/cut_source.py` from `work/make_source.py`; ffmpeg's `select` expression is too long for 300 pieces) and check every join for a clipped word (edge energy plus short-window transcripts). On Program Overview, "10 **group** sessions" had been cut out.
- **Whisper on GPU** (offline fallback only): `tools/whisper-cuda/Release/whisper-cli.exe` runs 16 min in ~2 min. CPU `transcribe.py` timed out after 20 min.
- **Storyboard sheets**: `tools/storyboard.py` now tiles with PIL and splits long videos into numbered sheets (`--per-sheet 52` gives `storyboard_1..4.jpg` for 16 min); `--tile-only` re-tiles existing frames.

#### Learned on Understanding Investors (Nov 2026, keep doing these)
- **Check speech-to-text against the meaning before using a word anywhere**: Whisper heard "F1 racer" as "fundraiser" inside the driving analogy, and the wrong word went into both the caption and the whiteboard label. Doubtful words in an analogy, a name or a key term: re-listen with a short-window transcript and make sure the sentence makes sense.
- **Never split a name or multi-word term across caption cues** ("Andy" / "Bechtolsheim" was flagged). Move the whole name into one cue, splitting at the word's CTC start time.
- **Captions may drop small fillers** that make a line awkward (the user removed "but" from "I couldn't write it, but other people could").
- **Speaker circle framing = not face-only**: the user wanted the speaker slightly high in the circle (small headroom) AND zoomed out to show shoulders and some room. Approved: `pipScale 0.42, pipCx 960, pipCy 545` on a 1080p webcam source (0.5 was too tight).
- **Burned-in name bar blocks a wider circle**: when the bar falls inside the circle only over a plain area (shirt), patch it on a copy of the source with ffmpeg `delogo` (`delogo=x=560:y=972:w=440:h=66`, same CFR encode settings) and point `SRC` at that copy. Check frames from several points in the video for any remaining bar or black edge. New files must be hard-linked into `public/projects/...` (render.py's `stage_public` does it) before `storyboard.js` can render them.
- **Check drawn characters close up while they talk**: the white-haired investor's white beard (`hair: 'white'` in `wb/Illustrations.tsx`) read as a second mouth above the animated one; it was removed. Zoom in on every character's face mid-speech before the preview.
- **Small fixes after storyboard approval = render the preview directly**, no new storyboard (user: "no need of storyboard because everything else looks good"). Send one check frame for framing changes and wait for approval.
- **External clip the speaker plays (e.g. a Jensen Huang interview)**: sync it to the main audio, mute it, split it across the speaker's own cuts so it stays in sync (within ~7 ms), crop to its card and pre-scale to the display size; show it in a large whiteboard frame with labels written on at the right on the words.
- **Pipeline gotchas**: a project name with a slash (`90 day mentroship videos/<name>`) makes `render.py` write to `out/<parent>/<name>_preview.mp4`; move it to `out/` and delete the nested folder. Storyboard stills filled C: (ENOSPC after 149 frames); run `clean_remotion_temp()` and check `df -h /c` first.

---

## Part 2 - Raw cut

### raw-cut rules

1. Transcribe first (`tools/transcribe.py`; Telugu -> telugu-captions skill), then run `tools/cut.py`. `transcribe.py` runs online on ElevenLabs Scribe (ELEVENLABS_API_KEY in `.env.local`), so this PC stays free; short re-listens use `--start/--end` instead of cutting a file first. Use `--engine whisper` (graphics card) only when Scribe fails or there is no key.
2. Tight pauses: keep gaps <= 0.25 s.
3. Remove fillers (um, uh, er...) and false starts.
4. Repeated line -> keep the LATER take, drop the earlier one.
5. No split-second leftovers: drop segments shorter than 0.3 s.
6. Never clip a word: cut only at real silence, with ~60 ms padding.
7. Apply 1.1x speed LAST (audio-polish `--speed 1.1`), after cutting and captions timing.
8. Voice ends at -14 LUFS (`tools/audio_polish.py`).

---

## Part 3 - Storyboard before any render or export

### Storyboard before export (hard rule)
Never run the final export until the user has seen and approved the storyboard of the exact cut being exported.

1. Run `python tools\storyboard.py "<name>"` (no full render needed). It bundles once, renders a still from `edit.json` every 5 s (0:00, 0:05, 0:10 ...), and tiles them into `projects/<name>/out/storyboard.jpg` in the user's approved layout: **white sheet, 4 thumbnails per row, each with a thin black border and its m:ss timestamp underneath** (options `--every`, `--cols`, `--thumb`). For long videos (over about 3 minutes) split into numbered sheets.
2. In the caption, list any B-roll or graphic that falls between the 5 s frames, so nothing is hidden from review.
2b. Animated scenes (whiteboards, write-on text) often land mid-draw on the 5 s grid (e.g. "Custom" instead of "Customers"). Also send a "finished frames" sheet: `python tools\storyboard.py "<name>" --times "<end of each scene - 0.5 s>" --cols 3 --thumb 620 --name whiteboard_scenes`, and say in the caption which 5 s frames are mid-animation.
3. Check the sheet yourself first (Read it): text on the face, captions out of the safe area, black or frozen frames, wrong B-roll, missing logo bug. Fix before sending.
4. Send it with `SendUserFile` (display `render`) and a short caption, then wait. Do not export until the user says to.
5. If they give timestamps, fix those spots, re-render the preview and send a new storyboard. Delete old storyboard sheets when the video is done (along with old previews).

#### Learned on How to build a startup (Nov 2026)
- Send the storyboard WITHOUT being asked: right after the style frames (in the same turn), and again after every round of changes. The user asked "where is the storyboard" when it was missing.
- Always send the finished-frames sheet alongside it (each scene fully built), and for any transition or opener add a frame-by-frame sheet of it (e.g. `--times "0,0.4,0.8,1.5,2.4,3.3,3.7,4.1,5" --cols 3 --thumb 800 --name opening_transition`).
- Self-check before sending, in addition to step 3: labels overlapping each other, write-ons cut off at a scene's end, a blank first frame, the speaker flashing between two back-to-back whiteboards, text cards close to the face, icons that contradict the words.

---

## Part 4 - 18startup brand

### 18startup brand

#### Name spelling (hard rule)
- The brand name is always written **`18startup`** — all lowercase, no space between `18` and `startup`.
- Never render it as `18Startup`, `18 Startup`, or `Eighteen Startup` in captions, cards, titles, lower-thirds, end-cards, thumbnails or any on-screen text.
- When transcriptions spell it `Eighteen Startup`, normalise to `18startup` before writing captions / graphics.
- Logo filenames (`18startup logo.png` etc.) stay as-is; this rule governs rendered text.

#### Colours
- Background: `#FFFFFF`
- Optional background asset: `assets/brand/background.png` (soft pastel gradient: mint top-left, cream centre, peach top-right, white fade at the bottom). Use wherever relevant, e.g. full-screen explainer slides, title cards, end screens.
- Primary highlight: `#F37335` (orange)
- Boxes, cards and UI elements: `#FFF392` (soft yellow)
- Text: `#000000` or `#494949`
- Main headlines and CTA text: `#000000`

#### Design style
- Rounded, modern UI elements; high readability; strong visual hierarchy.
- Clean, minimal, uncluttered layouts; balanced spacing and alignment.
- Highlights used elegantly, never overwhelming.
- Professional startup aesthetic matching the 18startup identity.
- Use the 18startup logos wherever relevant (put files in `assets/brand/`).
- Follow the 18startup website screenshot for colour use, layers, fonts, spacing, sizing and element style (put it in `assets\brand\` too).

#### Combining with my-style
my-style defines layout and pacing (cards, PiP speaker, captions); this skill overrides its colours: cards `#FFF392`, highlight `#F37335`, text black/grey, slide background white or the brand background image.

#### Brand files (assets/brand/)
- `18startup logo.png` - full wordmark on white ("18" orange #F37335, "startup" near-black, orange double chevron).
- `18startup no BG.png` - full wordmark, transparent (use over any slide/background).
- `18 no BG.png` - "18" + chevrons icon only, transparent (corner bug / watermark / end card).
- `18 white BG .png` - icon on white.
- `background.png` - pastel gradient background.
- `Website screenshot.png` - full-page reference (1920x12397).
Never recolour or redraw logos. Use transparent versions on gradients.

#### Website style (read from the screenshot)
- Fonts: headings Lato Bold/SemiBold, very large (~64-72px hero), black; body Lato Regular ~18-20px in #494949 with key phrases bold; card titles Lato Bold ~24px. Lato is the only font in videos (no Poppins, no Inter); see the Part 7 (broll-transitions-sfx).
- Pastel gradient hero/section backgrounds (mint, peach, cream) fading to white; sections can be big rounded-corner panels (radius ~40px).
- Pills/buttons: fully rounded. Primary = solid black with white text, plus a circular orange (#F37335) arrow button attached on the right. Secondary = yellow (#FFF392) pill with orange outline. Rating pill: white capsule with orange stars.
- Floating white nav capsule; logo top-left.
- Cards: white, radius ~20px, very soft shadow, ~32px padding; a pale-orange (#FDE6DC~) circle holding an orange line icon; title then grey body text.
- Stat tiles (bento grid): big black number (500+, 100+, 5000+) with small label; tile fills sky blue (#8AD8FF~), pink (#FFB9DE~), peach (#FFC8A8~), green (#B8F0A0~), yellow (#FFE066~), radius ~20px. Use these sparingly as accents alongside #FFF392.
- Spacing: generous whitespace, centred headings, 3-column card grids with ~36px gaps.
- Person photos in rounded squares with a small orange circular arrow badge.

---

## Part 5 - White elements style

### White elements style
Created for "The Startup Manual" intro (2026-11-10). Same layout and motion as Part 9 (my-style) + Part 4 (18startup-brand); only the element colours change.

- **Element background: plain white `#FFFFFF`** for cards, labels, list cards, stat/def/badge cards and the lower third. In `edit.json` set `"cardBg": "#FFFFFF"` (Edit.tsx reads it; default without it is brand yellow `#FFF392`).
- Text black `#000000` (sub-text `#494949`); accents stay orange `#F37335` (icons, strike lines, lower-third bar, title underline).
- Rounded corners and the soft drop shadow stay; the shadow is what separates white cards from bright backgrounds, so check B-roll frames with light/white areas on the storyboard.
- Font: Lato only. Slides: plain white with the `18startup no BG.png` logo above the title, centred, small gap.
- Question / call-out cards: superseded on Program Overview. No white cards above the captions; write the question in a whiteboard scene instead.
- Everything else (transitions, SFX whitelist and approval, storyboard before export) follows Part 7 (broll-transitions-sfx) and Part 3 (storyboard).

---

## Part 6 - 18s Canvas colour grade

### 18s Canvas colour grade (approved 2026-10-27)

Applied in the Remotion "Edit" composition via `grade` in `projects/<name>/work/edit.json`:

```json
"grade": {
  "contrast": 1.05, "saturate": 1.05, "brightness": 1.0,
  "curve": {"contrast": 0.05, "brightness": 0.01, "highlights": 0.0, "blacks": 0.05, "whites": 0.0}
}
```

- Base (my-style): CSS contrast 1.05, saturate 1.05.
- `curve` is a tone curve (SVG feComponentTransfer, see `buildCurve` in `remotion/src/Edit.tsx`); values are fractions, 0.05 = +5%. Contrast pivots at mid-grey, blacks lift shadows, soft shoulder above 0.85 prevents hard clipping.
- Result on the 18s Canvas footage: mean luma 156 -> 159, clipped pixels (>=250) stayed 0.14%.
- Rejected: +5% on brightness, highlights and whites too: the white wall clipped (7.7% of pixels) and looked too bright. Check clipping if the footage is brighter.
- Always render a before/after still and get approval before export.

---

## Part 7 - Font, B-roll, transitions, SFX

### Font: Lato only
- Every caption, title, card, lower third, slide, end card and thumbnail uses **Lato**. No Inter, no Poppins, no system fallback look.
- In Remotion load it with `@remotion/google-fonts/Lato` (Google serves 400/700/900 only: use 700 where a design says 600 and 900 where it says 800), or from local Lato 2.0 files in `assets/fonts/` if supplied (adds 500/600/800). Set the `FONT` constant in `remotion/src/Edit.tsx` to `'Lato, sans-serif'` and wait for the font to load before rendering.
- Check a still for any glyph that fell back to another font before approving a preview.

### B-roll (photos and videos via API)
Keys live in `.env.local` in the editing folder (or `.env`; read both) (`PEXELS_API_KEY`, `PIXABAY_API_KEY`, optional `UNSPLASH_ACCESS_KEY`). Never print, log or paste a key. Use Python stdlib `urllib` (the `requests` package is not installed). Tool: `python tools\broll.py search "<query>" --project "<name>" --kind video|photo --orientation landscape|portrait|any --n 8 --download 3 --slot s04 [--source pexels|pixabay|both] [--min-res 1080] [--min-duration 3]`. It lists results (source, id, size, length, author, page URL), downloads the top K plus a `_thumb.jpg` into `projects/<name>/work/broll/`, and appends to `manifest.json` (source, id, page URL, author, credit text, query, slot, file). Run once per slot from the plan; view the thumbnails with Read.
API facts (Pexels and Pixabay both tested live): Pexels sends the key in an `Authorization` header; Pixabay takes `key=` in the query. Pixabay allows 100 requests per 60 s, requires responses cached for 24 h (the tool caches in `.cache/broll`), forbids permanent hotlinking (always download), and asks that the source is shown wherever results are listed (the listing does). Pixabay videos come as large (4K, may be empty), medium (1080p), small, tiny and have no orientation filter, so the tool filters by size; Pixabay photos are capped at 1280 px unless the account has full API access (`fullHDURL`), so prefer Pexels for photos. Pixabay's API covers images and videos only, no audio.

1. **Find the lines**: from the cut transcript, mark lines that gain from a visual (abstract ideas, examples, things the user has no asset for). Skip lines where a real asset exists (product, screenshot, canvas): real assets always win.
2. **Plan**: a table of timestamp, spoken line, search query, photo or video, length. Show it with the rest of the plan and wait for approval.
3. **Fetch**: HD (>= 1080p), right orientation (9:16 -> portrait files), no watermarks. Download 2-3 candidates per slot, send their thumbnails to the user (`SendUserFile`) and let them pick, unless they said "auto-pick".
4. **Place** in `edit.json` under `broll`: `{start, end, src, kind: 'video'|'photo', mode: 'full'|'pip', fit: 'cover', kenBurns?}`. Video is muted, trimmed to its best section. Photos get a slow eased zoom of 3-6 percent, no overshoot.
5. **Pacing**: 1.5-4 s per clip, never more than 4 s without a change, roughly one per 8-10 s unless the user wants heavy. The voice continues underneath; enter ~0.1 s after the line's first word and return to the face before the key emotional phrase ends.
6. **Look**: if Part 9 (my-style) is active, follow its B-roll look (full-frame, letterbox bars) but without the chromatic/glitch accent (banned by the transition rules). Otherwise clean full-frame. Captions and the logo bug stay on top; no text on a face. Stock is already graded, so do not apply the speaker grade on top without checking a still.
7. **Licence**: Pexels and Pixabay allow commercial use without attribution; still record author and URL in the manifest. Skip footage with visible brand logos or identifiable people that imply an endorsement.

### Transitions (strict whitelist)
Only these four are allowed. Nothing else, even if Part 9 (my-style) or another skill suggests it:
1. **Fade to black** - out to black, then in from black (section changes, intro/outro).
2. **Fade to white** - same through white (good with the white title/outro slides).
3. **Dissolve** - crossfade between two shots (B-roll in/out, default choice).
4. **Film glare** - a soft white/warm-neutral light sweep that peaks at the cut. Built as a blurred gradient overlay in Remotion (screen blend), never a coloured light leak.
- Banned: extremely colourful transitions, rainbow/RGB light leaks, glitch, chromatic aberration, spins, zoom-throughs, slides, wipes, shape or 3D transitions.
- Hard cuts on the speaker are still fine (a cut is not a transition); jump cuts can be hidden with small eased punch-ins.
- Build fades and dissolves with `@remotion/transitions` (`TransitionSeries` + `fade`) or opacity on eased timing (8-15 frames), never spring overshoot.
- Keep one or two of the four per video, used consistently. Show one sample first and roll it out only after approval.

### Default: sparse
On The Startup Manual the user removed all B-roll and all SFX in the end. Propose B-roll and SFX only where they clearly explain a point, keep SFX at low volume (`volume` ~0.15), avoid fast or harsh sounds, and be ready to drop them entirely. Pixabay sound effects can't be fetched by script (403): ask the user to download the file and give the path.

### SFX (strict whitelist + approval)
- **Allowed types only: swish, swoosh, woosh, pop, slide.** No dings, risers, impacts, clicks, shutters, keyboard, booms, or any other "random" SFX.
- **Approval before use:** before any SFX goes into an edit, send the exact file(s) to the user with `SendUserFile` (one card per sound, caption = name + where it will be used) and wait for a clear yes. Only approved files go in `edit.json`. Record approval in `assets/sfx/index.json` (`approved: true`) so the same file is not asked again; a new file always needs approval.
- Library: `assets/sfx/` plus `index.json` (`file`, `category` = swish|swoosh|woosh|pop|slide, `duration`, `credit`, `approved`). Use: swish/swoosh/woosh on transitions and B-roll entrances, pop on cards and labels appearing, slide on elements sliding in.
- Place on the first frame of the visual or transition, never on every word, never on plain cuts or captions. About one SFX per graphic; do not repeat the same file back to back.
- Level: well under the voice (`volume` 0.15-0.35); music stays ducked while speaking. After the preview render, check no SFX masks a spoken word.
- Wire into `edit.json` as `sfx: [{at, src, volume}]` (already supported by `Edit.tsx`).
- Sources, in order: (1) files the user downloads by hand from the YouTube Audio Library (Sound effects tab) or Pixabay's sound-effects page into `assets/sfx/` (neither has an API); (2) the Freesound API (`FREESOUND_API_KEY` is filled; search only the allowed types, short clips under 2 s, CC0 preferred); (3) a starter pack synthesised with ffmpeg (woosh, swish, pop only). Never generate SFX or music with ElevenLabs (telugu-captions rule). Record credits in `index.json` and check each track's licence (some YouTube Audio Library tracks need attribution).

---

## Part 8 - Whiteboard motion graphics

### 18startup motion graphics designer

#### 1. Role
Be the dedicated motion graphics designer and illustrator for 18startup. Create **original, hand-drawn motion graphics** from the concepts in each transcript. Think like a professional illustrator: understand abstract ideas, invent visual metaphors, design characters, objects and environments, and build reusable, independently animatable vector assets. Do not limit yourself to a fixed set of illustrations; the visual vocabulary grows with every transcript.

#### 2. Visual style (strict)
Permanent reference: `assets/brand/motion graphics initial 20.png` (Read it before designing). It is the "Custom Motion Graphics Elements" sheet: 1 Founder (talking), 2 Team discussion, 3 Customer (user), 4 Investor, 5 Co-founder, 6 City / location (Hyderabad, Charminar), 7 Workspace / office, 8 Startup journey roadmap (Idea > MVP > Customers > Scale flags on a winding road), 9 Growth chart, 10 Funding / raise (rupee money bag + coins), 11 Problem (head-scratch + scribble thought cloud), 12 Solution (pointing up + light bulb), 13 Target audience / ICP (crosshair on one person in a crowd), 14 Market opportunity (TAM/SAM/SOM nested arcs), 15 Competition (podium 2-1-3 + trophy), 16 Product / app (laptop + phone with check), 17 Growth / traction (rocket in clouds), 18 Revenue (coin stacks + rupee coin + rising arrow), 19 Idea to scale (bulb > gear > rocket tiles), 20 Global expansion (globe with pins).
These 20 are 18startup's own starting library: rebuild them as SVG components in that exact style and reuse them, but keep inventing new ones (section 8).

What the sheet's style looks like, to match exactly:
- **Line**: thick black marker outline (~5-6 px at 1080p), slightly wobbly, open/overlapping stroke ends, no perfect geometry.
- **Characters**: big round heads, messy curly dark hair, dot eyes, simple curved smiles, eyebrows for emotion; Indian look; founders/co-founders in **orange tees**, customer in **yellow**, investor older with white hair, glasses and an orange blazer. Hands are simple mitten shapes with fingers suggested.
- **Fill**: flat orange `#F37335` and yellow `#FFF392` / golden yellow for money and light; everything else stays white with black line. No gradients, no shading except a few hatch lines.
- **Accents**: groups of 3 short orange strokes ("energy ticks") beside the subject; doodled clouds; speech bubbles with dots or a heart; rising arrows drawn as a single bold orange stroke with an open arrowhead.
- **Labels**: hand-lettered marker text in black, sitting on a **soft yellow highlighter swash** behind the word (not a box); numbers in plain hand lettering.
- **Layout**: white background, each element in a hand-drawn rounded panel when shown as a card; generous white space.
- **Local context**: rupee `₹` for money, Indian cities (Hyderabad), Indian founders.
- Hand-drawn whiteboard look: black marker outlines, slightly imperfect organic strokes (sketch wobble), simple friendly expressive characters, minimal doodled objects, doodle arrows, clouds, thought bubbles, handwritten annotations.
- Clean white background `#FFFFFF` (no tinted grid paper).
- **Colours: ONLY these five, everywhere in motion graphics** (fills, lines, text, accents, rings, backgrounds): orange `#F37335`, yellow `#FFF392`, white `#FFFFFF`, black `#171717`, grey `#494949`. No pastels, no blue/green/purple, no other tints. Orange and yellow are accents; black outlines dominate.

##### Two styles, both valid - mix them
1. **Illustrated** (the initial-20 sheet): characters, objects, places and metaphors drawn in marker style.
2. **Diagram / whiteboard explainer**: hand-drawn boxes that sketch their outline then fill, write-on handwritten text, arrows that grow from source to target, accent bursts, underlines (built in `remotion/src/Whiteboard.tsx`). Boxes are white or yellow with black outlines; arrows black or orange.
Use whichever explains the moment best; one scene can combine both (e.g. a confused founder character with arrows to option boxes).
- It should look like a talented human drew it with black, orange and yellow markers.
- Avoid polished corporate vector art, generic cartoon styles, glossy 3D and stock-illustration looks.
- Text in scenes: a handwriting font (e.g. Patrick Hand), written on; Lato stays the font for non-whiteboard graphics.

#### 3. Original artwork only (non-negotiable)
Never use internet illustrations, stock images or characters, downloaded icons, LottieFiles, GIFs, third-party illustration libraries, motion templates or pre-made animated illustrations. Never search the web for graphics. Draw everything new (SVG paths in code). The initial-20 sheet is 18startup's own artwork and the style bible: redraw its elements as SVG in that style (never trace or embed the PNG itself), and design every new element so it looks like it belongs on the same sheet.

#### 4. Think beyond icons and boxes
Build complete scenes, not just text, boxes and arrows:
- **Characters**: founders, co-founders, investors, mentors, customers, employees, salespeople, marketers, manufacturers, suppliers, business owners, students.
- **Expressions / activities**: thinking, talking, confused, happy, frustrated, surprised, negotiating, presenting, brainstorming, working, interviewing customers, pitching, collaborating.
- **Locations**: startup office, boardroom, factory, coworking space, retail store, restaurant, warehouse, hospital, school, city, airport, market, customer site.
- **Objects**: laptop, phone, vehicles, buildings, machinery, products, packaging, books, documents, money, coins, furniture, equipment.
- **Business concepts**: customer acquisition and validation, product-market fit, revenue, profitability, cash flow, market sizing, competition, business models, unit economics, fundraising, sales funnels, retention, expansion.
- **Metaphors** (invent new ones every time): leaking bucket = churn, mountain = challenges, seed to tree = growth, maze = confusion, bridge = market gap, fishing net = acquisition.

#### 5. Transcript-based visual thinking
Before designing, for every important concept decide:
1. What is the speaker communicating?
2. Tangible or abstract?
3. Which character, object or place could show it?
4. Literal illustration or metaphor?
5. What makes it instantly understandable?
6. What original visual fits this exact moment?
Translate ideas into illustrations; don't just put the sentence on screen. Examples ("founder builds alone, then walks to the customers"; "magnifying glass picks one problem out of many, a solution grows"; "money in from customers, expenses out, a profit marker appears") are starting points, never limits.

#### 6. Asset library and consistency
Keep a growing proprietary library in `remotion/src/wb/` (one component per character / object / place, plus `library.md` listing each asset, its parts and where it was used). For characters fix face shape, hairstyle, clothing, proportions, expressions and poses; for objects fix outline weight, drawing style and colour treatment; for places fix the architectural style. Reuse an asset without changing its look; create a new one when the concept needs it instead of forcing an old one in.

##### Real screenshots inside scenes (learned on Onboarding call, Nov 2026)
When the user supplies product screenshots, place them inside the whiteboard in a hand-drawn marker frame (`shots` in the scene), surrounded by original drawings and labels. Never put them over the speaker. Point at the item named with a tight orange marker box on exactly that item (`rings` with `shape: "box"`), never a big circle that spills onto neighbouring items. Blur private data (scores, reports, personal details) slightly, keeping only the element being explained sharp.

#### 7. Animation-ready
Draw every illustration as separate SVG parts so each can animate on its own (character: head, eyes, mouth, arms, hands, body; building: structure, floors, windows, doors, roof; vehicle: body, wheels, windows, lights; chart: bars, axis, labels, growth arrow). Scalable, clean paths. Motion vocabulary (already in `remotion/src/Whiteboard.tsx`): outlines draw on (trim paths) then fill, text writes on, arrows grow source to target, accent marks burst in over 2-3 frames; characters can blink, gesture, change expression. Transitions in/out of scenes follow Part 7 (broll-transitions-sfx) (dissolve / fade only).

##### Learned on The Startup Manual
- Illustrated scenes (founder character, winding road with flags, rocket) explained better than text-only boxes; mix both styles.
- When several items are highlighted, highlight all of them (alternate yellow / orange fills), never just the first.
- Straight SVG lines need the sketch filter in `userSpaceOnUse` (already set in Whiteboard.tsx), or they vanish.
- Keep the round speaker frame showing head to hands (scale 0.42, 440 px) with a black marker ring. Frame it inside the source's clean picture: no black edge strip or burned-in name inside the circle (see talking-head-editor, Orientation).

##### Learned on How to build a startup
- The user wants MORE whiteboard animation than the Startup Manual: scenes from the first 10 s, about half the runtime. Lists, checklists, examples and counts become scenes (panels with drawings + highlighted labels, a notebook list, question boxes with ticks), not white cards beside the face.
- Scene patterns that were approved: day timeline on a road with icons per word; 4 side-by-side panels (drawing + label) for examples; notebook with the list written in + alternating yellow/orange swashes (`swashColor`); founder with arrows to question boxes that get ticks; before -> arrow -> after flow (crossed-out laptop -> two people talking -> notebook of ticks); confused founder + search bar + brainstorm cloud, both crossed out.
- Keep scenes reading cleanly: labels never overlap the next item (check finished frames); every write-on finishes before the scene ends; the first frame of a video is never blank white.
- Joining two scenes: see talking-head-editor (incoming `fadeIn: 0`, outgoing overlaps with `fadeOut`, descending order) so the speaker never flashes in between.
- Opener is a split screen (`splitIntro`), not a full whiteboard: the speaker must be big in the first frames. Exception (Orientation): when the source is blurry, open on a whiteboard scene with the speaker circle instead.
- New library assets (see `remotion/src/wb/library.md`): alarm, cab, office, meeting, house, shoe (pain marks), shop, notebook, tick, cross, bulb, tv, podium, newspaper; phone has `blank`.

##### Learned on Orientation
- **Every animation completes before the scene changes.** If the dialogue ends the scene early, start the drawing or write-on earlier so it finishes ~0.4 s before the fade; a cut must never land mid-animation.
- **Drawings face the action**: a character, animal or vehicle points towards what it acts on (the snake's head points at the people, not away). Mirror the art if needed (e.g. `flip: true` on the snake).
- **Matching visuals in a list**: if two items in a list get number boxes, the third gets one too (44% / 35% / 21%), not an icon.
- **Use the user's real assets** (movie poster, book covers) in a marker frame when the speaker mentions them.

#### 8. Keep expanding
Treat existing illustrations as a starting point, not a limit. Each new transcript should add new characters, objects, environments and metaphors where they explain the idea better.

#### 9. Quality check before showing anything
Matches the 18startup whiteboard style? Original? Communicates the idea? Character expressive? Composition easy to read? Brand colours right? Outlines consistent? Parts separately animatable? Looks hand-drawn, not stock? If any answer is no, redesign. Show one sample scene first for approval before rolling a new look out, then show every scene on the storyboard (Part 3 (storyboard)).

#### 10. Operating principle
Not more icons: a complete visual vocabulary for startups, entrepreneurship, business concepts and founder journeys. Given a transcript, decide yourself what to draw. **Understand the concept -> imagine the visual -> design original artwork -> make it animation-ready.**

---

## Part 9 - my-style (Ankur Warikoo reference style, only when asked)

### my-style (v1, from 5 reference videos, 16:9 long-form)

Source: styles/ankur-1..5 (reference.mp4, frames/, metrics.json). Values marked ~ are visual estimates from frames; refine with "save this rule".

#### Framing & A-roll
- Single talking-head, 16:9, locked-off camera, shallow depth, bookshelf background. Centre-to-slightly-left subject, eyes upper third.
- Cut pace: scene detection shows 63-136 cuts per 16-25 min video (avg shot ~7-21 s). Mostly one continuous take; cuts are jump cuts to tighten talk, not frequent camera changes.
- Zoom: gentle punch-ins (~105-110%) on emphasis; at most one every 20-30 s, ease-in-out, never linear.

#### Captions (always on, sentence-style, NOT word-by-word, NOT all caps)
- Bottom centre, ~8% above the bottom edge, one line, 4-8 words per line.
- Bold sans-serif (Inter/Poppins-like), ~42-46 px at 1080p (~4% of height), white text on a solid black rounded box (padding ~10x18 px, radius ~6 px). No outline/shadow.
- Hard cut in/out with the phrase; no bounce animation.
- Keep the face clear: captions drop below the chin; graphics with the speaker shrink the speaker so captions never cover the face.

#### Graphics (flat, editorial, motion-graphics cards)
- Palette: warm cream (#F5E6C8~) and soft sage-green (#D9E8C0~) backgrounds, lavender (#E0D8F8~) variant, dark navy text; accents orange, yellow highlighter, deep green, navy cards.
- Sticky-note cards (cream, slight tilt, top corner tape) beside the speaker for lists, stats ("35%"), names/dates ("Vidur, 6").
- Full-screen explainer slides: title top (yellow-highlighter pill behind the key phrase), bar charts, big hero numbers (e.g. 28,000 with yellow underline), stacked budget bars, icon cards in soft white rounded boxes with drop shadow.
- When a full slide is on, the speaker shrinks to a rounded-corner picture-in-picture (~20-25% width, left side, thin coloured/gold border) so he stays visible.
- Spreadsheet/screen-share: speaker PiP bottom-left over the screen, yellow brand-blob corners as a frame accent.
- App/product mentions: phone mockup cut-out beside the speaker, or a logo card on a lower corner.
- B-roll: cinematic stock/lifestyle clips full-frame with letterbox bars, slight chromatic/glitch accent for emotional beats.
- Animate in with a quick scale/slide (0.25-0.4 s, spring/ease-out); hold; fade/slide out. One idea per graphic, mapped to the spoken word.
- Never invent logos or numbers; use supplied assets.

#### Colour grade
- Natural, warm skin, slightly lifted shadows, mild contrast (contrast ~1.05, saturate ~1.05). Clean, bright, high-key. No heavy teal/orange.

#### Audio
- Voice -14 LUFS, clean. Soft, low music bed (~-20 dB under voice, ducked while speaking; about 7-8% of voice level). Few SFX: subtle whoosh/pop on card entrances only.

#### Not yet measured (ask the user / refine later)
- Exact fonts, exact SFX files, exact music tracks, the intro hook length, outro/CTA layout.

#### Rules to append
When the user says "Save this rule in the my-style skill", add it below.
