import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import AvatarRenderer from './AvatarRenderer';
import { playsOf } from '../utils/songRadio';
import { buildRecap, recapYear, spread } from '../utils/yearRecap';
import { loadImage } from '../utils/photoboothStrip';
import { dataUrlToBlob, saveMediaToGallery } from '../utils/photoboothGalleryExport';
import { readSavedGame, usePlayers } from '../pages/MiniGames/useSharedGame';
import '../styles/recap.css';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const count = (n, one, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const TILT = [-5, 4, -2, 6, -4, 3];
const coverOf = (song) => (song.onDevice ? '' : song.src);

function Prints({ photos, className = '' }) {
  return (
    <div className={`recap-prints is-${photos.length} ${className}`}>
      {photos.map((p, i) => (
        <figure key={i} style={{ '--tilt': `${TILT[i % TILT.length]}deg`, '--i': i }}>
          <img src={p.src} alt={p.title || 'One of your photos'} />
          <figcaption>{p.when.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</figcaption>
        </figure>
      ))}
    </div>
  );
}

function wrap(ctx, text, width) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const longer = `${lines.at(-1)} ${word}`.trim();
    if (ctx.measureText(longer).width <= width || !lines.at(-1)) lines[lines.length - 1] = longer; else lines.push(word);
  }
  return lines;
}

/** The whole year as one picture, to save or send */
async function drawPoster({ year, names, facts, photos }) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350;
  const ctx = c.getContext('2d');
  await Promise.all([document.fonts.load('500 90px Newsreader'), document.fonts.load('500 36px Figtree')]).catch(() => {});
  const serif = getComputedStyle(document.documentElement).getPropertyValue('--font-serif') || 'Georgia, serif';
  const images = (await Promise.all(photos.map(p => loadImage(p.src)))).filter(Boolean);
  ctx.fillStyle = '#A8432F'; ctx.fillRect(0, 0, 1080, 1350);
  ctx.fillStyle = '#FFF6E9';
  ctx.font = `500 84px ${serif}`;
  let y = 128;
  for (const line of wrap(ctx, `${names}, ${year}`, 940)) { ctx.fillText(line, 70, y); y += 92; }
  const top = y - 30; const bottom = 1350 - 90 - facts.length * 54;
  // One photo fills the width, more are laid side by side in one or two rows
  const rows = images.length > 3 ? 2 : 1; const perRow = Math.ceil(images.length / rows); const gap = 16;
  images.forEach((img, i) => {
    const row = Math.floor(i / perRow); const inRow = Math.min(perRow, images.length - row * perRow);
    const w = (940 - gap * (inRow - 1)) / inRow; const h = (bottom - top - 40 - gap * (rows - 1)) / rows;
    const x = 70 + (i - row * perRow) * (w + gap); const at = top + row * (h + gap);
    const k = Math.max(w / img.width, h / img.height);
    ctx.drawImage(img, (img.width - w / k) / 2, (img.height - h / k) / 2, w / k, h / k, x, at, w, h);
  });
  ctx.font = `400 38px ${serif}`;
  facts.forEach((f, i) => ctx.fillText(f, 70, (images.length ? bottom + 32 : top + 90) + i * 54, 940));
  return c.toDataURL('image/jpeg', 0.92);
}

