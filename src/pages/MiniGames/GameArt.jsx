import React from 'react';

/** Our own little drawings for the game pieces and the garden cards. Each fits a 48 x 48 square. */
const petals = (n, rx, ry, out, fill) => Array.from({ length: n }, (_, i) => <ellipse key={i} cx="24" cy={20 - out} rx={rx} ry={ry} fill={fill} transform={`rotate(${(360 / n) * i} 24 20)`} />);
const stem = <path d="M24 26V45" stroke="#4F7F52" strokeWidth="3" strokeLinecap="round" />;
const leaves = <path d="M24 40c-7 0-9-4-10-7 6 0 9 2 10 7Zm0-2c1-5 4-7 10-7-1 4-4 7-10 7Z" fill="#6E9E6A" />;
const cup = (body, drink, foam) => (
  <>
    <path d="M35 21h3a5.500 5.500 0 0 1 0 11h-4" fill="none" stroke={body} strokeWidth="3.500" />
    <path d="M9 17h27l-2 17a6 6 0 0 1-6 5H17a6 6 0 0 1-6-5Z" fill={body} />
    <ellipse cx="22.500" cy="17" rx="13.500" ry="4.500" fill={drink} /><path d="M22.500 20c-3-1.500-4-2.500-4-3.600 0-1.600 2.700-1.800 4-.4 1.300-1.400 4-1.200 4 .4 0 1.100-1 2.100-4 3.600Z" fill={foam} />
    <ellipse cx="22.500" cy="41.500" rx="15" ry="2.500" fill="#000" opacity=".1" />
  </>
);
const face = (dark) => <><circle cx="18.500" cy="26" r="1.900" fill={dark} /><circle cx="29.500" cy="26" r="1.900" fill={dark} /><path d="M21 31.500q3 2.500 6 0" fill="none" stroke={dark} strokeWidth="1.800" strokeLinecap="round" /></>;

