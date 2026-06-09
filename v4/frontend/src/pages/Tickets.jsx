import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search, ArrowRight, Ticket, Filter } from 'lucide-react';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { tid, ago, statusBadge, jobBadge } from '../utils/helpers';
import PriorityIcon from '../components/PriorityIcon';
import { WaIconLink } from '../components/WaBtn';
import IosAlert from '../components/IosAlert';

// Helper hook for mobile detection
function useMediaQuery(query) {
  const [matches, setMatches] = useState(false);
  useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) setMatches(media.matches);
    const listener = () => setMatches(media.matches);
    media.addEventListener('change', listener);
    return () => media.removeEventListener('change', listener);
  }, [matches, query]);
  return matches;
}

export default function Tickets() {
  const { isAdmin, isExecutor } = useAuth();
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width: 768px)');

  const [tickets, setTickets] = useState([]);
  const [executors, setExecutors] = useState([]);
  const [total, setTotal] = useState(0);
  const [pages, setPages] = useState(1);
  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [priority, setPriority] = useState('');
  const [executorF, setExecutorF] = useState('');
  const [sort, setSort] = useState('newest');
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [deleteId, setDeleteId] = useState(null);

  useEffect(() => {
    if (isAdmin) {
      api.get('/users/executors')
        .then(r => setExecutors(r.data))
        .catch(() => {});
    }
  }, [isAdmin]);

  useEffect(() => {
    fetchData();
  }, [q, status, priority, executorF, sort, filter, page]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params = {
        q,
        status,
        priority,
        sort,
        filter,
        page,
        limit: 15,
      };
      if (executorF) params.executor_id = executorF;

      const { data } = await api.get('/tickets', { params });
      setTickets(data.rows);
      setTotal(data.total);
      setPages(data.pages);
    } catch (err) {
      console.error('Failed to fetch tickets', err);
    } finally {
      setLoading(false);
    }
  };

  const doDelete = async () => {
    if (!deleteId) return;
    try {
      await api.delete(`/tickets/${deleteId}`);
      fetchData();
    } catch (err) {
      console.error('Delete failed', err);
    }
    setDeleteId(null);
  };

  const changeFilter = (newFilter) => {
    setFilter(newFilter);
    setPage(1);
  };

  // Helper to format date for card
  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div>
      {/* Header */}
      <div className="fb mb20" style={{ flexWrap: 'wrap', gap: 12, marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: isMobile ? '1.1rem' : '1.25rem', fontWeight: 800, letterSpacing: '-.02em' }}>
            {isExecutor ? 'My Assignments' : 'Tickets'}
          </h2>
          <p className="t3 tsm" style={{ fontSize: isMobile ? '0.7rem' : '0.8rem' }}>
            {isExecutor
              ? 'Tiket yang ditugaskan kepada Anda'
              : 'Kelola IT support tickets'}
          </p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary btn-sm btn-pill">
          <Plus size={14} /> New Ticket
        </Link>
      </div>

      <div className="card fade-up s1">
        {/* Card header with filter toggle */}
        <div className="card-hdr" style={{ flexWrap: 'wrap', gap: 8 }}>
          <div className="fc g10">
            <span className="card-title" style={{ fontSize: isMobile ? '0.9rem' : '1rem' }}>
              {filter === 'my' ? 'Tiket Saya' : isExecutor ? 'My Assignments' : 'Semua Tiket'}
            </span>
            <span className="badge badge-neutral" style={{ fontSize: isMobile ? '0.7rem' : '0.8rem' }}>{total}</span>
          </div>
          {isAdmin && (
            <div className="segmented" style={{ fontSize: isMobile ? '0.7rem' : '0.8rem' }}>
              <button
                className={`seg-btn ${filter !== 'my' ? 'active' : ''}`}
                onClick={() => changeFilter('all')}
              >
                All
              </button>
              <button
                className={`seg-btn ${filter === 'my' ? 'active' : ''}`}
                onClick={() => changeFilter('my')}
              >
                Mine
              </button>
            </div>
          )}
        </div>

        {/* Filter bar – responsive layout */}
        <div className="filter-bar" style={{ 
          flexWrap: 'wrap', 
          gap: isMobile ? '6px' : '8px',
          padding: isMobile ? '0.5rem' : '0.75rem'
        }}>
          <div className="search-bar" style={{ flex: '1 1 200px' }}>
            <span className="search-ico"><Search size={14} /></span>
            <input
              placeholder="Search tickets…"
              value={q}
              onChange={e => { setQ(e.target.value); setPage(1); }}
              style={{ fontSize: isMobile ? '0.75rem' : '0.85rem' }}
            />
          </div>

          <div className="pills" style={{ gap: '4px' }}>
            {[
              ['', 'All'],
              ['waiting', 'Waiting'],
              ['accepted', 'Accepted'],
              ['close', 'Closed'],
            ].map(([v, l]) => (
              <span
                key={v}
                className={`pill ${status === v ? 'active' : ''}`}
                onClick={() => { setStatus(v); setPage(1); }}
                style={{ fontSize: isMobile ? '0.7rem' : '0.75rem', padding: isMobile ? '4px 10px' : '5px 12px' }}
              >
                {l}
              </span>
            ))}
          </div>

          <div className="pills" style={{ gap: '4px' }}>
            {[
              ['', 'Semua'],
              ['high', '🔴 High'],
              ['medium', '🟡 Med'],
              ['low', '🟢 Low'],
            ].map(([v, l]) => (
              <span
                key={v}
                className={`pill ${priority === v ? 'active' : ''}`}
                onClick={() => { setPriority(v); setPage(1); }}
                style={{ fontSize: isMobile ? '0.7rem' : '0.75rem', padding: isMobile ? '4px 10px' : '5px 12px' }}
              >
                {l}
              </span>
            ))}
          </div>

          {isAdmin && executors.length > 0 && (
            <div className="fc g6" style={{ marginLeft: isMobile ? '0' : 'auto' }}>
              <Filter size={13} className="t3" />
              <select
                className="form-ctrl"
                style={{ width: 'auto', fontSize: isMobile ? '0.7rem' : '0.75rem' }}
                value={executorF}
                onChange={e => { setExecutorF(e.target.value); setPage(1); }}
              >
                <option value="">Semua Executor</option>
                {executors.map(ex => (
                  <option key={ex.id} value={ex.id}>{ex.name}</option>
                ))}
              </select>
            </div>
          )}

          <select
            className="form-ctrl"
            style={{ width: 'auto', fontSize: isMobile ? '0.7rem' : '0.75rem', marginLeft: isMobile ? '0' : 'auto' }}
            value={sort}
            onChange={e => setSort(e.target.value)}
          >
            <option value="newest">Terbaru</option>
            <option value="oldest">Terlama</option>
            <option value="updated">Updated</option>
            <option value="priority">Prioritas</option>
          </select>
        </div>

        {/* Tickets display: Table on desktop, Cards on mobile */}
        {loading ? (
          <div className="empty"><div className="spinner" /></div>
        ) : tickets.length === 0 ? (
          <div className="empty">
            <div className="empty-ico"><Ticket size={24} /></div>
            <h5 style={{ fontSize: isMobile ? '0.9rem' : '1rem' }}>Tidak ada tiket</h5>
            <Link to="/tickets/new" className="btn btn-primary btn-sm mt12 btn-pill"><Plus size={13} /> New Ticket</Link>
          </div>
        ) : isMobile ? (
          // Mobile: Card list
          <div style={{ padding: '0.75rem' }}>
            {tickets.map(t => {
              const sb = statusBadge(t.status);
              const jb = jobBadge(t.job_status);
              return (
                <div
                  key={t.id}
                  className="card"
                  style={{
                    marginBottom: '0.75rem',
                    padding: '1rem',
                    borderRadius: 'var(--r-lg)',
                    background: 'var(--bg-secondary)',
                    border: '1px solid var(--sep)',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                  }}
                  onClick={() => navigate(`/tickets/${t.id}`)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.5rem' }}>
                    <div>
                      <span style={{ fontSize: '0.7rem', fontWeight: 600, color: 'var(--label-3)' }}>{tid(t.id)}</span>
                      <h4 style={{ fontSize: '0.9rem', fontWeight: 700, margin: '2px 0 4px', color: 'var(--label)' }}>{t.title}</h4>
                      <div className="txs t3" style={{ fontSize: '0.7rem' }}>{t.category}</div>
                    </div>
                    <div className="fc g4">
                      <PriorityIcon p={t.priority} />
                      <span className={`badge ${sb.cls}`} style={{ fontSize: '0.65rem' }}>{sb.label}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '0.5rem', fontSize: '0.7rem', color: 'var(--label-2)' }}>
                    {(isAdmin || isExecutor) && (
                      <div className="fc g5" style={{ alignItems: 'center' }}>
                        <span>👤 {t.rname || '—'}</span>
                        <WaIconLink no={t.rno_wa || t.no_wa_user} />
                      </div>
                    )}
                    {isAdmin && (
                      <div>⚙️ {t.executor_name || '—'}</div>
                    )}
                    <div>📍 {t.lokasi || '—'}</div>
                    <div className={`badge ${jb.cls}`} style={{ fontSize: '0.65rem' }}>{jb.label}</div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', borderTop: '1px solid var(--sep)', paddingTop: '0.5rem' }}>
                    <span style={{ fontSize: '0.65rem', color: 'var(--label-3)' }}>Update: {ago(t.updated_at)}</span>
                    {isAdmin && (
                      <button
                        className="btn btn-danger btn-icon btn-sm"
                        onClick={(e) => { e.stopPropagation(); setDeleteId(t.id); }}
                        style={{ padding: '4px', background: 'transparent', border: 'none', cursor: 'pointer' }}
                      >
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={14} height={14}>
                          <polyline points="3 6 5 6 21 6" />
                          <path d="M19 6l-1 14H6L5 6" />
                          <path d="M10 11v6M14 11v6" />
                          <path d="M9 6V4h6v2" />
                        </svg>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          // Desktop: Table
          <div className="tbl-wrap" style={{ overflowX: 'auto' }}>
            <table style={{ minWidth: 640 }}>
              <thead>
                <tr>
                  <th>ID</th><th>Judul</th>
                  {(isAdmin || isExecutor) && <th>Requester</th>}
                  {isAdmin && <th>Executor</th>}
                  <th>Prioritas</th><th>Status</th><th>Job</th><th>Lokasi</th><th>Update</th><th></th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(t => {
                  const sb = statusBadge(t.status);
                  const jb = jobBadge(t.job_status);
                  return (
                    <tr key={t.id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/tickets/${t.id}`)}>
                      <td className="td-id">{tid(t.id)}</td>
                      <td style={{ maxWidth: 200 }}>
                        <div className="trunc fw6 tsm">{t.title}</div>
                        <div className="trunc txs t3">{t.category}</div>
                      </td>
                      {(isAdmin || isExecutor) && (
                        <td><div className="fc g5"><span className="tsm trunc" style={{ maxWidth: 75 }}>{t.rname || '—'}</span><WaIconLink no={t.rno_wa || t.no_wa_user} /></div></td>
                      )}
                      {isAdmin && <td className="td-muted tsm">{t.executor_name || <span className="t3 txs">—</span>}</td>}
                      <td><PriorityIcon p={t.priority} /></td>
                      <td><span className={`badge ${sb.cls}`}>{sb.label}</span></td>
                      <td><span className={`badge ${jb.cls}`}>{jb.label}</span></td>
                      <td className="td-muted txs" style={{ maxWidth: 100 }}><div className="trunc">{t.lokasi || '—'}</div></td>
                      <td className="td-muted txs">{ago(t.updated_at)}</td>
                      <td onClick={e => e.stopPropagation()}>
                        {isAdmin && (
                          <button className="btn btn-danger btn-icon btn-sm" onClick={() => setDeleteId(t.id)} title="Hapus">
                            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} width={12} height={12}>
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6l-1 14H6L5 6" />
                              <path d="M10 11v6M14 11v6" />
                              <path d="M9 6V4h6v2" />
                            </svg>
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {pages > 1 && (
          <div className="fb" style={{ padding: '10px 16px', borderTop: '1px solid var(--sep)', flexWrap: 'wrap', gap: 8 }}>
            <span className="txs t3" style={{ fontSize: isMobile ? '0.65rem' : '0.7rem' }}>{tickets.length} of {total}</span>
            <div className="pager">
              <button className="pg-btn" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹</button>
              {Array.from({ length: Math.min(pages, 7) }, (_, i) => i + 1).map(i => (
                <button key={i} className={`pg-btn ${i === page ? 'active' : ''}`} onClick={() => setPage(i)} style={{ fontSize: isMobile ? '0.7rem' : '0.8rem' }}>{i}</button>
              ))}
              <button className="pg-btn" disabled={page >= pages} onClick={() => setPage(p => p + 1)}>›</button>
            </div>
          </div>
        )}
      </div>

      {/* Delete confirmation modal */}
      <IosAlert
        open={!!deleteId}
        title="Hapus Ticket?"
        message="Tindakan ini tidak bisa dibatalkan. Semua data terkait ticket ini akan dihapus permanen."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        onConfirm={doDelete}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}