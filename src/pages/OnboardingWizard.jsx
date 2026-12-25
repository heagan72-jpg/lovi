import React, { useState } from 'react';
import Avatar3DPreview from '../components/Avatar3DPreview';
import EntryLayout from '../components/EntryLayout';
import { playPopSound, playCelebrateSound } from '../utils/soundEffects';
import { clearCustomTheme } from '../utils/themeHelper';

// Curated Skin Tones
const SKIN_TONES = [
  { id: '#F3CFB6', name: 'Fair Peach' },
  { id: '#FDDFCA', name: 'Soft Bisque' },
  { id: '#E0AC69', name: 'Warm Golden' },
  { id: '#C68642', name: 'Caramel Honey' },
  { id: '#8D5524', name: 'Rich Bronze' },
  { id: '#51331D', name: 'Deep Chestnut' },
];

// Curated Hairstyles categorized
const HAIRSTYLES = {
  male: [
    { id: 'short', name: 'Clean Short' },
    { id: 'sidepart', name: 'Side Part Classic' },
    { id: 'messy', name: 'Textured Shag' },
    { id: 'buzz', name: 'Buzz Cut' },
    { id: 'topbun', name: 'Samurai Top Knot' },
  ],
  female: [
    { id: 'wavy', name: 'Soft Wavy Waves' },
    { id: 'bob', name: 'Chic French Bob' },
    { id: 'bangs', name: 'Wispy Curtain Bangs' },
    { id: 'long', name: 'Long Flowing' },
    { id: 'topbun', name: 'High Messy Bun' },
  ],
  neutral: [
    { id: 'short', name: 'Classic Short' },
    { id: 'messy', name: 'Playful Messy' },
    { id: 'wavy', name: 'Relaxed Wave' },
    { id: 'topbun', name: 'Cozy Top Bun' },
    { id: 'buzz', name: 'Minimal Buzz' },
  ]
};

// Hair Colors
const HAIR_COLORS = [
  { id: '#232B2B', name: 'Raven Black' },
  { id: '#3E2723', name: 'Espresso' },
  { id: '#6D4C41', name: 'Chestnut' },
  { id: '#D4A373', name: 'Honey Caramel' },
  { id: '#E67E22', name: 'Warm Ginger' },
  { id: '#B76E79', name: 'Pastel Rose' },
  { id: '#C0C0C0', name: 'Silver Ash' },
];

// Outfits
const OUTFITS = [
  // Local Asian & Everyday Casual
  { id: 'uncle', name: 'Kopitiam Uncle', category: 'local' },
  { id: 'batik', name: 'Heritage Batik', category: 'local' },
  { id: 'oversized_tee', name: 'Streetwear Tee', category: 'local' },
  { id: 'linen', name: 'Breezy Linen', category: 'local' },
  { id: 'polo_uncle', name: 'Smart Polo', category: 'local' },
  { id: 'cheongsam', name: 'Modern Qipao', category: 'local' },
  { id: 'sweater', name: 'Knit Sweater', category: 'casual' },
  { id: 'hoodie', name: 'Cozy Hoodie', category: 'casual' },
  { id: 'jacket', name: 'Denim Jacket', category: 'casual' },
  { id: 'dress', name: 'Linen Dress', category: 'casual' },
  // Toy Story Classics
  { id: 'woody', name: 'Woody Cowboy', category: 'toystory' },
  { id: 'buzz', name: 'Buzz Lightyear', category: 'toystory' },
  { id: 'jessie', name: 'Jessie Cowgirl', category: 'toystory' },
  { id: 'alien', name: 'Alien Space Suit', category: 'toystory' },
];

// Outfit Colors
const OUTFIT_COLORS = [
  { id: '#A8B9A0', name: 'Matcha Sage' },
  { id: '#34445C', name: 'Slate Navy' },
  { id: '#D4A373', name: 'Camel Tan' },
  { id: '#E07A5F', name: 'Terracotta' },
  { id: '#FBCFE8', name: 'Blush Pink' },
  { id: '#232B2B', name: 'Studio Obsidian' },
  { id: '#FFFFFF', name: 'Warm Cloud' },
  { id: '#8B5CF6', name: 'Lavender Mist' },
];

// Accessories
const ACCESSORIES = [
  { id: 'none', name: 'No Accessories' },
  { id: 'good_morning_towel', name: 'Good Morning Towel' },
  { id: 'uncle_mustache', name: 'Vintage Mustache' },
  { id: 'woody_hat', name: "Woody's Cowboy Hat" },
  { id: 'buzz_hood', name: 'Space Ranger Helmet' },
  { id: 'alien_antenna', name: 'Alien Antenna & Ears' },
  { id: 'glasses', name: 'Wire-frame Glasses' },
  { id: 'headphones', name: 'Lo-Fi Headphones' },
  { id: 'beanie', name: 'Slouchy Beanie' },
  { id: 'ribbon', name: 'Cozy Hair Ribbon' },
];

