// What a job (AI editor turn or export) is using right now: CPU, RAM and GPU of its own processes on this
// PC, and whether a render is running on AWS Lambda. One sampler serves every running job: every 3 s one
// PowerShell call lists the processes (parent, CPU time, memory) and nvidia-smi lists GPU use per process.
// A job's processes are its root process (claude.exe, or the export's current step) and all children.
//
// Each job gets live readings ({cpu:{on,pct}, ram:{on,mb}, gpu:{on,pct}, lambda:{on}}) through onTick, and
// at the end a summary: how long each was in use, CPU core-seconds, peak RAM / GPU, Lambda time and cost.
import { execFile, spawn } from 'node:child_process';
import os from 'node:os';

const EVERY = 3000;
const CORES = os.cpus().length || 1;
// "In use" thresholds: CPU above a quarter of one core, RAM: the job's tools (not claude.exe itself) above
// 200 MB, GPU: any of the job's processes on the GPU.
const CPU_ON = 25; // % of one core
const RAM_ON = 200; // MB, outside the root process

const run = (cmd, args, timeout = 8000) => new Promise((ok) => {
  execFile(cmd, args, { windowsHide: true, timeout, maxBuffer: 16 * 1024 * 1024 }, (err, out) => ok(err ? '' : String(out)));
});

// One PowerShell stays open while any job is watched (starting one costs about 1 s; a listing inside it
// about 150 ms). Each request writes "go" to its input; it answers with the process list and "END".
const LIST = "Get-CimInstance Win32_Process -Property ProcessId,ParentProcessId,UserModeTime,KernelModeTime,WorkingSetSize,Name,CommandLine | ForEach-Object { '{0}|{1}|{2}|{3}|{4}' -f $_.ProcessId,$_.ParentProcessId,($_.UserModeTime+$_.KernelModeTime),$_.WorkingSetSize,[int]($_.Name -eq 'node.exe' -and $_.CommandLine -match 'lambda-(render|still)-cli\\.mjs') }; 'END'";
const LOOP = `while ($true) { $l = [Console]::In.ReadLine(); if ($l -eq $null -or $l -eq 'quit') { break }; ${LIST} }`;
let ps = null;
let pending = null; // { ok, buf }
function shell() {
  if (ps) return ps;
  ps = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', LOOP], { windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
  ps.stdout.setEncoding('utf8');
  ps.stdout.on('data', (d) => {
    if (!pending) return;
    pending.buf += d;
    const i = pending.buf.indexOf('END');
    if (i >= 0) { const p = pending; pending = null; p.ok(p.buf.slice(0, i)); }
  });
  ps.on('exit', () => { ps = null; if (pending) { const p = pending; pending = null; p.ok(''); } });
  ps.on('error', () => {});
  return ps;
}
function closeShell() { if (ps) { try { ps.stdin.write('quit\n'); } catch {} setTimeout(() => ps?.kill(), 2000); } }
async function processes() {
  const out = await new Promise((ok) => {
    const sh = shell();
    pending = { ok, buf: '' };
    const t = setTimeout(() => { if (pending?.ok === ok) { pending = null; ok(''); } }, 10000);
    pending.ok = (v) => { clearTimeout(t); ok(v); };
    try { sh.stdin.write('go\n'); } catch { pending = null; ok(''); }
  });
  const list = new Map();
  for (const line of out.split(/\r?\n/)) {
    const [pid, ppid, cpu, ws, lam] = line.trim().split('|');
    if (!pid || !Number(pid)) continue;
    list.set(Number(pid), { pid: Number(pid), ppid: Number(ppid), cpu: Number(cpu) / 1e7, ws: Number(ws), lambda: lam === '1' });
  }
  return list;
}

let gpuTool = null; // null = not checked yet, false = no NVIDIA GPU / nvidia-smi
async function gpuByPid() {
  if (gpuTool === false) return null;
  const out = await run('nvidia-smi', ['pmon', '-c', '1', '-s', 'u'], 6000);
  if (!out) { if (gpuTool === null) gpuTool = false; return null; }
  gpuTool = true;
  const use = new Map();
  for (const line of out.split(/\r?\n/)) {
    if (line.startsWith('#')) continue;
    const c = line.trim().split(/\s+/); // gpu pid type sm mem enc dec ...
    const pid = Number(c[1]);
    if (!pid) continue;
    const pct = Math.max(...[c[3], c[5], c[6]].map((v) => Number(v) || 0));
    use.set(pid, pct);
  }
  return use;
}

