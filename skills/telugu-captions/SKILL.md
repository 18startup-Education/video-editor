---
name: telugu-captions
description: Word-by-word captions for Telugu (Tenglish) videos. The creator's script is the caption text; ElevenLabs Scribe gives only the timing. Use whenever the video is in Telugu.
---

# telugu-captions

- The user's script IS the caption text (Telugu words in English letters). Never translate, correct or "fix" their spelling.
- The audio only supplies timing.
- Timing comes from ElevenLabs Scribe (speech-to-text API, model `scribe_v1`, word timestamps).
- API key lives in `.env` in the editing folder as `ELEVENLABS_API_KEY`. The user adds it themselves. NEVER ask them to paste it in chat, never print it.
- Before EVERY upload: tell the user the Scribe credit cost (about the audio duration in minutes) and wait for an OK.
- Flow: extract audio (ffmpeg, mono) -> upload to Scribe -> save `work/words.json` as `{word,start,end}` -> `tools/align_script.py words.json script.txt` -> list lines said differently from the script -> feed aligned words into `captions` in edit.json (3-4 words per line, highlight key words).
- Free fallback: Whisper (`tools/transcribe.py`) in ENGLISH mode on short speech chunks, never Telugu mode (it produces wrong words and loops).
- Never generate music or SFX with ElevenLabs.
