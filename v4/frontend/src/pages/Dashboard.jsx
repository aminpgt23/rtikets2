import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Layers, Clock, CheckCircle, Plus, ArrowRight, Search, RefreshCw,
  BarChart2, Users, BookOpen, Bell, Settings, Briefcase,
  AlertTriangle, CalendarDays, Calendar, CalendarRange,
  ChevronLeft, ChevronRight
} from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { tid, ago, statusBadge, initials } from '../utils/helpers';
import { WaIconLink } from '../components/WaBtn';
import PriorityIcon from '../components/PriorityIcon';

const MONTHS_ID  = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const DAYS_SHORT = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];
const DAYS_FULL  = ['Minggu','Senin','Selasa','Rabu','Kamis','Jumat','Sabtu'];
const AV_COLORS  = ['#007AFF','#34C759','#FF9500','#AF52DE','#FF2D55','#5856D6','#5AC8FA','#FF3B30','#00C7BE','#FF6B35'];

function ymd(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function sameDay(a,b){ return ymd(a)===ymd(b); }
function addDays(d,n){ const r=new Date(d); r.setDate(r.getDate()+n); return r; }
function startOfWeek(d){ const r=new Date(d); r.setDate(r.getDate()-r.getDay()); return r; }
function avColor(str=''){ let h=0; for(const c of str) h=(h*31+c.charCodeAt(0))&0xFFFFFF; return AV_COLORS[Math.abs(h)%AV_COLORS.length]; }

/** Compute percentage safely: if all are closed (open=0), return 100 */
function closePct(closed, total){
  if(!total || total === 0) return 0;
  // If closed equals total, it's 100% regardless of rounding
  if(+closed >= +total) return 100;
  return Math.round((+closed / +total) * 100);
}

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

function PctBar({ pct, color }){
  return(
    <div style={{ height:4, background:'var(--fill-2)', borderRadius:2, overflow:'hidden', marginTop:4 }}>
      <div style={{ width:`${Math.min(pct,100)}%`, height:'100%', background:color||'var(--ios-blue)', borderRadius:2, transition:'width .6s cubic-bezier(.4,0,.2,1)' }}/>
    </div>
  );
}

function MiniStat({ label, value, sub, color, icon:Icon, bg, onClick }) {
  return(
    <div 
      className="stat-card ministat-responsive" 
      style={{ minWidth:0, cursor: onClick ? 'pointer' : 'default' }}
      onClick={onClick}
    >
      <div className="stat-ico" style={{ background:bg||'var(--fill-blue)', color:color||'var(--ios-blue)' }}><Icon className="ministat-icon"/></div>
      <div className="ministat-content">
        <div className="stat-val" style={{ color }}>{value??'—'}</div>
        <div className="ministat-text-group">
          <div className="stat-lbl">{label}</div>
          {sub && <div className="stat-hint">{sub}</div>}
        </div>
      </div>
    </div>
  );
}

/* ═══ EXECUTOR SUMMARY CARD (mobile) ═══ */
function ExecutorCard({ ex, isMobile }) {
  const pct = +ex.close_pct || 0;
  const color = avColor(ex.executor_name || '');
  const pctColor = pct >= 70 ? 'var(--ios-green)' : pct >= 40 ? 'var(--ios-orange)' : 'var(--ios-red)';
  return (
    <div style={{
      background: 'var(--bg-secondary)',
      border: '1px solid var(--sep)',
      borderRadius: 'var(--r-lg)',
      padding: '12px 14px',
      display: 'flex',
      alignItems: 'center',
      gap: 12,
    }}>
      <div className="avatar av-sm" style={{ background: color, flexShrink: 0 }}>{initials(ex.executor_name || '?')}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: '.8rem', marginBottom: 2 }}>{ex.executor_name}</div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 5 }}>
          <span className="badge badge-info" style={{ fontSize: '.65rem' }}>Hari Ini: {ex.today_count ?? 0}</span>
          <span style={{ fontSize: '.68rem', color: 'var(--label-3)' }}>Total: <b>{ex.total ?? 0}</b></span>
          <span className="badge badge-complete" style={{ fontSize: '.65rem' }}>Close: {ex.closed ?? 0}</span>
          <span className="badge badge-on_progress" style={{ fontSize: '.65rem' }}>Open: {ex.open_count ?? 0}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ flex: 1, height: 5, background: 'var(--fill-2)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: pctColor, borderRadius: 3, transition: 'width .6s cubic-bezier(.4,0,.2,1)' }}/>
          </div>
          <span style={{ fontSize: '.72rem', fontWeight: 700, color: pctColor, flexShrink: 0 }}>{pct}%</span>
        </div>
      </div>
    </div>
  );
}

