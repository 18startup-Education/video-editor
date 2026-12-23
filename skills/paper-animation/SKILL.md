---
name: paper-animation
description: Make 1-minute Telugu kids' moral-story videos in the paper cut-out style of "అబద్ధాల బెలూన్" (The Lie Balloon) - script, per-character ElevenLabs voices, Remotion SVG paper animation (stop motion on twos, paper texture, bright palette), 2-second storyboard approval, flashback cloud transition, music bed, sound effects that match the story's mood, and a FOLLOW NOW end card. Use for any Telugu story / moral story / kids' story video, "paper animation", "paper cut-out", "like the balloon video", or a new episode of the Telugu stories channel (projects/TeluguStories).
---

# Paper animation (Telugu moral stories)

Learned making **అబద్ధాల బెలూన్** (59.9 s, `projects/TeluguStories/SAMPLE-55s`) and **అన్నీ నావే!** (57.6 s, `projects/Chintu`).

**Reference compositions** (1920x1080, 30 fps):
- `remotion/src/LieBalloon.tsx`
- `remotion/src/Chintu.tsx`: props-driven; every action is timed from the voice lines.
- `remotion/src/Bujji.tsx`: same, plus the approved puppy (`Puppy`), a stone pile, a kite, a lamp post and a night lane.

Copy one as the starting point for a new episode. Don't rebuild the look from scratch.

## 0. Approval gates (the user insists on these)

1. **Script first.** Send the script and wait for a go-ahead. Don't generate voices before it.
2. **Storyboard every 2 s before any video render.** "dont render video until i approve storyboard". Render stills only, never an MP4.
3. **Comparisons for look changes.** When colour, texture or a pose changes, send a labelled side-by-side (BEFORE | AFTER, or 1 earlier | 2 current | 3 new) plus a close-up crop of a face. Let the user pick.
4. **Final approval before the final render** on anything visual.
5. **No captions burned into the video**, even when the intake answer is "yes, burned in". At most, deliver a separate .srt beside the video. (The user removed captions from అన్నీ నావే! after its first storyboard.)
6. When asked for "the script" or "the plain script", give the dialogue only: speaker labels, no timestamps or notes.

## 1. Script (about 1 min)

**Shape that works:**
1. **Hook:** the hero already in trouble.
2. **Question and rewind:** the narrator asks why, then "ఇదంతా ఒక చిన్న … తో మొదలైంది." Show the rewind with the **cloud flashback transition** (section 4b).
3. **The mistake, three times.** A magic object (balloon, basket…) grows with each mistake: 1st small, 2nd big, 3rd carries him off or pins him.
4. **A quiet, lonely beat** (the music drops). This gives the story room.
5. **The wise guide** (crow, "కాకి") gives the rule in one line.
6. **The fix, one step per mistake.** The object shrinks a step each time.
7. **Warm reunion.** The parent or friend speaks a kind line.
8. **Moral** by the narrator, title drops in.
9. **FOLLOW NOW card:** the narrator says "ఇలాంటి మంచి నీతి కథల కోసం, ఇప్పుడే ఫాలో చేయండి!" The button text is in **English** ("FOLLOW NOW", then "FOLLOWING ✓").

**Rules:**
- Every scene change must be **caused** on screen. Never jump from one mistake to the next without a link (for example, the knocked-over milk glass in the balloon video).
- 55–60 s with **about 100–110 Telugu words** is right. 30 s felt "congested". Stay **under 60 s**, including the card.
- Save the script as `projects/TeluguStories/<EP>/script.md`. Include a scene table, a "new things to draw" list and voice notes.

## 2. Voices (ElevenLabs creative tools)

