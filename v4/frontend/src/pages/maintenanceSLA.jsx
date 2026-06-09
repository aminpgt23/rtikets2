// MaintenanceSLA.jsx — SLA Monitor untuk Jadwal Maintenance
// Menampilkan jadwal yang sudah kelewat dan belum ada yang mengerjakan

import { useState, useEffect } from 'react';
import { AlertTriangle, Clock, CheckCircle, Wrench, CalendarX,
         RefreshCw, Monitor, MapPin, Calendar, TrendingUp,
         ChevronRight, AlertCircle, HardDrive, Inbox, Activity,
         ChevronLeft } from 'lucide-react';

const API = 'https://amynt.my.id/api';
const token = () => localStorage.getItem('token') || '';

async function apiFetch(path) {
  const r = await fetch(API + path, {
    headers: { Authorization: `Bearer ${token()}` }
  });
  if (!r.ok) throw new Error((await r.json()).message || 'Error');
  return r.json();
}

const fmtDate = (d) => d
  ? new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' })
  : '—';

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

// ─── Stat Card (Synchro style) ────────────────────────────────────
function StatCard({ icon: Icon, label, value, sub }) {
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--sep)',
      borderRadius: 'var(--r-lg)',
      padding: '14px 16px',
      display: 'flex',
      alignItems: 'flex-start',
      gap: 12,
      boxShadow: 'var(--shadow-xs)',
    }}>
      <div style={{
        width: 36,
        height: 36,
        borderRadius: 10,
        background: 'var(--fill-1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={17} style={{ color: 'var(--label-2)' }} />
      </div>
      <div>
        <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--label)', lineHeight: 1, marginBottom: 2 }}>
          {value}
        </div>
        <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--label-2)', textTransform: 'uppercase', letterSpacing: '.4px' }}>
          {label}
        </div>
        {sub && (
          <div style={{ fontSize: 10, color: 'var(--label-3)', marginTop: 2 }}>
            {sub}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Severity Indicator (Monochrome) ──────────────────────────────
function SeverityBadge({ days }) {
  const style = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    borderRadius: 'var(--r-full)',
    padding: '2px 8px',
    fontSize: 10,
    fontWeight: 700,
    letterSpacing: '.3px',
  };

  if (days >= 30) {
    return (
      <span style={{
        ...style,
        background: 'var(--fill-red)',
        color: 'var(--ios-red)',
        border: '1px solid var(--sep)',
      }}>
        <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--ios-red)' }} />
        Critical {days}d
      </span>
    );
  }
  if (days >= 7) {
    return (
      <span style={{
        ...style,
        background: 'var(--fill-yellow)',
        color: 'var(--ios-yellow)',
        border: '1px solid var(--sep)',
      }}>
        <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--ios-yellow)', opacity: 0.8 }} />
        Warning {days}d
      </span>
    );
  }
  return (
    <span style={{
      ...style,
      background: 'var(--fill-1)',
      color: 'var(--label-2)',
      border: '1px solid var(--sep)',
    }}>
      <span style={{ width: 5, height: 5, borderRadius: '50%', background: 'var(--label-2)', opacity: 0.6 }} />
      Recent {days}d
    </span>
  );
}

