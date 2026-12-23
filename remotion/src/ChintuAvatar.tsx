// Instagram profile picture for the Telugu paper-animation channel: Chintu laughing, head and shoulders,
// on a sky-blue paper background. Same paper cut-out pieces, filters and palette as Chintu.tsx.
// 1080x1080, one frame. Instagram crops it to a circle, so everything that matters sits inside the
// middle circle (radius ~500).
import React from 'react';
import {AbsoluteFill} from 'remotion';
import {CHINTU, Cloud, Defs, Kid, Line, Piece, ell} from './Chintu';

const S = 1080;

export const ChintuAvatar: React.FC = () => {
  // Kid draws with feet at (0,0) and the top of the hair near y=-530; the shoulders are at y=-300.
  // Scale 2.45 and move it so the face sits a little above the centre and the shoulders fill the bottom.
  const k = 3.0, hy = 470, cx = S / 2, cy = hy + 398 * k;
  return (
    <AbsoluteFill style={{background: '#7FD3FF'}}>
      <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`}>
        <Defs />
        <defs>
          <radialGradient id="avbg" cx="0.5" cy="0.42" r="0.7">
            <stop offset="0" stopColor="#CFF1FF" />
            <stop offset="0.55" stopColor="#7FD3FF" />
            <stop offset="1" stopColor="#3FB6F5" />
          </radialGradient>
        </defs>
        <rect width={S} height={S} fill="url(#avbg)" />
        <rect width={S} height={S} fill="url(#mkbg)" />
        {/* paper sun-burst rays behind the head */}
        <g opacity={0.35}>
          {Array.from({length: 16}).map((_, i) => {
            const a = (i / 16) * Math.PI * 2, b = a + Math.PI / 32;
            const r = 760;
            return <path key={i} d={`M${cx},${hy} L${cx + r * Math.cos(a)},${hy + r * Math.sin(a)} L${cx + r * Math.cos(b)},${hy + r * Math.sin(b)} Z`} fill="#FFFFFF" />;
          })}
        </g>
        <Cloud x={60} y={250} k={0.62} />
        <Cloud x={735} y={245} k={0.46} />
        <Cloud x={830} y={690} k={0.42} c="#F4FBFF" />
        <Cloud x={40} y={720} k={0.38} c="#F4FBFF" />
        <g transform={`translate(${cx},${cy}) scale(${k})`}>
          <Kid s={CHINTU} mouth="laugh" smileEyes brows="up" tilt={-5} raiseL={14} raiseR={14} />
        </g>
        {/* laugh marks beside the head */}
        <g transform={`translate(${cx},${hy})`}>
          {[-1, 1].map((sd) => (
            <g key={sd}>
              <Line d={`M${sd * 330},-150 L${sd * 384},-196`} w={15} c="#FF3B30" />
              <Line d={`M${sd * 356},-50 L${sd * 426},-62`} w={15} c="#FF3B30" />
              <Line d={`M${sd * 336},50 L${sd * 394},82`} w={15} c="#FF3B30" />
            </g>
          ))}
        </g>
        <Piece d={ell(cx + 255, 175, 44, 44)} fill="#FFD54A" flat />
        <rect width={S} height={S} filter="url(#paper)" />
        <rect width={S} height={S} fill="url(#vig)" />
      </svg>
    </AbsoluteFill>
  );
};
