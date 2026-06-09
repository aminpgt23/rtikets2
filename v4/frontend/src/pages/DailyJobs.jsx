import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Plus, Search, Download, BarChart2, Settings, X, Send,
  ChevronRight, CheckCircle2, Circle, Users, Eye, Edit2, Trash2,
  Check, ArrowUpRight, MessageSquare, Paperclip, RefreshCw, Layers,
  Award, Calendar, Zap, Shield, ChevronLeft, Tag, FileText, Upload,
  Activity, Hash, Inbox, Filter, Sunrise, Sun, Moon, Clock, AlertTriangle, MapPin,
  Building2, Monitor, Cog, Users2, Wrench, Factory, BarChart3, Globe, Microscope, ShieldCheck, Target,
} from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { ago, fmtDateShort } from '../utils/helpers';
import toast from 'react-hot-toast';
import '../DailyJobs.css';

/* ═══════════════ CONSTANTS ════════════════════════════════ */

const STATUS_CFG = {
  draft:     { label: 'Draft',     badge: 'dj-badge-draft',     dot: '#9ca3af' },
  submitted: { label: 'Submitted', badge: 'dj-badge-submitted', dot: '#0284c7' },
  reviewed:  { label: 'Reviewed',  badge: 'dj-badge-reviewed',  dot: '#d97706' },
  approved:  { label: 'Approved',  badge: 'dj-badge-approved',  dot: '#059669' },
  rejected:  { label: 'Rejected',  badge: 'dj-badge-rejected',  dot: '#dc2626' },
};

const PRI_CFG = {
  critical: { label: 'Critical', badge: 'dj-badge-critical' },
  high:     { label: 'High',     badge: 'dj-badge-high' },
  medium:   { label: 'Medium',   badge: 'dj-badge-medium' },
  low:      { label: 'Low',      badge: 'dj-badge-low' },
};

const SHIFT_CFG = {
  pagi:  { label: 'Pagi',  icon: <Sunrise size={14} /> },
  siang: { label: 'Siang', icon: <Sun size={14} /> },
  malam: { label: 'Malam', icon: <Moon size={14} /> },
  full:  { label: 'Full',  icon: <Clock size={14} /> },
  'Non Shift': { label: 'Non Shift', icon: <Clock size={14} /> },
};

const DEPT_ICON_MAP = {
  '🏢': <Building2 size={18} />,
  '💻': <Monitor size={18} />,
  '⚙️': <Cog size={18} />,
  '👥': <Users2 size={18} />,
  '🔧': <Wrench size={18} />,
  '✅': <CheckCircle2 size={18} />,
  '🏭': <Factory size={18} />,
  '📊': <BarChart3 size={18} />,
  '🌐': <Globe size={18} />,
  '🔬': <Microscope size={18} />,
  '🛡️': <ShieldCheck size={18} />,
  '🎯': <Target size={18} />,
  // fallback untuk key string lain
};

const DEPT_ICON_OPTIONS = Object.entries(DEPT_ICON_MAP).map(([key, icon]) => ({ key, icon }));

function DeptIcon({ iconKey, size = 18 }) {
  if (!iconKey) return null;
  return DEPT_ICON_MAP[iconKey] || <span style={{ fontSize: size }}>{iconKey}</span>;
}


const DJ_ROLES = [
  { value: 'admin',           label: 'Admin',           desc: 'Akses penuh semua dept' },
  { value: 'priority_access', label: 'Priority Access', desc: 'Lihat semua dept (read)' },
  { value: 'supervisor',      label: 'Supervisor',      desc: 'Review & approve di dept' },
  { value: 'staff',           label: 'Staff',           desc: 'Kelola job sendiri' },
  { value: 'viewer',          label: 'Viewer',          desc: 'Baca saja' },
];

const MONTHS = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'];

/* ═══════════════ HELPERS ═════════════════════════════════ */

function avColor(str = '') {
  const palette = [
    '#0284c7','#059669','#d97706','#7c3aed',
    '#dc2626','#6366f1','#06b6d4','#d946ef',
  ];
  let h = 0;
  for (const c of str) h = (h * 31 + c.charCodeAt(0)) & 0xffffff;
  return palette[Math.abs(h) % palette.length];
}

function initials(name = '') {
  return name.split(' ').slice(0, 2).map(w => w[0]?.toUpperCase() || '').join('');
}

function Av({ name = '', size = 'md', className = '' }) {
  const sz = { sm: 'dj-avatar-sm', md: 'dj-avatar-md', lg: 'dj-avatar-lg' }[size] || size;
  return (
    <div
      className={`dj-avatar ${sz} ${className}`}
      style={{ backgroundColor: avColor(name) }}
    >
      {initials(name)}
    </div>
  );
}

function StatusBadge({ status }) {
  const cfg = STATUS_CFG[status] || STATUS_CFG.draft;
  return (
    <span className={`dj-badge ${cfg.badge}`}>
      <span className="dj-badge-dot" style={{ backgroundColor: cfg.dot }} />
      {cfg.label}
    </span>
  );
}

function PriBadge({ priority }) {
  const cfg = PRI_CFG[priority] || PRI_CFG.medium;
  return <span className={`dj-badge ${cfg.badge}`}>{cfg.label}</span>;
}

function useMediaQuery(q) {
  const [m, setM] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const mm = window.matchMedia(q);
    const fn = () => setM(mm.matches);
    mm.addEventListener('change', fn);
    return () => mm.removeEventListener('change', fn);
  }, [q]);
  return m;
}

/* ═══════════════ SHARED CSS STRINGS ═══════════════════════ */
const ctrl   = 'dj-input';
const ctrlSm = 'dj-input dj-input-sm';
const btnP   = 'dj-btn dj-btn-primary';
const btnS   = 'dj-btn dj-btn-secondary';
const btnG   = 'dj-btn dj-btn-ghost';
const card   = 'dj-card';
const lbl    = 'dj-text-11 dj-font-semibold dj-text-secondary dj-mb-1 dj-block';