// ─── Overdue Card (Synchro list style) ────────────────────────────
function OverdueCard({ item, source }) {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const days = item.days_overdue || 0;
  const isOld = source === 'old';

  // Border left color berdasarkan severity
  const borderColor = days >= 30 ? 'var(--ios-red)' : days >= 7 ? 'var(--ios-yellow)' : 'var(--label-2)';

  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--sep)',
      borderRadius: 'var(--r-lg)',
      padding: isMobile ? '12px' : '12px 16px',
      display: 'flex',
      gap: isMobile ? 10 : 14,
      alignItems: 'flex-start',
      borderLeft: `3px solid ${borderColor}`,
      boxShadow: 'var(--shadow-xs)',
      // HAPUS opacity dari sini - card selalu full opacity
    }}>
      {/* Icon */}
      <div style={{
        width: 32,
        height: 32,
        borderRadius: 8,
        background: 'var(--fill-1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        <CalendarX size={14} style={{ color: 'var(--label-2)' }} />
      </div>

      {/* Content */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          marginBottom: 4,
          flexWrap: 'wrap',
        }}>
          <span style={{ fontWeight: 700, fontSize: 13, color: 'var(--label)' }}>
            {item.machine_name || 'Unknown Machine'}
          </span>
          {item.machine_code && (
            <span style={{
              fontSize: 10,
              color: 'var(--label-3)',
              background: 'var(--fill-1)',
              padding: '1px 6px',
              borderRadius: 'var(--r-full)',
              border: '1px solid var(--sep)',
            }}>
              {item.machine_code}
            </span>
          )}
          <SeverityBadge days={days} />
          {isOld && item.schedule_status && (
            <span style={{
              fontSize: 9,
              color: 'var(--label-2)',
              background: 'var(--fill-1)',
              border: '1px solid var(--sep)',
              borderRadius: 'var(--r-full)',
              padding: '1px 6px',
            }}>
              {item.schedule_status}
            </span>
          )}
        </div>

        <div style={{
          display: 'flex',
          gap: isMobile ? 8 : 14,
          flexWrap: 'wrap',
          fontSize: 11,
          color: 'var(--label-3)',
          marginTop: 4,
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <Calendar size={10} />
            Scheduled: <b style={{ color: 'var(--label-2)', fontWeight: 600 }}>{fmtDate(item.scheduled_at)}</b>
          </span>
          {item.location && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <MapPin size={10} />
              {item.location}
            </span>
          )}
          {item.pic_name && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              <User size={10} style={{ display: 'inline' }} />
              PIC: <b style={{ color: 'var(--label-2)', fontWeight: 600 }}>{item.pic_name}</b>
            </span>
          )}
          {item.created_by_name && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
              Created: {item.created_by_name}
            </span>
          )}
        </div>

        {item.schedule_notes && (
          <div style={{
            marginTop: 8,
            fontSize: 11,
            color: 'var(--label-2)',
            background: 'var(--fill-1)',
            borderRadius: 'var(--r-md)',
            padding: '6px 10px',
            borderLeft: '2px solid var(--sep)',
            lineHeight: 1.4,
          }}>
            {item.schedule_notes}
          </div>
        )}
      </div>

      {/* Days counter */}
      <div style={{
        fontSize: 11,
        color: 'var(--label)',
        fontWeight: 700,
        whiteSpace: 'nowrap',
        textAlign: 'right',
        flexShrink: 0,
      }}>
        <span style={{ fontSize: 16, fontWeight: 800 }}>{days}</span>
        <br />
        <span style={{ color: 'var(--label-3)', fontWeight: 500, fontSize: 10 }}>days overdue</span>
      </div>
    </div>
  );
}

// ─── Never Maintained Card (Synchro style) ───────────────────────
function NeverMaintainedCard({ item }) {
  const isMobile = useMediaQuery('(max-width: 768px)');

  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--sep)',
      borderRadius: 'var(--r-lg)',
      padding: isMobile ? '10px 12px' : '12px 16px',
      display: 'flex',
      gap: 12,
      alignItems: 'center',
      borderLeft: '3px solid var(--label-2)',
      boxShadow: 'var(--shadow-xs)',
      // Full opacity - tidak ada opacity
    }}>
      <div style={{
        width: 32,
        height: 32,
        borderRadius: 8,
        background: 'var(--fill-1)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        flexShrink: 0,
      }}>
        <HardDrive size={14} style={{ color: 'var(--label-2)' }} />
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 13, color: 'var(--label)' }}>
          {item.name}
        </div>
        <div style={{
          fontSize: 11,
          color: 'var(--label-3)',
          marginTop: 2,
          display: 'flex',
          gap: isMobile ? 8 : 12,
          flexWrap: 'wrap',
        }}>
          {item.code && <span>Code: {item.code}</span>}
          {item.location && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
              <MapPin size={9} />
              {item.location}
            </span>
          )}
          <span>Records: {item.total_records || 0}</span>
        </div>
      </div>

      <div style={{
        textAlign: 'right',
        fontSize: 11,
        flexShrink: 0,
      }}>
        {item.last_maintenance ? (
          <>
            <div style={{ color: 'var(--label-2)', fontWeight: 700, fontSize: 13 }}>
              {item.days_since_last}d ago
            </div>
            <div style={{ color: 'var(--label-3)', fontSize: 10 }}>
              Last: {fmtDate(item.last_maintenance)}
            </div>
          </>
        ) : (
          <div style={{ color: 'var(--ios-red)', fontWeight: 700, fontSize: 12 }}>
            Never
          </div>
        )}
      </div>
    </div>
  );
}

