import { useState, useEffect } from 'react';
import { UserPlus, Search, Pencil, Trash2, X, Save, AlertCircle, Users as UsersIcon, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { initials, fmtDate, roleBadge } from '../utils/helpers';
import { WaIconLink } from '../components/WaBtn';
import IosAlert from '../components/IosAlert';

const EMPTY = { nip:'', name:'', email:'', no_wa:'', password:'', role:'user', status:'active' };

function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(query);
    setMatches(media.matches);
    const listener = () => setMatches(media.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [query]);
  return matches;
}

const AV_COLORS = ['#007AFF','#34C759','#FF9500','#AF52DE','#FF2D55','#5856D6','#5AC8FA','#FF3B30','#00C7BE','#FF6B35'];
function avColor(str='') { let h=0; for(const c of str) h=(h*31+c.charCodeAt(0))&0xFFFFFF; return AV_COLORS[Math.abs(h)%AV_COLORS.length]; }

/* Mobile user card */
function UserCard({ u, me, onEdit, onDelete }) {
  const rb = roleBadge(u.role);
  const color = avColor(u.name || '');
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--sep)',
      borderRadius: 'var(--r-lg)',
      padding: '14px',
      display: 'flex',
      gap: 12,
      alignItems: 'flex-start',
    }}>
      <div style={{
        width: 42, height: 42, borderRadius: '50%', flexShrink: 0,
        background: color, color: '#fff', fontWeight: 800, fontSize: '.9rem',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>{initials(u.name)}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6, marginBottom: 4 }}>
          <div style={{ fontWeight: 700, fontSize: '.875rem' }}>{u.name}</div>
          <div style={{ display: 'flex', gap: 6 }}>
            <span className={`badge ${rb.cls}`} style={{ fontSize: '.6rem' }}>{rb.label}</span>
            <span className={`badge ${u.status==='active'?'badge-complete':'badge-danger'}`} style={{ fontSize: '.6rem' }}>
              {u.status==='active'?'Active':'Inactive'}
            </span>
          </div>
        </div>
        {u.nip && <div style={{ fontSize: '.72rem', color: 'var(--label-3)', marginBottom: 2 }}>NIP: {u.nip}</div>}
        {u.email && <div style={{ fontSize: '.72rem', color: 'var(--label-3)', marginBottom: 2 }}>{u.email}</div>}
        {u.no_wa && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '.72rem', color: 'var(--label-3)', marginBottom: 4 }}>
            <span>{u.no_wa}</span>
            <WaIconLink no={u.no_wa}/>
          </div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, paddingTop: 6, borderTop: '1px solid var(--sep)' }}>
          <span style={{ fontSize: '.65rem', color: 'var(--label-3)' }}>🎫 {u.ticket_count||0} tiket · Bergabung {fmtDate(u.created_at).split(',')[0]}</span>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-secondary btn-icon btn-sm" onClick={() => onEdit(u)} title="Edit">
              <Pencil size={12}/>
            </button>
            {u.id !== me?.id && (
              <button className="btn btn-danger btn-icon btn-sm" onClick={() => onDelete(u)} title="Hapus">
                <Trash2 size={12}/>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Users() {
  const { user: me } = useAuth();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [users,        setUsers]        = useState([]);
  const [total,        setTotal]        = useState(0);
  const [pages,        setPages]        = useState(1);
  const [page,         setPage]         = useState(1);
  const [q,            setQ]            = useState('');
  const [roleF,        setRoleF]        = useState('');
  const [statusF,      setStatusF]      = useState('');
  const [loading,      setLoading]      = useState(true);
  const [modal,        setModal]        = useState(null);
  const [form,         setForm]         = useState(EMPTY);
  const [busy,         setBusy]         = useState(false);
  const [err,          setErr]          = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => { fetchData(); }, [q, roleF, statusF, page]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/users', { params: { q, role:roleF, status:statusF, page, limit:15 } });
      setUsers(data.rows); setTotal(data.total); setPages(data.pages);
    } catch {} finally { setLoading(false); }
  };

  const openCreate = () => { setForm(EMPTY); setErr(''); setModal('create'); };
  const openEdit   = (u) => {
    setForm({ nip:u.nip, name:u.name, email:u.email||'', no_wa:u.no_wa||'', password:'', role:u.role, status:u.status });
    setErr(''); setModal(u);
  };

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      if (modal === 'create') await api.post('/users', form);
      else await api.put(`/users/${modal.id}`, form);
      toast.success(modal === 'create' ? 'User dibuat' : 'User diperbarui');
      setModal(null); fetchData();
    } catch (ex) { setErr(ex.response?.data?.message || 'Gagal'); }
    finally { setBusy(false); }
  };

  const doRemove = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/users/${deleteTarget.id}`);
      toast.success('User dihapus'); fetchData();
    } catch (ex) { toast.error(ex.response?.data?.message || 'Hapus gagal'); }
    setDeleteTarget(null);
  };

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const statCounts = {
    total:    total,
    admin:    users.filter(u => u.role === 'admin').length,
    executor: users.filter(u => u.role === 'executor').length,
    user:     users.filter(u => u.role === 'user').length,
    '4g3s':   users.filter(u => u.role === '4g3s').length,
  };

  return (
    <div>
      <div className="fb mb20">
        <div>
          <h2 style={{ fontSize: isMobile ? '1.1rem' : '1.25rem', fontWeight:800, letterSpacing:'-.02em' }}>Users</h2>
          <p className="t3 tsm">Kelola akun sistem</p>
        </div>
        <button className="btn btn-primary btn-sm btn-pill" onClick={openCreate}>
          <UserPlus size={14}/> Tambah User
        </button>
      </div>

      {/* Stats */}
      <div className="stat-grid mb16 fade-up s1" style={{ gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(5,1fr)' }}>
        {[
          { label:'Total',    val:statCounts.total,      bg:'var(--fill-blue)',   c:'var(--ios-blue)' },
          { label:'Admin',    val:statCounts.admin,      bg:'var(--fill-purple)', c:'var(--ios-purple)' },
          { label:'Executor', val:statCounts.executor,   bg:'var(--fill-teal)',   c:'#007A88' },
          { label:'User',     val:statCounts.user,       bg:'var(--fill-green)',  c:'var(--ios-green)' },
          { label:'4G3S',     val:statCounts['4g3s'],    bg:'var(--fill-orange)', c:'var(--ios-orange)' },
        ].map(({ label, val, bg, c }) => (
          <div key={label} className="stat-card">
            <div className="stat-ico" style={{ background:bg, color:c }}><UsersIcon size={18}/></div>
            <div className="stat-val">{val}</div>
            <div className="stat-lbl">{label}</div>
          </div>
        ))}
      </div>

      <div className="card fade-up s2">
        <div className="card-hdr"><span className="card-title">Semua Akun</span></div>
        <div className="filter-bar" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div className="search-bar" style={{ flex: '1 1 180px' }}>
            <span className="search-ico"><Search size={14}/></span>
            <input placeholder="Search users…" value={q} onChange={e => { setQ(e.target.value); setPage(1); }}/>
          </div>
          <div className="pills" style={{ flexWrap: 'wrap', gap: 4 }}>
            {[['','All'],['admin','Admin'],['executor','Executor'],['user','User'],['4g3s','4G3S']].map(([v,l]) => (
              <span key={v} className={`pill ${roleF===v?'active':''}`} onClick={() => { setRoleF(v); setPage(1); }}>{l}</span>
            ))}
          </div>
          <div className="pills" style={{ flexWrap: 'wrap', gap: 4 }}>
            {[['','Semua'],['active','Active'],['inactive','Inactive']].map(([v,l]) => (
              <span key={v} className={`pill ${statusF===v?'active':''}`} onClick={() => { setStatusF(v); setPage(1); }}>{l}</span>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="empty"><div className="spinner"/></div>
        ) : users.length === 0 ? (
          <div className="empty">
            <div className="empty-ico"><UsersIcon size={22}/></div>
            <h5>Tidak ada user</h5>
          </div>
        ) : isMobile ? (
          /* Mobile: card layout */
          <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {users.map(u => (
              <UserCard key={u.id} u={u} me={me} onEdit={openEdit} onDelete={setDeleteTarget}/>
            ))}
          </div>
        ) : (
          /* Desktop: table */
          <div className="tbl-wrap">
            <table>
              <thead>
                <tr>
                  <th>User</th><th>NIP</th><th>Email</th><th>No WA</th>
                  <th>Role</th><th>Status</th><th>Tiket</th><th>Bergabung</th><th>Aksi</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => {
                  const rb = roleBadge(u.role);
                  return (
                    <tr key={u.id}>
                      <td>
                        <div className="fc g8">
                          <div className="avatar av-sm">{initials(u.name)}</div>
                          <span className="fw6 tsm">{u.name}</span>
                        </div>
                      </td>
                      <td className="td-id">{u.nip}</td>
                      <td className="td-muted tsm">{u.email||'—'}</td>
                      <td>
                        {u.no_wa ? (
                          <div className="fc g6">
                            <span className="tsm t2">{u.no_wa}</span>
                            <WaIconLink no={u.no_wa}/>
                          </div>
                        ) : <span className="t3 txs">—</span>}
                      </td>
                      <td><span className={`badge ${rb.cls}`}>{rb.label}</span></td>
                      <td>
                        <span className={`badge ${u.status==='active'?'badge-complete':'badge-danger'}`}>
                          {u.status==='active'?'Active':'Inactive'}
                        </span>
                      </td>
                      <td className="td-muted">{u.ticket_count||0}</td>
                      <td className="td-muted tsm">{fmtDate(u.created_at).split(',')[0]}</td>
                      <td>
                        <div className="fc g4">
                          <button className="btn btn-secondary btn-icon btn-sm" onClick={() => openEdit(u)} title="Edit">
                            <Pencil size={12}/>
                          </button>
                          {u.id !== me?.id && (
                            <button className="btn btn-danger btn-icon btn-sm" onClick={() => setDeleteTarget(u)} title="Hapus">
                              <Trash2 size={12}/>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {pages > 1 && (
          <div className="fb" style={{ padding:'10px 16px', borderTop:'1px solid var(--sep)' }}>
            <span className="txs t3">{users.length} of {total}</span>
            <div className="pager">
              <button className="pg-btn" disabled={page<=1} onClick={() => setPage(p=>p-1)}>‹</button>
              {Array.from({ length:Math.min(pages,7) },(_,i)=>i+1).map(i => (
                <button key={i} className={`pg-btn ${i===page?'active':''}`} onClick={() => setPage(i)}>{i}</button>
              ))}
              <button className="pg-btn" disabled={page>=pages} onClick={() => setPage(p=>p+1)}>›</button>
            </div>
          </div>
        )}
      </div>

      {/* Create / Edit Modal */}
      {modal !== null && (
        <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-hdr">
              <h3>{modal === 'create' ? 'Tambah User' : `Edit: ${modal.name}`}</h3>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setModal(null)}><X size={16}/></button>
            </div>
            <form onSubmit={submit}>
              <div className="modal-body">
                {err && <div className="alert alert-danger mb16"><AlertCircle size={15}/><span>{err}</span></div>}
                <div className="grid2">
                  <div className="form-group">
                    <label className="form-lbl">NIP <span className="req">*</span></label>
                    <input className="form-ctrl" value={form.nip} onChange={e => set('nip', e.target.value)}
                      required disabled={modal !== 'create'} style={modal !== 'create' ? { opacity:.5, cursor:'not-allowed' } : {}}/>
                  </div>
                  <div className="form-group">
                    <label className="form-lbl">Nama Lengkap <span className="req">*</span></label>
                    <input className="form-ctrl" value={form.name} onChange={e => set('name', e.target.value)} required/>
                  </div>
                </div>
                <div className="grid2">
                  <div className="form-group">
                    <label className="form-lbl">Email</label>
                    <input type="email" className="form-ctrl" value={form.email} onChange={e => set('email', e.target.value)}/>
                  </div>
                  <div className="form-group">
                    <label className="form-lbl">No. WhatsApp</label>
                    <div className="inp-ico">
                      <span className="ico-l"><Phone size={14}/></span>
                      <input className="form-ctrl" readOnly placeholder="628xx" value={form.no_wa} onChange={e => set('no_wa', e.target.value)}/>
                    </div>
                  </div>
                </div>
                <div className="grid2">
                  <div className="form-group">
                    <label className="form-lbl">Role</label>
                    <select className="form-ctrl" value={form.role} onChange={e => set('role', e.target.value)}>
                      <option value="user">User</option>
                      <option value="4g3s">4G3S (Maintenance)</option>
                      {/* Executor dapat didaftarkan sebagai member project */}
                      <option value="executor">Executor</option>
                      <option value="admin">Admin</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-lbl">Status</label>
                    <select className="form-ctrl" value={form.status} onChange={e => set('status', e.target.value)}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </div>
                </div>
                {form.role === 'executor' && (
                  <div style={{
                    background: 'var(--fill-blue)', borderRadius: 'var(--r-md)',
                    padding: '10px 12px', marginBottom: 12, fontSize: '.75rem',
                    color: 'var(--ios-blue)', display: 'flex', alignItems: 'center', gap: 8
                  }}>
                    <span>ℹ️</span>
                    <span><b>Executor</b> dapat didaftarkan sebagai member project dan di-assign ke tasks.</span>
                  </div>
                )}
                {form.role === '4g3s' && (
                  <div style={{
                    background: 'var(--fill-orange)', borderRadius: 'var(--r-md)',
                    padding: '10px 12px', marginBottom: 12, fontSize: '.75rem',
                    color: 'var(--ios-orange)', display: 'flex', alignItems: 'center', gap: 8
                  }}>
                    <span>⚙️</span>
                    <span><b>4G3S</b> adalah personil maintenance. User ini dapat akses menu Maintenance, input record, dan handling problem.</span>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-lbl">
                    Password {modal !== 'create' && <span className="t3 fw5">(kosong = tidak ubah)</span>}
                  </label>
                  <input type="password" className="form-ctrl" value={form.password}
                    onChange={e => set('password', e.target.value)}
                    required={modal === 'create'} placeholder={modal !== 'create' ? '••••••••' : ''}/>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary btn-pill" onClick={() => setModal(null)}>Batal</button>
                <button type="submit" className="btn btn-primary btn-pill" disabled={busy}>
                  {busy ? <span className="spinner spinner-sm"/> : <Save size={14}/>}
                  {modal === 'create' ? ' Buat' : ' Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <IosAlert
        open={!!deleteTarget}
        title={`Hapus ${deleteTarget?.name}?`}
        message="Akun ini akan dihapus permanen beserta semua data terkait."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        onConfirm={doRemove}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}