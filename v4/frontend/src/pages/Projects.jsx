import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, FolderKanban, Users, Calendar, MoreHorizontal, Trash2, Edit2, Eye, TrendingUp, CheckSquare, AlertCircle, Layers, X, Inbox, Filter } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { fmtDateShort } from '../utils/helpers';
import IosAlert from '../components/IosAlert';
import toast from 'react-hot-toast';

const STATUS_META = {
  active:    { bg: 'var(--fill-green)',  color: '#1A8A34',        label: 'Active' },
  on_hold:   { bg: 'var(--fill-yellow)', color: '#8A6500',         label: 'On Hold' },
  completed: { bg: 'var(--fill-blue)',   color: 'var(--ios-blue)', label: 'Completed' },
  archived:  { bg: 'var(--fill-2)',      color: 'var(--label-3)',  label: 'Archived' },
};

const PRIORITIES = {
  critical: { name: 'Critical', opacity: 1 },
  high:     { name: 'High',     opacity: 0.7 },
  medium:   { name: 'Medium',   opacity: 0.45 },
  low:      { name: 'Low',      opacity: 0.2 },
};

const EMOJI_ICONS = ['📁','🚀','⚡','🎯','💡','🔧','📊','🎨','🏗️','🌐','📱','🔒','🎮','💎','🛡️','🔬','🧩','🌟'];
const COLORS = ['#007AFF','#34C759','#FF3B30','#FF9500','#AF52DE','#FF2D55','#5AC8FA','#5856D6','#00C7BE','#FF6B35'];

// Hook for responsive detection
function useMediaQuery(query) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const listener = (e) => setMatches(e.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query]);
  return matches;
}

// ProjectCard untuk mobile
function ProjectCard({ project, canAdmin, onEdit, onDelete }) {
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const st = STATUS_META[project.status] || STATUS_META.active;
  const pri = PRIORITIES[project.priority] || PRIORITIES.medium;
  const isOverdue = project.due_date && new Date(project.due_date) < new Date() && project.status !== 'completed';

  return (
    <div
      onClick={() => navigate(`/projects/${project.id}`)}
      style={{
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--r-lg)',
        border: '1px solid var(--sep)',
        padding: '14px',
        cursor: 'pointer',
        transition: 'box-shadow .2s',
        boxShadow: 'var(--shadow-xs)',
      }}
      onMouseEnter={e => e.currentTarget.style.boxShadow = 'var(--shadow-md)'}
      onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow-xs)'}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, marginBottom: 10 }}>
        <div style={{
          width: 36,
          height: 36,
          borderRadius: 10,
          background: 'var(--fill-1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
          border: '1px solid var(--sep)',
        }}>
          <span style={{ fontSize: '1rem', filter: 'grayscale(100%)' }}>{project.icon || '📁'}</span>
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ fontSize: '.85rem', fontWeight: 700, color: 'var(--label)', letterSpacing: '-.01em', lineHeight: 1.3 }}>
            {project.name}
          </div>
          {project.description && (
            <div style={{
              fontSize: '.7rem',
              color: 'var(--label-2)',
              marginTop: 2,
              display: '-webkit-box',
              WebkitLineClamp: 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}>
              {project.description}
            </div>
          )}
        </div>
        {canAdmin && (
          <div style={{ position: 'relative', flexShrink: 0 }} onClick={e => { e.stopPropagation(); setMenu(v => !v); }}>
            <button style={{
              background: 'var(--fill-1)',
              border: '1px solid var(--sep)',
              cursor: 'pointer',
              color: 'var(--label-2)',
              padding: 4,
              borderRadius: 6,
              display: 'flex',
            }}>
              <MoreHorizontal size={14} />
            </button>
            {menu && (
              <div
                style={{
                  position: 'absolute',
                  right: 0,
                  top: 'calc(100% + 4px)',
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--sep)',
                  borderRadius: 'var(--r-md)',
                  boxShadow: 'var(--shadow-lg)',
                  minWidth: 140,
                  zIndex: 200,
                  overflow: 'hidden',
                }}
                onMouseLeave={() => setMenu(false)}
              >
                {[
                  { icon: <Eye size={12} />, label: 'Buka Board', action: () => { setMenu(false); navigate(`/projects/${project.id}`); } },
                  { icon: <Edit2 size={12} />, label: 'Edit', action: () => { setMenu(false); onEdit(project); } },
                  { icon: <Trash2 size={12} />, label: 'Hapus', danger: true, action: () => { setMenu(false); onDelete(project); } },
                ].map(({ icon, label, danger, action }) => (
                  <div
                    key={label}
                    onClick={e => { e.stopPropagation(); action(); }}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 12px',
                      fontSize: '.78rem',
                      fontWeight: 500,
                      cursor: 'pointer',
                      color: danger ? 'var(--ios-red)' : 'var(--label)',
                      transition: 'background .12s',
                    }}
                    onMouseEnter={e => { e.currentTarget.style.background = danger ? 'var(--fill-red)' : 'var(--fill-1)'; }}
                    onMouseLeave={e => { e.currentTarget.style.background = ''; }}
                  >
                    {icon} {label}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Status & Priority */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap', alignItems: 'center' }}>
        <span style={{
          padding: '2px 8px',
          borderRadius: 'var(--r-full)',
          fontSize: '.63rem',
          fontWeight: 700,
          background: st.bg,
          color: st.color,
          border: '1px solid var(--sep)',
        }}>
          {st.label}
        </span>
        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 4,
          fontSize: '.68rem',
          fontWeight: 600,
          color: 'var(--label)',
        }}>
          <span style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: 'var(--label)',
            opacity: pri.opacity,
          }} />
          {pri.name}
        </span>
      </div>

      {/* Meta info */}
      <div style={{
        display: 'flex',
        gap: 12,
        flexWrap: 'wrap',
        paddingTop: 8,
        borderTop: '1px solid var(--sep)',
      }}>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '.65rem', color: 'var(--label-3)', fontWeight: 500 }}>
          <CheckSquare size={11} style={{ color: 'var(--label-2)' }} />
          {project.task_count || 0} tasks
        </span>
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: '.65rem', color: 'var(--label-3)', fontWeight: 500 }}>
          <Users size={11} style={{ color: 'var(--label-2)' }} />
          {project.member_count || 0}
        </span>
        {project.due_date && (
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 3,
            fontSize: '.65rem',
            fontWeight: 500,
            color: isOverdue ? 'var(--ios-red)' : 'var(--label-3)',
          }}>
            <Calendar size={11} style={{ color: isOverdue ? 'var(--ios-red)' : 'var(--label-2)' }} />
            {fmtDateShort(project.due_date)}
          </span>
        )}
      </div>
    </div>
  );
}

