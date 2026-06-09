

import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Plus, Search, Users, Calendar, MoreHorizontal, X,
  Edit2, Trash2, User, MessageSquare, Clock, CheckSquare, CheckCircle, Activity,
  AlertCircle, Layers, BarChart2, Settings, Tag, Send, Loader,
  ChevronLeft, ChevronRight, GanttChart, Camera, Image, Download,
  FileText, AlertTriangle, TrendingUp, TrendingDown, Minus,
  ClipboardList,
} from 'lucide-react';
import api        from '../utils/api';
import { useAuth }   from '../context/AuthContext';
import { fmtDateShort, ago, initials } from '../utils/helpers';
import IosAlert   from '../components/IosAlert';
import toast      from 'react-hot-toast';
/* ── Priority ─────────────────────────────────────────────── */
const PRI = {
  critical: { label:'Critical', color:'var(--ios-red)',    bg:'rgba(255,59,48,.12)',  dot:'#FF3B30' },
  high:     { label:'High',     color:'var(--ios-orange)', bg:'rgba(255,149,0,.12)',  dot:'#FF9500' },
  medium:   { label:'Medium',   color:'#D4A000',           bg:'rgba(255,204,0,.14)',  dot:'#FFCC00' },
  low:      { label:'Low',      color:'var(--ios-green)',  bg:'rgba(52,199,89,.12)',  dot:'#34C759' },
};

const MONTHS_ID   = ['Jan','Feb','Mar','Apr','Mei','Jun','Jul','Agt','Sep','Okt','Nov','Des'];
const MONTHS_FULL = ['Januari','Februari','Maret','April','Mei','Juni','Juli','Agustus','September','Oktober','November','Desember'];
const DAYS_S      = ['Min','Sen','Sel','Rab','Kam','Jum','Sab'];

function ymd(d){ return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; }
function sameDay(a,b){ return ymd(a)===ymd(b); }
function addDays(d,n){ const r=new Date(d); r.setDate(r.getDate()+n); return r; }
function startOfWeek(d){ const r=new Date(d); r.setDate(r.getDate()-r.getDay()); return r; }

const AV_COLORS = ['#007AFF','#34C759','#FF9500','#AF52DE','#FF2D55','#5856D6','#5AC8FA','#FF3B30','#00C7BE','#FF6B35'];
function avColor(str=''){ let h=0; for(const c of str) h=(h*31+c.charCodeAt(0))&0xFFFFFF; return AV_COLORS[Math.abs(h)%AV_COLORS.length]; }

function useMediaQuery(query){
  const [m,setM]=useState(false);
  useEffect(()=>{
    const media=window.matchMedia(query);
    setM(media.matches);
    const l=()=>setM(media.matches);
    media.addEventListener('change',l);
    return ()=>media.removeEventListener('change',l);
  },[query]);
  return m;
}

function Av({ name, size=24, style={} }){
  return(
    <div style={{ width:size,height:size,borderRadius:'50%',flexShrink:0,background:avColor(name||'?'),color:'#fff',fontWeight:800,display:'flex',alignItems:'center',justifyContent:'center',fontSize:size*.38,letterSpacing:'-.02em',...style }}>
      {initials(name||'?')}
    </div>
  );
}

/* ── Deviasi helper ── */
function DeviationBadge({ days, label }){
  if(days===null||days===undefined) return null;
  const abs=Math.abs(days);
  if(abs===0) return <span style={{ display:'inline-flex',alignItems:'center',gap:2,fontSize:'.6rem',fontWeight:700,color:'var(--ios-green)',background:'rgba(52,199,89,.12)',padding:'1px 5px',borderRadius:4 }}><Minus size={8}/>Tepat waktu</span>;
  const late=days>0;
  return <span style={{ display:'inline-flex',alignItems:'center',gap:2,fontSize:'.6rem',fontWeight:700,color:late?'var(--ios-red)':'var(--ios-blue)',background:late?'rgba(255,59,48,.12)':'rgba(0,122,255,.1)',padding:'1px 5px',borderRadius:4 }}>
    {late?<TrendingUp size={8}/>:<TrendingDown size={8}/>}
    {late?`+${abs}h terlambat`:`${abs}h lebih cepat`}
    {label&&` (${label})`}
  </span>;
}


