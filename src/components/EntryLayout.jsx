import React from 'react';
import '../styles/home.css';
import '../styles/entry.css';

// Two windows in two time zones, joined by a tin-can telephone.
function TwoWindows() {
  return (
    <svg className="entry-scene" viewBox="24 40 432 326" aria-hidden="true">
      <g transform="translate(46 52)">
        <rect className="scene-frame" width="164" height="196" rx="10" />
        <clipPath id="entry-day"><rect x="12" y="12" width="140" height="172" rx="4" /></clipPath>
        <g clipPath="url(#entry-day)">
          <rect className="scene-day" x="12" y="12" width="140" height="172" />
          <circle className="scene-sun" cx="112" cy="52" r="17" />
          <path className="scene-cloud" d="M28 74h46a10 10 0 0 0-3-19 15 15 0 0 0-28-3 11 11 0 0 0-15 22Z" />
          <path className="scene-hill-back" d="M12 142c30-28 52-26 78-8 20 14 40 10 62-8v58H12Z" />
          <path className="scene-hill" d="M12 166c34-18 70-14 140 0v18H12Z" />
          <path className="scene-tree" d="m52 164 12-34 12 34Zm20 6 9-26 9 26Z" />
        </g>
        <path className="scene-bar" d="M82 12v172M12 92h140" />
        <rect className="scene-sill" x="-10" y="194" width="184" height="13" rx="4" />
        <path className="scene-pot" d="M12 170h28l-4 24H16Z" />
        <path className="scene-leaf" d="M26 170c-14-10-15-24-9-32 9 6 12 18 9 32Zm0 0c-1-18 6-30 17-33 3 13-4 27-17 33Z" />
      </g>
      <g transform="translate(270 112)">
        <rect className="scene-frame" width="164" height="196" rx="10" />
        <clipPath id="entry-night"><rect x="12" y="12" width="140" height="172" rx="4" /></clipPath>
        <g clipPath="url(#entry-night)">
          <rect className="scene-night" x="12" y="12" width="140" height="172" />
          <path className="scene-moon" d="M58 32a20 20 0 1 0 17 30 17 17 0 0 1-17-30Z" />
          <path className="scene-star" d="M112 34h3v3h-3zM132 62h3v3h-3zM98 78h2v2h-2zM30 88h3v3h-3zM124 100h2v2h-2z" />
          <path className="scene-city" d="M12 184v-52h22v-16h24v30h18v-44h26v28h20v-18h30v72Z" />
          <path className="scene-lit" d="M40 126h5v6h-5zM40 140h5v6h-5zM84 112h5v6h-5zM94 124h5v6h-5zM84 138h5v6h-5zM130 122h5v6h-5zM130 138h5v6h-5zM20 146h5v6h-5z" />
        </g>
        <path className="scene-bar" d="M82 12v172M12 92h140" />
        <rect className="scene-sill" x="-10" y="194" width="184" height="13" rx="4" />
        <path className="scene-mug" d="M118 170h26v18a6 6 0 0 1-6 6h-14a6 6 0 0 1-6-6Zm26 5h4a6 6 0 0 1 0 12h-4" />
      </g>
      <path className="scene-string" d="M196 240C214 356 256 372 280 300" />
      <rect className="scene-can" x="180" y="221" width="23" height="25" rx="4" />
      <rect className="scene-can" x="270" y="281" width="23" height="25" rx="4" />
      <path className="scene-can-line" d="M180 229h23M180 238h23M270 289h23M270 298h23" />
    </svg>
  );
}

export default function EntryLayout({ title, intro, wide = false, children }) {
  return (
    <div className={`entry ${wide ? 'is-wide' : ''}`}>
      {!wide && (
        <div className="entry-side">
          <p className="entry-brand">Lovi</p>
          <TwoWindows />
          <p className="entry-side-text">One small place for the two of you, wherever you each are.</p>
        </div>
      )}
      <main className="entry-main">
        <div className="entry-body">
          <h1 className="entry-title">{title}</h1>
          {intro && <p className="entry-intro">{intro}</p>}
          {children}
        </div>
      </main>
    </div>
  );
}