// Expressions
const EXPRESSIONS = [
  { id: 'smile', name: 'Gentle Smile' },
  { id: 'peaceful', name: 'Serene & Warm' },
  { id: 'playful', name: 'Wink / Playful' },
  { id: 'blush', name: 'Flushed Blush' },
];

// 1-Tap Signature Style Presets for fast onboarding
const ONBOARDING_PRESETS = [
  { id: 'uncle', name: 'Uncle', avatar: { outfit: 'uncle', hairStyle: 'sidepart', hairColor: '#232B2B', accessory: 'uncle_mustache', skin: '#F3CFB6', expression: 'smile' } },
  { id: 'batik', name: 'Batik', avatar: { outfit: 'batik', hairStyle: 'sidepart', hairColor: '#3E2723', accessory: 'glasses', skin: '#F3CFB6', expression: 'smile' } },
  { id: 'streetwear', name: 'Streetwear', avatar: { outfit: 'oversized_tee', hairStyle: 'messy', hairColor: '#232B2B', accessory: 'none', skin: '#F3CFB6', expression: 'smile' } },
  { id: 'cheongsam', name: 'Qipao', avatar: { outfit: 'cheongsam', hairStyle: 'wavy', hairColor: '#232B2B', accessory: 'blush', skin: '#FDDFCA', expression: 'joyful' } },
  { id: 'woody', name: 'Woody', avatar: { outfit: 'woody', hairStyle: 'short', hairColor: '#6D4C41', accessory: 'woody_hat', skin: '#F3CFB6', expression: 'smile' } },
  { id: 'buzz', name: 'Buzz', avatar: { outfit: 'buzz', hairStyle: 'buzz', hairColor: '#3E2723', accessory: 'buzz_hood', skin: '#FDDFCA', expression: 'smile' } },
  { id: 'jessie', name: 'Jessie', avatar: { outfit: 'jessie', hairStyle: 'wavy', hairColor: '#6D4C41', accessory: 'none', skin: '#FDDFCA', expression: 'joyful' } },
  { id: 'alien', name: 'Alien', avatar: { outfit: 'alien', hairStyle: 'buzz', hairColor: '#3E2723', accessory: 'alien_antenna', skin: '#D89A6A', expression: 'smile' } },
];

const OUTFIT_GROUPS = [['casual', 'Everyday'], ['local', 'From home'], ['toystory', 'Toy Story']];
const BODIES = [['female', 'Girl'], ['male', 'Boy'], ['neutral', 'Neither']];
const TABS = [['hair', 'Hair'], ['skin', 'Skin and face'], ['outfit', 'Clothes'], ['details', 'Accessories']];

// The colour themes in variables.css, the same ones Settings offers
const THEMES = [['default', 'Matcha'], ['midnight', 'Midnight'], ['cedar', 'Cedar'], ['forest', 'Forest'], ['rose', 'Rose']];

const STEPS = [
  { label: 'Character', title: 'Make your character', intro: 'This is you in the 3D room and the games. You can change it later in Settings.' },
  { label: 'Dates', title: 'Two dates to remember', intro: 'Lovi counts down to them. You can skip these and add them later.' },
  { label: 'Colours', title: 'Pick your colours', intro: 'Only you see this. Your partner can pick their own.' }
];

const applyTheme = (id) => {
  clearCustomTheme();
  if (id === 'default') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', id);
};

function Choices({ legend, options, value, onPick }) {
  return (
    <fieldset className="setup-group">
      <legend>{legend}</legend>
      <div className="setup-options">
        {options.map(o => (
          <button key={o.id} type="button" className="home-btn" aria-pressed={value === o.id} onClick={() => onPick(o.id)}>{o.name}</button>
        ))}
      </div>
    </fieldset>
  );
}

function Swatches({ legend, options, value, onPick }) {
  return (
    <fieldset className="setup-group">
      <legend>{legend}</legend>
      <div className="setup-options">
        {options.map(o => (
          <button key={o.id} type="button" className="setup-swatch" style={{ '--swatch': o.id }} aria-pressed={value === o.id} aria-label={o.name} title={o.name} onClick={() => onPick(o.id)} />
        ))}
      </div>
    </fieldset>
  );
}

const savedDate = (key) => {
  try { return JSON.parse(localStorage.getItem('lovi_milestones') || '{}')[key] || ''; } catch { return ''; }
};

