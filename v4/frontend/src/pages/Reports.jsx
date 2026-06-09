import { useState, useEffect } from 'react';
import { Download, Layers, CheckCircle, Clock, Timer, Calendar, ArrowDown, User, TrendingUp, BarChart3, PieChart as PieChartIcon, RefreshCw, ChevronLeft, ChevronRight } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, PieChart, Pie, Cell, Legend } from 'recharts';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { initials } from '../utils/helpers';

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

const COLORS = ['var(--label)', 'var(--label-2)', 'var(--ios-blue)', 'var(--ios-green)', 'var(--ios-yellow)', 'var(--ios-red)', 'var(--ios-purple)', 'var(--ios-orange)'];

const today = () => new Date().toISOString().slice(0, 10);
const monthAgo = (n = 1) => { const d = new Date(); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 10); };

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

// ─── Card Component ───────────────────────────────────────────────
function Card({ children, style }) {
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--sep)',
      borderRadius: 'var(--r-lg)',
      boxShadow: 'var(--shadow-xs)',
      overflow: 'hidden',
      ...style,
    }}>
      {children}
    </div>
  );
}

// ─── Card Header ──────────────────────────────────────────────────
function CardHeader({ icon: Icon, title, badge }) {
  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 8,
      padding: '12px 16px',
      borderBottom: '1px solid var(--sep)',
      background: 'var(--fill-1)',
    }}>
      {Icon && <Icon size={14} style={{ color: 'var(--label-2)' }} />}
      <span style={{ fontWeight: 700, fontSize: 12, color: 'var(--label)', flex: 1 }}>
        {title}
      </span>
      {badge && (
        <span style={{
          fontSize: 10,
          fontWeight: 600,
          color: 'var(--label-3)',
          background: 'var(--fill-1)',
          padding: '2px 8px',
          borderRadius: 'var(--r-full)',
          border: '1px solid var(--sep)',
        }}>
          {badge}
        </span>
      )}
    </div>
  );
}

