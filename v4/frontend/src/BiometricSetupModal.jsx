/**
 * BiometricSetupModal.jsx
 * Modal daftarkan / hapus fingerprint & pola — pure CSS, no Tailwind.
 *
 * Props:
 *   open, onClose, user, token, onUpdated
 */

import { useState, useRef, useCallback } from 'react';

const API  = import.meta.env?.VITE_API_URL || '/api';
const DOTS = [0,1,2,3,4,5,6,7,8];

/* ─── Styles ─── */
const S = {
  overlay: {
    position: 'fixed', inset: 0, zIndex: 1000,
    background: 'rgba(0,0,0,0.45)',
    backdropFilter: 'blur(3px)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
    fontFamily: "'Segoe UI', system-ui, sans-serif",
  },
  modal: {
    background: '#fff', borderRadius: 20,
    boxShadow: '0 12px 48px rgba(0,0,0,0.18)',
    width: '100%', maxWidth: 420, overflow: 'hidden',
  },
  header: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '18px 24px', borderBottom: '1px solid #f3f4f6',
  },
  headerTitle: { margin: 0, fontSize: 16, fontWeight: 700, color: '#1f2937' },
  closeBtn: {
    background: 'none', border: 'none', cursor: 'pointer',
    fontSize: 20, color: '#9ca3af', lineHeight: 1, padding: 2,
  },
  backBtn: {
    background: 'none', border: 'none', cursor: 'pointer',
    fontSize: 20, color: '#6b7280', marginRight: 6, padding: 0, lineHeight: 1,
  },
  body: { padding: '20px 24px 24px' },

  alert: (type) => ({
    padding: '10px 14px', borderRadius: 10, fontSize: 13, marginBottom: 14,
    border: `1.5px solid ${type === 'success' ? '#86efac' : '#fca5a5'}`,
    background: type === 'success' ? '#f0fdf4' : '#fef2f2',
    color: type === 'success' ? '#166534' : '#dc2626',
  }),

  /* card per item */
  itemCard: {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    padding: '14px 16px', borderRadius: 14, border: '1.5px solid #e5e7eb', marginBottom: 10,
  },
  itemLeft: { display: 'flex', alignItems: 'center', gap: 12 },
  iconBox: (active) => ({
    width: 44, height: 44, borderRadius: '50%',
    background: active ? '#eef2ff' : '#f3f4f6',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22,
  }),
  itemTitle: { margin: 0, fontSize: 14, fontWeight: 600, color: '#1f2937' },
  itemSub:   { margin: '2px 0 0', fontSize: 12, color: '#6b7280' },
  btnGroup:  { display: 'flex', gap: 6 },
  btnSmall: (danger) => ({
    padding: '6px 12px', borderRadius: 8, fontSize: 12, fontWeight: 600,
    cursor: 'pointer', border: 'none', transition: 'background .2s',
    background: danger ? '#fef2f2' : '#4f46e5',
    color: danger ? '#dc2626' : '#fff',
  }),
  btnDanger: {
    width: '100%', padding: '11px', borderRadius: 12, border: '1.5px solid #fca5a5',
    background: '#fff', color: '#dc2626', fontWeight: 600, fontSize: 14,
    cursor: 'pointer', marginTop: 4,
  },
  note: { fontSize: 12, color: '#9ca3af', textAlign: 'center', marginTop: 12 },

  /* Fingerprint register */
  fpCenter: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, padding: '8px 0' },
  fpBtn: {
    width: 120, height: 120, borderRadius: '50%',
    background: '#eef2ff', border: '4px solid #c7d2fe',
    display: 'flex', flexDirection: 'column', alignItems: 'center',
    justifyContent: 'center', gap: 6, cursor: 'pointer', fontSize: 48,
    transition: 'all .2s',
  },
  fpLabel: { fontSize: 12, fontWeight: 600, color: '#4f46e5' },
  descText: { fontSize: 13, color: '#6b7280', textAlign: 'center', margin: 0 },

  /* Pattern */
  dotWrap: { display: 'flex', alignItems: 'center', justifyContent: 'center' },
  dot: (active) => ({
    width: 40, height: 40, borderRadius: '50%',
    border: `2px solid ${active ? '#6366f1' : '#d1d5db'}`,
    background: active ? '#6366f1' : '#fff',
    display: 'flex', alignItems: 'center', justifyContent: 'center',
    cursor: 'pointer', transition: 'all .15s', transform: active ? 'scale(1.1)' : 'scale(1)',
    touchAction: 'none',
  }),
  dotInner: { width: 12, height: 12, borderRadius: '50%', background: '#fff' },
  resetPatBtn: {
    padding: '7px 18px', borderRadius: 9, border: '1.5px solid #e5e7eb',
    background: '#fff', cursor: 'pointer', fontSize: 13, color: '#6b7280',
  },
};