/* ═══ RESPONSIVE CALENDAR ═══════════════════════════════════════ */
function ExecutorCalendar({ calData, isMobile }){
  const today  = new Date();
  const [view,   setView]   = useState('month');
  const [cursor, setCursor] = useState(new Date());
  const [selDay, setSelDay] = useState(null);

  const prev = ()=>{
    if(view==='month') setCursor(d=>new Date(d.getFullYear(),d.getMonth()-1,1));
    else if(view==='week') setCursor(d=>addDays(d,-7));
    else setCursor(d=>addDays(d,-1));
  };
  const next = ()=>{
    if(view==='month') setCursor(d=>new Date(d.getFullYear(),d.getMonth()+1,1));
    else if(view==='week') setCursor(d=>addDays(d,7));
    else setCursor(d=>addDays(d,1));
  };
  const goToday = ()=>{ setCursor(new Date()); setSelDay(new Date()); };

  const headerLabel = useMemo(()=>{
    if(view==='month') return `${MONTHS_ID[cursor.getMonth()]} ${cursor.getFullYear()}`;
    if(view==='week'){
      const s=startOfWeek(cursor), e=addDays(s,6);
      if(s.getMonth()===e.getMonth()) return `${s.getDate()}–${e.getDate()} ${MONTHS_ID[s.getMonth()]} ${s.getFullYear()}`;
      return `${s.getDate()} ${MONTHS_ID[s.getMonth()]} – ${e.getDate()} ${MONTHS_ID[e.getMonth()]} ${e.getFullYear()}`;
    }
    return `${DAYS_FULL[cursor.getDay()]}, ${cursor.getDate()} ${MONTHS_ID[cursor.getMonth()]} ${cursor.getFullYear()}`;
  },[view,cursor]);

  const getDay = d => calData[ymd(d)] || [];

  const MonthView = ()=>{
    const firstDay = new Date(cursor.getFullYear(),cursor.getMonth(),1);
    const lastDay  = new Date(cursor.getFullYear(),cursor.getMonth()+1,0);
    const cells = [];
    for(let i=0;i<firstDay.getDay();i++) cells.push(null);
    for(let d=1;d<=lastDay.getDate();d++) cells.push(new Date(cursor.getFullYear(),cursor.getMonth(),d));
    return(
      <div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(7, minmax(0, 1fr))', gap:0, borderBottom:'1px solid var(--sep)' }}>
          {DAYS_SHORT.map(d=>(
            <div key={d} style={{ padding:'7px 0', textAlign:'center', fontSize: isMobile ? '.6rem' : '.65rem', fontWeight:700, color:'var(--label-3)', letterSpacing:'.04em' }}>{d}</div>
          ))}
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(7, minmax(0, 1fr))', gap:0 }}>
          {cells.map((d,i)=>{
            if(!d) return <div key={`p${i}`} style={{ minHeight: isMobile ? 70 : 74, borderRight:'1px solid var(--sep)', borderBottom:'1px solid var(--sep)' }}/>;
            const isToday = sameDay(d,today);
            const isSel   = selDay && sameDay(d,selDay);
            const execs   = getDay(d);
            return(
              <div key={i} onClick={()=>{ setSelDay(d); setCursor(d); }}
                style={{
                  minHeight: isMobile ? 70 : 74, padding:'4px 2px', cursor:'pointer',
                  borderRight:'1px solid var(--sep)', borderBottom:'1px solid var(--sep)',
                  background: isSel ? 'var(--fill-blue)' : isToday ? 'rgba(0,122,255,.04)' : 'transparent',
                  transition:'background .15s',
                }}>
                <div style={{
                  width:22, height:22, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                  marginBottom:2, fontSize:'.7rem', fontWeight: isToday?800:600,
                  background: isToday ? 'var(--ios-blue)' : 'transparent',
                  color: isToday ? '#fff' : isSel ? 'var(--ios-blue)' : 'var(--label)',
                  margin:'0 auto 2px auto',
                }}>{d.getDate()}</div>
                <div style={{ display:'flex', flexDirection:'column', gap:2 }}>
                  {execs.slice(0, isMobile ? 1 : 2).map(ex=>(
                    <div key={ex.executor_id} style={{
                      display:'flex', alignItems:'center', gap:2, padding:'1px 3px',
                      borderRadius:4, background:avColor(ex.executor_name)+'22',
                    }}>
                      <span style={{ width:5, height:5, borderRadius:'50%', background:avColor(ex.executor_name), flexShrink:0 }}/>
                      <span style={{ fontSize: isMobile ? '.5rem' : '.58rem', fontWeight:700, color:avColor(ex.executor_name), overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', maxWidth: isMobile ? 28 : 38 }}>
                        {ex.executor_name?.split(' ')[0]}
                      </span>
                      <span style={{ fontSize: isMobile ? '.5rem' : '.6rem', fontWeight:800, color:avColor(ex.executor_name), marginLeft:'auto' }}>{ex.count}</span>
                    </div>
                  ))}
                  {execs.length>(isMobile?1:2) && <div style={{ fontSize:'.55rem', color:'var(--label-3)', textAlign:'center' }}>+{execs.length-(isMobile?1:2)}</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const WeekView = ()=>{
    const ws   = startOfWeek(cursor);
    const days = Array.from({length:7},(_,i)=>addDays(ws,i));
    return(
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7, minmax(0, 1fr))', gap:0, minHeight:200 }}>
        {days.map(d=>{
          const isToday = sameDay(d,today);
          const isSel   = selDay && sameDay(d,selDay);
          const execs   = getDay(d);
          return(
            <div key={ymd(d)} onClick={()=>{ setSelDay(d); setCursor(d); }}
              style={{
                borderRight:'1px solid var(--sep)', cursor:'pointer',
                background: isSel ? 'var(--fill-blue)' : 'transparent', transition:'background .15s',
              }}>
              <div style={{
                padding:'8px 2px 6px', borderBottom:'1px solid var(--sep)',
                display:'flex', flexDirection:'column', alignItems:'center', gap:2,
              }}>
                <span style={{ fontSize: isMobile ? '.55rem' : '.6rem', fontWeight:700, color: isToday?'var(--ios-blue)':'var(--label-3)', letterSpacing:'.04em' }}>
                  {DAYS_SHORT[d.getDay()]}
                </span>
                <span style={{
                  width: isMobile ? 24 : 26, height: isMobile ? 24 : 26, borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center',
                  background: isToday ? 'var(--ios-blue)' : 'transparent',
                  color: isToday ? '#fff' : 'var(--label)', fontSize: isMobile ? '.7rem' : '.875rem', fontWeight:700,
                }}>{d.getDate()}</span>
              </div>
              <div style={{ padding:'4px 2px', display:'flex', flexDirection:'column', gap:3 }}>
                {execs.length===0
                  ? <div style={{ textAlign:'center', color:'var(--label-4)', fontSize: isMobile ? '.55rem' : '.65rem', paddingTop:4 }}>·</div>
                  : execs.map(ex=>(
                      <div key={ex.executor_id} style={{
                        padding:'2px 4px', borderRadius:4,
                        background:avColor(ex.executor_name)+'18',
                        borderLeft:`2px solid ${avColor(ex.executor_name)}`,
                      }}>
                        <div style={{ fontSize: isMobile ? '.5rem' : '.62rem', fontWeight:700, color:avColor(ex.executor_name), overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                          {ex.executor_name?.split(' ')[0]}
                        </div>
                        <div style={{ fontSize: isMobile ? '.55rem' : '.7rem', fontWeight:800, color:avColor(ex.executor_name) }}>{ex.count} task</div>
                      </div>
                    ))
                }
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const DayView = ()=>{
    const execs = getDay(cursor);
    const total = execs.reduce((s,e)=>s+(+e.count||0),0);
    const isToday = sameDay(cursor,today);
    return(
      <div style={{ padding: isMobile ? '0 12px 12px' : '0 16px 16px' }}>
        <div style={{ display:'flex', alignItems:'center', gap: isMobile ? 12 : 16, padding: isMobile ? '12px 0' : '16px 0', borderBottom:'1px solid var(--sep)', marginBottom:12 }}>
          <div style={{
            width: isMobile ? 44 : 52, height: isMobile ? 44 : 52, borderRadius:16,
            background: isToday ? 'var(--ios-blue)' : 'var(--fill-2)',
            color: isToday ? '#fff' : 'var(--label)',
            display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', flexShrink:0,
          }}>
            <span style={{ fontSize:'.58rem', fontWeight:700, letterSpacing:'.06em' }}>{DAYS_SHORT[cursor.getDay()]}</span>
            <span style={{ fontSize: isMobile ? '1rem' : '1.25rem', fontWeight:800, lineHeight:1.1 }}>{cursor.getDate()}</span>
          </div>
          <div>
            <div style={{ fontSize: isMobile ? '.8rem' : '.9rem', fontWeight:700 }}>{MONTHS_ID[cursor.getMonth()]} {cursor.getFullYear()}</div>
            <div style={{ fontSize: isMobile ? '.7rem' : '.78rem', color:'var(--label-3)' }}>{total} task dijadwalkan</div>
          </div>
          <div style={{
            marginLeft:'auto', fontSize: isMobile ? '1.6rem' : '2rem', fontWeight:800,
            color: total>0 ? 'var(--ios-blue)' : 'var(--label-4)', letterSpacing:'-.04em',
          }}>{total}</div>
        </div>
        {execs.length===0
          ? <div style={{ textAlign:'center', padding:'24px 0', color:'var(--label-3)', fontSize:'.8125rem' }}>Tidak ada task terjadwal</div>
          : execs.map((ex,i)=>{
              const color = avColor(ex.executor_name);
              const pct   = total>0 ? Math.round(ex.count/total*100) : 0;
              return(
                <div key={ex.executor_id} style={{
                  display:'flex', alignItems:'center', gap:12, padding:'12px 0',
                  borderBottom:'1px solid var(--sep)', animation:'fadeUp .3s ease both',
                  animationDelay:`${i*50}ms`,
                }}>
                  <div style={{
                    width:38, height:38, borderRadius:'50%', background:color, color:'#fff',
                    fontWeight:800, fontSize:'.75rem', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
                  }}>{initials(ex.executor_name)}</div>
                  <div style={{ flex:1 }}>
                    <div style={{ fontWeight:700, fontSize: isMobile ? '.75rem' : '.8125rem', marginBottom:5 }}>{ex.executor_name}</div>
                    <div style={{ height:5, background:'var(--fill-2)', borderRadius:3, overflow:'hidden' }}>
                      <div style={{ width:`${pct}%`, height:'100%', background:color, borderRadius:3, transition:'width .6s cubic-bezier(.4,0,.2,1)' }}/>
                    </div>
                  </div>
                  <div style={{ textAlign:'right', flexShrink:0 }}>
                    <div style={{ fontSize: isMobile ? '1.2rem' : '1.5rem', fontWeight:800, color, lineHeight:1 }}>{ex.count}</div>
                    <div style={{ fontSize: isMobile ? '.55rem' : '.62rem', color:'var(--label-3)', fontWeight:600 }}>task · {pct}%</div>
                  </div>
                </div>
              );
            })
        }
      </div>
    );
  };

  const SelPanel = ()=>{
    if(!selDay || view==='day') return null;
    const execs = getDay(selDay);
    const total = execs.reduce((s,e)=>s+(+e.count||0),0);
    return(
      <div style={{ borderTop:'1px solid var(--sep)', background:'var(--bg-tertiary)' }}>
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'8px 14px 6px' }}>
          <span style={{ fontWeight:700, fontSize:'.8rem' }}>
            {DAYS_FULL[selDay.getDay()]}, {selDay.getDate()} {MONTHS_ID[selDay.getMonth()]}
          </span>
          <span style={{ fontSize:'.72rem', color:'var(--label-3)', fontWeight:600 }}>{total} task</span>
        </div>
        {execs.length===0
          ? <div style={{ padding:'8px 14px 10px', color:'var(--label-3)', fontSize:'.78rem' }}>Tidak ada task dijadwalkan</div>
          : <div style={{ padding:'0 10px 10px', display:'flex', flexWrap:'wrap', gap:6 }}>
              {execs.map(ex=>{
                const color = avColor(ex.executor_name);
                return(
                  <div key={ex.executor_id} style={{
                    display:'flex', alignItems:'center', gap:7, padding:'5px 10px 5px 6px',
                    background:color+'16', borderRadius:20, border:`1px solid ${color}30`,
                  }}>
                    <div style={{
                      width:22, height:22, borderRadius:'50%', background:color, color:'#fff',
                      fontWeight:800, fontSize:'.5rem', display:'flex', alignItems:'center', justifyContent:'center',
                    }}>{initials(ex.executor_name)}</div>
                    <span style={{ fontSize:'.75rem', fontWeight:600, color:'var(--label)' }}>{ex.executor_name?.split(' ')[0]}</span>
                    <span style={{ fontSize:'.78rem', fontWeight:800, color }}>{ex.count}</span>
                  </div>
                );
              })}
            </div>
        }
      </div>
    );
  };

  return(
    <div style={{ background:'var(--bg-secondary)', borderRadius:'var(--r-lg)', boxShadow:'var(--shadow-xs)', border:'1px solid var(--sep)', overflow:'hidden' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding: isMobile ? '10px 12px' : '12px 14px', borderBottom:'1px solid var(--sep)', flexWrap:'wrap', gap:8 }}>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <button onClick={prev} style={{ background:'var(--fill-1)', border:'1px solid var(--sep)', borderRadius:8, width:28, height:28, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'var(--label-2)' }}>
            <ChevronLeft size={15}/>
          </button>
          <button onClick={next} style={{ background:'var(--fill-1)', border:'1px solid var(--sep)', borderRadius:8, width:28, height:28, display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'var(--label-2)' }}>
            <ChevronRight size={15}/>
          </button>
          <button onClick={goToday} style={{ padding:'4px 10px', borderRadius:'var(--r-full)', border:'1px solid var(--sep)', background:'var(--fill-1)', fontSize: isMobile ? '.65rem' : '.72rem', fontWeight:700, cursor:'pointer', color:'var(--label-2)', fontFamily:'var(--font)' }}>
            Hari Ini
          </button>
          <span style={{ fontSize: isMobile ? '.8rem' : '.9rem', fontWeight:800, letterSpacing:'-.02em', paddingLeft:4 }}>{headerLabel}</span>
        </div>
        <div className="segmented" style={{ fontSize: isMobile ? '.7rem' : '.8rem' }}>
          {[['month','Bulan'],['week','Minggu'],['day','Hari']].map(([v,l])=>(
            <button key={v} className={`seg-btn${view===v?' active':''}`} onClick={()=>setView(v)} style={{ padding: isMobile ? '4px 10px' : '6px 14px' }}>{l}</button>
          ))}
        </div>
      </div>

      {view==='month' && <MonthView/>}
      {view==='week'  && <WeekView/>}
      {view==='day'   && <DayView/>}

      <SelPanel/>

      <div style={{ display:'flex', alignItems:'center', gap:6, padding:'7px 14px', borderTop:'1px solid var(--sep)', background:'var(--bg-tertiary)' }}>
        <span style={{ width:8, height:8, borderRadius:'50%', background:'var(--ios-blue)' }}/>
        <span style={{ fontSize:'.67rem', color:'var(--label-3)' }}>Jumlah task aktif per executor per hari (berdasarkan tanggal pembuatan)</span>
      </div>
    </div>
  );
}

/* ═══ DASHBOARD ═══════════════════════════════════════════════ */
export default function Dashboard(){
  const { user, isAdmin, isExecutor } = useAuth();
  const navigate = useNavigate();
  const isMobile = useMediaQuery('(max-width: 768px)');

  const [summary,     setSummary]     = useState(null);
  const [stats,       setStats]       = useState(null);
  const [calData,     setCalData]     = useState({});
  const [tickets,     setTickets]     = useState([]);
  const [total,       setTotal]       = useState(0);
  const [pages,       setPages]       = useState(1);
  const [page,        setPage]        = useState(1);
  const [q,           setQ]           = useState('');
  const [statusF,     setStatusF]     = useState('');
  const [sort,        setSort]        = useState('newest');
  const [filter,      setFilter]      = useState('all');
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [runningText, setRunningText] = useState('');

  const fetchCalendar = useCallback(async()=>{
    if(!isAdmin && !isExecutor) return;
    try {
      const params = { limit:1000, sort:'newest' };
      if(!isAdmin) params.filter='my';
      const { data } = await api.get('/tickets', { params });
      const rows = data.rows||[];
      const agg = {};
      for(const t of rows){
        if(!t.executor_name) continue;
        const d = ymd(new Date(t.created_at));
        if(!agg[d]) agg[d]={};
        const eid = t.executor_id||t.executor_name;
        if(!agg[d][eid]) agg[d][eid]={ executor_id:eid, executor_name:t.executor_name, count:0 };
        agg[d][eid].count++;
      }
      const result={};
      for(const [date,exMap] of Object.entries(agg)){
        result[date]=Object.values(exMap).sort((a,b)=>b.count-a.count);
      }
      setCalData(result);
    } catch{}
  },[isAdmin,isExecutor]);

  const fetchAll = useCallback(async()=>{
    try {
      const [statsRes,settRes] = await Promise.all([
        api.get('/tickets/stats'),
        api.get('/settings'),
      ]);
      setStats(statsRes.data);
      setRunningText(settRes.data.running_text||'');
      if(isAdmin||isExecutor){
        const { data } = await api.get('/tickets/dashboard');
        setSummary(data);
      }
    } catch{}
  },[isAdmin,isExecutor]);

  const fetchTickets = useCallback(async()=>{
    setLoading(true);
    try {
      const { data } = await api.get('/tickets', { params:{ q, status:statusF, sort, filter, page, limit:10 } });
      setTickets(data.rows); setTotal(data.total); setPages(data.pages);
    } catch{} finally{ setLoading(false); }
  },[q,statusF,sort,filter,page]);

  useEffect(()=>{ fetchAll(); fetchCalendar(); },[fetchAll,fetchCalendar]);
  useEffect(()=>{ fetchTickets(); },[fetchTickets]);

  const handleRefresh = async()=>{
    setRefreshing(true);
    await fetchAll(); await fetchTickets(); await fetchCalendar();
    setRefreshing(false);
  };

  const trendData = stats?.trend?.map(t=>({ d:t.d?.slice(5), c:+t.c }))||[];

  const navigateToTickets = (status = null) => {
    if (status) navigate(`/tickets?status=${status}`);
    else navigate('/tickets');
  };

  return(
    <div style={{ padding: isMobile ? '0 0.75rem' : '0 1rem', overflowX: 'hidden' }}>
      {runningText && (
        <div className="running-text-bar mb16" style={{ marginBottom: '1rem' }}>
          <span className="running-text-inner">🔔 &nbsp; {runningText} &nbsp;&nbsp;&nbsp;&nbsp;&nbsp; 🔔 &nbsp; {runningText}</span>
        </div>
      )}

      <div className="fb mb20" style={{ flexWrap: 'wrap', gap: 12, marginBottom: '1.25rem' }}>
        <div>
          <h2 style={{ fontSize: isMobile ? '1.1rem' : '1.25rem', fontWeight:800, letterSpacing:'-.02em' }}>Dashboard</h2>
          <p className="t3 tsm" style={{ fontSize: isMobile ? '0.7rem' : '0.8rem' }}>Selamat datang, {user?.name} 👋</p>
        </div>
        <div className="fc g8" style={{ flexWrap: 'wrap', gap: 8 }}>
          <button className="btn btn-secondary btn-sm btn-pill" onClick={handleRefresh} disabled={refreshing} title="Refresh">
            <RefreshCw size={13} style={{ animation:refreshing?'spin .65s linear infinite':'none' }}/>
          </button>
          <Link to="/tickets/new" className="btn btn-primary btn-sm btn-pill"><Plus size={14}/> New Ticket</Link>
        </div>
      </div>

      {/* KPI */}
      {stats && (
        <div className="stat-grid fade-up s1" style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
          gap: '0.75rem',
          marginBottom: '1.5rem'
        }}>
          <MiniStat 
            icon={Layers}      
            value={stats.total}       
            label="Total"   
            bg="var(--fill-blue)"   
            color="var(--ios-blue)"   
            sub="All time"
            onClick={() => navigateToTickets()}
          />
          <MiniStat 
            icon={Clock}       
            value={stats.waiting}     
            label="Waiting" 
            bg="var(--fill-yellow)" 
            color="#8A6500"           
            sub={stats.waiting>0?'⚠️ Perlu aksi':'✅ Aman'}
            onClick={() => navigateToTickets('waiting')}
          />
          <MiniStat 
            icon={CheckCircle} 
            value={stats.on_progress} 
            label="Proses"  
            bg="var(--fill-orange)" 
            color="var(--ios-orange)" 
            sub="Dikerjakan"
            onClick={() => navigateToTickets('accepted')}
          />
          <MiniStat 
            icon={CheckCircle} 
            value={stats.close}       
            label="Closed"  
            bg="var(--fill-green)"  
            color="var(--ios-green)"
            sub={stats.total>0 ? `${closePct(stats.close, stats.total)}% selesai` : '—'}
            onClick={() => navigateToTickets('close')}
          />
        </div>
      )}

      {/* Calendar */}
      <div className="fade-up s2 mb20" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:10, flexWrap:'wrap' }}>
          <CalendarDays size={17} style={{ color:'var(--ios-blue)' }}/>
          <div>
            <h3 style={{ fontSize: isMobile ? '.85rem' : '.9375rem', fontWeight:800, letterSpacing:'-.01em', lineHeight:1.2 }}>Calendar Task</h3>
            <p className="txs t3" style={{ marginTop:1, fontSize: isMobile ? '.65rem' : '.7rem' }}>Distribusi task per executor per hari</p>
          </div>
        </div>
        <ExecutorCalendar calData={calData} isMobile={isMobile}/>
      </div>

      {/* Admin/Executor Summary */}
      {(isAdmin||isExecutor) && summary && (
        <div className="fade-up s2 mb20" style={{ marginBottom: '1.5rem' }}>
          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', 
            gap: '0.75rem',
            marginBottom: '1rem'
          }}>
            {[
              { icon:CalendarDays,  label:'Hari Ini',  data:summary.today,      c:'var(--ios-blue)' },
              { icon:Calendar,      label:'Bulan Ini', data:summary.this_month, c:'var(--ios-green)' },
              { icon:CalendarRange, label:'Bulan Lalu',data:summary.prev_month, c:'var(--ios-purple)' },
            ].map(({ icon:Icon, label, data, c })=>{
              /* Fix: if all tickets are closed → 100% */
              const pct = closePct(data?.closed, data?.total);
              return(
                <div key={label} className="card" style={{ padding: isMobile ? '12px' : '16px' }}>
                  <div className="fc g8 mb10">
                    <div style={{ width:32,height:32,borderRadius:9,background:`${c}22`,color:c,display:'flex',alignItems:'center',justifyContent:'center' }}><Icon size={16}/></div>
                    <span className="fw7 tsm" style={{ fontSize: isMobile ? '.7rem' : '.8rem' }}>{label}</span>
                  </div>
                  <div style={{ fontSize: isMobile ? '1.3rem' : '1.625rem', fontWeight:800, letterSpacing:'-.03em', color:c }}>{data?.total??0}</div>
                  <div className="txs t3 mt4" style={{ fontSize: isMobile ? '.65rem' : '.7rem' }}>Closed: {data?.closed??0} ({pct}%)</div>
                  <PctBar pct={pct} color={c}/>
                </div>
              );
            })}
          </div>

          {summary.all_time && (
            <div className="card mb14" style={{ padding:'14px 18px', marginBottom: '1rem' }}>
              <div className="fb" style={{ flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div className="tsm fw7" style={{ fontSize: isMobile ? '.7rem' : '.8rem' }}>Persentase Close — All Time</div>
                  <div className="txs t3" style={{ fontSize: isMobile ? '.65rem' : '.7rem' }}>{summary.all_time.total} total ticket</div>
                </div>
                <div style={{ fontSize: isMobile ? '1.3rem' : '1.5rem', fontWeight:800, color:'var(--ios-green)' }}>
                  {closePct(summary.all_time.closed, summary.all_time.total)}%
                </div>
              </div>
              <PctBar pct={closePct(summary.all_time.closed, summary.all_time.total)} color="var(--ios-green)"/>
            </div>
          )}

          {summary.by_executor?.length>0 && (
            <div className="card fade-up s3">
              <div className="card-hdr">
                <span className="card-title" style={{ fontSize: isMobile ? '.85rem' : '1rem' }}>Summary per Executor</span>
              </div>
              {/* Mobile: Card layout, Desktop: Table */}
              {isMobile ? (
                <div style={{ padding: '0.75rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {summary.by_executor.map(ex => (
                    <ExecutorCard key={ex.id} ex={ex} isMobile={isMobile}/>
                  ))}
                </div>
              ) : (
                <div className="tbl-wrap" style={{ overflowX: 'auto' }}>
                  <table style={{ minWidth: 500 }}>
                    <thead>
                      <tr>
                        <th>Executor</th><th>Hari Ini</th><th>Total</th><th>Close</th><th>Open</th><th>% Close</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summary.by_executor.map(ex=>{
                        const pct = closePct(ex.closed, ex.total);
                        const color=avColor(ex.executor_name||'');
                        return(
                          <tr key={ex.id}>
                            <td>
                              <div className="fc g8">
                                <div className="avatar av-sm" style={{ background:color }}>{initials(ex.executor_name||'?')}</div>
                                <span className="fw6 tsm">{ex.executor_name}</span>
                              </div>
                            </td>
                            <td><span className="badge badge-info">{ex.today_count??0}</span></td>
                            <td className="fw6 tsm">{ex.total??0}</td>
                            <td><span className="badge badge-complete">{ex.closed??0}</span></td>
                            <td><span className="badge badge-on_progress">{ex.open_count??0}</span></td>
                            <td>
                              <div style={{ minWidth:80 }}>
                                <div className="fb txs mb2"><span style={{ color:'var(--ios-green)', fontWeight:600, fontSize:'.7rem' }}>{pct}%</span></div>
                                <PctBar pct={pct} color={pct>=70?'var(--ios-green)':pct>=40?'var(--ios-orange)':'var(--ios-red)'}/>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Ticket section */}
      <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '2fr 1fr', gap: '1rem' }}>
        <div className="card fade-up s3">
          <div className="card-hdr" style={{ flexWrap: 'wrap', gap: 8 }}>
            <div className="fc g10">
              <span className="card-title" style={{ fontSize: isMobile ? '.9rem' : '1rem' }}>{filter==='my'?'Tiket Saya':'Semua Tiket'}</span>
              <span className="badge badge-neutral" style={{ fontSize: isMobile ? '.7rem' : '.8rem' }}>{total}</span>
            </div>
            {isAdmin && (
              <div className="segmented" style={{ fontSize: isMobile ? '.7rem' : '.8rem' }}>
                <button className={`seg-btn ${filter!=='my'?'active':''}`} onClick={()=>{ setFilter('all'); setPage(1); }}>All</button>
                <button className={`seg-btn ${filter==='my'?'active':''}`}  onClick={()=>{ setFilter('my');  setPage(1); }}>Mine</button>
              </div>
            )}
          </div>
          <div className="filter-bar" style={{ flexWrap: 'wrap', gap: 8, padding: isMobile ? '0.5rem' : '0.75rem' }}>
            <div className="search-bar" style={{ flex: '1 1 200px' }}>
              <span className="search-ico"><Search size={14}/></span>
              <input placeholder="Search…" value={q} onChange={e=>{ setQ(e.target.value); setPage(1); }} style={{ fontSize: isMobile ? '0.75rem' : '0.85rem' }}/>
            </div>
            <div className="pills" style={{ flexWrap: 'wrap', gap: 4 }}>
              {[['','All'],['waiting','Waiting'],['accepted','Accepted'],['close','Closed']].map(([v,l])=>(
                <span key={v} className={`pill ${statusF===v?'active':''}`} onClick={()=>{ setStatusF(v); setPage(1); }} style={{ fontSize: isMobile ? '.7rem' : '.75rem', padding: isMobile ? '4px 10px' : '5px 12px' }}>{l}</span>
              ))}
            </div>
            <select className="form-ctrl" style={{ width:'auto', fontSize: isMobile ? '.7rem' : '.75rem', marginLeft: isMobile ? '0' : 'auto' }} value={sort} onChange={e=>setSort(e.target.value)}>
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="updated">Updated</option>
              <option value="priority">Prioritas</option>
            </select>
          </div>

          {loading ? (
            <div className="empty"><div className="spinner"/></div>
          ) : tickets.length === 0 ? (
            <div className="empty">
              <div className="empty-ico"><Layers size={24}/></div>
              <h5 style={{ fontSize: isMobile ? '.85rem' : '1rem' }}>Tidak ada tiket</h5>
              <Link to="/tickets/new" className="btn btn-primary btn-sm mt12 btn-pill"><Plus size={13}/> Buat Ticket</Link>
            </div>
          ) : isMobile ? (
            <div style={{ padding: '0.75rem' }}>
              {tickets.map(t => {
                const sb = statusBadge(t.status);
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
                      cursor: 'pointer'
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
                      {isAdmin && <div>⚙️ {t.executor_name || '—'}</div>}
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', borderTop: '1px solid var(--sep)', paddingTop: '0.5rem' }}>
                      <span style={{ fontSize: '0.65rem', color: 'var(--label-3)' }}>Update: {ago(t.updated_at)}</span>
                      <ArrowRight size={13} className="t3"/>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="tbl-wrap" style={{ overflowX: 'auto' }}>
              <table style={{ minWidth: 640 }}>
                <thead>
                  <tr>
                    <th>ID</th><th>Judul</th>
                    {(isAdmin||isExecutor) && <th>Requester</th>}
                    {isAdmin && <th>Executor</th>}
                    <th>Prioritas</th><th>Status</th><th>Update</th><th></th>
                  </tr>
                </thead>
                <tbody>
                  {tickets.map(t=>{
                    const sb=statusBadge(t.status);
                    return(
                      <tr key={t.id} style={{ cursor:'pointer' }} onClick={()=>navigate(`/tickets/${t.id}`)}>
                        <td className="td-id">{tid(t.id)}</td>
                        <td style={{ maxWidth:200 }}>
                          <div className="trunc fw6 tsm">{t.title}</div>
                          <div className="trunc txs t3">{t.category}</div>
                        </td>
                        {(isAdmin||isExecutor) && (
                          <td><div className="fc g5"><span className="tsm trunc" style={{ maxWidth:80 }}>{t.rname||'—'}</span><WaIconLink no={t.rno_wa||t.no_wa_user}/></div></td>
                        )}
                        {isAdmin && <td className="td-muted tsm">{t.executor_name||<span className="t3 txs">—</span>}</td>}
                        <td><PriorityIcon p={t.priority}/></td>
                        <td><span className={`badge ${sb.cls}`}>{sb.label}</span></td>
                        <td className="td-muted txs">{ago(t.updated_at)}</td>
                        <td><ArrowRight size={13} className="t3"/></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {pages>1 && (
            <div className="fb" style={{ padding:'10px 16px', borderTop:'1px solid var(--sep)', flexWrap:'wrap', gap:8 }}>
              <span className="txs t3" style={{ fontSize: isMobile ? '.65rem' : '.7rem' }}>{tickets.length} of {total}</span>
              <div className="pager">
                <button className="pg-btn" disabled={page<=1} onClick={()=>setPage(p=>p-1)}>‹</button>
                {Array.from({length:Math.min(pages,5)},(_,i)=>i+1).map(i=>(
                  <button key={i} className={`pg-btn ${i===page?'active':''}`} onClick={()=>setPage(i)}>{i}</button>
                ))}
                <button className="pg-btn" disabled={page>=pages} onClick={()=>setPage(p=>p+1)}>›</button>
              </div>
            </div>
          )}
        </div>

        {(isAdmin||isExecutor) && (
          <div className="fcol g14" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="card fade-up s4">
              <div className="card-hdr"><span className="card-title" style={{ fontSize: isMobile ? '.85rem' : '1rem' }}>Trend 7 Hari</span></div>
              <div style={{ padding: isMobile ? '10px' : '14px' }}>
                <ResponsiveContainer width="100%" height={110}>
                  <BarChart data={trendData} margin={{ top:0, right:0, bottom:0, left:-24 }}>
                    <XAxis dataKey="d" tick={{ fontSize:9, fill:'var(--label-3)' }} axisLine={false} tickLine={false}/>
                    <YAxis tick={{ fontSize:9, fill:'var(--label-3)' }} allowDecimals={false} axisLine={false} tickLine={false}/>
                    <Tooltip contentStyle={{ borderRadius:10, border:'1px solid var(--sep)', fontSize:11, background:'var(--bg-secondary)', color:'var(--label)' }}/>
                    <Bar dataKey="c" name="Tickets" fill="var(--ios-blue)" radius={[5,5,0,0]}/>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
            {stats && (
              <div className="card fade-up s5">
                <div className="card-hdr"><span className="card-title" style={{ fontSize: isMobile ? '.85rem' : '1rem' }}>Summary</span></div>
                {[
                  ['🔴 High Priority', stats.high||0,     'var(--ios-red)'],
                  ['✅ Accepted',       stats.accepted||0, 'var(--ios-blue)'],
                  ['✔️ Complete',        stats.complete||0, 'var(--ios-green)'],
                ].map(([label,val,color])=>(
                  <div key={label} className="g-row" style={{ padding: isMobile ? '0.5rem 0' : '0.75rem 0' }}>
                    <span className="t3 tsm" style={{ flex:1, fontSize: isMobile ? '.7rem' : '.8rem' }}>{label}</span>
                    <span className="fw7" style={{ color, fontSize: isMobile ? '.8rem' : '.9rem' }}>{val}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}