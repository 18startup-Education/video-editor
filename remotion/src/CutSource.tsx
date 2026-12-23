// The cut source on Lambda: the kept pieces of one clip, back to back, at whole frames.
// Built by tools/cut_source.py (via editor-bridge/cut-source-cli.mjs) instead of a local
// ffmpeg trim + concat + libx264 encode, so the laptop's CPU and RAM stay free.
import React from 'react';
import {AbsoluteFill, OffthreadVideo, Sequence} from 'remotion';
import {staticFile} from './media';

export type CutSourceProps = {
	src: string; // projects/<name>/work/sdr.mp4
	fps: number;
	width: number;
	height: number;
	segments: {from: number; to: number}[]; // seconds in src, already frame-snapped
	durationInFrames?: number;
};

export const cutFrames = (p: CutSourceProps) =>
	p.segments.map((s) => {
		const a = Math.round(s.from * p.fps);
		return {a, d: Math.max(1, Math.round(s.to * p.fps) - a)};
	});

export const CutSource: React.FC<CutSourceProps> = (p) => {
	let at = 0;
	return (
		<AbsoluteFill style={{backgroundColor: 'black'}}>
			{cutFrames(p).map(({a, d}, i) => {
				const el = (
					<Sequence key={i} from={at} durationInFrames={d} layout="none">
						<OffthreadVideo src={staticFile(p.src)} startFrom={a} style={{width: '100%', height: '100%'}} />
					</Sequence>
				);
				at += d;
				return el;
			})}
		</AbsoluteFill>
	);
};