export default function Reports() {
  const isMobile = useMediaQuery('(max-width: 768px)');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [execStats, setExecStats] = useState([]);

  // Export date range
  const [dateFrom, setDateFrom] = useState(monthAgo(1));
  const [dateTo, setDateTo] = useState(today());
  const [exporting, setExporting] = useState(false);

  // Filter month for report view
  const [reportMonth, setReportMonth] = useState('');

  useEffect(() => { fetchReports(); fetchExecStats(); }, []);

  const fetchReports = async () => {
    try {
      const { data } = await api.get('/tickets/reports');
      setData({
        stats: data.stats || {},
        by_cat: Array.isArray(data.by_cat) ? data.by_cat : [],
        by_pri: Array.isArray(data.by_pri) ? data.by_pri : [],
        monthly: Array.isArray(data.monthly) ? data.monthly : [],
        top_exec: Array.isArray(data.top_exec) ? data.top_exec : [],
      });
    } catch (err) {
      console.error('Failed to fetch reports', err);
      toast.error('Failed to load reports');
    } finally {
      setLoading(false);
    }
  };

  const fetchExecStats = async () => {
    try {
      const { data } = await api.get('/tickets/executor-stats');
      setExecStats(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error('Failed to fetch executor stats', err);
    }
  };

  const exportCSV = async () => {
    setExporting(true);
    try {
      const params = {};
      if (dateFrom) params.from = dateFrom;
      if (dateTo) params.to = dateTo;
      const { data: rows } = await api.get('/tickets/export', { params });
      if (!rows || !rows.length) {
        toast.error('No data in this date range');
        setExporting(false);
        return;
      }
      const headers = Object.keys(rows[0]);
      const csv = [
        '\uFEFF' + headers.join(','),
        ...rows.map(r => headers.map(h => `"${String(r[h] ?? '').replace(/"/g, '""')}"`).join(','))
      ].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tickets_${dateFrom}_to_${dateTo}.csv`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Export successful! ${rows.length} tickets`);
    } catch (err) {
      console.error('Export failed', err);
      toast.error('Export failed');
    } finally {
      setExporting(false);
    }
  };

  // Month list for quick select
  const months = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date();
    d.setMonth(d.getMonth() - i);
    months.push({
      val: d.toISOString().slice(0, 7),
      label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
    });
  }

  const setMonthRange = (ym) => {
    if (!ym) { setDateFrom(monthAgo(6)); setDateTo(today()); setReportMonth(''); return; }
    const [y, m] = ym.split('-').map(Number);
    const first = `${y}-${String(m).padStart(2, '0')}-01`;
    const last = new Date(y, m, 0).toISOString().slice(0, 10);
    setDateFrom(first); setDateTo(last); setReportMonth(ym);
  };

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: 60 }}>
      <div style={{
        width: 24, height: 24,
        border: '2.5px solid var(--fill-2)',
        borderTopColor: 'var(--label)',
        borderRadius: '50%',
        animation: 'spin .7s linear infinite',
      }} />
    </div>
  );

  if (!data) return null;

  const { stats, by_cat, by_pri, monthly, top_exec } = data;
  const total = +stats.total || 1;

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: isMobile ? '0 4px' : '0' }}>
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
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            margin: 0,
            color: 'var(--label)',
          }}>
            <BarChart3 size={isMobile ? 18 : 22} style={{ color: 'var(--label)' }} />
            Reports & Analytics
          </h2>
          <p style={{ color: 'var(--label-2)', fontSize: 12, margin: '4px 0 0' }}>
            IT team performance data & insights
          </p>
        </div>
      </div>

      {/* Export Card */}
      <Card style={{ marginBottom: 14 }}>
        <CardHeader icon={Download} title="Export Data" />
        <div style={{ padding: isMobile ? '12px' : '14px 16px' }}>
          {/* Month pills */}
          <div style={{
            display: 'flex',
            gap: 4,
            flexWrap: 'wrap',
            marginBottom: 12,
            alignItems: 'center',
          }}>
            <span style={{ fontSize: 10, color: 'var(--label-3)', fontWeight: 600, marginRight: 4 }}>
              Quick select:
            </span>
            {months.map(m => (
              <button
                key={m.val}
                type="button"
                onClick={() => setMonthRange(m.val)}
                style={{
                  padding: '4px 10px',
                  borderRadius: 'var(--r-full)',
                  fontSize: 10,
                  fontWeight: 600,
                  cursor: 'pointer',
                  border: '1px solid var(--sep)',
                  background: reportMonth === m.val ? 'var(--label)' : 'var(--fill-1)',
                  color: reportMonth === m.val ? 'var(--bg-primary)' : 'var(--label-2)',
                  transition: 'all .15s',
                }}
              >
                {m.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setMonthRange('')}
              style={{
                padding: '4px 10px',
                borderRadius: 'var(--r-full)',
                fontSize: 10,
                fontWeight: 500,
                cursor: 'pointer',
                border: '1px solid var(--sep)',
                background: 'transparent',
                color: 'var(--label-3)',
              }}
            >
              Reset
            </button>
          </div>

          {/* Date inputs */}
          <div style={{
            display: 'flex',
            gap: isMobile ? 8 : 10,
            flexWrap: 'wrap',
            alignItems: 'flex-end',
          }}>
            <div>
              <label style={{
                display: 'block',
                fontSize: 10,
                fontWeight: 600,
                color: 'var(--label-2)',
                textTransform: 'uppercase',
                letterSpacing: '.4px',
                marginBottom: 4,
              }}>
                From
              </label>
              <input
                type="date"
                value={dateFrom}
                max={dateTo}
                onChange={e => setDateFrom(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--sep)',
                  background: 'var(--bg-secondary)',
                  fontSize: 11,
                  color: 'var(--label)',
                  outline: 'none',
                  width: isMobile ? '100%' : 'auto',
                }}
              />
            </div>
            <div>
              <label style={{
                display: 'block',
                fontSize: 10,
                fontWeight: 600,
                color: 'var(--label-2)',
                textTransform: 'uppercase',
                letterSpacing: '.4px',
                marginBottom: 4,
              }}>
                To
              </label>
              <input
                type="date"
                value={dateTo}
                min={dateFrom}
                max={today()}
                onChange={e => setDateTo(e.target.value)}
                style={{
                  padding: '6px 10px',
                  borderRadius: 'var(--r-md)',
                  border: '1px solid var(--sep)',
                  background: 'var(--bg-secondary)',
                  fontSize: 11,
                  color: 'var(--label)',
                  outline: 'none',
                  width: isMobile ? '100%' : 'auto',
                }}
              />
            </div>
            <button
              onClick={exportCSV}
              disabled={exporting}
              style={{
                padding: '7px 14px',
                borderRadius: 'var(--r-md)',
                border: 'none',
                background: 'var(--label)',
                color: 'var(--bg-primary)',
                fontSize: 11,
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: 5,
                opacity: exporting ? 0.7 : 1,
                height: 'fit-content',
              }}
            >
              {exporting ? (
                <span style={{
                  width: 11, height: 11,
                  border: '2px solid currentColor',
                  borderTopColor: 'transparent',
                  borderRadius: '50%',
                  animation: 'spin .6s linear infinite',
                  display: 'inline-block',
                }} />
              ) : (
                <Download size={13} />
              )}
              {exporting ? 'Exporting…' : 'Export CSV'}
            </button>
          </div>
          <div style={{ fontSize: 10, color: 'var(--label-3)', marginTop: 8, display: 'flex', alignItems: 'center', gap: 4 }}>
            <Calendar size={10} />
            Export all tickets created between these dates
          </div>
        </div>
      </Card>

      {/* KPI Row */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? 'repeat(2, 1fr)' : 'repeat(4, 1fr)',
        gap: 10,
        marginBottom: 14,
      }}>
        <StatCard
          icon={Layers}
          label="Total Tickets"
          value={stats.total}
        />
        <StatCard
          icon={CheckCircle}
          label="Completed"
          value={stats.closed || stats.close}
          sub={`${Math.round((+(stats.closed || stats.close || 0)) / total * 100)}% rate`}
        />
        <StatCard
          icon={Clock}
          label="Waiting"
          value={stats.waiting}
        />
        <StatCard
          icon={Timer}
          label="Avg Hours"
          value={stats.avg_close_hours ?? '—'}
        />
      </div>

      {/* Charts Row 1 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
        gap: 12,
        marginBottom: 14,
      }}>
        {/* Monthly Bar Chart */}
        <Card>
          <CardHeader icon={TrendingUp} title="Monthly Tickets (6 Months)" />
          <div style={{ padding: '14px 10px 10px' }}>
            <ResponsiveContainer width="100%" height={isMobile ? 180 : 220}>
              <BarChart data={monthly.map(m => ({ ym: m.ym?.slice(5), c: +m.c }))}>
                <XAxis
                  dataKey="ym"
                  tick={{ fontSize: 10, fill: 'var(--label-3)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 10, fill: 'var(--label-3)' }}
                  allowDecimals={false}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid var(--sep)',
                    background: 'var(--bg-secondary)',
                    color: 'var(--label)',
                    fontSize: 11,
                    boxShadow: 'var(--shadow-md)',
                  }}
                />
                <Bar dataKey="c" name="Tickets" fill="var(--label)" radius={[6, 6, 0, 0]} opacity={0.8} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {/* Category Pie Chart */}
        <Card>
          <CardHeader icon={PieChartIcon} title="By Category" />
          <div style={{ padding: '14px 10px 10px' }}>
            <ResponsiveContainer width="100%" height={isMobile ? 180 : 220}>
              <PieChart>
                <Pie
                  data={by_cat.map(c => ({ name: c.category, value: +c.c }))}
                  dataKey="value"
                  cx="50%"
                  cy="50%"
                  outerRadius={isMobile ? 60 : 72}
                  innerRadius={isMobile ? 28 : 36}
                >
                  {by_cat.map((_, i) => (
                    <Cell
                      key={i}
                      fill={COLORS[i % COLORS.length]}
                      opacity={0.8}
                    />
                  ))}
                </Pie>
                <Legend
                  iconSize={8}
                  wrapperStyle={{ fontSize: '.6rem', color: 'var(--label-2)' }}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: 10,
                    border: '1px solid var(--sep)',
                    background: 'var(--bg-secondary)',
                    fontSize: 11,
                    color: 'var(--label)',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr',
        gap: 12,
        marginBottom: 14,
      }}>
        {/* Priority Distribution */}
        <Card>
          <CardHeader icon={BarChart3} title="Priority Distribution" />
          <div style={{ padding: '14px 16px' }}>
            {by_pri.map(row => {
              const pct = Math.round(+row.c / total * 100);
              const opacity = row.priority === 'high' ? 1 : row.priority === 'medium' ? 0.7 : 0.4;
              return (
                <div key={row.priority} style={{ marginBottom: 14 }}>
                  <div style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginBottom: 5,
                    alignItems: 'center',
                  }}>
                    <span style={{
                      fontSize: 11,
                      fontWeight: 600,
                      color: 'var(--label)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                    }}>
                      <span style={{
                        width: 6,
                        height: 6,
                        borderRadius: '50%',
                        background: 'var(--label)',
                        opacity,
                        display: 'inline-block',
                      }} />
                      {row.priority === 'high' ? 'High' : row.priority === 'medium' ? 'Medium' : 'Low'}
                    </span>
                    <span style={{ fontSize: 10, color: 'var(--label-3)', fontWeight: 500 }}>
                      {row.c} ({pct}%)
                    </span>
                  </div>
                  <div style={{
                    height: 5,
                    background: 'var(--fill-1)',
                    borderRadius: 5,
                    overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${pct}%`,
                      height: '100%',
                      background: 'var(--label)',
                      borderRadius: 5,
                      opacity,
                      transition: 'width .5s ease',
                    }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Top Executors */}
        <Card>
          <CardHeader icon={User} title="Top Executors" />
          {!top_exec.length ? (
            <div style={{ padding: 32, textAlign: 'center', color: 'var(--label-3)', fontSize: 12 }}>
              No data yet
            </div>
          ) : (
            <div style={{ padding: '8px 16px' }}>
              {top_exec.map((ex, i) => (
                <div
                  key={i}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '8px 0',
                    borderBottom: i < top_exec.length - 1 ? '1px solid var(--sep)' : 'none',
                  }}
                >
                  <div style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: 'var(--fill-1)',
                    color: 'var(--label-2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontWeight: 800,
                    flexShrink: 0,
                    border: '1px solid var(--sep)',
                  }}>
                    {i + 1}
                  </div>
                  <div style={{
                    width: 26,
                    height: 26,
                    borderRadius: '50%',
                    background: 'var(--fill-2)',
                    color: 'var(--label-2)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 10,
                    fontWeight: 700,
                    flexShrink: 0,
                    border: '1px solid var(--sep)',
                  }}>
                    {initials(ex.executor)}
                  </div>
                  <span style={{
                    flex: 1,
                    fontSize: 12,
                    fontWeight: 500,
                    color: 'var(--label)',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}>
                    {ex.executor}
                  </span>
                  <span style={{
                    fontSize: 10,
                    fontWeight: 600,
                    color: 'var(--label-2)',
                    background: 'var(--fill-1)',
                    padding: '2px 8px',
                    borderRadius: 'var(--r-full)',
                    border: '1px solid var(--sep)',
                    whiteSpace: 'nowrap',
                  }}>
                    {ex.c} tickets
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* Executor Performance */}
      <Card>
        <CardHeader
          icon={User}
          title="Executor Performance"
          badge="% Completed vs Open"
        />
        {!execStats.length ? (
          <div style={{ padding: 40, textAlign: 'center', color: 'var(--label-3)' }}>
            <div style={{
              width: 40,
              height: 40,
              borderRadius: 10,
              background: 'var(--fill-1)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 10px',
            }}>
              <User size={18} style={{ color: 'var(--label-3)' }} />
            </div>
            <p style={{ fontSize: 12, margin: 0 }}>No executor data yet</p>
          </div>
        ) : (
          <div style={{ padding: '8px 16px' }}>
            {execStats.map((ex, i) => {
              const closedPct = ex.total > 0 ? Math.round(ex.closed / ex.total * 100) : 0;
              const openPct = 100 - closedPct;
              return (
                <div
                  key={i}
                  style={{
                    padding: '12px 0',
                    borderBottom: i < execStats.length - 1 ? '1px solid var(--sep)' : 'none',
                  }}
                >
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    marginBottom: 8,
                    flexWrap: 'wrap',
                  }}>
                    <div style={{
                      width: 30,
                      height: 30,
                      borderRadius: '50%',
                      background: 'var(--fill-2)',
                      color: 'var(--label-2)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: 11,
                      fontWeight: 700,
                      flexShrink: 0,
                      border: '1px solid var(--sep)',
                    }}>
                      {initials(ex.executor_name)}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--label)' }}>
                        {ex.executor_name}
                      </div>
                      <div style={{ fontSize: 10, color: 'var(--label-3)' }}>
                        {ex.total} total tickets
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                      <span style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: 'var(--ios-green)',
                        background: 'var(--fill-green)',
                        padding: '2px 8px',
                        borderRadius: 'var(--r-full)',
                        border: '1px solid var(--sep)',
                      }}>
                        {ex.closed} done
                      </span>
                      <span style={{
                        fontSize: 10,
                        fontWeight: 600,
                        color: 'var(--label-2)',
                        background: 'var(--fill-1)',
                        padding: '2px 8px',
                        borderRadius: 'var(--r-full)',
                        border: '1px solid var(--sep)',
                      }}>
                        {ex.open} open
                      </span>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div style={{ marginTop: 4 }}>
                    <div style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      marginBottom: 4,
                      fontSize: 10,
                    }}>
                      <span style={{ color: 'var(--label-3)', display: 'flex', alignItems: 'center', gap: 3 }}>
                        <CheckCircle size={9} style={{ color: 'var(--ios-green)' }} />
                        Completed {closedPct}%
                      </span>
                      <span style={{ color: 'var(--label-3)', display: 'flex', alignItems: 'center', gap: 3 }}>
                        {openPct}% Open
                        <Clock size={9} style={{ color: 'var(--label-2)' }} />
                      </span>
                    </div>
                    <div style={{
                      height: 6,
                      background: 'var(--fill-1)',
                      borderRadius: 6,
                      overflow: 'hidden',
                      display: 'flex',
                    }}>
                      <div style={{
                        width: `${closedPct}%`,
                        height: '100%',
                        background: 'var(--ios-green)',
                        transition: 'width .5s',
                      }} />
                      <div style={{
                        flex: 1,
                        height: '100%',
                        background: 'var(--fill-2)',
                        opacity: 0.6,
                      }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>
    </div>
  );
}