import { useState } from 'react';
import { Key, Eye, EyeOff, AlertCircle, CheckCircle, ArrowLeft, ShieldCheck } from 'lucide-react';

const API = import.meta.env?.VITE_API_URL || '/api';
const WEB = 'https://amynt.my.id';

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
  label: {
    display: 'block',
    fontSize: 12,
    fontWeight: 600,
    color: '#334155',
    marginBottom: 6,
  },
  input: {
    width: '100%',
    padding: '11px 44px 11px 14px',
    border: '1.5px solid #e2e8f0',
    borderRadius: 12,
    fontSize: 14,
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color .2s',
    background: '#fff',
  },
  inputFocus: { borderColor: '#6366f1', boxShadow: '0 0 0 3px rgba(99,102,241,0.1)' },
  pwWrap: { position: 'relative', marginBottom: 16 },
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
  btn: {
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
  alert: (type) => ({
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '10px 14px',
    borderRadius: 12,
    fontSize: 13,
    marginBottom: 16,
    border: `1.5px solid ${type === 'error' ? '#fca5a5' : '#86efac'}`,
    background: type === 'error' ? '#fef2f2' : '#f0fdf4',
    color: type === 'error' ? '#dc2626' : '#166534',
  }),
  successBox: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: 14,
    padding: '8px 0',
  },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: '50%',
    background: '#f0fdf4',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: '#10b981',
  },
  successMsg: { fontSize: 15, fontWeight: 600, color: '#166534', textAlign: 'center' },
  btnLogin: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    width: '100%',
    padding: '13px',
    borderRadius: 12,
    background: '#2563eb',
    color: '#fff',
    fontWeight: 700,
    fontSize: 15,
    textAlign: 'center',
    textDecoration: 'none',
    boxSizing: 'border-box',
  },
  tokenError: {
    padding: '12px 14px',
    borderRadius: 12,
    fontSize: 13,
    marginBottom: 16,
    background: '#fffbeb',
    border: '1.5px solid #fcd34d',
    color: '#92400e',
    display: 'flex',
    alignItems: 'center',
    gap: 8,
  },
  pageFooter: {
    textAlign: 'center',
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 16,
  },
};

export default function ResetPasswordPage() {
  const token   = new URLSearchParams(window.location.search).get('token') || '';
  const [pw,    setPw]    = useState('');
  const [pw2,   setPw2]   = useState('');
  const [show1, setShow1] = useState(false);
  const [show2, setShow2] = useState(false);
  const [loading, setLoading] = useState(false);
  const [result,  setResult]  = useState(null);
  const [focus,   setFocus]   = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (pw !== pw2)     return setResult({ ok: false, message: 'Password tidak cocok.' });
    if (pw.length < 6)  return setResult({ ok: false, message: 'Password minimal 6 karakter.' });
    if (!token)          return setResult({ ok: false, message: 'Token tidak ditemukan di URL.' });

    setLoading(true); setResult(null);
    try {
      const r    = await fetch(`${API}/auth/reset-confirm`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, new_password: pw }),
      });
      const data = await r.json();
      setResult({ ok: r.ok, message: data.message });
    } catch { setResult({ ok: false, message: 'Koneksi gagal. Coba lagi.' }); }
    finally { setLoading(false); }
  };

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
            <p style={S.subTitle}>Reset Password</p>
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
            {!token && (
              <div style={S.tokenError}>
                <AlertCircle size={18} />
                Token tidak valid. Gunakan link yang dikirim admin via WhatsApp.
              </div>
            )}

            {result && !result.ok && (
              <div style={S.alert('error')}>
                <AlertCircle size={18} /> {result.message}
              </div>
            )}

            {result?.ok ? (
              <div style={S.successBox}>
                <div style={S.successIcon}>
                  <CheckCircle size={36} />
                </div>
                <p style={S.successMsg}>{result.message}</p>
                <a href="/login" style={S.btnLogin}>
                  <ArrowLeft size={18} /> Kembali ke Login
                </a>
              </div>
            ) : (
              <form onSubmit={handleSubmit}>
                <label style={S.label}>Password Baru</label>
                <div style={S.pwWrap}>
                  <input
                    type={show1 ? 'text' : 'password'} value={pw}
                    onChange={e => setPw(e.target.value)}
                    onFocus={() => setFocus('pw1')} onBlur={() => setFocus('')}
                    style={{ ...S.input, ...(focus === 'pw1' ? S.inputFocus : {}) }}
                    placeholder="Minimal 6 karakter" required/>
                  <button type="button" style={S.eyeBtn} onClick={() => setShow1(v => !v)}>
                    {show1 ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <label style={S.label}>Konfirmasi Password</label>
                <div style={S.pwWrap}>
                  <input
                    type={show2 ? 'text' : 'password'} value={pw2}
                    onChange={e => setPw2(e.target.value)}
                    onFocus={() => setFocus('pw2')} onBlur={() => setFocus('')}
                    style={{ ...S.input, ...(focus === 'pw2' ? S.inputFocus : {}) }}
                    placeholder="Ulangi password baru" required/>
                  <button type="button" style={S.eyeBtn} onClick={() => setShow2(v => !v)}>
                    {show2 ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>

                <button type="submit" disabled={loading || !token}
                  style={{ ...S.btn, ...(loading || !token ? S.btnDisabled : {}) }}>
                  {loading ? (
                    'Memproses...'
                  ) : (
                    <>
                      <ShieldCheck size={18} /> Simpan Password Baru
                    </>
                  )}
                </button>
              </form>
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