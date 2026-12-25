import React from 'react';

// A page of an older version that is no longer on the server; Chrome, Firefox and Safari each word it differently
const isOldVersion = (error) => /dynamically imported module|Importing a module script failed|Unable to preload CSS|Failed to fetch/i.test(error?.message || '');

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }
  componentDidCatch(error, errorInfo) {
    console.error("Caught in ErrorBoundary:", error, errorInfo);
    // If a chunk failed to fetch due to a new deployment release, automatically refresh page
    if (isOldVersion(error)) {
      const reloadKey = 'lovi_chunk_reload_at';
      if (Date.now() - Number(sessionStorage.getItem(reloadKey) || 0) > 60000) { // never in a loop
        sessionStorage.setItem(reloadKey, String(Date.now()));
        window.location.reload();
      }
    }
  }
  componentDidUpdate(prevProps) {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false, error: null });
    }
  }
  render() {
    if (this.state.hasError) {
      const isChunkError = isOldVersion(this.state.error);
      return (
        <div className="app-problem" role="alert">
          <h2>{isChunkError ? 'Lovi has been updated' : 'This page stopped working'}</h2>
          <p>{isChunkError ? 'Reload to get the new version.' : 'Nothing you saved is lost. Try again, or reload the app.'}</p>
          <div className="app-problem-actions">
            <button type="button" className="home-btn home-btn-primary" onClick={() => window.location.reload()}>Reload</button>
            {!isChunkError && <button type="button" className="home-btn" onClick={() => this.setState({ hasError: false, error: null })}>Try again</button>}
          </div>
          {!isChunkError && <details><summary>Details</summary><pre>{this.state.error?.toString()}</pre></details>}
        </div>
      );
    }
    return this.props.children;
  }
}
