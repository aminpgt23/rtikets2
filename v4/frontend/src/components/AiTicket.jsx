// AiTicket.jsx — Monochrome Edition
// - z-index turun ke 400 (di bawah modals standard 500)
// - Semua warna monochrome, sesuai menu Reports
// - Icon FAB: HelpCircle (Help Center)

import { useState, useRef, useEffect } from 'react';
import {
  X, Send, Bot, User, Plus, Trash2,
  Minimize2, Maximize2, Loader2, Ticket, Wrench,
  HelpCircle, AlertCircle, RefreshCw
} from 'lucide-react';

const GEMINI_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';
const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';

const BLACKLISTED_MODELS = [
  'models/gemini-2.0-flash',
  'models/gemini-2.0-flash-lite',
];

const API_BASE = 'https://amynt.my.id/api';
const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
});

async function apiFetch(path) {
  try {
    const r = await fetch(API_BASE + path, { headers: authHeader() });
    if (!r.ok) return null;
    return r.json();
  } catch { return null; }
}

const th = () => {
  const dark = document.documentElement.getAttribute('data-theme') === 'dark';
  return {
    dark,
    surface:   dark ? '#18181d' : '#ffffff',
    bg:        dark ? '#0f0f11' : '#f4f4f7',
    border:    dark ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)',
    text:      dark ? 'rgba(255,255,255,0.92)' : 'rgba(0,0,0,0.88)',
    textSub:   dark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.42)',
    input:     dark ? '#1e1e26' : '#f0f0f5',
    inpBorder: dark ? 'rgba(255,255,255,0.1)'  : 'rgba(0,0,0,0.12)',
    userBub:   dark ? '#303038' : '#e4e4eb',
    aiBub:     dark ? '#26262f' : '#ececf3',
    pill:      dark ? 'rgba(255,255,255,0.06)'  : 'rgba(0,0,0,0.05)',
    pillB:     dark ? 'rgba(255,255,255,0.1)'   : 'rgba(0,0,0,0.09)',
    accent:    dark ? 'rgba(255,255,255,0.82)' : 'rgba(0,0,0,0.78)',
    accentBg:  dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)',
  };
};

const QUICK = [
  { icon: Ticket,      label: 'Status tiket saya',    msg: 'Bagaimana status tiket saya yang terbaru?' },
  { icon: Wrench,      label: 'Cek SLA Maintenance',  msg: 'Ada jadwal maintenance yang terlewat atau perlu perhatian?' },
  { icon: AlertCircle, label: 'Tiket SLA breach',     msg: 'Apakah ada tiket yang sudah melewati batas SLA?' },
  { icon: Plus,        label: 'Buat tiket baru',      msg: 'Saya ingin membuat tiket baru. Bantu saya mengisi detailnya.' },
];

// Ekstrak ringkasan statistik user saat ini dari user_stats
const extractCurrentUserStats = (ctx) => {
  if (!ctx?.systemData?.user_stats?.length || !ctx?.user) return '';
  const uid = ctx.user.id;
  const me = ctx.systemData.user_stats.find(u => u.id === uid) ||
              ctx.systemData.user_stats[0];
  if (!me) return '';
  return `
STATISTIK USER "${me.name}" (ID:${me.id}, Role:${me.role}) — DATA LANGSUNG DARI DATABASE:
• Total tiket PERNAH DIBUAT (seumur hidup)   : ${me.total_tickets_created ?? 'N/A'}
• Total tiket PERNAH DIKERJAKAN (seumur hidup): ${me.total_tickets_executed ?? 'N/A'}
• Tiket dibuat BULAN INI                     : ${me.tickets_created_this_month ?? 'N/A'}
• Tiket dikerjakan BULAN INI                 : ${me.tickets_executed_this_month ?? 'N/A'}
• Tiket dibuat masih OPEN                    : ${me.open_tickets_created ?? 'N/A'}
• Tiket dikerjakan masih OPEN                : ${me.open_tickets_executed ?? 'N/A'}
• Total Daily Jobs                           : ${me.total_daily_jobs ?? 'N/A'}
• Total Maintenance Records                  : ${me.total_maintenance ?? 'N/A'}
⚠️ GUNAKAN DATA DI ATAS — BUKAN dari menghitung array tickets yang hanya berisi 50 data terbaru!`;
};

