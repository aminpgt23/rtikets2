// import { useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import { useAuth } from '../context/AuthContext';
// import { AlertCircle } from 'lucide-react';

// export default function Login() {
//   const [nip,  setNip]  = useState('');
//   const [pass, setPass] = useState('');
//   const [err,  setErr]  = useState('');
//   const [busy, setBusy] = useState(false);
//   const { login } = useAuth();
//   const navigate  = useNavigate();

//   const submit = async (e) => {
//     e.preventDefault();
//     if (!nip||!pass) return setErr('NIP dan password wajib diisi');
//     setBusy(true); setErr('');
//     try { await login(nip, pass); navigate('/'); }
//     catch (ex) { setErr(ex.response?.data?.message||'Login gagal'); }
//     finally { setBusy(false); }
//   };

//   return (
//     <div style={{
//       minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
//       background:'var(--bg-primary)', padding:20,
//     }}>
//       {/* Background decoration */}
//       <div style={{
//         position:'fixed', top:-200, right:-200, width:500, height:500,
//         borderRadius:'50%', background:'radial-gradient(circle,rgba(0,122,255,.08),transparent 70%)',
//         pointerEvents:'none',
//       }}/>
//       <div style={{
//         position:'fixed', bottom:-150, left:-150, width:400, height:400,
//         borderRadius:'50%', background:'radial-gradient(circle,rgba(88,86,214,.08),transparent 70%)',
//         pointerEvents:'none',
//       }}/>

//       <div style={{ width:'100%', maxWidth:380, position:'relative' }}>
//         {/* Logo */}
//         <div className="tc mb20">
//           <div style={{
//             width:64, height:64, borderRadius:20,
//             background:'linear-gradient(145deg,#007AFF,#5856D6)',
//             display:'flex', alignItems:'center', justifyContent:'center',
//             margin:'0 auto 16px',
//             boxShadow:'0 8px 24px rgba(0,122,255,.35)',
//           }}>
//             <img src="/logo.png" alt="logo"
//               style={{ width:'100%', height:'100%', borderRadius:20, objectFit:'cover' }}
//               onError={e=>{
//                 e.target.style.display='none';
//                 e.target.parentElement.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" width="30" height="30"><path d="M20 12V22H4V12"/><path d="M22 7H2v5h20V7z"/><path d="M12 22V7"/><path d="M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/></svg>';
//               }}
//             />
//           </div>
//           <h1 style={{ fontSize:'1.375rem', fontWeight:800, letterSpacing:'-.02em', marginBottom:4 }}>R-Ticket</h1>
//           <p className="t3 tsm">IT Support R-Ticket System</p>
//         </div>

//         <div className="card fade-up s1" style={{ borderRadius:'var(--r-xl)' }}>
//           <div className="card-hdr">
//             <span className="card-title">Masuk ke Akun</span>
//           </div>
//           <div className="card-body">
//             {err && (
//               <div className="alert alert-danger">
//                 <AlertCircle size={15}/><span>{err}</span>
//               </div>
//             )}
//             <form onSubmit={submit}>
//               <div className="form-group">
//                 <label className="form-lbl">NIP <span className="req">*</span></label>
//                 <input className="form-ctrl" value={nip} onChange={e=>setNip(e.target.value)}
//                   placeholder="Masukkan NIP Anda" autoFocus autoComplete="username"/>
//               </div>
//               <div className="form-group" style={{ marginBottom:20 }}>
//                 <label className="form-lbl">Password <span className="req">*</span></label>
//                 <input type="password" className="form-ctrl" value={pass} onChange={e=>setPass(e.target.value)}
//                   placeholder="••••••••" autoComplete="current-password"/>
//               </div>
//               <button type="submit" className="btn btn-primary btn-block btn-lg btn-pill" disabled={busy}>
//                 {busy
//                   ? <><span className="spinner spinner-sm"/> Masuk…</>
//                   : 'Masuk'
//                 }
//               </button>
//             </form>
//           </div>
//         </div>

//         <div className="tc mt16">
//           <p className="txs t3">
//             Password default: <code style={{ background:'var(--fill-2)', padding:'2px 7px', borderRadius:6, fontFamily:'var(--mono)' }}>password</code>
//           </p>
//         </div>
//       </div>
//     </div>
//   );
// }

/**
 * LoginPage.jsx  —  Login NIP+Password, Fingerprint (WebAuthn), Pola
 * CSS murni via styles object (no Tailwind)
 */
/**
 * LoginPage.jsx  —  Login NIP+Password, Fingerprint (WebAuthn), Pola
 * CSS murni via styles object (no Tailwind)
 */

import { useState, useCallback, useRef, useEffect } from 'react';
import {
  Eye,
  EyeOff,
  Fingerprint,
  Key,
  Grid3x3,
  AlertCircle,
  RefreshCw,
  ArrowLeft,
  LogIn,
  UserPlus,
  ShieldCheck,
  LogOut,
  User,
} from 'lucide-react';

