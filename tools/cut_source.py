"""Build the cut source (the kept pieces of a clip, back to back) OFF this PC's CPU.

    import sys; sys.path.insert(0, r'D:/Editing/tools')
    from cut_source import build
    build('sdr.mp4', segs, 'source_30cfr.mp4', fps=30)   # segs = [{'from': s, 'to': s}, ...] (seconds, frame-snapped)

or from the shell:  python tools/cut_source.py <src.mp4> <cut.json> <out.mp4>

1. AWS Lambda (editor-bridge/cut-source-cli.mjs, composition CutSource): the clip is uploaded once, Lambda
   cuts and encodes, the MP4 comes back. The laptop only uploads / downloads.
2. If the cloud fails or is not set up: ffmpeg on the graphics card (h264_nvenc), so the CPU still stays free.
3. Only if there is no NVENC: libx264 on the CPU (says so).
Never write the ffmpeg trim + concat + libx264 encode in make_source.py yourself.
"""
import json, os, subprocess, sys, tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CLI = os.path.join(ROOT, 'editor-bridge', 'cut-source-cli.mjs')


def _local(src, segs, out, fps, encoder):
    fc = []
    for i, s in enumerate(segs):
        d = s['to'] - s['from']
        fc.append(f"[0:v]trim={s['from']:.4f}:{s['to']:.4f},setpts=PTS-STARTPTS[v{i}];"
                  f"[0:a]atrim={s['from']:.4f}:{s['to']:.4f},asetpts=PTS-STARTPTS,afade=t=in:d=0.008,afade=t=out:st={d-0.008:.4f}:d=0.008[a{i}];")
    fc.append(''.join(f'[v{i}][a{i}]' for i in range(len(segs))) + f'concat=n={len(segs)}:v=1:a=1[v][a]')
    venc = (['-c:v', 'h264_nvenc', '-preset', 'p5', '-rc', 'vbr', '-cq', '16', '-b:v', '0', '-g', '12', '-bf', '0']
            if encoder == 'nvenc' else ['-c:v', 'libx264', '-crf', '12', '-g', '12', '-bf', '0', '-threads', '2'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', *(['-hwaccel', 'cuda'] if encoder == 'nvenc' else []), '-i', src,
                    '-filter_complex', ''.join(fc), '-map', '[v]', '-map', '[a]', *venc, '-pix_fmt', 'yuv420p',
                    '-fps_mode', 'cfr', '-r', str(fps), '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', out], check=True)


def build(src, segs, out, fps=30):
    """Returns 'cloud', 'gpu' or 'cpu' (where it was built)."""
    segs = [{'from': float(s['from']), 'to': float(s['to'])} for s in segs]
    src, out = os.path.abspath(src), os.path.abspath(out)
    # Local switched on in the AI editor (.compute-local): straight to the graphics card, no cloud.
    if os.path.exists(os.path.join(ROOT, '.compute-local')):
        print('Cut source: Local mode, building it on the graphics card (NVENC).', flush=True)
        try:
            _local(src, segs, out, fps, 'nvenc')
            return 'gpu'
        except subprocess.CalledProcessError:
            print('Cut source: no NVENC, building it on the CPU (slow, tell the user).', flush=True)
            _local(src, segs, out, fps, 'cpu')
            return 'cpu'
    with tempfile.NamedTemporaryFile('w', suffix='.json', delete=False) as f:
        json.dump({'fps': fps, 'segments': segs}, f)
        cutfile = f.name
    try:
        r = subprocess.run(['node', CLI, src, cutfile, out], cwd=ROOT)
    finally:
        os.unlink(cutfile)
    if r.returncode == 0:
        return 'cloud'
    print('Cut source: the cloud failed, building it on the graphics card (NVENC) instead.', flush=True)
    try:
        _local(src, segs, out, fps, 'nvenc')
        return 'gpu'
    except subprocess.CalledProcessError:
        print('Cut source: no NVENC, building it on the CPU (slow, tell the user).', flush=True)
        _local(src, segs, out, fps, 'cpu')
        return 'cpu'


if __name__ == '__main__':
    if len(sys.argv) != 4:
        sys.exit(__doc__)
    cut = json.load(open(sys.argv[2], encoding='utf8'))
    print('built on', build(sys.argv[1], cut['segments'] if isinstance(cut, dict) else cut, sys.argv[3], (cut.get('fps') if isinstance(cut, dict) else None) or 30))
