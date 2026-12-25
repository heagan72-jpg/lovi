import React, { useState, useEffect } from 'react';
import { useApp, deduplicateStickyNotes } from '../context/AppContext';
import { Mail, Lock, Unlock, Plus, Sparkles, Feather, Hourglass, Clock, Trash2, CheckCircle2, Image as ImageIcon, X } from 'lucide-react';
import { playPopSound, playCelebrateSound } from '../utils/soundEffects';
import CrumpleNoteModal from '../components/CrumpleNoteModal';
import '../styles/settings.css';
import '../styles/memories.css';

const VESSEL_STYLES = {
  brass: {
    id: 'brass',
    name: 'Brass jar',
    icon: '🏺',
    bgGradient: 'linear-gradient(135deg, #FFFBEB 0%, #FEF3C7 50%, #FDE68A 100%)',
    borderColor: '#D97706',
    accentColor: '#B45309',
    badgeBg: '#FDE68A',
    sealEmoji: '🔒',
  },
  rosegold: {
    id: 'rosegold',
    name: 'Locket',
    icon: '💌',
    bgGradient: 'linear-gradient(135deg, #FFF1F2 0%, #FFE4E6 50%, #FECDD3 100%)',
    borderColor: '#F43F5E',
    accentColor: '#BE123C',
    badgeBg: '#FFE4E6',
    sealEmoji: '💖',
  },
  glass: {
    id: 'glass',
    name: 'Bottle',
    icon: '🍾',
    bgGradient: 'linear-gradient(135deg, #F0FDFA 0%, #CCFBF1 50%, #99F6E4 100%)',
    borderColor: '#0D9488',
    accentColor: '#0F766E',
    badgeBg: '#CCFBF1',
    sealEmoji: '🌿',
  },
  cyber: {
    id: 'cyber',
    name: 'Spaceship',
    icon: '🛸',
    bgGradient: 'linear-gradient(135deg, #0F172A 0%, #1E293B 50%, #334155 100%)',
    borderColor: '#38BDF8',
    accentColor: '#38BDF8',
    badgeBg: 'rgba(56, 189, 248, 0.2)',
    sealEmoji: '⚡',
    dark: true
  }
};

const TIME_CAPSULE_PRESETS = [
  { label: 'Meeting again', title: 'The morning we meet', lockType: 'date', defaultDays: 28, condition: 'When we meet at arrivals gate' },
  { label: 'Anniversary', title: 'For our anniversary', lockType: 'date', defaultDays: 60, condition: 'On our special anniversary' },
  { label: 'Birthday', title: 'For your birthday', lockType: 'date', defaultDays: 45, condition: 'On your birthday morning' },
  { label: 'Can’t sleep', title: 'When you can’t sleep', lockType: 'condition', condition: 'When the night feels quiet and you need warmth' },
  { label: 'Sad day', title: 'When it is all too much', lockType: 'condition', condition: 'When you need a reminder of how loved you are' },
  { label: 'Good news', title: 'When you made it', lockType: 'condition', condition: 'When you pass your exams or reach your goal' },
];

// <input type="datetime-local"> takes this device's own time, not UTC
const toLocalInput = (d) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

// Older capsules saved the start of the secret message as their hint: never show that while closed
const capsuleHint = ({ preview, content }) => (preview && !(preview.endsWith('...') && content?.startsWith(preview.slice(0, -3))) ? preview : 'Closed until then');

