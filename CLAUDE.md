For any edit, load the long-form-whiteboard-animation skill (Part 1, formerly talking-head-editor). One folder per video: projects/<name>/raw, work, out. Show me a plan and a preview before the final. Delete old previews when a video is done.

Tool paths: Python is C:\Users\vinay\AppData\Local\Programs\Python\Python312\python.exe (run tools as `python tools\<tool>.py --help`). Remotion project is in remotion/ (public dir = this folder).

Skills document: D:\Editing\Skills.docx lists every skill (Skill | Description). Whenever any skill is added, changed, merged, renamed or removed, rebuild it in the same turn with `node tools\skills_doc\build_skills_doc.js` (add a plain-language line to FRIENDLY / PART_SUMMARY in that script for a new skill or part) and tell the user it was updated.
