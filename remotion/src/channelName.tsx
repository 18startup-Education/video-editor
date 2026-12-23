// The channel name "చింటూ కథలు" in the flashback clouds, exactly as in the Lie Balloon (LieBalloon.tsx):
// when the clouds are closed the story clock stops for NAME_PAUSE s, the name forms out of the clouds,
// holds 0.75 s, then puffs apart as the clouds open. Every sound that starts after the freeze moves
// NAME_PAUSE s later; the voice line that runs through the freeze is cut there and resumes after it.
import React from 'react';
import {Audio, Easing, Sequence, random, useVideoConfig} from 'remotion';
import {loadFont} from '@remotion/google-fonts/BalooTammudu2';
import {staticFile} from './media';
import {Cloud, Piece} from './Chintu';

const {fontFamily: telugu} = loadFont();

export const NAME_PAUSE = 0.95;
export const CHANNEL_NAME = 'చింటూ కథలు';

const ip = (t: number, a: number, b: number, v0: number, v1: number, e: (x: number) => number = Easing.inOut(Easing.cubic)) =>
  t <= a ? v0 : t >= b ? v1 : v0 + (v1 - v0) * e((t - a) / (b - a));

/** Story time from real time: the clock stands still for NAME_PAUSE s at the freeze point F (the cut, clouds closed). */
export const storyTime = (tReal: number, F: number) => (tReal < F ? tReal : tReal < F + NAME_PAUSE ? F : tReal - NAME_PAUSE);

/** The name, drawn over the closed clouds. tt is real time, F the freeze point. Same timings as the Lie Balloon
 * (there the name starts 0.05 s after the clouds close and the clouds open 1.4 s after it starts). */
export const ChannelName: React.FC<{tt: number; F: number; step: number}> = ({tt, F, step}) => {
  const N0 = F - 0.2, N1 = N0 + 0.55, N2 = N1 + 0.75, N3 = N2 + 0.45;
  if (tt < N0 || tt >= N3) return null;
  const jit = (id: string, a = 1.4) => {
    const x = (random(`${id}x${step}`) - 0.5) * a, y = (random(`${id}y${step}`) - 0.5) * a, r = (random(`${id}r${step}`) - 0.5) * a * 0.4;
    return `translate(${x.toFixed(2)},${y.toFixed(2)}) rotate(${r.toFixed(2)} 0 0)`;
  };
  const nIn = ip(tt, N0, N1, 0, 1, Easing.out(Easing.cubic));
  const nOut = ip(tt, N2, N3, 0, 1, Easing.in(Easing.quad));
  const nScale = (0.82 + 0.18 * ip(tt, N0, N1, 0, 1, Easing.out(Easing.back(1.8)))) * (1 + 0.12 * nOut);
  const nBlur = 14 * (1 - nIn) + 12 * nOut;
  const nOpacity = nIn * (1 - nOut);
  const bob = Math.sin((tt - N0) * 3) * 6 - 30 * nOut;
  const wisp = ip(tt, N0, N1 + 0.1, 0, 1, Easing.out(Easing.quad));
  return (
    <g>
      <filter id="nameBlur" x="-20%" y="-40%" width="140%" height="180%"><feGaussianBlur stdDeviation={nBlur.toFixed(2)} /></filter>
      <g opacity={nOpacity} filter={nBlur > 0.3 ? 'url(#nameBlur)' : undefined}
        transform={`translate(960,${(560 + bob).toFixed(1)}) scale(${nScale.toFixed(3)}) ${jit('chname', 1.2)}`}>
        <text x={0} y={22} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={170} fill="#9CC6E8" stroke="#9CC6E8" strokeWidth={34} strokeLinejoin="round" opacity={0.55}>{CHANNEL_NAME}</text>
        <text x={0} y={0} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={170} fill="#FFFFFF" stroke="#FFFFFF" strokeWidth={34} strokeLinejoin="round">{CHANNEL_NAME}</text>
        <text x={0} y={0} textAnchor="middle" fontFamily={telugu} fontWeight={800} fontSize={170} fill="#E8262F" filter="url(#flat)">{CHANNEL_NAME}</text>
        <Cloud x={-560} y={70} k={0.75} c="#FFFFFF" />
        <Cloud x={330} y={80} k={0.7} c="#EAF6FF" />
      </g>
      {wisp < 1 && [[-1, -40, 1.5], [1, 30, 1.6], [-1, 90, 1.3]].map(([dir, dy, sc], i) => (
        <g key={`w${i}`} opacity={1 - wisp * 0.6}>
          <Cloud x={960 - 160 * sc + dir * (wisp * 900 - 120)} y={540 + dy} k={sc} c={i % 2 ? '#EAF6FF' : '#FFFFFF'} />
        </g>
      ))}
      {Array.from({length: 8}).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + 0.4, tw = Math.max(0, Math.sin((tt - N0) * 7 + i * 1.7));
        const x = 960 + Math.cos(a) * 640, y = 540 + Math.sin(a) * 200;
        const s = 6 + 10 * tw;
        return <Piece key={`tw${i}`} d={`M${x},${y - s * 2} L${x + s * 0.5},${y - s * 0.5} L${x + s * 2},${y} L${x + s * 0.5},${y + s * 0.5} L${x},${y + s * 2} L${x - s * 0.5},${y + s * 0.5} L${x - s * 2},${y} L${x - s * 0.5},${y - s * 0.5} Z`}
          fill={['#FFD21F', '#FF7FB0', '#8FD8FF'][i % 3]} flat marker={false} opacity={nOpacity * (0.4 + 0.6 * tw)} />;
      })}
    </g>
  );
};

type Clip = {src: string; at: number; volume?: number; dur?: number};
type TimedLine = {a: number; e: number};

/** The sound track with the pause: clips after F move NAME_PAUSE s later, a voice line running through F is cut at F
 * and resumes after the pause, long beds (music, ambience) that run through F keep playing and last NAME_PAUSE s longer. */
export const PausedAudio: React.FC<{audio: Clip[]; F: number; lines: TimedLine[]}> = ({audio, F, lines}) => {
  const {fps} = useVideoConfig();
  const fr = (s: number) => Math.round(s * fps);
  const out: React.ReactNode[] = [];
  audio.forEach((a, i) => {
    const vol = a.volume ?? 1;
    if (a.at >= F) {
      out.push(
        <Sequence key={i} from={fr(a.at + NAME_PAUSE)} durationInFrames={a.dur ? fr(a.dur) : undefined}>
          <Audio src={staticFile(a.src)} volume={vol} />
        </Sequence>,
      );
      return;
    }
    const line = /[\\/]vo[\\/]/.test(a.src) ? lines.find((l) => Math.abs(l.a - a.at) < 0.06) : undefined;
    if (line && line.e > F) {
      out.push(
        <Sequence key={i} from={fr(a.at)} durationInFrames={fr(F - a.at)}>
          <Audio src={staticFile(a.src)} volume={vol} />
        </Sequence>,
        <Sequence key={`${i}b`} from={fr(F + NAME_PAUSE)}>
          <Audio src={staticFile(a.src)} volume={vol} trimBefore={fr(F - a.at)} />
        </Sequence>,
      );
      return;
    }
    const dur = a.dur && a.at + a.dur > F ? a.dur + NAME_PAUSE : a.dur;
    out.push(
      <Sequence key={i} from={fr(a.at)} durationInFrames={dur ? fr(dur) : undefined}>
        <Audio src={staticFile(a.src)} volume={vol} />
      </Sequence>,
    );
  });
  return <>{out}</>;
};
