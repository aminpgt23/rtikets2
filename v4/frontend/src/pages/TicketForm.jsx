import { useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Send, UploadCloud, Info, CheckCircle, Clock, Loader, X, MapPin, Monitor, Phone } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';

export default function TicketForm() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const fileRef  = useRef();

  const [categories, setCategories] = useState(['Network/Internet','Hardware','Software','Email/Account','Printer','CCTV/Access','Server/Database','Phone/VoIP','Other']);
  const [form, setForm] = useState({
    title:'', description:'', category:'', priority:'medium',
    no_wa_user: user?.no_wa || '', lokasi:'', device:'', ticket_date: new Date().toISOString().slice(0, 10),
  });
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err,  setErr]  = useState('');

  useEffect(() => {
    api.get('/settings').then(({ data }) => {
      const cats = (data.category_variants||'').split(',').map(s=>s.trim()).filter(Boolean);
      if (cats.length) setCategories(cats);
    }).catch(() => {});
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (!form.title || !form.description || !form.category) return setErr('Judul, deskripsi, dan kategori wajib diisi');
    setBusy(true); setErr('');
    try {
      const fd = new FormData();
      Object.entries(form).forEach(([k,v]) => fd.append(k, v));
      if (file) fd.append('attachment', file);
      fd.append('ticket_date', form.ticket_date);
      
      // 🔹 If the logged-in user is executor OR admin, auto‑assign and close the ticket
      if (user?.role === 'executor' || user?.role === 'admin') {
        fd.append('executor_id', user.id);
        fd.append('job_status', 'complete');
        fd.append('status', 'close');
      }

      const { data } = await api.post('/tickets', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      const msg = (user?.role === 'executor' || user?.role === 'admin')
        ? `Ticket ${data.ticket_id} berhasil dibuat dan langsung ditutup!`
        : `Ticket ${data.ticket_id} berhasil dibuat!`;
      toast.success(msg);
      navigate(`/tickets/${data.id}`);
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Gagal membuat ticket');
    } finally { setBusy(false); }
  };

  return (
    <div>
      <div className="fc g10 mb20">
        <Link to="/" className="btn btn-secondary btn-icon btn-sm"><ArrowLeft size={14}/></Link>
        <div>
          <h2 style={{ fontSize:'1.25rem', fontWeight:800, letterSpacing:'-.02em' }}>New Ticket</h2>
          <p className="t3 tsm">Submit IT support request</p>
        </div>
      </div>

      <div style={{ maxWidth:700 }}>
        {err && <div className="alert alert-danger fade-up s1"><Info size={15}/><span>{err}</span></div>}

        <div className="card fade-up s2">
          <div className="card-hdr">
            <span className="card-title">Informasi Ticket</span>
            <span className="badge badge-waiting"><Clock size={10}/> Draft</span>
          </div>
          <div className="card-body">
            <form onSubmit={submit}>
              <div className="form-group">
                <label className="form-lbl">Judul Masalah <span className="req">*</span></label>
                <input className="form-ctrl" placeholder="Deskripsi singkat masalah Anda"
                  value={form.title} onChange={e => set('title', e.target.value)} maxLength={200} required/>
              </div>
              <div className="grid2">
                <div className="form-group">
                  <label className="form-lbl">Kategori <span className="req">*</span></label>
                  <select className="form-ctrl" value={form.category} onChange={e => set('category', e.target.value)} required>
                    <option value="">— Pilih Kategori —</option>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-lbl">Prioritas <span className="req">*</span></label>
                  <select className="form-ctrl" value={form.priority} onChange={e => set('priority', e.target.value)}>
                    <option value="low">🟢 Low</option>
                    <option value="medium">🟡 Medium</option>
                    <option value="high">🔴 High</option>
                  </select>
                </div>
              </div>
              <div className="grid2">
                <div className="form-group">
                  <label className="form-lbl">Lokasi</label>
                  <div className="inp-ico">
                    <span className="ico-l"><MapPin size={14}/></span>
                    <input className="form-ctrl" placeholder="Lantai 3, Ruang Finance…"
                      value={form.lokasi} onChange={e => set('lokasi', e.target.value)}/>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-lbl">Perangkat / Aset</label>
                  <div className="inp-ico">
                    <span className="ico-l"><Monitor size={14}/></span>
                    <input className="form-ctrl" placeholder="PC-IT-00234, Printer HP…"
                      value={form.device} onChange={e => set('device', e.target.value)}/>
                  </div>
                </div>
              </div>
              <div className="form-group">
                <label className="form-lbl">Tanggal Tiket</label>
                <input
                  type="date"
                  className="form-ctrl"
                  value={form.ticket_date}
                  onChange={e => set('ticket_date', e.target.value)}
                />
                <div className="form-hint">Gunakan untuk menyesuaikan tanggal pembuatan tiket (default hari ini)</div>
              </div>
              <div className="form-group">
                <label className="form-lbl">No. WhatsApp <span className="t3 fw5">(untuk notifikasi)</span></label>
                <div className="inp-ico">
                  <span className="ico-l"><Phone size={14}/></span>
                  <input className="form-ctrl" placeholder="62812xxxx" type="tel"
                    value={form.no_wa_user} onChange={e => set('no_wa_user', e.target.value)}/>
                </div>
                <div className="form-hint"><Info size={11}/> Admin dapat menghubungi Anda via WhatsApp</div>
              </div>
              <div className="form-group">
                <label className="form-lbl">Deskripsi Masalah <span className="req">*</span></label>
                <textarea className="form-ctrl" rows={5}
                  placeholder="Jelaskan masalah secara detail: kapan terjadi, apa yang sudah dicoba, pesan error, dsb."
                  value={form.description} onChange={e => set('description', e.target.value)} maxLength={5000} required/>
                <div className="form-hint"><Info size={11}/> Semakin detail, semakin cepat diselesaikan</div>
              </div>
              <div className="form-group">
                <label className="form-lbl">Lampiran (opsional)</label>
                {file ? (
                  <div className="fc g8" style={{ padding:'10px 14px', background:'var(--fill-blue)', borderRadius:10, border:'1px solid rgba(0,122,255,.2)' }}>
                    <span className="tsm fw6 trunc" style={{ flex:1, color:'var(--ios-blue)' }}>{file.name}</span>
                    <button type="button" className="btn btn-ghost btn-icon btn-sm" onClick={() => setFile(null)}><X size={13}/></button>
                  </div>
                ) : (
                  <label className="file-drop" onClick={() => fileRef.current?.click()}>
                    <UploadCloud size={28}/>
                    <div className="fw6 tsm mt8">Drop file atau klik browse</div>
                    <div className="t3 txs mt4">PNG, JPG, PDF, DOC, ZIP · maks 10MB</div>
                    <input type="file" ref={fileRef} style={{ display:'none' }}
                      accept=".jpg,.jpeg,.png,.gif,.pdf,.doc,.docx,.xlsx,.zip,.rar,.txt"
                      onChange={e => setFile(e.target.files?.[0] || null)}/>
                  </label>
                )}
              </div>
              <div className="divider"/>
              <div className="fe g10">
                <Link to="/" className="btn btn-secondary btn-pill"><X size={14}/> Batal</Link>
                <button type="submit" className="btn btn-primary btn-lg btn-pill" disabled={busy}>
                  {busy ? <><span className="spinner spinner-sm"/> Mengirim…</> : <><Send size={14}/> Submit Ticket</>}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="card mt16 fade-up s3">
          <div className="card-hdr"><span className="card-title">Apa yang terjadi selanjutnya?</span></div>
          <div className="card-body fcol g14">
            {[[Clock,'1','Submitted','Ticket masuk antrian, admin diberitahu.'],
              [CheckCircle,'2','Accepted','Admin meninjau dan menugaskan executor.'],
              [Loader,'3','In Progress','Executor mengerjakan masalah Anda.'],
              [CheckCircle,'4','Resolved','Masalah selesai, Anda mendapat notifikasi.']
            ].map(([Icon,n,label,desc]) => (
              <div key={n} className="fc g10">
                <div style={{ width:34,height:34,borderRadius:'50%',background:'var(--fill-blue)',color:'var(--ios-blue)',display:'flex',alignItems:'center',justifyContent:'center',fontWeight:800,fontSize:'.8125rem',flexShrink:0 }}>{n}</div>
                <div>
                  <div className="fw6 tsm fc g6"><Icon size={13}/> {label}</div>
                  <div className="t3 txs">{desc}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}