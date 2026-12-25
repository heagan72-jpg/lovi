import React, { useState, useEffect, lazy, Suspense } from 'react';
import { useApp } from '../../context/AppContext';
import LoveTacToe from './LoveTacToe';
import MemoryGarden from './MemoryGarden';
import WouldYouRather from './WouldYouRather';
import DoodleBoard from './DoodleBoard';
import CoupleQuiz from './CoupleQuiz';
import KitchenPreviewBanner from './KitchenPreviewBanner';
import GamePreview from './GamePreview';
import { readSavedGame, usePlayers } from './useSharedGame';
import '../../styles/games.css';
import { AbstractCubeIsometricLoader } from '@/components/ui/abstract-cube-isometric-loader';

const OvercookedKitchen = lazy(() => import('./OvercookedKitchen'));

export default function MiniGamesHub() {
  const { openWatchTogether } = useApp();
  const { me, room, players, partnerOnline } = usePlayers();
  const [activeGame, setActiveGame] = useState(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('game') === 'kitchen' || params.get('room')) {
        setActiveGame('kitchen');
      }
    }
  }, []);

  const games = [
    { id: 'kitchen', title: 'Overcooked Kitchen', desc: 'Chop, fry and serve together before the customers walk out.' },
    { id: 'tactoe', title: 'Three in a row', desc: 'You each have three pieces. Place a fourth and your oldest one leaves.', saved: 'lovetactoe' },
    { id: 'doodle', title: 'Draw together', desc: 'Draw on one paper, or guess the drawing before time runs out.' },
    { id: 'rather', title: 'This or that', desc: 'Pick your side, then guess what your partner picked.' },
    { id: 'memory', title: 'Memory garden', desc: 'Find two of the same flower and plant it in your garden.', saved: 'memorygarden' },
    { id: 'quiz', title: 'Couple quiz', desc: 'Both answer in a sealed letter, then open them together.' },
    { id: 'cinema', title: 'Watch together', desc: 'A YouTube video that plays at the same moment for both of you.' }
  ];
  const open = (id) => { if (id === 'cinema') openWatchTogether(); else setActiveGame(id); };
  const surprise = () => { const quick = games.filter((g) => g.id !== 'kitchen' && g.id !== 'cinema'); open(quick[Math.floor(Math.random() * quick.length)].id); };
  const won = (g) => { const t = g.saved && readSavedGame(g.saved, room)?.total; return Array.isArray(t) && t[0] + t[1] > 0 ? `${players[me].name} ${t[me]}, ${players[1 - me].name} ${t[1 - me]}` : null; };

  if (activeGame === 'kitchen') {
    return (
      <Suspense fallback={
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '60vh', gap: '1.25rem', color: 'var(--text-muted)' }}>
          <AbstractCubeIsometricLoader dotSize={5.5} gap={4} speed={1.2} bloom color="var(--primary, #E07A5F)" />
          <span style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-main)' }}>Opening the kitchen…</span>
        </div>
      }>
        <div className="page-container animate-fade-in"><OvercookedKitchen onBack={() => setActiveGame(null)} /></div>
      </Suspense>
    );
  }
  if (activeGame === 'quiz') return <div className="page-container animate-fade-in"><CoupleQuiz onBack={() => setActiveGame(null)} /></div>;
  if (activeGame === 'tactoe') return <div className="page-container animate-fade-in"><LoveTacToe onBack={() => setActiveGame(null)} /></div>;
  if (activeGame === 'memory') return <div className="page-container animate-fade-in"><MemoryGarden onBack={() => setActiveGame(null)} /></div>;
  if (activeGame === 'rather') return <div className="page-container animate-fade-in"><WouldYouRather onBack={() => setActiveGame(null)} /></div>;
  if (activeGame === 'doodle') return <div className="page-container animate-fade-in"><DoodleBoard onBack={() => setActiveGame(null)} /></div>;

  return (
    <div className="page-container animate-fade-in games-page">
      <header className="games-head">
        <div>
          <h1>What shall we play?</h1>
          <p>{partnerOnline ? `${players[1 - me].name} is online, so you can play on two phones.` : `${players[1 - me].name} is away. The small games also work on one phone.`}</p>
        </div>
        <button type="button" className="g-btn is-main" onClick={surprise}>Pick one for us</button>
      </header>
      <div className="games-list">
        {games.map((g) => (
          <button key={g.id} type="button" className={`game-tile is-${g.id}`} onClick={() => open(g.id)}>
            <span className="game-tile-picture" aria-hidden="true">{g.id === 'kitchen' ? <KitchenPreviewBanner /> : <GamePreview id={g.id} />}</span>
            <span className="game-tile-text"><strong>{g.title}</strong><span>{g.desc}</span>{won(g) && <span className="game-tile-wins">Won: {won(g)}</span>}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