export default function OnboardingWizard({ user, onComplete, onSkip }) {
  const [step, setStep] = useState(0);
  const [gender, setGender] = useState('female');
  const [avatar, setAvatar] = useState(user?.avatar || {
    skin: '#F3CFB6', hairStyle: 'wavy', hairColor: '#3E2723', outfit: 'sweater', outfitColor: '#A8B9A0', accessory: 'none', expression: 'smile'
  });
  const [tab, setTab] = useState('hair');
  const [birthday, setBirthday] = useState(() => user?.birthday || savedDate('userBirthday'));
  const [anniversaryDate, setAnniversaryDate] = useState(() => user?.anniversaryDate || savedDate('anniversaryDate'));
  const [theme, setTheme] = useState(() => {
    const saved = localStorage.getItem('lovi_theme');
    return THEMES.some(([id]) => id === saved) ? saved : 'default';
  });
  const [saving, setSaving] = useState(false);

  const change = (patch) => { playPopSound(); setAvatar(prev => ({ ...prev, ...patch })); };
  const pickBody = (next) => {
    setGender(next);
    const styles = HAIRSTYLES[next];
    change(styles.some(h => h.id === avatar.hairStyle) ? {} : { hairStyle: styles[0].id });
  };

  const goTo = (n) => { playPopSound(); setStep(n); window.scrollTo(0, 0); };
  const finish = async () => {
    setSaving(true);
    playCelebrateSound();
    try {
      await onComplete({ ...user, gender, avatar, birthday, anniversaryDate }, theme, 'editorial', { birthday, anniversaryDate });
    } finally {
      setSaving(false);
    }
  };

  return (
    <EntryLayout wide title={STEPS[step].title} intro={STEPS[step].intro}>
      <ol className="setup-steps" aria-label="Setup progress">
        {STEPS.map((s, i) => <li key={s.label} data-done={i <= step ? '' : undefined} aria-current={i === step ? 'step' : undefined}>{s.label}</li>)}
      </ol>

      {step === 0 && (
        <div className="setup-character">
          <div className="setup-preview"><Avatar3DPreview avatar={avatar} size={260} /></div>
          <div>
            <Choices legend="Body" options={BODIES.map(([id, name]) => ({ id, name }))} value={gender} onPick={pickBody} />
            <fieldset className="setup-group">
              <legend>Start from a look</legend>
              <div className="setup-options">
                {ONBOARDING_PRESETS.map(p => <button key={p.id} type="button" className="home-btn" aria-pressed={avatar.outfit === p.avatar.outfit && avatar.accessory === p.avatar.accessory} onClick={() => change(p.avatar)}>{p.name}</button>)}
              </div>
            </fieldset>
            <div className="setup-group setup-tabs" role="tablist" aria-label="Character details">
              {TABS.map(([id, label]) => <button key={id} type="button" role="tab" className="setup-tab" aria-selected={tab === id} onClick={() => setTab(id)}>{label}</button>)}
            </div>
            <div role="tabpanel">
              {tab === 'hair' && <>
                <Choices legend="Style" options={HAIRSTYLES[gender]} value={avatar.hairStyle} onPick={(id) => change({ hairStyle: id })} />
                <Swatches legend="Colour" options={HAIR_COLORS} value={avatar.hairColor} onPick={(id) => change({ hairColor: id })} />
              </>}
              {tab === 'skin' && <>
                <Swatches legend="Skin" options={SKIN_TONES} value={avatar.skin} onPick={(id) => change({ skin: id })} />
                <Choices legend="Face" options={EXPRESSIONS} value={avatar.expression} onPick={(id) => change({ expression: id })} />
              </>}
              {tab === 'outfit' && <>
                {OUTFIT_GROUPS.map(([id, label]) => <Choices key={id} legend={label} options={OUTFITS.filter(o => o.category === id)} value={avatar.outfit} onPick={(o) => change({ outfit: o })} />)}
                <Swatches legend="Colour" options={OUTFIT_COLORS} value={avatar.outfitColor} onPick={(id) => change({ outfitColor: id })} />
              </>}
              {tab === 'details' && <Choices legend="Accessory" options={ACCESSORIES} value={avatar.accessory} onPick={(id) => change({ accessory: id })} />}
            </div>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="entry-form" style={{ maxWidth: 400 }}>
          <label className="field"><span className="field-label">Your birthday</span>
            <input className="field-input" type="date" value={birthday} onChange={(e) => setBirthday(e.target.value)} />
          </label>
          <label className="field"><span className="field-label">The day you got together</span>
            <input className="field-input" type="date" value={anniversaryDate} onChange={(e) => setAnniversaryDate(e.target.value)} />
          </label>
        </div>
      )}

      {step === 2 && (
        <div className="setup-themes">
          {THEMES.map(([id, name]) => (
            <button key={id} type="button" className="setup-theme" aria-pressed={theme === id} aria-label={name} onClick={() => { playPopSound(); setTheme(id); applyTheme(id); }}>
              <span className="setup-theme-page" data-theme={id}>{name}<i /></span>
            </button>
          ))}
        </div>
      )}

      <div className="setup-foot">
        <button type="button" className="entry-link" onClick={onSkip}>Skip setup</button>
        {step > 0 && <button type="button" className="home-btn" onClick={() => goTo(step - 1)}>Back</button>}
        {step < 2
          ? <button type="button" className="home-btn home-btn-primary" onClick={() => goTo(step + 1)}>Next</button>
          : <button type="button" className="home-btn home-btn-primary" onClick={finish} disabled={saving}>{saving ? 'Saving' : 'Finish'}</button>}
      </div>
    </EntryLayout>
  );
}
