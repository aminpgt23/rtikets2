import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext';
import App from './App';
import PWAPrompt from './components/PWAPrompt';
import './index.css';

// ── PWA Service Worker via vite-plugin-pwa ─────────────────────
// Modul virtual ini di-generate oleh vite-plugin-pwa secara otomatis
// Tidak perlu install package tambahan — sudah termasuk dalam vite-plugin-pwa
import { registerSW } from 'virtual:pwa-register';

registerSW({
  onNeedRefresh() {
    // Kirim event ke PWAPrompt component
    window.dispatchEvent(new CustomEvent('pwa-update-ready'));
  },
  onOfflineReady() {
    window.dispatchEvent(new CustomEvent('pwa-offline-ready'));
    console.log('[PWA] ✅ App siap offline');
  },
  onRegistered(reg) {
    console.log('[PWA] ✅ SW terdaftar:', reg?.scope);
    // Cek update tiap 30 detik
    if (reg) {
      setInterval(() => reg.update(), 30_000);
    }
  },
  onRegisterError(err) {
    console.warn('[PWA] ⚠️ SW gagal:', err);
  },
  // Jangan tanya user — langsung update di background
  immediate: true,
});


ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />

        {/* iOS-style toast notifications */}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              borderRadius: 14,
              fontSize: '0.8125rem',
              fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif",
              boxShadow: '0 8px 32px rgba(0,0,0,.14)',
              border: '1px solid rgba(0,0,0,.06)',
            },
            success: { iconTheme: { primary: '#34C759', secondary: '#fff' } },
            error:   { iconTheme: { primary: '#FF3B30', secondary: '#fff' } },
          }}
        />

        {/* PWA install/update prompts */}
        <PWAPrompt />
      </AuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
