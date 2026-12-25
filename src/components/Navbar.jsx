import React, { useEffect, useRef, useState } from 'react';
import { useApp } from '../context/AppContext';
import AvatarRenderer from './AvatarRenderer';
import { LogOut, ChevronDown, PanelLeftClose, PanelLeftOpen, Settings as SettingsIcon } from 'lucide-react';
import { playPopSound } from '../utils/soundEffects';
import { formatPersonTime } from '../utils/worldCities';
import { MiniPlayer } from './SongPlayer';
import { NAV_ITEMS } from './Sidebar';

const TAB_TITLES = Object.fromEntries([...NAV_ITEMS.map(({ id, label }) => [id, label]), ['settings', 'Settings']]);

export default function Navbar({ onLogout }) {
  const {
    activeTab,
    setActiveTab,
    currentUser,
    partner,
    isPartnerOnline,
    currentTime,
    isSidebarCollapsed,
    toggleSidebarCollapse
  } = useApp();
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const menuRef = useRef(null);

  // Close the profile menu on Escape or a click outside it
  useEffect(() => {
    if (!showProfileMenu) return;
    const onKey = (e) => { if (e.key === 'Escape') setShowProfileMenu(false); };
    const onClick = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setShowProfileMenu(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onClick);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onClick);
    };
  }, [showProfileMenu]);

  const isPaired = Boolean(partner?.id && partner.id !== 'partner-pending' && partner.id !== 'partner-default');
  const title = TAB_TITLES[activeTab] || 'Home';

  return (
    <header className="shell-topbar">
      <div className="shell-topbar-left">
        <button
          type="button"
          className="shell-icon-btn shell-collapse-btn"
          onClick={() => { playPopSound(); toggleSidebarCollapse(); }}
          aria-label={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={isSidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {isSidebarCollapsed ? <PanelLeftOpen size={16} aria-hidden="true" /> : <PanelLeftClose size={16} aria-hidden="true" />}
        </button>
        <h1 className="shell-title">{title}</h1>
      </div>

      <div className="shell-topbar-right">
        <div className="shell-partner" title={isPaired ? `${partner.name} is ${isPartnerOnline ? 'online' : 'offline'}` : undefined}>
          <span className={`shell-partner-dot ${isPaired && isPartnerOnline ? 'is-online' : ''}`} aria-hidden="true" />
          <span className="shell-partner-name">{isPaired ? partner.name : 'Not paired yet'}</span>
          {isPaired && <span className="sr-only">{isPartnerOnline ? 'online' : 'offline'}</span>}
          {isPaired && partner.city && <span className="shell-clock">{formatPersonTime(partner, currentTime || new Date())}</span>}
        </div>

        {/* The 3D room has its own copy of this inside the view */}
        {activeTab !== 'world' && <MiniPlayer />}

        <div ref={menuRef} style={{ position: 'relative' }}>
          <button
            type="button"
            className="shell-profile-btn"
            onClick={() => { playPopSound(); setShowProfileMenu(!showProfileMenu); }}
            aria-haspopup="menu"
            aria-expanded={showProfileMenu}
            aria-label="Account menu"
          >
            <AvatarRenderer avatar={currentUser?.avatar} size={28} />
            <ChevronDown size={14} aria-hidden="true" />
          </button>

          {showProfileMenu && (
            <div className="shell-menu" role="menu">
              <div className="shell-menu-who">
                <div className="shell-menu-name">{currentUser?.name || 'Sweetheart'}</div>
                <div className="shell-menu-email">{currentUser?.email || 'Logged in'}</div>
              </div>
              <button
                type="button"
                role="menuitem"
                className="shell-menu-item"
                onClick={() => { setShowProfileMenu(false); setActiveTab('settings'); }}
              >
                <SettingsIcon size={15} aria-hidden="true" />
                <span>Settings</span>
              </button>
              <button
                type="button"
                role="menuitem"
                className="shell-menu-item is-danger"
                onClick={() => { setShowProfileMenu(false); if (onLogout) onLogout(); }}
              >
                <LogOut size={15} aria-hidden="true" />
                <span>Log out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