function getCapsuleCountdown(unlockDate) {
  if (!unlockDate) return null;
  const target = new Date(unlockDate).getTime();
  const now = Date.now();
  const diff = target - now;
  if (diff <= 0) {
    return { isReady: true, text: 'now', days: 0, hours: 0, mins: 0, secs: 0 };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const mins = Math.floor((diff / 1000 / 60) % 60);
  const secs = Math.floor((diff / 1000) % 60);
  return {
    isReady: false,
    text: `${days}d ${hours}h ${mins}m ${secs}s`,
    days,
    hours,
    mins,
    secs
  };
}

export default function LoveCorner() {
  const { 
    currentUser, 
    partner, 
    letters, 
    sendLetter, 
    stickyNotes, 
    addStickyNote, 
    deleteStickyNote,
    capsules, 
    addCapsule, 
    deleteCapsule, 
    openCapsule, 
    memories,
    photoboothStills,
    setActiveTab 
  } = useApp();

  const [activeSubTab, setActiveSubTab] = useState('letters'); // 'letters' | 'sticky' | 'capsules'
  const [isWritingLetter, setIsWritingLetter] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [paperStyle, setPaperStyle] = useState('linen');
  const [selectedLetter, setSelectedLetter] = useState(letters[0] || null);

  // Keep selectedLetter synced whenever letters are hydrated or updated
  useEffect(() => {
    if (!selectedLetter && letters && letters.length > 0) {
      setSelectedLetter(letters[0]);
    } else if (selectedLetter && letters && letters.length > 0) {
      const exists = letters.find(l => l.id === selectedLetter.id);
      if (!exists) setSelectedLetter(letters[0]);
    }
  }, [letters, selectedLetter]);

  const [newStickyText, setNewStickyText] = useState('');
  const [stickyColor, setStickyColor] = useState('#FEF08A');
  const [showAddSticky, setShowAddSticky] = useState(false);
  const [noteToCrumple, setNoteToCrumple] = useState(null);

  // Time Capsule State
  const [capsuleFilter, setCapsuleFilter] = useState('all'); // 'all' | 'sealed' | 'opened'
  const [isBuryingCapsule, setIsBuryingCapsule] = useState(false);
  const [unsealingCapsule, setUnsealingCapsule] = useState(null);
  const [stillLockedPeek, setStillLockedPeek] = useState(null);

  // Bury Modal Form State
  const [bTitle, setBTitle] = useState('');
  const [bVessel, setBVessel] = useState('brass');
  const [bLockType, setBLockType] = useState('date');
  const [bUnlockDate, setBUnlockDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 30);
    return toLocalInput(d);
  });
  const [bCondition, setBCondition] = useState('');
  const [bPreview, setBPreview] = useState('');
  const [bContent, setBContent] = useState('');
  const [bPhotoUrl, setBPhotoUrl] = useState('');
  const [photoPickerOpen, setPhotoPickerOpen] = useState(false);

  const [ticker, setTicker] = useState(0);

  // Live countdown ticker every 1 second
  useEffect(() => {
    const interval = setInterval(() => setTicker(t => t + 1), 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSendLetter = (e) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    sendLetter(newTitle, newContent, paperStyle);
    setNewTitle('');
    setNewContent('');
    setIsWritingLetter(false);
  };

  const [isSubmittingSticky, setIsSubmittingSticky] = useState(false);

  const handleAddSticky = (e) => {
    e.preventDefault();
    const clean = newStickyText.trim();
    if (!clean || isSubmittingSticky) return;
    setIsSubmittingSticky(true);
    addStickyNote(clean, stickyColor);
    setNewStickyText('');
    setShowAddSticky(false);
    playPopSound();
    setTimeout(() => setIsSubmittingSticky(false), 800);
  };

  return (
    <div className="page-container animate-fade-in">
      <h1 style={{ fontSize: 'var(--header-size)', marginBottom: 'var(--space-md)' }}>Letters</h1>
      <nav className="settings-tabs" aria-label="Letters">
        {[['letters', 'Letters', letters.length], ['sticky', 'Fridge notes', stickyNotes.length], ['capsules', 'Time capsules', capsules.length]].map(([id, label, count]) => (
          <button key={id} type="button" id={`love-tab-${id}`} aria-current={activeSubTab === id ? 'page' : undefined} onClick={() => { playPopSound(); setActiveSubTab(id); }}>{label}{count > 0 && ` (${count})`}</button>
        ))}
      </nav>

      {/* --- TAB 1: LETTERS --- */}
      {activeSubTab === 'letters' && (
        <div>
          {isWritingLetter ? (
            <div className="card" style={{ maxWidth: '680px', margin: '0 auto', padding: '2rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <h3 style={{ fontSize: '1.3rem' }}>Write to {partner.name}</h3>
                <button className="btn-outline" onClick={() => setIsWritingLetter(false)} style={{ fontSize: '0.8rem', padding: '0.3rem 0.75rem' }}>
                  Cancel
                </button>
              </div>

              <form onSubmit={handleSendLetter} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                    Title
                  </label>
                  <input
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Good night from here"
                    style={{ width: '100%' }}
                    required
                  />
                </div>

                <div>
                  <span id="paper-label" style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>Paper</span>
                  <div className="memories-filter" role="group" aria-labelledby="paper-label" style={{ margin: 0 }}>
                    {[['linen', 'Linen'], ['sage', 'Sage'], ['night', 'Midnight']].map(([id, label]) => (
                      <button key={id} type="button" aria-pressed={paperStyle === id} onClick={() => setPaperStyle(id)}>{label}</button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                    Your letter
                  </label>
                  <textarea
                    rows={8}
                    value={newContent}
                    onChange={(e) => setNewContent(e.target.value)}
                    placeholder=""
                    style={{ width: '100%', lineHeight: 1.6 }}
                    required
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                  <button type="submit" className="btn-primary">
                    <Feather size={16} /> Send
                  </button>
                </div>
              </form>
            </div>
          ) : letters.length === 0 ? (
            <div className="memories-empty">
              <h2>No letters yet</h2>
              <p>Write to {partner.name}. It stays here for both of you to read again.</p>
              <button type="button" className="btn-primary" onClick={() => { playPopSound(); setIsWritingLetter(true); }}><Feather size={16} /> Write a letter</button>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.25rem', alignItems: 'start' }}>
              {/* Letters List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <h3 style={{ fontSize: '1.1rem' }}>Mailbox</h3>
                  <button className="btn-primary" onClick={() => setIsWritingLetter(true)} style={{ fontSize: '0.825rem', padding: '0.45rem 0.9rem' }}>
                    <Plus size={15} /> Write
                  </button>
                </div>

                {letters.map((letter) => {
                  const isSelected = selectedLetter && selectedLetter.id === letter.id;
                  return (
                    <div
                      key={letter.id}
                      className="card"
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => { if (e.key === 'Enter') setSelectedLetter(letter); }}
                      onClick={() => { playPopSound(); setSelectedLetter(letter); }}
                      style={{
                        cursor: 'pointer',
                        padding: '1.15rem',
                        border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
                        background: isSelected ? 'var(--primary-light)' : 'var(--bg-card)',
                        transition: 'var(--transition-smooth)'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                        <span style={{ fontWeight: 600, fontSize: '0.9rem' }}>
                          From {letter.sender}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{letter.date}</span>
                      </div>
                      <h4 style={{ fontSize: '1rem', marginBottom: '0.25rem', color: 'var(--text-main)' }}>{letter.title}</h4>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.825rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {letter.content.substring(0, 70)}...
                      </p>
                    </div>
                  );
                })}
              </div>

              {/* Letter Reader View */}
              {selectedLetter ? (
                <div
                  className="card"
                  style={{
                    padding: '2.5rem',
                    backgroundColor: selectedLetter.paperStyle === 'night' ? '#252F3E' : '#FAF9F5',
                    color: selectedLetter.paperStyle === 'night' ? 'var(--color-on-dark)' : 'var(--scene-ink)',
                    border: '1px solid var(--border-subtle)',
                    boxShadow: 'var(--shadow-md)',
                    minHeight: '380px',
                    position: 'relative'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '1rem', marginBottom: '1.5rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1.35rem', marginBottom: '0.2rem', color: 'inherit' }}>{selectedLetter.title}</h3>
                      <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                        From {selectedLetter.sender} to {selectedLetter.recipient} • {selectedLetter.date}
                      </div>
                    </div>
                  </div>

                  <p 
                    style={{
                      fontFamily: 'var(--font-main)',
                      fontSize: '1rem',
                      lineHeight: 1.8,
                      whiteSpace: 'pre-line',
                      color: 'inherit'
                    }}
                  >
                    {selectedLetter.content}
                  </p>
                </div>
              ) : (
                <div className="card" style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Select a letter on the left to read.
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* --- TAB 2: STICKY NOTES CORKBOARD --- */}
      {activeSubTab === 'sticky' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
            <h3 style={{ fontSize: '1.1rem' }}>On the fridge</h3>
            <button className="btn-primary" onClick={() => setShowAddSticky(true)} style={{ fontSize: '0.825rem', padding: '0.45rem 0.9rem' }}>
              <Plus size={15} /> New note
            </button>
          </div>

          {showAddSticky && (
            <div className="card" style={{ maxWidth: '420px', marginBottom: '1.5rem', padding: '1.25rem' }}>
              <form onSubmit={handleAddSticky} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <textarea
                  rows={3}
                  value={newStickyText}
                  onChange={(e) => setNewStickyText(e.target.value)}
                  placeholder="Don’t forget to eat"
                  required
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: '0.35rem' }}>
                    {['#FEF08A', '#FECDD3', '#BAE6FD', '#BBF7D0', '#FED7AA', '#E9D5FF', '#FAF7F2'].map(col => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setStickyColor(col)}
                        style={{
                          width: '22px',
                          height: '22px',
                          borderRadius: '50%',
                          backgroundColor: col,
                          border: stickyColor === col ? '2px solid var(--text-main)' : '1px solid var(--border-subtle)',
                          cursor: 'pointer'
                        }}
                      />
                    ))}
                  </div>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button type="button" className="btn-outline" onClick={() => setShowAddSticky(false)} style={{ fontSize: '0.8rem', padding: '0.3rem 0.6rem' }}>
                      Cancel
                    </button>
                    <button type="submit" disabled={isSubmittingSticky} className="btn-secondary" style={{ fontSize: '0.8rem', padding: '0.3rem 0.8rem', opacity: isSubmittingSticky ? 0.7 : 1 }}>
                      {isSubmittingSticky ? 'Pinning...' : 'Pin Note'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          )}

          {/* Corkboard Grid */}
          {(() => {
            const displayNotes = deduplicateStickyNotes(stickyNotes);
            return (
              <div 
                style={{
                  display: 'grid',
                  gridTemplateColumns: displayNotes.length > 0 ? 'repeat(auto-fill, minmax(220px, 1fr))' : '1fr',
                  gap: '1.5rem',
                  background: '#E9E3D8',
                  padding: '2rem',
                  borderRadius: 'var(--radius-lg)',
                  border: '4px solid #D6CEBE',
                  minHeight: '350px'
                }}
              >
                {displayNotes.length === 0 ? (
                  <div style={{ textAlign: 'center', margin: 'auto', padding: '2rem 1rem' }}>
                    <h4 style={{ fontSize: '1.15rem', color: '#38281E', marginBottom: '0.35rem' }}>No notes yet</h4>
                    <p style={{ color: '#736052', fontSize: '0.85rem', maxWidth: '320px', margin: '0 auto 1.25rem', lineHeight: 1.5 }}>
                      A reminder, a joke, a good morning. It stays on the fridge for both of you.
                    </p>
                    <button className="btn-secondary" onClick={() => setShowAddSticky(true)} style={{ fontSize: '0.85rem' }}>
                      <Plus size={15} /> Write a note
                    </button>
                  </div>
                ) : (
                  displayNotes.map((note) => (
              <div
                key={note.id}
                style={{
                  backgroundColor: note.color,
                  padding: '1.25rem',
                  borderRadius: '4px',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                  transform: `rotate(${note.rotation}deg)`,
                  transition: 'var(--transition-smooth)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  minHeight: '140px',
                  position: 'relative'
                }}
              >
                {/* Cute Pin Icon */}
                <div
                  style={{
                    position: 'absolute',
                    top: '-6px',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    width: '12px',
                    height: '12px',
                    borderRadius: '50%',
                    backgroundColor: '#B54949',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.2)'
                  }}
                />

                {/* Crumple / Delete button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setNoteToCrumple(note);
                  }}
                  title="Crumple & Discard Note"
                  style={{
                    position: 'absolute',
                    top: '6px',
                    right: '6px',
                    background: 'rgba(0, 0, 0, 0.06)',
                    border: 'none',
                    borderRadius: '50%',
                    width: '24px',
                    height: '24px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    color: '#666',
                    transition: 'all 0.18s ease'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.background = '#EF4444';
                    e.currentTarget.style.color = '#FFFFFF';
                    e.currentTarget.style.transform = 'scale(1.15)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.background = 'rgba(0, 0, 0, 0.06)';
                    e.currentTarget.style.color = '#666';
                    e.currentTarget.style.transform = 'scale(1)';
                  }}
                >
                  <Trash2 size={12} />
                </button>

                <p style={{ fontFamily: 'var(--font-handwriting)', fontSize: '1.25rem', lineHeight: 1.3, color: '#292E28', margin: 0, paddingRight: '1rem', wordBreak: 'break-word' }}>
                  {note.text}
                </p>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => setNoteToCrumple(note)}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 0,
                      fontSize: '0.75rem',
                      color: '#777',
                      cursor: 'pointer',
                      opacity: 0.7,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.2rem'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.opacity = '1'}
                    onMouseLeave={(e) => e.currentTarget.style.opacity = '0.7'}
                  >
                    crumple
                  </button>
                  <div style={{ textAlign: 'right', fontSize: '0.75rem', color: '#666', fontWeight: 600 }}>
                    — {note.author}
                  </div>
                </div>
              </div>
            )))}
          </div>
            );
          })()}

          {/* Interactive 3D Paper Crumple Modal for Deleting Notes */}
          {noteToCrumple && (
            <CrumpleNoteModal
              note={noteToCrumple}
              onClose={() => setNoteToCrumple(null)}
              onDelete={(id) => {
                deleteStickyNote(id);
                setNoteToCrumple(null);
              }}
            />
          )}
        </div>
      )}

      {/* --- TAB 3: TIME CAPSULE --- */}
      {activeSubTab === 'capsules' && (
        <div className="animate-fade-in">
          {/* Header & Bury Action */}
          <div 
            style={{ 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'flex-start', 
              marginBottom: '1.25rem',
              flexWrap: 'wrap',
              gap: '1rem'
            }}
          >
            <div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-main)', marginBottom: '0.3rem' }}>
                Time Capsules
              </h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', maxWidth: '640px', lineHeight: 1.5 }}>
                A message that stays closed until a day you choose, or until a moment like &ldquo;when you can&rsquo;t sleep&rdquo;.
              </p>
            </div>

            <button
              id="bury-capsule-btn"
              className="btn-primary"
              onClick={() => {
                playPopSound();
                setBTitle('');
                setBPreview('');
                setBContent('');
                setBPhotoUrl('');
                setBCondition('');
                setBVessel('brass');
                setBLockType('date');
                const d = new Date();
                d.setDate(d.getDate() + 30);
                setBUnlockDate(toLocalInput(d));
                setIsBuryingCapsule(true);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                padding: '0.55rem 1.25rem',
                fontSize: '0.88rem',
                fontWeight: 700,
                borderRadius: 'var(--radius-full)',
                boxShadow: '0 4px 14px rgba(224, 122, 95, 0.35)',
                whiteSpace: 'nowrap'
              }}
            >
              <Plus size={16} /> New capsule
            </button>
          </div>

          {/* Filter Pills */}
          {capsules.length > 0 && (
            <div className="memories-filter" role="group" aria-label="Which capsules">
              {[['all', 'All'], ['sealed', 'Closed'], ['opened', 'Opened']].map(([id, label]) => (
                <button key={id} type="button" aria-pressed={capsuleFilter === id} onClick={() => { playPopSound(); setCapsuleFilter(id); }}>{label}</button>
              ))}
            </div>
          )}

          {/* Time Capsule Cards Grid */}
          {(() => {
            const filteredCapsules = capsules.filter(c => {
              const isSealed = c.isSealed ?? c.locked ?? false;
              if (capsuleFilter === 'sealed') return isSealed;
              if (capsuleFilter === 'opened') return !isSealed;
              return true;
            });

            if (filteredCapsules.length === 0) {
              return (
                <div 
                  className="card"
                  style={{
                    padding: '3rem 2rem',
                    textAlign: 'center',
                    background: 'var(--bg-card)',
                    border: '2px dashed var(--border-subtle)',
                    borderRadius: '24px',
                    margin: '1.5rem 0'
                  }}
                >
                  <h4 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.4rem', color: 'var(--text-main)' }}>
                    {capsuleFilter === 'all' ? 'No time capsules yet' : 'None here'}
                  </h4>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', maxWidth: '440px', margin: '0 auto 1.5rem', lineHeight: 1.5 }}>
                    Write something now for your next visit, your anniversary or a hard night.
                  </p>
                  <button
                    className="btn-primary"
                    onClick={() => {
                      playPopSound();
                      setIsBuryingCapsule(true);
                    }}
                    style={{ fontSize: '0.88rem', padding: '0.5rem 1.25rem', borderRadius: 'var(--radius-full)' }}
                  >
                    <Plus size={15} /> Make one
                  </button>
                </div>
              );
            }

            return (
              <div 
                style={{ 
                  display: 'grid', 
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', 
                  gap: '1.25rem' 
                }}
              >
                {filteredCapsules.map((capsule) => {
                  const vessel = VESSEL_STYLES[capsule.capsuleVessel] || VESSEL_STYLES.brass;
                  const isSealed = capsule.isSealed ?? capsule.locked ?? false;
                  const isDateLocked = capsule.lockType === 'date';
                  const countdown = isDateLocked ? getCapsuleCountdown(capsule.unlockDate) : null;
                  const isReadyToUnseal = isSealed && (
                    (isDateLocked && countdown?.isReady) || 
                    (!isDateLocked) // Condition-locked can be opened when partner is ready!
                  );

                  return (
                    <div
                      key={capsule.id}
                      className="card"
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        padding: '1.4rem',
                        background: vessel.bgGradient,
                        border: `2px solid ${isSealed ? vessel.borderColor : 'var(--border-subtle)'}`,
                        borderRadius: '20px',
                        boxShadow: isSealed 
                          ? `0 10px 28px rgba(0,0,0,0.08), 0 2px 0 ${vessel.borderColor}`
                          : '0 4px 16px rgba(0,0,0,0.04)',
                        position: 'relative',
                        overflow: 'hidden',
                        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                        color: vessel.dark ? '#F8FAFC' : 'inherit'
                      }}
                    >
                      {/* Top Vessel Header & Status Badge */}
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
                          <span 
                            style={{ 
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '0.35rem',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              color: vessel.dark ? '#38BDF8' : vessel.accentColor,
                              background: vessel.badgeBg,
                              padding: '0.2rem 0.65rem',
                              borderRadius: '999px',
                              border: `1px solid ${vessel.borderColor}`
                            }}
                          >
                            <span>{vessel.icon}</span>
                            <span>{vessel.name}</span>
                          </span>

                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                            {isSealed ? (
                              <span 
                                style={{ 
                                  display: 'inline-flex', 
                                  alignItems: 'center', 
                                  gap: '0.25rem',
                                  fontSize: '0.75rem',
                                  fontWeight: 800,
                                  background: isReadyToUnseal ? '#DCFCE7' : '#F1F5F9',
                                  color: isReadyToUnseal ? '#15803D' : '#475569',
                                  border: isReadyToUnseal ? '1px solid #86EFAC' : '1px solid #CBD5E1',
                                  padding: '0.18rem 0.55rem',
                                  borderRadius: '999px'
                                }}
                              >
                                {isReadyToUnseal ? <Unlock size={12} color="#15803D" /> : <Lock size={12} />}
                                {isReadyToUnseal ? 'Ready to open' : 'Closed'}
                              </span>
                            ) : (
                              <span 
                                style={{ 
                                  display: 'inline-flex', 
                                  alignItems: 'center', 
                                  gap: '0.25rem',
                                  fontSize: '0.75rem',
                                  fontWeight: 800,
                                  background: '#FEF3C7',
                                  color: '#92400E',
                                  border: '1px solid #FDE68A',
                                  padding: '0.18rem 0.55rem',
                                  borderRadius: '999px'
                                }}
                              >
                                <Sparkles size={12} color="#B45309" /> Opened
                              </span>
                            )}

                            {/* Delete Capsule button */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                if (window.confirm(`Delete capsule "${capsule.title}"?`)) {
                                  deleteCapsule(capsule.id);
                                }
                              }}
                              style={{
                                width: '24px',
                                height: '24px',
                                borderRadius: '50%',
                                border: 'none',
                                background: 'transparent',
                                color: vessel.dark ? '#94A3B8' : '#94A3B8',
                                cursor: 'pointer',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                              }}
                              title="Delete capsule"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>

                        {/* Title */}
                        <h4 
                          style={{ 
                            fontSize: '1.18rem', 
                            fontWeight: 800, 
                            marginBottom: '0.35rem',
                            color: vessel.dark ? '#FFFFFF' : '#1E293B',
                            lineHeight: 1.3
                          }}
                        >
                          {capsule.title}
                        </h4>

                        {/* Buried By & Date Meta */}
                        <div 
                          style={{ 
                            fontSize: '0.76rem', 
                            color: vessel.dark ? '#94A3B8' : '#64748B', 
                            marginBottom: '0.75rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.3rem'
                          }}
                        >
                          <span>From <strong>{capsule.author || 'Your Partner'}</strong></span>
                          <span>•</span>
                          <span>{capsule.buriedDate || ''}</span>
                        </div>

                        {/* Live Countdown Clock / Condition Badge */}
                        {isSealed ? (
                          isDateLocked ? (
                            <div 
                              style={{
                                background: countdown?.isReady ? 'rgba(34, 197, 94, 0.15)' : 'rgba(255, 255, 255, 0.85)',
                                backdropFilter: 'blur(4px)',
                                border: countdown?.isReady ? '1.5px solid #22C55E' : '1px solid rgba(0, 0, 0, 0.08)',
                                borderRadius: '12px',
                                padding: '0.5rem 0.75rem',
                                marginBottom: '0.85rem',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'space-between',
                                gap: '0.5rem'
                              }}
                            >
                              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.76rem', fontWeight: 700, color: vessel.dark ? '#F8FAFC' : '#1E293B' }}>
                                <Clock size={13} color={countdown?.isReady ? '#16A34A' : '#D97706'} />
                                <span>{countdown?.isReady ? 'Opens' : 'Opens in'}</span>
                              </div>
                              <span 
                                style={{ 
                                  fontSize: '0.84rem', 
                                  fontWeight: 800, 
                                  color: countdown?.isReady ? '#15803D' : '#D97706',
                                  letterSpacing: '0.02em',
                                  fontVariantNumeric: 'tabular-nums'
                                }}
                              >
                                {countdown ? countdown.text : ''}
                              </span>
                            </div>
                          ) : (
                            <div 
                              style={{
                                background: 'rgba(255, 255, 255, 0.85)',
                                backdropFilter: 'blur(4px)',
                                border: '1px solid rgba(0, 0, 0, 0.08)',
                                borderRadius: '12px',
                                padding: '0.45rem 0.75rem',
                                marginBottom: '0.85rem',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.35rem',
                                fontSize: '0.76rem',
                                fontWeight: 700,
                                color: vessel.dark ? '#F8FAFC' : '#334155'
                              }}
                            >
                              <span>Open when: <em>"{capsule.unlockConditionLabel || 'A special moment arrives'}"</em></span>
                            </div>
                          )
                        ) : (
                          <div 
                            style={{
                              background: 'rgba(254, 243, 199, 0.7)',
                              border: '1px solid rgba(245, 158, 11, 0.3)',
                              borderRadius: '12px',
                              padding: '0.45rem 0.75rem',
                              marginBottom: '0.85rem',
                              fontSize: '0.76rem',
                              fontWeight: 700,
                              color: '#92400E',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.35rem'
                            }}
                          >
                            <span>Opened</span>
                          </div>
                        )}

                        {/* Teaser Preview or Unveiled Excerpt */}
                        <div style={{ marginBottom: '1rem' }}>
                          <p 
                            style={{ 
                              color: vessel.dark ? '#CBD5E1' : '#475569', 
                              fontSize: '0.86rem', 
                              lineHeight: 1.5,
                              fontStyle: isSealed ? 'italic' : 'normal'
                            }}
                          >
                            {isSealed ? capsuleHint(capsule) : capsule.content}
                          </p>
                          {capsule.photoUrl && (
                            <div 
                              style={{ 
                                display: 'inline-flex', 
                                alignItems: 'center', 
                                gap: '0.3rem', 
                                fontSize: '0.75rem', 
                                fontWeight: 600, 
                                color: vessel.dark ? '#38BDF8' : 'var(--primary-dark)',
                                marginTop: '0.4rem'
                              }}
                            >
                              <ImageIcon size={12} />
                              <span>With a photo</span>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Bottom Action Button */}
                      <div>
                        {isSealed ? (
                          isReadyToUnseal ? (
                            <button
                              className="btn-primary"
                              onClick={() => {
                                setUnsealingCapsule(capsule);
                              }}
                              style={{
                                width: '100%',
                                padding: '0.55rem 1rem',
                                fontSize: '0.86rem',
                                fontWeight: 800,
                                borderRadius: '14px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.45rem',
                                background: 'linear-gradient(135deg, #10B981 0%, #059669 100%)',
                                boxShadow: '0 4px 12px rgba(16, 185, 129, 0.35)'
                              }}
                            >
                              <Sparkles size={15} /> Open it
                            </button>
                          ) : (
                            <button
                              className="btn-outline"
                              onClick={() => {
                                playPopSound();
                                setStillLockedPeek(capsule);
                              }}
                              style={{
                                width: '100%',
                                padding: '0.55rem 1rem',
                                fontSize: '0.84rem',
                                fontWeight: 700,
                                borderRadius: '14px',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.45rem',
                                background: 'var(--color-surface)',
                                color: 'var(--color-ink)',
                                border: '1px solid var(--color-rule)'
                              }}
                            >
                              <Lock size={14} /> When does it open?
                            </button>
                          )
                        ) : (
                          <button
                            className="btn-outline"
                            onClick={() => {
                              playPopSound();
                              setUnsealingCapsule(capsule);
                            }}
                            style={{
                              width: '100%',
                              padding: '0.55rem 1rem',
                              fontSize: '0.84rem',
                              fontWeight: 700,
                              borderRadius: '14px',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '0.45rem',
                              background: 'var(--color-surface)',
                              color: 'var(--color-ink)',
                              borderColor: 'var(--color-rule)'
                            }}
                          >
                            <Mail size={14} /> Read it again
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}

          {/* --- MODAL 1: BURY A TIME CAPSULE --- */}
          {isBuryingCapsule && (
            <div 
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.65)',
                backdropFilter: 'blur(6px)',
                zIndex: 999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1rem',
                animation: 'fadeIn 0.2s ease'
              }}
              onClick={() => setIsBuryingCapsule(false)}
            >
              <div 
                className="card"
                style={{
                  width: '100%',
                  maxWidth: '580px',
                  maxHeight: '90vh',
                  overflowY: 'auto',
                  background: 'var(--bg-card, #FFFFFF)',
                  color: 'var(--text-main, #1E293B)',
                  borderRadius: '24px',
                  padding: '1.8rem',
                  boxShadow: '0 20px 45px rgba(0,0,0,0.35)',
                  border: '1.5px solid var(--border-subtle)'
                }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Modal Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <div>
                      <h3 style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--text-main)' }}>New time capsule</h3>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
                        {partner.name} can open it when the time comes.
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsBuryingCapsule(false)}
                    style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: '0.3rem', color: 'var(--text-muted)' }}
                  >
                    <X size={19} />
                  </button>
                </div>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!bTitle.trim() || !bContent.trim()) {
                      alert('Add a title and a message first.');
                      return;
                    }

                    addCapsule({
                      title: bTitle,
                      capsuleVessel: bVessel,
                      lockType: bLockType,
                      unlockDate: bLockType === 'date' ? bUnlockDate : null,
                      unlockConditionLabel: bLockType === 'condition' ? (bCondition || 'Whenever you like') : null,
                      preview: bPreview.trim(),
                      content: bContent,
                      photoUrl: bPhotoUrl || null,
                      locked: true,
                      isSealed: true
                    });

                    setIsBuryingCapsule(false);
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '1.1rem' }}
                >
                  {/* Preset Quick Chips */}
                  <div>
                    <label style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-main, #1E293B)', display: 'block', marginBottom: '0.4rem' }}>
                      Ideas
                    </label>
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      {TIME_CAPSULE_PRESETS.map((p, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => {
                            playPopSound();
                            setBTitle(p.title);
                            setBLockType(p.lockType);
                            if (p.lockType === 'date') {
                              const d = new Date();
                              d.setDate(d.getDate() + p.defaultDays);
                              setBUnlockDate(toLocalInput(d));
                            } else {
                              setBCondition(p.condition);
                            }
                            setBPreview(p.label);
                          }}
                          style={{
                            padding: '0.22rem 0.58rem',
                            borderRadius: '999px',
                            border: '1px solid var(--border-subtle, #CBD5E1)',
                            background: 'var(--bg-card-subtle, #F8FAFC)',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            color: 'var(--text-main, #334155)',
                            cursor: 'pointer'
                          }}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Title */}
                  <div>
                    <label style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main, #1E293B)', display: 'block', marginBottom: '0.35rem' }}>
                      Title
                    </label>
                    <input
                      type="text"
                      placeholder="For the day we meet"
                      value={bTitle}
                      onChange={(e) => setBTitle(e.target.value)}
                      required
                      style={{ 
                        width: '100%', 
                        padding: '0.55rem 0.85rem', 
                        borderRadius: '12px',
                        border: '1.5px solid var(--border-subtle, #CBD5E1)',
                        background: 'var(--bg-card-subtle, #FFFFFF)',
                        color: 'var(--text-main, #1E293B)'
                      }}
                    />
                  </div>

                  {/* Vessel Style Picker */}
                  <div>
                    <label style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main, #1E293B)', display: 'block', marginBottom: '0.4rem' }}>
                      What it goes in
                    </label>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.55rem' }}>
                      {Object.values(VESSEL_STYLES).map(v => {
                        const isSelected = bVessel === v.id;
                        return (
                          <div
                            key={v.id}
                            onClick={() => { playPopSound(); setBVessel(v.id); }}
                            style={{
                              padding: '0.65rem 0.8rem',
                              borderRadius: '14px',
                              background: v.bgGradient,
                              border: isSelected ? `2.5px solid ${v.borderColor}` : '1.5px solid #E2E8F0',
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.55rem',
                              boxShadow: isSelected ? `0 4px 12px rgba(0,0,0,0.15)` : 'none',
                              color: v.dark ? '#F8FAFC' : '#1E293B',
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <span style={{ fontSize: '1.4rem' }}>{v.icon}</span>
                            <div>
                              <div style={{ fontSize: '0.8rem', fontWeight: 800 }}>{v.name}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* When can it be opened?: Date vs Condition */}
                  <div>
                    <label style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main, #1E293B)', display: 'block', marginBottom: '0.4rem' }}>
                      When can it be opened?
                    </label>
                    <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.65rem' }}>
                      <button
                        type="button"
                        onClick={() => { playPopSound(); setBLockType('date'); }}
                        style={{
                          flex: 1,
                          padding: '0.45rem',
                          borderRadius: '10px',
                          border: bLockType === 'date' ? '2px solid var(--primary-dark)' : '1px solid var(--border-subtle, #CBD5E1)',
                          background: bLockType === 'date' ? 'var(--primary-light)' : 'var(--bg-card-subtle, #FFFFFF)',
                          color: bLockType === 'date' ? 'var(--primary-dark)' : 'var(--text-muted, #64748B)',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}
                      >
                        On a date
                      </button>
                      <button
                        type="button"
                        onClick={() => { playPopSound(); setBLockType('condition'); }}
                        style={{
                          flex: 1,
                          padding: '0.45rem',
                          borderRadius: '10px',
                          border: bLockType === 'condition' ? '2px solid var(--primary-dark)' : '1px solid var(--border-subtle, #CBD5E1)',
                          background: bLockType === 'condition' ? 'var(--primary-light)' : 'var(--bg-card-subtle, #FFFFFF)',
                          color: bLockType === 'condition' ? 'var(--primary-dark)' : 'var(--text-muted, #64748B)',
                          fontWeight: 700,
                          fontSize: '0.8rem',
                          cursor: 'pointer'
                        }}
                      >
                        At a moment
                      </button>
                    </div>

                    {bLockType === 'date' ? (
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.4rem' }}>
                          <input
                            type="datetime-local"
                            value={bUnlockDate}
                            onChange={(e) => setBUnlockDate(e.target.value)}
                            required
                            style={{ 
                              flex: 1, 
                              padding: '0.5rem', 
                              borderRadius: '10px', 
                              border: '1.5px solid var(--border-subtle, #CBD5E1)',
                              background: 'var(--bg-card-subtle, #FFFFFF)',
                              color: 'var(--text-main, #1E293B)'
                            }}
                          />
                        </div>
                        <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                          {[
                            { label: '+7 Days', days: 7 },
                            { label: '+1 Month', days: 30 },
                            { label: '+3 Months', days: 90 },
                            { label: '+1 Year', days: 365 }
                          ].map((t, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                const d = new Date();
                                d.setDate(d.getDate() + t.days);
                                setBUnlockDate(toLocalInput(d));
                              }}
                              style={{
                                padding: '0.15rem 0.5rem',
                                borderRadius: '999px',
                                border: '1px solid var(--border-subtle, #CBD5E1)',
                                background: 'var(--bg-card-subtle, #FFF)',
                                color: 'var(--text-main, #334155)',
                                fontSize: '0.75rem',
                                fontWeight: 600,
                                cursor: 'pointer'
                              }}
                            >
                              {t.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    ) : (
                      <input
                        type="text"
                        placeholder="When you feel lonely"
                        value={bCondition}
                        onChange={(e) => setBCondition(e.target.value)}
                        required
                        style={{ 
                          width: '100%', 
                          padding: '0.55rem 0.85rem', 
                          borderRadius: '12px',
                          border: '1.5px solid var(--border-subtle, #CBD5E1)',
                          background: 'var(--bg-card-subtle, #FFFFFF)',
                          color: 'var(--text-main, #1E293B)'
                        }}
                      />
                    )}
                  </div>

                  {/* Teaser Preview */}
                  <div>
                    <label style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main, #1E293B)', display: 'block', marginBottom: '0.35rem' }}>
                      Hint on the outside (optional)
                    </label>
                    <input
                      type="text"
                      placeholder=""
                      value={bPreview}
                      onChange={(e) => setBPreview(e.target.value)}
                      style={{ 
                        width: '100%', 
                        padding: '0.55rem 0.85rem', 
                        borderRadius: '12px',
                        border: '1.5px solid var(--border-subtle, #CBD5E1)',
                        background: 'var(--bg-card-subtle, #FFFFFF)',
                        color: 'var(--text-main, #1E293B)'
                      }}
                    />
                  </div>

                  {/* Secret Message Letter */}
                  <div>
                    <label style={{ fontSize: '0.84rem', fontWeight: 700, color: 'var(--text-main, #1E293B)', display: 'block', marginBottom: '0.35rem' }}>
                      Message
                    </label>
                    <textarea
                      placeholder={`Dear ${partner.name},`}
                      rows={4}
                      value={bContent}
                      onChange={(e) => setBContent(e.target.value)}
                      required
                      style={{ 
                        width: '100%', 
                        padding: '0.65rem 0.85rem', 
                        borderRadius: '12px', 
                        resize: 'vertical',
                        border: '1.5px solid var(--border-subtle, #CBD5E1)',
                        background: 'var(--bg-card-subtle, #FFFFFF)',
                        color: 'var(--text-main, #1E293B)'
                      }}
                    />
                  </div>

                  {/* Optional Keepsake Photo Attachment */}
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <label style={{ fontSize: '0.84rem', fontWeight: 700 }}>
                        Photo (optional)
                      </label>
                      <button
                        type="button"
                        onClick={() => setPhotoPickerOpen(!photoPickerOpen)}
                        style={{
                          background: 'transparent',
                          border: 'none',
                          color: 'var(--primary-dark)',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        {photoPickerOpen ? 'Close' : 'Choose from your photos'}
                      </button>
                    </div>

                    <input
                      type="text"
                      placeholder="Or paste a link to a photo"
                      value={bPhotoUrl}
                      onChange={(e) => setBPhotoUrl(e.target.value)}
                      style={{ width: '100%', padding: '0.5rem 0.85rem', borderRadius: '12px', marginBottom: '0.4rem' }}
                    />

                    {/* Quick photo picker from memories and photobooth */}
                    {photoPickerOpen && (
                      <div 
                        style={{ 
                          display: 'flex', 
                          gap: '0.45rem', 
                          overflowX: 'auto', 
                          padding: '0.5rem 0',
                          borderTop: '1px solid #E2E8F0' 
                        }}
                      >
                        {(photoboothStills || []).concat(memories?.map(m => m.imageUrl).filter(Boolean) || []).slice(0, 8).map((url, idx) => (
                          <img
                            key={idx}
                            src={url}
                            alt="Keepsake option"
                            onClick={() => { playPopSound(); setBPhotoUrl(url); }}
                            style={{
                              width: '54px',
                              height: '54px',
                              objectFit: 'cover',
                              borderRadius: '8px',
                              cursor: 'pointer',
                              border: bPhotoUrl === url ? '2.5px solid var(--primary-dark)' : '1px solid #CBD5E1',
                              flexShrink: 0
                            }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Submit Button */}
                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => setIsBuryingCapsule(false)}
                      style={{ padding: '0.55rem 1.25rem', borderRadius: 'var(--radius-full)' }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn-primary"
                      style={{
                        padding: '0.55rem 1.5rem',
                        borderRadius: 'var(--radius-full)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        fontWeight: 800
                      }}
                    >
                      <Lock size={15} /> Close the capsule
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* --- MODAL 2: UNSEALING CEREMONY & UNEARTHED LETTER MODAL --- */}
          {unsealingCapsule && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.75)',
                backdropFilter: 'blur(8px)',
                zIndex: 999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1rem',
                animation: 'fadeIn 0.25s ease'
              }}
              onClick={() => setUnsealingCapsule(null)}
            >
              {(() => {
                const vessel = VESSEL_STYLES[unsealingCapsule.capsuleVessel] || VESSEL_STYLES.brass;
                const wasSealed = unsealingCapsule.isSealed ?? unsealingCapsule.locked ?? false;

                return (
                  <div
                    className="card"
                    style={{
                      width: '100%',
                      maxWidth: '620px',
                      maxHeight: '92vh',
                      overflowY: 'auto',
                      background: vessel.dark ? '#0F172A' : '#FFFDF9',
                      borderRadius: '24px',
                      padding: '2rem',
                      boxShadow: '0 25px 60px rgba(0,0,0,0.35)',
                      border: `2px solid ${vessel.borderColor}`,
                      color: vessel.dark ? '#F8FAFC' : '#1E293B',
                      position: 'relative'
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    {/* Top Decorative Unsealing Seal */}
                    <div style={{ textAlign: 'center', marginBottom: '1.25rem' }}>
                      <div 
                        style={{
                          width: '64px',
                          height: '64px',
                          margin: '0 auto 0.75rem',
                          borderRadius: '50%',
                          background: vessel.bgGradient,
                          border: `2.5px solid ${vessel.borderColor}`,
                          boxShadow: `0 8px 24px rgba(0,0,0,0.2)`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontSize: '2rem',
                          animation: 'pulseSoft 2s infinite'
                        }}
                      >
                        {vessel.icon}
                      </div>

                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', fontWeight: 800, color: vessel.dark ? '#38BDF8' : vessel.accentColor, background: vessel.badgeBg, padding: '0.15rem 0.65rem', borderRadius: '999px', letterSpacing: '0.04em' }}>
                        <span>Time capsule</span>
                      </div>

                      <h3 style={{ fontSize: '1.45rem', fontWeight: 800, marginTop: '0.5rem', marginBottom: '0.2rem', color: vessel.dark ? '#FFFFFF' : '#0F172A' }}>
                        {unsealingCapsule.title}
                      </h3>

                      <p style={{ fontSize: '0.82rem', color: vessel.dark ? '#94A3B8' : '#64748B' }}>
                        From <strong>{unsealingCapsule.author || 'Your Partner'}</strong>
                      </p>
                    </div>

                    {/* Unveiled Parchment Letter Container */}
                    <div
                      style={{
                        background: vessel.dark ? '#1E293B' : '#FAF6EE',
                        border: vessel.dark ? '1px solid #334155' : '1px solid #EBE4D5',
                        borderRadius: '16px',
                        padding: '1.4rem',
                        marginBottom: '1.25rem',
                        boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.03)'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.85rem' }}>
                        <Feather size={15} color={vessel.dark ? '#38BDF8' : 'var(--primary-dark)'} />
                        <span style={{ fontSize: '0.78rem', fontWeight: 700, color: vessel.dark ? '#94A3B8' : '#78716C', textTransform: 'uppercase' }}>
                          Message
                        </span>
                      </div>

                      <div 
                        style={{ 
                          fontSize: '0.96rem', 
                          lineHeight: 1.7, 
                          whiteSpace: 'pre-wrap',
                          color: vessel.dark ? '#F1F5F9' : '#292524',
                          fontFamily: 'serif'
                        }}
                      >
                        {unsealingCapsule.content}
                      </div>

                      {/* Attached Photo Keepsake (if present) */}
                      {unsealingCapsule.photoUrl && (
                        <div style={{ marginTop: '1.25rem', textAlign: 'center' }}>
                          <img
                            src={unsealingCapsule.photoUrl}
                            alt="Capsule Keepsake"
                            style={{
                              maxWidth: '100%',
                              maxHeight: '260px',
                              borderRadius: '12px',
                              border: '3px solid #FFFFFF',
                              boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
                            }}
                          />
                        </div>
                      )}

                      {/* Author Signature */}
                      <div style={{ marginTop: '1.25rem', textAlign: 'right', fontStyle: 'italic', fontSize: '0.92rem', color: vessel.dark ? '#94A3B8' : '#57534E' }}>
                        
                        <strong>— {unsealingCapsule.author || 'Your Partner'}</strong>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      {wasSealed && (
                        <button
                          type="button"
                          className="btn-primary"
                          onClick={() => {
                            openCapsule(unsealingCapsule.id);
                            playCelebrateSound();
                            setUnsealingCapsule(prev => ({ ...prev, isSealed: false, locked: false }));
                          }}
                          style={{
                            padding: '0.5rem 1.25rem',
                            borderRadius: '999px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            fontWeight: 700,
                            background: '#10B981',
                            borderColor: '#059669'
                          }}
                        >
                          <CheckCircle2 size={15} /> Keep it open
                        </button>
                      )}

                      <button
                        type="button"
                        className="btn-outline"
                        onClick={() => setUnsealingCapsule(null)}
                        style={{
                          marginLeft: 'auto',
                          padding: '0.5rem 1.25rem',
                          borderRadius: '999px',
                          fontWeight: 700
                        }}
                      >
                        Close
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* --- MODAL 3: STILL LOCKED PEEK MODAL --- */}
          {stillLockedPeek && (
            <div
              style={{
                position: 'fixed',
                inset: 0,
                background: 'rgba(15, 23, 42, 0.7)',
                backdropFilter: 'blur(6px)',
                zIndex: 999,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '1rem',
                animation: 'fadeIn 0.2s ease'
              }}
              onClick={() => setStillLockedPeek(null)}
            >
              {(() => {
                const vessel = VESSEL_STYLES[stillLockedPeek.capsuleVessel] || VESSEL_STYLES.brass;
                const countdown = getCapsuleCountdown(stillLockedPeek.unlockDate);

                return (
                  <div
                    className="card"
                    style={{
                      width: '100%',
                      maxWidth: '460px',
                      background: 'var(--color-surface)',
                      borderRadius: '24px',
                      padding: '2rem',
                      textAlign: 'center',
                      boxShadow: '0 20px 50px rgba(0,0,0,0.3)',
                      border: `2px solid ${vessel.borderColor}`
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div style={{ fontSize: '3rem', marginBottom: '0.5rem', animation: 'pulseSoft 2s infinite' }}>
                      {vessel.sealEmoji}
                    </div>

                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.75rem', fontWeight: 800, color: vessel.accentColor, background: vessel.badgeBg, padding: '0.15rem 0.6rem', borderRadius: '999px', marginBottom: '0.75rem' }}>
                      <span>{vessel.name}</span>
                    </div>

                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                      {stillLockedPeek.title}
                    </h3>

                    <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginBottom: '1.25rem', lineHeight: 1.5 }}>
                      It is not time yet.
                    </p>

                    {/* Countdown Display Box */}
                    {stillLockedPeek.lockType === 'date' && (
                      <div
                        style={{
                          background: vessel.bgGradient,
                          border: `1.5px solid ${vessel.borderColor}`,
                          borderRadius: '16px',
                          padding: '1rem',
                          marginBottom: '1.25rem'
                        }}
                      >
                        <div style={{ fontSize: '0.75rem', fontWeight: 700, color: vessel.accentColor, marginBottom: '0.3rem' }}>
                          Opens in
                        </div>
                        <div style={{ fontSize: '1.35rem', fontWeight: 900, color: vessel.dark ? '#FFFFFF' : '#1E293B', fontVariantNumeric: 'tabular-nums' }}>
                          {countdown ? countdown.text : ''}
                        </div>
                        <div style={{ fontSize: '0.76rem', color: vessel.dark ? '#CBD5E1' : '#475569', marginTop: '0.3rem' }}>
                          {new Date(stillLockedPeek.unlockDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </div>
                    )}

                    {/* Teaser Preview */}
                    <div style={{ background: 'var(--color-paper-2)', borderRadius: '12px', padding: '0.75rem 1rem', marginBottom: '1.25rem', fontSize: '0.84rem', color: 'var(--color-ink)' }}>
                      {capsuleHint(stillLockedPeek)}
                    </div>

                    <button
                      type="button"
                      className="btn-primary"
                      onClick={() => setStillLockedPeek(null)}
                      style={{ width: '100%', padding: '0.55rem', borderRadius: 'var(--radius-full)', fontWeight: 700 }}
                    >
                      Close
                    </button>
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
