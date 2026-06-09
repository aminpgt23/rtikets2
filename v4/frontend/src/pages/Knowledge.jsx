import IosAlert from '../components/IosAlert';
import { useState, useEffect } from 'react';
import { BookOpen, Search, Plus, Pencil, Trash2, X, Save, AlertCircle, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { fmtDate } from '../utils/helpers';

const CATS = ['General','Network/Internet','Hardware','Software','Email/Account','Printer','CCTV/Access','Server/Database','Other'];
const EMPTY = { title:'', content:'', category:'General', tags:'' };

export default function Knowledge() {
  const { isAdmin } = useAuth();
  const [articles, setArticles] = useState([]);
  const [q,        setQ]        = useState('');
  const [catF,     setCatF]     = useState('');
  const [loading,  setLoading]  = useState(true);
  const [selected, setSelected] = useState(null);
  const [modal,    setModal]    = useState(null);
  const [form,     setForm]     = useState(EMPTY);
  const [busy,     setBusy]     = useState(false);
  const [err,      setErr]      = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  useEffect(() => { fetchData(); }, [q, catF]);

  const fetchData = async () => {
    setLoading(true);
    try { const { data } = await api.get('/kb', { params: { q, category:catF } }); setArticles(data); }
    catch {} finally { setLoading(false); }
  };

  const openCreate = () => { setForm(EMPTY); setErr(''); setModal('create'); };
  const openEdit   = (a) => { setForm({ title:a.title,content:a.content,category:a.category,tags:a.tags||'' }); setErr(''); setModal(a); };

  const submit = async (e) => {
    e.preventDefault(); setBusy(true); setErr('');
    try {
      if (modal==='create') await api.post('/kb',form);
      else await api.put(`/kb/${modal.id}`,form);
      toast.success('Tersimpan'); setModal(null); fetchData();
    } catch (ex) { setErr(ex.response?.data?.message||'Gagal'); }
    finally { setBusy(false); }
  };

  const remove = async (a) => {
    setDeleteTarget(a); return;
    // handled by IosAlert
  };

  const doDelete = async () => {
    if (!deleteTarget) return;
    try { await api.delete(`/kb/${deleteTarget.id}`); toast.success('Dihapus'); if(selected?.id===deleteTarget.id) setSelected(null); fetchData(); }
    catch { toast.error('Gagal'); }
    setDeleteTarget(null);
  };
  const set = (k,v) => setForm(f=>({...f,[k]:v}));

  const catColor = (cat) => {
    const map = {
      'Network/Internet':'var(--fill-blue)', 'Hardware':'var(--fill-orange)',
      'Software':'var(--fill-purple)', 'Email/Account':'var(--fill-teal)',
      'Printer':'var(--fill-green)', 'Server/Database':'var(--fill-red)',
    };
    return map[cat]||'var(--fill-2)';
  };

  return (
    <div>
      <div className="fb mb20">
        <div>
          <h2 style={{ fontSize:'1.25rem',fontWeight:800,letterSpacing:'-.02em' }}>Knowledge Base</h2>
          <p className="t3 tsm">Panduan & solusi IT support</p>
        </div>
        {isAdmin&&(
          <button className="btn btn-primary btn-sm btn-pill" onClick={openCreate}>
            <Plus size={14}/> Artikel Baru
          </button>
        )}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:selected?'1fr 1fr':'1fr', gap:20 }}>
        <div>
          {/* Search & filter */}
          <div className="card mb14 fade-up s1">
            <div className="card-body" style={{ padding:'12px 16px' }}>
              <div className="fc g10 fw">
                <div className="search-bar" style={{ flex:1 }}>
                  <span className="search-ico"><Search size={14}/></span>
                  <input placeholder="Cari artikel…" value={q} onChange={e=>setQ(e.target.value)}/>
                </div>
                <div className="pills">
                  <span className={`pill ${!catF?'active':''}`} onClick={()=>setCatF('')}>All</span>
                  {CATS.map(c=>(
                    <span key={c} className={`pill ${catF===c?'active':''}`} onClick={()=>setCatF(c)} style={{ fontSize:'.7rem' }}>{c}</span>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="empty"><div className="spinner"/></div>
          ) : articles.length===0 ? (
            <div className="empty">
              <div className="empty-ico"><BookOpen size={24}/></div>
              <h5>Tidak ada artikel</h5>
              {isAdmin&&<button className="btn btn-primary btn-sm mt12 btn-pill" onClick={openCreate}><Plus size={13}/> Artikel Baru</button>}
            </div>
          ) : (
            <div className="fcol g10">
              {articles.map(a=>(
                <div key={a.id} className="card ptr fade-up s1"
                  style={{ cursor:'pointer', border:`2px solid ${selected?.id===a.id?'var(--ios-blue)':'transparent'}`, transition:'border-color .15s' }}
                  onClick={()=>setSelected(selected?.id===a.id?null:a)}>
                  <div className="card-body">
                    <div className="fb mb8">
                      <div className="fc g8">
                        <span style={{ display:'inline-block',width:8,height:8,borderRadius:'50%',background:'var(--ios-blue)',flexShrink:0 }}/>
                        <span className="badge" style={{ background:catColor(a.category),color:'var(--label-2)',fontSize:'.6rem' }}>
                          {a.category}
                        </span>
                      </div>
                      {isAdmin&&(
                        <div className="fc g4" onClick={e=>e.stopPropagation()}>
                          <button className="btn btn-secondary btn-icon btn-sm" onClick={()=>openEdit(a)}><Pencil size={11}/></button>
                          <button className="btn btn-danger btn-icon btn-sm" onClick={()=>remove(a)}><Trash2 size={11}/></button>
                        </div>
                      )}
                    </div>
                    <div className="fw7 tsm mb6">{a.title}</div>
                    <div className="txs t3" style={{ display:'-webkit-box',WebkitLineClamp:2,WebkitBoxOrient:'vertical',overflow:'hidden',lineHeight:1.55 }}>
                      {a.content}
                    </div>
                    {a.tags&&(
                      <div className="fc g4 mt8 fw">
                        {a.tags.split(',').filter(Boolean).map(t=>(
                          <span key={t} className="badge badge-neutral" style={{ fontSize:'.55rem' }}><Tag size={8}/>{t.trim()}</span>
                        ))}
                      </div>
                    )}
                    <div className="txs t3 mt8">{a.author_name} · {fmtDate(a.updated_at).split(',')[0]}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Article detail pane */}
        {selected&&(
          <div className="card fade-up s1" style={{ position:'sticky',top:76,maxHeight:'calc(100vh - 100px)',overflowY:'auto' }}>
            <div className="card-hdr">
              <span style={{ flex:1,minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",fontSize:".875rem",fontWeight:700 }}>{selected.title}</span>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>setSelected(null)}><X size={15}/></button>
            </div>
            <div className="card-body">
              <div className="fc g8 mb14 fw">
                <span className="badge" style={{ background:catColor(selected.category),color:'var(--label-2)' }}>{selected.category}</span>
                {selected.tags?.split(',').filter(Boolean).map(t=>(
                  <span key={t} className="badge badge-info" style={{ fontSize:'.6rem' }}><Tag size={9}/>{t.trim()}</span>
                ))}
              </div>
              <div style={{ whiteSpace:'pre-wrap',lineHeight:1.75,fontSize:'.875rem' }}>{selected.content}</div>
              <div className="txs t3 mt16 pt12" style={{ borderTop:'1px solid var(--sep)' }}>
                ✍️ {selected.author_name} · Diperbarui {fmtDate(selected.updated_at)}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal */}
      {modal!==null&&(
        <div className="modal-backdrop" onClick={e=>e.target===e.currentTarget&&setModal(null)}>
          <div className="modal" style={{ maxWidth:620 }}>
            <div className="modal-hdr">
              <h3>{modal==='create'?'Artikel Baru':'Edit Artikel'}</h3>
              <button className="btn btn-ghost btn-icon btn-sm" onClick={()=>setModal(null)}><X size={16}/></button>
            </div>
            <form onSubmit={submit}>
              <div className="modal-body">
                {err&&<div className="alert alert-danger mb12"><AlertCircle size={14}/><span>{err}</span></div>}
                <div className="form-group">
                  <label className="form-lbl">Judul <span className="req">*</span></label>
                  <input className="form-ctrl" value={form.title} onChange={e=>set('title',e.target.value)} required/>
                </div>
                <div className="grid2">
                  <div className="form-group">
                    <label className="form-lbl">Kategori</label>
                    <select className="form-ctrl" value={form.category} onChange={e=>set('category',e.target.value)}>
                      {CATS.map(c=><option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-lbl">Tags</label>
                    <input className="form-ctrl" placeholder="email,reset,password" value={form.tags} onChange={e=>set('tags',e.target.value)}/>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-lbl">Konten <span className="req">*</span></label>
                  <textarea className="form-ctrl" rows={9} value={form.content} onChange={e=>set('content',e.target.value)} required/>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary btn-pill" onClick={()=>setModal(null)}>Batal</button>
                <button type="submit" className="btn btn-primary btn-pill" disabled={busy}>
                  {busy?<span className="spinner spinner-sm"/>:<Save size={14}/>} Simpan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
