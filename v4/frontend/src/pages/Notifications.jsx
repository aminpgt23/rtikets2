import { useState, useEffect } from 'react';
import { Bell, Check, CheckCheck, ChevronLeft, ChevronRight, RefreshCw, Mail, MailOpen } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { ago } from '../utils/helpers';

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



export default function Notifications() {
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [notifs,  setNotifs]  = useState([]);
  const [unread,  setUnread]  = useState(0);
  const [loading, setLoading] = useState(true);
  const [page,    setPage]    = useState(1);
  const [total,   setTotal]   = useState(0);

  useEffect(() => { fetch(); }, [page]);

  const fetch = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/notifications', { params: { page, limit:20 } });
      setNotifs(data.rows); setUnread(data.unread); setTotal(data.total);
    } catch {} finally { setLoading(false); }
  };

  const markRead = async (id) => {
    try {
      await api.put(`/notifications/${id}/read`);
      setNotifs(n => n.map(x => x.id === +id ? { ...x, is_read: 1 } : x));
      setUnread(u => Math.max(0, u - 1));
    } catch {}
  };

  const markAll = async () => {
    try {
      await api.put('/notifications/all/read');
      setNotifs(n => n.map(x => ({ ...x, is_read: 1 }))); 
      setUnread(0);
    } catch {}
  };

  const totalPages = Math.ceil(total / 20);

  return (
    <div style={{ maxWidth: 720, margin: '0 auto', padding: isMobile ? '0 8px' : '0' }}>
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
           Notifications
          </h2>
          <p style={{ color: 'var(--label-2)', fontSize: '.8rem', margin: '4px 0 0' }}>
            {unread > 0 ? `${unread} unread · ${total} total` : 'All caught up!'}
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {unread > 0 && (
            <button
              onClick={markAll}
              style={{
                padding: '8px 14px',
                borderRadius: 'var(--r-full)',
                border: '1px solid var(--sep)',
                background: 'var(--bg-secondary)',
                color: 'var(--label)',
                fontSize: '.78rem',
                fontWeight: 500,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 4,
                whiteSpace: 'nowrap',
              }}
            >
              <CheckCheck size={13} />
              {!isMobile && 'Mark all read'}
            </button>
          )}
          <button
            onClick={fetch}
            disabled={loading}
            style={{
              padding: '8px',
              borderRadius: 'var(--r-full)',
              border: '1px solid var(--sep)',
              background: 'var(--bg-secondary)',
              color: 'var(--label-2)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: loading ? 0.5 : 1,
            }}
          >
            <RefreshCw size={14} style={{ animation: loading ? 'spin 1s linear infinite' : 'none' }} />
          </button>
        </div>
      </div>

      {/* Notifications List */}
      <div style={{
        background: 'var(--bg-secondary)',
        borderRadius: 'var(--r-lg)',
        border: '1px solid var(--sep)',
        overflow: 'hidden',
      }}>
        {loading ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 60 }}>
            <div className="spinner"/>
          </div>
        ) : notifs.length === 0 ? (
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
              <Bell size={22} style={{ color: 'var(--label-3)' }} />
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '.9rem', fontWeight: 600, color: 'var(--label)', marginBottom: 4 }}>
                No Notifications
              </div>
              <div style={{ fontSize: '.75rem', color: 'var(--label-3)' }}>
                You're all caught up! 🎉
              </div>
            </div>
          </div>
        ) : (
          <div>
            {notifs.map((n, idx) => {
              const isLast = idx === notifs.length - 1;
              
              return (
                <div
                  key={n.id}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: isMobile ? 10 : 12,
                    padding: isMobile ? '12px' : '14px 16px',
                    borderBottom: isLast ? 'none' : '1px solid var(--sep)',
                    background: !n.is_read ? 'var(--fill-1)' : 'transparent',
                    cursor: n.ticket_id ? 'pointer' : 'default',
                    transition: 'background .15s',
                    position: 'relative',
                  }}
                  onClick={() => {
                    if (n.ticket_id) {
                      markRead(n.id);
                      navigate(`/tickets/${n.id}`);
                    }
                  }}
                  onMouseEnter={e => {
                    if (n.ticket_id) e.currentTarget.style.background = 'var(--fill-2)';
                  }}
                  onMouseLeave={e => {
                    if (n.ticket_id) e.currentTarget.style.background = !n.is_read ? 'var(--fill-1)' : 'transparent';
                  }}
                >
                  {/* Unread indicator dot */}
                  {!n.is_read && (
                    <div style={{
                      position: 'absolute',
                      left: isMobile ? 4 : 6,
                      top: isMobile ? 16 : 18,
                      width: 7,
                      height: 7,
                      borderRadius: '50%',
                      background: 'var(--label)',
                      flexShrink: 0,
                    }} />
                  )}

                  {/* Icon */}
                  <div style={{
                    width: isMobile ? 32 : 36,
                    height: isMobile ? 32 : 36,
                    borderRadius: '50%',
                    background: !n.is_read ? 'var(--bg-secondary)' : 'var(--fill-1)',
                    border: `1.5px solid ${!n.is_read ? 'var(--label)' : 'var(--sep)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    marginLeft: !n.is_read ? 4 : 0,
                  }}>
                    {!n.is_read ? (
                      <Mail size={isMobile ? 13 : 15} style={{ color: 'var(--label)' }} />
                    ) : (
                      <MailOpen size={isMobile ? 13 : 15} style={{ color: 'var(--label-3)' }} />
                    )}
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      justifyContent: 'space-between',
                      gap: 8,
                      marginBottom: 3,
                    }}>
                      <span style={{
                        fontWeight: !n.is_read ? 700 : 500,
                        fontSize: isMobile ? '.82rem' : '.875rem',
                        color: 'var(--label)',
                        lineHeight: 1.4,
                      }}>
                        {n.title}
                      </span>
                      {!n.is_read && !isMobile && (
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: 'var(--r-full)',
                          fontSize: '.62rem',
                          fontWeight: 600,
                          background: 'var(--label)',
                          color: 'var(--bg-primary)',
                          flexShrink: 0,
                          letterSpacing: '.02em',
                        }}>
                          NEW
                        </span>
                      )}
                    </div>
                    
                    <div style={{
                      fontSize: isMobile ? '.72rem' : '.78rem',
                      color: 'var(--label-2)',
                      lineHeight: 1.5,
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: isMobile ? 'normal' : 'nowrap',
                    }}>
                      {n.message}
                    </div>

                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginTop: 6,
                    }}>
                      <span style={{
                        fontSize: '.7rem',
                        color: 'var(--label-3)',
                        fontWeight: 500,
                      }}>
                        {ago(n.created_at)}
                      </span>
                      
                      {!n.is_read && (
                        <button
                          onClick={e => {
                            e.stopPropagation();
                            markRead(n.id);
                          }}
                          style={{
                            background: 'none',
                            border: '1px solid var(--sep)',
                            cursor: 'pointer',
                            color: 'var(--label-2)',
                            padding: '3px 10px',
                            borderRadius: 'var(--r-full)',
                            fontSize: '.68rem',
                            fontWeight: 500,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 3,
                            transition: 'all .15s',
                          }}
                          onMouseEnter={e => {
                            e.currentTarget.style.background = 'var(--fill-1)';
                            e.currentTarget.style.borderColor = 'var(--label-2)';
                          }}
                          onMouseLeave={e => {
                            e.currentTarget.style.background = 'none';
                            e.currentTarget.style.borderColor = 'var(--sep)';
                          }}
                        >
                          <Check size={11} />
                          {!isMobile && 'Mark read'}
                        </button>
                      )}
                    </div>
                  </div>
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