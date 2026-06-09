import { useState, useEffect } from 'react';
import { AlertTriangle, Clock, CheckCircle, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import { tid, ago, fmtDate } from '../utils/helpers';

export default function SLA() {
  const navigate = useNavigate();
  const [breached, setBreached] = useState([]);
  const [settings, setSettings] = useState({ sla_high:'4',sla_medium:'24',sla_low:'72' });
  const [loading, setLoading] = useState(true);

  // Deteksi mobile
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    try {
      const [{ data: t }, { data: s }] = await Promise.all([
        api.get('/tickets', { params: { status: 'waiting', limit: 50 } }),
        api.get('/settings'),
      ]);
      setSettings(s);
      const slaH = +s.sla_high || 4;
      const slaM = +s.sla_medium || 24;
      const slaL = +s.sla_low || 72;
      const now = Date.now();
      const withSla = (t.rows || []).map(tk => {
        const hours = (now - new Date(tk.created_at).getTime()) / 3600000;
        const limit = tk.priority === 'high' ? slaH : tk.priority === 'medium' ? slaM : slaL;
        const pct = Math.min(100, Math.round(hours/limit*100));
        return { ...tk, hours: hours.toFixed(1), limit, pct, breached: hours > limit };
      }).sort((a,b) => b.hours - a.hours);
      setBreached(withSla);
    } catch {} finally { setLoading(false); }
  };

  const breachedCount = breached.filter(t=>t.breached).length;
  const criticalCount = breached.filter(t=>t.pct>=80 && !t.breached).length;

  const barColor = (pct) => {
    if (pct >= 100) return 'var(--ios-red)';
    if (pct >= 80)  return 'var(--ios-orange)';
    if (pct >= 50)  return 'var(--ios-yellow)';
    return 'var(--ios-green)';
  };

  return (
    <div style={{ padding: isMobile ? '0 8px' : '0' }}>
      {/* Header */}
      <div style={{ marginBottom: isMobile ? 12 : 20 }}>
        <h2 style={{ fontSize: isMobile ? '1.1rem' : '1.25rem', fontWeight:800, letterSpacing:'-.02em', margin:0 }}>
          SLA Monitor
        </h2>
        <p className="t3 tsm" style={{ margin:'4px 0 0' }}>Pantau batas waktu respons tiket aktif</p>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? 'repeat(3,1fr)' : 'repeat(3,1fr)',
        gap: isMobile ? 8 : 12,
        marginBottom: isMobile ? 12 : 16,
      }}>
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--sep)',
          borderRadius: 'var(--r-lg)',
          padding: isMobile ? '10px' : '16px',
          textAlign: 'center',
        }}>
          <div style={{
            width: isMobile ? 32 : 40, height: isMobile ? 32 : 40,
            borderRadius: '50%', margin: '0 auto 8px',
            background: 'var(--fill-red)', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <AlertTriangle size={isMobile ? 16 : 19} style={{ color:'var(--ios-red)' }}/>
          </div>
          <div style={{ fontSize: isMobile ? '1.2rem' : '1.5rem', fontWeight:800, color:'var(--ios-red)' }}>
            {breachedCount}
          </div>
          <div style={{ fontSize: isMobile ? '.65rem' : '.75rem', color:'var(--label-3)' }}>SLA Breach</div>
        </div>

        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--sep)',
          borderRadius: 'var(--r-lg)',
          padding: isMobile ? '10px' : '16px',
          textAlign: 'center',
        }}>
          <div style={{
            width: isMobile ? 32 : 40, height: isMobile ? 32 : 40,
            borderRadius: '50%', margin: '0 auto 8px',
            background: 'var(--fill-orange)', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <Clock size={isMobile ? 16 : 19} style={{ color:'var(--ios-orange)' }}/>
          </div>
          <div style={{ fontSize: isMobile ? '1.2rem' : '1.5rem', fontWeight:800, color:'var(--ios-orange)' }}>
            {criticalCount}
          </div>
          <div style={{ fontSize: isMobile ? '.65rem' : '.75rem', color:'var(--label-3)' }}>Kritis (&gt;80%)</div>
        </div>

        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--sep)',
          borderRadius: 'var(--r-lg)',
          padding: isMobile ? '10px' : '16px',
          textAlign: 'center',
        }}>
          <div style={{
            width: isMobile ? 32 : 40, height: isMobile ? 32 : 40,
            borderRadius: '50%', margin: '0 auto 8px',
            background: 'var(--fill-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center'
          }}>
            <CheckCircle size={isMobile ? 16 : 19} style={{ color:'var(--ios-blue)' }}/>
          </div>
          <div style={{ fontSize: isMobile ? '1.2rem' : '1.5rem', fontWeight:800 }}>
            {breached.length - breachedCount - criticalCount}
          </div>
          <div style={{ fontSize: isMobile ? '.65rem' : '.75rem', color:'var(--label-3)' }}>Aman</div>
        </div>
      </div>

      {/* SLA Config */}
      <div style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--sep)',
        borderRadius: 'var(--r-lg)',
        marginBottom: isMobile ? 12 : 16,
        overflow: 'hidden',
      }}>
        <div style={{
          padding: isMobile ? '10px 12px' : '12px 16px',
          borderBottom: '1px solid var(--sep)',
          fontWeight: 700, fontSize: isMobile ? '.85rem' : '.9rem',
        }}>
          ⏱️ Konfigurasi SLA
        </div>
        <div style={{ display:'flex', gap:0 }}>
          {[['🔴 High',settings.sla_high],['🟡 Medium',settings.sla_medium],['🟢 Low',settings.sla_low]].map(([lbl,val])=>(
            <div key={lbl} style={{
              flex:1, padding: isMobile ? '10px 8px' : '14px 16px',
              borderRight:'1px solid var(--sep)', textAlign:'center'
            }}>
              <div style={{ fontWeight:700, fontSize: isMobile ? '1rem' : '1.25rem' }}>{val}h</div>
              <div style={{ fontSize: isMobile ? '.65rem' : '.75rem', color:'var(--label-3)' }}>{lbl}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Ticket List */}
      <div style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--sep)',
        borderRadius: 'var(--r-lg)',
      }}>
        <div style={{
          padding: isMobile ? '10px 12px' : '12px 16px',
          borderBottom: '1px solid var(--sep)',
          display:'flex', justifyContent:'space-between', alignItems:'center'
        }}>
          <span style={{ fontWeight:700, fontSize: isMobile ? '.85rem' : '.9rem' }}>Tiket Waiting — SLA Status</span>
          <span className="badge badge-neutral" style={{ fontSize:'.6rem' }}>{breached.length}</span>
        </div>

        {loading ? (
          <div style={{ padding: isMobile ? 30 : 60, textAlign:'center' }}>
            <div className="spinner"/>
          </div>
        ) : breached.length === 0 ? (
          <div style={{ padding: isMobile ? 30 : 60, textAlign:'center' }}>
            <div style={{ marginBottom: 8 }}>
              <CheckCircle size={isMobile ? 20 : 24} style={{ color:'var(--ios-green)' }}/>
            </div>
            <h5 style={{ margin: '4px 0' }}>Semua aman!</h5>
            <p className="t3 tsm">Tidak ada tiket waiting yang SLA breach</p>
          </div>
        ) : (
          <div>
            {breached.map(t => (
              <div key={t.id}
                style={{
                  padding: isMobile ? '10px 12px' : '14px 18px',
                  borderBottom: '.5px solid var(--sep)',
                  cursor:'pointer',
                }}
                onClick={() => navigate(`/tickets/${t.id}`)}
                onMouseEnter={e => e.currentTarget.style.background = 'var(--fill-1)'}
                onMouseLeave={e => e.currentTarget.style.background = ''}
              >
                <div style={{
                  display:'flex', gap: isMobile ? 8 : 10, alignItems:'flex-start',
                  marginBottom: 8, flexWrap:'wrap',
                }}>
                  <div style={{
                    width: isMobile ? 30 : 36, height: isMobile ? 30 : 36,
                    borderRadius: 10,
                    background: t.breached ? 'var(--fill-red)' : 'var(--fill-orange)',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    flexShrink:0,
                  }}>
                    <AlertTriangle size={isMobile ? 13 : 16}
                      style={{ color: t.breached ? 'var(--ios-red)' : 'var(--ios-orange)' }}/>
                  </div>
                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{
                      overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap',
                      fontWeight:600, fontSize: isMobile ? '.8rem' : '.875rem',
                    }}>
                      {t.title}
                    </div>
                    <div style={{
                      fontSize: isMobile ? '.65rem' : '.75rem', color:'var(--label-3)'
                    }}>
                      {tid(t.id)} · {t.rname} · {t.priority}
                    </div>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:6, flexShrink:0 }}>
                    {t.breached
                      ? <span className="badge badge-danger" style={{ fontSize: '.55rem' }}>SLA Breach</span>
                      : t.pct >= 80
                        ? <span className="badge badge-on_progress" style={{ fontSize: '.55rem' }}>Kritis</span>
                        : <span className="badge badge-pending" style={{ fontSize: '.55rem' }}>Aman</span>
                    }
                    <span style={{ fontSize: isMobile ? '.65rem' : '.75rem', color:'var(--label-3)' }}>
                      {t.hours}h/{t.limit}h
                    </span>
                    <ArrowRight size={isMobile ? 11 : 13} style={{ color:'var(--label-3)' }}/>
                  </div>
                </div>
                <div>
                  <div style={{
                    height: 6, background: 'var(--fill-1)', borderRadius: 6, overflow:'hidden',
                  }}>
                    <div style={{
                      height: '100%', width: `${t.pct}%`,
                      background: barColor(t.pct),
                      borderRadius: 6,
                      transition: 'width 0.3s',
                    }}/>
                  </div>
                  <div style={{
                    textAlign:'right', fontSize: isMobile ? '.65rem' : '.75rem',
                    color:'var(--label-3)', marginTop: 4,
                  }}>
                    {t.pct}% dari batas SLA
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}