// ✅ Fungsi di luar component - dengan validasi parameter
// ✅ Fungsi di luar component - tidak perlu setIsExporting
const handleExportExcel = async (projectId) => {
  // Validasi parameter
  if (!projectId || typeof projectId === 'object') {
    console.error('❌ projectId tidak valid:', projectId);
    toast.error('ID Project tidak valid');
    return;
  }
  
  // Pastikan string
  const id = String(projectId);
  const toastId = toast.loading('📥 Mengexport project ke Excel...');
  
  try {
    const response = await api.get(`/projects/${id}/export`, {
      params: { format: 'xlsx' },
      responseType: 'blob',
    });

    const disposition = response.headers['content-disposition'];
    let filename = `project_${id}_${Date.now()}.xlsx`;
    if (disposition) {
      const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (match && match[1]) {
        filename = match[1].replace(/['"]/g, '');
        filename = decodeURIComponent(filename);
      }
    }

    const blob = new Blob([response.data], { 
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
    });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    
    setTimeout(() => {
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    }, 100);

    toast.dismiss(toastId);
    toast.success(`✅ ${filename} berhasil didownload`);
    
  } catch (error) {
    toast.dismiss(toastId);
    console.error('❌ Export Excel Error:', error);
    toast.error('Gagal mengexport project');
  }
};

/* ══════════════════════════════════════════════════════════════════
   EXPORT CSV
══════════════════════════════════════════════════════════════════ */
function exportProjectCSV(project, board){
  const allTasks=board.flatMap(col=>(col.tasks||[]).map(t=>({...t,col_name:col.name})));
  const headers=['Task ID','Judul','Kolom','Prioritas','Assignee','Plan Mulai','Plan Selesai','Aktual Mulai','Aktual Selesai','Deviasi Mulai(hr)','Deviasi Selesai(hr)','Evidence Before','Evidence After','Catatan Kondisi','Labels'];
  const rows=allTasks.map(t=>[
    t.id,
    `"${(t.title||'').replace(/"/g,'""')}"`,
    t.col_name,
    t.priority,
    t.assignee_name||'—',
    t.plan_start||'—',
    t.plan_end||'—',
    t.actual_start||'—',
    t.actual_end||'—',
    t.deviation_start??'—',
    t.deviation_end??'—',
    t.evidence_before?'✓ Ada':'—',
    t.evidence_after?'✓ Ada':'—',
    `"${(t.condition_note||'').replace(/"/g,'""')}"`,
    `"${(t.labels||[]).map(l=>l.name).join(', ')}"`,
  ]);
  const csv=[headers.join(','),...rows.map(r=>r.join(','))].join('\n');
  const blob=new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8;'});
  const url=URL.createObjectURL(blob);
  const link=document.createElement('a');
  link.href=url;
  link.download=`${project?.name||'project'}-tasks-${new Date().toISOString().slice(0,10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  toast.success('Data project diexport');
}

/* ══════════════════════════════════════════════════════════════════
   EVIDENCE UPLOAD COMPONENT
   — Membaca file → base64 → disimpan ke state → dikirim ke server
══════════════════════════════════════════════════════════════════ */
function EvidenceUpload({ label, value, onChange, disabled }){
  const inputRef=useRef(null);
  const [preview,setPreview]=useState(value||null);
  const [uploading,setUploading]=useState(false);

  useEffect(()=>{ setPreview(value||null); },[value]);

  const handleFile=async(e)=>{
    const file=e.target.files[0];
    if(!file) return;
    if(!file.type.startsWith('image/'))  { toast.error('Hanya file gambar yang diizinkan'); return; }
    if(file.size>5*1024*1024)            { toast.error('Ukuran file maksimal 5MB'); return; }
    setUploading(true);
    const reader=new FileReader();
    reader.onload=(ev)=>{
      const b64=ev.target.result; // data:image/...;base64,...
      setPreview(b64);
      onChange(b64);
      setUploading(false);
    };
    reader.onerror=()=>{ toast.error('Gagal membaca file'); setUploading(false); };
    reader.readAsDataURL(file);
  };

  const clear=(e)=>{
    e.stopPropagation();
    setPreview(null);
    onChange(null);
    if(inputRef.current) inputRef.current.value='';
  };

  return(
    <div>
      <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:6 }}>{label}</label>
      <div
        onClick={()=>!disabled&&!uploading&&inputRef.current?.click()}
        style={{
          border:preview?'none':'2px dashed var(--sep)',
          borderRadius:'var(--r-md)',
          minHeight:preview?'auto':90,
          display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',
          cursor:disabled?'default':'pointer',
          position:'relative',overflow:'hidden',
          background:preview?'transparent':'var(--fill-1)',
        }}
      >
        {preview?(
          <div style={{ position:'relative',width:'100%' }}>
            <img src={preview} alt={label} style={{ width:'100%',maxHeight:180,objectFit:'cover',borderRadius:'var(--r-md)',display:'block' }}/>
            {!disabled&&(
              <button onClick={clear} style={{ position:'absolute',top:6,right:6,background:'rgba(0,0,0,.55)',border:'none',borderRadius:'50%',width:24,height:24,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',color:'#fff' }}>
                <X size={12}/>
              </button>
            )}
          </div>
        ):(
          <>
            {uploading?<Loader size={24} style={{ color:'var(--label-3)',marginBottom:4 }}/>:<Camera size={24} style={{ color:'var(--label-4)',marginBottom:4 }}/>}
            <span style={{ fontSize:'.72rem',color:'var(--label-3)',fontWeight:500 }}>{uploading?'Memproses…':'Tap untuk upload foto'}</span>
            <span style={{ fontSize:'.63rem',color:'var(--label-4)',marginTop:2 }}>Maks 5MB · JPG/PNG/WebP</span>
          </>
        )}
      </div>
      <input ref={inputRef} type="file" accept="image/*" style={{ display:'none' }} onChange={handleFile}/>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   PROJECT TIMELINE (Bulan / Minggu / Gantt)
══════════════════════════════════════════════════════════════════ */
function ProjectTimeline({ board, project, members }){
  const today=new Date();
  const isMobile=useMediaQuery('(max-width:768px)');
  const [calView,setCalView]=useState('month');
  const [cursor,setCursor]=useState(new Date());

  const prev=()=>{
    if(calView==='month') setCursor(d=>new Date(d.getFullYear(),d.getMonth()-1,1));
    else setCursor(d=>addDays(d,-7));
  };
  const next=()=>{
    if(calView==='month') setCursor(d=>new Date(d.getFullYear(),d.getMonth()+1,1));
    else setCursor(d=>addDays(d,7));
  };
  const goToday=()=>setCursor(new Date());

  const allTasks=board.flatMap(col=>(col.tasks||[]).map(t=>({...t,col_name:col.name,col_color:col.color})));

  const headerLabel=calView==='month'
    ?`${MONTHS_FULL[cursor.getMonth()]} ${cursor.getFullYear()}`
    :(()=>{ const s=startOfWeek(cursor),e=addDays(s,6); return `${s.getDate()} ${MONTHS_ID[s.getMonth()]} – ${e.getDate()} ${MONTHS_ID[e.getMonth()]} ${e.getFullYear()}`; })();

  /* ── OVERVIEW CARDS ── */
  const Overview=()=>{
    const total=allTasks.length;
    const done=board.find(c=>c.name?.toLowerCase()==='done')?.tasks?.length||0;
    const overdue=allTasks.filter(t=>t.plan_end&&new Date(t.plan_end)<today&&!t.completed_at).length;
    const hasActual=allTasks.filter(t=>t.actual_start||t.actual_end).length;
    const late=allTasks.filter(t=>t.deviation_end!==null&&t.deviation_end>0).length;
    return(
      <div style={{ display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12,marginBottom:16 }}>
        {[
          { label:'Total Task',  val:total,      icon: Layers },
          { label:'Selesai',     val:done,       icon: CheckCircle },
          { label:'Terlambat',   val:overdue,    icon: AlertCircle },
          { label:'Ada Aktual',  val:hasActual,  icon: Activity },
          { label:'Deviasi +',   val:late,       icon: TrendingUp },
        ].map(({label,val,icon:Icon})=>(
          <div key={label} style={{ background:'var(--bg-secondary)',border:'1px solid var(--sep)',borderRadius:'var(--r-lg)',padding:'14px 16px',display:'flex',alignItems:'flex-start',gap:12,boxShadow:'var(--shadow-xs)' }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--fill-1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon size={17} style={{ color: 'var(--label-2)' }} />
            </div>
            <div>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--label)', lineHeight: 1, marginBottom: 2 }}>{val}</div>
              <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--label-2)', textTransform: 'uppercase', letterSpacing: '.4px' }}>{label}</div>
            </div>
          </div>
        ))}
      </div>
    );
  };

  /* ── KOLOM PROGRESS ── */
  const ColumnProgress=()=>(
    <div style={{ background:'var(--bg-secondary)',borderRadius:12,border:'1px solid var(--sep)',padding:'12px 14px',marginBottom:16 }}>
      <div style={{ fontWeight:700,fontSize:'.8125rem',marginBottom:10 }}>Progress per Kolom</div>
      {board.map(col=>{
        const cnt=(col.tasks||[]).length,total=allTasks.length;
        const pct=total>0?Math.round(cnt/total*100):0;
        return(
          <div key={col.id} style={{ marginBottom:8 }}>
            <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:3 }}>
              <div style={{ display:'flex',alignItems:'center',gap:5 }}>
                <span style={{ width:7,height:7,borderRadius:'50%',background:col.color||'var(--ios-blue)',flexShrink:0 }}/>
                <span style={{ fontSize:'.76rem',fontWeight:600 }}>{col.name}</span>
              </div>
              <span style={{ fontSize:'.7rem',fontWeight:700,color:'var(--label-3)' }}>{cnt} ({pct}%)</span>
            </div>
            <div style={{ height:5,background:'var(--fill-2)',borderRadius:3,overflow:'hidden' }}>
              <div style={{ width:`${pct}%`,height:'100%',background:col.color||'var(--ios-blue)',borderRadius:3,transition:'width .6s' }}/>
            </div>
          </div>
        );
      })}
    </div>
  );

  /* ── BEBAN KERJA ── */
  const MemberWorkload=()=>{
    const workload=members.map(m=>{
      const tasks=allTasks.filter(t=>t.assignee_id===m.user_id);
      const done=tasks.filter(t=>t.completed_at).length;
      return {...m,total:tasks.length,done,pct:tasks.length>0?Math.round(done/tasks.length*100):0};
    }).filter(m=>m.total>0).sort((a,b)=>b.total-a.total);
    return(
      <div style={{ background:'var(--bg-secondary)',borderRadius:12,border:'1px solid var(--sep)',padding:'12px 14px',marginBottom:16 }}>
        <div style={{ fontWeight:700,fontSize:'.8125rem',marginBottom:10 }}>Beban Kerja Member</div>
        {workload.length===0
          ?<div style={{ color:'var(--label-3)',fontSize:'.78rem',textAlign:'center',padding:8 }}>Belum ada task di-assign</div>
          :workload.map(m=>(
            <div key={m.user_id} style={{ display:'flex',alignItems:'center',gap:9,padding:'5px 0',borderBottom:'1px solid var(--sep)' }}>
              <Av name={m.name} size={28}/>
              <div style={{ flex:1 }}>
                <div style={{ display:'flex',justifyContent:'space-between',marginBottom:3 }}>
                  <span style={{ fontSize:'.76rem',fontWeight:700 }}>{m.name}</span>
                  <span style={{ fontSize:'.7rem',color:'var(--label-3)' }}>{m.done}/{m.total}</span>
                </div>
                <div style={{ height:4,background:'var(--fill-2)',borderRadius:2 }}>
                  <div style={{ width:`${m.pct}%`,height:'100%',background:avColor(m.name),borderRadius:2 }}/>
                </div>
              </div>
            </div>
          ))
        }
      </div>
    );
  };

  /* ══ KALENDER BULAN — tampilkan rencana (biru) vs aktual (hijau), evidence, catatan ══ */
  const MonthCalendar=()=>{
    const firstDay=new Date(cursor.getFullYear(),cursor.getMonth(),1);
    const lastDay =new Date(cursor.getFullYear(),cursor.getMonth()+1,0);
    const cells=[];
    for(let i=0;i<firstDay.getDay();i++) cells.push(null);
    for(let d=1;d<=lastDay.getDate();d++) cells.push(new Date(cursor.getFullYear(),cursor.getMonth(),d));

    // Untuk setiap hari cari task yang plan_end / actual_end jatuh di hari itu
    const getPlan  =d=>allTasks.filter(t=>t.plan_end   &&sameDay(new Date(t.plan_end),d));
    const getActual=d=>allTasks.filter(t=>t.actual_end  &&sameDay(new Date(t.actual_end),d));
    // Task yang sedang dalam rentang rencana
    const inPlanRange=d=>allTasks.filter(t=>t.plan_start&&t.plan_end&&d>=new Date(t.plan_start)&&d<=new Date(t.plan_end));

    return(
      <div>
        {/* Legenda */}
        <div style={{ display:'flex',gap:12,padding:'6px 10px',fontSize:'.63rem',color:'var(--label-3)',borderBottom:'1px solid var(--sep)',flexWrap:'wrap' }}>
          <span style={{ display:'flex',alignItems:'center',gap:4 }}><span style={{ width:10,height:6,borderRadius:2,background:'rgba(0,122,255,.55)',display:'inline-block' }}/> Rencana selesai</span>
          <span style={{ display:'flex',alignItems:'center',gap:4 }}><span style={{ width:10,height:6,borderRadius:2,background:'rgba(52,199,89,.7)',display:'inline-block' }}/> Aktual selesai</span>
          <span style={{ display:'flex',alignItems:'center',gap:4 }}><Camera size={9} style={{ color:'var(--ios-orange)' }}/> Ada evidence</span>
          <span style={{ display:'flex',alignItems:'center',gap:4 }}><ClipboardList size={9} style={{ color:'var(--ios-purple)' }}/> Catatan kondisi</span>
        </div>
        {/* Header hari */}
        <div style={{ display:'grid',gridTemplateColumns:'repeat(7,1fr)',borderBottom:'1px solid var(--sep)' }}>
          {DAYS_S.map(d=><div key={d} style={{ padding:'5px 3px',textAlign:'center',fontSize:'.63rem',fontWeight:700,color:'var(--label-3)',letterSpacing:'.04em' }}>{d}</div>)}
        </div>
        {/* Grid hari */}
        <div style={{ display:'grid',gridTemplateColumns:'repeat(7,1fr)' }}>
          {cells.map((d,i)=>{
            const isToday=d&&sameDay(d,today);
            const plans=d?getPlan(d):[];
            const actuals=d?getActual(d):[];
            const inRange=d?inPlanRange(d):[];
            const hasEvidence=d&&allTasks.some(t=>(t.evidence_before||t.evidence_after)&&(t.plan_end&&sameDay(new Date(t.plan_end),d)||t.actual_end&&sameDay(new Date(t.actual_end),d)));
            const hasCond=d&&allTasks.some(t=>t.condition_note&&(t.actual_end&&sameDay(new Date(t.actual_end),d)));
            return(
              <div key={i} style={{ minHeight:isMobile?64:80,padding:'3px',borderRight:'1px solid var(--sep)',borderBottom:'1px solid var(--sep)',background:isToday?'rgba(0,122,255,.04)':'transparent',position:'relative' }}>
                {d&&(
                  <>
                    {/* Latar rentang rencana */}
                    {inRange.length>0&&(
                      <div style={{ position:'absolute',inset:0,background:'rgba(0,122,255,.04)',pointerEvents:'none' }}/>
                    )}
                    {/* Nomor hari */}
                    <div style={{ width:20,height:20,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'.7rem',fontWeight:700,margin:'0 auto 2px',background:isToday?'var(--ios-blue)':'transparent',color:isToday?'#fff':'var(--label)',position:'relative',zIndex:1 }}>
                      {d.getDate()}
                    </div>
                    {/* Ikon kecil */}
                    {(hasEvidence||hasCond)&&(
                      <div style={{ display:'flex',justifyContent:'center',gap:3,marginBottom:2,position:'relative',zIndex:1 }}>
                        {hasEvidence&&<Camera size={8} style={{ color:'var(--ios-orange)' }}/>}
                        {hasCond&&<ClipboardList size={8} style={{ color:'var(--ios-purple)' }}/>}
                      </div>
                    )}
                    {/* Chip rencana */}
                    <div style={{ display:'flex',flexDirection:'column',gap:1,position:'relative',zIndex:1 }}>
                      {plans.slice(0,isMobile?1:2).map(t=>(
                        <div key={`p${t.id}`} style={{ padding:'1px 3px',borderRadius:3,fontSize:'.52rem',fontWeight:700,background:'var(--fill-1)',color:'var(--label-2)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',display:'flex',alignItems:'center',gap:3 }}>
                          <Layers size={8}/> {t.title}
                        </div>
                      ))}
                      {/* Chip aktual */}
                      {actuals.slice(0,isMobile?1:2).map(t=>{
                        const dev=t.deviation_end;
                        const color=dev===null?'#34C759':dev>0?'#FF3B30':'#34C759';
                        return(
                          <div key={`a${t.id}`} style={{ padding:'1px 3px',borderRadius:3,fontSize:'.52rem',fontWeight:700,background:'var(--fill-1)',color:'var(--label)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',display:'flex',alignItems:'center',gap:3 }}>
                            <CheckSquare size={8}/> {t.title}
                          </div>
                        );
                      })}
                      {plans.length+actuals.length>(isMobile?2:4)&&<div style={{ fontSize:'.48rem',color:'var(--label-3)',paddingLeft:2 }}>+{plans.length+actuals.length-(isMobile?2:4)}</div>}
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  /* ══ KALENDER MINGGU ══ */
  const WeekCalendar=()=>{
    const ws=startOfWeek(cursor);
    const days=Array.from({length:7},(_,i)=>addDays(ws,i));
    const getForDay=d=>({
      plans:   allTasks.filter(t=>t.plan_end   &&sameDay(new Date(t.plan_end),d)),
      actuals: allTasks.filter(t=>t.actual_end &&sameDay(new Date(t.actual_end),d)),
    });
    return(
      <div>
        {/* Legenda */}
        <div style={{ display:'flex',gap:12,padding:'6px 10px',fontSize:'.63rem',color:'var(--label-3)',borderBottom:'1px solid var(--sep)',flexWrap:'wrap' }}>
          <span style={{ display:'flex',alignItems:'center',gap:4 }}><span style={{ width:10,height:6,borderRadius:2,background:'rgba(0,122,255,.55)',display:'inline-block' }}/> Rencana</span>
          <span style={{ display:'flex',alignItems:'center',gap:4 }}><span style={{ width:10,height:6,borderRadius:2,background:'rgba(52,199,89,.7)',display:'inline-block' }}/> Aktual</span>
        </div>
        <div style={{ display:'grid',gridTemplateColumns:'repeat(7,1fr)',minHeight:200 }}>
          {days.map(d=>{
            const isToday=sameDay(d,today);
            const {plans,actuals}=getForDay(d);
            return(
              <div key={ymd(d)} style={{ borderRight:'1px solid var(--sep)',background:isToday?'rgba(0,122,255,.04)':'transparent' }}>
                <div style={{ padding:'7px 5px',borderBottom:'1px solid var(--sep)',display:'flex',flexDirection:'column',alignItems:'center',gap:2 }}>
                  <span style={{ fontSize:'.6rem',fontWeight:700,color:isToday?'var(--ios-blue)':'var(--label-3)',letterSpacing:'.04em' }}>{DAYS_S[d.getDay()]}</span>
                  <span style={{ width:24,height:24,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',background:isToday?'var(--ios-blue)':'transparent',color:isToday?'#fff':'var(--label)',fontSize:'.875rem',fontWeight:700 }}>{d.getDate()}</span>
                </div>
                <div style={{ padding:'5px 4px',display:'flex',flexDirection:'column',gap:4 }}>
                  {plans.map(t=>(
                    <div key={`p${t.id}`} style={{ padding:'4px 5px',borderRadius:6,background:'var(--fill-1)',borderLeft:'2.5px solid var(--label-3)' }}>
                      <div style={{ fontSize:'.6rem',fontWeight:700,color:'var(--label)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',display:'flex',alignItems:'center',gap:3 }}><Layers size={10}/> {t.title}</div>
                      {t.assignee_name&&<div style={{ fontSize:'.55rem',color:'var(--label-3)',marginTop:1 }}>{t.assignee_name}</div>}
                    </div>
                  ))}
                  {actuals.map(t=>{
                    const dev=t.deviation_end;
                    const color=dev===null?'#34C759':dev>0?'#FF3B30':'#34C759';
                    return(
                      <div key={`a${t.id}`} style={{ padding:'4px 5px',borderRadius:6,background:'var(--fill-1)',borderLeft:`2.5px solid var(--label-2)` }}>
                        <div style={{ fontSize:'.6rem',fontWeight:700,color:'var(--label)',overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',display:'flex',alignItems:'center',gap:3 }}><CheckSquare size={10}/> {t.title}</div>
                        {dev!==null&&<DeviationBadge days={dev}/>}
                        {(t.evidence_before||t.evidence_after)&&<span style={{ fontSize:'.5rem',color:'var(--ios-orange)' }}><Camera size={7}/> Evidence</span>}
                      </div>
                    );
                  })}
                  {plans.length===0&&actuals.length===0&&<div style={{ textAlign:'center',color:'var(--label-4)',fontSize:'.65rem',padding:'8px 0' }}>·</div>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  /* ══ GANTT VIEW — dual bar plan (biru) + actual (hijau/merah) ══ */
  // const GanttView=()=>{
  //   const start=new Date(cursor.getFullYear(),cursor.getMonth(),1);
  //   const days=Array.from({length:30},(_,i)=>addDays(start,i));
  //   const COL_W=isMobile?18:26;
  //   const NAME_W=isMobile?120:170;
  //   const EV_W=isMobile?52:72;
  //   const NOTE_W=isMobile?0:90; // catatan kondisi — hidden mobile

  //   // Hanya task yang ada data tanggal
  //   const ganttTasks=allTasks.filter(t=>t.plan_start||t.actual_start||t.plan_end||t.actual_end).slice(0,25);

  //   // Hitung posisi bar dalam grid 30 hari
  //   const barPx=(date)=>{
  //     if(!date) return null;
  //     const d=new Date(date);
  //     const diff=Math.round((d-start)/(1000*60*60*24));
  //     return diff; // kolom index 0-29
  //   };

  //   return(
  //     <div style={{ overflowX:'auto' }}>
  //       <div style={{ minWidth:NAME_W+EV_W*2+(isMobile?0:NOTE_W)+COL_W*30 }}>
  //         {/* Header */}
  //         <div style={{ display:'flex',borderBottom:'2px solid var(--sep)',position:'sticky',top:0,background:'var(--bg-secondary)',zIndex:2 }}>
  //           <div style={{ width:NAME_W,flexShrink:0,padding:'6px 8px',fontSize:'.62rem',fontWeight:800,color:'var(--label-2)',borderRight:'1px solid var(--sep)',textTransform:'uppercase',letterSpacing:'.03em',display:'flex',alignItems:'center' }}>TASK</div>
  //           <div style={{ width:EV_W,flexShrink:0,padding:'4px',textAlign:'center',fontSize:'.58rem',fontWeight:800,color:'var(--ios-orange)',borderRight:'1px solid var(--sep)',display:'flex',alignItems:'center',justifyContent:'center',gap:2 }}><Camera size={9}/> Before</div>
  //           <div style={{ width:EV_W,flexShrink:0,padding:'4px',textAlign:'center',fontSize:'.58rem',fontWeight:800,color:'var(--ios-green)',borderRight:'1px solid var(--sep)',display:'flex',alignItems:'center',justifyContent:'center',gap:2 }}><Image size={9}/> After</div>
  //           {!isMobile&&<div style={{ width:NOTE_W,flexShrink:0,padding:'4px 6px',fontSize:'.58rem',fontWeight:800,color:'var(--ios-purple)',borderRight:'2px solid var(--sep)',display:'flex',alignItems:'center',gap:2 }}><ClipboardList size={9}/> Kondisi</div>}
  //           {days.map(d=>{
  //             const isToday=sameDay(d,today);
  //             return(
  //               <div key={ymd(d)} style={{ width:COL_W,flexShrink:0,textAlign:'center',padding:'4px 0',fontSize:'.55rem',fontWeight:isToday?800:500,color:isToday?'var(--ios-blue)':'var(--label-3)',borderRight:'1px solid var(--sep)',background:isToday?'rgba(0,122,255,.08)':'transparent' }}>
  //                 <div>{d.getDate()}</div>
  //                 {d.getDate()===1&&<div style={{ fontSize:'.46rem',color:'var(--label-3)' }}>{MONTHS_ID[d.getMonth()]}</div>}
  //               </div>
  //             );
  //           })}
  //         </div>

  //         {/* Legenda bar */}
  //         <div style={{ display:'flex',gap:14,padding:'5px 8px',fontSize:'.62rem',color:'var(--label-3)',borderBottom:'1px solid var(--sep)',background:'var(--bg-secondary)',flexWrap:'wrap' }}>
  //           <span style={{ display:'flex',alignItems:'center',gap:4 }}><span style={{ width:14,height:5,borderRadius:2,background:'rgba(0,122,255,.5)',display:'inline-block' }}/> Rencana (Plan)</span>
  //           <span style={{ display:'flex',alignItems:'center',gap:4 }}><span style={{ width:14,height:5,borderRadius:2,background:'rgba(52,199,89,.7)',display:'inline-block' }}/> Aktual (selesai tepat/lebih cepat)</span>
  //           <span style={{ display:'flex',alignItems:'center',gap:4 }}><span style={{ width:14,height:5,borderRadius:2,background:'rgba(255,59,48,.6)',display:'inline-block' }}/> Aktual (terlambat)</span>
  //         </div>

  //         {/* Rows */}
  //         {ganttTasks.length===0?(
  //           <div style={{ padding:24,textAlign:'center',color:'var(--label-3)',fontSize:'.8rem' }}>
  //             Belum ada task dengan tanggal rencana/aktual.<br/>Tambahkan plan_start & plan_end pada task.
  //           </div>
  //         ):ganttTasks.map((t,idx)=>{
  //           const pri=PRI[t.priority]||PRI.medium;
  //           const col=t.col_color||pri.dot;

  //           // Index hari (0-29) untuk setiap tanggal
  //           const pStart=barPx(t.plan_start);
  //           const pEnd  =barPx(t.plan_end);
  //           const aStart=barPx(t.actual_start);
  //           const aEnd  =barPx(t.actual_end);

  //           // Deviasi warna
  //           const devColor=(dev)=>dev===null?'#34C759':dev>0?'#FF3B30':'#34C759';
  //           const dev=t.deviation_end;

  //           return(
  //             <div key={t.id} style={{ display:'flex',borderBottom:'1px solid var(--sep)',background:idx%2===0?'transparent':'var(--fill-1)' }}>
  //               {/* Nama task */}
  //               <div style={{ width:NAME_W,flexShrink:0,padding:'6px 8px',borderRight:'1px solid var(--sep)',display:'flex',alignItems:'flex-start',gap:5,minWidth:0 }}>
  //                 <span style={{ width:6,height:6,borderRadius:'50%',background:col,flexShrink:0,marginTop:3 }}/>
  //                 <div style={{ minWidth:0 }}>
  //                   <div style={{ fontSize:'.7rem',fontWeight:700,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',color:'var(--label)' }}>{t.title}</div>
  //                   <div style={{ fontSize:'.58rem',color:'var(--label-3)',marginTop:1 }}>{t.col_name}</div>
  //                   {t.assignee_name&&<div style={{ fontSize:'.58rem',color:'var(--label-3)' }}>{t.assignee_name}</div>}
  //                   {dev!==null&&<DeviationBadge days={dev}/>}
  //                 </div>
  //               </div>

  //               {/* Evidence Before */}
  //               <div style={{ width:EV_W,flexShrink:0,borderRight:'1px solid var(--sep)',display:'flex',alignItems:'center',justifyContent:'center',padding:3 }}>
  //                 {t.evidence_before?(
  //                   <div style={{ width:EV_W-10,height:32,borderRadius:4,overflow:'hidden' }}>
  //                     <img src={t.evidence_before} alt="before" style={{ width:'100%',height:'100%',objectFit:'cover' }}/>
  //                   </div>
  //                 ):<span style={{ fontSize:'.58rem',color:'var(--label-4)' }}>—</span>}
  //               </div>

  //               {/* Evidence After */}
  //               <div style={{ width:EV_W,flexShrink:0,borderRight:isMobile?'1px solid var(--sep)':'2px solid var(--sep)',display:'flex',alignItems:'center',justifyContent:'center',padding:3 }}>
  //                 {t.evidence_after?(
  //                   <div style={{ width:EV_W-10,height:32,borderRadius:4,overflow:'hidden' }}>
  //                     <img src={t.evidence_after} alt="after" style={{ width:'100%',height:'100%',objectFit:'cover' }}/>
  //                   </div>
  //                 ):<span style={{ fontSize:'.58rem',color:'var(--label-4)' }}>—</span>}
  //               </div>

  //               {/* Catatan kondisi (desktop only) */}
  //               {!isMobile&&(
  //                 <div style={{ width:NOTE_W,flexShrink:0,borderRight:'2px solid var(--sep)',padding:'4px 5px',display:'flex',alignItems:'center' }}>
  //                   {t.condition_note?(
  //                     <span title={t.condition_note} style={{ fontSize:'.58rem',color:'var(--ios-purple)',display:'-webkit-box',WebkitLineClamp:3,WebkitBoxOrient:'vertical',overflow:'hidden',lineHeight:1.4 }}>
  //                       {t.condition_note}
  //                     </span>
  //                   ):<span style={{ fontSize:'.58rem',color:'var(--label-4)' }}>—</span>}
  //                 </div>
  //               )}

  //               {/* Grid hari + bar */}
  //               {days.map((d,di)=>{
  //                 const isToday=sameDay(d,today);

  //                 // Apakah hari ini dalam rentang rencana
  //                 const inPlan=pStart!==null&&pEnd!==null&&di>=pStart&&di<=pEnd;
  //                 // Apakah hari ini dalam rentang aktual
  //                 const inActual=aStart!==null&&aEnd!==null&&di>=aStart&&di<=aEnd;
  //                 // Apakah hari ini adalah mulai rencana
  //                 const isPlanStart=pStart!==null&&di===pStart;
  //                 // Apakah hari ini adalah akhir rencana
  //                 const isPlanEnd=pEnd!==null&&di===pEnd;
  //                 const isActualStart=aStart!==null&&di===aStart;
  //                 const isActualEnd=aEnd!==null&&di===aEnd;

  //                 const actualColor=devColor(dev);

  //                 return(
  //                   <div key={ymd(d)} style={{ width:COL_W,flexShrink:0,borderRight:'1px solid var(--sep)',position:'relative',height:52,background:isToday?'rgba(0,122,255,.05)':'transparent' }}>
  //                     {/* Bar rencana — posisi atas */}
  //                     {inPlan&&(
  //                       <div style={{
  //                         position:'absolute',top:8,left:0,right:0,height:8,
  //                         background:'rgba(0,122,255,.45)',
  //                         borderRadius:isPlanStart?'4px 0 0 4px':isPlanEnd?'0 4px 4px 0':'0',
  //                       }}>
  //                         {isPlanStart&&<div style={{ position:'absolute',left:0,top:-2,width:4,height:12,background:'#007AFF',borderRadius:2 }}/>}
  //                         {isPlanEnd&&<div style={{ position:'absolute',right:0,top:-2,width:4,height:12,background:'#007AFF',borderRadius:2 }}/>}
  //                       </div>
  //                     )}
  //                     {/* Bar aktual — posisi bawah */}
  //                     {inActual&&(
  //                       <div style={{
  //                         position:'absolute',bottom:8,left:0,right:0,height:8,
  //                         background:`${actualColor}BB`,
  //                         borderRadius:isActualStart?'4px 0 0 4px':isActualEnd?'0 4px 4px 0':'0',
  //                       }}>
  //                         {isActualStart&&<div style={{ position:'absolute',left:0,top:-2,width:4,height:12,background:actualColor,borderRadius:2 }}/>}
  //                         {isActualEnd&&<div style={{ position:'absolute',right:0,top:-2,width:4,height:12,background:actualColor,borderRadius:2 }}/>}
  //                       </div>
  //                     )}
  //                     {/* Dot milestone plan_end */}
  //                     {isPlanEnd&&!inPlan&&(
  //                       <div style={{ position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',width:10,height:10,borderRadius:'50%',background:'#007AFF',border:'2px solid var(--bg-secondary)' }}/>
  //                     )}
  //                     {/* Dot milestone actual_end */}
  //                     {isActualEnd&&!inActual&&(
  //                       <div style={{ position:'absolute',top:'50%',left:'50%',transform:'translate(-50%,-50%)',width:10,height:10,borderRadius:'50%',background:actualColor,border:'2px solid var(--bg-secondary)' }}/>
  //                     )}
  //                   </div>
  //                 );
  //               })}
  //             </div>
  //           );
  //         })}
  //       </div>
  //     </div>
  //   );
  // };

  /* ══ GANTT VIEW — dual bar plan (biru) + actual (hijau/merah) ══ */
const GanttView = () => {
  const start = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
  const days = Array.from({ length: 30 }, (_, i) => addDays(start, i));
  const COL_W = isMobile ? 14 : 26;
  const NAME_W = isMobile ? 90 : 150;
  const EV_W = isMobile ? 40 : 64;
  const NOTE_W = isMobile ? 0 : 80;

  const [previewImage, setPreviewImage] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);

  const ganttTasks = allTasks
    .filter(t => t.plan_start || t.actual_start || t.plan_end || t.actual_end)
    .slice(0, 25);

  const barPx = (date) => {
    if (!date) return null;
    const d = new Date(date);
    const diff = Math.round((d - start) / (1000 * 60 * 60 * 24));
    return diff;
  };

  return (
    <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
      <div style={{ minWidth: NAME_W + EV_W * 2 + (isMobile ? 0 : NOTE_W) + COL_W * 30 }}>
        
        {/* HEADER */}
        <div style={{
          display: 'flex', borderBottom: '2px solid var(--sep)',
          position: 'sticky', top: 0, background: 'var(--bg-secondary)', zIndex: 2
        }}>
          <div style={{
            width: NAME_W, flexShrink: 0, padding: '6px 8px', fontSize: '.6rem',
            fontWeight: 700, color: 'var(--label-2)', borderRight: '1px solid var(--sep)',
            textTransform: 'uppercase', letterSpacing: '.04em', display: 'flex', alignItems: 'center'
          }}>
            TASK
          </div>
          <div style={{
            width: EV_W, flexShrink: 0, padding: '4px 2px', textAlign: 'center',
            fontSize: '.56rem', fontWeight: 700, color: 'var(--ios-orange)',
            borderRight: '1px solid var(--sep)', display: 'flex',
            alignItems: 'center', justifyContent: 'center'
          }}>
             Before
          </div>
          <div style={{
            width: EV_W, flexShrink: 0, padding: '4px 2px', textAlign: 'center',
            fontSize: '.56rem', fontWeight: 700, color: 'var(--ios-green)',
            borderRight: '1px solid var(--sep)', display: 'flex',
            alignItems: 'center', justifyContent: 'center'
          }}>
             After
          </div>
          {!isMobile && (
            <div style={{
              width: NOTE_W, flexShrink: 0, padding: '4px 6px', fontSize: '.56rem',
              fontWeight: 700, color: 'var(--ios-purple)', borderRight: '2px solid var(--sep)',
              display: 'flex', alignItems: 'center'
            }}>
               Kondisi
            </div>
          )}
          {days.map(d => {
            const isToday = sameDay(d, today);
            const isWeekend = d.getDay() === 0 || d.getDay() === 6;
            return (
              <div key={ymd(d)} style={{
                width: COL_W, flexShrink: 0, textAlign: 'center', padding: '3px 0',
                fontSize: '.5rem', fontWeight: isToday ? 800 : 500,
                color: isToday ? 'var(--ios-blue)' : isWeekend ? 'var(--label-4)' : 'var(--label-3)',
                borderRight: '1px solid var(--sep)',
                background: isToday ? 'rgba(0,122,255,.08)' : isWeekend ? 'var(--fill-1)' : 'transparent'
              }}>
                <div style={{ lineHeight: 1.2 }}>{d.getDate()}</div>
                {d.getDate() === 1 && (
                  <div style={{ fontSize: '.44rem', color: 'var(--label-3)', lineHeight: 1 }}>
                    {MONTHS_ID[d.getMonth()]}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* LEGENDA */}
        <div style={{
          display: 'flex', gap: 10, padding: '4px 8px', fontSize: '.58rem',
          color: 'var(--label-3)', borderBottom: '1px solid var(--sep)',
          background: 'var(--bg-secondary)', flexWrap: 'wrap', alignItems: 'center'
        }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <span style={{ width: 12, height: 4, borderRadius: 2, background: 'rgba(0,122,255,.5)' }} />
            Rencana
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <span style={{ width: 12, height: 4, borderRadius: 2, background: 'rgba(52,199,89,.7)' }} />
            Aktual
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
            <span style={{ width: 12, height: 4, borderRadius: 2, background: 'rgba(255,59,48,.6)' }} />
            Terlambat
          </span>
          {!isMobile && (
            <span style={{ marginLeft: 'auto', color: 'var(--ios-blue)', fontWeight: 600 }}>
               Klik baris/thumbnail untuk detail
            </span>
          )}
        </div>

        {/* EMPTY STATE */}
        {ganttTasks.length === 0 && (
          <div style={{ padding: 32, textAlign: 'center', color: 'var(--label-3)', fontSize: '.82rem' }}>
            <div style={{ fontSize: '2rem', marginBottom: 8 }}></div>
            Belum ada task dengan tanggal rencana/aktual.<br />
            <span style={{ fontSize: '.72rem' }}>Tambahkan plan_start & plan_end pada task.</span>
          </div>
        )}

        {/* ROWS */}
        {ganttTasks.map((t, idx) => {
          const pri = PRI[t.priority] || PRI.medium;
          const col = t.col_color || pri.dot;
          const pStart = barPx(t.plan_start);
          const pEnd = barPx(t.plan_end);
          const aStart = barPx(t.actual_start);
          const aEnd = barPx(t.actual_end);
          const devColor = (dev) => dev === null ? '#34C759' : dev > 0 ? '#FF3B30' : '#34C759';
          const dev = t.deviation_end;

          return (
            <div key={t.id} style={{
              display: 'flex', borderBottom: '1px solid var(--sep)',
              background: idx % 2 === 0 ? 'transparent' : 'var(--fill-1)',
              cursor: 'pointer', transition: 'background .12s',
              minHeight: 44
            }}
              onClick={() => setSelectedTask(t)}
              onMouseEnter={e => { e.currentTarget.style.background = 'rgba(0,122,255,.06)'; }}
              onMouseLeave={e => { e.currentTarget.style.background = idx % 2 === 0 ? 'transparent' : 'var(--fill-1)'; }}
            >
              {/* NAMA TASK */}
              <div style={{
                width: NAME_W, flexShrink: 0, padding: '4px 6px',
                borderRight: '1px solid var(--sep)', display: 'flex',
                alignItems: 'flex-start', gap: 4, minWidth: 0
              }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: col, flexShrink: 0, marginTop: 4 }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{
                    fontSize: '.68rem', fontWeight: 700, overflow: 'hidden',
                    textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--label)'
                  }}>
                    {t.title}
                  </div>
                  <div style={{ fontSize: '.55rem', color: 'var(--label-3)', marginTop: 1 }}>
                    {t.col_name}
                  </div>
                  {t.assignee_name && (
                    <div style={{ fontSize: '.55rem', color: 'var(--label-3)' }}>
                      {t.assignee_name}
                    </div>
                  )}
                  {dev !== null && !isMobile && <DeviationBadge days={dev} />}
                </div>
              </div>

              {/* EVIDENCE BEFORE */}
              <div style={{
                width: EV_W, flexShrink: 0, borderRight: '1px solid var(--sep)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 2
              }}
                onClick={e => {
                  e.stopPropagation();
                  if (t.evidence_before) setPreviewImage({ src: t.evidence_before, label: `${t.title} — Sebelum` });
                }}
              >
                {t.evidence_before ? (
                  <div style={{
                    width: EV_W - 8, height: 28, borderRadius: 3, overflow: 'hidden',
                    cursor: 'pointer', border: '1.5px solid var(--ios-orange)', transition: 'transform .12s',
                    flexShrink: 0
                  }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.08)'; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                  >
                    <img src={t.evidence_before} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </div>
                ) : (
                  <span style={{ fontSize: '.7rem', opacity: .3 }}>—</span>
                )}
              </div>

              {/* EVIDENCE AFTER */}
              <div style={{
                width: EV_W, flexShrink: 0,
                borderRight: isMobile ? '1px solid var(--sep)' : '2px solid var(--sep)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 2
              }}
                onClick={e => {
                  e.stopPropagation();
                  if (t.evidence_after) setPreviewImage({ src: t.evidence_after, label: `${t.title} — Sesudah` });
                }}
              >
                {t.evidence_after ? (
                  <div style={{
                    width: EV_W - 8, height: 28, borderRadius: 3, overflow: 'hidden',
                    cursor: 'pointer', border: '1.5px solid var(--ios-green)', transition: 'transform .12s',
                    flexShrink: 0
                  }}
                    onMouseEnter={e => { e.currentTarget.style.transform = 'scale(1.08)'; }}
                    onMouseLeave={e => { e.currentTarget.style.transform = 'scale(1)'; }}
                  >
                    <img src={t.evidence_after} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                  </div>
                ) : (
                  <span style={{ fontSize: '.7rem', opacity: .3 }}>—</span>
                )}
              </div>

              {/* CATATAN KONDISI */}
              {!isMobile && (
                <div style={{
                  width: NOTE_W, flexShrink: 0, borderRight: '2px solid var(--sep)',
                  padding: '4px 5px', display: 'flex', alignItems: 'center'
                }}>
                  {t.condition_note ? (
                    <span title={t.condition_note} style={{
                      fontSize: '.56rem', color: 'var(--ios-purple)',
                      display: '-webkit-box', WebkitLineClamp: 3,
                      WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.4
                    }}>
                      {t.condition_note}
                    </span>
                  ) : (
                    <span style={{ fontSize: '.7rem', opacity: .3 }}>—</span>
                  )}
                </div>
              )}

              {/* GRID HARI + BAR */}
              {days.map((d, di) => {
                const isToday = sameDay(d, today);
                const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                const inPlan = pStart !== null && pEnd !== null && di >= pStart && di <= pEnd;
                const inActual = aStart !== null && aEnd !== null && di >= aStart && di <= aEnd;
                const isPlanStart = pStart !== null && di === pStart;
                const isPlanEnd = pEnd !== null && di === pEnd;
                const isActualStart = aStart !== null && di === aStart;
                const isActualEnd = aEnd !== null && di === aEnd;
                const actualColor = devColor(dev);

                return (
                  <div key={ymd(d)} style={{
                    width: COL_W, flexShrink: 0, borderRight: '1px solid var(--sep)',
                    position: 'relative', height: 44,
                    background: isToday ? 'rgba(0,122,255,.05)' : isWeekend ? 'var(--fill-1)' : 'transparent'
                  }}>
                    {/* BAR RENCANA */}
                    {inPlan && (
                      <div style={{
                        position: 'absolute', top: 7, left: 0, right: 0, height: 6,
                        background: 'rgba(0,122,255,.45)',
                        borderRadius: isPlanStart ? '3px 0 0 3px' : isPlanEnd ? '0 3px 3px 0' : '0',
                      }}>
                        {isPlanStart && <div style={{ position: 'absolute', left: 0, top: -1, width: 3, height: 8, background: '#007AFF', borderRadius: 1 }} />}
                        {isPlanEnd && <div style={{ position: 'absolute', right: 0, top: -1, width: 3, height: 8, background: '#007AFF', borderRadius: 1 }} />}
                      </div>
                    )}
                    {/* BAR AKTUAL */}
                    {inActual && (
                      <div style={{
                        position: 'absolute', bottom: 7, left: 0, right: 0, height: 6,
                        background: `${actualColor}BB`,
                        borderRadius: isActualStart ? '3px 0 0 3px' : isActualEnd ? '0 3px 3px 0' : '0',
                      }}>
                        {isActualStart && <div style={{ position: 'absolute', left: 0, top: -1, width: 3, height: 8, background: actualColor, borderRadius: 1 }} />}
                        {isActualEnd && <div style={{ position: 'absolute', right: 0, top: -1, width: 3, height: 8, background: actualColor, borderRadius: 1 }} />}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* ── MODAL PREVIEW GAMBAR ── */}
      {previewImage && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,.9)',
          zIndex: 99999, display: 'flex', alignItems: 'center',
          justifyContent: 'center', padding: 16, backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)'
        }}
          onClick={() => setPreviewImage(null)}
        >
          <div style={{
            width: '100%', maxWidth: 600, maxHeight: '90vh',
            display: 'flex', flexDirection: 'column', alignItems: 'center'
          }}
            onClick={e => e.stopPropagation()}
          >
            <div style={{
              color: '#fff', fontSize: '.85rem', fontWeight: 600,
              marginBottom: 10, textAlign: 'center', opacity: .9
            }}>
              {previewImage.label}
            </div>
            <div style={{
              width: '100%', borderRadius: 10, overflow: 'hidden',
              boxShadow: '0 24px 80px rgba(0,0,0,.6)',
              background: '#111'
            }}>
              <img
                src={previewImage.src}
                alt=""
                style={{
                  width: '100%', maxHeight: '70vh',
                  objectFit: 'contain', display: 'block'
                }}
              />
            </div>
            <div style={{ marginTop: 14, display: 'flex', gap: 10 }}>
              <a
                href={previewImage.src}
                download={`evidence-${Date.now()}.jpg`}
                style={{
                  color: '#fff', background: 'rgba(255,255,255,.12)',
                  padding: '8px 18px', borderRadius: 20, fontSize: '.78rem',
                  fontWeight: 600, textDecoration: 'none',
                  display: 'flex', alignItems: 'center', gap: 5,
                  border: '1px solid rgba(255,255,255,.2)'
                }}
                onClick={e => e.stopPropagation()}
              >
                ⬇ Download
              </a>
              <button
                onClick={() => setPreviewImage(null)}
                style={{
                  color: '#fff', background: 'rgba(255,255,255,.12)',
                  padding: '8px 18px', borderRadius: 20, fontSize: '.78rem',
                  fontWeight: 600, border: '1px solid rgba(255,255,255,.2)',
                  cursor: 'pointer'
                }}
              >
                ✕ Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── MODAL DETAIL TASK ── */}
      {selectedTask && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,.7)',
          zIndex: 99998, display: 'flex', alignItems: 'center',
          justifyContent: 'center', padding: isMobile ? 10 : 20,
          backdropFilter: 'blur(6px)', WebkitBackdropFilter: 'blur(6px)'
        }}
          onClick={() => setSelectedTask(null)}
        >
          <div style={{
            background: 'var(--bg-primary)', borderRadius: 14,
            boxShadow: '0 24px 80px rgba(0,0,0,.4)',
            width: '100%', maxWidth: 500, maxHeight: isMobile ? '92vh' : '85vh',
            display: 'flex', flexDirection: 'column', overflow: 'hidden'
          }}
            onClick={e => e.stopPropagation()}
          >
            {/* HEADER */}
            <div style={{
              padding: isMobile ? '12px 14px' : '14px 18px',
              borderBottom: '1px solid var(--sep)',
              display: 'flex', justifyContent: 'space-between',
              alignItems: 'flex-start', gap: 10, flexShrink: 0
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: '1rem', fontWeight: 800, marginBottom: 4, wordBreak: 'break-word' }}>
                  {selectedTask.title}
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span style={{
                    background: (PRI[selectedTask.priority]?.bg),
                    color: (PRI[selectedTask.priority]?.color),
                    padding: '2px 8px', borderRadius: 20, fontSize: '.7rem', fontWeight: 700
                  }}>
                    {(PRI[selectedTask.priority]?.label)}
                  </span>
                  <span style={{ fontSize: '.72rem', color: 'var(--label-3)' }}>
                    {selectedTask.col_name}
                  </span>
                  {selectedTask.assignee_name && (
                    <span style={{ fontSize: '.72rem', color: 'var(--label-2)', display:'flex', alignItems:'center' }}>
                      <User size={12} style={{marginRight:4}}/> {selectedTask.assignee_name}
                    </span>
                  )}
                </div>
              </div>
              <button onClick={() => setSelectedTask(null)} style={{
                background: 'var(--fill-2)', border: 'none', cursor: 'pointer',
                width: 28, height: 28, borderRadius: '50%', display: 'flex',
                alignItems: 'center', justifyContent: 'center',
                color: 'var(--label-2)', fontSize: '.9rem', flexShrink: 0
              }}>
                ✕
              </button>
            </div>

            {/* BODY - SCROLLABLE */}
            <div style={{ padding: isMobile ? '10px 14px' : '14px 18px', overflowY: 'auto', flex: 1 }}>
              
              {/* TIMELINE */}
              <div style={{
                background: 'var(--bg-secondary)', borderRadius: 10,
                padding: '10px 12px', marginBottom: 12, border: '1px solid var(--sep)'
              }}>
                <div style={{ fontWeight: 700, fontSize: '.78rem', marginBottom: 8, display:'flex', alignItems:'center' }}>
                  <Calendar size={13} style={{marginRight:5}}/> Timeline
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: '.75rem' }}>
                  <div>
                    <div style={{ color: 'var(--label-3)', marginBottom: 1, fontSize: '.65rem' }}>Rencana Mulai</div>
                    <div style={{ fontWeight: 700, color: 'var(--ios-blue)' }}>
                      {selectedTask.plan_start ? fmtDateShort(selectedTask.plan_start) : '—'}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--label-3)', marginBottom: 1, fontSize: '.65rem' }}>Rencana Selesai</div>
                    <div style={{ fontWeight: 700, color: 'var(--ios-blue)' }}>
                      {selectedTask.plan_end ? fmtDateShort(selectedTask.plan_end) : '—'}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--label-3)', marginBottom: 1, fontSize: '.65rem' }}>Aktual Mulai</div>
                    <div style={{ fontWeight: 700, color: 'var(--ios-green)' }}>
                      {selectedTask.actual_start ? fmtDateShort(selectedTask.actual_start) : '—'}
                    </div>
                  </div>
                  <div>
                    <div style={{ color: 'var(--label-3)', marginBottom: 1, fontSize: '.65rem' }}>Aktual Selesai</div>
                    <div style={{ fontWeight: 700, color: 'var(--ios-green)' }}>
                      {selectedTask.actual_end ? fmtDateShort(selectedTask.actual_end) : '—'}
                    </div>
                  </div>
                </div>
                {selectedTask.deviation_end !== null && (
                  <div style={{ marginTop: 8 }}>
                    <DeviationBadge days={selectedTask.deviation_end} />
                  </div>
                )}
              </div>

              {/* DESKRIPSI */}
              {selectedTask.description && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontWeight: 700, fontSize: '.78rem', marginBottom: 6, display:'flex', alignItems:'center' }}><FileText size={13} style={{marginRight:5}}/> Deskripsi</div>
                  <div style={{
                    fontSize: '.78rem', color: 'var(--label-2)', lineHeight: 1.6,
                    background: 'var(--bg-secondary)', padding: '10px 12px',
                    borderRadius: 10, border: '1px solid var(--sep)',
                    wordBreak: 'break-word'
                  }}>
                    {selectedTask.description}
                  </div>
                </div>
              )}

              {/* CATATAN KONDISI */}
              {selectedTask.condition_note && (
                <div style={{ marginBottom: 12 }}>
                  <div style={{
                    fontWeight: 700, fontSize: '.78rem', marginBottom: 6,
                    color: 'var(--ios-purple)', display:'flex', alignItems:'center'
                  }}>
                    <ClipboardList size={13} style={{marginRight:5}}/> Catatan Kondisi Aktual
                  </div>
                  <div style={{
                    fontSize: '.78rem', color: 'var(--ios-purple)', lineHeight: 1.6,
                    background: 'rgba(175,82,222,.06)', padding: '10px 12px',
                    borderRadius: 10, border: '1px solid rgba(175,82,222,.2)',
                    wordBreak: 'break-word'
                  }}>
                    {selectedTask.condition_note}
                  </div>
                </div>
              )}

              {/* EVIDENCE */}
              {(selectedTask.evidence_before || selectedTask.evidence_after) && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 700, fontSize: '.78rem', marginBottom: 8, display:'flex', alignItems:'center' }}><Camera size={13} style={{marginRight:5}}/> Evidence</div>
                  <div style={{
                    display: 'grid',
                    gridTemplateColumns: selectedTask.evidence_before && selectedTask.evidence_after ? '1fr 1fr' : '1fr',
                    gap: 10
                  }}>
                    {selectedTask.evidence_before && (
                      <div>
                        <div style={{
                          fontSize: '.68rem', fontWeight: 700, color: 'var(--ios-orange)',
                          marginBottom: 4
                        }}>
                          SEBELUM
                        </div>
                        <div style={{
                          borderRadius: 8, overflow: 'hidden', cursor: 'pointer',
                          border: '2px solid var(--ios-orange)',
                          background: '#f5f5f5'
                        }}
                          onClick={() => setPreviewImage({
                            src: selectedTask.evidence_before,
                            label: `${selectedTask.title} — Sebelum`
                          })}
                        >
                          <img
                            src={selectedTask.evidence_before}
                            alt=""
                            style={{ width: '100%', maxHeight: 180, objectFit: 'cover', display: 'block' }}
                          />
                        </div>
                      </div>
                    )}
                    {selectedTask.evidence_after && (
                      <div>
                        <div style={{
                          fontSize: '.68rem', fontWeight: 700, color: 'var(--ios-green)',
                          marginBottom: 4
                        }}>
                          SESUDAH
                        </div>
                        <div style={{
                          borderRadius: 8, overflow: 'hidden', cursor: 'pointer',
                          border: '2px solid var(--ios-green)',
                          background: '#f5f5f5'
                        }}
                          onClick={() => setPreviewImage({
                            src: selectedTask.evidence_after,
                            label: `${selectedTask.title} — Sesudah`
                          })}
                        >
                          <img
                            src={selectedTask.evidence_after}
                            alt=""
                            style={{ width: '100%', maxHeight: 180, objectFit: 'cover', display: 'block' }}
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* LABELS */}
              {selectedTask.labels?.length > 0 && (
                <div style={{ marginBottom: 10 }}>
                  <div style={{ fontWeight: 700, fontSize: '.78rem', marginBottom: 6 }}>🏷️ Labels</div>
                  <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                    {selectedTask.labels.map(lb => (
                      <span key={lb.id || lb.name} style={{
                        padding: '3px 9px', borderRadius: 20,
                        fontSize: '.7rem', fontWeight: 700,
                        background: lb.color + '22', color: lb.color
                      }}>
                        {lb.name}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* METADATA */}
              <div style={{
                fontSize: '.68rem', color: 'var(--label-3)',
                borderTop: '1px solid var(--sep)', paddingTop: 10,
                display: 'flex', gap: 12, flexWrap: 'wrap'
              }}>
                <span>Dibuat: {fmtDateShort(selectedTask.created_at)}</span>
                <span>Update: {fmtDateShort(selectedTask.updated_at)}</span>
                {selectedTask.estimated_h && <span>Estimasi: {selectedTask.estimated_h}h</span>}
                {selectedTask.actual_h && <span>Aktual: {selectedTask.actual_h}h</span>}
              </div>
            </div>

            {/* FOOTER */}
            <div style={{
              padding: isMobile ? '10px 14px' : '12px 18px',
              borderTop: '1px solid var(--sep)', flexShrink: 0,
              display: 'flex', justifyContent: 'flex-end'
            }}>
              <button
                onClick={() => setSelectedTask(null)}
                style={{
                  background: 'var(--fill-2)', border: '1px solid var(--sep)',
                  padding: '7px 18px', borderRadius: 20, fontSize: '.78rem',
                  fontWeight: 600, cursor: 'pointer', color: 'var(--label)'
                }}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

  return(
    <div>
      <Overview/>
      <div style={{ display:'grid',gridTemplateColumns:isMobile?'1fr':'1fr 1fr',gap:14,marginBottom:16 }}>
        <ColumnProgress/>
        <MemberWorkload/>
      </div>

      {/* Kalender / Gantt */}
      <div style={{ background:'var(--bg-secondary)',borderRadius:12,border:'1px solid var(--sep)',overflow:'hidden' }}>
        <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 14px',borderBottom:'1px solid var(--sep)',flexWrap:'wrap',gap:8 }}>
          <div style={{ display:'flex',alignItems:'center',gap:6 }}>
            <button onClick={prev} style={{ background:'var(--fill-1)',border:'1px solid var(--sep)',borderRadius:8,width:26,height:26,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',color:'var(--label-2)' }}><ChevronLeft size={14}/></button>
            <button onClick={next} style={{ background:'var(--fill-1)',border:'1px solid var(--sep)',borderRadius:8,width:26,height:26,display:'flex',alignItems:'center',justifyContent:'center',cursor:'pointer',color:'var(--label-2)' }}><ChevronRight size={14}/></button>
            <button onClick={goToday} style={{ padding:'3px 9px',borderRadius:'var(--r-full)',border:'1px solid var(--sep)',background:'var(--fill-1)',fontSize:'.7rem',fontWeight:700,cursor:'pointer',color:'var(--label-2)',fontFamily:'var(--font)' }}>Hari Ini</button>
            <span style={{ fontSize:isMobile?'.78rem':'.875rem',fontWeight:800 }}>{headerLabel}</span>
          </div>
          <div className="segmented">
            {[['month','Bulan'],['week','Minggu'],['gantt','Gantt']].map(([v,l])=>(
              <button key={v} className={`seg-btn${calView===v?' active':''}`} onClick={()=>setCalView(v)} style={{ fontSize:isMobile?'.68rem':'.78rem',padding:isMobile?'4px 8px':'5px 12px' }}>{l}</button>
            ))}
          </div>
        </div>
        <div style={{ overflowX:'auto' }}>
          {calView==='month'&&<MonthCalendar/>}
          {calView==='week'&&<WeekCalendar/>}
          {calView==='gantt'&&<GanttView/>}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   KANBAN CARD
══════════════════════════════════════════════════════════════════ */
function KanbanCard({ task, onOpen, onDelete, canManage, onDragStart, onDragEnd }){
  const [menu,setMenu]=useState(false);
  const pri=PRI[task.priority]||PRI.medium;
  const overdue=task.plan_end&&new Date(task.plan_end)<new Date()&&!task.completed_at;
  return(
    <div className="kanban-card"
      draggable onDragStart={()=>onDragStart(task)} onDragEnd={onDragEnd}
      onClick={()=>onOpen(task)}>
      {task.labels?.length>0&&(
        <div style={{ display:'flex',gap:4,flexWrap:'wrap',marginBottom:8 }}>
          {task.labels.map(lb=><span key={lb.id} style={{ padding:'2px 6px',borderRadius:'var(--r-full)',fontSize:'.55rem',fontWeight:700,background:lb.color+'22',color:lb.color,textTransform:'uppercase',letterSpacing:'.02em' }}>{lb.name}</span>)}
        </div>
      )}
      <div style={{ display:'flex', gap:8, alignItems:'flex-start', marginBottom:8 }}>
        <span style={{ width:6, height:6, borderRadius:'50%', background:task.cover_color||pri.dot, flexShrink:0, marginTop:5 }}/>
        <div style={{ fontSize:'.8125rem',fontWeight:700,lineHeight:1.35,color:'var(--label)' }}>{task.title}</div>
      </div>
      {/* Evidence badges */}
      {(task.evidence_before||task.evidence_after)&&(
        <div style={{ display:'flex',gap:3,marginBottom:5 }}>
          {task.evidence_before&&<span style={{ display:'inline-flex',alignItems:'center',gap:3,fontSize:'.58rem',fontWeight:700,color:'var(--label-2)',background:'var(--fill-1)',border:'1px solid var(--sep)',padding:'2px 6px',borderRadius:4 }}><Camera size={8}/>Before</span>}
          {task.evidence_after &&<span style={{ display:'inline-flex',alignItems:'center',gap:3,fontSize:'.58rem',fontWeight:700,color:'var(--label-2)',background:'var(--fill-1)',border:'1px solid var(--sep)',padding:'2px 6px',borderRadius:4 }}><Image  size={8}/>After</span>}
        </div>
      )}
      {/* Catatan kondisi */}
      {task.condition_note&&(
        <div style={{ fontSize:'.62rem',color:'var(--label-2)',background:'var(--fill-1)',border:'1px solid var(--sep)',borderRadius:4,padding:'3px 6px',marginBottom:5,display:'flex',alignItems:'center',gap:4 }}>
          <ClipboardList size={9}/><span style={{ overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap' }}>{task.condition_note}</span>
        </div>
      )}
      <div style={{ display:'flex',alignItems:'center',gap:5,marginBottom:6,flexWrap:'wrap' }}>
        <span style={{ display:'inline-flex',alignItems:'center',gap:3,padding:'2px 6px',borderRadius:'var(--r-full)',fontSize:'.62rem',fontWeight:700,background:pri.bg,color:pri.color }}>
          <span style={{ width:5,height:5,borderRadius:'50%',background:pri.dot }}/>{pri.label}
        </span>
        {task.plan_end&&<span style={{ display:'inline-flex',alignItems:'center',gap:2,fontSize:'.63rem',fontWeight:600,color:overdue?'var(--ios-red)':'var(--label-3)' }}><Clock size={9}/>{fmtDateShort(task.plan_end)}</span>}
        {task.deviation_end!==null&&task.deviation_end!==undefined&&<DeviationBadge days={task.deviation_end}/>}
      </div>
      <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between' }}>
        <div style={{ display:'flex',gap:6 }}>
          {(task.comment_count>0||task.comments?.length>0)&&<span style={{ display:'inline-flex',alignItems:'center',gap:2,fontSize:'.65rem',color:'var(--label-3)' }}><MessageSquare size={9}/>{task.comment_count||task.comments?.length||0}</span>}
          {task.estimated_h&&<span style={{ display:'inline-flex',alignItems:'center',gap:2,fontSize:'.65rem',color:'var(--label-3)' }}><Clock size={9}/>{task.estimated_h}h</span>}
        </div>
        {task.assignee_name?<Av name={task.assignee_name} size={22}/>:<div style={{ width:22,height:22,borderRadius:'50%',background:'var(--fill-2)',display:'flex',alignItems:'center',justifyContent:'center' }}><User size={9} style={{ color:'var(--label-4)' }}/></div>}
      </div>
      {canManage&&(
        <div style={{ position:'absolute',top:7,right:7,display:'none' }} className="kc-menu-trigger"
          onClick={e=>{ e.stopPropagation(); setMenu(v=>!v); }}>
          <MoreHorizontal size={13} style={{ color:'var(--label-3)' }}/>
          {menu&&(
            <div className="proj-menu-drop sm" onMouseLeave={()=>setMenu(false)}>
              <div className="proj-menu-item" onClick={e=>{ e.stopPropagation(); setMenu(false); onOpen(task); }}><Edit2 size={12}/> Edit</div>
              <div className="proj-menu-item danger" onClick={e=>{ e.stopPropagation(); setMenu(false); onDelete(task); }}><Trash2 size={12}/> Hapus</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   KANBAN COLUMN
══════════════════════════════════════════════════════════════════ */
function KanbanCol({ col, tasks, onTaskOpen, onTaskDelete, onAddTask, canManage, onDrop, onDragStart, onDragEnd }){
  const [over,setOver]=useState(false);
  const isMobile=useMediaQuery('(max-width:768px)');
  return(
    <div className={`kanban-col${over?' kc-drag-over':''}`}
      style={{
        flexShrink:0,
        width:isMobile?'100%':280,
        marginBottom:isMobile?12:0,
        display:'flex',
        flexDirection:'column',
        height: isMobile ? 'auto' : '100%',
        background: 'var(--fill-1)',
        borderRadius: 16,
        overflow: 'hidden'
      }}
      onDragOver={e=>{ e.preventDefault(); setOver(true); }}
      onDragLeave={()=>setOver(false)}
      onDrop={e=>{ e.preventDefault(); setOver(false); onDrop(col.id); }}>
      <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 14px',borderBottom:'1px solid var(--sep)',flexShrink:0,background:'var(--bg-secondary)' }}>
        <div style={{ display:'flex',alignItems:'center',gap:6 }}>
          <span style={{ width:8,height:8,borderRadius:'50%',background:col.color||'var(--ios-blue)',flexShrink:0 }}/>
          <span style={{ fontSize:'.8rem',fontWeight:700 }}>{col.name}</span>
          <span style={{ fontSize:'.65rem',fontWeight:700,background:'var(--fill-2)',color:'var(--label-3)',padding:'1px 5px',borderRadius:'var(--r-full)' }}>{tasks.length}</span>
        </div>
        {canManage&&<button onClick={()=>onAddTask(col.id)} style={{ background:'none',border:'none',cursor:'pointer',color:'var(--label-3)',padding:4,borderRadius:6,display:'flex' }}><Plus size={13}/></button>}
      </div>
      <div style={{ padding:'10px',display:'flex',flexDirection:'column',gap:10,flex:1,overflowY:'auto',minHeight:60 }}>
        {tasks.map(t=><KanbanCard key={t.id} task={t} onOpen={onTaskOpen} onDelete={onTaskDelete} canManage={canManage} isDragging={false} onDragStart={onDragStart} onDragEnd={onDragEnd}/>)}
        {canManage&&tasks.length===0&&(
          <div onClick={()=>onAddTask(col.id)} style={{ display:'flex',flexDirection:'column',alignItems:'center',gap:3,padding:'14px 10px',color:'var(--label-4)',fontSize:'.72rem',fontWeight:500,cursor:'pointer',border:'1.5px dashed var(--sep)',borderRadius:8 }}>
            <Plus size={13}/> Tambah task
          </div>
        )}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   TASK MODAL
   Tabs: Detail | Timeline | Evidence | Komentar
══════════════════════════════════════════════════════════════════ */
function TaskModal({ taskInit, projectId, columns, members, labels, onClose, onSave, canManage }){
  const isNew=!taskInit?.id;
  const { user }=useAuth();
  const isMobile=useMediaQuery('(max-width:640px)');

  const [form,setForm]=useState({
    title:          taskInit?.title||'',
    description:    taskInit?.description||'',
    priority:       taskInit?.priority||'medium',
    column_id:      taskInit?.column_id||columns[0]?.id||'',
    assignee_id:    taskInit?.assignee_id||'',
    due_date:       taskInit?.due_date?.slice(0,10)||'',
    estimated_h:    taskInit?.estimated_h||'',
    actual_h:       taskInit?.actual_h||'',
    cover_color:    taskInit?.cover_color||'',
    label_ids:      taskInit?.labels?.map(l=>l.id)||[],
    // Timeline
    plan_start:     taskInit?.plan_start?.slice(0,10)||'',
    plan_end:       taskInit?.plan_end?.slice(0,10)||'',
    actual_start:   taskInit?.actual_start?.slice(0,10)||'',
    actual_end:     taskInit?.actual_end?.slice(0,10)||'',
    // Catatan kondisi aktual
    condition_note: taskInit?.condition_note||'',
  });

  // Evidence base64
  const [evidenceBefore,setEvidenceBefore]=useState(taskInit?.evidence_before||null);
  const [evidenceAfter, setEvidenceAfter] =useState(taskInit?.evidence_after ||null);

  const [comments,setComments]=useState([]);
  const [newMsg,setNewMsg]=useState('');
  const [tab,setTab]=useState('detail');
  const [saving,setSaving]=useState(false);
  const [sending,setSending]=useState(false);

  const set=(k,v)=>setForm(p=>({...p,[k]:v}));

  // Sinkronisasi evidence dari server setelah reload
  useEffect(()=>{
    if(taskInit?.evidence_before!==undefined) setEvidenceBefore(taskInit.evidence_before||null);
    if(taskInit?.evidence_after !==undefined) setEvidenceAfter (taskInit.evidence_after ||null);
  },[taskInit]);

  useEffect(()=>{
    if(!isNew&&taskInit?.id){
      api.get(`/projects/${projectId}/tasks/${taskInit.id}`)
        .then(r=>{ setComments(r.data.comments||[]); })
        .catch(()=>{});
    }
  },[isNew,taskInit?.id,projectId]);

  const save=async()=>{
    if(!form.title.trim()){ toast.error('Judul wajib diisi'); return; }
    if(!form.column_id)   { toast.error('Pilih kolom'); return; }
    setSaving(true);
    try {
      const payload={
        ...form,
        assignee_id:  form.assignee_id||null,
        due_date:     form.due_date||null,
        estimated_h:  form.estimated_h||null,
        actual_h:     form.actual_h||null,
        cover_color:  form.cover_color||null,
        plan_start:   form.plan_start||null,
        plan_end:     form.plan_end||null,
        actual_start: form.actual_start||null,
        actual_end:   form.actual_end||null,
        condition_note: form.condition_note||null,
        // Evidence base64 (null = hapus, string = nilai baru)
        evidence_before: evidenceBefore,
        evidence_after:  evidenceAfter,
      };
      if(isNew) await api.post(`/projects/${projectId}/tasks`,payload);
      else      await api.put(`/projects/${projectId}/tasks/${taskInit.id}`,payload);
      toast.success(isNew?'Task dibuat':'Task diupdate');
      onSave();
    } catch(e){ toast.error(e.response?.data?.message||'Gagal menyimpan task'); }
    finally{ setSaving(false); }
  };

  const sendComment=async()=>{
    if(!newMsg.trim()) return;
    setSending(true);
    try {
      await api.post(`/projects/${projectId}/tasks/${taskInit.id}/comments`,{message:newMsg.trim()});
      const { data }=await api.get(`/projects/${projectId}/tasks/${taskInit.id}`);
      setComments(data.comments||[]);
      setNewMsg('');
    } catch(e){ toast.error(e.response?.data?.message||'Gagal kirim komentar'); }
    finally{ setSending(false); }
  };

  const COVER_COLORS=['#007AFF','#34C759','#FF3B30','#FF9500','#AF52DE','#FF2D55','#5AC8FA','#5856D6'];

  // Deviasi aktual vs rencana
  const devStart=form.plan_start&&form.actual_start?Math.round((new Date(form.actual_start)-new Date(form.plan_start))/(1000*60*60*24)):null;
  const devEnd  =form.plan_end  &&form.actual_end  ?Math.round((new Date(form.actual_end)  -new Date(form.plan_end))  /(1000*60*60*24)):null;

  const tabs=[
    ['detail','Detail'],
    ['timeline',' Timeline'],
    ['evidence',' Evidence'],
    ...(!isNew?[['comments',`Komentar${comments.length>0?` (${comments.length})`:''}`]]:[]),
  ];

  return(
    <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.45)',zIndex:500,display:'flex',alignItems:'center',justifyContent:'center',padding:isMobile?8:16,backdropFilter:'blur(6px)',animation:'backdropIn .18s ease' }}
      onClick={onClose}>
      <div style={{ background:'var(--bg-secondary)',borderRadius:'var(--r-xl)',boxShadow:'var(--shadow-xl)',width:'100%',maxWidth:560,overflow:'hidden',display:'flex',flexDirection:'column',maxHeight:'94vh',animation:'modalIn .22s cubic-bezier(.175,.885,.32,1.275)' }}
        onClick={e=>e.stopPropagation()}>
        <div style={{ height:4,background:form.cover_color||(PRI[form.priority]?.dot)||'var(--ios-blue)',borderRadius:'20px 20px 0 0' }}/>
        <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'12px 16px 9px',borderBottom:'1px solid var(--sep)',gap:8,flexShrink:0,flexWrap:'wrap' }}>
          <div style={{ display:'flex',gap:3,flexWrap:'wrap' }}>
            {tabs.map(([k,l])=>(
              <button key={k} onClick={()=>setTab(k)} style={{ background:tab===k?'var(--fill-blue)':'none',color:tab===k?'var(--ios-blue)':'var(--label-3)',border:'none',cursor:'pointer',padding:'4px 10px',borderRadius:'var(--r-full)',fontSize:isMobile?'.68rem':'.78rem',fontWeight:600,fontFamily:'var(--font)' }}>{l}</button>
            ))}
          </div>
          <button onClick={onClose} style={{ background:'var(--fill-2)',border:'none',cursor:'pointer',width:24,height:24,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--label-2)',flexShrink:0 }}><X size={13}/></button>
        </div>

        <div style={{ overflowY:'auto',flex:1,padding:'14px 16px' }}>

          {/* ── TAB DETAIL ── */}
          {tab==='detail'&&(
            <>
              <div style={{ marginBottom:12 }}>
                <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Judul *</label>
                <input className="form-ctrl" value={form.title} onChange={e=>set('title',e.target.value)} placeholder="Nama task…" autoFocus={isNew}/>
              </div>
              <div style={{ marginBottom:12 }}>
                <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Deskripsi</label>
                <textarea className="form-ctrl" rows={2} value={form.description} onChange={e=>set('description',e.target.value)} placeholder="Detail…"/>
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:12 }}>
                <div>
                  <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Prioritas</label>
                  <select className="form-ctrl" value={form.priority} onChange={e=>set('priority',e.target.value)}>
                    <option value="critical">🔴 Critical</option><option value="high">🟠 High</option>
                    <option value="medium">🟡 Medium</option><option value="low">🟢 Low</option>
                  </select>
                </div>
                <div>
                  <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Kolom</label>
                  <select className="form-ctrl" value={form.column_id} onChange={e=>set('column_id',+e.target.value)}>
                    {columns.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              </div>
              <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:12 }}>
                <div>
                  <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Assignee</label>
                  <select className="form-ctrl" value={form.assignee_id} onChange={e=>set('assignee_id',e.target.value?+e.target.value:'')}>
                    <option value="">— Unassigned —</option>
                    {members.map(m=><option key={m.user_id} value={m.user_id}>{m.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Estimasi Jam</label>
                  <input type="number" className="form-ctrl" value={form.estimated_h} onChange={e=>set('estimated_h',e.target.value)} placeholder="4" min={0} step={0.5}/>
                </div>
              </div>
              {labels.length>0&&(
                <div style={{ marginBottom:12 }}>
                  <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:6 }}>Labels</label>
                  <div style={{ display:'flex',gap:5,flexWrap:'wrap' }}>
                    {labels.map(lb=>{
                      const sel=form.label_ids.includes(lb.id);
                      return(<div key={lb.id} onClick={()=>setForm(p=>({...p,label_ids:sel?p.label_ids.filter(x=>x!==lb.id):[...p.label_ids,lb.id]}))} style={{ padding:'3px 9px',borderRadius:'var(--r-full)',fontSize:'.72rem',fontWeight:700,cursor:'pointer',background:sel?lb.color+'28':'var(--fill-1)',color:sel?lb.color:'var(--label-3)',border:sel?`1.5px solid ${lb.color}`:'1.5px solid transparent' }}>{lb.name}</div>);
                    })}
                  </div>
                </div>
              )}
              {canManage&&(
                <div>
                  <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:6 }}>Warna Kartu</label>
                  <div style={{ display:'flex',gap:5,alignItems:'center' }}>
                    <div onClick={()=>set('cover_color','')} style={{ width:22,height:22,borderRadius:'50%',cursor:'pointer',background:'var(--fill-2)',border:!form.cover_color?'2.5px solid var(--label)':'2.5px solid transparent',display:'flex',alignItems:'center',justifyContent:'center' }}><X size={11} style={{ color:'var(--label-3)' }}/></div>
                    {COVER_COLORS.map(c=>(<div key={c} onClick={()=>set('cover_color',c)} style={{ width:22,height:22,borderRadius:'50%',background:c,cursor:'pointer',border:form.cover_color===c?'2.5px solid var(--label)':'2.5px solid transparent',transform:form.cover_color===c?'scale(1.2)':'scale(1)',transition:'all .15s' }}/>))}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── TAB TIMELINE ── */}
          {tab==='timeline'&&(
            <>
              {/* Info box */}
              <div style={{ background:'var(--fill-blue)',borderRadius:'var(--r-md)',padding:'10px 12px',marginBottom:14,fontSize:'.75rem',color:'var(--ios-blue)' }}>
                 Isi <b>Rencana</b> saat task dibuat, isi <b>Aktual</b> setelah task selesai dikerjakan. Deviasi dihitung otomatis.
              </div>

              {/* Rencana */}
              <div style={{ background:'var(--bg-secondary)',border:'1px solid var(--sep)',borderRadius:'var(--r-md)',padding:'12px 14px',marginBottom:14 }}>
                <div style={{ fontWeight:700,fontSize:'.8125rem',marginBottom:10,display:'flex',alignItems:'center',gap:6,color:'var(--ios-blue)' }}>
                  <span style={{ width:8,height:8,borderRadius:2,background:'rgba(0,122,255,.5)',display:'inline-block' }}/> Timeline Perencanaan
                </div>
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10 }}>
                  <div>
                    <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Rencana Mulai</label>
                    <input type="date" className="form-ctrl" value={form.plan_start} onChange={e=>set('plan_start',e.target.value)}/>
                  </div>
                  <div>
                    <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Rencana Selesai</label>
                    <input type="date" className="form-ctrl" value={form.plan_end} onChange={e=>set('plan_end',e.target.value)}/>
                  </div>
                </div>
              </div>

              {/* Aktual */}
              <div style={{ background:'var(--bg-secondary)',border:'1px solid var(--sep)',borderRadius:'var(--r-md)',padding:'12px 14px',marginBottom:14 }}>
                <div style={{ fontWeight:700,fontSize:'.8125rem',marginBottom:10,display:'flex',alignItems:'center',gap:6,color:'var(--ios-green)' }}>
                  <span style={{ width:8,height:8,borderRadius:2,background:'rgba(52,199,89,.6)',display:'inline-block' }}/> Realisasi Aktual
                </div>
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10,marginBottom:10 }}>
                  <div>
                    <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Aktual Mulai</label>
                    <input type="date" className="form-ctrl" value={form.actual_start} onChange={e=>set('actual_start',e.target.value)}/>
                  </div>
                  <div>
                    <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Aktual Selesai</label>
                    <input type="date" className="form-ctrl" value={form.actual_end} onChange={e=>set('actual_end',e.target.value)}/>
                  </div>
                </div>
                <div style={{ display:'grid',gridTemplateColumns:'1fr 1fr',gap:10 }}>
                  <div>
                    <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>Jam Aktual</label>
                    <input type="number" className="form-ctrl" value={form.actual_h} onChange={e=>set('actual_h',e.target.value)} placeholder="0" min={0} step={0.5}/>
                  </div>
                </div>
              </div>

              {/* Summary deviasi */}
              {(devStart!==null||devEnd!==null)&&(
                <div style={{ background:'var(--fill-1)',borderRadius:'var(--r-md)',padding:'10px 14px',border:'1px solid var(--sep)' }}>
                  <div style={{ fontWeight:700,fontSize:'.78rem',marginBottom:8, display:'flex', alignItems:'center' }}><BarChart2 size={13} style={{marginRight:5}}/> Ringkasan Deviasi</div>
                  <div style={{ display:'flex',flexDirection:'column',gap:6 }}>
                    {devStart!==null&&(
                      <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                        <span style={{ fontSize:'.75rem',color:'var(--label-2)' }}>Mulai kerja</span>
                        <DeviationBadge days={devStart} label="dari rencana"/>
                      </div>
                    )}
                    {devEnd!==null&&(
                      <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between' }}>
                        <span style={{ fontSize:'.75rem',color:'var(--label-2)' }}>Selesai</span>
                        <DeviationBadge days={devEnd} label="dari rencana"/>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ── TAB EVIDENCE ── */}
          {tab==='evidence'&&(
            <>
              <div style={{ background:'var(--fill-blue)',borderRadius:'var(--r-md)',padding:'10px 12px',marginBottom:14,fontSize:'.75rem',color:'var(--ios-blue)' }}>
                 Upload foto kondisi <b>sebelum</b> (Before) dan <b>sesudah</b> (After) pekerjaan sebagai bukti dokumentasi. Data tersimpan ke database.
              </div>
              <div style={{ display:'grid',gridTemplateColumns:isMobile?'1fr':'1fr 1fr',gap:14,marginBottom:14 }}>
                <EvidenceUpload
                  label="Evidence BEFORE (Sebelum)"
                  value={evidenceBefore}
                  onChange={b64=>setEvidenceBefore(b64)}
                  disabled={!canManage}
                />
                <EvidenceUpload
                  label="Evidence AFTER (Sesudah)"
                  value={evidenceAfter}
                  onChange={b64=>setEvidenceAfter(b64)}
                  disabled={!canManage}
                />
              </div>
              {/* Catatan kondisi aktual */}
              <div>
                <label style={{ display:'block',fontSize:'.72rem',fontWeight:700,color:'var(--label-2)',marginBottom:4 }}>
                  <ClipboardList size={11} style={{ verticalAlign:'middle',marginRight:4 }}/>
                  Catatan Kondisi Aktual / Temuan Lapangan
                </label>
                <textarea
                  className="form-ctrl"
                  rows={3}
                  value={form.condition_note}
                  onChange={e=>set('condition_note',e.target.value)}
                  placeholder="Contoh: Kondisi sebelum — pipa bocor di joint A. Setelah perbaikan — joint diganti dan tidak ada kebocoran."
                  disabled={!canManage}
                />
                <div style={{ fontSize:'.65rem',color:'var(--label-3)',marginTop:3 }}>
                  Isi catatan temuan, hambatan, atau kondisi khusus saat pelaksanaan.
                </div>
              </div>
              {evidenceBefore&&evidenceAfter&&(
                <div style={{ marginTop:12,padding:'10px 12px',background:'var(--fill-green)',borderRadius:'var(--r-md)',fontSize:'.75rem',color:'var(--ios-green)' }}>
                  Evidence Before & After lengkap — task siap diverifikasi.
                </div>
              )}
              {!canManage&&(
                <div style={{ marginTop:10,fontSize:'.75rem',color:'var(--label-3)',textAlign:'center' }}>
                  Hanya manager/admin/member yang dapat mengupload evidence.
                </div>
              )}
            </>
          )}

          {/* ── TAB KOMENTAR ── */}
          {tab==='comments'&&(
            <div>
              <div style={{ display:'flex',flexDirection:'column',gap:10 }}>
                {comments.length===0&&<div style={{ textAlign:'center',padding:'20px 0',color:'var(--label-3)',fontSize:'.8rem' }}>Belum ada komentar</div>}
                {comments.map(c=>(
                  <div key={c.id} style={{ display:'flex',gap:9,alignItems:'flex-start' }}>
                    <Av name={c.uname} size={28} style={{ marginTop:2 }}/>
                    <div style={{ flex:1 }}>
                      <div style={{ display:'flex',alignItems:'center',gap:7,marginBottom:3 }}>
                        <span style={{ fontSize:'.78rem',fontWeight:700 }}>{c.uname}</span>
                        <span style={{ fontSize:'.68rem',color:'var(--label-3)' }}>{ago(c.created_at)}</span>
                      </div>
                      <div style={{ background:'var(--fill-1)',borderRadius:'0 10px 10px 10px',padding:'7px 11px',fontSize:'.8rem',lineHeight:1.5 }}>{c.message}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ display:'flex',gap:7,marginTop:14 }}>
                <Av name={user?.name} size={28} style={{ flexShrink:0,marginTop:3 }}/>
                <div style={{ flex:1,display:'flex',gap:6 }}>
                  <input className="form-ctrl" style={{ flex:1 }} value={newMsg} onChange={e=>setNewMsg(e.target.value)} placeholder="Tulis komentar…" onKeyDown={e=>{ if(e.key==='Enter'&&!e.shiftKey){ e.preventDefault(); sendComment(); } }}/>
                  <button className="btn btn-primary btn-sm btn-pill" onClick={sendComment} disabled={sending||!newMsg.trim()}>
                    {sending?<Loader size={12}/>:<Send size={12}/>}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div style={{ display:'flex',gap:8,justifyContent:'flex-end',padding:'10px 16px',borderTop:'1px solid var(--sep)',flexShrink:0 }}>
          <button className="btn btn-ghost btn-sm btn-pill" onClick={onClose}>Batal</button>
          {canManage&&<button className="btn btn-primary btn-sm btn-pill" onClick={save} disabled={saving}>{saving?'Menyimpan…':isNew?'Buat Task':'Update'}</button>}
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   MAIN PAGE
══════════════════════════════════════════════════════════════════ */
export default function ProjectBoard(){
  const { id }   =useParams();
  const navigate =useNavigate();
  const { user } =useAuth();
  const isMobile =useMediaQuery('(max-width:768px)');

  const [project,  setProject] =useState(null);
  const [board,    setBoard]   =useState([]);
  const [loading,  setLoading] =useState(true);
  const [q,        setQ]       =useState('');
  const [priF,     setPriF]    =useState('');
  const [assignF,  setAssignF] =useState('');
  const [tab,      setTab]     =useState('board');

  const [taskModal,setTaskModal]=useState(null);
  const [memModal, setMemModal] =useState(false);
  const [lblModal, setLblModal] =useState(false);
  const [colModal, setColModal] =useState(false);
  const [delTask,  setDelTask]  =useState(null);
  const dragItem=useRef(null);

  const canManageProject=user?.role==='admin'||project?.my_role==='manager';
  const canEditTask=user?.role==='admin'||project?.my_role==='manager'||project?.my_role==='member';

  const loadData=useCallback(async()=>{
    setLoading(true);
    try {
      const [{data:proj},{data:boardData}]=await Promise.all([
        api.get(`/projects/${id}`),
        api.get(`/projects/${id}/board`),
      ]);
      setProject(proj);
      setBoard(boardData||[]);
    } catch(e){
      if(e.response?.status===403){ toast.error('Anda tidak punya akses'); navigate('/projects'); }
      else toast.error('Gagal memuat board');
    } finally{ setLoading(false); }
  },[id,navigate]);

  useEffect(()=>{ loadData(); },[loadData]);

  const getColTasks=useCallback((colId)=>{
    const col=board.find(c=>c.id===colId);
    if(!col) return [];
    return (col.tasks||[]).filter(t=>{
      if(q&&!t.title.toLowerCase().includes(q.toLowerCase())) return false;
      if(priF&&t.priority!==priF) return false;
      if(assignF&&String(t.assignee_id)!==String(assignF)) return false;
      return true;
    });
  },[board,q,priF,assignF]);

  const handleDrop=async(targetColId)=>{
    const task=dragItem.current;
    dragItem.current=null;
    if(!task||task.column_id===targetColId) return;
    setBoard(prev=>prev.map(col=>{
      if(col.id===task.column_id) return {...col,tasks:col.tasks.filter(t=>t.id!==task.id)};
      if(col.id===targetColId)    return {...col,tasks:[...col.tasks,{...task,column_id:targetColId}]};
      return col;
    }));
    try { await api.put(`/projects/${id}/tasks/${task.id}`,{column_id:targetColId}); }
    catch{ toast.error('Gagal pindah task'); loadData(); }
  };

  const doDeleteTask=async()=>{
    try {
      await api.delete(`/projects/${id}/tasks/${delTask.id}`);
      setBoard(prev=>prev.map(col=>({...col,tasks:col.tasks.filter(t=>t.id!==delTask.id)})));
      toast.success('Task dihapus'); setDelTask(null);
    } catch{ toast.error('Gagal'); }
  };

  const allTasks  =board.flatMap(col=>(col.tasks||[]).map(t=>({...t,column_name:col.name,column_color:col.color})));
  const members   =project?.members||[];
  const labels    =project?.labels||[];
  const columns   =board;
  const totalTasks=allTasks.length;
  const doneTasks =board.find(c=>c.name?.toLowerCase()==='done')?.tasks?.length||0;
  const projColor =project?.color||'var(--ios-blue)';

  if(loading) return <div className="empty" style={{ minHeight:300 }}><div className="spinner-lg spinner"/><p className="tsm t3">Memuat board…</p></div>;
  if(!project) return <div className="empty"><AlertCircle size={36} className="t3"/><p className="fw6">Project tidak ditemukan</p><button className="btn btn-secondary btn-sm btn-pill mt12" onClick={()=>navigate('/projects')}><ArrowLeft size={13}/> Kembali</button></div>;

  return(
    <div>
      {/* Header */}
      <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',paddingBottom:14,flexWrap:'wrap',gap:10 }}>
        <div style={{ display:'flex',alignItems:'center',gap:10,minWidth:0,flex:1 }}>
          <button className="btn btn-ghost btn-sm" onClick={()=>navigate('/projects')}><ArrowLeft size={15}/></button>
          <div style={{ width:38,height:38,borderRadius:10,background:projColor+'22',display:'flex',alignItems:'center',justifyContent:'center',flexShrink:0 }}>
            <span style={{ fontSize:'1.1rem' }}>{project.icon||'📁'}</span>
          </div>
          <div style={{ minWidth:0 }}>
            <div style={{ fontSize:'1.0625rem',fontWeight:800,letterSpacing:'-.02em' }}>{project.name}</div>
            {project.description&&<div style={{ fontSize:'.72rem',color:'var(--label-3)',whiteSpace:'nowrap',overflow:'hidden',textOverflow:'ellipsis',maxWidth:220 }}>{project.description}</div>}
          </div>
          <span style={{ padding:'2px 8px',borderRadius:'var(--r-full)',fontSize:'.6rem',fontWeight:700,textTransform:'capitalize',background:project.status==='active'?'var(--fill-green)':'var(--fill-2)',color:project.status==='active'?'#1A8A34':'var(--label-2)',whiteSpace:'nowrap' }}>{project.status}</span>
        </div>
        <div style={{ display:'flex',alignItems:'center',gap:8,flexWrap:'wrap' }}>
          {!isMobile&&(
            <div style={{ display:'flex' }}>
              {members.slice(0,4).map((m,i)=>(
                <Av key={m.user_id} name={m.name} size={28} style={{ border:'2px solid var(--bg-secondary)',marginLeft:i===0?0:-6,zIndex:10-i }}/>
              ))}
              {members.length>4&&<div style={{ width:28,height:28,borderRadius:'50%',background:'var(--fill-2)',color:'var(--label-2)',fontSize:'.6rem',fontWeight:700,display:'flex',alignItems:'center',justifyContent:'center',border:'2px solid var(--bg-secondary)',marginLeft:-6 }}>+{members.length-4}</div>}
            </div>
          )}
          <button 
            className="btn btn-secondary btn-sm btn-pill" 
            onClick={() => handleExportExcel(id)}
            style={{ display: 'flex', alignItems: 'center', gap: 4 }}
          >
             <Download size={13}/>{!isMobile && ' Export Excel'}
          </button>
          {/* <button className="btn btn-secondary btn-sm btn-pill" onClick={()=>exportProjectCSV(project,board)} title="Export CSV">
            <Download size={13}/>{!isMobile&&' Export'}
          </button> */}
          {canManageProject&&(
            <>
              <button className="btn btn-secondary btn-sm btn-pill" onClick={()=>setMemModal(true)}><Users size={13}/>{!isMobile&&' Members'}</button>
              <button className="btn btn-ghost btn-sm btn-pill" onClick={()=>setLblModal(true)} title="Labels"><Tag size={13}/></button>
              <button className="btn btn-ghost btn-sm btn-pill" onClick={()=>setColModal(true)} title="Kolom"><Settings size={13}/></button>
            </>
          )}
          <div className="segmented">
            <button className={`seg-btn${tab==='board'?' active':''}`} onClick={()=>setTab('board')} title="Board"><Layers size={13}/></button>
            <button className={`seg-btn${tab==='list'?' active':''}`}  onClick={()=>setTab('list')}  title="List"><BarChart2 size={13}/></button>
            <button className={`seg-btn${tab==='timeline'?' active':''}`} onClick={()=>setTab('timeline')} title="Timeline"><GanttChart size={13}/></button>
          </div>
          {canEditTask&&(
            <button className="btn btn-primary btn-sm btn-pill" onClick={()=>setTaskModal({columnId:columns[0]?.id})}>
              <Plus size={13}/>{!isMobile&&' Task'}
            </button>
          )}
        </div>
      </div>

      <div style={{ height:3,background:`linear-gradient(90deg,${projColor},${projColor}55,transparent)`,marginBottom:0 }}/>

      {/* Filter bar */}
      <div style={{ display:'flex',alignItems:'center',gap:10,padding:'10px 0 14px',flexWrap:'wrap' }}>
        <div className="search-bar" style={{ maxWidth:200 }}>
          <span className="search-ico"><Search size={13}/></span>
          <input placeholder="Cari task…" value={q} onChange={e=>setQ(e.target.value)}/>
        </div>
        <div className="pills">
          {[['','Semua'],['critical','🔴'],['high','🟠'],['medium','🟡'],['low','🟢']].map(([v,l])=>(
            <span key={v} className={`pill${priF===v?' active':''}`} onClick={()=>setPriF(v)} title={v||'Semua'}>{l}</span>
          ))}
        </div>
        <select className="form-ctrl" style={{ width:'auto',fontSize:'.75rem',padding:'5px 8px' }} value={assignF} onChange={e=>setAssignF(e.target.value)}>
          <option value="">Semua Assignee</option>
          {members.map(m=><option key={m.user_id} value={m.user_id}>{m.name}</option>)}
        </select>
        <div style={{ marginLeft:'auto',display:'flex',gap:12,alignItems:'center',flexShrink:0 }}>
          <span style={{ fontSize:'.72rem',fontWeight:600,color:'var(--label-3)',display:'flex',alignItems:'center',gap:4 }}>
            <CheckSquare size={11}/> {doneTasks}/{totalTasks} selesai
          </span>
          {project.due_date&&(
            <span style={{ fontSize:'.72rem',fontWeight:600,display:'flex',alignItems:'center',gap:4,color:new Date(project.due_date)<new Date()&&project.status!=='completed'?'var(--ios-red)':'var(--label-3)' }}>
              <Calendar size={11}/> {fmtDateShort(project.due_date)}
            </span>
          )}
        </div>
      </div>

      {/* ── BOARD TAB ── */}
      {tab==='board'&&(
        <div style={{
          display:'flex',
          flexDirection:isMobile?'column':'row',
          gap:14,
          paddingBottom:16,
          alignItems:'stretch',
          minHeight:200,
          height: isMobile ? 'auto' : 'calc(100vh - 280px)',
          overflowX: isMobile ? 'visible' : 'auto',
          overflowY: 'hidden'
        }}>
          {columns.map(col=>(
            <KanbanCol key={col.id} col={col} tasks={getColTasks(col.id)}
              onTaskOpen={task=>setTaskModal({task,columnId:col.id})}
              onTaskDelete={task=>setDelTask(task)}
              onAddTask={colId=>setTaskModal({columnId:colId})}
              canManage={canEditTask}
              onDrop={handleDrop}
              onDragStart={task=>{ dragItem.current=task; }}
              onDragEnd={()=>{}}/>
          ))}
          {columns.length===0&&(
            <div className="empty" style={{ width:'100%' }}>
              <Layers size={36} className="t3"/><p className="fw6">Belum ada kolom</p>
              {canManageProject&&<button className="btn btn-primary btn-sm btn-pill mt12" onClick={()=>setColModal(true)}><Plus size={13}/> Tambah Kolom</button>}
            </div>
          )}
        </div>
      )}

      {/* ── LIST TAB ── */}
      {tab==='list'&&(
        <div className="card fade-up" style={{ marginTop:4 }}>
          {isMobile?(
            <div style={{ padding:'.75rem',display:'flex',flexDirection:'column',gap:'.75rem' }}>
              {allTasks.filter(t=>{
                if(q&&!t.title.toLowerCase().includes(q.toLowerCase())) return false;
                if(priF&&t.priority!==priF) return false;
                if(assignF&&String(t.assignee_id)!==String(assignF)) return false;
                return true;
              }).map(task=>{
                const pri=PRI[task.priority]||PRI.medium;
                return(
                  <div key={task.id}
                    style={{ background:'var(--bg-secondary)',border:'1px solid var(--sep)',borderRadius:'var(--r-lg)',padding:'12px 14px',cursor:'pointer',borderLeft:`4px solid ${task.cover_color||pri.dot}` }}
                    onClick={()=>setTaskModal({task,columnId:task.column_id})}>
                    <div style={{ display:'flex',justifyContent:'space-between',alignItems:'flex-start',gap:8,marginBottom:6 }}>
                      <span style={{ fontWeight:700,fontSize:'.875rem',color:'var(--label)' }}>{task.title}</span>
                      <span style={{ background:pri.bg,color:pri.color,padding:'2px 7px',borderRadius:'var(--r-full)',fontSize:'.65rem',fontWeight:700,flexShrink:0 }}>{pri.label}</span>
                    </div>
                    <div style={{ display:'flex',gap:8,flexWrap:'wrap',fontSize:'.7rem',color:'var(--label-3)' }}>
                      <span>{task.column_name}</span>
                      {task.assignee_name&&<span style={{display:'flex',alignItems:'center',gap:4}}><User size={10}/> {task.assignee_name}</span>}
                      {task.plan_end&&<span style={{display:'flex',alignItems:'center',gap:4}}><Calendar size={10}/> {fmtDateShort(task.plan_end)}</span>}
                      {task.actual_end&&<span style={{display:'flex',alignItems:'center',gap:4}}><CheckSquare size={10}/> {fmtDateShort(task.actual_end)}</span>}
                      {task.evidence_before&&<span style={{ color:'var(--ios-orange)', display:'flex',alignItems:'center',gap:4 }}><Camera size={10}/> Before</span>}
                      {task.evidence_after &&<span style={{ color:'var(--ios-green)', display:'flex',alignItems:'center',gap:4 }}><Image size={10}/> After</span>}
                    </div>
                    {task.deviation_end!==null&&task.deviation_end!==undefined&&<div style={{ marginTop:4 }}><DeviationBadge days={task.deviation_end}/></div>}
                  </div>
                );
              })}
              {allTasks.length===0&&<div className="empty" style={{ padding:32 }}><CheckSquare size={28} className="t3"/><p>Tidak ada task</p></div>}
            </div>
          ):(
            <div className="tbl-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Task</th><th>Prioritas</th><th>Kolom</th><th>Assignee</th>
                    <th>Plan Mulai</th><th>Plan Selesai</th><th>Aktual Selesai</th>
                    <th>Deviasi</th><th>Evidence</th>
                  </tr>
                </thead>
                <tbody>
                  {allTasks.filter(t=>{
                    if(q&&!t.title.toLowerCase().includes(q.toLowerCase())) return false;
                    if(priF&&t.priority!==priF) return false;
                    if(assignF&&String(t.assignee_id)!==String(assignF)) return false;
                    return true;
                  }).map(task=>{
                    const pri=PRI[task.priority]||PRI.medium;
                    return(
                      <tr key={task.id} style={{ cursor:'pointer' }} onClick={()=>setTaskModal({task,columnId:task.column_id})}>
                        <td><div style={{ display:'flex',alignItems:'center',gap:8 }}><div style={{ width:3,height:20,background:task.cover_color||pri.dot,borderRadius:2 }}/><span style={{ fontWeight:600 }}>{task.title}</span></div></td>
                        <td><span style={{ background:pri.bg,color:pri.color,padding:'2px 7px',borderRadius:'var(--r-full)',fontSize:'.7rem',fontWeight:700 }}>{pri.label}</span></td>
                        <td><span style={{ display:'flex',alignItems:'center',gap:5 }}><span style={{ width:8,height:8,borderRadius:'50%',background:task.column_color }}/>{task.column_name}</span></td>
                        <td>{task.assignee_name?<span style={{ display:'flex',alignItems:'center',gap:6 }}><Av name={task.assignee_name} size={20}/><span style={{ fontSize:'.78rem' }}>{task.assignee_name}</span></span>:<span className="t3">—</span>}</td>
                        <td style={{ fontSize:'.78rem',color:'var(--label-2)' }}>{task.plan_start?fmtDateShort(task.plan_start):'—'}</td>
                        <td style={{ fontSize:'.78rem',color:'var(--label-2)' }}>{task.plan_end?fmtDateShort(task.plan_end):'—'}</td>
                        <td style={{ fontSize:'.78rem',color:task.actual_end?'var(--ios-green)':'var(--label-3)' }}>{task.actual_end?fmtDateShort(task.actual_end):'—'}</td>
                        <td>{task.deviation_end!==null&&task.deviation_end!==undefined?<DeviationBadge days={task.deviation_end}/>:<span className="t3">—</span>}</td>
                        <td>
                          <div style={{ display:'flex',gap:4 }}>
                            {task.evidence_before&&<span style={{ fontSize:'.65rem',color:'var(--ios-orange)',fontWeight:700,display:'flex',alignItems:'center',gap:2 }}><Camera size={9}/> B</span>}
                            {task.evidence_after &&<span style={{ fontSize:'.65rem',color:'var(--ios-green)', fontWeight:700,display:'flex',alignItems:'center',gap:2 }}><Image  size={9}/> A</span>}
                            {!task.evidence_before&&!task.evidence_after&&<span className="t3">—</span>}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              {allTasks.length===0&&<div className="empty" style={{ padding:32 }}><CheckSquare size={28} className="t3"/><p>Tidak ada task</p></div>}
            </div>
          )}
        </div>
      )}

      {/* ── TIMELINE TAB ── */}
      {tab==='timeline'&&(
        <div className="fade-up">
          <ProjectTimeline board={board} project={project} members={members}/>
        </div>
      )}

      {/* ── MODALS ── */}
      {taskModal!==null&&(
        <TaskModal taskInit={taskModal.task||{column_id:taskModal.columnId}}
          projectId={id} columns={columns} members={members} labels={labels}
          canManage={canEditTask}
          onClose={()=>setTaskModal(null)} onSave={()=>{ setTaskModal(null); loadData(); }}/>
      )}

      {memModal&&(
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.45)',zIndex:500,display:'flex',alignItems:'center',justifyContent:'center',padding:16,backdropFilter:'blur(6px)' }} onClick={()=>setMemModal(false)}>
          <div style={{ background:'var(--bg-secondary)',borderRadius:'var(--r-xl)',boxShadow:'var(--shadow-xl)',width:'100%',maxWidth:440,overflow:'hidden',animation:'modalIn .22s' }} onClick={e=>e.stopPropagation()}>
            <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'13px 16px 11px',borderBottom:'1px solid var(--sep)' }}>
              <span style={{ fontWeight:700,fontSize:'.9375rem',display:'flex',alignItems:'center',gap:6 }}><Users size={15}/> Kelola Members</span>
              <button onClick={()=>setMemModal(false)} style={{ background:'var(--fill-2)',border:'none',cursor:'pointer',width:24,height:24,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--label-2)' }}><X size={13}/></button>
            </div>
            <div style={{ padding:'14px 16px',maxHeight:'60vh',overflowY:'auto' }}><MembersInner project={project} onRefresh={loadData}/></div>
            <div style={{ padding:'11px 16px',borderTop:'1px solid var(--sep)',display:'flex',justifyContent:'flex-end' }}>
              <button className="btn btn-secondary btn-sm btn-pill" onClick={()=>setMemModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {lblModal&&(
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.45)',zIndex:500,display:'flex',alignItems:'center',justifyContent:'center',padding:16,backdropFilter:'blur(6px)' }} onClick={()=>setLblModal(false)}>
          <div style={{ background:'var(--bg-secondary)',borderRadius:'var(--r-xl)',boxShadow:'var(--shadow-xl)',width:'100%',maxWidth:400,overflow:'hidden',animation:'modalIn .22s' }} onClick={e=>e.stopPropagation()}>
            <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'13px 16px 11px',borderBottom:'1px solid var(--sep)' }}>
              <span style={{ fontWeight:700,fontSize:'.9375rem',display:'flex',alignItems:'center',gap:6 }}><Tag size={15}/> Labels</span>
              <button onClick={()=>setLblModal(false)} style={{ background:'var(--fill-2)',border:'none',cursor:'pointer',width:24,height:24,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--label-2)' }}><X size={13}/></button>
            </div>
            <div style={{ padding:'14px 16px' }}><LabelsInner project={project} onRefresh={loadData}/></div>
            <div style={{ padding:'11px 16px',borderTop:'1px solid var(--sep)',display:'flex',justifyContent:'flex-end' }}>
              <button className="btn btn-secondary btn-sm btn-pill" onClick={()=>setLblModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      {colModal&&(
        <div style={{ position:'fixed',inset:0,background:'rgba(0,0,0,.45)',zIndex:500,display:'flex',alignItems:'center',justifyContent:'center',padding:16,backdropFilter:'blur(6px)' }} onClick={()=>setColModal(false)}>
          <div style={{ background:'var(--bg-secondary)',borderRadius:'var(--r-xl)',boxShadow:'var(--shadow-xl)',width:'100%',maxWidth:400,overflow:'hidden',animation:'modalIn .22s' }} onClick={e=>e.stopPropagation()}>
            <div style={{ display:'flex',alignItems:'center',justifyContent:'space-between',padding:'13px 16px 11px',borderBottom:'1px solid var(--sep)' }}>
              <span style={{ fontWeight:700,fontSize:'.9375rem',display:'flex',alignItems:'center',gap:6 }}><Layers size={15}/> Kelola Kolom</span>
              <button onClick={()=>setColModal(false)} style={{ background:'var(--fill-2)',border:'none',cursor:'pointer',width:24,height:24,borderRadius:'50%',display:'flex',alignItems:'center',justifyContent:'center',color:'var(--label-2)' }}><X size={13}/></button>
            </div>
            <div style={{ padding:'14px 16px' }}><ColumnsInner projectId={id} columns={columns} onRefresh={()=>{ loadData(); setColModal(false); }}/></div>
            <div style={{ padding:'11px 16px',borderTop:'1px solid var(--sep)',display:'flex',justifyContent:'flex-end' }}>
              <button className="btn btn-secondary btn-sm btn-pill" onClick={()=>setColModal(false)}>Tutup</button>
            </div>
          </div>
        </div>
      )}

      <IosAlert open={!!delTask} title="Hapus Task?" message={`"${delTask?.title}" akan dihapus permanen.`} onCancel={()=>setDelTask(null)} onConfirm={doDeleteTask} confirmLabel="Hapus" destructive/>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   INNER COMPONENTS (Members / Labels / Columns)
══════════════════════════════════════════════════════════════════ */
function MembersInner({ project, onRefresh }){
  const [members, setMembers] =useState(project.members||[]);
  const [allUsers,setAllUsers]=useState([]);
  const [addUid,  setAddUid]  =useState('');
  const [addRole, setAddRole] =useState('member');
  useEffect(()=>{ api.get('/users/invited').then(r=>setAllUsers(r.data||[])).catch(()=>{}); },[]);
  const memberIds=new Set(members.map(m=>m.user_id));
  const available=allUsers.filter(u=>!memberIds.has(u.id));
  const addMember=async()=>{
    if(!addUid) return;
    try {
      await api.post(`/projects/${project.id}/members`,{user_id:+addUid,project_role:addRole});
      const { data }=await api.get(`/projects/${project.id}`);
      setMembers(data.members||[]); onRefresh(); setAddUid(''); toast.success('Member ditambahkan');
    } catch(e){ toast.error(e.response?.data?.message||'Gagal'); }
  };
  const removeMember=async(userId,name)=>{
    if(!window.confirm(`Keluarkan ${name}?`)) return;
    try { await api.delete(`/projects/${project.id}/members/${userId}`); setMembers(ms=>ms.filter(m=>m.user_id!==userId)); onRefresh(); toast.success('Member dikeluarkan'); } catch{ toast.error('Gagal'); }
  };
  return(
    <div>
      <div style={{ marginBottom:8,fontSize:'.72rem',color:'var(--label-3)' }}> Semua user dapat ditambahkan sebagai member.</div>
      <div style={{ display:'flex',gap:8,marginBottom:14,flexWrap:'wrap' }}>
        <select className="form-ctrl" value={addUid} onChange={e=>setAddUid(e.target.value)} style={{ flex:2,minWidth:140 }}>
          <option value="">Pilih user…</option>
          {available.map(u=><option key={u.id} value={u.id}>{u.name} ({u.role})</option>)}
        </select>
        <select className="form-ctrl" value={addRole} onChange={e=>setAddRole(e.target.value)} style={{ flex:1,minWidth:90 }}>
          <option value="manager">Manager</option><option value="member">Member</option><option value="viewer">Viewer</option>
        </select>
        <button className="btn btn-primary btn-sm btn-pill" onClick={addMember} disabled={!addUid}><Plus size={13}/></button>
      </div>
      <div style={{ display:'flex',flexDirection:'column',gap:7 }}>
        {members.map(m=>(
          <div key={m.user_id} style={{ display:'flex',alignItems:'center',gap:9,padding:'7px 10px',background:'var(--fill-1)',borderRadius:9,border:'1px solid var(--sep)' }}>
            <Av name={m.name} size={30}/>
            <div style={{ flex:1,minWidth:0 }}>
              <div style={{ fontWeight:700,fontSize:'.8rem' }}>{m.name}</div>
              <div style={{ fontSize:'.68rem',color:'var(--label-3)' }}>{m.email} · <span style={{ color:'var(--ios-blue)' }}>{m.role}</span></div>
            </div>
            <span style={{ fontSize:'.65rem',fontWeight:700,padding:'2px 7px',borderRadius:'var(--r-full)',background:m.project_role==='manager'?'var(--fill-purple)':'var(--fill-blue)',color:m.project_role==='manager'?'var(--ios-purple)':'var(--ios-blue)' }}>{m.project_role}</span>
            <button onClick={()=>removeMember(m.user_id,m.name)} style={{ background:'none',border:'none',cursor:'pointer',color:'var(--ios-red)',padding:'3px 5px',borderRadius:5 }}><X size={13}/></button>
          </div>
        ))}
      </div>
    </div>
  );
}

function LabelsInner({ project, onRefresh }){
  const [labels,  setLabels]  =useState(project.labels||[]);
  const [newName, setNewName] =useState('');
  const [newColor,setNewColor]=useState('#34C759');
  const addLabel=async()=>{
    if(!newName.trim()) return;
    try {
      await api.post(`/projects/${project.id}/labels`,{name:newName.trim(),color:newColor});
      const { data }=await api.get(`/projects/${project.id}`);
      setLabels(data.labels||[]); onRefresh(); setNewName(''); toast.success('Label ditambahkan');
    } catch(e){ toast.error(e.response?.data?.message||'Gagal'); }
  };
  const deleteLabel=async(id)=>{
    try { await api.delete(`/projects/${project.id}/labels/${id}`); setLabels(ls=>ls.filter(l=>l.id!==id)); onRefresh(); toast.success('Label dihapus'); } catch{ toast.error('Gagal'); }
  };
  return(
    <div>
      <div style={{ display:'flex',gap:7,marginBottom:14,alignItems:'center' }}>
        <input type="color" value={newColor} onChange={e=>setNewColor(e.target.value)} style={{ width:34,height:34,border:'none',borderRadius:'50%',cursor:'pointer',padding:2 }}/>
        <input className="form-ctrl" style={{ flex:1 }} value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Nama label…" onKeyDown={e=>e.key==='Enter'&&addLabel()}/>
        <button className="btn btn-primary btn-sm btn-pill" onClick={addLabel} disabled={!newName.trim()}><Plus size={13}/></button>
      </div>
      <div style={{ display:'flex',flexDirection:'column',gap:5 }}>
        {labels.map(lb=>(
          <div key={lb.id} style={{ display:'flex',alignItems:'center',gap:9,padding:'6px 9px',background:'var(--fill-1)',borderRadius:8 }}>
            <div style={{ width:13,height:13,borderRadius:'50%',background:lb.color,flexShrink:0 }}/>
            <span style={{ flex:1,fontWeight:600,fontSize:'.8rem' }}>{lb.name}</span>
            <span style={{ padding:'1px 6px',borderRadius:'var(--r-full)',fontSize:'.63rem',fontWeight:700,background:lb.color+'22',color:lb.color }}>{lb.name}</span>
            <button onClick={()=>deleteLabel(lb.id)} style={{ background:'none',border:'none',cursor:'pointer',color:'var(--ios-red)',padding:'2px 4px' }}><X size={12}/></button>
          </div>
        ))}
        {labels.length===0&&<p style={{ textAlign:'center',color:'var(--label-3)',fontSize:'.8rem',padding:'8px 0' }}>Belum ada label</p>}
      </div>
    </div>
  );
}

function ColumnsInner({ projectId, columns, onRefresh }){
  const [newName, setNewName] =useState('');
  const [newColor,setNewColor]=useState('#8E8E93');
  const addCol=async()=>{
    if(!newName.trim()) return;
    try { await api.post(`/projects/${projectId}/columns`,{name:newName.trim(),color:newColor}); toast.success('Kolom ditambahkan'); onRefresh(); } catch(e){ toast.error(e.response?.data?.message||'Gagal'); }
  };
  const deleteCol=async(colId,taskCount)=>{
    if(taskCount>0){ toast.error('Pindahkan semua task dulu'); return; }
    if(!window.confirm('Hapus kolom ini?')) return;
    try { await api.delete(`/projects/${projectId}/columns/${colId}`); toast.success('Kolom dihapus'); onRefresh(); } catch(e){ toast.error(e.response?.data?.message||'Gagal'); }
  };
  return(
    <div>
      <div style={{ display:'flex',gap:7,marginBottom:14,alignItems:'center' }}>
        <input type="color" value={newColor} onChange={e=>setNewColor(e.target.value)} style={{ width:34,height:34,border:'none',borderRadius:'50%',cursor:'pointer',padding:2 }}/>
        <input className="form-ctrl" style={{ flex:1 }} value={newName} onChange={e=>setNewName(e.target.value)} placeholder="Nama kolom…" onKeyDown={e=>e.key==='Enter'&&addCol()}/>
        <button className="btn btn-primary btn-sm btn-pill" onClick={addCol} disabled={!newName.trim()}><Plus size={13}/></button>
      </div>
      <div style={{ display:'flex',flexDirection:'column',gap:5 }}>
        {columns.map(c=>(
          <div key={c.id} style={{ display:'flex',alignItems:'center',gap:9,padding:'7px 10px',background:'var(--fill-1)',borderRadius:8 }}>
            <div style={{ width:11,height:11,borderRadius:'50%',background:c.color,flexShrink:0 }}/>
            <span style={{ flex:1,fontWeight:600,fontSize:'.8rem' }}>{c.name}</span>
            <span style={{ fontSize:'.7rem',color:'var(--label-3)' }}>{c.tasks?.length||0} task</span>
            <button onClick={()=>deleteCol(c.id,c.tasks?.length||0)} style={{ background:'none',border:'none',cursor:'pointer',color:'var(--ios-red)',padding:'2px 4px' }}><X size={12}/></button>
          </div>
        ))}
      </div>
    </div>
  );
}