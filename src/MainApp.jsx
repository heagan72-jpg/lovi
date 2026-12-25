// Everything behind the sign-in. App.jsx loads it separately, so the sign-in page stays small.
import React, { useState, useEffect, useSyncExternalStore, lazy, Suspense } from 'react';
import { AppProvider, useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import { MusicLayer } from './components/SongPlayer';
import ErrorBoundary from './components/ErrorBoundary';
import Dashboard from './pages/Dashboard';
import { unsentMemories } from './services/supabase';

const Photobooth = lazy(() => import('./pages/Photobooth'));
const MiniGamesHub = lazy(() => import('./pages/MiniGames/MiniGamesHub'));
const Memories = lazy(() => import('./pages/Memories'));
const LoveCorner = lazy(() => import('./pages/LoveCorner'));
const Settings = lazy(() => import('./pages/Settings'));
const WatchTogetherModal = lazy(() => import('./components/WatchTogetherModal'));
const VirtualWorld = lazy(() => import('./pages/VirtualWorld'));

function UnsentNotice() {
  const count = useSyncExternalStore(unsentMemories.subscribe, unsentMemories.count);
  const [slow, setSlow] = useState(false);
  const waiting = count > 0;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setSlow(true), 5000); // a normal save is over by then
    return () => { clearTimeout(timer); setSlow(false); };
  }, [waiting]);
  return (
    <div role="status">
      {waiting && slow && (
        <p className="unsent-notice">
          {count === 1 ? '1 change to your memories is' : `${count} changes to your memories are`} not saved online yet. Lovi keeps {count === 1 ? 'it' : 'them'} on this device and sends {count === 1 ? 'it' : 'them'} when you are connected.
        </p>
      )}
    </div>
  );
}

function Shell({ onLogout }) {
  const { 
    activeTab, 
    setActiveTab,
    isWatchTogetherOpen, 
    closeWatchTogether, 
    currentUser, 
    partner, 
    updateUserActivity,
    isSidebarCollapsed
  } = useApp();

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('game') === 'kitchen' || params.get('room')) {
        setActiveTab('games');
      }
    }
  }, [setActiveTab]);

  const [hasVisitedWorld, setHasVisitedWorld] = useState(false);

  useEffect(() => {
    if (activeTab === 'world') {
      setHasVisitedWorld(true);
    }
  }, [activeTab]);

  return (
    <div className="app-container">
      <Sidebar onLogout={onLogout} />
      <div className={`main-content ${isSidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
        <Navbar onLogout={onLogout} />
        <main style={{ flex: 1 }}>
          <UnsentNotice />
          <ErrorBoundary resetKey={activeTab}>
            <Suspense fallback={
              <div className="app-opening" role="status">Loading</div>
            }>
              <div style={{ display: activeTab === 'dashboard' ? 'block' : 'none', minHeight: '100%' }}>
                <Dashboard />
              </div>

              {/* Only mount heavy 3D WebGL VirtualWorld when user navigates to the 3D Room */}
              {activeTab === 'world' && (
                <VirtualWorld isTabActive={true} />
              )}

              {activeTab === 'games' && <MiniGamesHub />}
              {activeTab === 'photobooth' && <Photobooth />}
              {activeTab === 'memories' && <Memories />}
              {activeTab === 'letters' && <LoveCorner />}
              {activeTab === 'settings' && <Settings onLogout={onLogout} />}
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>

      <MusicLayer />

      {/* Global Synced YouTube Cinema Modal & Floating PiP (loaded on demand) */}
      {isWatchTogetherOpen && (
        <Suspense fallback={null}>
          <WatchTogetherModal
            isOpen={isWatchTogetherOpen}
            onClose={closeWatchTogether}
            currentUser={currentUser}
            partner={partner}
            onActivitySet={updateUserActivity}
          />
        </Suspense>
      )}
    </div>
  );
}

export default function MainApp({ sessionUser, sessionPartner, onLogout }) {
  return (
    <AppProvider sessionUser={sessionUser} sessionPartner={sessionPartner} onLogout={onLogout}>
      <Shell onLogout={onLogout} />
    </AppProvider>
  );
}
