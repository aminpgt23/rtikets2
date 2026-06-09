import { useState, useEffect } from 'react';
import { X, Save, AlertCircle, Tag } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';

export default function ManageModal({ ticket, onClose, onSaved }) {
  const [executors,   setExecutors]   = useState([]);
  const [sqmpestList, setSqmpestList] = useState([]);
  const [form, setForm] = useState({
    status:        ticket.status,
    job_status:    ticket.job_status,
    executor_id:   ticket.executor_id || '',
    sqmpest:       ticket.sqmpest || '',
    estimate_time: ticket.estimate_time || '',
    notes:         ticket.notes || '',
  });
  const [busy, setBusy] = useState(false);
  const [err,  setErr]  = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/users/executors').then(r => setExecutors(r.data)).catch(() => {}),
      api.get('/settings').then(({ data }) => {
        const list = (data.sqmpest_variants||'').split(',').map(s=>s.trim()).filter(Boolean);
        setSqmpestList(list);
      }).catch(() => {}),
    ]);
  }, []);

  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const submit = async (e) => {
    e.preventDefault();
    if (form.status === 'accepted' && !form.executor_id)
      return setErr('Executor wajib dipilih untuk menerima ticket');
    setBusy(true); setErr('');
    try {
      await api.put(`/tickets/${ticket.id}`, form);
      toast.success('Ticket diperbarui!');
      onSaved();
    } catch (ex) {
      setErr(ex.response?.data?.message || 'Update gagal');
    } finally { setBusy(false); }
  };

  const tidStr = `TKT-${String(ticket.id).padStart(5,'0')}`;

  return (
    <div className="modal-backdrop" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal">
        <div className="modal-hdr">
          <div className="fcol" style={{ gap:2 }}>
            <h3>Manage Ticket</h3>
            <div className="txs t3">{tidStr} · {ticket.title?.substring(0,40)}{ticket.title?.length>40?'…':''}</div>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={onClose}><X size={16}/></button>
        </div>

        <form onSubmit={submit}>
          <div className="modal-body">
            {err && <div className="alert alert-danger"><AlertCircle size={15}/><span>{err}</span></div>}

            <div className="grid2">
              <div className="form-group">
                <label className="form-lbl">Ticket Status</label>
                <select className="form-ctrl" value={form.status} onChange={e => set('status', e.target.value)}>
                  <option value="waiting">⏳ Waiting</option>
                  <option value="accepted">✅ Accepted</option>
                  <option value="close">🔒 Closed</option>
                </select>
              </div>
              <div className="form-group">
                <label className="form-lbl">Job Status</label>
                <select className="form-ctrl" value={form.job_status} onChange={e => set('job_status', e.target.value)}>
                  <option value="pending">📋 Pending</option>
                  <option value="on_progress">🔧 In Progress</option>
                  <option value="complete">✅ Complete</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-lbl">
                Executor {form.status === 'accepted' && <span className="req">*</span>}
              </label>
              <select className="form-ctrl" value={form.executor_id}
                onChange={e => set('executor_id', e.target.value)}
                required={form.status === 'accepted'}>
                <option value="">— Pilih Executor —</option>
                {executors.map(ex => (
                  <option key={ex.id} value={ex.id}>{ex.name} ({ex.nip})</option>
                ))}
              </select>
              {form.status === 'accepted' && !form.executor_id && (
                <div className="form-hint" style={{ color:'var(--ios-orange)' }}>
                  <AlertCircle size={11}/> Wajib pilih executor untuk Accept ticket
                </div>
              )}
            </div>

            <div className="grid2">
              <div className="form-group">
                <label className="form-lbl"><Tag size={11} style={{ marginRight:4, verticalAlign:'middle' }}/>SQMPEST</label>
                {sqmpestList.length > 0 ? (
                  <select className="form-ctrl" value={form.sqmpest} onChange={e => set('sqmpest', e.target.value)}>
                    <option value="">— Pilih SQMPEST —</option>
                    {sqmpestList.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                ) : (
                  <input className="form-ctrl" placeholder="Kode SQMPEST"
                    value={form.sqmpest} onChange={e => set('sqmpest', e.target.value)}/>
                )}
                <div className="form-hint">Dikonfigurasi di Settings</div>
              </div>
              <div className="form-group">
                <label className="form-lbl">Estimasi Waktu</label>
                <input className="form-ctrl" placeholder="Cth: 2 jam, 1 hari"
                  value={form.estimate_time} onChange={e => set('estimate_time', e.target.value)}/>
              </div>
            </div>

            <div className="form-group">
              <label className="form-lbl">Catatan Admin</label>
              <textarea className="form-ctrl" rows={3} value={form.notes}
                onChange={e => set('notes', e.target.value)}
                placeholder="Catatan resolusi, instruksi untuk user…"/>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-secondary btn-pill" onClick={onClose}>Batal</button>
            <button type="submit" className="btn btn-primary btn-pill" disabled={busy}>
              {busy ? <span className="spinner spinner-sm"/> : <Save size={14}/>} Simpan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
