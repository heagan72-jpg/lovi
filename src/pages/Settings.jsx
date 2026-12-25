import '../styles/games.css';
import '../styles/settings.css';
import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import Avatar3DPreview from '../components/Avatar3DPreview';
import AvatarRenderer from '../components/AvatarRenderer';
import CityTimezonePicker from '../components/CityTimezonePicker';
import { Copy, Check, Type } from 'lucide-react';
import { alertState, turnOnAlerts, turnOffAlerts, sendTestAlert } from '../utils/alerts';
import { archiveMemories } from '../utils/memoryArchive';
import { saveMediaToGallery } from '../utils/photoboothGalleryExport';
import { playPopSound, playCelebrateSound, toggleToyStoryMusic, setCustomToyStoryAudioUrl } from '../utils/soundEffects';

import { TYPOGRAPHY_STYLES } from '../utils/themeHelper';
import { ROOM_ACTIVITIES } from '../context/AppContext';
import { getEffectiveActivity, getActivityInfo } from '../utils/activityHelper';
import { getNextOccurrenceDate, getMilestoneCountdown, formatMilestoneMonthDay, getDaysTogether } from '../utils/milestoneHelper';

export default function Settings({ onLogout: propsOnLogout }) {
  const { 
    currentUser, 
    updateAvatar: saveAvatar,
    updateUserGender,
    updateUserActivity,
    updateUserLocation,
    distanceKm,
    theme, 
    setTheme, 
    customTheme,
    updateCustomTheme,
    resetTheme,
    partner, 
    milestones,
    updateMilestones,
    toyStoryVolume,
    updateToyStoryVolume,
    pairWithPartner,
    unpairPartner,
    memories, letters, stickyNotes, capsules, photoboothStills,
    onLogout: ctxOnLogout
  } = useApp();

  const [archiveBusy, setArchiveBusy] = useState(false);
  const [archiveNote, setArchiveNote] = useState('');
  const downloadEverything = async () => {
    playPopSound(); setArchiveBusy(true); setArchiveNote('Collecting your memories');
    try {
      const strips = (photoboothStills || []).filter((url) => typeof url === 'string' && !memories.some((m) => m.imageUrl === url));
      const { blob, photos, missing } = await archiveMemories({
        names: partner?.isPaired ? `${currentUser.name} and ${partner.name}` : currentUser.name,
        memories: [...memories, ...strips.map((imageUrl) => ({ title: 'Photobooth', imageUrl }))], letters, notes: stickyNotes, capsules
      }, (n) => setArchiveNote(`Photos and videos collected: ${n}`));
      const saved = await saveMediaToGallery({ blob, fileName: `Lovi ${new Date().toLocaleDateString('sv')}.zip`, title: 'Our memories', text: '', mimeType: 'application/zip' });
      setArchiveNote(saved.aborted ? '' : `Saved. Photos and videos: ${photos}, letters: ${letters.length}, notes: ${stickyNotes.length}, capsules: ${capsules.length}.${missing ? ` ${missing} could not be read and ${missing === 1 ? 'is' : 'are'} not in the file. Check your connection and try again.` : ''}`);
    } catch (err) {
      console.warn('Download of memories failed:', err);
      setArchiveNote('That did not work. Your memories are still safe in Lovi. Try again.');
    }
    setArchiveBusy(false);
  };

  const onLogout = propsOnLogout || ctxOnLogout;

  const [alerts, setAlerts] = useState(alertState);
  const [alertNote, setAlertNote] = useState('');
  const [alertBusy, setAlertBusy] = useState(false);
  const changeAlerts = async (change, note) => {
    setAlertBusy(true); setAlertNote('');
    try { await change(); setAlertNote(note); } catch (e) { console.warn('[alerts]', e); setAlertNote('That did not work. Check your connection and try again.'); }
    setAlerts(alertState()); setAlertBusy(false);
  };
  const testAlert = () => changeAlerts(async () => {
    setAlertNote('Lock your phone now. It comes in about 5 seconds.');
    if (!await sendTestAlert()) throw new Error('not sent');
  }, 'Sent. If nothing showed up, check that your phone allows notifications for Lovi.');
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeSettingsSection, setActiveSettingsSection] = useState('avatar'); // 'avatar' | 'theme' | 'privacy' | 'milestones'
  const [locFeedback, setLocFeedback] = useState(null);
  const [isTestingToyStory, setIsTestingToyStory] = useState(false);
  const settingsSongInputRef = React.useRef(null);
  const glbFileInputRef = React.useRef(null);

  const [avatarSaveFeedback, setAvatarSaveFeedback] = useState(null);
  const [unpairingLoading, setUnpairingLoading] = useState(false);
  const [avatarStudioTab, setAvatarStudioTab] = useState('outfits'); // 'outfits' | 'hair' | 'details'
  const [outfitCategoryFilter, setOutfitCategoryFilter] = useState('all'); // 'all' | 'local' | 'toystory' | 'casual'

  // Every change saves itself; only a failed save needs a word.
  const updateAvatar = async (change) => {
    const { success } = await saveAvatar(change);
    setAvatarSaveFeedback(success ? null : { type: 'error', message: 'Your look is kept on this device, but it did not reach the server. Check your connection and change something again.' });
  };

  const handleGlbFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      playPopSound();
      const objectUrl = URL.createObjectURL(file);
      updateAvatar({
        modelType: 'glb',
        modelUrl: objectUrl,
        modelName: file.name
      });

    }
  };

  const handleRandomizeAvatar = () => {
    playPopSound();
    const randomPreset = STYLE_PRESETS[Math.floor(Math.random() * STYLE_PRESETS.length)];
    updateAvatar(randomPreset.avatar);
  };

  const handleUnpair = async () => {
    if (!window.confirm(`Are you sure you want to disconnect from ${partner?.name || 'your partner'}? You will both get new invite codes, which you can use to reconnect.`)) {
      return;
    }
    setUnpairingLoading(true);
    setPairError(null);
    setPairSuccess(null);
    try {
      if (unpairPartner) {
        await unpairPartner();
      }
      playPopSound();
      setPairSuccess('Successfully disconnected partner. You can now link with another code.');
      setTimeout(() => setPairSuccess(null), 4000);
    } catch (err) {
      setPairError(err.message || 'Could not disconnect. Please try again.');
    } finally {
      setUnpairingLoading(false);
    }
  };

  // Couple Pairing States in Settings
  const [partnerInputCode, setPartnerInputCode] = useState('');
  const [pairingLoading, setPairingLoading] = useState(false);
  const [pairError, setPairError] = useState(null);
  const [pairSuccess, setPairSuccess] = useState(null);

  const handleConnectPartnerInSettings = async (e) => {
    e.preventDefault();
    const clean = partnerInputCode.trim();
    if (!clean) return;
    setPairingLoading(true);
    setPairError(null);
    setPairSuccess(null);
    playPopSound();
    try {
      const res = await pairWithPartner(clean);
      playCelebrateSound();
      const partnerName = res?.partner?.name || 'your partner';
      setPairSuccess(`You are connected with ${partnerName}.`);
      setPartnerInputCode('');
      setTimeout(() => setPairSuccess(null), 5000);
    } catch (err) {
      setPairError(err.message || 'Could not connect with this code or email. Please verify with your partner.');
    } finally {
      setPairingLoading(false);
    }
  };

  const avatar = currentUser.avatar;

  const [genderCategory, setGenderCategory] = useState(currentUser.gender || 'male');

  const skinOptions = [
    { label: 'Fair Peach', value: '#FDDFCA' },
    { label: 'Warm Cream', value: '#F3CFB6' },
    { label: 'Honey Gold', value: '#D89A6A' },
    { label: 'Warm Tan', value: '#BA7746' },
    { label: 'Deep Cocoa', value: '#724424' },
  ];

  // Tailored Male / Masculine Hairstyles
  const maleHairStyles = [
    { label: 'Buzz Cut', value: 'buzz' },
    { label: 'Side Part Fade', value: 'sidepart' },
    { label: 'Textured Crop', value: 'short' },
    { label: 'Messy Waves', value: 'messy' },
    { label: 'Slick Undercut', value: 'undercut' },
    { label: 'Curls Fade', value: 'curls_fade' },
    { label: 'Man Bun', value: 'manbun' },
  ];

  // Tailored Female / Feminine Hairstyles
  const femaleHairStyles = [
    { label: 'Soft Bob', value: 'bob' },
    { label: 'Wavy Locks', value: 'wavy' },
    { label: 'Curtain Bangs', value: 'bangs' },
    { label: 'High Top Bun', value: 'topbun' },
    { label: 'Curly Afro', value: 'curly' },
    { label: 'Cozy Ponytail', value: 'ponytail' },
    { label: 'Pixie Crop', value: 'short' },
  ];

  // All combined
  const allHairStyles = [
    { label: 'Buzz Cut (Men)', value: 'buzz' },
    { label: 'Side Part (Men)', value: 'sidepart' },
    { label: 'Textured Crop', value: 'short' },
    { label: 'Messy Waves', value: 'messy' },
    { label: 'Slick Undercut', value: 'undercut' },
    { label: 'Curls Fade', value: 'curls_fade' },
    { label: 'Man Bun', value: 'manbun' },
    { label: 'Soft Bob', value: 'bob' },
    { label: 'Wavy Locks', value: 'wavy' },
    { label: 'Curtain Bangs', value: 'bangs' },
    { label: 'High Top Bun', value: 'topbun' },
    { label: 'Curly Afro', value: 'curly' },
    { label: 'Ponytail', value: 'ponytail' },
  ];

  const currentHairStyleOptions = genderCategory === 'male' 
    ? maleHairStyles 
    : genderCategory === 'female' 
    ? femaleHairStyles 
    : allHairStyles;

  const hairColorOptions = [
    { label: 'Espresso', value: '#3E2723' },
    { label: 'Chestnut', value: '#6D4C41' },
    { label: 'Charcoal', value: '#292E28' },
    { label: 'Honey Blonde', value: '#C69C6D' },
    { label: 'Sage Mint', value: '#83A284' },
  ];

  // Curated 1-Tap Signature Style Presets (Instant Local Asian & Toy Story looks)
  const STYLE_PRESETS = [
    {
      id: 'uncle',
      title: 'Kopitiam Uncle',
      desc: 'Pagoda singlet, towel & shorts',
      icon: '☕',
      badge: 'Local Legend',
      badgeBg: 'rgba(217, 119, 6, 0.15)',
      badgeColor: '#B45309',
      avatar: {
        outfit: 'uncle',
        hairStyle: 'sidepart',
        hairColor: '#292E28',
        accessory: 'uncle_mustache',
        skin: '#F3CFB6',
        expression: 'smile',
        outfitColor: '#4D5C48'
      }
    },
    {
      id: 'batik',
      title: 'Heritage Batik',
      desc: 'Batik shirt & smart chinos',
      icon: '🌺',
      badge: 'Tradition',
      badgeBg: 'rgba(59, 130, 246, 0.15)',
      badgeColor: '#1D4ED8',
      avatar: {
        outfit: 'batik',
        hairStyle: 'sidepart',
        hairColor: '#3E2723',
        accessory: 'glasses',
        skin: '#F3CFB6',
        expression: 'smile',
        outfitColor: '#1B314B'
      }
    },
    {
      id: 'streetwear',
      title: 'Streetwear Drop',
      desc: 'Boxy tee & cargo pants',
      icon: '🛹',
      badge: 'Urban Asian',
      badgeBg: 'rgba(168, 85, 247, 0.15)',
      badgeColor: '#7E22CE',
      avatar: {
        outfit: 'oversized_tee',
        hairStyle: 'messy',
        hairColor: '#292E28',
        accessory: 'none',
        skin: '#F3CFB6',
        expression: 'smile',
        outfitColor: '#222222'
      }
    },
    {
      id: 'cheongsam',
      title: 'Modern Qipao',
      desc: 'Mandarin collar silk dress',
      icon: '🌸',
      badge: 'Timeless',
      badgeBg: 'rgba(239, 68, 68, 0.15)',
      badgeColor: '#B91C1C',
      avatar: {
        outfit: 'cheongsam',
        hairStyle: 'wavy',
        hairColor: '#292E28',
        accessory: 'blush',
        skin: '#FDDFCA',
        expression: 'joyful',
        outfitColor: '#B91C1C'
      }
    },
    {
      id: 'linen',
      title: 'Cafe Linen',
      desc: 'Breezy linen & relaxed fit',
      icon: '🌿',
      badge: 'Aesthetic',
      badgeBg: 'rgba(16, 185, 129, 0.15)',
      badgeColor: '#047857',
      avatar: {
        outfit: 'linen',
        hairStyle: 'short',
        hairColor: '#3E2723',
        accessory: 'glasses',
        skin: '#FDDFCA',
        expression: 'smile',
        outfitColor: '#E8E2D5'
      }
    },
    {
      id: 'polo_uncle',
      title: 'Neighborhood Polo',
      desc: 'Smart polo & comfortable slacks',
      icon: '👕',
      badge: 'Smart Casual',
      badgeBg: 'rgba(100, 116, 139, 0.15)',
      badgeColor: '#334155',
      avatar: {
        outfit: 'polo_uncle',
        hairStyle: 'sidepart',
        hairColor: '#3E2723',
        accessory: 'none',
        skin: '#F3CFB6',
        expression: 'smile',
        outfitColor: '#334155'
      }
    },
    {
      id: 'woody',
      title: 'Sheriff Woody',
      desc: 'Cowboy hat, vest & jeans',
      icon: '🤠',
      badge: 'Toy Story',
      badgeBg: 'rgba(234, 88, 12, 0.15)',
      badgeColor: '#C2410C',
      avatar: {
        outfit: 'woody',
        hairStyle: 'sidepart',
        hairColor: '#3E2723',
        accessory: 'woody_hat',
        skin: '#F3CFB6',
        expression: 'smile',
        outfitColor: '#E8C547'
      }
    },
    {
      id: 'buzz',
      title: 'Buzz Lightyear',
      desc: 'Galactic armor & helmet',
      icon: '🚀',
      badge: 'Toy Story',
      badgeBg: 'rgba(234, 88, 12, 0.15)',
      badgeColor: '#C2410C',
      avatar: {
        outfit: 'buzz',
        hairStyle: 'buzz',
        hairColor: '#3E2723',
        accessory: 'buzz_hood',
        skin: '#F3CFB6',
        expression: 'smile',
        outfitColor: '#F8FAFC'
      }
    },
    {
      id: 'jessie',
      title: 'Cowgirl Jessie',
      desc: 'Yodel cowgirl shirt & chaps',
      icon: '🎀',
      badge: 'Toy Story',
      badgeBg: 'rgba(234, 88, 12, 0.15)',
      badgeColor: '#C2410C',
      avatar: {
        outfit: 'jessie',
        hairStyle: 'ponytail',
        hairColor: '#B5502E',
        accessory: 'none',
        skin: '#FDDFCA',
        expression: 'joyful',
        outfitColor: '#FFFFFF'
      }
    },
    {
      id: 'alien',
      title: 'Pizza Planet Alien',
      desc: 'Blue suit & space antenna',
      icon: '👽',
      badge: 'Toy Story',
      badgeBg: 'rgba(234, 88, 12, 0.15)',
      badgeColor: '#C2410C',
      avatar: {
        outfit: 'alien',
        hairStyle: 'buzz',
        hairColor: '#292E28',
        accessory: 'alien_antenna',
        skin: '#F3CFB6',
        expression: 'smile',
        outfitColor: '#1B6AC9'
      }
    }
  ];

  // Outfits per character type (category drives the Local / Toy Story / Casual filter)
  const maleOutfits = [
    { label: 'Kopitiam Uncle', value: 'uncle', category: 'local' },
    { label: 'Heritage Batik', value: 'batik', category: 'local' },
    { label: 'Streetwear Tee', value: 'oversized_tee', category: 'local' },
    { label: 'Neighborhood Polo', value: 'polo_uncle', category: 'local' },
    { label: 'Woody Cowboy', value: 'woody', category: 'toystory' },
    { label: 'Buzz Lightyear', value: 'buzz', category: 'toystory' },
    { label: 'Alien Space Suit', value: 'alien', category: 'toystory' },
    { label: 'Button-up Flannel', value: 'flannel', category: 'casual' },
    { label: 'Jacket & Tee', value: 'jacket', category: 'casual' },
    { label: 'Casual Hoodie', value: 'hoodie', category: 'casual' },
    { label: 'Crewneck Sweater', value: 'sweater', category: 'casual' },
    { label: 'Tailored Blazer', value: 'suit', category: 'casual' },
    { label: 'Open Cardigan', value: 'cardigan', category: 'casual' },
  ];

  const femaleOutfits = [
    { label: 'Modern Qipao', value: 'cheongsam', category: 'local' },
    { label: 'Heritage Batik', value: 'batik', category: 'local' },
    { label: 'Streetwear Tee', value: 'oversized_tee', category: 'local' },
    { label: 'Breezy Linen', value: 'linen', category: 'local' },
    { label: 'Jessie Cowgirl', value: 'jessie', category: 'toystory' },
    { label: 'Woody Cowboy', value: 'woody', category: 'toystory' },
    { label: 'Buzz Lightyear', value: 'buzz', category: 'toystory' },
    { label: 'Alien Space Suit', value: 'alien', category: 'toystory' },
    { label: 'Cozy Dress', value: 'dress', category: 'casual' },
    { label: 'Knit Sweater', value: 'sweater', category: 'casual' },
    { label: 'Warm Hoodie', value: 'hoodie', category: 'casual' },
    { label: 'Cute Overalls', value: 'overalls', category: 'casual' },
    { label: 'Layered Cardigan', value: 'cardigan', category: 'casual' },
  ];

  const allOutfits = [
    { label: 'Kopitiam Uncle', value: 'uncle', category: 'local' },
    { label: 'Heritage Batik', value: 'batik', category: 'local' },
    { label: 'Streetwear Tee', value: 'oversized_tee', category: 'local' },
    { label: 'Modern Qipao', value: 'cheongsam', category: 'local' },
    { label: 'Woody Cowboy', value: 'woody', category: 'toystory' },
    { label: 'Buzz Lightyear', value: 'buzz', category: 'toystory' },
    { label: 'Jessie Cowgirl', value: 'jessie', category: 'toystory' },
    { label: 'Alien Space Suit', value: 'alien', category: 'toystory' },
    { label: 'Button-up Flannel', value: 'flannel', category: 'casual' },
    { label: 'Jacket & Tee', value: 'jacket', category: 'casual' },
    { label: 'Casual Hoodie', value: 'hoodie', category: 'casual' },
    { label: 'Crewneck Sweater', value: 'sweater', category: 'casual' },
    { label: 'Tailored Blazer', value: 'suit', category: 'casual' },
    { label: 'Cardigan', value: 'cardigan', category: 'casual' },
    { label: 'Cozy Dress', value: 'dress', category: 'casual' },
    { label: 'Cute Overalls', value: 'overalls', category: 'casual' },
  ];

  const currentOutfitOptions = genderCategory === 'male'
    ? maleOutfits
    : genderCategory === 'female'
    ? femaleOutfits
    : allOutfits;

  const outfitColorOptions = [
    { label: 'Sage Green', value: '#A8B9A0' },
    { label: 'Muted Navy', value: '#34445C' },
    { label: 'Warm Cream', value: '#F5F3EE' },
    { label: 'Terracotta', value: '#CE7E60' },
    { label: 'Slate Grey', value: '#6B7280' },
    { label: 'Studio Obsidian', value: '#1F1D1C' },
  ];

  const accessoryOptions = [
    { label: 'None', value: 'none' },
    { label: "Woody's Cowboy Hat", value: 'woody_hat' },
    { label: 'Space Ranger Helmet', value: 'buzz_hood' },
    { label: 'Alien Antenna & Ears', value: 'alien_antenna' },
    { label: 'Uncle Mustache', value: 'uncle_mustache' },
    { label: 'Wire Glasses', value: 'glasses' },
    { label: 'Cozy Beanie', value: 'beanie' },
    { label: 'Headphones', value: 'headphones' },
    { label: 'Rosy Blush', value: 'blush' },
  ];

  const expressionOptions = [
    { label: 'Sweet Smile', value: 'smile' },
    { label: 'Playful Wink', value: 'wink' },
    { label: 'Cozy Sleep', value: 'sleep' },
    { label: 'Joyful Laugh', value: 'joyful' },
  ];

  const themesList = [
    {
      id: 'default',
      name: 'Sage & Warm Cream',
      badge: 'Official',
      desc: 'The official calm, peaceful aesthetic with warm earthy tones.',
      preview: ['#F5F3EE', '#A8B9A0', '#34445C'],
      typographyName: 'Literary Editorial',
      fontFamily: "'Newsreader', Georgia, serif",
      fontSample: 'Newsreader • Bookish, warm & contemplative'
    },
    {
      id: 'midnight',
      name: 'Starlit Midnight',
      badge: 'Dark Mode',
      desc: 'Sleek celestial dark mode for quiet nighttime calls across timezones.',
      preview: ['#1D2430', '#8FA885', '#8BA2C4'],
      typographyName: 'Celestial Modern',
      fontFamily: "'Space Grotesk', sans-serif",
      fontSample: 'Space Grotesk • Sleek luminous geometric lines'
    },
    {
      id: 'cedar',
      name: 'Warm Linen & Cedar',
      badge: 'Cabin Cozy',
      desc: 'Earthy caramel notes & rich bookshop serif for a wooden cabin feel.',
      preview: ['#F6F2EC', '#9C7A63', '#3C4A5A'],
      typographyName: 'Artisanal Heritage',
      fontFamily: "'Playfair Display', Georgia, serif",
      fontSample: 'Playfair Display • Classic craft paper & poetry'
    },
    {
      id: 'forest',
      name: 'Forest Mist',
      badge: 'Botanical',
      desc: 'Deep spruce and morning mist for a soothing natural sanctuary.',
      preview: ['#F2F5F2', '#5E7A68', '#31424C'],
      typographyName: 'Nordic Botanical',
      fontFamily: "'Lora', Georgia, serif",
      fontSample: 'Lora • Serene organic curves & airy calm'
    },
    {
      id: 'rose',
      name: 'Dusty Rose & Blossom',
      badge: 'Romantic',
      desc: 'Soft blush petals and nostalgic romance with pillowy curves.',
      preview: ['#FAF5F5', '#C47B89', '#483842'],
      typographyName: 'Velvet Romance',
      fontFamily: "'Fraunces', Georgia, serif",
      fontSample: 'Fraunces • Pillow-soft warm romantic serif'
    },
  ];

  const inviteCode = currentUser?.coupleCode || currentUser?.invite_code;
  const handleCopyCode = () => {
    navigator.clipboard.writeText(inviteCode);
    setCopiedCode(true);
    playPopSound();
    setTimeout(() => setCopiedCode(false), 3000);
  };

  return (
    <div className="page-container animate-fade-in">
      <header className="games-head"><h1>Settings</h1></header>
      <nav className="settings-tabs" aria-label="Settings">
        {[['avatar', 'Your character'], ['theme', 'Colors'], ['privacy', 'You two'], ['milestones', 'Dates']].map(([id, label]) => (
          <button key={id} type="button" aria-current={activeSettingsSection === id ? 'page' : undefined} onClick={() => { playPopSound(); setActiveSettingsSection(id); }}>{label}</button>
        ))}
      </nav>

      {/* SECTION 1: AVATAR CUSTOMIZER */}
      {activeSettingsSection === 'avatar' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.25rem', alignItems: 'start' }}>
          
          {/* Avatar Live 3D Preview Card */}
          <div className="card sticky-desktop-only" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '1.25rem', textAlign: 'center' }}>
            <div style={{ marginBottom: '0.75rem' }}>
              <Avatar3DPreview avatar={avatar} size={200} interactive={true} />
            </div>
            <h3 style={{ fontSize: '1.15rem', marginBottom: '0.15rem' }}>{currentUser.name}</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '0.5rem' }}>
              Used in the 3D room, photobooth, and letters.
            </p>
            {avatarSaveFeedback
              ? <p className="settings-warn" role="alert">{avatarSaveFeedback.message}</p>
              : <p className="settings-note">Changes save as you make them.</p>}

            {/* 3D Room Activity Selector */}
            <div style={{ marginTop: '1rem', width: '100%', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.85rem', textAlign: 'left' }}>
              <span style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem', color: 'var(--text-main)' }}>
                What you are doing in the room
              </span>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>
                Your character does this in the 3D room.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {ROOM_ACTIVITIES.map(act => {
                  const currentSetting = currentUser.currentActivity || 'auto';
                  const isActive = currentSetting === act.id;
                  const effective = getEffectiveActivity(currentUser);
                  const effectiveInfo = getActivityInfo(effective, currentUser);
                  return (
                    <button
                      key={act.id}
                      type="button"
                      onClick={() => {
                        playPopSound();
                        updateUserActivity(act.id);
                      }}
                      className="settings-activity"
                      style={{
                        textAlign: 'left',
                        padding: '0.38rem 0.65rem',
                        borderRadius: '8px',
                        fontSize: '0.78rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        background: isActive ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                        color: isActive ? 'var(--primary-dark)' : 'var(--text-main)',
                        fontWeight: isActive ? 600 : 400,
                        border: isActive ? '1px solid var(--primary-dark)' : '1px solid var(--border-subtle)',
                        cursor: 'pointer',
                        transition: 'all 0.18s ease'
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span>{act.id === 'auto' ? `Follow my day (now: ${effectiveInfo.title})` : act.label}</span>
                      </span>
                      {isActive && <Check size={13} color="var(--primary-dark)" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Customization Controls: Redesigned Simple & Easy Character Choice */}
          <div className="card settings-look" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '1.25rem' }}>
            
            <div style={{ background: 'var(--bg-card-subtle)', padding: '0.85rem', borderRadius: '16px', border: '1px solid var(--border-subtle)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                <div>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-main)' }}>
                    Whole looks
                  </span>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                    Tap one to put it on.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleRandomizeAvatar}
                  style={{
                    padding: '0.35rem 0.65rem',
                    borderRadius: '999px',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    background: 'var(--bg-card)',
                    border: '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.3rem',
                    color: 'var(--text-main)',
                    boxShadow: 'var(--shadow-sm)'
                  }}
                  title="Randomize complete outfit look"
                >
                  <span>Surprise me</span>
                </button>
              </div>

              {/* Horizontal Scrollable Presets Grid */}
              <div 
                className="scroll-pills-row" 
                style={{ 
                  display: 'flex', 
                  gap: '0.55rem', 
                  overflowX: 'auto', 
                  paddingBottom: '0.4rem',
                  scrollbarWidth: 'thin'
                }}
              >
                {STYLE_PRESETS.map(p => {
                  const isEquipped = avatar.outfit === p.avatar.outfit;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        playPopSound();
                        updateAvatar(p.avatar);
                      }}
                      style={{
                        flex: '0 0 auto',
                        minWidth: '120px',
                        maxWidth: '135px',
                        padding: '0.6rem 0.5rem',
                        borderRadius: '14px',
                        border: isEquipped ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
                        background: isEquipped ? 'var(--primary-light)' : 'var(--bg-card)',
                        cursor: 'pointer',
                        textAlign: 'left',
                        position: 'relative',
                        transition: 'all 0.18s ease',
                        boxShadow: isEquipped ? '0 3px 10px rgba(168, 185, 160, 0.3)' : 'none',
                        transform: isEquipped ? 'scale(1.02)' : 'none'
                      }}
                    >
                      {isEquipped && (
                        <div style={{ position: 'absolute', top: '6px', right: '6px', width: '16px', height: '16px', borderRadius: '50%', backgroundColor: 'var(--primary)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <Check size={10} strokeWidth={3} />
                        </div>
                      )}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                        <span 
                          style={{ 
                            fontSize: '0.75rem', 
                            fontWeight: 700, 
                            padding: '0.15rem 0.4rem', 
                            borderRadius: '999px',
                            background: 'var(--color-paper-3)',
                            color: 'var(--color-ink-2)'
                          }}
                        >
                          {p.badge}
                        </span>
                      </div>
                      <div style={{ fontWeight: 700, fontSize: '0.78rem', color: isEquipped ? 'var(--primary-dark)' : 'var(--text-main)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {p.title}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.2 }}>
                        {p.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. SUB-NAVIGATION TABS (SIMPLE & CATEGORIZED) */}
            <div style={{ display: 'flex', gap: '0.4rem', borderBottom: '1px solid var(--border-subtle)', paddingBottom: '0.5rem' }}>
              <button
                type="button"
                onClick={() => { playPopSound(); setAvatarStudioTab('outfits'); }}
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: avatarStudioTab === 'outfits' ? 700 : 500,
                  backgroundColor: avatarStudioTab === 'outfits' ? 'var(--secondary, #2B3A4C)' : 'transparent',
                  color: avatarStudioTab === 'outfits' ? 'var(--bg-card)' : 'var(--text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  transition: 'all 0.18s ease'
                }}
              >
                <span>Outfits & Colors</span>
              </button>

              <button
                type="button"
                onClick={() => { playPopSound(); setAvatarStudioTab('hair'); }}
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: avatarStudioTab === 'hair' ? 700 : 500,
                  backgroundColor: avatarStudioTab === 'hair' ? 'var(--secondary, #2B3A4C)' : 'transparent',
                  color: avatarStudioTab === 'hair' ? 'var(--bg-card)' : 'var(--text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  transition: 'all 0.18s ease'
                }}
              >
                <span>Hair & Face</span>
              </button>

              <button
                type="button"
                onClick={() => { playPopSound(); setAvatarStudioTab('details'); }}
                style={{
                  padding: '0.4rem 0.85rem',
                  borderRadius: '999px',
                  fontSize: '0.8rem',
                  fontWeight: avatarStudioTab === 'details' ? 700 : 500,
                  backgroundColor: avatarStudioTab === 'details' ? 'var(--secondary, #2B3A4C)' : 'transparent',
                  color: avatarStudioTab === 'details' ? 'var(--bg-card)' : 'var(--text-muted)',
                  border: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.35rem',
                  transition: 'all 0.18s ease'
                }}
              >
                <span>Details & Extras</span>
              </button>
            </div>

            {/* TAB 1: OUTFITS & COLORS */}
            {avatarStudioTab === 'outfits' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Outfit Category Filter Pills */}
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                  {[
                    { id: 'all', label: 'All Styles' },
                    { id: 'local', label: 'Local Asian' },
                    { id: 'toystory', label: 'Toy Story Studio' },
                    { id: 'casual', label: 'Cozy Casual' }
                  ].map(f => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => { playPopSound(); setOutfitCategoryFilter(f.id); }}
                      style={{
                        padding: '0.28rem 0.75rem',
                        borderRadius: '999px',
                        fontSize: '0.75rem',
                        fontWeight: outfitCategoryFilter === f.id ? 700 : 500,
                        backgroundColor: outfitCategoryFilter === f.id ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                        color: outfitCategoryFilter === f.id ? 'var(--primary-dark)' : 'var(--text-muted)',
                        border: outfitCategoryFilter === f.id ? '1px solid var(--primary-dark)' : '1px solid var(--border-subtle)',
                        cursor: 'pointer'
                      }}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>

                {/* Outfit Cards Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(105px, 1fr))', gap: '0.65rem' }}>
                  {currentOutfitOptions
                    .filter(o => {
                      if (outfitCategoryFilter === 'all') return true;
                      if (outfitCategoryFilter === 'local') return o.category === 'local';
                      if (outfitCategoryFilter === 'toystory') return o.category === 'toystory';
                      if (outfitCategoryFilter === 'casual') return o.category === 'casual';
                      return true;
                    })
                    .map(o => {
                      const isSelected = avatar.outfit === o.value;
                      return (
                        <button
                          key={o.value}
                          type="button"
                          onClick={() => { playPopSound(); updateAvatar({ outfit: o.value }); }}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '0.65rem 0.35rem 0.55rem 0.35rem',
                            borderRadius: '16px',
                            border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                            cursor: 'pointer',
                            position: 'relative',
                            transition: 'all 0.18s ease',
                            boxShadow: isSelected ? '0 2px 8px rgba(168, 185, 160, 0.25)' : 'none',
                            transform: isSelected ? 'scale(1.02)' : 'none'
                          }}
                          title={o.label}
                        >
                          {isSelected && (
                            <div style={{ position: 'absolute', top: '5px', right: '5px', width: '15px', height: '15px', borderRadius: '50%', backgroundColor: 'var(--primary)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Check size={9} strokeWidth={3} />
                            </div>
                          )}
                          <div style={{ marginBottom: '0.35rem' }}>
                            <AvatarRenderer avatar={{ ...avatar, outfit: o.value }} size={48} />
                          </div>
                          <span style={{ fontSize: '0.75rem', fontWeight: isSelected ? 700 : 500, color: isSelected ? 'var(--primary-dark)' : 'var(--text-main)', textAlign: 'center', lineHeight: 1.2 }}>
                            {o.label}
                          </span>
                        </button>
                      );
                    })}
                </div>

                {/* Outfit Color Swatches */}
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem', color: 'var(--text-main)' }}>
                    Outfit Color Tint
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {outfitColorOptions.map(oc => {
                      const isSelected = avatar.outfitColor === oc.value;
                      return (
                        <button
                          key={oc.value}
                          type="button"
                          onClick={() => { playPopSound(); updateAvatar({ outfitColor: oc.value }); }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.3rem 0.65rem',
                            borderRadius: '999px',
                            border: isSelected ? '2px solid var(--primary-dark)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            fontWeight: isSelected ? 600 : 400
                          }}
                          title={oc.label}
                        >
                          <span style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: oc.value, border: '1px solid rgba(0,0,0,0.15)', display: 'inline-block' }} />
                          <span>{oc.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 2: HAIR & SKIN */}
            {avatarStudioTab === 'hair' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Gender Toggle */}
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.35rem', color: 'var(--text-main)' }}>
                    Hairstyle Cut Profile
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        setGenderCategory('male');
                        if (updateUserGender) updateUserGender('male');
                      }}
                      style={{
                        padding: '0.38rem 1rem',
                        borderRadius: '999px',
                        fontSize: '0.8rem',
                        backgroundColor: genderCategory === 'male' ? 'var(--secondary, #2B3A4C)' : 'var(--bg-card-subtle)',
                        color: genderCategory === 'male' ? '#FFFFFF' : 'var(--text-main)',
                        fontWeight: genderCategory === 'male' ? 600 : 500,
                        border: '1px solid var(--border-subtle)',
                        cursor: 'pointer'
                      }}
                    >
                      Men's Styles
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playPopSound();
                        setGenderCategory('female');
                        if (updateUserGender) updateUserGender('female');
                      }}
                      style={{
                        padding: '0.38rem 1rem',
                        borderRadius: '999px',
                        fontSize: '0.8rem',
                        backgroundColor: genderCategory === 'female' ? 'var(--secondary, #2B3A4C)' : 'var(--bg-card-subtle)',
                        color: genderCategory === 'female' ? '#FFFFFF' : 'var(--text-main)',
                        fontWeight: genderCategory === 'female' ? 600 : 500,
                        border: '1px solid var(--border-subtle)',
                        cursor: 'pointer'
                      }}
                    >
                      Women's Styles
                    </button>
                  </div>
                </div>

                {/* Skin Tone Swatches */}
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem', color: 'var(--text-main)' }}>
                    Skin Tone (Natural Asian & Warm Palettes)
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {skinOptions.map(s => {
                      const isSelected = avatar.skin === s.value;
                      return (
                        <button
                          key={s.value}
                          type="button"
                          onClick={() => { playPopSound(); updateAvatar({ skin: s.value }); }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.4rem',
                            padding: '0.35rem 0.65rem',
                            borderRadius: '999px',
                            border: isSelected ? '2px solid var(--primary-dark)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            fontWeight: isSelected ? 600 : 400
                          }}
                        >
                          <span style={{ width: '16px', height: '16px', borderRadius: '50%', backgroundColor: s.value, border: '1px solid rgba(0,0,0,0.15)', display: 'inline-block' }} />
                          <span>{s.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hairstyles Grid */}
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem', color: 'var(--text-main)' }}>
                    Hairstyle
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: '0.65rem' }}>
                    {currentHairStyleOptions.map(h => {
                      const isSelected = avatar.hairStyle === h.value;
                      return (
                        <button
                          key={h.value}
                          type="button"
                          onClick={() => { playPopSound(); updateAvatar({ hairStyle: h.value }); }}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '0.65rem 0.35rem 0.55rem 0.35rem',
                            borderRadius: '16px',
                            border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                            cursor: 'pointer',
                            position: 'relative',
                            transition: 'all 0.18s ease',
                            boxShadow: isSelected ? '0 2px 8px rgba(168, 185, 160, 0.25)' : 'none',
                            transform: isSelected ? 'scale(1.02)' : 'none'
                          }}
                          title={h.label}
                        >
                          {isSelected && (
                            <div style={{ position: 'absolute', top: '5px', right: '5px', width: '15px', height: '15px', borderRadius: '50%', backgroundColor: 'var(--primary)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Check size={9} strokeWidth={3} />
                            </div>
                          )}
                          <div style={{ marginBottom: '0.35rem' }}>
                            <AvatarRenderer avatar={{ ...avatar, hairStyle: h.value }} size={46} />
                          </div>
                          <span style={{ fontSize: '0.75rem', fontWeight: isSelected ? 600 : 500, color: isSelected ? 'var(--primary-dark)' : 'var(--text-main)', textAlign: 'center', lineHeight: 1.2 }}>
                            {h.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Hair Color Swatches */}
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem', color: 'var(--text-main)' }}>
                    Hair Color
                  </label>
                  <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                    {hairColorOptions.map(c => {
                      const isSelected = avatar.hairColor === c.value;
                      return (
                        <button
                          key={c.value}
                          type="button"
                          onClick={() => { playPopSound(); updateAvatar({ hairColor: c.value }); }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: '0.35rem',
                            padding: '0.3rem 0.65rem',
                            borderRadius: '999px',
                            border: isSelected ? '2px solid var(--primary-dark)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                            cursor: 'pointer',
                            fontSize: '0.75rem',
                            fontWeight: isSelected ? 600 : 400
                          }}
                        >
                          <span style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: c.value, border: '1px solid rgba(0,0,0,0.15)', display: 'inline-block' }} />
                          <span>{c.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 3: DETAILS & EXTRAS */}
            {avatarStudioTab === 'details' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {/* Accessory Options */}
                <div>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem', color: 'var(--text-main)' }}>
                    Accessories & Hats
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: '0.65rem' }}>
                    {accessoryOptions.map(a => {
                      const isSelected = avatar.accessory === a.value;
                      return (
                        <button
                          key={a.value}
                          type="button"
                          onClick={() => { playPopSound(); updateAvatar({ accessory: a.value }); }}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '0.65rem 0.35rem 0.55rem 0.35rem',
                            borderRadius: '16px',
                            border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                            cursor: 'pointer',
                            position: 'relative',
                            transition: 'all 0.18s ease',
                            boxShadow: isSelected ? '0 2px 8px rgba(168, 185, 160, 0.25)' : 'none',
                            transform: isSelected ? 'scale(1.02)' : 'none'
                          }}
                          title={a.label}
                        >
                          {isSelected && (
                            <div style={{ position: 'absolute', top: '5px', right: '5px', width: '15px', height: '15px', borderRadius: '50%', backgroundColor: 'var(--primary)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Check size={9} strokeWidth={3} />
                            </div>
                          )}
                          <div style={{ marginBottom: '0.35rem' }}>
                            <AvatarRenderer avatar={{ ...avatar, accessory: a.value }} size={46} />
                          </div>
                          <span style={{ fontSize: '0.75rem', fontWeight: isSelected ? 600 : 500, color: isSelected ? 'var(--primary-dark)' : 'var(--text-main)', textAlign: 'center', lineHeight: 1.2 }}>
                            {a.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Facial Expression Options */}
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
                  <label style={{ fontSize: '0.8rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem', color: 'var(--text-main)' }}>
                    Facial Expression
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: '0.65rem' }}>
                    {expressionOptions.map(e => {
                      const isSelected = avatar.expression === e.value;
                      return (
                        <button
                          key={e.value}
                          type="button"
                          onClick={() => { playPopSound(); updateAvatar({ expression: e.value }); }}
                          style={{
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            justifyContent: 'center',
                            padding: '0.65rem 0.35rem 0.55rem 0.35rem',
                            borderRadius: '16px',
                            border: isSelected ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
                            background: isSelected ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                            cursor: 'pointer',
                            position: 'relative',
                            transition: 'all 0.18s ease',
                            boxShadow: isSelected ? '0 2px 8px rgba(168, 185, 160, 0.25)' : 'none',
                            transform: isSelected ? 'scale(1.02)' : 'none'
                          }}
                          title={e.label}
                        >
                          {isSelected && (
                            <div style={{ position: 'absolute', top: '5px', right: '5px', width: '15px', height: '15px', borderRadius: '50%', backgroundColor: 'var(--primary)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                              <Check size={9} strokeWidth={3} />
                            </div>
                          )}
                          <div style={{ marginBottom: '0.35rem' }}>
                            <AvatarRenderer avatar={{ ...avatar, expression: e.value }} size={46} />
                          </div>
                          <span style={{ fontSize: '0.75rem', fontWeight: isSelected ? 600 : 500, color: isSelected ? 'var(--primary-dark)' : 'var(--text-main)', textAlign: 'center', lineHeight: 1.2 }}>
                            {e.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <details className="settings-more" open={avatar.modelType === 'glb'}>
              <summary>Use a 3D model file instead</summary>
              <p>Pick a .glb file from this device. It shows here until you close Lovi, and {partner?.name || 'your partner'} keeps seeing your usual character.</p>
              <input type="file" ref={glbFileInputRef} accept=".glb,.gltf" aria-label="3D model file" onChange={handleGlbFileUpload} />
              {avatar.modelType === 'glb' && <button type="button" className="btn-outline" onClick={() => { playPopSound(); updateAvatar({ modelType: 'procedural' }); }}>Go back to my usual character</button>}
            </details>
          </div>
        </div>
      )}

      {/* SECTION 2: THEME PALETTE & CUSTOM THEME STUDIO */}
      {activeSettingsSection === 'theme' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          
          {/* Preset Themes Grid */}
          <div>
            <div className="theme-list">
              {themesList.map((t) => (
                <button key={t.id} type="button" aria-pressed={theme === t.id} onClick={() => { playPopSound(); setTheme(t.id); }}>
                  <span className="theme-swatch" aria-hidden="true">{t.preview.map((color, i) => <i key={i} style={{ background: color }} />)}</span>
                  <strong style={{ fontFamily: t.fontFamily }}>{t.name}</strong>
                  {theme === t.id && <Check size={18} />}
                </button>
              ))}
            </div>
          </div>

          <details className="settings-more" open={theme === 'custom'}>
            <summary>Mix your own colors</summary>
            <p>The whole app changes as you pick. <button type="button" className="text-btn" onClick={() => { playPopSound(); resetTheme(); }}>Go back to the first one</button></p>

            {/* Color Pickers Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
              
              {/* Primary Color */}
              <div style={{ background: 'var(--bg-card-subtle)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem' }}>
                  Main color
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <input
                    type="color"
                    value={customTheme.primary}
                    onChange={(e) => updateCustomTheme({ primary: e.target.value })}
                    style={{ width: '40px', height: '40px', padding: '0', border: 'none', borderRadius: '8px', cursor: 'pointer', background: 'transparent' }}
                  />
                  <input
                    type="text"
                    value={customTheme.primary}
                    onChange={(e) => updateCustomTheme({ primary: e.target.value })}
                    style={{ width: '90px', fontSize: '0.825rem', fontFamily: 'monospace' }}
                  />
                </div>
                <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', display: 'block', marginTop: '0.35rem' }}>
                  Buttons and highlights
                </small>
              </div>

              {/* Secondary Color */}
              <div style={{ background: 'var(--bg-card-subtle)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem' }}>
                  Second color
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <input
                    type="color"
                    value={customTheme.secondary}
                    onChange={(e) => updateCustomTheme({ secondary: e.target.value })}
                    style={{ width: '40px', height: '40px', padding: '0', border: 'none', borderRadius: '8px', cursor: 'pointer', background: 'transparent' }}
                  />
                  <input
                    type="text"
                    value={customTheme.secondary}
                    onChange={(e) => updateCustomTheme({ secondary: e.target.value })}
                    style={{ width: '90px', fontSize: '0.825rem', fontFamily: 'monospace' }}
                  />
                </div>
                <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', display: 'block', marginTop: '0.35rem' }}>
                  Quieter buttons
                </small>
              </div>

              {/* Background Main */}
              <div style={{ background: 'var(--bg-card-subtle)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem' }}>
                  Background
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <input
                    type="color"
                    value={customTheme.bg}
                    onChange={(e) => updateCustomTheme({ bg: e.target.value })}
                    style={{ width: '40px', height: '40px', padding: '0', border: 'none', borderRadius: '8px', cursor: 'pointer', background: 'transparent' }}
                  />
                  <input
                    type="text"
                    value={customTheme.bg}
                    onChange={(e) => updateCustomTheme({ bg: e.target.value })}
                    style={{ width: '90px', fontSize: '0.825rem', fontFamily: 'monospace' }}
                  />
                </div>
                <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', display: 'block', marginTop: '0.35rem' }}>
                  Behind everything
                </small>
              </div>

              {/* Card Color */}
              <div style={{ background: 'var(--bg-card-subtle)', padding: '1rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-subtle)' }}>
                <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.45rem' }}>
                  Cards
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <input
                    type="color"
                    value={customTheme.card}
                    onChange={(e) => updateCustomTheme({ card: e.target.value })}
                    style={{ width: '40px', height: '40px', padding: '0', border: 'none', borderRadius: '8px', cursor: 'pointer', background: 'transparent' }}
                  />
                  <input
                    type="text"
                    value={customTheme.card}
                    onChange={(e) => updateCustomTheme({ card: e.target.value })}
                    style={{ width: '90px', fontSize: '0.825rem', fontFamily: 'monospace' }}
                  />
                </div>
                <small style={{ color: 'var(--text-muted)', fontSize: '0.75rem', display: 'block', marginTop: '0.35rem' }}>
                  The panels on top
                </small>
              </div>

            </div>

            {/* Quick Harmonious Swatches */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ fontSize: '0.825rem', fontWeight: 600, display: 'block', marginBottom: '0.5rem' }}>
                Or start from one of these
              </label>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                {[
                  { label: 'Sage Mint', hex: '#A8B9A0' },
                  { label: 'Earthy Terracotta', hex: '#CE7E60' },
                  { label: 'Matcha Leaf', hex: '#7C936E' },
                  { label: 'Warm Cedar', hex: '#9C7A63' },
                  { label: 'Forest Pine', hex: '#5E7A68' },
                  { label: 'Dusty Rose', hex: '#A27B84' },
                  { label: 'Lavender Slate', hex: '#87839E' },
                  { label: 'Muted Navy', hex: '#34445C' },
                ].map(swatch => (
                  <button
                    key={swatch.hex}
                    type="button"
                    onClick={() => { playPopSound(); updateCustomTheme({ primary: swatch.hex }); }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      padding: '0.35rem 0.75rem',
                      borderRadius: 'var(--radius-full)',
                      border: customTheme.primary === swatch.hex ? '2px solid var(--text-main)' : '1px solid var(--border-subtle)',
                      background: 'var(--bg-card-subtle)',
                      fontSize: '0.8rem',
                      cursor: 'pointer'
                    }}
                  >
                    <span style={{ width: '14px', height: '14px', borderRadius: '50%', backgroundColor: swatch.hex }} />
                    <span>{swatch.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Typography Pairing Selector */}
            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ fontSize: '0.85rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.65rem' }}>
                <Type size={16} color="var(--primary)" />
                Lettering
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
                {Object.values(TYPOGRAPHY_STYLES).map(item => {
                  const isCurrent = (customTheme.typography || 'editorial') === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        playPopSound();
                        updateCustomTheme({ typography: item.id });
                      }}
                      style={{
                        padding: '0.85rem 1rem',
                        borderRadius: 'var(--radius-sm)',
                        border: isCurrent ? '2px solid var(--primary)' : '1px solid var(--border-subtle)',
                        background: isCurrent ? 'var(--primary-light)' : 'var(--bg-card-subtle)',
                        textAlign: 'left',
                        cursor: 'pointer',
                        transition: 'var(--transition-smooth)'
                      }}
                    >
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '0.2rem', fontWeight: 600 }}>
                        {item.fontFamilyLabel}
                      </div>
                      <div style={{ fontFamily: item.fontHeading, fontSize: '1.05rem', color: 'var(--text-main)', fontWeight: 600, marginBottom: '0.25rem' }}>
                        {item.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.35 }}>
                        {item.desc}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

          </details>

        </div>
      )}

      {activeSettingsSection === 'privacy' && (
        <div className="settings-pair">
          <section>
            <h2>{partner?.isPaired ? `You and ${partner.name}` : 'Connect with your partner'}</h2>
            {partner?.isPaired ? (
              <div className="settings-partner">
                <AvatarRenderer avatar={partner.avatar} size={48} />
                <p><strong>{partner.name}</strong><span>{partner.city ? `${partner.city}, ` : ''}{distanceKm.toLocaleString()} km away</span></p>
                <button type="button" className="btn-outline" onClick={handleUnpair} disabled={unpairingLoading}>{unpairingLoading ? 'Disconnecting…' : 'Disconnect'}</button>
              </div>
            ) : (
              <>
                <p>Send them your code, or type theirs.</p>
                <div className="settings-row">
                  <output className="settings-code" aria-label="Your invite code">{inviteCode || 'Your code is on its way…'}</output>
                  <button type="button" className="btn-outline" onClick={handleCopyCode} disabled={!inviteCode}>{copiedCode ? <Check size={16} /> : <Copy size={16} />}{copiedCode ? 'Copied' : 'Copy'}</button>
                </div>
                <form className="settings-row" onSubmit={handleConnectPartnerInSettings}>
                  <input type="text" aria-label="Your partner's code or email" placeholder="Their code or email" value={partnerInputCode} onChange={(e) => setPartnerInputCode(e.target.value)} />
                  <button type="submit" className="btn-primary" disabled={pairingLoading || !partnerInputCode.trim()}>{pairingLoading ? 'Connecting…' : 'Connect'}</button>
                </form>
              </>
            )}
            {pairError && <p className="settings-warn" role="alert">{pairError}</p>}
            {pairSuccess && <p className="settings-note" role="status">{pairSuccess}</p>}
          </section>

          <section>
            <h2>Where you are</h2>
            <p>Lovi uses your city for the time, the weather and the distance between you.</p>
            <CityTimezonePicker
              value={currentUser.city}
              onChange={(details) => {
                updateUserLocation(details);
                setLocFeedback(`You are now in ${details.city}.`);
                setTimeout(() => setLocFeedback(null), 4000);
              }}
              label="Your city"
            />
            {locFeedback && <p className="settings-note" role="status">{locFeedback}</p>}
          </section>

          <section>
            <h2>Alerts on this device</h2>
            <p>{{
              on: 'On. You hear about hugs, letters, notes and photos, even when Lovi is closed.',
              off: 'Off. Turn them on to hear about hugs, letters, notes and photos, even when Lovi is closed.',
              blocked: 'Blocked. Allow notifications for Lovi in your browser or phone settings, then open this page again.',
              install: 'On iPhone and iPad, add Lovi to your Home Screen first: tap Share, then Add to Home Screen. Open Lovi from there and come back to this page.',
              unsupported: 'This browser cannot show alerts. Try Chrome, Edge, Firefox or Safari.'
            }[alerts]}</p>
            <div className="settings-row">
              {alerts === 'off' && <button type="button" className="btn-primary" disabled={alertBusy} onClick={() => { playPopSound(); changeAlerts(turnOnAlerts, ''); }}>{alertBusy ? 'Turning on' : 'Turn on alerts'}</button>}
              {alerts === 'on' && <button type="button" className="btn-outline" disabled={alertBusy} onClick={testAlert}>Send a test in 5 seconds</button>}
              {alerts === 'on' && <button type="button" className="btn-outline" disabled={alertBusy} onClick={() => changeAlerts(() => turnOffAlerts(), '')}>Turn off</button>}
            </div>
            <p className="settings-note" role="status">{alertNote}</p>
          </section>

          <section>
            <h2>Toy Story room music</h2>
            <div className="settings-row settings-volume">
              <input type="range" min="0" max="1" step="0.01" aria-label="Volume" value={toyStoryVolume} onChange={(e) => updateToyStoryVolume(parseFloat(e.target.value))} />
              <span>{Math.round(toyStoryVolume * 100)}%</span>
              <button type="button" className="btn-outline" onClick={() => { const next = !isTestingToyStory; toggleToyStoryMusic(next); setIsTestingToyStory(next); }}>{isTestingToyStory ? 'Stop' : 'Listen'}</button>
              <button type="button" className="btn-outline" onClick={() => settingsSongInputRef.current?.click()}>Use my own song</button>
              <input
                type="file" hidden ref={settingsSongInputRef} accept="audio/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setCustomToyStoryAudioUrl(URL.createObjectURL(file));
                  toggleToyStoryMusic(false);
                  setTimeout(() => { toggleToyStoryMusic(true); setIsTestingToyStory(true); }, 100);
                }}
              />
            </div>
          </section>

          <section>
            <h2>Keep a copy</h2>
            <p>Download your photos, letters, notes and opened capsules in one file. Unzip it and open “Open me” to see them without Lovi.</p>
            <div className="settings-row"><button type="button" className="btn-outline" disabled={archiveBusy} onClick={downloadEverything}>{archiveBusy ? 'Preparing' : 'Download everything'}</button></div>
            <p className="settings-note" role="status">{archiveNote}</p>
          </section>

          <section>
            <h2>Your account</h2>
            <p>Signed in as {currentUser?.email || currentUser?.name}.</p>
            <button type="button" id="settings-signout-btn" className="btn-outline" onClick={() => { playPopSound(); onLogout?.(); }}>Sign out</button>
          </section>
        </div>
      )}

      {activeSettingsSection === 'milestones' && (
        <div className="settings-dates">
          <p>Enter each date once. Lovi counts down to it every year.</p>
          {[
            ['anniversaryDate', 'The day you got together'],
            ['userBirthday', `${currentUser.name}'s birthday`],
            ['partnerBirthday', `${partner.name}'s birthday`]
          ].map(([key, label]) => {
            const next = milestones[key] && getNextOccurrenceDate(milestones[key]);
            return (
              <label key={key}>
                <span>{label}</span>
                <input type="date" value={milestones[key] || ''} onChange={(e) => { playPopSound(); updateMilestones({ [key]: e.target.value }); }} />
                {next && <small>{key === 'anniversaryDate' && `${getDaysTogether(milestones[key])} days together. `}Next: {formatMilestoneMonthDay(next)}, {getMilestoneCountdown(next)}</small>}
              </label>
            );
          })}
          <label className="settings-check">
            <input type="checkbox" checked={milestones.autoAddToReminders !== false} onChange={(e) => { playPopSound(); updateMilestones({ autoAddToReminders: e.target.checked }); }} />
            <span>Show these dates in the reminders on Home</span>
          </label>
        </div>
      )}
    </div>
  );
}
