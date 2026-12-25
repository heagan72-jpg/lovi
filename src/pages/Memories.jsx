import React, { useState, useRef, lazy, Suspense } from 'react';
import { useApp } from '../context/AppContext';
import { Plus, Upload, Trash2, Download, X, MapPin, ChevronLeft, ChevronRight, Film } from 'lucide-react';
import { playPopSound, playCelebrateSound } from '../utils/soundEffects';
import { processImageFile } from '../utils/photoUploadHelper';
import { saveMediaToGallery, detectBlobExtension } from '../utils/photoboothGalleryExport';
import MemoriesFlexGallery from '../components/MemoriesFlexGallery';
import { recapYear } from '../utils/yearRecap';
import '../styles/settings.css';
import '../styles/memories.css';

const YearRecap = lazy(() => import('../components/YearRecap'));

export default function Memories() {
  const [showRecap, setShowRecap] = useState(false);
  const { 
    memories, 
    addMemory, 
    deleteMemory, 
    currentUser, 
    partner, 
    setActiveTab 
  } = useApp();

  const [viewMode, setViewMode] = useState('gallery'); // 'gallery' | 'stories' | 'album'
  const [activeCategory, setActiveCategory] = useState('All moments');
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedMemory, setSelectedMemory] = useState(null);
  const [lightboxIndex, setLightboxIndex] = useState(null);

  // Add Memory Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Photos');
  const [date, setDate] = useState(() => {
    return new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  });
  const [location, setLocation] = useState('');
  const [note, setNote] = useState('');
  const [uploadedPhotoUrl, setUploadedPhotoUrl] = useState(null);
  const [uploadedPhotoName, setUploadedPhotoName] = useState('');
  const [isProcessingPhoto, setIsProcessingPhoto] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef(null);
  const directUploadInputRef = useRef(null);

  const categories = ['All moments', 'Photos', 'Letters', 'Milestones'];

  // Combine memories to display (only show demo stories if using demo account)
  const allDisplayMemories = React.useMemo(() => {
    let deletedIds = [];
    try {
      const rawDel = localStorage.getItem('lovi_deleted_memories');
      if (rawDel) deletedIds = JSON.parse(rawDel).map(String);
    } catch {}

    const userMems = (memories || [])
      .filter(m => m && !deletedIds.includes(String(m.id)))
      .map(m => ({
        id: m.id,
        date: m.date || '',
        title: m.title || 'Untitled',
        note: m.note || '',
        type: m.category === 'Letters' ? 'letter' : 'photo',
        bannerBg: m.imageColor || (m.category === 'Milestones' || m.category === 'Milestone' ? '#97A890' : m.category === 'Letters' ? '#C2B097' : '#7F909F'),
        imageUrl: m.imageUrl || m.photoUrl || m.url || m.image || null,
        motionUrl: m.motionUrl || null,
        hasMotion: Boolean(m.hasMotion || m.motionUrl),
        replayType: m.replayType || null,
        location: m.location || '',
        category: m.category || 'Photos',
        isCustom: true
      }));

    return userMems;
  }, [memories]);

  const filteredMemories = activeCategory === 'All moments'
    ? allDisplayMemories
    : allDisplayMemories.filter(m => {
        if (activeCategory === 'Photos') {
          return m.category === 'Photos' || m.category === 'Photobooth';
        }
        return m.category === activeCategory;
      });

  // Memories that have actual photos for the Photo Album view
  const albumPhotos = React.useMemo(() => {
    return allDisplayMemories.filter(m => !!m.imageUrl);
  }, [allDisplayMemories]);

  // Handle Photo selection from device gallery
  const handlePhotoUpload = async (file) => {
    if (!file) return null;
    setIsProcessingPhoto(true);
    try {
      const result = await processImageFile(file, 960, 960, 0.76);
      setUploadedPhotoUrl(result.dataUrl);
      setUploadedPhotoName(file.name);
      playPopSound();
      return result.dataUrl;
    } catch (err) {
      console.error('Photo upload error:', err);
      alert('Could not load image: ' + err.message);
      return null;
    } finally {
      setIsProcessingPhoto(false);
    }
  };

  const handleFileInputChange = (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      handlePhotoUpload(file);
      e.target.value = '';
    }
  };

  // Direct gallery upload button in header
  const handleDirectGalleryUpload = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (file) {
      const autoTitle = file.name.replace(/\.[^/.]+$/, '').replace(/[-_]/g, ' ');
      setTitle(autoTitle);
      setShowAddModal(true);
      e.target.value = '';
      await handlePhotoUpload(file);
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files && e.dataTransfer.files[0];
    if (file) {
      handlePhotoUpload(file);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    if (isProcessingPhoto) return;

    addMemory({
      title: title.trim(),
      category,
      date,
      location: location.trim(),
      note: note.trim(),
      imageUrl: uploadedPhotoUrl || null,
      imageColor: category === 'Milestones' ? '#97A890' : category === 'Letters' ? '#C2B097' : '#7F909F'
    });

    // Reset Form
    setTitle('');
    setNote('');
    setUploadedPhotoUrl(null);
    setUploadedPhotoName('');
    setShowAddModal(false);
    playCelebrateSound();
  };

  const handleDelete = (memoryId, e) => {
    if (e) e.stopPropagation();
    if (window.confirm('Delete this memory for both of you?')) {
      if (deleteMemory) {
        deleteMemory(memoryId);
      }
      if (selectedMemory && String(selectedMemory.id) === String(memoryId)) {
        setSelectedMemory(null);
      }
      if (lightboxIndex !== null) {
        setLightboxIndex(null);
      }
    }
  };

  const handleDownloadPhoto = async (url, title = 'memory') => {
    if (!url) return;
    playPopSound();
    const fileName = `Lovi_${title.replace(/[^a-zA-Z0-9_-]/g, '_')}_${Date.now()}.jpg`;
    try {
      if (url.startsWith('data:')) {
        await saveMediaToGallery({
          dataUrl: url,
          fileName,
          title: `Lovi Memory - ${title}`,
          text: 'Save memory photo directly to Photos / Gallery',
          mimeType: 'image/jpeg'
        });
      } else {
        // Fetch blob from remote/local URL to pass to share or clean download
        try {
          const resp = await fetch(url);
          const blob = await resp.blob();
          await saveMediaToGallery({
            blob,
            fileName,
            title: `Lovi Memory - ${title}`,
            text: 'Save memory photo directly to Photos / Gallery',
            mimeType: blob.type || 'image/jpeg'
          });
        } catch (fetchErr) {
          const a = document.createElement('a');
          a.style.display = 'none';
          a.href = url;
          a.download = fileName;
          a.target = '_blank';
          document.body.appendChild(a);
          a.click();
          setTimeout(() => {
            try { document.body.removeChild(a); } catch (e) {}
          }, 1000);
        }
      }
    } catch (e) {
      console.warn('Download error:', e);
    }
  };

  const handleDownloadMotionVideo = async (url, id = 'motion') => {
    if (!url) return;
    playPopSound();
    try {
      if (url.startsWith('blob:')) {
        const resp = await fetch(url);
        const blob = await resp.blob();
        const ext = detectBlobExtension(blob, 'mp4');
        await saveMediaToGallery({
          blob,
          fileName: `Lovi_Photobooth_Motion_${id}_${Date.now()}.${ext}`,
          title: 'Lovi Photobooth Motion Replay',
          text: 'Save motion replay video directly to Photos / Gallery',
          mimeType: blob.type || (ext === 'mp4' ? 'video/mp4' : 'video/webm')
        });
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = `Lovi_Photobooth_Motion_${id}_${Date.now()}.mp4`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }
    } catch (err) {
      console.warn('Motion video download error:', err);
    }
  };

  // Open Lightbox by photo index
  const openLightbox = (index) => {
    playPopSound();
    setLightboxIndex(index);
  };

  const nextLightbox = (e) => {
    if (e) e.stopPropagation();
    if (lightboxIndex !== null && albumPhotos.length > 0) {
      setLightboxIndex((lightboxIndex + 1) % albumPhotos.length);
    }
  };

  const prevLightbox = (e) => {
    if (e) e.stopPropagation();
    if (lightboxIndex !== null && albumPhotos.length > 0) {
      setLightboxIndex((lightboxIndex - 1 + albumPhotos.length) % albumPhotos.length);
    }
  };

  const downloadPhoto = (imageUrl, photoTitle, e) => {
    if (e) e.stopPropagation();
    playPopSound();
    const a = document.createElement('a');
    a.href = imageUrl;
    a.download = `lovi_memory_${photoTitle.replace(/\s+/g, '_').toLowerCase()}.jpg`;
    a.click();
  };

  return (
    <div className="page-container animate-fade-in" style={{ paddingBottom: '3.5rem', maxWidth: '1120px' }}>
      
      {/* Hidden File Input for Direct Gallery Upload */}
      <input 
        type="file" 
        ref={directUploadInputRef} 
        accept="image/*" 
        style={{ display: 'none' }} 
        onChange={handleDirectGalleryUpload} 
      />

      <header className="memories-head">
        <h1>Memories</h1>
        <div className="memories-actions">
          <button type="button" className="btn-secondary" onClick={() => setShowRecap(true)}>Our {recapYear()}</button>
          <button type="button" className="btn-primary" onClick={() => { playPopSound(); setShowAddModal(true); }}><Plus size={16} /> Add a memory</button>
        </div>
      </header>
      {showRecap && <Suspense fallback={null}><YearRecap onClose={() => setShowRecap(false)} /></Suspense>}

      {allDisplayMemories.length === 0 ? (
        <div className="memories-empty">
          <h2>Nothing saved yet</h2>
          <p>Start with one photo of the two of you. {partner?.name || 'Your partner'} sees it too.</p>
          <button type="button" className="btn-primary" onClick={() => directUploadInputRef.current?.click()}><Upload size={16} /> Choose a photo</button>
        </div>
      ) : (
        <>
          <nav className="settings-tabs" aria-label="How to look at them">
            {[['gallery', 'Slide'], ['album', 'Shelf'], ['stories', 'Stories']].map(([id, label]) => (
              <button key={id} type="button" aria-current={viewMode === id ? 'page' : undefined} onClick={() => { playPopSound(); setViewMode(id); }}>{label}</button>
            ))}
          </nav>

          {viewMode !== 'stories' && albumPhotos.length === 0 && <p>No photos yet. Your words are under Stories.</p>}

          {viewMode === 'gallery' && albumPhotos.length > 0 && <MemoriesFlexGallery photos={albumPhotos} onOpen={openLightbox} />}

          {viewMode === 'stories' && (
            <>
              <div className="memories-filter" role="group" aria-label="Kind of memory">
                {categories.map((cat) => <button key={cat} type="button" aria-pressed={activeCategory === cat} onClick={() => { playPopSound(); setActiveCategory(cat); }}>{cat}</button>)}
              </div>
              {filteredMemories.length === 0 && <p>Nothing here yet.</p>}
              <div className="memories-stories">
                {filteredMemories.map((mem) => (
                  <button key={mem.id} type="button" onClick={() => { playPopSound(); setSelectedMemory(mem); }}>
                    {mem.imageUrl && <img src={mem.imageUrl} alt="" loading="lazy" />}
                    <span>
                      <strong>{mem.title}</strong>
                      <small>{[mem.date, mem.location, mem.hasMotion && 'moving strip'].filter(Boolean).join(', ')}</small>
                      {mem.note && <span>{mem.note}</span>}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {viewMode === 'album' && albumPhotos.length > 0 && (
            <div className="memories-shelf">
              {albumPhotos.map((mem, idx) => (
                <button key={mem.id} type="button" onClick={() => openLightbox(idx)}>
                  <img src={mem.imageUrl} alt="" loading="lazy" />
                  <strong>{mem.title}</strong>
                  <small>{mem.date}</small>
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* MODAL 1: ADD MEMORY / UPLOAD FROM GALLERY */}
      {showAddModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(20, 26, 32, 0.55)',
            backdropFilter: 'blur(5px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            animation: 'fadeIn 0.2s ease'
          }}
          onClick={() => setShowAddModal(false)}
        >
          <div 
            style={{ 
              backgroundColor: '#FFFFFF', 
              borderRadius: '24px', 
              maxWidth: '520px', 
              width: '100%', 
              padding: '1.75rem',
              boxShadow: 'var(--shadow-lg)',
              border: '2px solid var(--border-subtle, #232B2B)',
              maxHeight: '90vh',
              overflowY: 'auto'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Title */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <div>
                <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.5rem', lineHeight: 1.2, margin: 0 }}>
                  Add a memory
                </h3>
                <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                  A photo, a few words, or both.
                </span>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '4px' }}
              >
                <X size={20} color="var(--text-muted)" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              
              {/* Photo Upload Dropzone Area */}
              <div>
                <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem' }}>
                  Photo (optional)
                </label>

                <input 
                  type="file" 
                  ref={fileInputRef} 
                  accept="image/*" 
                  style={{ display: 'none' }} 
                  onChange={handleFileInputChange} 
                />

                {uploadedPhotoUrl ? (
                  /* Uploaded Photo Preview Card */
                  <div 
                    style={{ 
                      position: 'relative', 
                      borderRadius: '14px', 
                      overflow: 'hidden', 
                      border: '2px solid var(--border-subtle, #232B2B)',
                      backgroundColor: '#F8F6F0',
                      boxShadow: '1px 2px 0 rgba(0,0,0,0.08)'
                    }}
                  >
                    <img 
                      src={uploadedPhotoUrl} 
                      alt="Uploaded preview" 
                      style={{ width: '100%', maxHeight: '200px', objectFit: 'cover', display: 'block' }} 
                    />
                    <div 
                      style={{ 
                        padding: '0.55rem 0.75rem', 
                        display: 'flex', 
                        justifyContent: 'space-between', 
                        alignItems: 'center',
                        backgroundColor: '#FFFFFF',
                        borderTop: '1px solid var(--border-subtle)'
                      }}
                    >
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-main)', fontWeight: 600, textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap', maxWidth: '240px' }}>
                        {uploadedPhotoName || 'Photo loaded'}
                      </span>
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          style={{
                            background: '#F0EFEA',
                            border: '1px solid var(--border-subtle)',
                            borderRadius: '6px',
                            padding: '0.2rem 0.55rem',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Change
                        </button>
                        <button
                          type="button"
                          onClick={() => { setUploadedPhotoUrl(null); setUploadedPhotoName(''); }}
                          style={{
                            background: '#FFEBEE',
                            border: '1px solid #EF9A9A',
                            color: '#C62828',
                            borderRadius: '6px',
                            padding: '0.2rem 0.55rem',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            cursor: 'pointer'
                          }}
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Drag & Drop Upload Zone */
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    style={{
                      border: isDragging ? '2px dashed var(--primary-dark)' : '2px dashed #B8C2B6',
                      backgroundColor: isDragging ? '#EBF0E9' : '#F7F6F1',
                      borderRadius: '14px',
                      padding: '1.25rem 1rem',
                      textAlign: 'center',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
                      <div 
                        style={{ 
                          width: '42px', 
                          height: '42px', 
                          borderRadius: '50%', 
                          backgroundColor: '#FFFFFF', 
                          border: '1.5px solid var(--border-subtle, #232B2B)', 
                          display: 'flex', 
                          alignItems: 'center', 
                          justifyContent: 'center',
                          boxShadow: '1px 1px 0 rgba(0,0,0,0.06)'
                        }}
                      >
                        <Upload size={18} color="#2B3A4C" />
                      </div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-main)' }}>
                        {isProcessingPhoto ? 'Getting your photo ready…' : 'Choose a photo'}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        or drop one here
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Title */}
              <div>
                <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem' }}>
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Our first call"
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1.5px solid var(--border-subtle, #232B2B)', fontSize: '0.875rem' }}
                  required
                />
              </div>

              {/* Category, Date & Location Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem' }}>
                    Kind
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    style={{ width: '100%', padding: '0.55rem 0.65rem', borderRadius: '10px', border: '1.5px solid var(--border-subtle, #232B2B)', fontSize: '0.825rem' }}
                  >
                    <option value="Photos">Photos</option>
                    <option value="Letters">Letters</option>
                    <option value="Milestones">Milestones</option>
                    <option value="Travel">Travel</option>
                    <option value="Date Night">Date Night</option>
                  </select>
                </div>

                <div>
                  <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem' }}>
                    Date
                  </label>
                  <input
                    type="text"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    placeholder="October 14"
                    style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1.5px solid var(--border-subtle, #232B2B)', fontSize: '0.825rem' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem' }}>
                  Place (optional)
                </label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Where was it?"
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1.5px solid var(--border-subtle, #232B2B)', fontSize: '0.825rem' }}
                />
              </div>

              {/* Note / Story */}
              <div>
                <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.3rem' }}>
                  What happened (optional)
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder=""
                  style={{ width: '100%', padding: '0.55rem 0.75rem', borderRadius: '10px', border: '1.5px solid var(--border-subtle, #232B2B)', fontSize: '0.85rem', resize: 'none' }}
                />
              </div>

              {/* Modal Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '0.5rem' }}>
                <button 
                  type="button" 
                  className="btn-outline" 
                  onClick={() => setShowAddModal(false)}
                  style={{ padding: '0.55rem 1rem', borderRadius: '10px', fontSize: '0.85rem' }}
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={isProcessingPhoto}
                  style={{
                    backgroundColor: isProcessingPhoto ? '#7F909F' : '#2B3A4C',
                    color: '#FFFFFF',
                    padding: '0.55rem 1.35rem',
                    borderRadius: '10px',
                    fontWeight: 600,
                    fontSize: '0.85rem',
                    border: '1.5px solid #232B2B',
                    boxShadow: '0 2.5px 0 #182230',
                    cursor: isProcessingPhoto ? 'not-allowed' : 'pointer',
                    opacity: isProcessingPhoto ? 0.8 : 1
                  }}
                >
                  {isProcessingPhoto ? 'Getting your photo ready…' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: MEMORY STORY DETAIL MODAL */}
      {selectedMemory && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(20, 26, 32, 0.65)',
            backdropFilter: 'blur(5px)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
            animation: 'fadeIn 0.2s ease'
          }}
          onClick={() => setSelectedMemory(null)}
        >
          <div 
            style={{ 
              backgroundColor: '#FFFFFF', 
              borderRadius: '24px', 
              maxWidth: '560px', 
              width: '100%', 
              overflow: 'hidden',
              boxShadow: 'var(--shadow-lg)',
              border: '2px solid var(--border-subtle, #232B2B)',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Photo if available */}
            {selectedMemory.imageUrl && (
              <div 
                style={{ 
                  position: 'relative', 
                  maxHeight: '300px', 
                  overflow: 'hidden', 
                  backgroundColor: '#1E2530',
                  borderBottom: '2px solid var(--border-subtle, #232B2B)'
                }}
              >
                <img 
                  src={selectedMemory.imageUrl} 
                  alt={selectedMemory.title} 
                  style={{ width: '100%', height: '100%', maxHeight: '300px', objectFit: 'cover', display: 'block' }} 
                />
                <button
                  onClick={() => downloadPhoto(selectedMemory.imageUrl, selectedMemory.title)}
                  style={{
                    position: 'absolute',
                    top: '12px',
                    right: '12px',
                    backgroundColor: 'rgba(255, 255, 255, 0.9)',
                    border: '1px solid var(--border-subtle)',
                    borderRadius: '50%',
                    width: '34px',
                    height: '34px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    cursor: 'pointer',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.2)'
                  }}
                  title="Download photo"
                >
                  <Download size={16} color="#232B2B" />
                </button>
              </div>
            )}

            {/* Content Details */}
            <div style={{ padding: '1.75rem', overflowY: 'auto' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-eyebrow, #5A695A)', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  {selectedMemory.date}
                </span>
                {selectedMemory.location && (
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                    <MapPin size={11} /> {selectedMemory.location}
                  </span>
                )}
              </div>

              <h3 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.7rem', color: 'var(--text-main)', marginBottom: '0.85rem', lineHeight: 1.25 }}>
                {selectedMemory.title}
              </h3>

              {/* Photobooth Motion Video Replay (if available) */}
              {selectedMemory.motionUrl && (
                <div style={{ marginBottom: '1.25rem', borderRadius: '14px', overflow: 'hidden', border: '1.5px solid #22C55E', boxShadow: '0 4px 16px rgba(0,0,0,0.1)' }}>
                  <div style={{ backgroundColor: '#101426', padding: '7px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#4ADE80', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Film size={13} /> Moving strip
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDownloadMotionVideo(selectedMemory.motionUrl, selectedMemory.id)}
                      style={{ background: 'none', border: 'none', color: '#93C5FD', fontSize: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.25rem', fontWeight: 600, cursor: 'pointer' }}
                    >
                      <Download size={12} /> Save video
                    </button>
                  </div>
                  <video
                    src={selectedMemory.motionUrl}
                    autoPlay
                    loop
                    playsInline
                    controls
                    style={{ width: '100%', maxHeight: '340px', backgroundColor: '#000', display: 'block' }}
                  />
                </div>
              )}

              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: 'var(--text-main)', marginBottom: '1.5rem', whiteSpace: 'pre-line' }}>
                {selectedMemory.note}
              </p>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '1rem', borderTop: '1px solid rgba(0,0,0,0.08)' }}>
                <button
                  onClick={() => handleDelete(selectedMemory.id)}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#D32F2F',
                    cursor: 'pointer',
                    fontSize: '0.8rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    fontWeight: 600
                  }}
                >
                  <Trash2 size={14} /> Delete
                </button>

                <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                  {selectedMemory.imageUrl && (
                    <button
                      type="button"
                      className="btn-outline"
                      onClick={() => handleDownloadPhoto(selectedMemory.imageUrl, selectedMemory.title)}
                      style={{ padding: '0.45rem 0.95rem', fontSize: '0.825rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}
                    >
                      <Download size={14} /> Save photo
                    </button>
                  )}
                  <button
                    className="btn-primary"
                    onClick={() => setSelectedMemory(null)}
                    style={{ padding: '0.45rem 1.2rem', fontSize: '0.85rem' }}
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: FULLSCREEN PHOTO LIGHTBOX VIEWER */}
      {lightboxIndex !== null && albumPhotos[lightboxIndex] && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(12, 16, 22, 0.92)',
            backdropFilter: 'blur(8px)',
            zIndex: 1100,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
            animation: 'fadeIn 0.2s ease'
          }}
          onClick={() => setLightboxIndex(null)}
        >
          {/* Top Bar with counter & controls */}
          <div 
            style={{ 
              position: 'absolute', 
              top: '16px', 
              left: '20px', 
              right: '20px', 
              display: 'flex', 
              justifyContent: 'space-between', 
              alignItems: 'center',
              color: '#FFFFFF',
              zIndex: 10
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'rgba(255,255,255,0.85)' }}>
              {lightboxIndex + 1} of {albumPhotos.length}
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
              <button
                onClick={(e) => { e.stopPropagation(); handleDownloadPhoto(albumPhotos[lightboxIndex].imageUrl, albumPhotos[lightboxIndex].title); }}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: '1px solid rgba(255,255,255,0.3)',
                  color: '#FFFFFF',
                  borderRadius: '999px',
                  padding: '0.35rem 0.8rem',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem'
                }}
              >
                <Download size={14} /> Download
              </button>

              <button
                onClick={(e) => {
                  e.stopPropagation();
                  const currentPhoto = albumPhotos[lightboxIndex];
                  if (currentPhoto) {
                    handleDelete(currentPhoto.id, e);
                  }
                }}
                style={{
                  background: 'rgba(220, 38, 38, 0.28)',
                  border: '1px solid rgba(239, 68, 68, 0.55)',
                  color: '#FCA5A5',
                  borderRadius: '999px',
                  padding: '0.35rem 0.8rem',
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  transition: 'background 0.15s ease'
                }}
                title="Delete this photo from memories"
              >
                <Trash2 size={14} /> Delete
              </button>

              <button
                onClick={() => setLightboxIndex(null)}
                style={{
                  background: 'rgba(255,255,255,0.15)',
                  border: 'none',
                  color: '#FFFFFF',
                  borderRadius: '50%',
                  width: '36px',
                  height: '36px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer'
                }}
              >
                <X size={20} />
              </button>
            </div>
          </div>

          {/* Navigation Arrows */}
          <button
            onClick={prevLightbox}
            style={{
              position: 'absolute',
              left: '16px',
              backgroundColor: 'rgba(255,255,255,0.18)',
              border: 'none',
              borderRadius: '50%',
              width: '44px',
              height: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              cursor: 'pointer',
              zIndex: 10,
              transition: 'background-color 0.15s ease'
            }}
            title="Previous photo"
          >
            <ChevronLeft size={24} />
          </button>

          <button
            onClick={nextLightbox}
            style={{
              position: 'absolute',
              right: '16px',
              backgroundColor: 'rgba(255,255,255,0.18)',
              border: 'none',
              borderRadius: '50%',
              width: '44px',
              height: '44px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#FFFFFF',
              cursor: 'pointer',
              zIndex: 10,
              transition: 'background-color 0.15s ease'
            }}
            title="Next photo"
          >
            <ChevronRight size={24} />
          </button>

          {/* Center Polaroid / Photo Display */}
          <div 
            style={{ 
              maxWidth: '680px', 
              width: '100%', 
              backgroundColor: '#FFFFFF', 
              borderRadius: '16px', 
              padding: '14px 14px 18px 14px', 
              boxShadow: '0 12px 40px rgba(0,0,0,0.5)',
              display: 'flex',
              flexDirection: 'column',
              border: '2px solid rgba(255,255,255,0.2)'
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div 
              style={{ 
                maxHeight: '62vh', 
                overflow: 'hidden', 
                borderRadius: '10px', 
                backgroundColor: '#111', 
                display: 'flex', 
                alignItems: 'center', 
                justifyContent: 'center' 
              }}
            >
              <img 
                src={albumPhotos[lightboxIndex].imageUrl} 
                alt={albumPhotos[lightboxIndex].title} 
                style={{ 
                  maxWidth: '100%', 
                  maxHeight: '62vh', 
                  objectFit: 'contain',
                  display: 'block' 
                }} 
              />
            </div>

            {/* Bottom Caption & Note in Polaroid frame */}
            <div style={{ marginTop: '0.85rem', padding: '0 0.5rem', textAlign: 'left' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                <h4 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.35rem', color: '#232B2B', margin: 0 }}>
                  {albumPhotos[lightboxIndex].title}
                </h4>
                <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>
                  {albumPhotos[lightboxIndex].date}
                </span>
              </div>
              <p style={{ fontSize: '0.84rem', color: '#4B5A4B', lineHeight: 1.45, margin: 0 }}>
                {albumPhotos[lightboxIndex].note}
              </p>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
