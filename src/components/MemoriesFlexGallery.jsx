import React, { useState } from 'react';
import { Pause, Play, Maximize2 } from 'lucide-react';
import FlexCarousel from './ui/FlexCarousel';
import { playPopSound } from '../utils/soundEffects';

const LOOKS = [['flat', 'Flat'], ['liquid', 'Soft'], ['ribbon', 'Ribbon'], ['vortex', 'Swirl'], ['arch', 'Arch']];

/** The couple's photos in a row you can drag, drawn with WebGL. */
export default function MemoriesFlexGallery({ photos, onOpen }) {
  const [look, setLook] = useState('flat');
  const [autoplay, setAutoplay] = useState(false);
  const [index, setIndex] = useState(0);
  const items = React.useMemo(() => photos.map((p) => ({
    src: p.imageUrl, title: p.title, subtitle: [p.date, p.location].filter(Boolean).join(', '), alt: p.title
  })), [photos]);

  return (
    <div className="memories-slide">
      <div className="memories-stage">
        <FlexCarousel items={items} preset={look === 'flat' ? 'liquid' : look} bend={look === 'flat' ? 0 : undefined} fit="natural" intro="rise" cardHeight={0.72} gap={16} radius={14} squeeze={0.25} focusOnClick captions autoplay={autoplay} interval={3.5} onChange={setIndex} />
      </div>
      <div className="memories-slide-bar">
        <button type="button" className="btn-outline" onClick={() => onOpen(Math.min(index, photos.length - 1))}><Maximize2 size={16} /> Open</button>
        <button type="button" className="btn-outline" onClick={() => { playPopSound(); setAutoplay(!autoplay); }}>{autoplay ? <Pause size={16} /> : <Play size={16} />} {autoplay ? 'Stop' : 'Play'}</button>
        <label>Movement
          <select value={look} onChange={(e) => { playPopSound(); setLook(e.target.value); }}>{LOOKS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select>
        </label>
      </div>
    </div>
  );
}
