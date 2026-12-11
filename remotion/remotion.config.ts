import {Config} from '@remotion/cli/config';

// public dir = public/ in the editing folder, filled per render by tools/render.py with hard links to the files edit.json uses,
// so staticFile('projects/<name>/raw/clip.mp4') and 'assets/music/x.mp3' resolve without bundling whole projects
Config.setPublicDir('../public');
Config.setOverwriteOutput(true);