/* ─── Mini PatternLock ─── */
function PatternLock({ onComplete }) {
  const [selected, setSelected] = useState([]);
  const [lines,    setLines]    = useState([]);
  const [dragging, setDragging] = useState(false);
  const [mousePos, setMousePos] = useState(null);
  const dotRefs                 = useRef([]);
  const containerRef            = useRef(null);

  const getDotCenter = useCallback((idx) => {
    const el = dotRefs.current[idx];
    if (!el || !containerRef.current) return null;
    const cr = containerRef.current.getBoundingClientRect();
    const dr = el.getBoundingClientRect();
    return { x: dr.left - cr.left + dr.width / 2, y: dr.top - cr.top + dr.height / 2 };
  }, []);

  const addDot = useCallback((idx) => {
    setSelected(prev => {
      if (prev.includes(idx)) return prev;
      const next = [...prev, idx];
      if (prev.length > 0) {
        const from = getDotCenter(prev[prev.length - 1]);
        const to   = getDotCenter(idx);
        if (from && to) setLines(l => [...l, { from, to }]);
      }
      return next;
    });
  }, [getDotCenter]);

  const finalize = () => {
    setDragging(false);
    if (selected.length >= 4) onComplete(selected.join(''));
    else { setSelected([]); setLines([]); }
  };

  const handleTM = (e) => {
    e.preventDefault();
    const t = e.touches[0];
    if (!containerRef.current) return;
    const cr = containerRef.current.getBoundingClientRect();
    setMousePos({ x: t.clientX - cr.left, y: t.clientY - cr.top });
    dotRefs.current.forEach((el, i) => {
      if (!el) return;
      const dr = el.getBoundingClientRect();
      if (t.clientX >= dr.left && t.clientX <= dr.right &&
          t.clientY >= dr.top  && t.clientY <= dr.bottom) addDot(i);
    });
  };

  const lastC = selected.length > 0 ? getDotCenter(selected[selected.length - 1]) : null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
      <p style={{ fontSize: 13, color: '#6b7280', margin: 0 }}>Gambar pola baru (min. 4 titik)</p>
      <div ref={containerRef}
           style={{ position: 'relative', width: 240, height: 240, touchAction: 'none' }}
           onMouseMove={e => { if (!dragging || !containerRef.current) return; const cr = containerRef.current.getBoundingClientRect(); setMousePos({ x: e.clientX - cr.left, y: e.clientY - cr.top }); }}
           onMouseUp={finalize}
           onTouchMove={handleTM} onTouchEnd={finalize}>
        <svg style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}>
          {lines.map((l, i) => (
            <line key={i} x1={l.from.x} y1={l.from.y} x2={l.to.x} y2={l.to.y}
              stroke="#6366f1" strokeWidth="3" strokeLinecap="round"/>
          ))}
          {dragging && lastC && mousePos && (
            <line x1={lastC.x} y1={lastC.y} x2={mousePos.x} y2={mousePos.y}
              stroke="#6366f1" strokeWidth="2" strokeDasharray="5"/>
          )}
        </svg>
        <div style={{
          position: 'absolute', inset: 0,
          display: 'grid', gridTemplateColumns: 'repeat(3,1fr)',
          padding: 20, boxSizing: 'border-box',
        }}>
          {DOTS.map(i => (
            <div key={i} style={S.dotWrap}>
              <div ref={el => dotRefs.current[i] = el}
                   style={S.dot(selected.includes(i))}
                   onMouseDown={() => { setDragging(true); addDot(i); }}
                   onMouseEnter={() => { if (dragging) addDot(i); }}
                   onTouchStart={e => { e.preventDefault(); setDragging(true); addDot(i); }}>
                {selected.includes(i) && <div style={S.dotInner}/>}
              </div>
            </div>
          ))}
        </div>
      </div>
      <button onClick={() => { setSelected([]); setLines([]); }} style={S.resetPatBtn}>
        Reset Pola
      </button>
    </div>
  );
}