/* ═══════════════ SPARKBAR ════════════════════════════════ */
function SparkBar({ value, max, color, height = '0.375rem' }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="dj-sparkbar" style={{ height }}>
      <div className="dj-sparkbar-fill" style={{ width: `${pct}%`, backgroundColor: color || undefined }} />
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   JOB FORM MODAL
═══════════════════════════════════════════════════════════ */
function JobFormModal({ jobInit, depts, onClose, onSave }) {
  const isNew = !jobInit?.id;
  const [form, setForm] = useState({
    dept_id:     jobInit?.dept_id     || depts[0]?.id || '',
    job_date:    jobInit?.job_date    || new Date().toISOString().slice(0, 10),
    title:       jobInit?.title       || '',
    description: jobInit?.description || '',
    shift:       jobInit?.shift       || 'full',
    priority:    jobInit?.priority    || 'medium',
    category:    jobInit?.category    || '',
    location:    jobInit?.location    || '',
    start_time:  jobInit?.start_time  || '',
    end_time:    jobInit?.end_time    || '',
    estimated_h: jobInit?.estimated_h || '',
    manpower:    jobInit?.manpower    || 1,
    equipment:   jobInit?.equipment   || '',
  });
  const [items, setItems] = useState(jobInit?.items?.map(i => i.description) || ['']);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));

  const save = async () => {
    if (!form.dept_id || !form.job_date || !form.title.trim()) {
      toast.error('Dept, tanggal, dan judul wajib diisi'); return;
    }
    setSaving(true);
    try {
      const payload = {
        ...form,
        estimated_h: form.estimated_h || null,
        items: items.filter(Boolean).map((desc, i) => ({ description: desc, seq: i + 1 })),
      };
      if (isNew) await api.post('/daily-jobs', payload);
      else       await api.put(`/daily-jobs/${jobInit.id}`, payload);
      toast.success(isNew ? 'Job dibuat!' : 'Job diperbarui');
      onSave();
    } catch (e) { toast.error(e.response?.data?.message || 'Gagal menyimpan'); }
    finally { setSaving(false); }
  };

  return (
    <div className="dj-modal-backdrop" onClick={onClose} data-testid="job-form-modal">
      <div className="dj-modal" onClick={e => e.stopPropagation()}>
        <div className="dj-modal-header">
          <div>
            <div className="dj-text-base dj-font-extrabold dj-tracking-tight">
              {isNew ? 'Buat Daily Job' : 'Edit Job'}
            </div>
            <div className="dj-text-xs dj-text-secondary dj-mt-1">
              {isNew ? 'Catat pekerjaan harian per departemen' : `Mengedit: ${jobInit?.title}`}
            </div>
          </div>
          <button onClick={onClose} className="dj-btn dj-btn-ghost dj-w-8 dj-h-8" data-testid="form-close-btn">
            <X size={14} />
          </button>
        </div>

        <div className="dj-modal-body">
          <div className="dj-grid dj-grid-cols-2 dj-gap-3">
            <div>
              <label className={lbl}>Departemen *</label>
              <select className={ctrl} value={form.dept_id} onChange={e => set('dept_id', +e.target.value)} data-testid="form-dept">
                <option value="">Pilih dept…</option>
                {depts.map(d => <option key={d.id} value={d.id}>{d.icon} {d.name}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Tanggal *</label>
              <input type="date" className={ctrl} value={form.job_date} onChange={e => set('job_date', e.target.value)} data-testid="form-date" />
            </div>
          </div>

          <div className="dj-mt-3">
            <label className={lbl}>Judul Pekerjaan *</label>
            <input className={ctrl} value={form.title} onChange={e => set('title', e.target.value)} placeholder="Nama/judul pekerjaan…" autoFocus={isNew} data-testid="form-title" />
          </div>

          <div className="dj-mt-3">
            <label className={lbl}>Deskripsi</label>
            <textarea className={ctrl} rows={2} value={form.description} onChange={e => set('description', e.target.value)} placeholder="Detail pekerjaan…" />
          </div>

          <div className="dj-grid dj-grid-cols-3 dj-gap-3 dj-mt-3">
            <div>
              <label className={lbl}>Shift</label>
              <select className={ctrl} value={form.shift} onChange={e => set('shift', e.target.value)}>
                {Object.entries(SHIFT_CFG).map(([v, c]) => <option key={v} value={v}>{c.ico} {c.label}</option>)}
              </select>
            </div>
            <div>
              <label className={lbl}>Prioritas</label>
              <select className={ctrl} value={form.priority} onChange={e => set('priority', e.target.value)}>
                <option value="critical">🔴 Critical</option>
                <option value="high">🟠 High</option>
                <option value="medium">🟡 Medium</option>
                <option value="low">🟢 Low</option>
              </select>
            </div>
            <div>
              <label className={lbl}>Manpower</label>
              <input type="number" className={ctrl} value={form.manpower} onChange={e => set('manpower', +e.target.value)} min={1} max={99} />
            </div>
          </div>

          <div className="dj-grid dj-grid-cols-2 dj-gap-3 dj-mt-3">
            <div>
              <label className={lbl}>Kategori</label>
              <input className={ctrl} value={form.category} onChange={e => set('category', e.target.value)} placeholder="Misal: Maintenance, Patrol…" />
            </div>
            <div>
              <label className={lbl}>Lokasi</label>
              <input className={ctrl} value={form.location} onChange={e => set('location', e.target.value)} placeholder="Area/lokasi pekerjaan" />
            </div>
          </div>

          <div className="dj-grid dj-grid-cols-3 dj-gap-3 dj-mt-3">
            <div>
              <label className={lbl}>Rencana Mulai</label>
              <input type="time" className={ctrl} value={form.start_time} onChange={e => set('start_time', e.target.value)} />
            </div>
            <div>
              <label className={lbl}>Rencana Selesai</label>
              <input type="time" className={ctrl} value={form.end_time} onChange={e => set('end_time', e.target.value)} />
            </div>
            <div>
              <label className={lbl}>Estimasi Jam</label>
              <input type="number" className={ctrl} value={form.estimated_h} onChange={e => set('estimated_h', e.target.value)} placeholder="0" min={0} step={0.5} />
            </div>
          </div>

          <div className="dj-mt-3">
            <label className={lbl}>Peralatan / Equipment</label>
            <textarea className={ctrl} rows={2} value={form.equipment} onChange={e => set('equipment', e.target.value)} placeholder="Daftar alat/mesin yang digunakan…" />
          </div>

          {/* Checklist */}
          <div className="dj-mt-3">
            <div className="dj-flex dj-justify-between dj-items-center dj-mb-2">
              <label className="dj-text-11 dj-font-semibold dj-text-secondary">Checklist Pekerjaan</label>
              <button onClick={() => setItems(p => [...p, ''])} className="dj-btn dj-btn-ghost dj-text-xs dj-text-accent">
                <Plus size={11} /> Tambah item
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {items.map((it, i) => (
                <div key={i} className="dj-flex dj-gap-2 dj-items-center">
                  <span className="dj-text-11 dj-text-muted" style={{ width: '20px', textAlign: 'right' }}>{i + 1}.</span>
                  <input
                    className={`${ctrl} dj-flex-1`}
                    value={it}
                    onChange={e => setItems(p => p.map((x, j) => j === i ? e.target.value : x))}
                    placeholder={`Item checklist ${i + 1}…`}
                  />
                  <button onClick={() => setItems(p => p.filter((_, j) => j !== i))} className="dj-btn dj-btn-danger">
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="dj-modal-footer">
          <button className={btnG} onClick={onClose}>Batal</button>
          <button className={btnP} onClick={save} disabled={saving} data-testid="form-save-btn">
            {saving ? 'Menyimpan…' : isNew ? 'Buat Job' : 'Update'}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   JOB DETAIL PANEL
═══════════════════════════════════════════════════════════ */
function JobDetailPanel({ jobId, onClose, onRefresh, userRole, onDelete }) {
  const { user } = useAuth();
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('detail');
  const [newComment, setNewComment] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [actionNote, setActionNote] = useState('');
  const [showActionNote, setShowActionNote] = useState(null);
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { const { data } = await api.get(`/daily-jobs/${jobId}`); setJob(data); }
    catch { toast.error('Gagal memuat detail'); }
    finally { setLoading(false); }
  }, [jobId]);

  useEffect(() => { load(); }, [load]);

  const sendComment = async () => {
    if (!newComment.trim()) return;
    setSendingComment(true);
    try {
      await api.post(`/daily-jobs/${jobId}/comments`, { message: newComment.trim() });
      setNewComment(''); load();
    } catch { toast.error('Gagal kirim komentar'); }
    finally { setSendingComment(false); }
  };

  const doAction = async (action) => {
    try {
      await api.post(`/daily-jobs/${jobId}/action/${action}`, { note: actionNote });
      toast.success(`Job di-${action}`);
      setShowActionNote(null); setActionNote(''); load(); onRefresh();
    } catch (e) { toast.error(e.response?.data?.message || 'Gagal'); }
  };

  const toggleItem = async (itemId, isDone) => {
    try { await api.patch(`/daily-jobs/items/${itemId}/toggle`, { is_done: isDone ? 1 : 0 }); load(); }
    catch { toast.error('Gagal'); }
  };

  const uploadFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append('file', file); fd.append('type', 'progress'); fd.append('caption', file.name);
    try {
      await api.post(`/daily-jobs/${jobId}/attachments`, fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      toast.success('File diupload'); load();
    } catch { toast.error('Gagal upload'); }
    finally { setUploading(false); }
  };

  const deleteAttachment = async (attId) => {
    if (!window.confirm('Hapus attachment?')) return;
    try { await api.delete(`/daily-jobs/attachments/${attId}`); toast.success('Dihapus'); load(); }
    catch { toast.error('Gagal'); }
  };

  if (loading) return (
    <div className="dj-flex dj-items-center dj-justify-center dj-h-full">
      <div className="dj-spinner" />
    </div>
  );
  if (!job) return null;

  const isOwner = job.user_id === user?.id;
  const isSup   = ['admin', 'supervisor'].includes(userRole);
  const canEdit = isOwner && job.status === 'draft';

  return (
    <div className="dj-flex dj-flex-col dj-h-full dj-bg-primary" data-testid="job-detail-panel">
      {/* Header */}
      <div className="dj-px-5 dj-py-4 dj-border-b dj-shrink-0">
        <div className="dj-flex dj-justify-between dj-items-start dj-gap-3 dj-mb-3">
          <div className="dj-flex-1 dj-min-w-0">
            <div className="dj-flex dj-flex-wrap dj-items-center dj-gap-2 dj-mb-2">
              <span
                className="dj-badge"
                style={{ background: (job.dept_color || '#14344C') + '22', color: job.dept_color || '#14344C' }}
              >
                <DeptIcon iconKey={job.dept_icon} size={12} /> {job.dept_code}
              </span>
              <StatusBadge status={job.status} />
              <PriBadge priority={job.priority} />
            </div>
            <h3 className="dj-text-base dj-font-extrabold dj-leading-tight dj-tracking-tight">{job.title}</h3>
          </div>
          <button onClick={onClose} className="dj-btn dj-btn-ghost dj-w-7 dj-h-7">
            <X size={12} />
          </button>
        </div>

        {/* Meta row */}
        <div className="dj-flex dj-flex-wrap dj-gap-3 dj-text-11 dj-text-secondary">
          <span className="dj-inline-flex dj-items-center dj-gap-1"><Calendar size={11} />{fmtDateShort(job.job_date)}</span>
          <span className="dj-inline-flex dj-items-center dj-gap-1">{SHIFT_CFG[job.shift]?.ico} {SHIFT_CFG[job.shift]?.label}</span>
          <span className="dj-inline-flex dj-items-center dj-gap-1"><Users size={11} />{job.manpower} org</span>
          {job.location && <span className="dj-inline-flex dj-items-center dj-gap-1"><MapPin size={10} />  {job.location}</span>}
          {job.category && <span className="dj-inline-flex dj-items-center dj-gap-1"><Tag size={10} />{job.category}</span>}
        </div>

        {/* Actions */}
        <div className="dj-flex dj-flex-wrap dj-gap-2 dj-mt-3">
          {isOwner && job.status === 'draft' && (
            <button onClick={() => doAction('submit')} className={btnP}><ArrowUpRight size={11} /> Submit</button>
          )}
          {isOwner && job.status === 'submitted' && (
            <button onClick={() => doAction('recall')} className={btnS}><RefreshCw size={11} /> Recall</button>
          )}
          {isSup && job.status === 'submitted' && (
            <button
              onClick={() => setShowActionNote('review')}
              className="dj-btn"
              style={{ background: '#fef3c7', color: '#b45309' }}
            >
              <Eye size={11} /> Review
            </button>
          )}
          {isSup && ['submitted', 'reviewed'].includes(job.status) && (
            <>
              <button
                onClick={() => doAction('approve')}
                className="dj-btn"
                style={{ background: '#059669', color: 'white' }}
              >
                <Check size={11} /> Approve
              </button>
              <button
                onClick={() => setShowActionNote('reject')}
                className="dj-btn"
                style={{ background: '#ffe4e6', color: '#9f1239' }}
              >
                <X size={11} /> Reject
              </button>
            </>
          )}
          {canEdit && (
            <button onClick={() => onRefresh('edit', job)} className={btnG}><Edit2 size={11} /> Edit</button>
          )}
          {(userRole === 'admin' || userRole === 'supervisor' || (isOwner && job.status !== 'approved')) && (
            <button onClick={() => onDelete(job.id)} className="dj-btn" style={{ background: '#fee2e2', color: '#dc2626' }}>
              <Trash2 size={11} /> Delete
            </button>
          )}
        </div>

        {/* Action note inline */}
        {showActionNote && (
          <div className="dj-flex dj-gap-2 dj-mt-2">
            <input
              className={ctrl}
              value={actionNote}
              onChange={e => setActionNote(e.target.value)}
              placeholder={`Catatan ${showActionNote}… (opsional)`}
              onKeyDown={e => { if (e.key === 'Enter') doAction(showActionNote); }}
            />
            <button onClick={() => doAction(showActionNote)} className={btnP}><Check size={11} /></button>
            <button onClick={() => setShowActionNote(null)} className={btnG}><X size={11} /></button>
          </div>
        )}

        {/* Reviewer note */}
        {job.reviewer_note && (
          <div
            className="dj-flex dj-gap-2 dj-mt-2 dj-rounded-lg dj-px-3 dj-py-2 dj-text-xs"
            style={{ background: '#fef3c7', color: '#b45309' }}
          >
            <MessageSquare size={11} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{job.reviewer_note}</span>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="dj-flex dj-gap-1 dj-px-5 dj-border-b dj-shrink-0 dj-overflow-x-auto">
        {[
          ['detail',      'Detail'],
          ['checklist',   `Checklist${job.items?.length ? ` (${job.items.length})` : ''}`],
          ['attachments', `Foto${job.attachments?.length ? ` (${job.attachments.length})` : ''}`],
          ['comments',    `Komentar${job.comments?.length ? ` (${job.comments.length})` : ''}`],
        ].map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`dj-tab ${tab === k ? 'active' : ''}`}>
            {l}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="dj-flex-1 dj-overflow-y-auto dj-px-5 dj-py-4">

        {/* ── Detail ── */}
        {tab === 'detail' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            {job.description && (
              <div className="dj-bg-tertiary dj-rounded-xl dj-px-3 dj-py-3 dj-text-sm dj-leading-relaxed">
                {job.description}
              </div>
            )}
            <div className="dj-grid dj-grid-cols-2 dj-gap-2">
              {[
                ['Pelapor',        <span key="p" className="dj-inline-flex dj-items-center dj-gap-2"><Av name={job.user_name} size="sm" />{job.user_name}</span>],
                ['Departemen',     <span key="dept" className="dj-inline-flex dj-items-center dj-gap-1"><DeptIcon iconKey={job.dept_icon} size={14} /> {job.dept_name}</span>],
                ['Rencana Mulai',  job.start_time  || '—'],
                ['Rencana Selesai',job.end_time    || '—'],
                ['Est. Jam',       job.estimated_h ? `${job.estimated_h} jam` : '—'],
                ['Reviewer',       job.reviewer_name || '—'],
                ['Approver',       job.approver_name || '—'],
              ].map(([k, v]) => (
                <div key={k} className="dj-bg-tertiary dj-rounded-lg dj-px-3 dj-py-2">
                  <div className="dj-text-10 dj-font-bold dj-uppercase dj-tracking-wider dj-text-secondary dj-mb-1">{k}</div>
                  <div className="dj-text-xs dj-font-semibold">{v}</div>
                </div>
              ))}
            </div>
            {job.equipment && (
              <div className="dj-bg-tertiary dj-rounded-xl dj-px-3 dj-py-3">
                <div className="dj-text-10 dj-font-bold dj-uppercase dj-tracking-wider dj-text-secondary dj-mb-1">Peralatan</div>
                <div className="dj-text-xs dj-leading-relaxed">{job.equipment}</div>
              </div>
            )}
          </div>
        )}

        {/* ── Checklist ── */}
        {tab === 'checklist' && (
          <div>
            {(!job.items || job.items.length === 0) && (
              <div className="dj-text-center dj-py-8 dj-text-muted dj-text-sm">Tidak ada checklist</div>
            )}
            {job.items?.length > 0 && (() => {
              const done = job.items.filter(i => i.is_done).length;
              const pct  = Math.round(done / job.items.length * 100);
              return (
                <div className="dj-mb-4">
                  <div className="dj-flex dj-justify-between dj-text-xs dj-font-semibold dj-mb-2">
                    <span className="dj-text-secondary">Progress Checklist</span>
                    <span style={{ color: pct === 100 ? 'var(--success)' : 'var(--accent)' }}>
                      {done}/{job.items.length} ({pct}%)
                    </span>
                  </div>
                  <SparkBar value={done} max={job.items.length} color={pct === 100 ? '#059669' : undefined} height="0.4rem" />
                </div>
              );
            })()}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              {job.items?.map(item => (
                <div
                  key={item.id}
                  className="dj-flex dj-items-start dj-gap-3 dj-px-3 dj-py-2 dj-rounded-xl dj-border dj-transition"
                  style={{
                    background: item.is_done ? 'rgba(5,150,105,0.06)' : 'var(--bg-t)',
                    borderColor: item.is_done ? 'rgba(5,150,105,0.25)' : 'var(--border)',
                  }}
                >
                  <button
                    onClick={() => toggleItem(item.id, !item.is_done)}
                    style={{ flexShrink: 0, marginTop: '1px', color: item.is_done ? 'var(--success)' : 'var(--text-m)', background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}
                  >
                    {item.is_done ? <CheckCircle2 size={17} /> : <Circle size={17} />}
                  </button>
                  <div className="dj-flex-1 dj-min-w-0">
                    <div
                      className="dj-text-sm dj-font-medium"
                      style={{
                        textDecoration: item.is_done ? 'line-through' : 'none',
                        color: item.is_done ? 'var(--text-m)' : 'var(--text-p)',
                      }}
                    >
                      {item.description}
                    </div>
                    {item.done_by_name && (
                      <div className="dj-text-10 dj-text-muted" style={{ marginTop: '2px' }}>
                        ✓ {item.done_by_name} · {ago(item.done_at)}
                      </div>
                    )}
                    {item.note && <div className="dj-text-11 dj-text-warning" style={{ marginTop: '2px' }}>💬 {item.note}</div>}
                  </div>
                  <span className="dj-text-10 dj-text-muted dj-shrink-0">#{item.seq}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Attachments ── */}
        {tab === 'attachments' && (
          <div>
            <div className="dj-flex dj-justify-end dj-mb-3">
              <button onClick={() => fileInputRef.current?.click()} disabled={uploading} className={btnP}>
                {uploading
                  ? <div className="dj-spinner" style={{ width: '12px', height: '12px', borderWidth: '2px' }} />
                  : <Upload size={11} />
                } Upload
              </button>
              <input ref={fileInputRef} type="file" className="dj-hidden" accept="image/*,.pdf,.doc,.docx" onChange={uploadFile} />
            </div>
            {(!job.attachments || job.attachments.length === 0) && (
              <div className="dj-text-center dj-py-8 dj-text-muted dj-text-sm">Belum ada file</div>
            )}
            <div className="dj-grid dj-grid-cols-2 dj-gap-2">
              {job.attachments?.map(att => {
                const isImg = att.mime_type?.startsWith('image/');
                return (
                  <div key={att.id} className="dj-attachment-card">
                    {isImg
                      ? <img src={att.url} alt={att.caption} className="dj-attachment-img" />
                      : <div className="dj-attachment-placeholder"><FileText size={28} /></div>
                    }
                    <div style={{ padding: '8px 10px' }}>
                      <div className="dj-text-11 dj-font-semibold dj-truncate">{att.caption || att.original_name}</div>
                      <div className="dj-flex dj-justify-between dj-items-center" style={{ marginTop: '4px' }}>
                        <span className="dj-text-10 dj-text-muted">{att.uploader_name}</span>
                        <button onClick={() => deleteAttachment(att.id)} className="dj-btn dj-btn-danger" style={{ padding: '2px 6px' }}>
                          <Trash2 size={10} />
                        </button>
                      </div>
                    </div>
                    <div className="dj-attachment-type-badge">{att.type}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── Comments ── */}
        {tab === 'comments' && (
          <div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
              {(!job.comments || job.comments.length === 0) && (
                <div className="dj-text-center dj-py-6 dj-text-muted dj-text-sm">Belum ada komentar</div>
              )}
              {job.comments?.map(c => (
                <div key={c.id} className="dj-flex dj-gap-2">
                  <Av name={c.uname} size="md" style={{ marginTop: '2px' }} />
                  <div className="dj-flex-1">
                    <div className="dj-flex dj-items-center dj-gap-2 dj-mb-1">
                      <span className="dj-text-xs dj-font-bold">{c.uname}</span>
                      <span className="dj-text-10 dj-text-muted">{ago(c.created_at)}</span>
                    </div>
                    <div className="dj-comment-bubble">{c.message}</div>
                  </div>
                </div>
              ))}
            </div>
            <div className="dj-flex dj-gap-2 dj-items-start">
              <Av name={user?.name} size="md" />
              <div className="dj-flex-1 dj-flex dj-gap-2">
                <input
                  className={ctrl}
                  value={newComment}
                  onChange={e => setNewComment(e.target.value)}
                  placeholder="Tulis komentar…"
                  onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendComment(); } }}
                />
                <button onClick={sendComment} disabled={sendingComment || !newComment.trim()} className={btnP}>
                  <Send size={12} />
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   SUMMARY TAB
═══════════════════════════════════════════════════════════ */
function SummaryTab({ depts }) {
  const [data, setData]     = useState(null);
  const [loading, setLoading] = useState(true);
  const [deptFilter, setDeptFilter] = useState('');
  const [dateFrom, setDateFrom] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`;
  });
  const [dateTo, setDateTo] = useState(() => {
    const d = new Date();
    const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
    return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`;
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const { data: d } = await api.get('/daily-jobs/summary', {
        params: { dept_id: deptFilter || undefined, date_from: dateFrom, date_to: dateTo },
      });
      setData(d);
    } catch { toast.error('Gagal memuat summary'); }
    finally { setLoading(false); }
  }, [deptFilter, dateFrom, dateTo]);

  useEffect(() => { load(); }, [load]);

  if (loading) return (
    <div className="dj-flex dj-items-center dj-justify-center dj-py-20">
      <div className="dj-spinner" />
    </div>
  );
  if (!data) return null;

  const t = data.totals || {};
  const approvalRate = t.total > 0 ? Math.round((t.approved / t.total) * 100) : 0;
  const trendMax = Math.max(...(data.dailyTrend || []).map(x => x.total), 1);

  const KPIS = [
    { label: 'Total Job',  val: t.total || 0,    tone: 'dj-text-accent',   icon: <Layers size={18} /> },
    { label: 'Approved',   val: t.approved || 0,  tone: 'dj-text-success',  icon: <CheckCircle2 size={18} /> },
    { label: 'Submitted',  val: t.submitted || 0, tone: 'dj-text-warning',  icon: <ArrowUpRight size={18} /> },
    { label: 'Draft',      val: t.draft || 0,     tone: 'dj-text-muted',    icon: <FileText size={18} /> },
    { label: 'Critical',   val: t.critical || 0,  tone: 'dj-text-danger',   icon: <Zap size={18} /> },
    { label: 'Approval %', val: `${approvalRate}%`, tone: 'dj-text-accent', icon: <Award size={18} /> },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', paddingBottom: '2rem' }}>
      {/* Filter */}
      <div className={`${card} dj-p-3 dj-flex dj-flex-wrap dj-items-end dj-gap-3`}>
        <div>
          <label className={lbl}>Departemen</label>
          <select className={ctrlSm} value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
            <option value="">Semua Dept</option>
            {depts.map(d => <option key={d.id} value={d.id}>{d.icon} {d.name}</option>)}
          </select>
        </div>
        <div>
          <label className={lbl}>Dari</label>
          <input type="date" className={ctrlSm} value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
        </div>
        <div>
          <label className={lbl}>Sampai</label>
          <input type="date" className={ctrlSm} value={dateTo} onChange={e => setDateTo(e.target.value)} />
        </div>
        <button onClick={load} className={btnS}><RefreshCw size={11} /> Refresh</button>
      </div>

      {/* KPIs */}
      <div className="dj-grid dj-grid-cols-2 dj-gap-3" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))' }}>
        {KPIS.map(k => (
          <div key={k.label} className="dj-kpi-card">
            <div className={`dj-kpi-icon ${k.tone}`}>{k.icon}</div>
            <div className={`dj-kpi-value ${k.tone}`}>{k.val}</div>
            <div className="dj-kpi-label">{k.label}</div>
          </div>
        ))}
      </div>

      {/* Per-dept + top users */}
      <div className="dj-grid dj-grid-cols-2 dj-gap-4">
        <div className={`${card} dj-p-4`}>
          <div className="dj-font-bold dj-text-sm dj-mb-3">Per Departemen</div>
          {(data.byDept || []).map(d => (
            <div key={d.id} className="dj-mb-3">
              <div className="dj-flex dj-justify-between dj-mb-1">
          <span className="dj-text-xs dj-font-semibold dj-flex dj-items-center dj-gap-1 dj-text-secondary">
  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: d.color, display: 'inline-block' }} />
  <DeptIcon iconKey={d.icon} size={14} /> {d.name}
</span>
                <span className="dj-text-11 dj-text-muted">{d.approved}/{d.total}</span>
              </div>
              <SparkBar value={d.approved} max={d.total} color={d.color} />
            </div>
          ))}
        </div>

        <div className={`${card} dj-p-4`}>
          <div className="dj-font-bold dj-text-sm dj-mb-3">Top Pelapor</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.625rem' }}>
            {(data.byUser || []).slice(0, 6).map((u, i) => (
              <div key={u.id} className="dj-flex dj-items-center dj-gap-2">
                <span
                  style={{ width: '20px', height: '20px', borderRadius: '50%', background: 'var(--bg-t)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 700, color: 'var(--text-m)', flexShrink: 0 }}
                >
                  {i + 1}
                </span>
                <Av name={u.name} size="md" />
                <div className="dj-flex-1 dj-min-w-0">
                  <div className="dj-text-xs dj-font-bold dj-truncate">{u.name}</div>
                  <div className="dj-text-10 dj-text-muted">{u.dept_name}</div>
                </div>
                <span className="dj-text-xs dj-font-bold dj-text-accent">{u.total}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Trend */}
      <div className={`${card} dj-p-4`}>
        <div className="dj-font-bold dj-text-sm dj-mb-3">Trend 14 Hari Terakhir</div>
        <div className="dj-flex dj-gap-1 dj-items-end dj-overflow-x-auto" style={{ height: '5rem' }}>
          {(data.dailyTrend || []).map(d => {
            const h = Math.max(8, (d.total / trendMax) * 70);
            const date = new Date(d.job_date);
            return (
              <div
                key={d.job_date}
                title={`${d.job_date}: ${d.total} job, ${d.approved} approved`}
                style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', flex: 1, minWidth: '28px' }}
              >
                <div
                  style={{ width: '100%', borderRadius: '4px', height: h, background: 'var(--accent)', opacity: 0.8 }}
                />
                <div className="dj-text-10 dj-text-muted dj-whitespace-nowrap">
                  {date.getDate()}/{MONTHS[date.getMonth()]}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Shift + Category */}
      <div className="dj-grid dj-grid-cols-2 dj-gap-4">
        <div className={`${card} dj-p-4`}>
          <div className="dj-font-bold dj-text-sm dj-mb-3">Distribusi Shift</div>
          {(data.byShift || []).map(s => (
            <div key={s.shift} className="dj-flex dj-items-center dj-gap-2 dj-mb-2">
              <span className="dj-text-xs dj-text-secondary dj-shrink-0" style={{ width: '80px' }}>
                {SHIFT_CFG[s.shift]?.ico} {SHIFT_CFG[s.shift]?.label || s.shift}
              </span>
              <SparkBar value={s.cnt} max={t.total || 1} />
              <span className="dj-text-11 dj-font-bold dj-text-secondary dj-shrink-0" style={{ width: '24px', textAlign: 'right' }}>{s.cnt}</span>
            </div>
          ))}
        </div>
        <div className={`${card} dj-p-4`}>
          <div className="dj-font-bold dj-text-sm dj-mb-3">Kategori Teratas</div>
          {(data.byCategory || []).slice(0, 6).map(c => (
            <div key={c.category} className="dj-flex dj-items-center dj-gap-2 dj-mb-2">
              <span className="dj-text-xs dj-font-medium dj-flex-1 dj-truncate dj-text-secondary">{c.category}</span>
              <SparkBar value={c.cnt} max={t.total || 1} color="#8b5cf6" />
              <span className="dj-text-11 dj-font-bold dj-text-secondary dj-shrink-0" style={{ width: '24px', textAlign: 'right' }}>{c.cnt}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   SETTINGS TAB
═══════════════════════════════════════════════════════════ */
function SettingsTab({ depts, onRefreshDepts }) {
  const [allUsers, setAllUsers]     = useState([]);
  const [selDept, setSelDept]       = useState(depts[0] || null);
  const [deptMembers, setDeptMembers] = useState([]);
  const [newDept, setNewDept]       = useState({ name: '', code: '', color: '#14344C', icon: '🏢' });
  const [showNewDept, setShowNewDept] = useState(false);
  const [addUserId, setAddUserId]   = useState('');
  const [addRole, setAddRole]       = useState('staff');

  useEffect(() => {
    api.get('/daily-jobs/users').then(r => setAllUsers(r.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!selDept) return;
    api.get(`/daily-jobs/departments/${selDept.id}/members`)
      .then(r => setDeptMembers(r.data || []))
      .catch(() => {});
  }, [selDept]);

  const createDept = async () => {
    if (!newDept.name.trim() || !newDept.code.trim()) { toast.error('Nama & kode wajib'); return; }
    try {
      await api.post('/daily-jobs/departments', newDept);
      toast.success('Departemen dibuat');
      setShowNewDept(false);
      setNewDept({ name: '', code: '', color: '#14344C', icon: '🏢' });
      onRefreshDepts();
    } catch (e) { toast.error(e.response?.data?.message || 'Gagal'); }
  };

  const addMember = async () => {
    if (!addUserId || !selDept) return;
    try {
      await api.post(`/daily-jobs/departments/${selDept.id}/members`, { user_id: +addUserId, daily_job_role: addRole });
      toast.success('Member ditambahkan');
      setAddUserId('');
      const r = await api.get(`/daily-jobs/departments/${selDept.id}/members`);
      setDeptMembers(r.data || []);
    } catch (e) { toast.error(e.response?.data?.message || 'Gagal'); }
  };

  const removeMember = async (userId) => {
    if (!window.confirm('Hapus dari dept?')) return;
    try {
      await api.delete(`/daily-jobs/departments/${selDept.id}/members/${userId}`);
      setDeptMembers(p => p.filter(m => m.user_id !== userId));
      toast.success('Member dihapus');
    } catch { toast.error('Gagal'); }
  };

//   const EMOJI_ICONS = ['🏢','💻','⚙️','👥','🔧','✅','🏭','📊','🌐','🔬','🛡️','🎯'];
  const DEPT_COLORS = ['#14344C','#0EA5E9','#10B981','#F59E0B','#EF4444','#8B5CF6','#06B6D4','#FF6B35'];

  return (
    <div className="dj-grid dj-gap-4 dj-pb-8 dj-settings-grid" style={{ gridTemplateColumns: '260px 1fr', alignItems: 'start' }}>
      {/* Dept list */}
      <div className={`${card} dj-overflow-hidden`}>
        <div className="dj-px-4 dj-py-3 dj-border-b dj-flex dj-justify-between dj-items-center">
          <span className="dj-font-bold dj-text-sm">Departemen</span>
          <button
            onClick={() => setShowNewDept(v => !v)}
            className="dj-btn dj-btn-ghost"
            style={{ width: '28px', height: '28px', padding: 0, borderRadius: '50%' }}
          >
            <Plus size={14} />
          </button>
        </div>

        {showNewDept && (
          <div className="dj-px-4 dj-py-3 dj-border-b" style={{ background: '#f0f9ff', display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <input className={ctrl} placeholder="Nama dept…" value={newDept.name} onChange={e => setNewDept(p => ({ ...p, name: e.target.value }))} />
            <input className={ctrl} placeholder="Kode (IT, OPS…)" value={newDept.code} onChange={e => setNewDept(p => ({ ...p, code: e.target.value.toUpperCase() }))} />
            <div className="dj-flex dj-gap-1 dj-flex-wrap">
                {DEPT_ICON_OPTIONS.map(({ key, icon }) => (
                <span key={key} onClick={() => setNewDept(p => ({ ...p, icon: key }))}
                    style={{
                    cursor: 'pointer', padding: '4px', borderRadius: '6px',
                    opacity: newDept.icon === key ? 1 : 0.4,
                    background: newDept.icon === key ? 'var(--bg-t)' : 'transparent',
                    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                    color: newDept.icon === key ? 'var(--accent)' : 'var(--text-m)',
                    }}
                >
                    {icon}
                </span>
                ))}
            </div>
            <div className="dj-flex dj-gap-2">
              {DEPT_COLORS.map(c => (
                <div
                  key={c}
                  onClick={() => setNewDept(p => ({ ...p, color: c }))}
                  style={{
                    width: '20px', height: '20px', borderRadius: '50%', cursor: 'pointer',
                    background: c,
                    outline: newDept.color === c ? `2px solid ${c}` : 'none',
                    outlineOffset: '2px',
                  }}
                />
              ))}
            </div>
            <button onClick={createDept} className={`${btnP} dj-w-full dj-justify-center`}>Buat Dept</button>
          </div>
        )}

        <div style={{ maxHeight: '60vh', overflowY: 'auto' }}>
          {depts.map(d => (
            <div
              key={d.id}
              onClick={() => setSelDept(d)}
              className="dj-sidebar-item"
              style={{
                borderLeftColor: selDept?.id === d.id ? 'var(--accent)' : 'transparent',
                background: selDept?.id === d.id ? 'var(--accent-l)' : 'transparent',
              }}
            >
              <DeptIcon iconKey={d.icon} size={18} />
              <div className="dj-flex-1 dj-min-w-0">
                <div className="dj-font-bold dj-text-xs dj-truncate">{d.name}</div>
                <div className="dj-text-10 dj-text-muted">{d.code} · {d.member_count} member</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Members */}
      {selDept ? (
        <div className={`${card} dj-overflow-hidden`}>
          <div className="dj-px-5 dj-py-3 dj-border-b">
            <div className="dj-font-bold dj-text-sm dj-flex dj-items-center dj-gap-2">
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: selDept.color, display: 'inline-block' }} />
              <DeptIcon iconKey={selDept.icon} size={16} /> {selDept.name} — Member & Role
            </div>
          </div>

          <div className="dj-px-5 dj-py-3 dj-border-b dj-flex dj-gap-2 dj-flex-wrap">
            <select
              className={ctrl}
              style={{ flex: 2, minWidth: '160px' }}
              value={addUserId}
              onChange={e => setAddUserId(e.target.value)}
            >
              <option value="">Tambah user…</option>
              {allUsers.filter(u => !deptMembers.some(m => m.user_id === u.id)).map(u => (
                <option key={u.id} value={u.id}>{u.name} ({u.system_role})</option>
              ))}
            </select>
            <select
              className={ctrl}
              style={{ flex: 1, minWidth: '110px' }}
              value={addRole}
              onChange={e => setAddRole(e.target.value)}
            >
              {DJ_ROLES.filter(r => r.value !== 'admin' && r.value !== 'priority_access').map(r => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <button onClick={addMember} disabled={!addUserId} className={btnP}><Plus size={12} /></button>
          </div>

          <div className="dj-px-5 dj-py-2">
            {deptMembers.map(m => (
              <div
                key={m.user_id}
                className="dj-flex dj-items-center dj-gap-3 dj-py-2 dj-border-b"
                style={{ borderColor: 'var(--border)' }}
              >
                <Av name={m.name} size="lg" />
                <div className="dj-flex-1 dj-min-w-0">
                  <div className="dj-font-bold dj-text-xs">{m.name}</div>
                  <div className="dj-text-10 dj-text-muted">{m.email} · {m.system_role}</div>
                </div>
                <select
                  className={ctrlSm}
                  style={{ width: '130px' }}
                  value={m.daily_job_role}
                  onChange={async e => {
                    try {
                      await api.put(`/daily-jobs/departments/${selDept.id}/members/${m.user_id}`, { user_id: m.user_id, daily_job_role: e.target.value });
                      setDeptMembers(p => p.map(x => x.user_id === m.user_id ? { ...x, daily_job_role: e.target.value } : x));
                      toast.success('Role diperbarui');
                    } catch { toast.error('Gagal'); }
                  }}
                >
                  {DJ_ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
                </select>
                <button
                  onClick={() => removeMember(m.user_id)}
                  className="dj-btn dj-btn-danger"
                  style={{ padding: '6px', borderRadius: '50%' }}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
            {deptMembers.length === 0 && (
              <div className="dj-text-center dj-py-6 dj-text-muted dj-text-sm">Belum ada member</div>
            )}
          </div>

          <div className="dj-px-5 dj-py-3 dj-border-t dj-bg-tertiary">
            <div className="dj-text-10 dj-font-bold dj-uppercase dj-tracking-wider dj-text-muted dj-mb-2">Panduan Role</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              {DJ_ROLES.map(r => (
                <div key={r.value} className="dj-flex dj-gap-2 dj-items-start">
                  <span
                    className="dj-badge dj-badge-draft dj-shrink-0"
                    style={{ fontSize: '10px', fontWeight: 700 }}
                  >
                    {r.label}
                  </span>
                  <span className="dj-text-11 dj-text-muted">{r.desc}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="dj-flex dj-items-center dj-justify-center dj-text-muted dj-text-sm" style={{ height: '12rem' }}>
          Pilih departemen
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   MAIN PAGE
═══════════════════════════════════════════════════════════ */
export default function DailyJobs() {
  const { user } = useAuth();
  const isMobile = useMediaQuery('(max-width: 900px)');

  const [jobs, setJobs]     = useState([]);
  const [total, setTotal]   = useState(0);
  const [depts, setDepts]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [mainTab, setMainTab] = useState('inbox');

  const [q, setQ]                   = useState('');
  const [deptFilter, setDeptFilter]   = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priFilter, setPriFilter]     = useState('');
  const [shiftFilter, setShiftFilter] = useState('');
  const [dateFrom, setDateFrom]       = useState('');
  const [dateTo, setDateTo]           = useState('');
  const [page, setPage]               = useState(1);
  const PER_PAGE = 25;

  const [selectedJobId, setSelectedJobId] = useState(null);
  const [jobForm, setJobForm]             = useState(null);
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);

  const loadDepts = useCallback(async () => {
    try { const { data } = await api.get('/daily-jobs/departments'); setDepts(data || []); }
    catch {}
  }, []);

  // Sync dark mode with Layout
    useEffect(() => {
    const isDark = localStorage.getItem('theme') === 'dark';
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.body.classList.toggle('dark', isDark);
    }, []);

  const loadJobs = useCallback(async () => {
    setLoading(true);
    try {
      const params = {
        q: q || undefined,
        dept_id:  deptFilter   || undefined,
        status:   statusFilter || undefined,
        priority: priFilter    || undefined,
        shift:    shiftFilter  || undefined,
        date_from: dateFrom    || undefined,
        date_to:   dateTo      || undefined,
        page, limit: PER_PAGE,
      };
      const { data } = await api.get('/daily-jobs', { params });
      setJobs(data.rows || []);
      setTotal(data.total || 0);
    } catch { toast.error('Gagal memuat data'); }
    finally { setLoading(false); }
  }, [q, deptFilter, statusFilter, priFilter, shiftFilter, dateFrom, dateTo, page]);

  useEffect(() => { loadDepts(); }, [loadDepts]);
  useEffect(() => { if (mainTab === 'inbox') loadJobs(); }, [loadJobs, mainTab]);

  const handleFormSave = () => { setJobForm(null); loadJobs(); };
  const handleDetailRefresh = (action, job) => {
    if (action === 'edit') { setJobForm(job); return; }
    loadJobs();
  };

  const deleteJob = async (id) => {
    if (!window.confirm('Hapus job ini?')) return;
    try {
      await api.delete(`/daily-jobs/${id}`);
      toast.success('Job dihapus');
      if (selectedJobId === id) setSelectedJobId(null);
      loadJobs();
    } catch {
      toast.error('Gagal menghapus job');
    }
  };

const exportCSV = async () => {
  const params = {
    dept_id: deptFilter || undefined,
    date_from: dateFrom || undefined,
    date_to: dateTo || undefined,
    status: statusFilter || undefined,
  };

  try {
    const res = await api.get('/daily-jobs/export', {
      params,
      responseType: 'blob', // penting agar data diambil sebagai blob
    });

    // Buat URL dari blob
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `daily-jobs-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(url);
  } catch (e) {
    toast.error('Gagal mengexport CSV');
  }
};

  const activeFilters = [deptFilter, statusFilter, priFilter, shiftFilter, dateFrom, dateTo].filter(Boolean).length;
  const resetFilters  = () => {
    setQ(''); setDeptFilter(''); setStatusFilter(''); setPriFilter('');
    setShiftFilter(''); setDateFrom(''); setDateTo(''); setPage(1);
  };

  const effectiveRole = user?.role === 'admin' ? 'admin' : 'staff';

  return (
    <div
      className="dj-flex dj-flex-col dj-h-full dj-min-h-0 dj-bg-secondary dj-text-primary"
      data-testid="daily-jobs-page"
    >
      {/* ── Top Header ── */}
      <div className="dj-px-5 dj-py-4 dj-border-b dj-bg-primary dj-shrink-0">
        <div className="dj-flex dj-justify-between dj-flex-wrap dj-gap-3 dj-items-center">
          <div className="dj-flex dj-items-center dj-gap-3">
            {/* <div
              className="dj-flex dj-items-center dj-justify-center dj-rounded-2xl"
              style={{ width: '44px', height: '44px', background: 'var(--accent)', boxShadow: 'var(--sh)' }}
            >
              <Inbox size={20} color="white" />
            </div> */}
            <div>
              <h2 className="dj-text-xl dj-font-black dj-tracking-tight dj-leading-none">Daily Jobs</h2>
              <p className="dj-text-xs dj-text-secondary dj-mt-1">Monitoring & pencatatan pekerjaan harian </p>
            </div>
          </div>

          <div className="dj-segmented">
            {[
              ['inbox',    <Layers size={13} key="i" />,    'Inbox'],
              ['summary',  <BarChart2 size={13} key="s" />, 'Summary'],
              ['settings', <Settings size={13} key="g" />,  'Settings'],
            ].map(([v, icon, lbl]) => (
              <button
                key={v}
                onClick={() => setMainTab(v)}
                className={`dj-segmented-btn ${mainTab === v ? 'active' : ''}`}
                data-testid={`tab-${v}`}
              >
                {icon}{!isMobile && lbl}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Summary Tab ── */}
      {mainTab === 'summary' && (
        <div className="dj-flex-1 dj-overflow-y-auto dj-px-5 dj-pt-5">
          <SummaryTab depts={depts} />
        </div>
      )}

      {/* ── Settings Tab ── */}
      {mainTab === 'settings' && user?.role === 'admin' && (
        <div className="dj-flex-1 dj-overflow-y-auto dj-px-5 dj-pt-5">
          <SettingsTab depts={depts} onRefreshDepts={loadDepts} />
        </div>
      )}
      {mainTab === 'settings' && user?.role !== 'admin' && (
        <div className="dj-flex-1 dj-flex dj-items-center dj-justify-center dj-text-muted">
          <div className="dj-text-center">
            <Shield size={40} style={{ opacity: 0.25, marginBottom: '12px' }} />
            <p className="dj-text-sm">Hanya admin yang dapat mengakses pengaturan</p>
          </div>
        </div>
      )}

      {/* ── Inbox Tab ── */}
      {mainTab === 'inbox' && (
        <div className="dj-flex-1 dj-flex dj-flex-col dj-min-h-0">

          {/* ── Filter Panel ── */}
          <div className="dj-filter-panel dj-shrink-0">

            {/* Row 1: search + selects + dates + actions */}
            <div className="dj-filter-row-1">
              {/* Search */}
              <div className="dj-search-wrap" style={{ minWidth: '190px', flex: 1, maxWidth: '300px' }}>
                <Search size={13} style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-m)', pointerEvents: 'none' }} />
                <input
                  placeholder="Cari job, judul, kategori…"
                  value={q}
                  onChange={e => { setQ(e.target.value); setPage(1); }}
                  className="dj-input dj-input-sm"
                  style={{ paddingLeft: '34px', background: 'var(--bg-t)' }}
                  data-testid="search-input"
                />
              </div>

              {!isMobile && (
                <>
                  <div className="dj-filter-sep" />
                  <select className="dj-filter-select" value={deptFilter} onChange={e => { setDeptFilter(e.target.value); setPage(1); }}>
                    <option value="">Semua Dept</option>
                    {depts.map(d => <option key={d.id} value={d.id}>{d.icon} {d.name}</option>)}
                  </select>
                  <select className="dj-filter-select" value={shiftFilter} onChange={e => { setShiftFilter(e.target.value); setPage(1); }}>
                    <option value="">Semua Shift</option>
                    {Object.entries(SHIFT_CFG).map(([v, c]) => <option key={v} value={v}>{c.ico} {c.label}</option>)}
                  </select>
                  <div className="dj-filter-sep" />
                  <input
                    type="date"
                    className="dj-filter-date"
                    value={dateFrom}
                    onChange={e => { setDateFrom(e.target.value); setPage(1); }}
                  />
                  <span className="dj-text-10 dj-text-muted">—</span>
                  <input
                    type="date"
                    className="dj-filter-date"
                    value={dateTo}
                    onChange={e => { setDateTo(e.target.value); setPage(1); }}
                  />
                </>
              )}

              <div className="dj-filter-sep" />
              <button onClick={exportCSV} className="dj-btn-icon" title="Export CSV">
                <Download size={14} />
              </button>

              {isMobile && (
                <button
                  onClick={() => setFilterDrawerOpen(true)}
                  className="dj-btn-icon"
                  style={{ position: 'relative' }}
                >
                  <Filter size={14} />
                  {activeFilters > 0 && (
                    <span
                      style={{
                        position: 'absolute', top: '-4px', right: '-4px',
                        width: '16px', height: '16px', borderRadius: '50%',
                        background: 'var(--danger)', color: 'white',
                        fontSize: '9px', fontWeight: 700,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                      }}
                    >
                      {activeFilters}
                    </span>
                  )}
                </button>
              )}

              <button
                onClick={() => setJobForm({})}
                className="dj-btn dj-btn-primary"
                style={{ borderRadius: 'var(--r-md)', height: '36px' }}
                data-testid="new-job-btn"
              >
                <Plus size={13} />
                {!isMobile && 'Buat Job'}
              </button>
            </div>

            {/* Row 2: status pills + priority pills + count (desktop only) */}
            {!isMobile && (
              <div className="dj-filter-row-2">
                <div className="dj-pill-group">
                  {[
                    ['', 'Semua'],
                    ['draft',     'Draft'],
                    ['submitted', 'Submitted'],
                    ['reviewed',  'Reviewed'],
                    ['approved',  'Approved'],
                    ['rejected',  'Rejected'],
                  ].map(([v, l]) => (
                    <span
                      key={v}
                      onClick={() => { setStatusFilter(v); setPage(1); }}
                      className={`dj-pill ${statusFilter === v ? 'active' : ''}`}
                    >
                      {l}
                    </span>
                  ))}
                </div>

                <div className="dj-filter-sep" />

                <div className="dj-pill-group">
                  {[
                    ['critical', '🔴 Critical'],
                    ['high',     '🟠 High'],
                    ['medium',   '🟡 Medium'],
                    ['low',      '🟢 Low'],
                  ].map(([v, l]) => (
                    <span
                      key={v}
                      onClick={() => { setPriFilter(p => p === v ? '' : v); setPage(1); }}
                      className={`dj-pill ${priFilter === v ? 'active' : ''}`}
                    >
                      {l}
                    </span>
                  ))}
                </div>

                <div className="dj-filter-count">
                  <Hash size={11} />
                  <span><strong>{total}</strong> job</span>
                  {activeFilters > 0 && (
                    <button onClick={resetFilters} className="dj-reset-pill">
                      × {activeFilters} filter
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* ── List + Detail Panel ── */}
          <div className="dj-flex-1 dj-flex dj-min-h-0 dj-overflow-hidden">

            {/* Job List */}
            <div
              className="dj-flex dj-flex-col dj-bg-primary dj-transition dj-duration-200 dj-overflow-hidden"
              style={{ width: selectedJobId && !isMobile ? '44%' : '100%', borderRight: selectedJobId && !isMobile ? '1px solid var(--border)' : 'none' }}
            >
              {loading ? (
                <div className="dj-flex-1 dj-flex dj-items-center dj-justify-center">
                  <div className="dj-spinner" />
                </div>
              ) : jobs.length === 0 ? (
                <div className="dj-empty dj-flex-1">
                  <Activity size={42} className="dj-empty-icon" />
                  <p className="dj-empty-title">Belum ada job</p>
                  <p className="dj-empty-desc">Klik "Buat Job" untuk menambahkan pekerjaan baru</p>
                  <button onClick={() => setJobForm({})} className={btnP}>
                    <Plus size={12} /> Buat Job
                  </button>
                </div>
              ) : (
                <div className="dj-flex-1 dj-overflow-y-auto" data-testid="job-list">
                  <div className="dj-job-list">
                    {jobs.map(job => {
                      const sh = SHIFT_CFG[job.shift] || SHIFT_CFG.full;
                      const isSelected = selectedJobId === job.id;
                      return (
                        <div
                          key={job.id}
                          onClick={() => setSelectedJobId(isSelected ? null : job.id)}
                          className={`dj-job-card ${isSelected ? 'selected' : ''}`}
                          data-testid={`job-row-${job.id}`}
                        >
                          <Av name={job.user_name} size="lg" />
                          <div className="dj-job-card-body">
                            <div className="dj-job-card-meta">
                              <span
                                className="dj-badge"
                                style={{ background: (job.dept_color || '#14344C') + '22', color: job.dept_color || '#14344C' }}
                              >
                                <DeptIcon iconKey={job.dept_icon} size={12} /> {job.dept_code}
                              </span>
                              <StatusBadge status={job.status} />
                              <PriBadge priority={job.priority} />
                              <span className="dj-job-card-date">{fmtDateShort(job.job_date)}</span>
                            </div>

                            <div className="dj-job-card-title">{job.title}</div>

                            <div className="dj-job-card-info">
                              <span className="dj-job-card-info-chip"><Users size={10} />{job.manpower} org</span>
                              <span className="dj-job-card-info-chip">{SHIFT_CFG[job.shift]?.icon} {SHIFT_CFG[job.shift]?.label}</span>
                              {job.location && (
                                <span className="dj-job-card-info-chip"> {job.location}</span>
                              )}
                              {job.total_items > 0 && (
                                <span
                                  className="dj-job-card-info-chip"
                                  style={{ fontWeight: 700, color: job.progress_pct === 100 ? 'var(--success)' : undefined }}
                                >
                                  ✓ {job.done_items}/{job.total_items}
                                </span>
                              )}
                              {job.comment_count > 0 && (
                                <span className="dj-job-card-info-chip">
                                  <MessageSquare size={10} />{job.comment_count}
                                </span>
                              )}
                              {job.attachment_count > 0 && (
                                <span className="dj-job-card-info-chip">
                                  <Paperclip size={10} />{job.attachment_count}
                                </span>
                              )}
                            </div>

                            {job.total_items > 0 && (
                              <div className="dj-job-card-progress">
                                <div className="dj-progress-bar">
                                  <div
                                    className={`dj-progress-fill ${job.progress_pct === 100 ? 'complete' : ''}`}
                                    style={{ width: `${job.progress_pct}%` }}
                                  />
                                </div>
                                <span className="dj-progress-pct">{job.progress_pct}%</span>
                              </div>
                            )}
                          </div>
                          <ChevronRight size={14} className="dj-job-card-chevron" />
                        </div>
                      );
                    })}
                  </div>

                  {/* Pagination */}
                  {total > PER_PAGE && (
                    <div className="dj-pagination">
                      <button
                        onClick={() => setPage(p => Math.max(1, p - 1))}
                        disabled={page === 1}
                        className="dj-pagi-btn"
                      >
                        <ChevronLeft size={12} />
                      </button>
                      {Array.from({ length: Math.min(5, Math.ceil(total / PER_PAGE)) }, (_, i) => {
                        const totalPages = Math.ceil(total / PER_PAGE);
                        let pg;
                        if (totalPages <= 5) {
                          pg = i + 1;
                        } else if (page <= 3) {
                          pg = i + 1;
                        } else if (page >= totalPages - 2) {
                          pg = totalPages - 4 + i;
                        } else {
                          pg = page - 2 + i;
                        }
                        return (
                          <button
                            key={pg}
                            onClick={() => setPage(pg)}
                            className={`dj-pagi-btn ${page === pg ? 'active' : ''}`}
                          >
                            {pg}
                          </button>
                        );
                      })}
                      {Math.ceil(total / PER_PAGE) > 5 && page < Math.ceil(total / PER_PAGE) - 2 && (
                        <>
                          <span className="dj-pagi-ellipsis">…</span>
                          <button onClick={() => setPage(Math.ceil(total / PER_PAGE))} className="dj-pagi-btn">
                            {Math.ceil(total / PER_PAGE)}
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => setPage(p => p + 1)}
                        disabled={page >= Math.ceil(total / PER_PAGE)}
                        className="dj-pagi-btn"
                      >
                        <ChevronRight size={12} />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Detail Panel (desktop) */}
            {selectedJobId && !isMobile && (
              <div style={{ flex: 1, overflow: 'hidden' }}>
                <JobDetailPanel
                  key={selectedJobId}
                  jobId={selectedJobId}
                  onClose={() => setSelectedJobId(null)}
                  onRefresh={handleDetailRefresh}
                  userRole={effectiveRole}
                  onDelete={deleteJob}
                />
              </div>
            )}

            {/* Detail Panel (mobile — fullscreen) */}
            {selectedJobId && isMobile && (
              <div
                style={{
                  position: 'fixed', inset: 0, zIndex: 500,
                  background: 'var(--bg-p)', overflowY: 'auto',
                }}
              >
                <JobDetailPanel
                  key={selectedJobId}
                  jobId={selectedJobId}
                  onClose={() => setSelectedJobId(null)}
                  onRefresh={handleDetailRefresh}
                  userRole={effectiveRole}
                  onDelete={deleteJob}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Job Form Modal ── */}
      {jobForm !== null && (
        <JobFormModal
          jobInit={jobForm?.id ? jobForm : null}
          depts={depts}
          onClose={() => setJobForm(null)}
          onSave={handleFormSave}
        />
      )}

      {/* ── Mobile Filter Drawer ── */}
      {filterDrawerOpen && (
        <div className="dj-drawer-overlay" onClick={() => setFilterDrawerOpen(false)}>
          <div className="dj-drawer-content" onClick={e => e.stopPropagation()}>
            <div className="dj-flex dj-justify-between dj-items-center dj-mb-4">
              <div className="dj-font-extrabold dj-text-base">Filter Job</div>
              <button
                onClick={() => setFilterDrawerOpen(false)}
                className="dj-btn dj-btn-ghost"
                style={{ width: '32px', height: '32px', padding: 0, borderRadius: '50%', background: 'var(--bg-t)' }}
              >
                <X size={14} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label className={lbl}>Departemen</label>
                <select className={ctrl} value={deptFilter} onChange={e => { setDeptFilter(e.target.value); setPage(1); }}>
                  <option value="">Semua Dept</option>
                  {depts.map(d => <option key={d.id} value={d.id}>{d.icon} {d.name}</option>)}
                </select>
              </div>

              <div>
                <label className={lbl}>Status</label>
                <div className="dj-pill-group dj-flex-wrap">
                  {[['','Semua'],['draft','Draft'],['submitted','Submitted'],['reviewed','Reviewed'],['approved','Approved'],['rejected','Rejected']].map(([v, l]) => (
                    <span
                      key={v}
                      onClick={() => { setStatusFilter(v); setPage(1); }}
                      className={`dj-pill ${statusFilter === v ? 'active' : ''}`}
                    >
                      {l}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className={lbl}>Prioritas</label>
                <div className="dj-pill-group">
                  {[['','Semua'],['critical','Critical'],['high','High'],['medium','Medium'],['low','Low']].map(([v, l]) => (
                    <span
                      key={v}
                      onClick={() => { setPriFilter(v); setPage(1); }}
                      className={`dj-pill ${priFilter === v ? 'active' : ''}`}
                    >
                      {l}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <label className={lbl}>Shift</label>
                <select className={ctrl} value={shiftFilter} onChange={e => { setShiftFilter(e.target.value); setPage(1); }}>
                  <option value="">Semua Shift</option>
                  {Object.entries(SHIFT_CFG).map(([v, c]) => <option key={v} value={v}>{c.ico} {c.label}</option>)}
                </select>
              </div>

              <div className="dj-grid dj-grid-cols-2 dj-gap-3">
                <div>
                  <label className={lbl}>Dari</label>
                  <input type="date" className={ctrl} value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1); }} />
                </div>
                <div>
                  <label className={lbl}>Sampai</label>
                  <input type="date" className={ctrl} value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1); }} />
                </div>
              </div>

              <div className="dj-flex dj-gap-2" style={{ paddingTop: '8px' }}>
                <button onClick={resetFilters} className={`${btnG} dj-flex-1 dj-justify-center`}>Reset</button>
                <button onClick={() => setFilterDrawerOpen(false)} className={`${btnP} dj-flex-1 dj-justify-center`}>Terapkan</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}