// ─── User Icon (inline SVG) ──────────────────────────────────────
function User({ size = 10, style }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={style}>
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

// ═══════════════════════════════════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════════════════════════════════
export default function MaintenanceSLA() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);
  const [activeTab, setActiveTab] = useState('overdue');
  const isMobile = useMediaQuery('(max-width: 768px)');

  useEffect(() => { fetchData(); }, [days]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const d = await apiFetch(`/maintenance/sla?days=${days}`);
      setData(d);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const allOverdue = [
    ...(data?.overdue_schedules || []),
    ...(data?.overdue_old || []),
  ].sort((a, b) => (b.days_overdue || 0) - (a.days_overdue || 0));

  const stats = data?.stats || {};
  const slaColor = stats.sla_rate >= 80 ? 'var(--ios-green)' : stats.sla_rate >= 50 ? 'var(--ios-yellow)' : 'var(--ios-red)';

  const tabs = [
    { id: 'overdue', label: 'Overdue', count: allOverdue.length },
    { id: 'never', label: 'Never Maintained', count: (data?.never_maintained || []).length },
  ];

  return (
    <div style={{ maxWidth: 960, margin: '0 auto', padding: isMobile ? '0 4px' : '0' }}>
      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
        .m-anim { animation: fadeUp .2s ease; }
      `}</style>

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
            fontSize: isMobile ? '1.1rem' : '1.35rem',
            fontWeight: 700,
            letterSpacing: '-.02em',
            margin: 0,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            color: 'var(--label)',
          }}>
            <Activity size={isMobile ? 18 : 22} style={{ color: 'var(--label)' }} />
            SLA Monitor
          </h2>
          <p style={{ color: 'var(--label-2)', fontSize: 12, margin: '4px 0 0' }}>
            Track overdue maintenance schedules
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <select
            value={days}
            onChange={e => setDays(+e.target.value)}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--sep)',
              borderRadius: 'var(--r-md)',
              padding: '7px 10px',
              fontSize: 12,
              color: 'var(--label)',
              outline: 'none',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            <option value={7}>7 days</option>
            <option value={30}>30 days</option>
            <option value={60}>60 days</option>
            <option value={90}>90 days</option>
          </select>
          <button
            onClick={fetchData}
            style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--sep)',
              borderRadius: 'var(--r-md)',
              padding: '7px 12px',
              fontSize: 12,
              color: 'var(--label-2)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              fontWeight: 500,
              transition: 'all .15s',
            }}
          >
            <RefreshCw size={12} style={{ animation: loading ? 'spin .7s linear infinite' : 'none' }} />
            {!isMobile && 'Refresh'}
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(auto-fit, minmax(180px, 1fr))',
        gap: 10,
        marginBottom: 16,
      }}>
        <StatCard
          icon={AlertTriangle}
          label="Overdue"
          value={allOverdue.length}
          sub="No completion yet"
        />
        <StatCard
          icon={TrendingUp}
          label="SLA Rate"
          value={`${stats.sla_rate ?? 100}%`}
          sub={`${stats.done_count || 0} of ${stats.total_schedules || 0} done`}
        />
        <StatCard
          icon={HardDrive}
          label="Need Attention"
          value={stats.never_maintained_count || 0}
          sub=">30d without maint."
        />
        <StatCard
          icon={CheckCircle}
          label="Completed"
          value={stats.done_count || 0}
          sub={`In last ${days} days`}
        />
      </div>

      {/* SLA Progress Bar */}
      <div style={{
        background: 'var(--bg-secondary)',
        border: '1px solid var(--sep)',
        borderRadius: 'var(--r-lg)',
        padding: isMobile ? '12px 14px' : '14px 18px',
        marginBottom: 16,
        boxShadow: 'var(--shadow-xs)',
      }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: 8,
          flexWrap: 'wrap',
          gap: 8,
        }}>
          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--label)' }}>
            Schedule Compliance Rate
          </span>
          <span style={{
            fontSize: 16,
            fontWeight: 800,
            color: slaColor,
          }}>
            {stats.sla_rate ?? 100}%
          </span>
        </div>
        <div style={{
          height: 6,
          background: 'var(--fill-1)',
          borderRadius: 6,
          overflow: 'hidden',
        }}>
          <div style={{
            height: '100%',
            width: `${stats.sla_rate ?? 100}%`,
            borderRadius: 6,
            background: 'var(--label)',
            transition: 'width 0.6s ease',
            opacity: (stats.sla_rate ?? 100) >= 80 ? 1 : (stats.sla_rate ?? 100) >= 50 ? 0.7 : 0.5,
          }} />
        </div>
        <div style={{
          display: 'flex',
          gap: isMobile ? 12 : 20,
          marginTop: 8,
          flexWrap: 'wrap',
        }}>
          {[
            { label: 'Done', val: stats.done_count || 0 },
            { label: 'Overdue', val: allOverdue.length },
            { label: 'Total', val: stats.total_schedules || 0 },
          ].map(({ label, val }) => (
            <span key={label} style={{ fontSize: 11, color: 'var(--label-3)', display: 'flex', alignItems: 'center', gap: 4 }}>
              <span style={{ 
                width: 5, 
                height: 5, 
                borderRadius: '50%', 
                background: label === 'Done' ? 'var(--ios-green)' : label === 'Overdue' ? 'var(--ios-red)' : 'var(--label-2)' 
              }} />
              {label}: <b style={{ color: 'var(--label-2)', fontWeight: 600 }}>{val}</b>
            </span>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div style={{
        display: 'flex',
        gap: 4,
        marginBottom: 14,
        background: 'var(--fill-1)',
        borderRadius: 'var(--r-lg)',
        padding: 3,
        border: '1px solid var(--sep)',
        width: 'fit-content',
      }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              background: activeTab === tab.id ? 'var(--bg-secondary)' : 'transparent',
              border: 'none',
              borderRadius: 'var(--r-md)',
              padding: isMobile ? '6px 10px' : '7px 14px',
              cursor: 'pointer',
              fontSize: 11,
              fontWeight: activeTab === tab.id ? 700 : 500,
              color: activeTab === tab.id ? 'var(--label)' : 'var(--label-3)',
              display: 'flex',
              alignItems: 'center',
              gap: 5,
              transition: 'all 0.15s',
              whiteSpace: 'nowrap',
              boxShadow: activeTab === tab.id ? 'var(--shadow-xs)' : 'none',
            }}
          >
            {tab.label}
            {tab.count > 0 && (
              <span style={{
                background: activeTab === tab.id ? 'var(--label)' : 'var(--fill-1)',
                color: activeTab === tab.id ? 'var(--bg-primary)' : 'var(--label-3)',
                borderRadius: 'var(--r-full)',
                padding: '1px 6px',
                fontSize: 9,
                fontWeight: 700,
                minWidth: 16,
                textAlign: 'center',
              }}>
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
          <div style={{
            width: 24,
            height: 24,
            border: '2.5px solid var(--fill-2)',
            borderTopColor: 'var(--label)',
            borderRadius: '50%',
            animation: 'spin .7s linear infinite',
          }} />
        </div>
      ) : activeTab === 'overdue' ? (
        <div className="m-anim">
          {allOverdue.length === 0 ? (
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--sep)',
              borderRadius: 'var(--r-lg)',
              padding: isMobile ? '32px 16px' : '48px 24px',
              textAlign: 'center',
            }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'var(--fill-1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
              }}>
                <CheckCircle size={24} style={{ color: 'var(--label-3)' }} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--label)', marginBottom: 4 }}>
                All schedules on track!
              </div>
              <div style={{ fontSize: 12, color: 'var(--label-3)' }}>
                No overdue maintenance schedules without completion.
              </div>
            </div>
          ) : (
            <div>
              {/* Legend */}
              <div style={{ display: 'flex', gap: 12, marginBottom: 10, flexWrap: 'wrap' }}>
                {[
                  { label: 'Critical (≥30d)', color: 'var(--ios-red)' },
                  { label: 'Warning (7-29d)', color: 'var(--ios-yellow)' },
                  { label: 'Recent (<7d)', color: 'var(--label-2)' },
                ].map(({ label, color }) => (
                  <span key={label} style={{
                    fontSize: 10,
                    color: 'var(--label-3)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 4,
                    fontWeight: 500,
                  }}>
                    <span style={{
                      width: 6,
                      height: 6,
                      borderRadius: '50%',
                      background: color,
                      display: 'inline-block',
                    }} />
                    {label}
                  </span>
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {allOverdue.map((item, i) => (
                  <OverdueCard
                    key={`${item.schedule_id}-${i}`}
                    item={item}
                    source={data?.overdue_old?.includes(item) ? 'old' : 'new'}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="m-anim">
          {(data?.never_maintained || []).length === 0 ? (
            <div style={{
              background: 'var(--bg-secondary)',
              border: '1px solid var(--sep)',
              borderRadius: 'var(--r-lg)',
              padding: isMobile ? '32px 16px' : '48px 24px',
              textAlign: 'center',
            }}>
              <div style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: 'var(--fill-1)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 12px',
              }}>
                <CheckCircle size={24} style={{ color: 'var(--label-3)' }} />
              </div>
              <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--label)', marginBottom: 4 }}>
                All machines maintained!
              </div>
              <div style={{ fontSize: 12, color: 'var(--label-3)' }}>
                No machines exceed 30 days without maintenance.
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {(data.never_maintained).map(item => (
                <NeverMaintainedCard key={item.id} item={item} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}