export default function YearRecap({ onClose }) {
  const { memories, letters, stickyNotes, vinylAlbums, addMemory, daysTogether } = useApp();
  const { me, myId, room, players } = usePlayers();
  const dialog = useRef(null);
  const [at, setAt] = useState(0);
  const [poster, setPoster] = useState('');
  const [note, setNote] = useState('');
  const mine = players[me]; const theirs = players[1 - me];
  const year = recapYear();
  const names = `${mine.name} & ${theirs.name}`;

  const recap = useMemo(() => {
    let gone = [];
    try { gone = JSON.parse(localStorage.getItem('lovi_deleted_memories')) || []; } catch { /* none */ }
    const deleted = new Set(gone.map(String));
    return buildRecap({ year, myId, memories: (memories || []).filter(m => m && !deleted.has(String(m.id))), letters: letters || [], notes: stickyNotes || [], songs: vinylAlbums || [], plays: playsOf(year) });
  }, [year, myId, memories, letters, stickyNotes, vinylAlbums]);
  const wins = ['lovetactoe', 'memorygarden'].map(id => readSavedGame(id, room)?.total).filter(Array.isArray).reduce((a, t) => [a[0] + t[0], a[1] + t[1]], [0, 0]);

  const { photos, letters: mail, songs, top } = recap;
  const letterCount = mail.mine + mail.theirs;
  const booth = photos.filter(p => p.booth).length;
  const facts = [
    photos.length && `${count(photos.length, 'photo')}${recap.fullest === null ? '' : `, and ${MONTHS[recap.fullest]} was our fullest month`}`,
    letterCount && `${count(letterCount, 'letter')} to each other`,
    top[0] ? `${top[0].title}, played ${top[0].n} times` : songs.length && `${count(songs.length, 'song')} for our playlist`,
    daysTogether > 0 && `${count(daysTogether, 'day')} together`
  ].filter(Boolean);
  const isThin = recap.total < 3;

  const pages = [
    { id: 'cover', body: (
      <>
        {photos.length > 0 ? <Prints photos={spread(photos, 3)} className="is-fan" /> : <div className="recap-pair"><AvatarRenderer avatar={mine.avatar} size={130} /><AvatarRenderer avatar={theirs.avatar} size={130} /></div>}
        <h2>Our {year}</h2>
        <p>{isThin ? `There isn't much from ${year} in Lovi yet. Save a photo, a letter or a song, and this story grows with it.` : names}</p>
      </>
    ) },
    !isThin && photos.length > 3 && { id: 'photos', body: (
      <>
        <Prints photos={spread(photos, 6)} />
        <h2>{count(photos.length, 'photo')} we kept</h2>
        {booth > 0 && <p>{booth === photos.length ? 'All of them' : `${booth} of them`} from our photobooth.</p>}
      </>
    ) },
    !isThin && { id: 'days', body: (
      <>
        <div className="recap-year" role="img" aria-label={`Calendar of ${year}: something was saved on ${recap.days.flat().filter(Boolean).length} days`}>
          {recap.days.map((days, m) => (
            <div key={m} className={recap.fullest === m ? 'is-fullest' : ''}>
              <span>{MONTHS[m].slice(0, 3)}</span>
              <div>{days.map((n, d) => <i key={d} className={n ? (n > 2 ? 'is-full' : 'is-on') : ''} />)}</div>
            </div>
          ))}
        </div>
        <h2>{recap.fullest === null ? `${count(recap.total, 'moment')} together` : `${MONTHS[recap.fullest]} was our fullest month`}</h2>
        <p>Every coloured day is one when we saved something.</p>
      </>
    ) },
    !isThin && letterCount + mail.notes > 0 && { id: 'letters', body: (
      <>
        <div className="recap-mail" aria-hidden="true">{Array.from({ length: Math.min(5, Math.max(1, letterCount || mail.notes)) }, (_, i) => <span key={i} style={{ '--tilt': `${TILT[i]}deg`, '--i': i }} />)}</div>
        <h2>{count(mail.words, 'word')} written to each other</h2>
        <p>
          {letterCount > 0 && <>{mine.name} wrote {count(mail.mine, 'letter')} and {theirs.name} wrote {mail.theirs}.</>}
          {mail.notes > 0 && ` ${count(mail.notes, 'little note')} on the wall.`}
        </p>
      </>
    ) },
    !isThin && (top.length > 0 || songs.length > 0) && { id: 'songs', body: (
      <>
        <div className="recap-covers">{(top.length > 0 ? top : spread(songs, 6)).filter(coverOf).map((s, i) => <img key={i} src={s.src} alt={`${s.title}, ${s.subtitle || ''}`} style={{ '--i': i }} />)}</div>
        <h2>{top[0] ? `${top[0].title} stayed on repeat` : `${count(songs.length, 'new song')} in our playlist`}</h2>
        <p>{top[0] ? `This phone played it ${top[0].n} times.` : recap.artist ? `More from ${recap.artist} than from anyone else.` : `By ${count(new Set(songs.map(x => x.subtitle || x.artist)).size, 'artist')}.`}</p>
      </>
    ) },
    !isThin && wins[0] + wins[1] > 0 && { id: 'games', body: (
      <>
        <div className="recap-pair">
          {[me, 1 - me].map(p => <span key={p} className={wins[p] > wins[1 - p] ? 'is-ahead' : ''}><AvatarRenderer avatar={players[p].avatar} size={120} /><strong>{wins[p]}</strong></span>)}
        </div>
        <h2>{wins[0] === wins[1] ? 'Nobody is ahead in our games' : `${players[wins[0] > wins[1] ? 0 : 1].name} is ahead in our games`}</h2>
        <p>Matches won so far. A rematch is always possible.</p>
      </>
    ) },
    !isThin && { id: 'end', body: (
      <>
        {poster ? <img className="recap-poster" src={poster} alt={`${names}, ${year}. ${facts.join('. ')}`} /> : <p>Making your picture</p>}
        <div className="recap-actions">
          <button type="button" disabled={!poster} onClick={savePoster}>Save the picture</button>
          <button type="button" disabled={!poster || note === 'kept'} onClick={keepPoster}>{note === 'kept' ? 'In your memories' : 'Keep in Memories'}</button>
        </div>
        {note && note !== 'kept' && <p role="status">{note}</p>}
      </>
    ) }
  ].filter(Boolean);
  const page = pages[Math.min(at, pages.length - 1)];
  const isLast = at >= pages.length - 1;
  const move = useCallback((by) => setAt(i => Math.max(0, Math.min(pages.length - 1, i + by))), [pages.length]);

  async function savePoster() {
    try {
      const blob = dataUrlToBlob(poster);
      const done = await saveMediaToGallery({ blob, dataUrl: poster, fileName: `our-${year}.jpg`, mimeType: 'image/jpeg', title: `Our ${year}`, text: '' });
      if (done?.success) setNote('');
    } catch { setNote('It could not be saved. Try "Keep in Memories" instead.'); }
  }
  function keepPoster() {
    addMemory({ title: `Our ${year}`, category: 'Photos', imageColor: '#A8432F', note: facts.join('. '), imageUrl: poster, date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) });
    setNote('kept');
  }

  useEffect(() => { dialog.current?.showModal(); }, []);
  const isEnd = page.id === 'end';
  useEffect(() => {
    if (!isEnd || poster) return;
    drawPoster({ year, names, facts, photos: spread(photos, 5) }).then(setPoster).catch(() => setNote('The picture could not be made.'));
  }, [isEnd]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <dialog
      ref={dialog} className={`recap is-${page.id}`} aria-label={`Our ${year}`} onClose={onClose}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') move(1); if (e.key === 'ArrowLeft') move(-1); }}
    >
      <div className="recap-top">
        <span>{at + 1} of {pages.length}</span>
        <button type="button" onClick={() => dialog.current?.close()} aria-label="Close"><X size={22} /></button>
      </div>
      <div className="recap-page" key={page.id} aria-live="polite">{page.body}</div>
      <div className="recap-nav">
        <button type="button" onClick={() => move(-1)} disabled={at === 0} aria-label="Back"><ChevronLeft size={24} /></button>
        {isLast
          ? <button type="button" className="is-next" onClick={() => dialog.current?.close()}>Done</button>
          : <button type="button" className="is-next" onClick={() => move(1)}>Next <ChevronRight size={20} /></button>}
      </div>
    </dialog>
  );
}
