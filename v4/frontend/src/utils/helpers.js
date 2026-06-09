export const tid = (id) => 'TKT-' + String(id).padStart(5, '0');

export const ago = (ts) => {
  const d = (Date.now() - new Date(ts).getTime()) / 1000;
  if (d < 60)     return `${Math.floor(d)}d ago`;
  if (d < 3600)   return `${Math.floor(d/60)}m ago`;
  if (d < 86400)  return `${Math.floor(d/3600)}j ago`;
  if (d < 604800) return `${Math.floor(d/86400)}h ago`;
  return new Date(ts).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' });
};

export const fmtDate = (ts) =>
  ts ? new Date(ts).toLocaleDateString('id-ID', {
    day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit'
  }) : '—';

export const fmtDateShort = (ts) =>
  ts ? new Date(ts).toLocaleDateString('id-ID', { day:'2-digit', month:'short', year:'numeric' }) : '—';

export const initials = (name = '') => {
  const p = name.trim().split(' ');
  return ((p[0]?.[0] || '') + (p[1]?.[0] || '')).toUpperCase();
};

export const statusBadge = (s) => ({
  waiting:  { label: 'Waiting',  cls: 'badge-waiting' },
  accepted: { label: 'Accepted', cls: 'badge-accepted' },
  close:    { label: 'Closed',   cls: 'badge-close' },
}[s] || { label: s, cls: 'badge-neutral' });

export const jobBadge = (s) => ({
  pending:     { label: 'Pending',     cls: 'badge-pending' },
  on_progress: { label: 'In Progress', cls: 'badge-on_progress' },
  complete:    { label: 'Complete',    cls: 'badge-complete' },
}[s] || { label: s, cls: 'badge-neutral' });

export const roleBadge = (r) => ({
  admin:    { label: 'Admin',    cls: 'badge-purple' },
  executor: { label: 'Executor', cls: 'badge-executor' },
  user:     { label: 'User',     cls: 'badge-accepted' },
  '4g3s':   { label: '4G3S',    cls: 'badge-on_progress' },
}[r] || { label: r, cls: 'badge-neutral' });

export const priorityLabel = (p) => ({
  high:   { label: '🔴 High',   cls: 'pri-h' },
  medium: { label: '🟡 Medium', cls: 'pri-m' },
  low:    { label: '🟢 Low',   cls: 'pri-l' },
}[p] || { label: p, cls: '' });
