import { useState, useEffect } from 'react';
import { RefreshCw, X, Wifi, WifiOff } from 'lucide-react';

/**
 * PWAPrompt — komponen untuk handle:
 * 1. Update tersedia (versi baru SW)
 * 2. App offline ready
 * 3. Install to home screen prompt (Android Chrome)
 */
export default function PWAPrompt() {
  const [updateReady,   setUpdateReady]   = useState(false);
  const [offlineReady,  setOfflineReady]  = useState(false);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showInstall,   setShowInstall]   = useState(false);
  const [swReg,         setSwReg]         = useState(null);

  useEffect(() => {
    // Tangkap beforeinstallprompt (Chrome Android/Desktop)
    const handleInstall = (e) => {
      e.preventDefault();
      setInstallPrompt(e);
      // Tampilkan tombol install setelah 3 detik
      setTimeout(() => setShowInstall(true), 3000);
    };
    window.addEventListener('beforeinstallprompt', handleInstall);

    // Listen untuk SW events yang dikirim dari main.jsx via custom event
    const handleSWUpdate = () => setUpdateReady(true);
    const handleSWOffline = () => { setOfflineReady(true); setTimeout(() => setOfflineReady(false), 4000); };
    window.addEventListener('pwa-update-ready',  handleSWUpdate);
    window.addEventListener('pwa-offline-ready', handleSWOffline);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstall);
      window.removeEventListener('pwa-update-ready',  handleSWUpdate);
      window.removeEventListener('pwa-offline-ready', handleSWOffline);
    };
  }, []);

  const doUpdate = () => {
    window.location.reload();
  };

  const doInstall = async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    const { outcome } = await installPrompt.userChoice;
    if (outcome === 'accepted') setShowInstall(false);
    setInstallPrompt(null);
  };

  return (
    <>
      {/* Update available banner */}
      {updateReady && (
        <div style={{
          position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)',
          zIndex: 9999, display: 'flex', alignItems: 'center', gap: 12,
          background: 'var(--bg-secondary)', border: '1px solid var(--sep)',
          borderRadius: 14, padding: '12px 16px', boxShadow: '0 8px 32px rgba(0,0,0,.18)',
          maxWidth: 320, width: 'calc(100vw - 32px)',
          animation: 'slideUp .3s cubic-bezier(.4,0,.2,1)',
        }}>
          <div style={{ width:36, height:36, borderRadius:10, background:'var(--fill-blue)', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
            <RefreshCw size={18} style={{ color:'var(--ios-blue)' }}/>
          </div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:'.8125rem', fontWeight:700 }}>Update Tersedia</div>
            <div style={{ fontSize:'.75rem', color:'var(--label-2)' }}>Versi baru siap digunakan</div>
          </div>
          <button
            onClick={doUpdate}
            style={{ background:'var(--ios-blue)', color:'#fff', border:'none', borderRadius:8, padding:'6px 12px', fontSize:'.75rem', fontWeight:600, cursor:'pointer', flexShrink:0 }}>
            Update
          </button>
          <button
            onClick={() => setUpdateReady(false)}
            style={{ background:'none', border:'none', color:'var(--label-3)', cursor:'pointer', padding:4, flexShrink:0 }}>
            <X size={14}/>
          </button>
        </div>
      )}

      {/* Offline ready toast */}
      {offlineReady && (
        <div style={{
          position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)',
          zIndex: 9999, display: 'flex', alignItems: 'center', gap: 10,
          background: '#1C1C1E', color: '#fff',
          borderRadius: 12, padding: '10px 16px', boxShadow: '0 4px 20px rgba(0,0,0,.3)',
          fontSize: '.8125rem', fontWeight: 500,
          animation: 'slideUp .3s cubic-bezier(.4,0,.2,1)',
        }}>
          <WifiOff size={15} style={{ color:'#34C759' }}/>
          App siap digunakan offline ✓
        </div>
      )}

      {/* Install to home screen */}
      {showInstall && installPrompt && (
        <div style={{
          position: 'fixed', bottom: 20, left: '50%', transform: 'translateX(-50%)',
          zIndex: 9998, display: 'flex', alignItems: 'center', gap: 12,
          background: 'var(--bg-secondary)', border: '1px solid var(--sep)',
          borderRadius: 14, padding: '12px 16px', boxShadow: '0 8px 32px rgba(0,0,0,.18)',
          maxWidth: 320, width: 'calc(100vw - 32px)',
          animation: 'slideUp .3s cubic-bezier(.4,0,.2,1)',
        }}>
          <img src="/logo.png" alt="icon" style={{ width:36, height:36, borderRadius:10, objectFit:'cover', flexShrink:0 }}
            onError={e => { e.target.style.display='none'; }}/>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:'.8125rem', fontWeight:700 }}>Install R-Ticket</div>
            <div style={{ fontSize:'.75rem', color:'var(--label-2)' }}>Tambahkan ke layar utama</div>
          </div>
          <button
            onClick={doInstall}
            style={{ background:'var(--ios-blue)', color:'#fff', border:'none', borderRadius:8, padding:'6px 12px', fontSize:'.75rem', fontWeight:600, cursor:'pointer', flexShrink:0 }}>
            Install
          </button>
          <button
            onClick={() => setShowInstall(false)}
            style={{ background:'none', border:'none', color:'var(--label-3)', cursor:'pointer', padding:4, flexShrink:0 }}>
            <X size={14}/>
          </button>
        </div>
      )}

      <style>{`
        @keyframes slideUp {
          from { opacity: 0; transform: translate(-50%, 20px); }
          to   { opacity: 1; transform: translate(-50%, 0); }
        }
      `}</style>
    </>
  );
}