// ProjectRow untuk desktop
function ProjectRow({ project, canAdmin, onEdit, onDelete }) {
  const navigate = useNavigate();
  const [menu, setMenu] = useState(false);
  const st = STATUS_META[project.status] || STATUS_META.active;
  const pri = PRIORITIES[project.priority] || PRIORITIES.medium;
  const isOverdue = project.due_date && new Date(project.due_date) < new Date() && project.status !== 'completed';

  return (
    <div
      onClick={() => navigate(`/projects/${project.id}`)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 12,
        padding: '12px 16px',
        background: 'var(--bg-secondary)',
        borderBottom: '1px solid var(--sep)',
        cursor: 'pointer',
        transition: 'background .15s',
      }}
      onMouseEnter={e => e.currentTarget.style.background = 'var(--fill-1)'}
      onMouseLeave={e => e.currentTarget.style.background = 'var(--bg-secondary)'}
    >
      {/* Color dot + Icon */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexShrink: 0 }}>
        <div style={{
          width: 8,
          height: 8,
          borderRadius: '50%',
          background: 'var(--label)',
          flexShrink: 0,
          opacity: pri.opacity,
        }} />
        <span style={{ fontSize: '1.1rem', width: 28, textAlign: 'center', filter: 'grayscale(100%)' }}>
          {project.icon || '📁'}
        </span>
      </div>

      {/* Name & Description */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontSize: '.85rem', fontWeight: 600, color: 'var(--label)', letterSpacing: '-.01em' }}>
          {project.name}
        </div>
        {project.description && (
          <div style={{
            fontSize: '.7rem',
            color: 'var(--label-3)',
            marginTop: 1,
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>
            {project.description}
          </div>
        )}
      </div>

      {/* Priority */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0, minWidth: 70 }}>
        <span style={{
          width: 6,
          height: 6,
          borderRadius: '50%',
          background: 'var(--label)',
          opacity: pri.opacity,
        }} />
        <span style={{ fontSize: '.7rem', fontWeight: 500, color: 'var(--label-2)' }}>{pri.name}</span>
      </div>

      {/* Status */}
      <span style={{
        padding: '2px 8px',
        borderRadius: 'var(--r-full)',
        fontSize: '.65rem',
        fontWeight: 600,
        background: st.bg,
        color: st.color,
        flexShrink: 0,
        minWidth: 80,
        textAlign: 'center',
      }}>
        {st.label}
      </span>

      {/* Task count */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: '.7rem', color: 'var(--label-3)', flexShrink: 0, minWidth: 40, justifyContent: 'center' }}>
        <CheckSquare size={12} style={{ color: 'var(--label-2)' }} />
        {project.task_count || 0}
      </div>

      {/* Members */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 3, fontSize: '.7rem', color: 'var(--label-3)', flexShrink: 0, minWidth: 50, justifyContent: 'center' }}>
        <Users size={12} style={{ color: 'var(--label-2)' }} />
        {project.member_count || 0}
      </div>

      {/* Due Date */}
      <div style={{
        fontSize: '.7rem',
        fontWeight: 500,
        color: isOverdue ? 'var(--ios-red)' : 'var(--label-3)',
        flexShrink: 0,
        minWidth: 70,
        textAlign: 'right',
      }}>
        {project.due_date ? (
          <span style={{ display: 'flex', alignItems: 'center', gap: 3, justifyContent: 'flex-end' }}>
            <Calendar size={11} style={{ color: isOverdue ? 'var(--ios-red)' : 'var(--label-2)' }} />
            {fmtDateShort(project.due_date)}
          </span>
        ) : '—'}
      </div>

      {/* Actions */}
      {canAdmin && (
        <div style={{ position: 'relative', flexShrink: 0 }} onClick={e => { e.stopPropagation(); setMenu(v => !v); }}>
          <button style={{
            background: 'var(--fill-1)',
            border: '1px solid var(--sep)',
            cursor: 'pointer',
            color: 'var(--label-3)',
            padding: 4,
            borderRadius: 6,
            display: 'flex',
          }}>
            <MoreHorizontal size={14} />
          </button>
          {menu && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                top: 'calc(100% + 4px)',
                background: 'var(--bg-secondary)',
                border: '1px solid var(--sep)',
                borderRadius: 'var(--r-md)',
                boxShadow: 'var(--shadow-lg)',
                minWidth: 140,
                zIndex: 200,
                overflow: 'hidden',
              }}
              onMouseLeave={() => setMenu(false)}
            >
              {[
                { icon: <Eye size={12} />, label: 'Buka Board', action: () => { setMenu(false); navigate(`/projects/${project.id}`); } },
                { icon: <Edit2 size={12} />, label: 'Edit', action: () => { setMenu(false); onEdit(project); } },
                { icon: <Trash2 size={12} />, label: 'Hapus', danger: true, action: () => { setMenu(false); onDelete(project); } },
              ].map(({ icon, label, danger, action }) => (
                <div
                  key={label}
                  onClick={e => { e.stopPropagation(); action(); }}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                    padding: '8px 12px',
                    fontSize: '.78rem',
                    fontWeight: 500,
                    cursor: 'pointer',
                    color: danger ? 'var(--ios-red)' : 'var(--label)',
                    transition: 'background .12s',
                  }}
                  onMouseEnter={e => { e.currentTarget.style.background = danger ? 'var(--fill-red)' : 'var(--fill-1)'; }}
                  onMouseLeave={e => { e.currentTarget.style.background = ''; }}
                >
                  {icon} {label}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// Project Modal
function ProjectModal({ project, onClose, onSave }) {
  const isEdit = !!project?.id;
  const [form, setForm] = useState({
    name: project?.name || '',
    description: project?.description || '',
    status: project?.status || 'active',
    priority: project?.priority || 'medium',
    color: project?.color || '#007AFF',
    icon: project?.icon || '📁',
    start_date: project?.start_date?.slice(0, 10) || '',
    due_date: project?.due_date?.slice(0, 10) || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const save = async () => {
    if (!form.name.trim()) { toast.error('Nama project wajib'); return; }
    setSaving(true);
    try {
      if (isEdit) await api.put(`/projects/${project.id}`, form);
      else await api.post('/projects', form);
      toast.success(isEdit ? 'Project diperbarui' : 'Project dibuat');
      onSave();
    } catch (e) { toast.error(e.response?.data?.message || 'Gagal'); }
    finally { setSaving(false); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.45)', zIndex: 500, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, backdropFilter: 'blur(6px)' }} onClick={onClose}>
      <div style={{ background: 'var(--bg-secondary)', borderRadius: 'var(--r-xl)', boxShadow: 'var(--shadow-xl)', width: '100%', maxWidth: 500, overflow: 'hidden', animation: 'modalIn .22s cubic-bezier(.175,.885,.32,1.275)', display: 'flex', flexDirection: 'column', maxHeight: '92vh' }} onClick={e => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '13px 16px 11px', borderBottom: '1px solid var(--sep)', flexShrink: 0 }}>
          <span style={{ fontWeight: 700, fontSize: '.9375rem' }}>{isEdit ? 'Edit Project' : '✨ Project Baru'}</span>
          <button onClick={onClose} style={{ background: 'var(--fill-2)', border: 'none', cursor: 'pointer', width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--label-2)' }}><X size={13} /></button>
        </div>
        <div style={{ padding: '14px 16px', overflowY: 'auto', flex: 1 }}>
          {[['Nama Project *','name','text','Nama project...'],['Deskripsi','description','textarea','Deskripsi singkat...']].map(([lbl, k, type, ph]) => (
            <div key={k} style={{ marginBottom: 12 }}>
              <label style={{ display: 'block', fontSize: '.72rem', fontWeight: 700, color: 'var(--label-2)', marginBottom: 4 }}>{lbl}</label>
              {type === 'textarea'
                ? <textarea className="form-ctrl" rows={2} value={form[k]} onChange={e => set(k, e.target.value)} placeholder={ph} />
                : <input className="form-ctrl" value={form[k]} onChange={e => set(k, e.target.value)} placeholder={ph} autoFocus={k === 'name' && !isEdit} />
              }
            </div>
          ))}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
            <div>
              <label style={{ display: 'block', fontSize: '.72rem', fontWeight: 700, color: 'var(--label-2)', marginBottom: 4 }}>Status</label>
              <select className="form-ctrl" value={form.status} onChange={e => set('status', e.target.value)}>
                <option value="active">Active</option><option value="on_hold">On Hold</option>
                <option value="completed">Completed</option><option value="archived">Archived</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '.72rem', fontWeight: 700, color: 'var(--label-2)', marginBottom: 4 }}>Prioritas</label>
              <select className="form-ctrl" value={form.priority} onChange={e => set('priority', e.target.value)}>
                {Object.entries(PRIORITIES).map(([value, { name }]) => (
                  <option key={value} value={value}>{name}</option>
                ))}
              </select>
            </div>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
            {[['Mulai', 'start_date'], ['Deadline', 'due_date']].map(([l, k]) => (
              <div key={k}>
                <label style={{ display: 'block', fontSize: '.72rem', fontWeight: 700, color: 'var(--label-2)', marginBottom: 4 }}>{l}</label>
                <input type="date" className="form-ctrl" value={form[k]} onChange={e => set(k, e.target.value)} />
              </div>
            ))}
          </div>
          <div style={{ marginBottom: 12 }}>
            <label style={{ display: 'block', fontSize: '.72rem', fontWeight: 700, color: 'var(--label-2)', marginBottom: 6 }}>Warna Tema</label>
            <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap', alignItems: 'center' }}>
              {COLORS.map(c => (
                <div key={c} onClick={() => set('color', c)} style={{ width: 26, height: 26, borderRadius: '50%', background: c, cursor: 'pointer', border: form.color === c ? '3px solid var(--label)' : '3px solid transparent', transform: form.color === c ? 'scale(1.2)' : 'scale(1)', transition: 'all .15s' }} />
              ))}
              <input type="color" value={form.color} onChange={e => set('color', e.target.value)} style={{ width: 26, height: 26, border: 'none', borderRadius: '50%', cursor: 'pointer', padding: 0 }} title="Custom" />
            </div>
          </div>
          <div>
            <label style={{ display: 'block', fontSize: '.72rem', fontWeight: 700, color: 'var(--label-2)', marginBottom: 6 }}>Icon</label>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {EMOJI_ICONS.map(ic => (
                <div key={ic} onClick={() => set('icon', ic)} style={{ width: 34, height: 34, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', cursor: 'pointer', background: form.icon === ic ? 'var(--fill-2)' : 'var(--fill-1)', border: form.icon === ic ? '2px solid var(--label)' : '2px solid transparent', transition: 'all .15s', filter: 'grayscale(100%)' }}>{ic}</div>
              ))}
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', padding: '11px 16px', borderTop: '1px solid var(--sep)', flexShrink: 0 }}>
          <button className="btn btn-ghost btn-sm btn-pill" onClick={onClose}>Batal</button>
          <button className="btn btn-primary btn-sm btn-pill" onClick={save} disabled={saving}>{saving ? 'Menyimpan…' : isEdit ? 'Update' : 'Buat Project'}</button>
        </div>
      </div>
    </div>
  );
}

export default function Projects() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusF, setStatusF] = useState('');
  const [modal, setModal] = useState(null);
  const [delTarget, setDelTarget] = useState(null);

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (q) params.q = q;
      if (statusF) params.status = statusF;
      const { data } = await api.get('/projects', { params });
      setProjects(data.rows || []);
    } catch { toast.error('Gagal memuat projects'); }
    finally { setLoading(false); }
  }, [q, statusF]);

  useEffect(() => { fetch(); }, [fetch]);

  const doDelete = async () => {
    try { await api.delete(`/projects/${delTarget.id}`); toast.success('Project dihapus'); setDelTarget(null); fetch(); }
    catch (e) { toast.error(e.response?.data?.message || 'Gagal'); }
  };

  const stats = {
    total: projects.length,
    active: projects.filter(p => p.status === 'active').length,
    completed: projects.filter(p => p.status === 'completed').length,
    overdue: projects.filter(p => p.due_date && new Date(p.due_date) < new Date() && p.status !== 'completed').length,
  };

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: isMobile ? '0 8px' : '0' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: isMobile ? 'flex-start' : 'center',
        justifyContent: 'space-between',
        marginBottom: 16,
        flexDirection: isMobile ? 'column' : 'row',
        gap: isMobile ? 10 : 0,
      }}>
        <div>
          <h2 style={{
            fontSize: isMobile ? '1.2rem' : '1.5rem',
            fontWeight: 700,
            letterSpacing: '-.02em',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            margin: 0,
          }}>
            <Inbox size={isMobile ? 20 : 24} style={{ color: 'var(--label)' }} /> Projects
          </h2>
          <p style={{ color: 'var(--label-2)', fontSize: '.8rem', margin: '4px 0 0' }}>
            {stats.total} projects · {stats.active} active
          </p>
        </div>
        {isAdmin && (
          <button
            className="btn btn-primary btn-sm btn-pill"
            onClick={() => setModal({})}
            style={{ width: isMobile ? '100%' : 'auto' }}
          >
            <Plus size={14} /> New Project
          </button>
        )}
      </div>

      {/* Stats bar */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
        gap: 8,
        marginBottom: 16,
      }}>
        {[
          { label: 'Total', icon: Inbox, count: stats.total },
          { label: 'Active', icon: TrendingUp, count: stats.active },
          { label: 'Done', icon: CheckSquare, count: stats.completed },
          { label: 'Overdue', icon: AlertCircle, count: stats.overdue, danger: stats.overdue > 0 },
        ].map(({ label, icon: Icon, count, danger }) => (
          <div
            key={label}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: isMobile ? '8px 10px' : '8px 14px',
              background: 'var(--bg-secondary)',
              borderRadius: 'var(--r-md)',
              border: '1px solid var(--sep)',
              fontSize: '.75rem',
              fontWeight: 500,
              color: danger ? 'var(--ios-red)' : 'var(--label-2)',
            }}
          >
            <Icon size={14} style={{ color: 'var(--label-2)' }} />
            <span style={{ fontWeight: 600, color: danger ? 'var(--ios-red)' : 'var(--label)' }}>{count}</span>
            <span>{label}</span>
          </div>
        ))}
      </div>

      {/* Filter bar */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        marginBottom: 16,
        padding: isMobile ? '8px' : '8px 12px',
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--r-lg)',
        border: '1px solid var(--sep)',
        flexWrap: 'wrap',
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          flex: 1,
          background: 'var(--fill-1)',
          borderRadius: 'var(--r-md)',
          padding: '6px 10px',
          minWidth: isMobile ? '100%' : 200,
          order: isMobile ? 1 : 0,
        }}>
          <Search size={14} style={{ color: 'var(--label-3)' }} />
          <input
            placeholder="Search projects..."
            value={q}
            onChange={e => setQ(e.target.value)}
            style={{
              border: 'none',
              background: 'none',
              outline: 'none',
              fontSize: '.8rem',
              width: '100%',
              color: 'var(--label)',
            }}
          />
        </div>

        <div style={{
          display: 'flex',
          gap: 4,
          flexWrap: 'wrap',
          order: isMobile ? 2 : 0,
          width: isMobile ? '100%' : 'auto',
          marginTop: isMobile ? 8 : 0,
        }}>
          {[['', 'All'], ['active', 'Active'], ['on_hold', 'Hold'], ['completed', 'Done'], ['archived', 'Archived']].map(([v, l]) => (
            <span
              key={v}
              onClick={() => setStatusF(v)}
              style={{
                padding: '4px 10px',
                borderRadius: 'var(--r-full)',
                fontSize: '.7rem',
                fontWeight: 600,
                cursor: 'pointer',
                background: statusF === v ? 'var(--label)' : 'transparent',
                color: statusF === v ? 'var(--bg-primary)' : 'var(--label-2)',
                transition: 'all .15s',
                border: statusF === v ? '1px solid var(--label)' : '1px solid transparent',
              }}
            >
              {l}
            </span>
          ))}
        </div>

        <Filter size={14} style={{ color: 'var(--label-3)', cursor: 'pointer', order: isMobile ? 0 : 3, marginLeft: isMobile ? 'auto' : 0 }} />
      </div>

      {/* Content */}
      {loading ? (
        <div className="empty"><div className="spinner" /><p className="tsm t3">Loading…</p></div>
      ) : projects.length === 0 ? (
        <div className="empty fade-up">
          <Inbox size={40} style={{ color: 'var(--label-3)' }} />
          <p className="fw6">No projects yet</p>
          <p className="tsm t3">{isAdmin ? 'Create your first project' : 'You haven\'t been added to any projects'}</p>
          {isAdmin && <button className="btn btn-primary btn-sm btn-pill mt12" onClick={() => setModal({})}><Plus size={13} /> New Project</button>}
        </div>
      ) : isMobile ? (
        // Mobile: Card grid
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr',
          gap: 10,
        }}>
          {projects.map(p => (
            <ProjectCard
              key={p.id}
              project={p}
              canAdmin={isAdmin}
              onEdit={proj => setModal(proj)}
              onDelete={proj => setDelTarget(proj)}
            />
          ))}
        </div>
      ) : (
        // Desktop: List table
        <div style={{
          background: 'var(--bg-secondary)',
          borderRadius: 'var(--r-lg)',
          border: '1px solid var(--sep)',
          overflow: 'hidden',
        }}>
          {/* Table header */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 16px',
            borderBottom: '1px solid var(--sep)',
            fontSize: '.68rem',
            fontWeight: 600,
            color: 'var(--label-3)',
            textTransform: 'uppercase',
            letterSpacing: '.04em',
            background: 'var(--fill-1)',
          }}>
            <div style={{ width: 8, flexShrink: 0 }} />
            <div style={{ width: 28, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>Project</div>
            <div style={{ minWidth: 70, textAlign: 'center' }}>Priority</div>
            <div style={{ minWidth: 80, textAlign: 'center' }}>Status</div>
            <div style={{ minWidth: 40, textAlign: 'center' }}>Tasks</div>
            <div style={{ minWidth: 50, textAlign: 'center' }}>Members</div>
            <div style={{ minWidth: 70, textAlign: 'right' }}>Due Date</div>
            {isAdmin && <div style={{ width: 30 }} />}
          </div>

          {/* Project rows */}
          {projects.map(p => (
            <ProjectRow
              key={p.id}
              project={p}
              canAdmin={isAdmin}
              onEdit={proj => setModal(proj)}
              onDelete={proj => setDelTarget(proj)}
            />
          ))}
        </div>
      )}

      {modal !== null && <ProjectModal project={modal} onClose={() => setModal(null)} onSave={() => { setModal(null); fetch(); }} />}
      <IosAlert open={!!delTarget} title="Delete Project?" message={`"${delTarget?.name}" and all its data will be permanently deleted.`} onCancel={() => setDelTarget(null)} onConfirm={doDelete} confirmLabel="Delete" destructive />
    </div>
  );
}