const API = import.meta.env?.VITE_API_URL || '/api';
const WEB = 'https://amynt.my.id';
const ADMIN_WA = '6281398847647';
const MAX_FAIL = 3;

/* ═══════════════════════════════════════
   STYLES
═══════════════════════════════════════ */
const S = {
  page: {
    minHeight: '100vh',
    background: 'linear-gradient(180deg, #f0f4ff 0%, #e2e8f0 100%)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '16px',
    fontFamily: "'Segoe UI', system-ui, sans-serif",
  },
  wrapper: { width: '100%', maxWidth: 440 },
  card: {
    background: '#fff',
    borderRadius: 24,
    boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
    overflow: 'hidden',
  },
  cardHeader: {
    background: 'linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%)',
    padding: '36px 32px 20px',
    textAlign: 'center',
    color: '#fff',
    position: 'relative',
    zIndex: 1,
  },
  wave: {
    display: 'block',
    width: '100%',
    height: 50,
    marginTop: -1,
    fill: '#3b82f6',
  },
  cardBody: {
    padding: '24px 28px 28px',
  },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 16,
    background: 'rgba(255,255,255,0.2)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto 12px',
    overflow: 'hidden',
  },
  h1: { margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: '-0.5px' },
  subTitle: {
    margin: '4px 0 0',
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  tabs: {
    display: 'flex',
    gap: 4,
    background: '#f1f5f9',
    borderRadius: 14,
    padding: 4,
    marginBottom: 20,
  },
  tab: (active) => ({
    flex: 1,
    padding: '8px 6px',
    border: 'none',
    cursor: 'pointer',
    borderRadius: 10,
    fontSize: 12,
    fontWeight: 600,
    transition: 'all .2s',
    background: active ? '#fff' : 'transparent',
    color: active ? '#1e3a8a' : '#64748b',
    boxShadow: active ? '0 1px 6px rgba(0,0,0,0.08)' : 'none',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  }),
  label: {
    display: 'block',
    fontSize: 12,
    fontWeight: 600,
    color: '#334155',
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '11px 14px',
    border: '1.5px solid #e2e8f0',
    borderRadius: 12,
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color .2s',
    background: '#fff',
  },
  inputFocus: { borderColor: '#6366f1', boxShadow: '0 0 0 3px rgba(99,102,241,0.1)' },
  pwWrap: { position: 'relative' },
  eyeBtn: {
    position: 'absolute',
    right: 12,
    top: '50%',
    transform: 'translateY(-50%)',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    color: '#94a3b8',
    padding: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldGroup: { marginBottom: 14 },
  btnPrimary: {
    width: '100%',
    padding: '13px',
    border: 'none',
    borderRadius: 12,
    background: '#2563eb',
    color: '#fff',
    fontWeight: 700,
    fontSize: 15,
    cursor: 'pointer',
    transition: 'background .2s',
    marginTop: 4,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  btnDisabled: { background: '#94a3b8', cursor: 'not-allowed' },
  btnSecondary: {
    width: '100%',
    padding: '13px',
    border: '1.5px solid #e2e8f0',
    borderRadius: 12,
    background: '#fff',
    color: '#334155',
    fontWeight: 600,
    fontSize: 14,
    cursor: 'pointer',
    transition: 'all .2s',
    marginTop: 8,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  alert: (type) => ({
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 14px',
    borderRadius: 12,
    fontSize: 13,
    marginBottom: 14,
    border: `1.5px solid ${type === 'error' ? '#fca5a5' : type === 'success' ? '#86efac' : '#fcd34d'}`,
    background: type === 'error' ? '#fef2f2' : type === 'success' ? '#f0fdf4' : '#fffbeb',
    color: type === 'error' ? '#dc2626' : type === 'success' ? '#166534' : '#92400e',
  }),
  fpWrap: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 16,
    padding: '8px 0',
  },
  fpBtn: (loading) => ({
    width: 120,
    height: 120,
    borderRadius: '50%',
    background: loading ? '#e0e7ff' : '#eef2ff',
    border: '4px solid ' + (loading ? '#a5b4fc' : '#c7d2fe'),
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    cursor: loading ? 'not-allowed' : 'pointer',
    transition: 'all .2s',
    opacity: loading ? 0.7 : 1,
  }),
  fpLabel: { fontSize: 12, fontWeight: 600, color: '#1e3a8a' },
  patternGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: 0,
    width: 240,
    height: 240,
    padding: 20,
    position: 'relative',
    userSelect: 'none',
  },
  dot: (active) => ({
    width: 40,
    height: 40,
    borderRadius: '50%',
    border: '2px solid ' + (active ? '#6366f1' : '#d1d5db'),
    background: active ? '#6366f1' : '#fff',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    transition: 'all .15s',
    transform: active ? 'scale(1.1)' : 'scale(1)',
    touchAction: 'none',
  }),
  dotInner: { width: 12, height: 12, borderRadius: '50%', background: '#fff' },
  dotWrap: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
  svgOverlay: {
    position: 'absolute',
    inset: 0,
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
  },
  footer: {
    borderTop: '1px solid #f1f5f9',
    marginTop: 20,
    paddingTop: 16,
    textAlign: 'center',
  },
  footerLink: {
    background: 'none',
    border: 'none',
    cursor: 'pointer',
    fontSize: 13,
    color: '#2563eb',
    textDecoration: 'underline',
    padding: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    margin: '0 auto',
  },
  footerNote: { fontSize: 12, color: '#94a3b8', marginTop: 8 },
  resetMsg: { fontSize: 12, color: '#16a34a', marginTop: 6 },
  forceWarn: {
    padding: '10px 14px',
    borderRadius: 12,
    fontSize: 13,
    marginBottom: 16,
    background: '#fffbeb',
    border: '1.5px solid #fcd34d',
    color: '#92400e',
  },
  successBox: {
    padding: '16px',
    borderRadius: 12,
    background: '#f0fdf4',
    border: '1.5px solid #86efac',
    textAlign: 'center',
    marginBottom: 16,
  },
  pageFooter: {
    textAlign: 'center',
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 16,
  },
  registerHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 16,
    padding: '10px 14px',
    background: '#eef2ff',
    borderRadius: 12,
    fontSize: 13,
    fontWeight: 600,
    color: '#1e3a8a',
  },
  savedUserCard: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '14px 16px',
    background: '#eef2ff',
    borderRadius: 14,
    marginBottom: 16,
    border: '1.5px solid #c7d2fe',
  },
  savedUserLeft: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  savedUserAvatar: {
    width: 44,
    height: 44,
    borderRadius: '50%',
    background: 'linear-gradient(135deg, #4f46e5, #7c3aed)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#fff',
    fontWeight: 700,
    fontSize: 18,
  },
  savedUserInfo: {},
  savedUserNip: { fontSize: 14, fontWeight: 600, color: '#1e3a8a' },
  savedUserBio: { fontSize: 11, color: '#64748b', marginTop: 2 },
  savedUserActions: { display: 'flex', gap: 6 },
  savedUserBtn: {
    padding: '6px 12px',
    borderRadius: 8,
    border: 'none',
    cursor: 'pointer',
    fontSize: 12,
    fontWeight: 600,
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    transition: 'all .2s',
  },
  checkboxWrap: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    marginBottom: 14,
  },
  checkbox: {
    width: 16,
    height: 16,
    cursor: 'pointer',
    accentColor: '#2563eb',
  },
  checkboxLabel: {
    fontSize: 12,
    color: '#64748b',
    cursor: 'pointer',
    userSelect: 'none',
  },
};

