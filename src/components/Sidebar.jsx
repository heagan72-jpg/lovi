import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import AvatarRenderer from './AvatarRenderer';
import {
  Home,
  Globe,
  Gamepad2,
  Camera,
  Image as ImageIcon,
  Mail,
  Settings as SettingsIcon,
  Heart,
} from 'lucide-react';
import { playPopSound } from '../utils/soundEffects';
import PixelHeart from './PixelHeart';
import LoviSignatureLogo from './LoviSignatureLogo';

// One list drives both the desktop rail and the phone tab bar, so the labels always match.
export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Home', icon: Home },
  { id: 'world', label: '3D room', icon: Globe },
  { id: 'games', label: 'Games', icon: Gamepad2 },
  { id: 'photobooth', label: 'Photobooth', icon: Camera },
  { id: 'memories', label: 'Memories', icon: ImageIcon },
  { id: 'letters', label: 'Letters', icon: Mail },
];

const SETTINGS_ITEM = { id: 'settings', label: 'Settings', icon: SettingsIcon };

// Shorter labels for the phone tab bar, where 6 tabs share ~360px
const TAB_SHORT = { world: 'Room', photobooth: 'Booth', memories: 'Photos', letters: 'Letters' };

export default function Sidebar() {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    partner,
    daysTogether,
    sendPoke,
    isSidebarCollapsed,
  } = useApp();
  const [isPokedRecently, setIsPokedRecently] = useState(false);

  const handlePoke = (e) => {
    e.stopPropagation();
    playPopSound();
    if (sendPoke) sendPoke();
    setIsPokedRecently(true);
    setTimeout(() => setIsPokedRecently(false), 2400);
  };

  const handleSelectTab = (id) => {
    playPopSound();
    setActiveTab(id);
  };

  const renderRailLink = ({ id, label, icon: Icon }) => (
    <button
      key={id}
      type="button"
      className="shell-link"
      data-sec={id}
      onClick={() => handleSelectTab(id)}
      aria-current={activeTab === id ? 'page' : undefined}
      aria-label={isSidebarCollapsed ? label : undefined}
      title={isSidebarCollapsed ? label : undefined}
    >
      <Icon size={19} aria-hidden="true" />
      {!isSidebarCollapsed && <span className="shell-link-label">{label}</span>}
    </button>
  );

  const nudgeLabel = isPokedRecently ? 'Nudge sent' : `Nudge ${partner?.name || 'your partner'}`;

  return (
    <>
      {/* Desktop and tablet: side rail */}
      <aside className={`shell-rail ${isSidebarCollapsed ? 'collapsed' : ''}`} aria-label="Main">
        <button
          type="button"
          className="shell-brand"
          onClick={() => handleSelectTab('dashboard')}
          aria-label="Lovi home"
        >
          <span className="shell-brand-seal" aria-hidden="true">
            <PixelHeart size={16} />
          </span>
          {!isSidebarCollapsed && <LoviSignatureLogo size="small" interactive={false} />}
        </button>

        <nav className="shell-nav">
          {NAV_ITEMS.map(renderRailLink)}
        </nav>

        <div className="shell-rail-foot">
          {!isSidebarCollapsed && (
            <div className="shell-couple">
              <div className="shell-avatars" aria-hidden="true">
                <span><AvatarRenderer avatar={currentUser?.avatar} size={26} /></span>
                <span><AvatarRenderer avatar={partner?.avatar} size={26} /></span>
              </div>
              <div style={{ minWidth: 0 }}>
                <div className="shell-couple-names">
                  {currentUser?.name || 'You'} & {partner?.name || 'Sweetheart'}
                </div>
                <div className="shell-couple-days">Day {daysTogether || 1} together</div>
              </div>
            </div>
          )}

          <button
            type="button"
            className={`shell-nudge ${isPokedRecently ? 'is-sent' : ''}`}
            onClick={handlePoke}
            aria-label={isSidebarCollapsed ? nudgeLabel : undefined}
            title={isSidebarCollapsed ? nudgeLabel : undefined}
          >
            <Heart size={15} fill={isPokedRecently ? 'currentColor' : 'none'} aria-hidden="true" />
            {!isSidebarCollapsed && <span>{nudgeLabel}</span>}
          </button>

          {renderRailLink(SETTINGS_ITEM)}
        </div>
      </aside>

      {/* Phone: bottom tab bar. Settings is in the account menu, so the six places stay easy to tap */}
      <nav className="shell-tabbar" aria-label="Main">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            className="shell-tab"
            data-sec={id}
            onClick={() => handleSelectTab(id)}
            aria-current={activeTab === id ? 'page' : undefined}
          >
            <Icon size={20} aria-hidden="true" />
            <span>{TAB_SHORT[id] || label}</span>
          </button>
        ))}
      </nav>
    </>
  );
}
