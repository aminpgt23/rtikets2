import { useState, useEffect } from 'react';
import { Activity as ActivityIcon, Ticket, ArrowRight, Clock, User, ChevronLeft, ChevronRight, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { ago, initials } from '../utils/helpers';

// Hook untuk responsive detection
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

export default function Activity() {
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [logs,    setLogs]    = useState([]);
  const [loading, setLoading] = useState(true);
  const [page,    setPage]    = useState(1);
  const [total,   setTotal]   = useState(0);

  useEffect(() => { fetchLogs(); }, [page]);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tickets', { params: { sort:'updated', limit:20, page } });
      setLogs(data.rows||[]); setTotal(data.total||0);
    } catch {} finally { setLoading(false); }
  };

  const totalPages = Math.ceil(total / 20);

  // Status color mapping monokrom
  const getStatusStyle = (status) => {
    const styles = {
      open: { bg: 'var(--fill-1)', color: 'var(--label)', border: 'var(--sep)' },
      in_progress: { bg: 'var(--fill-1)', color: 'var(--label)', border: 'var(--sep)' },
      resolved: { bg: 'var(--fill-2)', color: 'var(--label-2)', border: 'var(--sep)' },
      closed: { bg: 'var(--fill-2)', color: 'var(--label-3)', border: 'var(--sep)' },
    };
    return styles[status] || styles.open;
  };

  const getStatusLabel = (status) => {
    const labels = {
      open: 'Open',
      in_progress: 'In Progress',
      resolved: 'Resolved',
      closed: 'Closed',
    };
    return labels[status] || status;
  };

  return (
    <div style={{ maxWidth: 780, margin: '0 auto', padding: isMobile ? '0 8px' : '0' }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: isMobile ? 'flex-start' : 'center',
        justifyContent: 'space-between',
        marginBottom: 20,
        flexDirection: isMobile ? 'column' : 'row',
        gap: isMobile ? 12 : 0,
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
            <ActivityIcon size={isMobile ? 20 : 24} style={{ color: 'var(--label)' }} /> Activity
          </h2>
          <p style={{ color: 'var(--label-2)', fontSize: '.8rem', margin: '4px 0 0' }}>
            {total} total activities
          </p>
        </div>
        <button
          onClick={fetchLogs}
          disabled={loading}
          style={{
            padding: '8px 14px',
            borderRadius: 'var(--r-full)',
            border: '1px solid var(--sep)',
            background: 'var(--bg-secondary)',
            color: 'var(--label-2)',
            fontSize: '.78rem',
            fontWeight: 500,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            opacity: loading ? 0.5 : 1,
          }}
        >
          <RefreshCw size={13} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          Refresh
        </button>
      </div>

      {/* Activity List */}
      <div style={{
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--r-lg)',
        border: '1px solid var(--sep)',
        overflow: 'hidden',
      }}>
        {/* Table Header - Desktop */}
        {!isMobile && !loading && logs.length > 0 && (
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
            <div style={{ width: 32, flexShrink: 0 }} />
            <div style={{ flex: 1 }}>Activity</div>
            <div style={{ minWidth: 100, textAlign: 'center' }}>Ticket</div>
            <div style={{ minWidth: 90, textAlign: 'center' }}>Status</div>
            <div style={{ minWidth: 70, textAlign: 'right' }}>Time</div>
            <div style={{ width: 20 }} />
          </div>
        )}

        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60 }}>
            <div className="spinner"/>
          </div>
        ) : logs.length === 0 ? (
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            padding: isMobile ? 40 : 60,
            gap: 12,
          }}>
            <div style={{
              width: 48,
              height: 48,
              borderRadius: '50%',
              background: 'var(--fill-1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              <ActivityIcon size={22} style={{ color: 'var(--label-3)' }} />
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '.9rem', fontWeight: 600, color: 'var(--label)', marginBottom: 4 }}>
                No Activity Yet
              </div>
              <div style={{ fontSize: '.75rem', color: 'var(--label-3)' }}>
                Recent ticket updates will appear here
              </div>
            </div>
          </div>
        ) : (
          <div>
            {logs.map((t, idx) => {
              const statusStyle = getStatusStyle(t.status);
              const isLast = idx === logs.length - 1;
              
              return (
                <div
                  key={t.id}
                  onClick={() => navigate(`/tickets/${t.id}`)}
                  style={{
                    display: 'flex',
                    alignItems: isMobile ? 'flex-start' : 'center',
                    gap: isMobile ? 10 : 12,
                    padding: isMobile ? '12px' : '12px 16px',
                    borderBottom: isLast ? 'none' : '1px solid var(--sep)',
                    cursor: 'pointer',
                    transition: 'background .15s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.background = 'var(--fill-1)'}
                  onMouseLeave={e => e.currentTarget.style.background = ''}
                >
                  {/* Avatar */}
                  <div style={{
                    width: isMobile ? 28 : 32,
                    height: isMobile ? 28 : 32,
                    borderRadius: '50%',
                    background: 'var(--fill-2)',
                    border: '1px solid var(--sep)',
                    color: 'var(--label-2)',
                    fontWeight: 700,
                    fontSize: isMobile ? '.65rem' : '.72rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}>
                    {initials(t.rname || '?')}
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      marginBottom: 3,
                      flexWrap: 'wrap',
                    }}>
                      <span style={{
                        fontWeight: 600,
                        fontSize: isMobile ? '.8rem' : '.85rem',
                        color: 'var(--label)',
                      }}>
                        {t.rname || 'Unknown'}
                      </span>
                      <span style={{
                        fontSize: '.7rem',
                        color: 'var(--label-3)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 3,
                      }}>
                        <Clock size={10} />
                        {ago(t.updated_at)}
                      </span>
                    </div>

                    <div style={{
                      fontSize: isMobile ? '.75rem' : '.8rem',
                      color: 'var(--label-2)',
                      lineHeight: 1.5,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: isMobile ? 'normal' : 'nowrap',
                    }}>
                      Updated ticket{' '}
                      <strong style={{ color: 'var(--label)', fontWeight: 600 }}>
                        {t.title}
                      </strong>
                    </div>

                    {/* Mobile-only meta */}
                    {isMobile && (
                      <div style={{
                        display: 'flex',
                        gap: 8,
                        marginTop: 8,
                        flexWrap: 'wrap',
                        alignItems: 'center',
                      }}>
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                          fontSize: '.68rem',
                          color: 'var(--label-2)',
                          fontWeight: 500,
                        }}>
                          <Ticket size={10} />
                          TKT-{String(t.id).padStart(5, '0')}
                        </span>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: 'var(--r-full)',
                          fontSize: '.62rem',
                          fontWeight: 600,
                          background: statusStyle.bg,
                          color: statusStyle.color,
                          border: `1px solid ${statusStyle.border}`,
                        }}>
                          {getStatusLabel(t.status)}
                        </span>
                        {t.executor_name && (
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            fontSize: '.62rem',
                            fontWeight: 500,
                            color: 'var(--label-3)',
                            padding: '2px 8px',
                            borderRadius: 'var(--r-full)',
                            background: 'var(--fill-1)',
                            border: '1px solid var(--sep)',
                          }}>
                            <User size={9} />
                            {t.executor_name}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Desktop-only meta */}
                  {!isMobile && (
                    <>
                      <div style={{
                        minWidth: 100,
                        textAlign: 'center',
                        fontSize: '.72rem',
                        color: 'var(--label-2)',
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: 4,
                      }}>
                        <Ticket size={11} style={{ color: 'var(--label-3)' }} />
                        TKT-{String(t.id).padStart(5, '0')}
                      </div>

                      <div style={{ minWidth: 90, textAlign: 'center' }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: 'var(--r-full)',
                          fontSize: '.65rem',
                          fontWeight: 600,
                          background: statusStyle.bg,
                          color: statusStyle.color,
                          border: `1px solid ${statusStyle.border}`,
                        }}>
                          {getStatusLabel(t.status)}
                        </span>
                      </div>

                      <div style={{
                        minWidth: 70,
                        textAlign: 'right',
                        fontSize: '.7rem',
                        color: 'var(--label-3)',
                        fontWeight: 500,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'flex-end',
                        gap: 4,
                      }}>
                        {t.executor_name && (
                          <>
                            <User size={10} style={{ color: 'var(--label-3)' }} />
                            <span style={{ marginRight: 4 }}>{t.executor_name.split(' ')[0]}</span>
                          </>
                        )}
                      </div>
                    </>
                  )}

                  <ArrowRight size={isMobile ? 12 : 14} style={{ color: 'var(--label-3)', flexShrink: 0 }} />
                </div>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {total > 20 && (
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: isMobile ? '10px 12px' : '10px 16px',
            borderTop: '1px solid var(--sep)',
            background: 'var(--fill-1)',
          }}>
            <span style={{ fontSize: '.72rem', color: 'var(--label-3)', fontWeight: 500 }}>
              Page {page} of {totalPages} · {total} total
            </span>
            <div style={{ display: 'flex', gap: 4 }}>
              <button
                onClick={() => setPage(p => p - 1)}
                disabled={page <= 1}
                style={{
                  width: 32,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--sep)',
                  background: 'var(--bg-secondary)',
                  color: page <= 1 ? 'var(--label-3)' : 'var(--label)',
                  cursor: page <= 1 ? 'not-allowed' : 'pointer',
                  opacity: page <= 1 ? 0.4 : 1,
                  transition: 'all .15s',
                }}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page >= totalPages}
                style={{
                  width: 32,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--sep)',
                  background: 'var(--bg-secondary)',
                  color: page >= totalPages ? 'var(--label-3)' : 'var(--label)',
                  cursor: page >= totalPages ? 'not-allowed' : 'pointer',
                  opacity: page >= totalPages ? 0.4 : 1,
                  transition: 'all .15s',
                }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}