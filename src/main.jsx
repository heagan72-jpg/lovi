import React, { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'

class RootErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Root uncaught error:", error, errorInfo);
  }
  handleReset = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
    } catch {}
    window.location.reload();
  };
  render() {
    if (this.state.hasError) {
      return (
        <div className="app-problem" role="alert">
          <h2>Lovi stopped working</h2>
          <p>Reload to carry on. If it keeps happening, reset this device: you will need to sign in again, and anything saved only on this device is lost.</p>
          <div className="app-problem-actions">
            <button type="button" className="home-btn home-btn-primary" onClick={() => window.location.reload()}>Reload</button>
            <button type="button" className="home-btn" onClick={this.handleReset}>Reset this device</button>
          </div>
          <details><summary>Details</summary><pre>{this.state.error?.toString()}</pre></details>
        </div>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <RootErrorBoundary>
      <App />
    </RootErrorBoundary>
  </StrictMode>,
)

// Register Service Worker for lock-screen push notifications & offline sync
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/sw.js', { scope: '/' })
      .then((reg) => {
        console.log('[Lovi SW] Service worker registered successfully with scope:', reg.scope)
      })
      .catch((err) => {
        console.warn('[Lovi SW] Service worker registration failed:', err)
      })
  })
}