/* ═══════════════════════════════════════
   PATTERN LOCK
═══════════════════════════════════════ */
const DOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8];

function PatternLock({ onComplete, onCancel, isRegister = false }) {
  const [selected, setSelected] = useState([]);
  const [lines, setLines] = useState([]);
  const [dragging, setDragging] = useState(false);
  const [mousePos, setMousePos] = useState(null);
  const dotRefs = useRef([]);
  const containerRef = useRef(null);

  const getDotCenter = useCallback((idx) => {
    const el = dotRefs.current[idx];
    if (!el || !containerRef.current) return null;
    const cr = containerRef.current.getBoundingClientRect();
    const dr = el.getBoundingClientRect();
    return {
      x: dr.left - cr.left + dr.width / 2,
      y: dr.top - cr.top + dr.height / 2,
    };
  }, []);

  const addDot = useCallback(
    (idx) => {
      setSelected((prev) => {
        if (prev.includes(idx)) return prev;
        const next = [...prev, idx];
        if (prev.length > 0) {
          const from = getDotCenter(prev[prev.length - 1]);
          const to = getDotCenter(idx);
          if (from && to) setLines((l) => [...l, { from, to }]);
        }
        return next;
      });
    },
    [getDotCenter]
  );

  const finalize = () => {
    setDragging(false);
    if (selected.length >= 4) {
      onComplete(selected.join(''));
    } else {
      setSelected([]);
      setLines([]);
    }
  };

  const handleTouchMove = (e) => {
    e.preventDefault();
    const t = e.touches[0];
    if (!containerRef.current) return;
    const cr = containerRef.current.getBoundingClientRect();
    setMousePos({ x: t.clientX - cr.left, y: t.clientY - cr.top });
    dotRefs.current.forEach((el, i) => {
      if (!el) return;
      const dr = el.getBoundingClientRect();
      if (
        t.clientX >= dr.left &&
        t.clientX <= dr.right &&
        t.clientY >= dr.top &&
        t.clientY <= dr.bottom
      )
        addDot(i);
    });
  };

  const lastCenter =
    selected.length > 0 ? getDotCenter(selected[selected.length - 1]) : null;

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
      }}
    >
      <p style={{ fontSize: 13, color: '#64748b', margin: 0 }}>
        {isRegister ? 'Gambar pola baru Anda (min. 4 titik)' : 'Gambar pola Anda (min. 4 titik)'}
      </p>
      <div
        ref={containerRef}
        style={{
          position: 'relative',
          width: 240,
          height: 240,
          touchAction: 'none',
        }}
        onMouseMove={(e) => {
          if (!dragging || !containerRef.current) return;
          const cr = containerRef.current.getBoundingClientRect();
          setMousePos({ x: e.clientX - cr.left, y: e.clientY - cr.top });
        }}
        onMouseUp={finalize}
        onTouchMove={handleTouchMove}
        onTouchEnd={finalize}
      >
        <svg style={S.svgOverlay}>
          {lines.map((l, i) => (
            <line
              key={i}
              x1={l.from.x}
              y1={l.from.y}
              x2={l.to.x}
              y2={l.to.y}
              stroke="#6366f1"
              strokeWidth="3"
              strokeLinecap="round"
            />
          ))}
          {dragging && lastCenter && mousePos && (
            <line
              x1={lastCenter.x}
              y1={lastCenter.y}
              x2={mousePos.x}
              y2={mousePos.y}
              stroke="#6366f1"
              strokeWidth="2"
              strokeDasharray="5"
            />
          )}
        </svg>
        <div style={{ ...S.patternGrid, position: 'absolute', inset: 0 }}>
          {DOTS.map((i) => (
            <div key={i} style={S.dotWrap}>
              <div
                ref={(el) => (dotRefs.current[i] = el)}
                style={S.dot(selected.includes(i))}
                onMouseDown={() => {
                  setDragging(true);
                  addDot(i);
                }}
                onMouseEnter={() => {
                  if (dragging) addDot(i);
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  setDragging(true);
                  addDot(i);
                }}
              >
                {selected.includes(i) && <div style={S.dotInner} />}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10 }}>
        <button
          onClick={() => {
            setSelected([]);
            setLines([]);
          }}
          style={{
            padding: '7px 16px',
            borderRadius: 9,
            border: '1.5px solid #e2e8f0',
            background: '#fff',
            cursor: 'pointer',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            color: '#334155',
          }}
        >
          <RefreshCw size={14} /> Reset
        </button>
        <button
          onClick={onCancel}
          style={{
            padding: '7px 16px',
            borderRadius: 9,
            border: '1.5px solid #e2e8f0',
            background: '#fff',
            cursor: 'pointer',
            fontSize: 13,
            display: 'flex',
            alignItems: 'center',
            gap: 4,
            color: '#334155',
          }}
        >
          <ArrowLeft size={14} /> Kembali
        </button>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════
   MAIN COMPONENT
═══════════════════════════════════════ */
export default function LoginPage() {
  const [mode, setMode] = useState('password');
  const [nip, setNip] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [bioStatus, setBioStatus] = useState(null);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [focusField, setFocusField] = useState('');
  const [isRegisterPattern, setIsRegisterPattern] = useState(false);
  const [savedNip, setSavedNip] = useState('');
  const [showNipInput, setShowNipInput] = useState(true);
  const [rememberMe, setRememberMe] = useState(false);

  const bioTimer = useRef(null);

  // Load saved NIP on mount
  useEffect(() => {
    const saved = localStorage.getItem('lastNip');
    const remembered = localStorage.getItem('rememberNip') === 'true';
    
    if (saved && remembered) {
      setSavedNip(saved);
      setNip(saved);
      setShowNipInput(false);
      setRememberMe(true);
      
      // Fetch bio status for saved NIP
      fetchBioStatusInternal(saved);
    }
  }, []);

  const fetchBioStatusInternal = useCallback((nipVal) => {
    clearTimeout(bioTimer.current);
    
    if (nipVal.length < 4) {
      setBioStatus(null);
      return;
    }
    
    bioTimer.current = setTimeout(async () => {
      try {
        const r = await fetch(`${API}/auth/bio-status?nip=${encodeURIComponent(nipVal)}`);
        
        if (!r.ok) {
          setBioStatus(null);
          return;
        }
        
        const data = await r.json();
        
        if (data && typeof data === 'object') {
          setBioStatus(data);
        } else {
          setBioStatus(null);
        }
      } catch (err) {
        console.error('Fetch bio status error:', err);
        setBioStatus(null);
      }
    }, 600);
  }, []);

  const fetchBioStatus = useCallback((nipVal) => {
    fetchBioStatusInternal(nipVal);
  }, [fetchBioStatusInternal]);

  const handleNip = (v) => {
    setNip(v);
    fetchBioStatus(v);
    setError('');
    setSuccess('');
  };

  // Save NIP preferences
  const saveNipPreference = (nipToSave, shouldRemember) => {
    if (shouldRemember && nipToSave) {
      localStorage.setItem('lastNip', nipToSave);
      localStorage.setItem('rememberNip', 'true');
    } else {
      localStorage.removeItem('lastNip');
      localStorage.setItem('rememberNip', 'false');
    }
  };

  // Clear saved NIP (switch user)
  const handleSwitchUser = () => {
    setSavedNip('');
    setNip('');
    setBioStatus(null);
    setShowNipInput(true);
    setRememberMe(false);
    localStorage.removeItem('lastNip');
    localStorage.setItem('rememberNip', 'false');
  };

  /* ── Password login ── */
  const handlePasswordLogin = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const r = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nip, password }),
      });
      const data = await r.json();
      if (!r.ok) {
        setError(data.message || 'Login gagal');
        return;
      }
      
      // Save NIP preference
      saveNipPreference(nip, rememberMe);
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.location.href = '/dashboard';
    } catch {
      setError('Koneksi gagal. Coba lagi.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Fingerprint login ── */
  const handleFingerprintLogin = async () => {
    if (!nip) return setError('Masukkan NIP terlebih dahulu');
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (!window.PublicKeyCredential)
        throw new Error('Browser tidak mendukung WebAuthn');
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const credential = await navigator.credentials.get({
        publicKey: { challenge, timeout: 60000, userVerification: 'preferred' },
      });
      const credentialId = btoa(
        String.fromCharCode(...new Uint8Array(credential.rawId))
      );
      const r = await fetch(`${API}/auth/bio/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nip, credential_id: credentialId }),
      });
      const data = await r.json();
      if (data.force_password) {
        setMode('password');
        return setError(
          'Terlalu banyak percobaan. Gunakan NIP & Password.'
        );
      }
      if (!r.ok) {
        setError(data.message || 'Autentikasi gagal');
        return;
      }
      
      // Save NIP preference
      saveNipPreference(nip, rememberMe);
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.location.href = '/dashboard';
    } catch (e) {
      setError(
        e.name === 'NotAllowedError'
          ? 'Autentikasi dibatalkan.'
          : e.message || 'Gagal fingerprint'
      );
    } finally {
      setLoading(false);
    }
  };

  /* ── Pattern login ── */
  const handlePatternLogin = async (pattern) => {
    if (!nip) return setError('Masukkan NIP terlebih dahulu');
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const r = await fetch(`${API}/auth/pattern/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nip, pattern_hash: pattern }),
      });
      const data = await r.json();
      if (data.force_password) {
        setMode('password');
        return setError(
          'Terlalu banyak percobaan. Gunakan NIP & Password.'
        );
      }
      if (!r.ok) {
        setError(data.message || 'Pola salah');
        return;
      }
      
      // Save NIP preference
      saveNipPreference(nip, rememberMe);
      
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      window.location.href = '/dashboard';
    } catch {
      setError('Koneksi gagal.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Register pattern ── */
  const handleRegisterPattern = async (pattern) => {
    if (!nip) return setError('Masukkan NIP terlebih dahulu');
    if (!password) return setError('Masukkan password untuk verifikasi');
    
    setError('');
    setSuccess('');
    setLoading(true);
    
    try {
      // Step 1: Login dulu untuk dapat token
      const loginRes = await fetch(`${API}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nip, password }),
      });
      
      if (!loginRes.ok) {
        const loginData = await loginRes.json();
        setError(loginData.message || 'Login gagal. Periksa NIP & password.');
        setLoading(false);
        return;
      }
      
      const loginData = await loginRes.json();
      const token = loginData.token;
      
      // Step 2: Register pola dengan token
      const r = await fetch(`${API}/auth/pattern/register`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ pattern_hash: pattern }),
      });
      
      const data = await r.json();
      
      if (r.ok) {
        // Sukses daftar pola
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(loginData.user));
        
        // Save NIP preference
        saveNipPreference(nip, true);
        setSavedNip(nip);
        setShowNipInput(false);
        
        setSuccess('✅ Pola berhasil didaftarkan! Silakan login dengan pola Anda.');
        setIsRegisterPattern(false);
        setPassword('');
        setMode('pattern');
        
        // Refresh bio status
        await fetchBioStatus(nip);
      } else {
        setError(data.message || 'Gagal mendaftarkan pola.');
      }
    } catch {
      setError('Koneksi gagal.');
    } finally {
      setLoading(false);
    }
  };

  /* ── Reset password ── */
  const handleReset = async () => {
    if (!nip) return setError('Masukkan NIP terlebih dahulu');
    setResetLoading(true);
    setResetMsg('');
    setError('');
    try {
      const r = await fetch(`${API}/auth/reset-request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nip }),
      });
      const data = await r.json();
      if (r.ok && data.wa_link) {
        window.open(data.wa_link, '_blank');
        setResetMsg(
          'WhatsApp ke admin sudah dibuka. Silakan kirim pesannya.'
        );
      } else {
        setResetMsg(data.message || 'Gagal meminta reset.');
      }
    } catch {
      setResetMsg('Koneksi gagal.');
    } finally {
      setResetLoading(false);
    }
  };

  // Logika tampilan tab
  const hasBioStatus = bioStatus && typeof bioStatus === 'object';
  const isForcedPassword = hasBioStatus && bioStatus.force_password === 1;
  const hasBiometric = hasBioStatus && bioStatus.has_biometric === 1;
  const hasPattern = hasBioStatus && bioStatus.has_pattern === 1;
  
  // Tab hanya ditampilkan jika user memiliki setidaknya satu metode bio
  const showBioTabs = hasBioStatus && !isForcedPassword && (hasBiometric || hasPattern);

  return (
    <div style={S.page}>
      <div style={S.wrapper}>
        <div style={S.card}>
          {/* Header dengan gradient */}
          <div style={S.cardHeader}>
            <div style={S.logoBox}>
              <img
                src="/logo.png"
                alt="Rticket Logo"
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 16,
                  objectFit: 'cover',
                }}
                onError={(e) => {
                  e.target.style.display = 'none';
                  e.target.insertAdjacentHTML(
                    'afterend',
                    `<svg viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" width="34" height="34" xmlns="http://www.w3.org/2000/svg">
                      <path d="M20 12V22H4V12"/>
                      <path d="M22 7H2v5h20V7z"/>
                      <path d="M12 22V7"/>
                      <path d="M12 7H7.5a2.5 2.5 0 010-5C11 2 12 7 12 7z"/>
                      <path d="M12 7h4.5a2.5 2.5 0 000-5C13 2 12 7 12 7z"/>
                    </svg>`
                  );
                }}
              />
            </div>
            <h1 style={S.h1}>Rticket</h1>
            <p style={S.subTitle}>Sistem Manajemen Tiket</p>
          </div>

          {/* Wave SVG transisi */}
          <svg
            style={S.wave}
            viewBox="0 0 1440 100"
            preserveAspectRatio="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M0,0 C480,100 960,0 1440,100 L1440,0 Z"
              fill="#3b82f6"
            />
          </svg>

          <div style={S.cardBody}>
            {/* Success message */}
            {success && (
              <div style={S.successBox}>
                <ShieldCheck size={16} style={{ color: '#166534', marginBottom: 4 }} />
                <div style={{ fontSize: 13, color: '#166534', fontWeight: 600 }}>{success}</div>
              </div>
            )}

            {/* Saved user quick login card */}
            {savedNip && !isRegisterPattern && showBioTabs && (
              <div style={S.savedUserCard}>
                <div style={S.savedUserLeft}>
                  <div style={S.savedUserAvatar}>
                    {savedNip.charAt(0).toUpperCase()}
                  </div>
                  <div style={S.savedUserInfo}>
                    <div style={S.savedUserNip}>NIP: {savedNip}</div>
                    <div style={S.savedUserBio}>
                      {hasBiometric && ' Fingerprint '}
                      {hasPattern && '⠿ Pola '}
                      tersedia
                    </div>
                  </div>
                </div>
                <div style={S.savedUserActions}>
                  <button
                    onClick={handleSwitchUser}
                    style={{
                      ...S.savedUserBtn,
                      background: '#fef2f2',
                      color: '#dc2626',
                    }}
                  >
                    <LogOut size={12} /> Ganti
                  </button>
                </div>
              </div>
            )}

            {/* Saved user card for non-bio users */}
            {savedNip && !isRegisterPattern && !showBioTabs && hasBioStatus && (
              <div style={S.savedUserCard}>
                <div style={S.savedUserLeft}>
                  <div style={S.savedUserAvatar}>
                    {savedNip.charAt(0).toUpperCase()}
                  </div>
                  <div style={S.savedUserInfo}>
                    <div style={S.savedUserNip}>NIP: {savedNip}</div>
                    <div style={S.savedUserBio}>Login dengan password</div>
                  </div>
                </div>
                <div style={S.savedUserActions}>
                  <button
                    onClick={handleSwitchUser}
                    style={{
                      ...S.savedUserBtn,
                      background: '#fef2f2',
                      color: '#dc2626',
                    }}
                  >
                    <LogOut size={12} /> Ganti
                  </button>
                </div>
              </div>
            )}

            {/* Tab bar - HANYA tampil jika user punya bio */}
            {showBioTabs && !isRegisterPattern && (
              <div style={S.tabs}>
                <button
                  style={S.tab(mode === 'password')}
                  onClick={() => {
                    setMode('password');
                    setError('');
                    setSuccess('');
                  }}
                >
                  <Key size={16} /> Password
                </button>
                {hasBiometric && (
                  <button
                    style={S.tab(mode === 'fingerprint')}
                    onClick={() => {
                      setMode('fingerprint');
                      setError('');
                      setSuccess('');
                    }}
                  >
                    <Fingerprint size={16} /> Fingerprint
                  </button>
                )}
                {hasPattern && (
                  <button
                    style={S.tab(mode === 'pattern')}
                    onClick={() => {
                      setMode('pattern');
                      setError('');
                      setSuccess('');
                    }}
                  >
                    <Grid3x3 size={16} /> Pola
                  </button>
                )}
              </div>
            )}

            {/* Register pattern header */}
            {isRegisterPattern && (
              <div style={S.registerHeader}>
                <UserPlus size={18} />
                <span>Daftar Pola Baru</span>
              </div>
            )}

            {/* Force password warning */}
            {isForcedPassword && !isRegisterPattern && (
              <div style={S.forceWarn}>
                ⚠️ Terlalu banyak percobaan gagal. Silakan login dengan NIP & password.
              </div>
            )}

            {/* Error */}
            {error && (
              <div style={S.alert('error')}>
                <AlertCircle size={16} /> {error}
              </div>
            )}

            {/* ─── PASSWORD MODE ─── */}
            {mode === 'password' && !isRegisterPattern && (
              <form onSubmit={handlePasswordLogin}>
                {/* NIP Input - hanya tampil jika tidak ada saved NIP */}
                {(!savedNip || !hasBioStatus) && (
                  <div style={S.fieldGroup}>
                    <label style={S.label}>NIP</label>
                    <input
                      style={{
                        ...S.input,
                        ...(focusField === 'nip' ? S.inputFocus : {}),
                      }}
                      value={nip}
                      onChange={(e) => handleNip(e.target.value)}
                      onFocus={() => setFocusField('nip')}
                      onBlur={() => setFocusField('')}
                      placeholder="Masukkan NIP"
                      required
                    />
                  </div>
                )}
                
                <div style={S.fieldGroup}>
                  <label style={S.label}>Password</label>
                  <div style={S.pwWrap}>
                    <input
                      style={{
                        ...S.input,
                        paddingRight: 44,
                        ...(focusField === 'pw' ? S.inputFocus : {}),
                      }}
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setFocusField('pw')}
                      onBlur={() => setFocusField('')}
                      placeholder="Masukkan password"
                      required
                    />
                    <button
                      type="button"
                      style={S.eyeBtn}
                      onClick={() => setShowPw((v) => !v)}
                    >
                      {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                {/* Remember me checkbox */}
                <div style={S.checkboxWrap}>
                  <input
                    type="checkbox"
                    id="rememberMe"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={S.checkbox}
                  />
                  <label htmlFor="rememberMe" style={S.checkboxLabel}>
                    Ingat NIP saya di perangkat ini
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  style={{
                    ...S.btnPrimary,
                    ...(loading ? S.btnDisabled : {}),
                  }}
                >
                  {loading ? (
                    'Memproses...'
                  ) : (
                    <>
                      <LogIn size={18} /> Masuk
                    </>
                  )}
                </button>

                {/* Tombol Daftar Pola - Muncul saat user belum punya pola */}
                {hasBioStatus && !isForcedPassword && !hasPattern && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegisterPattern(true);
                      setError('');
                      setSuccess('');
                    }}
                    style={{
                      ...S.btnSecondary,
                      marginTop: 12,
                    }}
                  >
                    <UserPlus size={16} /> Daftar Pola Login
                  </button>
                )}
              </form>
            )}

            {/* ─── FINGERPRINT MODE ─── */}
            {mode === 'fingerprint' && !isRegisterPattern && (
              <div style={S.fpWrap}>
                {(!savedNip || !hasBioStatus) && (
                  <div style={S.fieldGroup}>
                    <label style={S.label}>NIP</label>
                    <input
                      style={S.input}
                      value={nip}
                      onChange={(e) => handleNip(e.target.value)}
                      placeholder="Masukkan NIP"
                    />
                  </div>
                )}
                <p
                  style={{
                    fontSize: 13,
                    color: '#64748b',
                    margin: '4px 0',
                    textAlign: 'center',
                  }}
                >
                  Tekan tombol lalu sentuhkan jari Anda ke sensor
                </p>
                <button
                  onClick={handleFingerprintLogin}
                  disabled={loading || !nip}
                  style={S.fpBtn(loading || !nip)}
                >
                  <Fingerprint size={40} />
                  <span style={S.fpLabel}>
                    {loading ? 'Memproses...' : 'Sentuh'}
                  </span>
                </button>

                {/* Remember me checkbox */}
                <div style={S.checkboxWrap}>
                  <input
                    type="checkbox"
                    id="rememberMeFp"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    style={S.checkbox}
                  />
                  <label htmlFor="rememberMeFp" style={S.checkboxLabel}>
                    Ingat NIP saya
                  </label>
                </div>
              </div>
            )}

            {/* ─── PATTERN MODE (LOGIN) ─── */}
            {mode === 'pattern' && !isRegisterPattern && (
              <div>
                {(!savedNip || !hasBioStatus) && (
                  <div style={{ ...S.fieldGroup, marginBottom: 16 }}>
                    <label style={S.label}>NIP</label>
                    <input
                      style={S.input}
                      value={nip}
                      onChange={(e) => handleNip(e.target.value)}
                      placeholder="Masukkan NIP"
                    />
                  </div>
                )}
                {loading ? (
                  <p
                    style={{
                      textAlign: 'center',
                      color: '#6366f1',
                      padding: '32px 0',
                    }}
                  >
                    Memproses...
                  </p>
                ) : (
                  <>
                    <PatternLock
                      onComplete={handlePatternLogin}
                      onCancel={() => setMode('password')}
                      isRegister={false}
                    />
                    
                    {/* Remember me checkbox */}
                    <div style={{ ...S.checkboxWrap, justifyContent: 'center', marginTop: 12 }}>
                      <input
                        type="checkbox"
                        id="rememberMePat"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        style={S.checkbox}
                      />
                      <label htmlFor="rememberMePat" style={S.checkboxLabel}>
                        Ingat NIP saya
                      </label>
                    </div>
                    
                    {/* Tombol daftar pola baru */}
                    {hasBioStatus && !isForcedPassword && !hasPattern && (
                      <div style={{ textAlign: 'center', marginTop: 16 }}>
                        <button
                          onClick={() => {
                            setIsRegisterPattern(true);
                            setError('');
                            setSuccess('');
                          }}
                          style={S.footerLink}
                        >
                          <UserPlus size={14} /> Belum punya pola? Daftar di sini
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* ─── REGISTER PATTERN MODE ─── */}
            {isRegisterPattern && (
              <div>
                {(!savedNip || !hasBioStatus) && (
                  <div style={{ ...S.fieldGroup, marginBottom: 16 }}>
                    <label style={S.label}>NIP</label>
                    <input
                      style={S.input}
                      value={nip}
                      onChange={(e) => handleNip(e.target.value)}
                      placeholder="Masukkan NIP"
                    />
                  </div>
                )}
                <div style={{ ...S.fieldGroup, marginBottom: 16 }}>
                  <label style={S.label}>Password (verifikasi)</label>
                  <div style={S.pwWrap}>
                    <input
                      style={{
                        ...S.input,
                        paddingRight: 44,
                        ...(focusField === 'pw' ? S.inputFocus : {}),
                      }}
                      type={showPw ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setFocusField('pw')}
                      onBlur={() => setFocusField('')}
                      placeholder="Masukkan password untuk verifikasi"
                      required
                    />
                    <button
                      type="button"
                      style={S.eyeBtn}
                      onClick={() => setShowPw((v) => !v)}
                    >
                      {showPw ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>
                
                {loading ? (
                  <p
                    style={{
                      textAlign: 'center',
                      color: '#6366f1',
                      padding: '32px 0',
                    }}
                  >
                    Mendaftarkan pola...
                  </p>
                ) : (
                  <PatternLock
                    onComplete={handleRegisterPattern}
                    onCancel={() => {
                      setIsRegisterPattern(false);
                      setPassword('');
                      setError('');
                    }}
                    isRegister={true}
                  />
                )}
              </div>
            )}

            {/* Footer - hanya tampil jika bukan mode register */}
            {!isRegisterPattern && (
              <div style={S.footer}>
                <button
                  onClick={handleReset}
                  disabled={resetLoading}
                  style={S.footerLink}
                >
                  <RefreshCw size={14} />
                  {resetLoading ? 'Menghubungi...' : 'Lupa / Reset Password'}
                </button>
                {resetMsg && <p style={S.resetMsg}>{resetMsg}</p>}

                {/* Tampilkan note hanya jika bioStatus sudah dicek DAN user tidak punya bio */}
                {hasBioStatus && !isForcedPassword && !hasBiometric && !hasPattern && (
                  <p style={S.footerNote}>
                    Aktifkan fingerprint/pola di Profil setelah login.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        <p style={S.pageFooter}>
          © 2025 Rticket ·{' '}
          <a href={WEB} style={{ color: '#94a3b8' }}>
            {WEB}
          </a>
        </p>
      </div>
    </div>
  );
}