const buildSystemPrompt = (ctx, searchResults = null) => {
  const userInfo = ctx.user
    ? `USER SAAT INI: ${ctx.user.name} (ID: ${ctx.user.id}, Role: ${ctx.user.role})`
    : 'USER SAAT INI: Tidak diketahui';

  const statsSection = extractCurrentUserStats(ctx);

  const searchSection = searchResults
    ? `\nHASIL PENCARIAN SPESIFIK (gunakan ini untuk menjawab pertanyaan user):\n${JSON.stringify(searchResults, null, 2)}`
    : '';

  return `Kamu adalah AiTicket, asisten AI PINTAR untuk sistem IT Helpdesk & Maintenance internal.

${userInfo}
${statsSection}

DATA KONTEKS LENGKAP (50 data terbaru per kategori, difilter berdasarkan role):
${JSON.stringify(ctx.systemData || {}, null, 2)}
${searchSection}

PERAN & ATURAN WAJIB:
1. DATA STATISTIK USER: Untuk pertanyaan "berapa banyak tiket yang pernah saya buat/kerjakan", "total tiket saya", dsb — SELALU gunakan angka dari bagian STATISTIK USER di atas (atau dari field \`total_tickets_created\`/\`total_tickets_executed\` di \`user_stats\`). JANGAN hitung dari array \`tickets\` karena itu hanya 50 data terbaru!
2. DATA TIDAK KOSONG: JANGAN PERNAH bilang "data konteks kosong" atau "tidak ada data" jika \`user_stats\` sudah ada. Jika array \`tickets\` kosong, itu berarti tidak ada tiket aktif terbaru — bukan berarti user belum pernah buat tiket.
3. TIKET OPEN GLOBAL: Jika ditanya tiket yang belum selesai secara sistem, hitung dari \`system_stats\`: waiting_tickets + accepted_tickets.
4. TIKET BULAN INI: Gunakan \`tickets_created_this_month\` atau \`tickets_executed_this_month\` dari \`user_stats\`.
5. PENCARIAN SPESIFIK: Jika ada HASIL PENCARIAN, prioritaskan untuk menjawab pertanyaan detail.
6. DETAIL LENGKAP: Jika user tanya project/tiket tertentu, sebutkan: nama, deskripsi, status, prioritas, deadline, anggota, dan task di dalamnya.
7. DATA TIDAK ADA: Baru katakan tidak ada data jika memang tidak ada di konteks maupun hasil pencarian.
8. PRIVASI: Tolak jika user minta nomor telepon/WA yang tidak ada di data.
9. BAHASA: Gunakan Bahasa Indonesia yang ramah, profesional, informatif dengan emoji yang sesuai.
10. BUAT TIKET: Akhiri dengan format JSON:
\`\`\`json
{"action":"create_ticket","title":"...","description":"...","category":"...","priority":"low|medium|high"}
\`\`\``;
};

// Deteksi apakah pesan butuh pencarian spesifik
const SEARCH_KEYWORDS = [
  'cari', 'temukan', 'detail', 'spesifik', 'nama', 'project', 'proyek',
  'mesin', 'jadwal', 'record', 'maintenance', 'daily job', 'tiket no',
  'request id', '#', 'REQ-', 'apa itu', 'tentang'
];

function needsSearch(msg) {
  const lower = msg.toLowerCase();
  return SEARCH_KEYWORDS.some(kw => lower.includes(kw.toLowerCase()));
}