const ART = {
  matcha: cup('#F3EBDC', '#8FB36A', '#F7F9E8'),
  coffee: cup('#B5533C', '#5B3726', '#F0DCC0'),
  heart: <path d="M24 41C10 31 6 25 6 18.500 6 12 11 8 16 8c3.500 0 6.500 2 8 5 1.500-3 4.500-5 8-5 5 0 10 4 10 10.500C42 25 38 31 24 41Z" fill="#CF4B4B" />,
  star: <path d="m24 5 5.600 12 13 1.600-9.600 9 2.500 13L24 34.200 12.500 40.600l2.500-13-9.600-9 13-1.600Z" fill="#E2A032" stroke="#E2A032" strokeWidth="2" strokeLinejoin="round" />,
  strawberry: <><path d="M24 43C13 38 8 28 9 20c.8-5 6-7 15-7s14.200 2 15 7c1 8-4 18-15 23Z" fill="#CF3F45" /><path d="M24 15c-5 3-10 2-12-1 4-1 5-3 7-4l5-5 5 5c2 1 3 3 7 4-2 3-7 4-12 1Z" fill="#5E9458" />{[[17, 22], [24, 25], [31, 22], [20, 31], [28, 31], [24, 37]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="1.100" ry="1.700" fill="#F6DDA0" />)}</>,
  blueberry: <><circle cx="24" cy="26" r="16" fill="#4A63A0" /><path d="m24 12 3 5 6-.500-3 5 3 5-6-.500-3 5-3-5-6 .500 3-5-3-5 6 .500Z" fill="#2F4475" transform="translate(0 -2) scale(1 .95)" /><path d="M12 29a13 13 0 0 0 6 8" fill="none" stroke="#8EA3D6" strokeWidth="2.500" strokeLinecap="round" /></>,
  bear: <><circle cx="12" cy="13" r="6.500" fill="#9A6A43" /><circle cx="36" cy="13" r="6.500" fill="#9A6A43" /><circle cx="24" cy="25" r="17" fill="#B07F55" /><ellipse cx="24" cy="31" rx="8" ry="6" fill="#E9CFA9" /><ellipse cx="24" cy="28" rx="2.500" ry="1.700" fill="#3B2A22" />{face('#3B2A22')}</>,
  bunny: <><ellipse cx="17" cy="11" rx="4.500" ry="10" fill="#EFE6DC" stroke="#CDBFB0" /><ellipse cx="31" cy="11" rx="4.500" ry="10" fill="#EFE6DC" stroke="#CDBFB0" /><ellipse cx="17" cy="12" rx="2" ry="7" fill="#EDB5B0" /><ellipse cx="31" cy="12" rx="2" ry="7" fill="#EDB5B0" /><circle cx="24" cy="28" r="15" fill="#F7F0E8" stroke="#CDBFB0" />{face('#4A3C36')}<path d="M22.500 28.500h3L24 30Z" fill="#D98880" /></>,
  cross: <path d="M11 11 37 37M37 10.500 11 37.500" fill="none" stroke="#B24B3A" strokeWidth="7" strokeLinecap="round" />,
  ring: <circle cx="24" cy="24" r="14.500" fill="none" stroke="#3C6E99" strokeWidth="7" />,

  daisy: <>{stem}{leaves}{petals(10, 3.200, 7, 8, '#fff')}<g fill="none" stroke="#D8CDBD" strokeWidth=".7">{petals(10, 3.200, 7, 8, 'none')}</g><circle cx="24" cy="20" r="5" fill="#E9B53B" /></>,
  tulip: <>{stem}{leaves}<path d="M13 9c4 1 6 4 6 4l5-8 5 8s2-3 6-4c1 12-2 19-11 19S12 21 13 9Z" fill="#D9536F" /><path d="M24 5c4 6 5 15 0 23-5-8-4-17 0-23Z" fill="#EC7F93" /></>,
  sunflower: <>{stem}{leaves}{petals(14, 3, 6.500, 10, '#EFB52E')}<circle cx="24" cy="20" r="8" fill="#6B4226" /><circle cx="24" cy="20" r="4.500" fill="#8A5A35" /></>,
  bluebell: <><path d="M14 45C16 26 20 10 34 9" fill="none" stroke="#4F7F52" strokeWidth="3" strokeLinecap="round" />{[[34, 9], [26, 14], [20, 23]].map(([x, y], i) => <path key={i} d={`M${x} ${y}c6 2 7 8 6 13l-3-2-3 3-3-3-3 2c-1-6 1-12 6-13Z`} fill={['#6C7FD0', '#5468BE', '#4356A8'][i]} />)}</>,
  lavender: <><path d="M24 16V45" stroke="#5E8C5A" strokeWidth="2.500" strokeLinecap="round" />{leaves}{[5, 10, 15, 20, 25].map((y, i) => <g key={y} fill={i % 2 ? '#8E6BB5' : '#A98BCB'}><ellipse cx="19.500" cy={y + 2} rx="4.500" ry="3" transform={`rotate(24 19.500 ${y + 2})`} /><ellipse cx="28.500" cy={y + 2} rx="4.500" ry="3" transform={`rotate(-24 28.500 ${y + 2})`} /></g>)}<ellipse cx="24" cy="5" rx="3" ry="4" fill="#A98BCB" /></>,
  poppy: <>{stem}{leaves}{petals(4, 9.500, 8.500, 6, '#D8452F')}<circle cx="24" cy="20" r="4.500" fill="#33241E" /><circle cx="24" cy="20" r="1.800" fill="#8FAE5C" /></>,
  cactus: <><path d="M20 36V13a5 5 0 0 1 10 0v23Z" fill="#5C9464" /><path d="M20 28h-4a5 5 0 0 1-5-5v-3M30 25h3a5 5 0 0 0 5-5v-3" fill="none" stroke="#5C9464" strokeWidth="5" strokeLinecap="round" /><path d="M25 14v18" stroke="#84B585" strokeWidth="1.500" strokeDasharray="2 3" /><circle cx="25" cy="7.500" r="3.500" fill="#E77F92" /><path d="M13 34h24l-3 11H16Z" fill="#C0683F" /></>,
  mushroom: <><path d="M19 24h10l2 17a4 4 0 0 1-4 4h-6a4 4 0 0 1-4-4Z" fill="#F1E3CC" /><path d="M5 26C5 13 13 6 24 6s19 7 19 20c0 2-38 2-38 0Z" fill="#C8452F" /><circle cx="17" cy="16" r="3.500" fill="#FBF1E3" /><circle cx="29" cy="13" r="2.700" fill="#FBF1E3" /><circle cx="34" cy="21" r="3" fill="#FBF1E3" /></>,
  clover: <><path d="M24 24q-1 13 5 21" fill="none" stroke="#3E7B4B" strokeWidth="3" strokeLinecap="round" />{[45, 135, 225, 315].map((r) => <path key={r} d="M24 22C13 15 14 4 20 5c2 0 4 2 4 4 0-2 2-4 4-4 6-1 7 10-4 17Z" fill={r % 90 && r < 200 ? '#58A063' : '#478A54'} transform={`rotate(${r} 24 22)`} />)}</>,
  fern: <><path d="M12 45C15 28 22 14 37 5" fill="none" stroke="#3C6B45" strokeWidth="2.500" strokeLinecap="round" />{[[14, 37, 9], [17, 30, 10], [21, 23, 9], [26, 16, 7.500], [31, 10.500, 5]].map(([x, y, l], i) => <g key={i} fill={i % 2 ? '#6BA36A' : '#548E58'}><ellipse cx={x + l * 0.8} cy={y + 2} rx={l} ry="3" transform={`rotate(12 ${x} ${y})`} /><ellipse cx={x - l * 0.55} cy={y - 3} rx={l * 0.8} ry="2.800" transform={`rotate(48 ${x} ${y})`} /></g>)}</>
};

export const PIECE_SETS = [
  { id: 'cafe', name: 'Café', pieces: ['matcha', 'coffee'] },
  { id: 'love', name: 'Heart and star', pieces: ['heart', 'star'] },
  { id: 'berries', name: 'Berries', pieces: ['strawberry', 'blueberry'] },
  { id: 'animals', name: 'Bear and bunny', pieces: ['bear', 'bunny'] },
  { id: 'classic', name: 'X and O', pieces: ['cross', 'ring'] }
];

export default function GameArt({ name, size, label }) {
  return <svg className="g-art" viewBox="0 0 48 48" width={size} height={size} {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>{ART[name]}</svg>;
}
