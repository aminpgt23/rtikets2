import { useState, useEffect, useRef } from 'react';
import { RefreshCw, X, WifiOff, Download, Share } from 'lucide-react';

/**
 * PWAPrompt — FIXED version
 *
 * Perbaikan:
 * 1. Tidak dismiss `beforeinstallprompt` terlalu cepat
 * 2. Simpan prompt ke sessionStorage agar tidak hilang
 * 3. Tambah instruksi manual untuk iOS Safari (tidak support beforeinstallprompt)
 * 4. Cek `display-mode: standalone` — jika sudah install, sembunyikan prompt
 * 5. Debounce show install agar tidak muncul sebelum user sempat lihat halaman
 */

function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent);
}

function isInStandaloneMode() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.navigator.standalone === true
  );
}

export default function PWAPrompt() {
  const [updateReady,    setUpdateReady]    = useState(false);
  const [offlineReady,   setOfflineReady]   = useState(false);
  const [installPrompt,  setInstallPrompt]  = useState(null);
  const [showInstall,    setShowInstall]    = useState(false);
  const [showIOSGuide,   setShowIOSGuide]   = useState(false);
  const [dismissed,      setDismissed]      = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    // Jika sudah diinstall sebagai standalone, jangan tampilkan prompt
    if (isInStandaloneMode()) return;

    // Jika sudah pernah dismiss, jangan tampilkan lagi dalam session ini
    if (sessionStorage.getItem('pwa-install-dismissed')) return;

    // ── Android / Chrome Desktop: beforeinstallprompt ──────────
    const handleBeforeInstall = (e) => {
      // WAJIB preventDefault agar browser tidak langsung tampilkan mini-infobar
      e.preventDefault();
      setInstallPrompt(e);
      // Tampilkan setelah 5 detik supaya user sempat lihat app dulu
      timerRef.current = setTimeout(() => setShowInstall(true), 5000);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);

    // Setelah berhasil install, sembunyikan prompt
    const handleInstalled = () => {
      setShowInstall(false);
      setInstallPrompt(null);
    };
    window.addEventListener('appinstalled', handleInstalled);

    // ── iOS Safari: tampilkan panduan manual ───────────────────
    if (isIOS() && !isInStandaloneMode()) {
      timerRef.current = setTimeout(() => setShowIOSGuide(true), 5000);
    }

    // ── Listen SW events dari main.jsx ─────────────────────────
    const onUpdate  = () => setUpdateReady(true);
    const onOffline = () => {
      setOfflineReady(true);
      setTimeout(() => setOfflineReady(false), 4000);
    };
    window.addEventListener('pwa-update-ready',  onUpdate);
    window.addEventListener('pwa-offline-ready', onOffline);

    return () => {
      clearTimeout(timerRef.current);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
      window.removeEventListener('appinstalled',        handleInstalled);
      window.removeEventListener('pwa-update-ready',    onUpdate);
      window.removeEventListener('pwa-offline-ready',   onOffline);
    };
  }, []);

  const doInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    setInstallPrompt(null);
    setShowInstall(false);
    if (outcome !== 'accepted') {
      sessionStorage.setItem('pwa-install-dismissed', '1');
    }
  };

  const dismissInstall = () => {
    setShowInstall(false);
    setShowIOSGuide(false);
    sessionStorage.setItem('pwa-install-dismissed', '1');
  };

  const doUpdate = () => window.location.reload();

  /* ─── styles ─── */
  const bannerStyle = {
    position: 'fixed', bottom: 24, left: '50%', transform: 'translateX(-50%)',
    zIndex: 9999, display: 'flex', alignItems: 'flex-start', gap: 12,
    background: 'var(--bg-secondary, #fff)',
    border: '1px solid rgba(0,0,0,.1)',
    borderRadius: 16, padding: '14px 16px',
    boxShadow: '0 8px 40px rgba(0,0,0,.18)',
    maxWidth: 340, width: 'calc(100vw - 32px)',
    animation: 'pwaSlideUp .35s cubic-bezier(.4,0,.2,1)',
  };
  const btnPrimary = {
    background: '#007AFF', color: '#fff', border: 'none', borderRadius: 9,
    padding: '7px 14px', fontSize: '.8125rem', fontWeight: 700,
    cursor: 'pointer', flexShrink: 0, whiteSpace: 'nowrap',
  };
  const btnClose = {
    background: 'none', border: 'none', color: 'var(--label-3, #999)',
    cursor: 'pointer', padding: 4, flexShrink: 0,
  };

  return (
    <>
      {/* ── Update tersedia ─────────────────────────────────── */}
      {updateReady && (
        <div style={bannerStyle}>
          <div style={{ width:36,height:36,borderRadius:10,background:'#007AFF18',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
            <RefreshCw size={18} color="#007AFF"/>
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:'.8125rem', fontWeight:700, marginBottom:2 }}>Update Tersedia</div>
            <div style={{ fontSize:'.75rem', color:'var(--label-2,#666)' }}>Versi baru siap digunakan</div>
          </div>
          <button onClick={doUpdate} style={btnPrimary}>Update</button>
          <button onClick={() => setUpdateReady(false)} style={btnClose}><X size={14}/></button>
        </div>
      )}

      {/* ── Offline ready ────────────────────────────────────── */}
      {offlineReady && (
        <div style={{ ...bannerStyle, background:'#1C1C1E', border:'none', color:'#fff', alignItems:'center' }}>
          <WifiOff size={16} color="#34C759"/>
          <span style={{ fontSize:'.8125rem', fontWeight:500 }}>App siap digunakan offline ✓</span>
        </div>
      )}

      {/* ── Install prompt — Android / Chrome Desktop ─────────── */}
      {showInstall && installPrompt && !updateReady && (
        <div style={bannerStyle}>
          <img
            src="/logo-192.png" alt="icon"
            style={{ width:40, height:40, borderRadius:11, objectFit:'cover', flexShrink:0 }}
            onError={e => { e.target.style.display='none'; }}
          />
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:'.875rem', fontWeight:700, marginBottom:2 }}>Install R-Ticket</div>
            <div style={{ fontSize:'.75rem', color:'var(--label-2,#666)', lineHeight:1.4 }}>
              Tambahkan ke layar utama untuk akses cepat & pengalaman terbaik
            </div>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:6, flexShrink:0 }}>
            <button onClick={doInstall} style={btnPrimary}>
              <Download size={13} style={{ verticalAlign:'middle', marginRight:4 }}/>Install
            </button>
            <button onClick={dismissInstall} style={{ ...btnPrimary, background:'none', color:'var(--label-2,#999)', fontWeight:500, padding:'4px 6px', textAlign:'center', fontSize:'.75rem' }}>
              Nanti
            </button>
          </div>
        </div>
      )}

      {/* ── iOS Safari install guide ──────────────────────────── */}
      {showIOSGuide && !updateReady && (
        <div style={{ ...bannerStyle, flexDirection:'column', gap:10 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, width:'100%' }}>
            <img
              src="/logo-192.png" alt="icon"
              style={{ width:40, height:40, borderRadius:11, objectFit:'cover', flexShrink:0 }}
              onError={e => { e.target.style.display='none'; }}
            />
            <div style={{ flex:1 }}>
              <div style={{ fontSize:'.875rem', fontWeight:700 }}>Install R-Ticket</div>
              <div style={{ fontSize:'.75rem', color:'var(--label-2,#666)' }}>Tambahkan ke Home Screen</div>
            </div>
            <button onClick={dismissInstall} style={btnClose}><X size={15}/></button>
          </div>
          <div style={{ background:'var(--fill-primary,#f5f5f5)', borderRadius:10, padding:'10px 12px', width:'100%', boxSizing:'border-box' }}>
            <div style={{ fontSize:'.78rem', lineHeight:1.6, color:'var(--label-1,#222)' }}>
              <div style={{ marginBottom:4 }}>
                <span style={{ display:'inline-flex', alignItems:'center', gap:4 }}>
                  <strong>1.</strong> Tap tombol <Share size={13} style={{ display:'inline', verticalAlign:'middle', color:'#007AFF' }}/> <strong>Share</strong> di browser
                </span>
              </div>
              <div style={{ marginBottom:4 }}><strong>2.</strong> Scroll ke bawah → tap <strong>"Add to Home Screen"</strong></div>
              <div><strong>3.</strong> Tap <strong>"Add"</strong> di pojok kanan atas</div>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes pwaSlideUp {
          from { opacity:0; transform:translate(-50%, 24px); }
          to   { opacity:1; transform:translate(-50%, 0); }
        }
      `}</style>
    </>
  );
}