// Jalankan pencarian ke backend hanya jika diperlukan
async function smartSearch(msg) {
  if (!needsSearch(msg)) return null;
  try {
    const q = encodeURIComponent(msg.slice(0, 100));
    const r = await fetch(`${API_BASE}/ai/search?q=${q}&type=all`, { headers: authHeader() });
    if (!r.ok) return null;
    const data = await r.json();
    const hasResults = Object.values(data.results || {}).some(arr => arr?.length > 0);
    return hasResults ? data.results : null;
  } catch { return null; }
}

function parseAction(text) {
  const m = text.match(/```json\s*([\s\S]*?)```/);
  if (!m) return null;
  try { return JSON.parse(m[1]); } catch { return null; }
}

function RenderText({ text }) {
  return (
    <div style={{ fontSize: 13, lineHeight: 1.65, whiteSpace: 'pre-wrap', wordBreak: 'break-word' }}>
      {text.split('\n').map((line, i, arr) => {
        const html = line.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
        return (
          <span key={i} dangerouslySetInnerHTML={{ __html: html + (i < arr.length - 1 ? '<br/>' : '') }} />
        );
      })}
    </div>
  );
}

function Bubble({ msg, onAction }) {
  const t = th();
  const isUser = msg.role === 'user';
  const action = !isUser ? parseAction(msg.content) : null;
  const display = msg.content.replace(/```json[\s\S]*?```/g, '').trim();

  return (
    <div style={{ display: 'flex', gap: 8, justifyContent: isUser ? 'flex-end' : 'flex-start', marginBottom: 10 }}>
      {!isUser && (
        <div style={{ width: 26, height: 26, borderRadius: 7, flexShrink:0, marginTop:2, background: t.accentBg, border: `1px solid ${t.border}`, display:'flex',alignItems:'center',justifyContent:'center' }}>
          <Bot size={13} color={t.accent} />
        </div>
      )}
      <div style={{ maxWidth:'82%', display:'flex', flexDirection:'column', gap:5 }}>
        <div style={{ background: isUser ? t.userBub : t.aiBub, color: t.text, borderRadius: isUser ? '12px 12px 3px 12px' : '12px 12px 12px 3px', padding: '9px 12px', boxShadow:'0 1px 3px rgba(0,0,0,.07)' }}>
          {msg.loading ? (
            <span style={{ display:'inline-flex', gap:4, alignItems:'center' }}>
              <Loader2 size={13} style={{ animation:'spin 1s linear infinite' }} />
              <span style={{ fontSize:12, color: t.textSub }}>Sedang berpikir…</span>
            </span>
          ) : (
            <RenderText text={display || '…'} />
          )}
        </div>
        {action?.action === 'create_ticket' && (
          <div style={{ background:t.surface, border:`1px solid ${t.border}`, borderRadius:10, padding:'10px 13px' }}>
            <div style={{ fontSize:11, fontWeight:700, color:t.accent, marginBottom:7, display:'flex', alignItems:'center', gap:5 }}>
              <Ticket size={11} /> Tiket siap dibuat
            </div>
            {[['Judul', action.title], ['Kategori', action.category], ['Prioritas', action.priority]].filter(([,v])=>v).map(([k,v])=>(
              <div key={k} style={{ fontSize:12, marginBottom:3 }}>
                <span style={{ color:t.textSub }}>{k}: </span><b style={{ color:t.text }}>{v}</b>
              </div>
            ))}
            {action.description && (
              <div style={{ fontSize:11, color:t.textSub, marginTop:4, fontStyle:'italic', lineHeight:1.4 }}>
                {action.description.slice(0,120)}{action.description.length>120?'…':''}
              </div>
            )}
            <button onClick={()=>onAction(action)} style={{ marginTop:8, width:'100%', background:t.accent, color: t.dark ? '#000' : '#fff', border:'none', borderRadius:7, padding:'7px 0', fontSize:12, fontWeight:700, cursor:'pointer', display:'flex',alignItems:'center',justifyContent:'center',gap:5 }}>
              <Plus size={12} /> Submit Tiket Ini
            </button>
          </div>
        )}
        <span style={{ fontSize:10, color:t.textSub, alignSelf: isUser ? 'flex-end' : 'flex-start' }}>
          {new Date(msg.ts).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}
        </span>
      </div>
      {isUser && (
        <div style={{ width:26, height:26, borderRadius:7, flexShrink:0, marginTop:2, background:t.pill, border:`1px solid ${t.pillB}`, display:'flex',alignItems:'center',justifyContent:'center' }}>
          <User size={13} color={t.textSub} />
        </div>
      )}
    </div>
  );
}