const watched = new Map(); // key -> state
let timer = null;
let busy = false;

function treeOf(procs, root) {
  const kids = new Map();
  for (const p of procs.values()) { if (!kids.has(p.ppid)) kids.set(p.ppid, []); kids.get(p.ppid).push(p.pid); }
  const out = [], seen = new Set(), todo = [root];
  while (todo.length) {
    const pid = todo.pop();
    if (seen.has(pid) || !procs.has(pid)) continue;
    seen.add(pid);
    out.push(procs.get(pid));
    todo.push(...(kids.get(pid) || []));
  }
  return out;
}

async function sample() {
  if (busy || !watched.size) return;
  busy = true;
  try {
    const [procs, gpu] = await Promise.all([processes(), gpuByPid()]);
    const now = Date.now();
    for (const w of watched.values()) {
      const rootPid = w.root();
      const tree = rootPid ? treeOf(procs, rootPid) : [];
      // CPU: time used since the last sample by processes seen both times (new ones count from their start).
      let cpuSecs = 0;
      const seen = new Map();
      for (const p of tree) { seen.set(p.pid, p.cpu); cpuSecs += Math.max(0, p.cpu - (w.lastCpu.get(p.pid) ?? 0)); }
      w.lastCpu = seen;
      const dt = (now - w.lastAt) / 1000;
      w.lastAt = now;
      const pct = dt > 0 ? (100 * cpuSecs) / dt : 0; // % of one core
      const mb = tree.reduce((s, p) => s + p.ws, 0) / 1048576;
      const toolMb = tree.filter((p) => p.pid !== rootPid).reduce((s, p) => s + p.ws, 0) / 1048576;
      const gpuPct = gpu ? Math.max(0, ...tree.map((p) => (gpu.has(p.pid) ? gpu.get(p.pid) || 1 : 0))) : 0;
      const live = {
        cpu: { on: !w.first && pct >= CPU_ON, pct: Math.round(pct / CORES) }, // shown as % of the whole CPU
        ram: { on: toolMb >= RAM_ON, mb: Math.round(mb) },
        gpu: { on: gpuPct > 0, pct: gpuPct, available: gpu !== null },
        lambda: { on: tree.some((p) => p.lambda) || !!w.cloud() },
      };
      const s = w.sum;
      if (w.first) w.first = false; // the first reading counts the whole life of the processes so far: skip it
      else s.cpuCoreSecs += cpuSecs;
      if (!w.counted) w.counted = true; // the first reading has no time span yet
      else for (const k of ['cpu', 'ram', 'gpu', 'lambda']) if (live[k].on) s[k].secs += dt;
      s.cpu.peak = Math.max(s.cpu.peak, live.cpu.pct);
      s.ram.peak = Math.max(s.ram.peak, live.ram.mb);
      s.gpu.peak = Math.max(s.gpu.peak, gpuPct);
      s.gpu.available = live.gpu.available;
      w.live = live;
      try { w.onTick(live); } catch {}
    }
  } finally { busy = false; }
}

/**
 * Start watching a job. root() gives the pid of its current root process (or null), cloud() is true while
 * the bridge itself renders on Lambda (exports). Returns { stop() -> summary }.
 */
export function watchUsage(key, { root, cloud = () => false, onTick = () => {} }) {
  const w = {
    root, cloud, onTick, first: true, lastCpu: new Map(), lastAt: Date.now(), started: Date.now(), live: null,
    sum: { cpuCoreSecs: 0, cpu: { secs: 0, peak: 0 }, ram: { secs: 0, peak: 0 }, gpu: { secs: 0, peak: 0, available: true }, lambda: { secs: 0 } },
  };
  watched.set(key, w);
  if (!timer) timer = setInterval(sample, EVERY);
  sample();
  return {
    live: () => w.live,
    stop() {
      if (watched.get(key) === w) watched.delete(key);
      if (!watched.size && timer) { clearInterval(timer); timer = null; closeShell(); }
      const s = w.sum, r = (x) => Math.round(x);
      return {
        seconds: r((Date.now() - w.started) / 1000),
        cpu: { secs: r(s.cpu.secs), coreSecs: r(s.cpuCoreSecs), peak: s.cpu.peak },
        ram: { secs: r(s.ram.secs), peakMb: s.ram.peak },
        gpu: { secs: r(s.gpu.secs), peak: s.gpu.peak, available: s.gpu.available },
        lambda: { secs: r(s.lambda.secs) },
      };
    },
  };
}
