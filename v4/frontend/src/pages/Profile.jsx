import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { roleBadge, initials } from '../utils/helpers';
import {
  User, Phone, Mail, Save, Lock, Eye, EyeOff, AlertCircle, CheckCircle,
  Fingerprint, Grid3x3, ShieldCheck, LogOut, LayoutDashboard, Globe,
  Activity, BarChart3, Clock, CheckSquare, X, Trash2
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from 'recharts';

// ─── Stat Card ────────────────────────────────────
function StatCard({ icon: Icon, label, value }) {
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--sep)',
      borderRadius: 16,
      padding: '16px 14px',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
      boxShadow: 'var(--shadow-xs)',
    }}>
      <div style={{
        width: 40, height: 40, borderRadius: 12,
        background: 'var(--fill-1)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={18} style={{ color: 'var(--label-2)' }} />
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--label)', lineHeight: 1 }}>{value}</div>
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--label-2)', textTransform: 'uppercase', letterSpacing: '.4px', marginTop: 3, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {label}
        </div>
      </div>
    </div>
  );
}

// ─── Card ─────────────────────────────────────────
function Card({ children, style }) {
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--sep)',
      borderRadius: 16,
      boxShadow: 'var(--shadow-xs)',
      overflow: 'hidden',
      ...style,
    }}>
      {children}
    </div>
  );
}

// ─── Card Header ──────────────────────────────────
function CardHeader({ icon: Icon, title, badge }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 8,
      padding: '12px 16px',
      borderBottom: '1px solid var(--sep)',
      background: 'var(--fill-1)',
    }}>
      {Icon && <Icon size={14} style={{ color: 'var(--label-2)', flexShrink: 0 }} />}
      <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--label)', flex: 1 }}>{title}</span>
      {badge && (
        <span style={{ fontSize: 10, fontWeight: 600, padding: '2px 8px', background: 'var(--fill-2)', color: 'var(--label-2)', borderRadius: 20 }}>
          {badge}
        </span>
      )}
    </div>
  );
}