| Role | Voice | voice_id |
|---|---|---|
| Hero Chintu | NMB - Warm & Expressive Telugu | X0n7uKqfZgFpR0DVSNg1 |
| Amma | Vandana - Warm, Calm Storyteller | JuUFyNg7RooaS5f4oWhn |
| Girl friend (Chinni) | Deepti - Expressive Telugu (user's pick) | look up in `creative_list_voices` |
| Crow / wise guide | Punnamaraju - Telugu Narrator | ZkN6a6cgdOqImz0vUUT1 |
| Narrator | Sesha B - Friendly E-Learning Tutor | nbCEMhgrRe2fw9nGq2Ma |

**Generating:**
- One `creative_create_flow` per episode. Then **one `creative_generate_speech` per line**: `model_id: eleven_v4`, `generations_count: 1`, prompt `"[mood] Telugu line"`. Useful moods: scared, shouting; cheeky; whispering, amazed; proud, boasting; sad, quiet; kind, wise; warm.
- Never re-call to retry; each call charges. A line costs about 25–105 credits.
- **Reuse** lines whose text and voice haven't changed.
- Don't use one multi-speaker file. It read the speaker labels aloud.
- Fetch with `creative_get_generations` (≤4 ids per call). Download the `preview_url` with curl.
- **Check that every line has a voice file before the draft.** Count the fNN.wav files against the script lines and run `silencedetect` on the render: a missing line (the moral in అన్నీ నావే!) shows up as a long silent gap. Only planned beats (the lonely or crow pause) may be silent.

**Processing each line:**
```
ffmpeg -i rawNN.mp3 -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.05,areverse,loudnorm=I=-16:TP=-2:LRA=7" -ar 44100 -ac 1 sNN.wav
```
- If the total runs long, speed up: **narrator `atempo=1.12`, characters `1.06`**. More than that sounds rushed.
- Find pauses inside long lines with `silencedetect=n=-35dB:d=0.25`. **Put scene cuts inside the narrator's pauses.**
- Fallback: Sarvam `bulbul:v3`, speaker `tarun`. The key is in `.env.local`; check the key name only, never print the value.

## 3. Timeline: time everything from the voice lines

- Keep the lines in the props (`lines: [{who, text, dur, pre?, at?, cutAt?}]`). The start of each line `a` is `at`, or the previous end plus `pre`; its end `e` is `a + dur`.
- **Derive every action time from the line times** (for example `GROW1 = L[4].e - 0.15`, `CUT1 = L[1].a + cutAt`). Never hard-code seconds.
- Then the storyboard can be built on estimated durations, and when the real voices arrive you only update `dur` and the whole film retimes itself.
- Mirror the same formulas in a small `times.py`, so the music and sound-effect times follow too.
- Compute the duration with `calculateMetadata` from the lines plus the tail.

## 4. Look (exact settings the user approved)

**Method:**
- Every shape is a `Piece`: an SVG path with filter `cut` (displacement, streak texture, drop shadow) or `flat` for small bits, plus the marker hatch pattern `mk`.
- Stop motion **on twos**: `step = floor(frame/2)`, plus `jit()` per element from `random()`. QA: mpdecimate shows about half the frames as unique. That's correct.

**Bright palette:**
- **Sky:** `#2FB4FF → #BDEEFF`. **Sun:** `#FFD21F`.
- **Kitchen:** wall `#FFE47A`, floor `#F0A458`. **Grass:** `#45CC5C`. **Roofs:** `#FF5A2E / #F2413A / #FF8A2A`.
- **Chintu:** skin `#D9955F`, shirt `#FF3B30`, shorts `#2E6BF0`. **Amma:** skin `#C98252`, saree `#12B76A`, border `#FF8A1F`. **Balloon:** `#FF2D3F`.
- **Vignette:** opacity 0.16 from 0.72. **Shadows:** 0.3 (cut), 0.24 (flat).
- **Global** `filter: saturate(1.12) brightness(1.04)` on the svg.

**Medium texture:**
- `cut` streak alpha `0 0 0 -0.9 0.45`. `flat` streak `0 0 0 -0.6 0.3`.
- `mk` hatch: black 0.09 / 0.05, white 0.15.
- `mkbg` background hatch on the sky, walls and grass: 0.035 / 0.06 / 0.025.
- Paper grain: `0 0 0 -0.42 0.21`.
- No full-screen fibre overlay: it read as rain.

### 4b. Flashback ("going back in time") transition

The user asked for it when the narrator rewinds the story; a hard cut felt abrupt.
- **Clouds only. No clock or other props** (the user had a clock removed).
- About 13 paper clouds slide in from both sides and **fully cover the frame**, then **hold, closed, for 0.5 s**, then drift apart to show the past scene.
- Centre the hold on the narrator's pause: `HOLD0 = CUT - 0.25`, `HOLD1 = CUT + 0.25`. The clouds take 0.65 s to come in and 0.75 s to drift out.
- Add a slight dreamy ripple (feDisplacementMap) and sparkles while the clouds move. The past scene starts with a warm tint (`#FFD9A0`, 0.22) that fades over 2 s.
- **Sound effects:** a soft magic whoosh as the clouds gather, and an airy whoosh as they drift away (the drift sound is trimmed so it starts with the movement).

## 5. Staging pitfalls found in review

- **Detail lines inside a piece must stay inside its outline.** Roof tile lines that poked into the sky were called irrelevant lines.
- **Props must never cover a face.** When a held object grows (the basket in arms), keep it below the chin and limit how big it gets while held. Show the big version on the ground or beside him.
- **Hanging from a balloon:** arms go up past the head (arm length 205, knot at -640).
- **Rising past a roof:** fast, linear rise, so no frame looks like he's standing on the roof.
- **Hug at the end:** the parent's hand on his head, with her drawn in front.
- **Turning away:** draw the back of the head (`back` prop: hair fill, no face). Don't just flip the puppet.
- **Animals in side view (dogs, puppies, any floppy-eared animal): ears never cover the eye or the muzzle.** In బుజ్జి చేసిన సాయం the near ear was drawn on top of the face and the user said it "is not looking natural". The approved puppy is `Puppy` in `remotion/src/Bujji.tsx`; reuse it for any dog. How it's drawn:
  - Both ears hang from the **back** of the skull, behind the eye. Only the tip of the far ear peeks out above the head, drawn before the head. The near ear is drawn after the head, but sits at the back of the skull, clear of the eye.
  - The skull is round with a **long muzzle** sticking out forward. The nose is at the tip of the muzzle and the mouth is under it. The eye sits between the skull and the muzzle, with a small brow line.
  - A neck piece joins the head to the body.
  - When the animal is scared, the ears rotate **backwards** (flat along the head), never forwards over the face. Show the fear with a frown and a drooping brow instead.
  - Check a close-up crop of the face in the storyboard before sending it.
- Add storyboard key frames for fast beats (a fall, the button tap).

## 6. Music and sound

- **Every episode gets a music bed and sound effects**, like the balloon video. A draft without them was sent back.
- **Music:** `make_music.py` (numpy: plucks, bass, pad, echo), one section per story beat, with times taken from `times.py`. Accents: a pop sparkle, falling notes on "oops", sneaky pizzicato on a mistake, a swell when the object grows, a sparse minor pad when alone, brighter notes per fix, a ringing chord at the reunion, a jingle and a ding on the FOLLOW tap. Music volume about 0.3.

**Sound effects must match the feeling of the moment:**
- **Problem sounds** (`swell_air`, thud) **only when the problem grows**: the object getting bigger, the hero pinned.
- **Never use a problem sound when things get better.** When the object shrinks (each fix), play a **bright, encouraging chime that rises a little higher each time** (`shrink_1/2/3.wav`: 3, 4, then 5 rising bell notes). When the problem is solved, play a cheerful **"ta-da"** (`tada.wav`). All are made with numpy bells and a light echo.
- **Footsteps:** no fast stepping or running sound effects. Sped-up steps sounded like a train or drums. Use soft marimba notes instead: `tiptoe_in.wav` (quick rising notes) for sneaking in, `tiptoe_away.wav` (slow falling notes) for walking away sadly. Volume about 0.25.
- Other sound effects come from `earshot make "<words>"` (pick with `sound=<id>` when it names alternatives). Already made: like_pop, cat_meow, crow_caw, wings_flap, blow_puff, swell_air, whoosh_low, balloon_burst, party_popper_pop, heal_chime, wind_open, forest_morning, glass_set, glass_tip, milk_splash, button_click, plop, toss, crickets, cloud_in, cloud_out.
- Beds at 0.1–0.22, effects at 0.35–0.8.
- **Staging audio:** the audio named in the props must be in `public/` (`python tools/render.py`'s `stage_public(edit)` hard-links it). Otherwise **a local render or still comes out silent**: the voices were missing from a whole draft that way. Reference files as `projects/...` paths.

## 7. Render, master, check

**Every MP4 render (preview and final) and every storyboard still goes to AWS Lambda, not the laptop.**
- A hook blocks local `npx remotion render` and `npx remotion still`.
- Local renders also kept dying halfway when the session ended. The cloud render of a 58 s story took about 2 minutes and cost about $0.10.
- Storyboard stills: one Lambda per frame, about 30 s and under $0.01 for a whole 2 s storyboard (30 frames). Locally they took minutes at full CPU.

```
node editor-bridge/lambda-render-cli.mjs --check                 # exit 0 = cloud rendering on
# After ANY change to remotion/src, upload the code first:
cd remotion && npm run lambda:site && cd ..
node editor-bridge/lambda-render-cli.mjs <Comp> <props.json> <out.mp4> --crf=18 2>&1 | tee <EP>/work/render.log
#    preview: add --scale=0.5     final: --crf=14 --x264-preset=slow --jpeg-quality=100
# Storyboard stills (cloud): frames 2, 62, 122 ... plus key frames, written as <outDir>/frame_NNNNN.jpg
node editor-bridge/lambda-still-cli.mjs <Comp> <props.json> <EP>/work/sb --every=60 --offset=2 --duration=<frames> --frames=<key,frames> --scale=0.5 2>&1 | tee <EP>/work/stills.log
```
- **If the cloud render fails:**
  - Exit 1 (cloud failed): tell the user the error, then render locally with `--concurrency=4 --timeout=120000`. Concurrency 6 crashed the browser. For stills the fallback is `npx remotion still <Comp> out.png --frame=N --props=<props.json>`, 4 in parallel.
  - Exit 2 (cloud not set up): tell the user before rendering locally.
  - Never fall back silently.
- In the composition, import `staticFile` from `./media`, not `remotion`.
- **Storyboard:** frames `i*60+2` plus key moments (`--every=60 --offset=2 --frames=...`). `--duration` is the composition's length in frames. Count the files afterwards. Sheet: `scale=480:-1, drawtext, tile=4x8`, with a copied `fontfile=f.ttf`.
- **Render to a new file name**, then replace the draft. Check the frame count with `ffprobe -count_packets`.
- **QA every render:** frames and duration, mpdecimate (about half unique), volumedetect (no clipping), ebur128 (about -16 to -17 LUFS) and silencedetect (only planned gaps). You can't hear the audio, so ask the user to listen for bracket tags read aloud and rushed lines.
- **Content Studio projects:** the timeline's volumes and fades are the user's choices. Export them as set, with no extra mastering pass. The `loudnorm` master below is only for the stand-alone TeluguStories flow.
  ```
  ffmpeg -i raw.mp4 -c:v copy -af "volume=-8dB,alimiter=limit=0.5:attack=1:release=60:level=false,loudnorm=I=-16:TP=-2:LRA=9" -ar 48000 -c:a aac -b:a 192k final.mp4
  ```
- **Phone copy:** `-c:v libx264 -crf 26..27 -preset slow -c:a copy` (a 60 s video is about 21 MB).

## 8. Project layout

```
projects/<EP>/
  script.md  work/edit.json (lines + audio)  work/times.py  work/make_music.py
  work/audio/vo/ rawNN.mp3 sNN.wav fNN.wav   work/audio/music.wav   work/audio/sfx/
  out/storyboard.jpg  out/<name> - 1st draft.mp4
```
- Back up the composition before big rewrites.
- Commit or push only when asked.
