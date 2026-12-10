// Live preview for the Video Editor: the real "Edit" composition (remotion/src/Edit.tsx, the same
// code the final render uses) in a Remotion Player, so the edit can be watched with its
// whiteboards, cards and captions straight from work/edit.json, with nothing rendered.
//
// The bridge bundles this file (esbuild, from remotion/node_modules) and serves it at
// /api/live/<token>/ inside an iframe of the Studio page. The page drives it with postMessage:
//   in:  {type:'props', props} {type:'seek', t} {type:'play'} {type:'pause'} {type:'toggle'}
//        {type:'rate', r} {type:'volume', v} {type:'mute', muted}
//   out: {type:'ready'} {type:'state', t, playing, duration} {type:'error', message}
// Only the parent page may talk to it (event.source === window.parent).
import React, {useEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {Player, PlayerRef} from '@remotion/player';
import {Edit, EditProps} from '../../remotion/src/Edit';
import {Testimonial} from '../../remotion/src/Testimonial';
import {AlumniStory} from '../../remotion/src/AlumniStory';
// Alumni stories (work/alumni.json): shots + whiteboard boards, also 1080 x 1920.
const isAlumni = (p: unknown) => !!p && Array.isArray((p as {shots?: unknown}).shots) && Array.isArray((p as {boards?: unknown}).boards);
// Testimonial videos (work/testimonial.json) are drawn by their own composition, 1080 x 1920.
const isTestimonial = (p: unknown) => !!p && Array.isArray((p as {shots?: unknown}).shots) && typeof (p as {src?: unknown}).src === 'string';

type Msg =
  | {type: 'props'; props: EditProps}
  | {type: 'seek'; t: number}
  | {type: 'play'} | {type: 'pause'} | {type: 'toggle'}
  | {type: 'rate'; r: number}
  | {type: 'volume'; v: number}
  | {type: 'mute'; muted: boolean};

const post = (m: Record<string, unknown>) => window.parent.postMessage(m, '*');

// Shown by the Player when the composition throws while drawing: tells the Studio page, which shows
// the message and loads the preview again on the next change to the edit.
const Failed: React.FC<{error: Error}> = ({error}) => {
  useEffect(() => { post({type: 'error', message: `The preview could not draw this edit: ${error.message}`}); }, [error]);
  return null;
};

const App: React.FC = () => {
  const ref = useRef<PlayerRef>(null);
  const [props, setProps] = useState<EditProps | null>(null);
  const [rate, setRate] = useState(1);
  const pending = useRef<Msg[]>([]); // seeks / plays that arrive before the first props

  const fps = props?.fps || 30;
  const frames = Math.max(1, Math.round(props?.durationInFrames || 1));
  const portrait = props?.format === '9:16' || isTestimonial(props) || isAlumni(props);

  const send = () => {
    const p = ref.current;
    if (!p) return;
    post({type: 'state', t: p.getCurrentFrame() / fps, playing: p.isPlaying(), duration: frames / fps});
  };

  const apply = (m: Msg) => {
    const p = ref.current;
    if (!p) { pending.current.push(m); return; }
    if (m.type === 'seek') p.seekTo(Math.max(0, Math.min(frames - 1, Math.round(m.t * fps))));
    else if (m.type === 'play') p.play();
    else if (m.type === 'pause') p.pause();
    else if (m.type === 'toggle') p.toggle();
    else if (m.type === 'volume') p.setVolume(Math.max(0, Math.min(1, m.v)));
    else if (m.type === 'mute') { if (m.muted) p.mute(); else p.unmute(); }
    send();
  };
  const applyRef = useRef(apply);
  applyRef.current = apply;

  useEffect(() => {
    const on = (e: MessageEvent) => {
      if (e.source !== window.parent || !e.data || typeof e.data !== 'object') return;
      const m = e.data as Msg;
      if (m.type === 'props') setProps(m.props);
      else if (m.type === 'rate') setRate(Number(m.r) || 1);
      else applyRef.current(m);
    };
    window.addEventListener('message', on);
    post({type: 'ready'});
    return () => window.removeEventListener('message', on);
  }, []);

  // Once the player exists: run what was waiting, and report the time as it plays.
  useEffect(() => {
    const p = ref.current;
    if (!p) return;
    const q = pending.current.splice(0);
    q.forEach((m) => applyRef.current(m));
    const evs = ['frameupdate', 'seeked', 'play', 'pause', 'ended', 'ratechange'] as const;
    evs.forEach((ev) => p.addEventListener(ev, send));
    const err = (e: {detail: {error: Error}}) => post({type: 'error', message: e.detail?.error?.message || 'The preview failed.'});
    p.addEventListener('error', err);
    send();
    return () => { evs.forEach((ev) => p.removeEventListener(ev, send)); p.removeEventListener('error', err); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props == null, fps, frames]);

  if (!props) return null;
  return (
    <Player
      ref={ref}
      component={(isAlumni(props) ? AlumniStory : isTestimonial(props) ? Testimonial : Edit) as unknown as React.FC<Record<string, unknown>>}
      inputProps={props as unknown as Record<string, unknown>}
      durationInFrames={frames}
      fps={fps}
      compositionWidth={portrait ? 1080 : 1920}
      compositionHeight={portrait ? 1920 : 1080}
      playbackRate={rate}
      controls={false}
      clickToPlay={false}
      doubleClickToFullscreen={false}
      spaceKeyToPlayOrPause={false}
      bufferStateDelayInMilliseconds={300}
      errorFallback={({error}) => <Failed error={error} />}
      acknowledgeRemotionLicense
      style={{width: '100%', height: '100%'}}
    />
  );
};

// A drawing error (for example edit.json missing a list the composition expects) would otherwise
// leave a black frame: report it, so the Studio page shows it and loads the preview again on the next change.
class Guard extends React.Component<{children: React.ReactNode}, {failed: boolean}> {
  state = {failed: false};
  static getDerivedStateFromError() { return {failed: true}; }
  componentDidCatch(e: Error) { post({type: 'error', message: `The preview could not draw this edit: ${e.message}`}); }
  render() { return this.state.failed ? null : this.props.children; }
}
window.addEventListener('error', (e) => post({type: 'error', message: e.message}));
createRoot(document.getElementById('root')!).render(<Guard><App /></Guard>);