/* ── Biometric Setup Modal ───────── */
function BiometricSetupModal({ open, onClose, user, onUpdated }) {
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState({ text: '', type: 'success' });

  const registerFingerprint = async () => {
    if (!window.PublicKeyCredential) {
      setMsg({ text: 'Browser tidak mendukung WebAuthn', type: 'error' }); return;
    }
    setLoading(true);
    try {
      const challenge = crypto.getRandomValues(new Uint8Array(32));
      const credential = await navigator.credentials.create({
        publicKey: {
          challenge, rp: { name: 'Rticket' },
          user: { id: new Uint8Array(16), name: user.email || user.nip, displayName: user.name },
          pubKeyCredParams: [{ alg: -7, type: 'public-key' }], timeout: 60000, attestation: 'none',
        },
      });
      const credentialId = btoa(String.fromCharCode(...new Uint8Array(credential.rawId)));
      const publicKey = btoa(String.fromCharCode(...new Uint8Array(credential.response.getPublicKey())));
      await api.post('/auth/bio/register', { credential_id: credentialId, public_key: publicKey });
      setMsg({ text: 'Fingerprint berhasil didaftarkan!', type: 'success' });
      onUpdated();
    } catch { setMsg({ text: 'Gagal mendaftarkan fingerprint.', type: 'error' }); }
    finally { setLoading(false); }
  };

  const removeBio = async (type) => {
    setLoading(true);
    try {
      await api.post('/auth/bio/remove', { type });
      setMsg({ text: `${type === 'fingerprint' ? 'Fingerprint' : 'Pola'} berhasil dihapus.`, type: 'success' });
      onUpdated();
    } catch { setMsg({ text: 'Gagal menghapus.', type: 'error' }); }
    finally { setLoading(false); }
  };

  if (!open) return null;
  return (
    <div onClick={onClose} style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'flex-end', justifyContent: 'center', zIndex: 9999, padding: 0 }}>
      <div onClick={e => e.stopPropagation()} style={{ background: 'var(--bg-secondary)', width: '100%', maxWidth: 480, borderRadius: '20px 20px 0 0', padding: 24, border: '1px solid var(--sep)' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ fontWeight: 700, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={20} /> Keamanan Biometrik
          </div>
          <button className="btn btn-ghost btn-sm" style={{ borderRadius: '50%', width: 36, height: 36, padding: 0, justifyContent: 'center' }} onClick={onClose}><X size={18} /></button>
        </div>

        {msg.text && (
          <div className={`alert alert-${msg.type === 'success' ? 'success' : 'danger'} mb16`} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {msg.type === 'success' ? <CheckCircle size={16} /> : <AlertCircle size={16} />} {msg.text}
          </div>
        )}

        {/* Fingerprint row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 12, background: 'var(--fill-1)', marginBottom: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: user?.has_biometric ? 'var(--fill-blue)' : 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: user?.has_biometric ? 'var(--ios-blue)' : 'var(--t3)' }}>
              <Fingerprint size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Fingerprint</div>
              <div style={{ fontSize: 12, color: 'var(--label-2)' }}>{user?.has_biometric ? '✅ Terdaftar' : 'Belum terdaftar'}</div>
            </div>
          </div>
          {user?.has_biometric
            ? <button className="btn btn-sm" style={{ background: 'var(--fill-red)', color: 'var(--ios-red)', borderRadius: 20, gap: 4 }} onClick={() => removeBio('fingerprint')} disabled={loading}><Trash2 size={12} /> Hapus</button>
            : <button className="btn btn-primary btn-sm" style={{ borderRadius: 20 }} onClick={registerFingerprint} disabled={loading}><Fingerprint size={13} /> Daftar</button>
          }
        </div>

        {/* Pattern row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: 16, borderRadius: 12, background: 'var(--fill-1)', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 42, height: 42, borderRadius: 12, background: user?.has_pattern ? 'var(--fill-blue)' : 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: user?.has_pattern ? 'var(--ios-blue)' : 'var(--t3)' }}>
              <Grid3x3 size={20} />
            </div>
            <div>
              <div style={{ fontWeight: 600, fontSize: 14 }}>Pola Login</div>
              <div style={{ fontSize: 12, color: 'var(--label-2)' }}>{user?.has_pattern ? '✅ Terdaftar' : 'Belum terdaftar'}</div>
            </div>
          </div>
          {user?.has_pattern
            ? <button className="btn btn-sm" style={{ background: 'var(--fill-red)', color: 'var(--ios-red)', borderRadius: 20, gap: 4 }} onClick={() => removeBio('pattern')} disabled={loading}><Trash2 size={12} /> Hapus</button>
            : <button className="btn btn-sm" style={{ background: 'var(--fill-2)', color: 'var(--label)', borderRadius: 20 }} disabled>Daftar via Login</button>
          }
        </div>

        <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center', borderRadius: 12, height: 46 }} onClick={onClose}>Tutup</button>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════
   MAIN PROFILE PAGE
══════════════════════════════════════════════════ */
export default function ProfilePage() {
  const { user, fetchMe, logout } = useAuth();
  const [tab, setTab] = useState('info');
  const [formInfo, setFormInfo] = useState({ name: user?.name || '', email: user?.email || '', no_wa: user?.no_wa || '' });
  const [formPw, setFormPw] = useState({ cur: '', newPw: '', con: '' });
  const [showPw, setShowPw] = useState({ cur: false, new: false, con: false });
  const [loadingInfo, setLoadingInfo] = useState(false);
  const [loadingPw, setLoadingPw] = useState(false);
  const [errorInfo, setErrorInfo] = useState('');
  const [errorPw, setErrorPw] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditLoading, setAuditLoading] = useState(false);
  const [behavior, setBehavior] = useState(null);
  const [behaviorLoading, setBehaviorLoading] = useState(false);

  useEffect(() => {
    if (user) setFormInfo({ name: user.name || '', email: user.email || '', no_wa: user.no_wa || '' });
  }, [user]);

  useEffect(() => {
    if (tab === 'audit') fetchAudit();
    if (tab === 'behavior') fetchBehavior();
  }, [tab]);

  const fetchAudit = async () => {
    setAuditLoading(true);
    try { const res = await api.get('/auth/profile/audit'); setAuditLogs(res.data); }
    catch (e) { console.error(e); }
    finally { setAuditLoading(false); }
  };

  const fetchBehavior = async () => {
    setBehaviorLoading(true);
    try { const res = await api.get('/auth/profile/behavior'); setBehavior(res.data); }
    catch (e) { console.error(e); }
    finally { setBehaviorLoading(false); }
  };

  const handleSaveInfo = async (e) => {
    e.preventDefault(); setLoadingInfo(true); setErrorInfo('');
    try {
      await api.put('/auth/profile', formInfo);
      toast.success('Profil berhasil diperbarui!');
      localStorage.setItem('user', JSON.stringify({ ...user, ...formInfo }));
      if (fetchMe) fetchMe();
    } catch (ex) { setErrorInfo(ex.response?.data?.message || 'Koneksi gagal'); }
    finally { setLoadingInfo(false); }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (formPw.newPw !== formPw.con) return setErrorPw('Password baru tidak cocok');
    if (formPw.newPw.length < 6) return setErrorPw('Minimal 6 karakter');
    setLoadingPw(true); setErrorPw('');
    try {
      await api.put('/auth/profile', { current_password: formPw.cur, new_password: formPw.newPw });
      toast.success('Password berhasil diubah!');
      setFormPw({ cur: '', newPw: '', con: '' });
    } catch (ex) { setErrorPw(ex.response?.data?.message || 'Koneksi gagal'); }
    finally { setLoadingPw(false); }
  };

  const handleLogout = () => {
    if (logout) logout();
    else { localStorage.removeItem('token'); localStorage.removeItem('user'); }
    window.location.href = '/login';
  };

  const rb = roleBadge(user?.role);
  const uname = user?.name || '-';

  const behaviorData = behavior ? [
    { name: 'Tiket Dibuat', total: behavior.ticketsCreated },
    { name: 'Tiket Selesai', total: behavior.ticketsSolved },
    { name: 'Maint.', total: behavior.maintDone },
    { name: 'Task', total: behavior.tasksCompleted },
  ] : [];

  const TABS = [
    { key: 'info',     label: 'Info',      icon: User },
    { key: 'password', label: 'Password',  icon: Lock },
    { key: 'security', label: 'Keamanan',  icon: ShieldCheck },
    { key: 'audit',    label: 'Aktivitas', icon: Activity },
    { key: 'behavior', label: 'Statistik', icon: BarChart3 },
  ];

  return (
    <div style={{ paddingBottom: 88 /* space for sticky bottom tab */ }}>

      {/* ── HERO CARD ─────────────────────────── */}
      <div style={{ margin: '0 0 16px', padding: '20px 16px 16px' }}>
        <Card style={{ padding: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            {/* Avatar */}
            <div style={{
              width: 64, height: 64, borderRadius: '50%', flexShrink: 0,
              background: 'var(--fill-2)', border: '2px solid var(--sep)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1.4rem', fontWeight: 800, color: 'var(--label)',
            }}>
              {initials(user?.name)}
            </div>
            {/* Info */}
            <div style={{ minWidth: 0, flex: 1 }}>
              <div style={{ fontWeight: 700, fontSize: '1.15rem', color: 'var(--label)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{uname}</div>
              <div style={{ fontSize: 12, color: 'var(--label-2)', marginTop: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>NIP: {user?.nip || '-'}</div>
              <div style={{ marginTop: 6 }}><span className={`badge ${rb.cls}`}>{rb.label}</span></div>
            </div>
            {/* Logout shortcut */}
            <button
              onClick={handleLogout}
              style={{ flexShrink: 0, width: 40, height: 40, borderRadius: '50%', background: 'var(--fill-red)', color: 'var(--ios-red)', border: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer' }}
              title="Keluar"
            >
              <LogOut size={16} />
            </button>
          </div>

          {/* Quick action buttons */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 16 }}>
            <button className="btn" style={{ justifyContent: 'center', gap: 8, background: 'var(--fill-blue)', color: 'var(--ios-blue)', borderRadius: 12, height: 44, fontWeight: 600, fontSize: 13, border: 'none' }} onClick={() => window.location.href = '/dashboard'}>
              <LayoutDashboard size={16} /> Dashboard
            </button>
            <button className="btn" style={{ justifyContent: 'center', gap: 8, background: 'var(--fill-green)', color: 'var(--ios-green)', borderRadius: 12, height: 44, fontWeight: 600, fontSize: 13, border: 'none' }} onClick={() => window.open('https://amynt.my.id', '_blank')}>
              <Globe size={16} /> Website
            </button>
          </div>
        </Card>
      </div>

      {/* ── TAB CONTENT ───────────────────────── */}
      <div style={{ padding: '0 16px' }}>

        {/* Info Akun */}
        {tab === 'info' && (
          <Card className="fade-up">
            <CardHeader icon={User} title="Informasi Pribadi" />
            <div style={{ padding: 16 }}>
              {errorInfo && <div className="alert alert-danger mb12" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><AlertCircle size={15} /> {errorInfo}</div>}
              <form onSubmit={handleSaveInfo}>
                {/* NIP readonly */}
                <div className="form-group">
                  <label className="form-lbl">NIP</label>
                  <input className="form-ctrl" value={user?.nip || ''} disabled style={{ opacity: 0.5, background: 'var(--fill-1)', height: 46 }} />
                </div>
                {/* Name */}
                <div className="form-group">
                  <label className="form-lbl">Nama Lengkap <span className="req">*</span></label>
                  <div className="inp-ico">
                    <span className="ico-l"><User size={14} /></span>
                    <input className="form-ctrl" style={{ height: 46 }} value={formInfo.name} onChange={e => setFormInfo(f => ({ ...f, name: e.target.value }))} required />
                  </div>
                </div>
                {/* Email */}
                <div className="form-group">
                  <label className="form-lbl">Email</label>
                  <div className="inp-ico">
                    <span className="ico-l"><Mail size={14} /></span>
                    <input type="email" className="form-ctrl" style={{ height: 46 }} value={formInfo.email} onChange={e => setFormInfo(f => ({ ...f, email: e.target.value }))} />
                  </div>
                </div>
                {/* WhatsApp */}
                <div className="form-group">
                  <label className="form-lbl">No. WhatsApp</label>
                  <div className="inp-ico">
                    <span className="ico-l"><Phone size={14} /></span>
                    <input className="form-ctrl" style={{ height: 46 }} value={formInfo.no_wa} onChange={e => setFormInfo(f => ({ ...f, no_wa: e.target.value }))} placeholder="628xxx" />
                  </div>
                  <div className="form-hint">Dipakai untuk tombol Chat WA di tiket</div>
                </div>
                <div className="divider" style={{ margin: '16px 0' }} />
                <button type="submit" className="btn btn-primary" disabled={loadingInfo} style={{ width: '100%', justifyContent: 'center', gap: 8, height: 48, borderRadius: 12, fontWeight: 700, fontSize: 15 }}>
                  {loadingInfo ? <span className="spinner spinner-sm" /> : <Save size={16} />} Simpan Perubahan
                </button>
              </form>
            </div>
          </Card>
        )}

        {/* Password */}
        {tab === 'password' && (
          <Card className="fade-up">
            <CardHeader icon={Lock} title="Ubah Kata Sandi" />
            <div style={{ padding: 16 }}>
              {errorPw && <div className="alert alert-danger mb12" style={{ display: 'flex', gap: 8, alignItems: 'center' }}><AlertCircle size={15} /> {errorPw}</div>}
              <form onSubmit={handleChangePassword}>
                {[
                  { label: 'Password Saat Ini', key: 'cur', show: showPw.cur, toggle: () => setShowPw(s => ({ ...s, cur: !s.cur })), val: formPw.cur, onChange: e => setFormPw(f => ({ ...f, cur: e.target.value })) },
                  { label: 'Password Baru', key: 'newPw', show: showPw.new, toggle: () => setShowPw(s => ({ ...s, new: !s.new })), val: formPw.newPw, onChange: e => setFormPw(f => ({ ...f, newPw: e.target.value })) },
                  { label: 'Konfirmasi Password Baru', key: 'con', show: showPw.con, toggle: () => setShowPw(s => ({ ...s, con: !s.con })), val: formPw.con, onChange: e => setFormPw(f => ({ ...f, con: e.target.value })) },
                ].map(f => (
                  <div className="form-group" key={f.key}>
                    <label className="form-lbl">{f.label}</label>
                    <div className="inp-ico">
                      <span className="ico-l"><Lock size={14} /></span>
                      <input type={f.show ? 'text' : 'password'} className="form-ctrl" style={{ height: 46 }} value={f.val} onChange={f.onChange} placeholder="••••••••" />
                      <span className="ico-r" onClick={f.toggle} style={{ cursor: 'pointer' }}>
                        {f.show ? <EyeOff size={14} /> : <Eye size={14} />}
                      </span>
                    </div>
                  </div>
                ))}
                <div className="divider" style={{ margin: '16px 0' }} />
                <button type="submit" className="btn btn-primary" disabled={loadingPw} style={{ width: '100%', justifyContent: 'center', gap: 8, height: 48, borderRadius: 12, fontWeight: 700, fontSize: 15 }}>
                  {loadingPw ? <span className="spinner spinner-sm" /> : <Lock size={16} />} Ubah Password
                </button>
              </form>
              <div style={{ marginTop: 16, padding: 14, borderRadius: 12, background: 'var(--fill-1)', textAlign: 'center' }}>
                <div style={{ fontSize: 12, color: 'var(--label-2)', marginBottom: 8 }}>Lupa password lama?</div>
                <a
                  href={`https://wa.me/6281398847647?text=${encodeURIComponent('Halo Admin, saya ingin reset password Rticket saya.')}`}
                  target="_blank" rel="noreferrer"
                  className="btn btn-sm btn-ghost"
                  style={{ gap: 6, color: 'var(--ios-blue)', borderRadius: 20 }}
                >
                  <Phone size={13} /> Hubungi Admin via WhatsApp
                </a>
              </div>
            </div>
          </Card>
        )}

        {/* Keamanan */}
        {tab === 'security' && (
          <Card className="fade-up">
            <CardHeader icon={ShieldCheck} title="Autentikasi Biometrik & Pola" />
            <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {[
                { key: 'bio', icon: Fingerprint, label: 'Fingerprint', desc: user?.has_biometric ? '✅ Sudah terdaftar' : 'Belum terdaftar', active: user?.has_biometric },
                { key: 'pat', icon: Grid3x3, label: 'Pola Login', desc: user?.has_pattern ? '✅ Sudah terdaftar' : 'Belum terdaftar', active: user?.has_pattern },
              ].map(row => (
                <div key={row.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px', borderRadius: 14, background: 'var(--fill-1)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ width: 46, height: 46, borderRadius: 12, background: row.active ? 'var(--fill-blue)' : 'var(--bg-secondary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: row.active ? 'var(--ios-blue)' : 'var(--t3)' }}>
                      <row.icon size={22} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: 14 }}>{row.label}</div>
                      <div style={{ fontSize: 12, color: 'var(--label-2)', marginTop: 2 }}>{row.desc}</div>
                    </div>
                  </div>
                  <button
                    className={`btn btn-sm ${row.active ? 'btn-ghost' : 'btn-primary'}`}
                    style={{ borderRadius: 20, minWidth: 68 }}
                    onClick={() => setModalOpen(true)}
                  >
                    {row.active ? 'Kelola' : 'Daftar'}
                  </button>
                </div>
              ))}
              <p style={{ fontSize: 12, color: 'var(--label-3)', textAlign: 'center', margin: '4px 0 0' }}>
                Jika gagal 3× berturut-turut, sistem akan meminta login manual.
              </p>
            </div>
          </Card>
        )}

        {/* Audit / Aktivitas */}
        {tab === 'audit' && (
          <Card className="fade-up">
            <CardHeader icon={Activity} title="Riwayat Aktivitas" badge={auditLogs.length ? `${auditLogs.length} log` : undefined} />
            <div>
              {auditLoading ? (
                <div style={{ padding: 40, textAlign: 'center' }}><span className="spinner" /></div>
              ) : auditLogs.length === 0 ? (
                <div style={{ padding: 40, textAlign: 'center', color: 'var(--label-3)', fontSize: 14 }}>Belum ada aktivitas tercatat.</div>
              ) : (
                <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
                  {auditLogs.map((log, i) => {
                    const colorMap = { ticket: { bg: 'var(--fill-blue)', cl: 'var(--ios-blue)' }, maintenance: { bg: 'var(--fill-purple)', cl: 'var(--ios-purple)' }, project: { bg: 'var(--fill-orange)', cl: 'var(--ios-orange)' } };
                    const c = colorMap[log.source] || colorMap.project;
                    const IconC = log.source === 'ticket' ? CheckSquare : log.source === 'maintenance' ? Clock : Activity;
                    return (
                      <li key={i} style={{ padding: '12px 16px', borderBottom: i < auditLogs.length - 1 ? '1px solid var(--sep)' : 'none', display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                        <div style={{ width: 34, height: 34, borderRadius: '50%', flexShrink: 0, background: c.bg, color: c.cl, display: 'flex', alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
                          <IconC size={15} />
                        </div>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ fontSize: 13, color: 'var(--label)', lineHeight: 1.5, wordBreak: 'break-word' }}>{log.detail}</div>
                          <div style={{ fontSize: 11, color: 'var(--label-3)', marginTop: 4, display: 'flex', gap: 6 }}>
                            <span>{new Date(log.created_at).toLocaleString('id-ID')}</span>
                            <span>·</span>
                            <span style={{ textTransform: 'uppercase', fontWeight: 600, color: c.cl }}>{log.source}</span>
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>
        )}

        {/* Behavior / Statistik */}
        {tab === 'behavior' && (
          <div className="fade-up">
            {behaviorLoading ? (
              <div style={{ padding: 60, textAlign: 'center' }}><span className="spinner" /></div>
            ) : (
              <>
                {/* Stat cards — 2 columns on mobile */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, marginBottom: 16 }}>
                  <StatCard icon={CheckSquare} label="Tiket Dibuat" value={behavior?.ticketsCreated || 0} />
                  <StatCard icon={CheckCircle} label="Tiket Selesai" value={behavior?.ticketsSolved || 0} />
                  <StatCard icon={Clock} label="Maint. Selesai" value={behavior?.maintDone || 0} />
                  <StatCard icon={Activity} label="Task Selesai" value={behavior?.tasksCompleted || 0} />
                </div>

                {/* Bar chart */}
                <Card>
                  <CardHeader icon={BarChart3} title="Grafik Kinerja" />
                  <div style={{ padding: 16, height: 240 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={behaviorData} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--sep)" />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--label-2)' }} dy={8} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'var(--label-2)' }} />
                        <Tooltip
                          cursor={{ fill: 'var(--fill-1)' }}
                          contentStyle={{ borderRadius: 12, border: '1px solid var(--sep)', background: 'var(--bg-primary)', color: 'var(--label)', fontSize: 12 }}
                        />
                        <Bar dataKey="total" fill="var(--ios-blue)" radius={[6, 6, 0, 0]} maxBarSize={48} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </Card>
              </>
            )}
          </div>
        )}
      </div>

      {/* ── STICKY BOTTOM TAB BAR ─────────────── */}
      <nav style={{
        position: 'fixed', bottom: 0, left: 0, right: 0,
        background: 'var(--bg-secondary)',
        borderTop: '1px solid var(--sep)',
        display: 'flex',
        zIndex: 100,
        paddingBottom: 'env(safe-area-inset-bottom)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}>
        {TABS.map(t => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              flex: 1, border: 'none', background: 'transparent', cursor: 'pointer',
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              padding: '10px 4px',
              gap: 4,
              color: tab === t.key ? 'var(--ios-blue)' : 'var(--label-3)',
              transition: 'color .15s',
            }}
          >
            <t.icon size={tab === t.key ? 22 : 20} strokeWidth={tab === t.key ? 2.5 : 1.8} />
            <span style={{ fontSize: 10, fontWeight: tab === t.key ? 700 : 500, letterSpacing: '.2px' }}>{t.label}</span>
          </button>
        ))}
      </nav>

      {/* Biometric Modal */}
      <BiometricSetupModal open={modalOpen} onClose={() => setModalOpen(false)} user={user} onUpdated={() => { if (fetchMe) fetchMe(); }} />
    </div>
  );
}