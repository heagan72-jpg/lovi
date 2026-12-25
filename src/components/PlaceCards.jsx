import React from 'react';

// Small drawings of the real things in Lovi. Colours come from the section colour (--sec) in shell.css.
const SCENES = {
  world: (
    <>
      <path className="sc-3" d="M0 0h260v84H0z" /><path className="sc-2" d="M0 84h260v36H0z" />
      <rect className="sc-w" x="30" y="16" width="46" height="42" rx="3" /><rect className="sc-4" x="34" y="20" width="38" height="34" /><circle className="sc-moon" cx="59" cy="31" r="6" /><path className="sc-w" d="M51 20h4v34h-4z" />
      <path className="sc-4" d="M216 40l-9 20h26l-8-20z" /><path className="sc-4" d="M218 60h4v40h-4z" /><ellipse className="sc-4" cx="220" cy="101" rx="13" ry="3" />
      <rect className="sc-1" x="88" y="52" width="104" height="38" rx="10" />
      <circle className="sc-skin" cx="124" cy="47" r="11" /><path className="sc-4" d="M112 47a12 12 0 0 1 24 0c-7-6-17-6-24 0z" /><path className="sc-w" d="M110 82c0-16 6-23 14-23s14 7 14 23z" />
      <circle className="sc-skin" cx="154" cy="47" r="11" /><path className="sc-1d" d="M142 54c-3-24 27-24 24 0-2-9-8-13-12-13s-10 4-12 13z" /><path className="sc-3" d="M140 82c0-16 6-23 14-23s14 7 14 23z" />
      <rect className="sc-1d" x="82" y="72" width="116" height="26" rx="8" /><path className="sc-4" d="M92 98h6v6h-6zM182 98h6v6h-6z" />
    </>
  ),
  games: (
    <>
      <path className="sc-3" d="M0 0h200v120H0z" /><rect className="sc-w" x="52" y="14" width="96" height="96" rx="8" transform="rotate(-5 100 62)" />
      <g transform="rotate(-5 100 62)"><path className="sc-line" d="M84 22v80M116 22v80M60 46h80M60 78h80" />
        <path className="sc-1" d="M68 29c3-5 10 0 0 9-10-9-3-14 0-9zM100 57c3-5 10 0 0 9-10-9-3-14 0-9zM132 85c3-5 10 0 0 9-10-9-3-14 0-9z" transform="translate(0 1)" />
        <circle className="sc-ring" cx="132" cy="34" r="7" /><circle className="sc-ring" cx="68" cy="62" r="7" /></g>
    </>
  ),
  photobooth: (
    <>
      <path className="sc-3" d="M0 0h200v120H0z" /><rect className="sc-4" x="34" y="14" width="96" height="106" rx="5" /><rect className="sc-w" x="42" y="20" width="80" height="13" rx="3" />
      <path className="sc-1" d="M42 40h42v66q-5 5-10 0t-11 0-11 0-10 0z" /><path className="sc-1d" d="M52 40h4v67h-4zM66 40h4v67h-4zM78 40h4v65h-4z" />
      <path className="sc-2" d="M84 40h38v72H84z" /><rect className="sc-4" x="94" y="90" width="20" height="5" rx="2" /><path className="sc-4" d="M102 95h4v17h-4z" />
      <g transform="rotate(8 158 62)"><rect className="sc-w" x="142" y="18" width="32" height="88" rx="2" /><path className="sc-1" d="M146 22h24v18h-24zM146 43h24v18h-24zM146 64h24v18h-24z" />
        <path className="sc-3" d="M153 40a5 6 0 0 1 10 0zM153 61a5 6 0 0 1 10 0zM153 82a5 6 0 0 1 10 0z" /></g>
    </>
  ),
  memories: (
    <>
      <path className="sc-3" d="M0 0h200v120H0z" /><path className="sc-string" d="M0 18q100 26 200 0" />
      <g transform="rotate(-7 68 66)"><rect className="sc-w" x="40" y="30" width="56" height="68" rx="2" /><rect className="sc-2" x="45" y="35" width="46" height="44" /><circle className="sc-moon" cx="79" cy="46" r="6" /><path className="sc-1" d="M45 79V66l14-13 12 12 7-6 13 12v8z" /><rect className="sc-4" x="65" y="23" width="6" height="14" rx="2" /></g>
      <g transform="rotate(6 138 66)"><rect className="sc-w" x="108" y="30" width="56" height="68" rx="2" /><rect className="sc-1" x="113" y="35" width="46" height="44" /><circle className="sc-skin" cx="129" cy="61" r="8" /><circle className="sc-skin" cx="143" cy="61" r="8" /><path className="sc-4" d="M119 79c0-7 4-10 10-10s7 3 7 10c0-7 3-10 8-10s9 3 9 10z" /><rect className="sc-4" x="133" y="23" width="6" height="14" rx="2" /></g>
    </>
  ),
  letters: (
    <>
      <path className="sc-3" d="M0 0h200v120H0z" />
      <g transform="rotate(-4 100 62)"><rect className="sc-w" x="38" y="24" width="124" height="78" rx="4" /><path className="sc-1" d="M38 28a4 4 0 0 1 4-4h8l-12 12zM62 24h12L46 52l-8-4zM162 98a4 4 0 0 1-4 4h-8l12-12z" opacity=".55" />
        <rect className="sc-1" x="130" y="32" width="24" height="28" rx="1" /><path className="sc-w" d="M142 43c3-5 10 0 0 9-10-9-3-14 0-9z" />
        <path className="sc-string" d="M96 38q5-5 10 0t10 0 10 0M96 45q5-5 10 0t10 0 10 0M96 52q5-5 10 0t10 0 10 0" /><path className="sc-line" d="M58 74h56M58 84h38" /></g>
    </>
  )
};

export default function PlaceCards({ places, onOpen }) {
  return (
    <div className="places">
      {places.map(({ tab, title, sub }) => (
        <button key={tab} type="button" className="place" data-sec={tab} onClick={() => onOpen(tab)}>
          <svg className="place-scene" viewBox={tab === 'world' ? '0 0 260 120' : '0 0 200 120'} preserveAspectRatio="xMidYMid slice" aria-hidden="true">{SCENES[tab]}</svg>
          <span className="place-text">
            <span className="place-title">{title}</span>
            <span className="place-sub">{sub}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