/* ─── Main Modal ─── */
export default function BiometricSetupModal({ open, onClose, user, token, onUpdated }) {
  const [view,    setView]    = useState('menu');
  const [msg,     setMsg]     = useState({ text: '', type: 'success' });
  const [loading, setLoading] = useState(false);

  if (!open) return null;

  const post = async (url, body) => {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(body),
    });
    return { ok: r.ok, data: await r.json() };
  };

  const registerFingerprint = async () => {
    setLoading(true); setMsg({ text: '', type: 'success' });
    try {
      if (!window.PublicKeyCredential) throw new Error('Browser tidak mendukung WebAuthn');
      const challenge  = crypto.getRandomValues(new Uint8Array(32));
      const credential = await navigator.credentials.create({
        publicKey: {
          challenge,
          rp:   { name: 'Rticket', id: window.location.hostname },
          user: {
            id: Uint8Array.from(String(user.id), c => c.charCodeAt(0)),
            name: user.nip, displayName: user.name,
          },
          pubKeyCredParams:     [{ type: 'public-key', alg: -7 }],
          authenticatorSelection: { userVerification: 'required' },
          timeout: 60000,
        },
      });
      const credentialId = btoa(String.fromCharCode(...new Uint8Array(credential.rawId)));
      const { ok, data } = await post(`${API}/auth/bio/register`, { credential_id: credentialId });
      if (ok) { setMsg({ text: '✅ Fingerprint berhasil didaftarkan!', type: 'success' }); onUpdated(); }
      else      setMsg({ text: data.message || 'Gagal mendaftarkan fingerprint.', type: 'error' });
    } catch (e) {
      setMsg({ text: e.name === 'NotAllowedError' ? 'Pendaftaran dibatalkan.' : (e.message || 'Gagal.'), type: 'error' });
    } finally { setLoading(false); }
  };

  const registerPattern = async (pattern) => {
    setLoading(true); setMsg({ text: '', type: 'success' });
    try {
      const { ok, data } = await post(`${API}/auth/pattern/register`, { pattern_hash: pattern });
      if (ok) { setMsg({ text: '✅ Pola berhasil didaftarkan!', type: 'success' }); onUpdated(); }
      else      setMsg({ text: data.message || 'Gagal mendaftarkan pola.', type: 'error' });
    } catch { setMsg({ text: 'Koneksi gagal.', type: 'error' }); }
    finally { setLoading(false); }
  };

  const remove = async (type) => {
    if (!confirm(`Hapus ${type === 'all' ? 'semua autentikasi biometrik' : type}?`)) return;
    setLoading(true); setMsg({ text: '', type: 'success' });
    try {
      const { ok, data } = await post(`${API}/auth/bio/remove`, { type });
      if (ok) { setMsg({ text: `✅ ${type} berhasil dihapus.`, type: 'success' }); onUpdated(); }
      else      setMsg({ text: data.message || 'Gagal menghapus.', type: 'error' });
    } catch { setMsg({ text: 'Koneksi gagal.', type: 'error' }); }
    finally { setLoading(false); }
  };

  const goBack = () => { setView('menu'); setMsg({ text: '', type: 'success' }); };

  const titleMap = { menu: 'Keamanan Login', fingerprint: 'Daftar Fingerprint', pattern: 'Daftar Pola Login' };

  return (
    <div style={S.overlay} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div style={S.modal}>

        {/* Header */}
        <div style={S.header}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {view !== 'menu' && (
              <button style={S.backBtn} onClick={goBack}>←</button>
            )}
            <h2 style={S.headerTitle}>{titleMap[view]}</h2>
          </div>
          <button style={S.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div style={S.body}>
          {msg.text && <div style={S.alert(msg.type)}>{msg.text}</div>}

          {/* ── MENU ── */}
          {view === 'menu' && (
            <>
              {/* Fingerprint */}
              <div style={S.itemCard}>
                <div style={S.itemLeft}>
                  <div style={S.iconBox(user.has_biometric)}>👆</div>
                  <div>
                    <p style={S.itemTitle}>Fingerprint</p>
                    <p style={S.itemSub}>{user.has_biometric ? '✅ Sudah didaftarkan' : 'Belum didaftarkan'}</p>
                  </div>
                </div>
                <div style={S.btnGroup}>
                  <button style={S.btnSmall(false)} onClick={() => setView('fingerprint')} disabled={loading}>
                    {user.has_biometric ? 'Ubah' : 'Daftar'}
                  </button>
                  {user.has_biometric && (
                    <button style={S.btnSmall(true)} onClick={() => remove('fingerprint')} disabled={loading}>
                      🗑
                    </button>
                  )}
                </div>
              </div>

              {/* Pattern */}
              <div style={S.itemCard}>
                <div style={S.itemLeft}>
                  <div style={S.iconBox(user.has_pattern)}>⠿</div>
                  <div>
                    <p style={S.itemTitle}>Pola Login</p>
                    <p style={S.itemSub}>{user.has_pattern ? '✅ Sudah didaftarkan' : 'Belum didaftarkan'}</p>
                  </div>
                </div>
                <div style={S.btnGroup}>
                  <button style={S.btnSmall(false)} onClick={() => setView('pattern')} disabled={loading}>
                    {user.has_pattern ? 'Ubah' : 'Daftar'}
                  </button>
                  {user.has_pattern && (
                    <button style={S.btnSmall(true)} onClick={() => remove('pattern')} disabled={loading}>
                      🗑
                    </button>
                  )}
                </div>
              </div>

              {(user.has_biometric || user.has_pattern) && (
                <button style={S.btnDanger} onClick={() => remove('all')} disabled={loading}>
                  🗑 Hapus Semua Autentikasi Biometrik
                </button>
              )}

              <p style={S.note}>Gagal 3× → login wajib menggunakan NIP & password.</p>
            </>
          )}

          {/* ── FINGERPRINT REGISTER ── */}
          {view === 'fingerprint' && (
            <div style={S.fpCenter}>
              <p style={S.descText}>
                Tekan tombol di bawah dan ikuti petunjuk perangkat<br/>untuk mendaftarkan fingerprint Anda.
              </p>
              <button onClick={registerFingerprint} disabled={loading}
                style={{ ...S.fpBtn, opacity: loading ? .6 : 1, cursor: loading ? 'not-allowed' : 'pointer' }}>
                <span>👆</span>
                <span style={S.fpLabel}>{loading ? 'Memproses...' : 'Sentuh'}</span>
              </button>
            </div>
          )}

          {/* ── PATTERN REGISTER ── */}
          {view === 'pattern' && (
            loading
              ? <p style={{ textAlign: 'center', color: '#6366f1', padding: '32px 0' }}>Menyimpan pola...</p>
              : <PatternLock onComplete={registerPattern}/>
          )}
        </div>
      </div>
    </div>
  );
}