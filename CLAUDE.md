For any edit, load the long-form-whiteboard-animation skill (Part 1, formerly talking-head-editor). One folder per video: projects/<name>/raw, work, out. Show me a plan and a preview before the final. Delete old previews when a video is done.

Paths: everything is relative to this folder (the editing folder, the root of the video-editor repo), wherever it is on this machine. Python is plain `python` on PATH (run tools as `python tools/<tool>.py --help`). Remotion project is in remotion/ (public dir = public/ in this folder). Skills are in skills/<name>/SKILL.md (Claude Code loads them through .claude/skills, a link to skills/, made by setup.ps1).

Skills document: Skills.docx in this folder lists every skill (Skill | Description). Whenever any skill is added, changed, merged, renamed or removed, rebuild it in the same turn with `node tools/skills_doc/build_skills_doc.js` (add a plain-language line to FRIENDLY / PART_SUMMARY in that script for a new skill or part) and tell the user it was updated.

New PC / setup: if this folder was just cloned (no .claude/skills link, no remotion/node_modules or no .env), or the person asks to set up, install, log in or connect the editor, read skills/editor-setup/SKILL.md and follow it before any editing. It installs everything, checks the Claude sign-in and the AWS key in .env, and starts the bridge.
