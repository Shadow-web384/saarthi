'use client';
import React from 'react';

export class ErrorBoundary extends React.Component<{ children: React.ReactNode, fallback?: React.ReactNode }, { hasError: boolean, error?: Error }> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  componentDidCatch(error: Error, errorInfo: any) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback || (
        <div style={{ background: 'white', border: '1px solid #fecaca', borderRadius: 16, padding: 24, margin: 20 }}>
          <div style={{ fontSize: 20 }}>⚠️</div>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginTop: 8, color: '#991b1b' }}>Something went wrong</h3>
          <p style={{ fontSize: 12, color: '#475569', marginTop: 6 }}>{this.state.error?.message || 'An unexpected error occurred'}</p>
          <button onClick={() => this.setState({ hasError: false })} style={{ marginTop: 12, background: '#0e7490', color: 'white', border: 'none', borderRadius: 8, padding: '8px 14px', fontSize: 12, cursor: 'pointer' }}>Try Again</button>
          <button onClick={() => window.location.reload()} style={{ marginLeft: 8, background: 'white', border: '1px solid #e2e8f0', borderRadius: 8, padding: '8px 14px', fontSize: 12, cursor: 'pointer' }}>Reload Page</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function Toast({ message, type = 'info', onClose }: { message: string, type?: 'info' | 'error' | 'success', onClose: () => void }) {
  return (
    <div style={{ position: 'fixed', bottom: 20, right: 20, background: type === 'error' ? '#fef2f2' : type === 'success' ? '#f0fdf4' : 'white', border: `1px solid ${type === 'error' ? '#fecaca' : type === 'success' ? '#bbf7d0' : '#e2e8f0'}`, borderRadius: 12, padding: '12px 16px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)', zIndex: 100, display: 'flex', alignItems: 'center', gap: 10, maxWidth: 360 }}>
      <span>{type === 'error' ? '❌' : type === 'success' ? '✅' : 'ℹ️'}</span>
      <span style={{ fontSize: 12, color: '#334155', flex: 1 }}>{message}</span>
      <button onClick={onClose} style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: 14 }}>✕</button>
    </div>
  );
}
