import React from 'react';
import ReactDOM from 'react-dom/client';
import 'leaflet/dist/leaflet.css';
import { App } from './App';
import './styles/index.css';

interface ErrorBoundaryState {
  error: Error | null;
}

class AppErrorBoundary extends React.Component<{ children: React.ReactNode }, ErrorBoundaryState> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: '24px', fontFamily: 'sans-serif', background: '#faf8f5', minHeight: '100vh', color: '#18181b' }}>
          <h2 style={{ color: '#cb4b39', marginBottom: '8px' }}>SafeHer UI Recovery</h2>
          <p style={{ fontSize: '14px', marginBottom: '12px' }}>
            A runtime error occurred while rendering the app:
          </p>
          <pre style={{ background: '#fff', padding: '12px', borderRadius: '8px', border: '1px solid #f3e8e6', fontSize: '12px', overflowX: 'auto' }}>
            {this.state.error.message}
          </pre>
          <button
            type="button"
            onClick={() => {
              localStorage.clear();
              window.location.reload();
            }}
            style={{ marginTop: '12px', padding: '8px 14px', background: '#cb4b39', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer' }}
          >
            Reset Local Cache & Reload
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);
