// Runs `remotion lambda ...` with the REMOTION_* settings from the editing folder's .env
// (the Remotion CLI only looks in this folder). Used by the lambda:* scripts in package.json:
//   npm run lambda:check      the key works and has the right permissions
//   npm run lambda:function   deploy the render function (once per Remotion version)
//   npm run lambda:site       upload the compositions (after every change to remotion/src)
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { loadRemotionEnv } from '../editor-bridge/lambda-render.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
loadRemotionEnv(path.join(here, '..'));
if (!process.env.REMOTION_AWS_REGION && !process.env.AWS_REGION) process.env.REMOTION_AWS_REGION = 'ap-southeast-2';

const cli = path.join(here, 'node_modules', '@remotion', 'cli', 'remotion-cli.js');
const r = spawnSync(process.execPath, [cli, 'lambda', ...process.argv.slice(2)], { cwd: here, stdio: 'inherit' });
process.exit(r.status ?? 1);