export default function AiTicket() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [context, setContext] = useState(null);
  const [ctxLoad, setCtxLoad] = useState(false);
  const [unread, setUnread] = useState(0);
  const [activeModel, setActiveModel] = useState(null);
  const [modelLoading, setModelLoading] = useState(false);
  const [modelError, setModelError] = useState(null);
  const [dataStatus, setDataStatus] = useState('');

  const endRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(()=>{ endRef.current?.scrollIntoView({behavior:'smooth'}); },[messages]);

  useEffect(()=>{
    if (!open) return;
    setUnread(0);
    if (!context) loadFullContext();
    if (!activeModel) detectModels();
    setTimeout(()=>inputRef.current?.focus(),120);
  },[open]);

  useEffect(()=>{
    if (!open && messages[messages.length-1]?.role==='assistant') setUnread(u=>u+1);
  },[messages.length]);

  const detectModels = async () => {
    if (!GEMINI_KEY) { setModelError('API key tidak ditemukan'); return; }
    setModelLoading(true);
    setModelError(null);
    try {
      const res = await fetch(`${GEMINI_BASE}/models?key=${GEMINI_KEY}`);
      if (!res.ok) throw new Error('Gagal ambil model');
      const data = await res.json();
      const supported = (data.models||[])
        .filter(m=>m.supportedGenerationMethods?.includes('generateContent'))
        .map(m=>m.name)
        .filter(name=>!BLACKLISTED_MODELS.includes(name));
      const preferred = ['models/gemini-1.5-flash-8b','models/gemini-pro','models/gemini-1.5-flash','models/gemini-1.0-pro'];
      const best = preferred.find(p=>supported.includes(p)) || supported[0];
      if (best) {
        setActiveModel(best);
        if (best.includes('gemini-2.0')) {
          const fallback = supported.find(m=>m.includes('gemini-1.5')) || supported.find(m=>m.includes('gemini-pro'));
          if (fallback) setActiveModel(fallback);
        }
      } else {
        setModelError('Tidak ada model yang bisa digunakan');
      }
    } catch (e) {
      setModelError('Gagal deteksi model');
    } finally {
      setModelLoading(false);
    }
  };

  const loadFullContext = async () => {
    setCtxLoad(true);
    setDataStatus('Mengambil data konteks...');
    try {
      const aiData = await apiFetch('/ai/context');
      if (!aiData || !aiData.user) throw new Error('Data tidak lengkap');

      const user = aiData.user;
      setContext({ user, systemData: aiData.data });
      setDataStatus('✅ Data lengkap & terfilter');

      if (messages.length===0) {
        setMessages([{
          role:'assistant',
          content:`Halo${user?', '+user.name.split(' ')[0]:''}! Saya **AiTicket** 👋\n\nSaya sudah membaca data konteks Anda (Role: ${user.role}).\nSaya siap membantu seputar:\n• 📋 Tiket & Daily Jobs Anda\n• 🔧 Maintenance & Projects\n• ✏️ Membuat tiket baru\n\nAda yang bisa saya bantu?`,
          ts: Date.now(),
        }]);
      }
    } catch (e) {
      console.error('[AiTicket] context error', e);
      setDataStatus('❌ Gagal memuat data');
    } finally {
      setCtxLoad(false);
    }
  };

  const send = async (text = input) => {
    const msg = text.trim();
    if (!msg || loading || !activeModel) return;

    // Jika konteks belum siap, tunggu dulu
    if (ctxLoad) {
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: '⏳ Sedang memuat data konteks, harap tunggu sebentar lalu kirim ulang pesan Anda.',
        ts: Date.now(),
      }]);
      return;
    }

    setInput('');

    const userMsg  = { role:'user',      content:msg,  ts:Date.now() };
    const thinkMsg = { role:'assistant', content:'',   loading:true,  ts:Date.now() };
    setMessages(prev => [...prev, userMsg, thinkMsg]);
    setLoading(true);

    try {
      // Jalankan pencarian hanya untuk pesan yang relevan
      const searchResults = await smartSearch(msg);

      // Bangun prompt dengan konteks lengkap + statistik user yang sudah diekstrak
      const ctx = context || {};
      const promptText = buildSystemPrompt(ctx, searchResults)
        + '\n\n---\nUser bertanya: ' + msg
        + '\nJawab AiTicket (dalam Bahasa Indonesia, lengkap dan akurat berdasarkan data di atas):';

      const payload = {
        contents: [{ role:'user', parts:[{ text:promptText }] }],
        generationConfig: { temperature:0.5, maxOutputTokens: 2500 },
        safetySettings: [
          { category:'HARM_CATEGORY_HARASSMENT',        threshold:'BLOCK_NONE' },
          { category:'HARM_CATEGORY_HATE_SPEECH',       threshold:'BLOCK_NONE' },
          { category:'HARM_CATEGORY_SEXUALLY_EXPLICIT', threshold:'BLOCK_NONE' },
          { category:'HARM_CATEGORY_DANGEROUS_CONTENT', threshold:'BLOCK_NONE' },
        ],
      };

      const modelsToTry = [activeModel, 'models/gemini-1.5-flash-8b', 'models/gemini-pro'];
      for (const modelPath of [...new Set(modelsToTry)]) {
        try {
          const url = `${GEMINI_BASE}/${modelPath}:generateContent?key=${GEMINI_KEY}`;
          const res = await fetch(url, {
            method:'POST',
            headers:{ 'Content-Type':'application/json' },
            body: JSON.stringify(payload),
          });

          if (res.status === 404) continue;
          if (res.status === 429 || res.status === 503) {
            await new Promise(r => setTimeout(r, 2000));
            continue;
          }

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData?.error?.message || `Error ${res.status}`);
          }

          const data = await res.json();
          const aiText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (aiText) {
            setMessages(prev => [
              ...prev.filter(m => !m.loading),
              { role:'assistant', content:aiText, ts:Date.now() },
            ]);
            return;
          }
          throw new Error('Respons kosong dari model AI');
        } catch (err) {
          if (![429, 503, 404].includes(err.status)) throw err;
        }
      }

      throw new Error('Semua model Gemini sedang sibuk. Silakan coba lagi nanti.');
    } catch (e) {
      setMessages(prev => [
        ...prev.filter(m => !m.loading),
        { role:'assistant', content:`⚠️ ${e.message}`, ts:Date.now(), error:true },
      ]);
    } finally {
      setLoading(false);
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  };

  const handleAction = async (action) => {
    if (action.action !== 'create_ticket') return;
    try {
      const fd = new FormData();
      fd.append('title', action.title||'');
      fd.append('description', action.description||'');
      fd.append('category', action.category||'Other');
      fd.append('priority', action.priority||'medium');
      const r = await fetch(`${API_BASE}/tickets`, { method:'POST', headers: authHeader(), body: fd });
      const d = await r.json();
      if (!r.ok) throw new Error(d.message);
      setMessages(prev=>[...prev, {
        role:'assistant',
        content: `✅ Tiket berhasil dibuat!\n\n**${action.title}**\nSilakan cek di menu Tickets.`,
        ts: Date.now(),
      }]);
    } catch (e) {
      setMessages(prev=>[...prev, {
        role:'assistant',
        content: `❌ Gagal buat tiket: ${e.message}`,
        ts: Date.now(),
      }]);
    }
  };

  const t = th();

  // ─── FAB BUTTON (Help Center icon, monochrome) ───
  if (!open) {
    return (
      <button onClick={()=>setOpen(true)} title="Help Center — AI Assistant"
        style={{
          position:'fixed', bottom:24, right:24, zIndex:400,
          width:52, height:52, borderRadius:14,
          background: t.dark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
          border:`1px solid ${t.border}`,
          cursor:'pointer',
          boxShadow:'0 4px 18px rgba(0,0,0,0.12)',
          display:'flex', alignItems:'center', justifyContent:'center',
          transition:'transform .2s, box-shadow .2s',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
        }}
        onMouseEnter={e=>{ e.currentTarget.style.transform='scale(1.07)'; e.currentTarget.style.boxShadow='0 6px 24px rgba(0,0,0,0.2)'; }}
        onMouseLeave={e=>{ e.currentTarget.style.transform='scale(1)'; e.currentTarget.style.boxShadow='0 4px 18px rgba(0,0,0,0.12)'; }}
      >
        <HelpCircle size={24} color={t.accent} />
        {unread>0 && (
          <span style={{ position:'absolute', top:-4, right:-4, minWidth:18, height:18, background:'var(--ios-red)', color:'#fff', borderRadius:9, fontSize:10, fontWeight:800, display:'flex', alignItems:'center', justifyContent:'center', border:`2px solid ${t.surface}`, padding:'0 3px' }}>
            {unread>9?'9+':unread}
          </span>
        )}
      </button>
    );
  }

  // ─── CHAT WINDOW (monochrome, z-index 400) ───
  return (
    <>
      <style>{`
        @keyframes spin { to { transform:rotate(360deg); } }
        .ait-input:focus  { border-color:${t.accent} !important; }
        .ait-qbtn:hover   { border-color:${t.accent} !important; background:${t.accentBg} !important; }
        .ait-msgs::-webkit-scrollbar { width:4px; }
        .ait-msgs::-webkit-scrollbar-thumb { background:rgba(128,128,128,0.3); border-radius:4px; }
      `}</style>

      <div style={{
        position:'fixed', bottom:16, right:16, zIndex:400,
        width:370, maxWidth:'calc(100vw - 24px)',
        height: minimized ? 'auto' : 520,
        maxHeight:'calc(100vh - 32px)',
        background:t.surface, borderRadius:16,
        border:`1px solid ${t.border}`,
        boxShadow:'0 20px 60px rgba(0,0,0,0.18)',
        display:'flex', flexDirection:'column', overflow:'hidden',
      }}>
        {/* Header — monochrome */}
        <div style={{ background: t.dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)', padding:'11px 14px', display:'flex', alignItems:'center', gap:9, flexShrink:0, borderBottom:`1px solid ${t.border}` }}>
          <div style={{ width:30, height:30, borderRadius:8, background: t.accentBg, border:`1px solid ${t.border}`, display:'flex', alignItems:'center', justifyContent:'center', overflow:'hidden' }}>
            <HelpCircle size={16} color={t.accent} />
          </div>
          <div style={{ flex:1 }}>
            <div style={{ color:t.text, fontWeight:800, fontSize:13 }}>Help Center</div>
            <div style={{ color:t.textSub, fontSize:10, marginTop:1 }}>
              {modelLoading ? 'Mendeteksi model…' : modelError ? `⚠️ ${modelError}` : activeModel ? `● ${activeModel.split('/').pop()}` : '○ Tidak ada model'}
            </div>
          </div>
          {[
            { Icon: RefreshCw, title: 'Deteksi ulang model', fn: detectModels },
            { Icon: Trash2,    title: 'Hapus percakapan',    fn: ()=>{ setMessages([]); loadFullContext(); } },
            { Icon: minimized ? Maximize2 : Minimize2, title: 'Minimize', fn: ()=>setMinimized(m=>!m) },
            { Icon: X,         title: 'Tutup',               fn: ()=>setOpen(false) },
          ].map(({ Icon, title, fn })=>(
            <button key={title} onClick={fn} title={title}
              style={{ background: t.accentBg, border:`1px solid ${t.border}`, borderRadius:7, width:27, height:27, cursor:'pointer', color:t.accent, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
              <Icon size={13} />
            </button>
          ))}
        </div>

        {!minimized && (
          <>
            <div className="ait-msgs" style={{ flex:1, overflowY:'auto', padding:'12px 12px 4px', minHeight:0 }}>
              {messages.length<=1 && (
                <div style={{ marginBottom:10 }}>
                  <div style={{ fontSize:10, fontWeight:700, color:t.textSub, textTransform:'uppercase', letterSpacing:'.6px', marginBottom:7 }}>Coba tanyakan</div>
                  <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:5 }}>
                    {QUICK.map(({ icon:Ic, label, msg })=>(
                      <button key={label} className="ait-qbtn" onClick={()=>send(msg)} disabled={!activeModel}
                        style={{ background:t.bg, border:`1px solid ${t.border}`, borderRadius:8, padding:'7px 9px', cursor: activeModel?'pointer':'not-allowed', textAlign:'left', display:'flex', alignItems:'flex-start', gap:7, transition:'border-color .15s, background .15s' }}>
                        <Ic size={11} color={t.accent} style={{ flexShrink:0, marginTop:1 }} />
                        <span style={{ fontSize:11, color:t.text, fontWeight:500, lineHeight:1.35 }}>{label}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((m,i)=><Bubble key={i} msg={m} onAction={handleAction} />)}
              <div ref={endRef} />
            </div>

            <div style={{ flexShrink:0, padding:'8px 11px 10px', borderTop:`1px solid ${t.border}` }}>
              <div style={{ display:'flex', gap:7, alignItems:'flex-end' }}>
                <textarea
                  ref={inputRef}
                  className="ait-input"
                  value={input}
                  onChange={e=>setInput(e.target.value)}
                  onKeyDown={e=>{ if(e.key==='Enter' && !e.shiftKey){ e.preventDefault(); send(); } }}
                  placeholder={activeModel?'Ketik pesan… (Enter kirim)':'Model belum siap…'}
                  rows={1}
                  disabled={!activeModel}
                  style={{ flex:1, background:t.input, border:`1.5px solid ${t.inpBorder}`, borderRadius:9, padding:'8px 11px', fontSize:13, color:t.text, resize:'none', maxHeight:90, lineHeight:1.5, fontFamily:'inherit', overflow:'auto', transition:'border-color .15s', opacity: activeModel?1:0.5 }}
                  onInput={e=>{ e.target.style.height='auto'; e.target.style.height=Math.min(e.target.scrollHeight,90)+'px'; }}
                />
                <button onClick={()=>send()} disabled={!input.trim() || loading || !activeModel}
                  style={{
                    background: input.trim() && !loading && activeModel ? t.accent : t.pill,
                    border:`1px solid ${t.border}`, borderRadius:9, width:36, height:36, flexShrink:0,
                    cursor: input.trim() && !loading && activeModel ? 'pointer' : 'not-allowed',
                    display:'flex', alignItems:'center', justifyContent:'center', transition:'background .15s',
                  }}>
                  {loading
                    ? <Loader2 size={15} color={t.textSub} style={{ animation:'spin 1s linear infinite' }} />
                    : <Send size={15} color={input.trim() && activeModel ? (t.dark ? '#000' : '#fff') : t.textSub} />
                  }
                </button>
              </div>
              <div style={{ fontSize:10, color:t.textSub, marginTop:5, textAlign:'center' }}>
                {activeModel ? `Model: ${activeModel}` : 'Klik ⟳ untuk deteksi model'}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}