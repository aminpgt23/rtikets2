import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft, Settings2, Download, Send, Check, CheckCircle,
  Clock, FileText, AlignLeft, Paperclip, UserCheck,
  Trash2, MessageCircle, MapPin, Monitor
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { tid, ago, fmtDate, initials, statusBadge, jobBadge } from '../utils/helpers';
import ManageModal from '../components/ManageModal';
import IosAlert from '../components/IosAlert';
import PriorityIcon from '../components/PriorityIcon';

const WaIcon = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: 14, height: 14 }}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

const StepBar = ({ steps, current }) => (
  <div className="steps">
    {steps.map(([label, Icon], i) => (
      <div key={label} className={`step ${i < current ? 'done' : i === current ? 'active' : ''}`}>
        <div className="step-circle">
          {i < current ? <Check size={13} /> : <Icon size={13} />}
        </div>
        <span>{label}</span>
        <div className="step-line" />
      </div>
    ))}
  </div>
);

export default function TicketDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAdmin, isExecutor, user } = useAuth();

  const [ticket,      setTicket]      = useState(null);
  const [loading,     setLoading]     = useState(true);
  const [comment,     setComment]     = useState('');
  const [sending,     setSending]     = useState(false);
  const [manageOpen,  setManageOpen]  = useState(false);
  const [deleteAlert, setDeleteAlert] = useState(false);

  useEffect(() => { fetchTicket(); }, [id]);

  const fetchTicket = async () => {
    setLoading(true);
    try {
      const { data } = await api.get(`/tickets/${id}`);
      setTicket(data);
    } catch {
      toast.error('Ticket tidak ditemukan');
      navigate('/tickets');
    } finally {
      setLoading(false);
    }
  };

  const submitComment = async (e) => {
    e.preventDefault();
    if (!comment.trim()) return;
    setSending(true);
    try {
      await api.post(`/tickets/${id}/comment`, { message: comment });
      setComment('');
      await fetchTicket();
      toast.success('Komentar ditambahkan');
    } catch (ex) {
      toast.error(ex.response?.data?.message || 'Gagal');
    } finally {
      setSending(false);
    }
  };

  const quickStatus = async (status, job_status) => {
    if (status === 'accepted' && !ticket.executor_id) {
      toast.error('Assign executor dulu via Manage');
      setManageOpen(true);
      return;
    }
    try {
      await api.put(`/tickets/${id}`, {
        status,
        job_status: job_status || ticket.job_status,
        executor_id: ticket.executor_id,
      });
      toast.success('Status diperbarui');
      fetchTicket();
    } catch (ex) {
      toast.error(ex.response?.data?.message || 'Gagal');
    }
  };

  const deleteTicket = async () => {
    try {
      await api.delete(`/tickets/${id}`);
      toast.success('Ticket dihapus');
      navigate('/tickets');
    } catch {
      toast.error('Hapus gagal');
    }
  };

  if (loading) {
    return (
      <div className="loading-page">
        <div className="spinner-lg spinner" />
        <p className="t3 tsm">Memuat ticket…</p>
      </div>
    );
  }

  if (!ticket) return null;

  const sb      = statusBadge(ticket.status);
  const jb      = jobBadge(ticket.job_status);
  const stepMap = { waiting: 0, accepted: 1, close: 2 };
  const jobMap  = { pending: 0, on_progress: 1, complete: 2 };
  const waNo    = (ticket.rno_wa || ticket.no_wa_user || '').replace(/\D/g, '');
  const waExec  = (ticket.executor_wa || '').replace(/\D/g, '');

  return (
    <div>
      {/* Header */}
      <div className="fc g10 mb20" style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
        <div className="fc g10">
          <Link to="/tickets" className="btn btn-secondary btn-icon btn-sm">
            <ArrowLeft size={14} />
          </Link>
          <div>
            <div style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '-.01em' }}>{ticket.title}</div>
            <div className="txs t3">{tid(id)} · {ago(ticket.created_at)}</div>
          </div>
        </div>
        <div className="fc g8">
          {isAdmin && (
            <button className="btn btn-primary btn-sm btn-pill" onClick={() => setManageOpen(true)}>
              <Settings2 size={14} /> Manage
            </button>
          )}
          {ticket.attachment && (
            <a href={`/uploads/${ticket.attachment}`} className="btn btn-secondary btn-sm" download>
              <Download size={14} />
            </a>
          )}
          {isAdmin && (
            <button className="btn btn-danger btn-sm btn-icon" onClick={() => setDeleteAlert(true)}>
              <Trash2 size={14} />
            </button>
          )}
        </div>
      </div>

      {/* Grid layout */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 268px', gap: 16, alignItems: 'start' }}>

        {/* Left column */}
        <div className="fcol g14">

          {/* Progress steps */}
          <div className="card fade-up s1">
            <div className="card-body">
              <StepBar
                steps={[['Waiting', Clock], ['Accepted', CheckCircle], ['Closed', Check]]}
                current={stepMap[ticket.status] ?? 0}
              />
              <div className="mt16">
                <div className="txs t3 fw7 uppercase mb8">Job Progress</div>
                <StepBar
                  steps={[['Pending', Clock], ['In Progress', Settings2], ['Complete', CheckCircle]]}
                  current={jobMap[ticket.job_status] ?? 0}
                />
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="detail-sec fade-up s2">
            <div className="detail-sec-hdr"><FileText size={14} /> Ticket Details</div>
            {[
              ['ID',        <span className="td-id">{tid(ticket.id)}</span>],
              ['Judul',     <span className="fw6">{ticket.title}</span>],
              ['Kategori',  ticket.category],
              ['Prioritas', <PriorityIcon p={ticket.priority} />],
              ['Status',    <span className={`badge ${sb.cls}`}>{sb.label}</span>],
              ['Job',       <span className={`badge ${jb.cls}`}>{jb.label}</span>],
              ['Lokasi',    ticket.lokasi
                ? <span className="fc g4"><MapPin size={12} className="t3" />{ticket.lokasi}</span>
                : '—'],
              ['Device',    ticket.device
                ? <span className="fc g4"><Monitor size={12} className="t3" />{ticket.device}</span>
                : '—'],
              ['No WA User', ticket.no_wa_user ? (
                <div className="fc g8">
                  <span>{ticket.no_wa_user}</span>
                  {waNo && (
                    <a href={`https://wa.me/${waNo}`} target="_blank" rel="noreferrer"
                      className="btn btn-wa btn-sm btn-pill"
                      style={{ padding: '3px 10px', fontSize: '.7rem' }}
                      onClick={e => e.stopPropagation()}>
                      <WaIcon /> Chat
                    </a>
                  )}
                </div>
              ) : '—'],
              ['Dibuat',    fmtDate(ticket.created_at)],
              ['Updated',   ago(ticket.updated_at)],
            ].map(([k, v]) => (
              <div key={k} className="detail-row">
                <span className="d-key">{k}</span>
                <span className="d-val">{v}</span>
              </div>
            ))}
          </div>

          {/* Description */}
          <div className="card fade-up s3">
            <div className="card-hdr">
              <span className="card-title">
                <AlignLeft size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                Deskripsi
              </span>
            </div>
            <div className="card-body">
              <p style={{ whiteSpace: 'pre-wrap', lineHeight: 1.75, fontSize: '.875rem' }}>
                {ticket.description}
              </p>
            </div>
          </div>

          {/* Attachment */}
          {ticket.attachment && (
            <div className="card fade-up s4">
              <div className="card-hdr">
                <span className="card-title">
                  <Paperclip size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                  Lampiran
                </span>
              </div>
              <div className="card-body">
                <a href={`/uploads/${ticket.attachment}`}
                  className="btn btn-secondary btn-pill" download target="_blank">
                  <Download size={14} /> {ticket.attachment}
                </a>
              </div>
            </div>
          )}

          {/* Assignment info */}
          {(ticket.executor_name || ticket.sqmpest || ticket.notes) && (
            <div className="detail-sec fade-up s4">
              <div className="detail-sec-hdr"><UserCheck size={14} /> Assignment Info</div>
              {ticket.executor_name && (
                <div className="detail-row">
                  <span className="d-key">Executor</span>
                  <span className="d-val fw6">{ticket.executor_name}</span>
                </div>
              )}
              {ticket.executor_wa && (
                <div className="detail-row">
                  <span className="d-key">WA Executor</span>
                  <div className="d-val fc g8">
                    <span>{ticket.executor_wa}</span>
                    {waExec && (
                      <a href={`https://wa.me/${waExec}`} target="_blank" rel="noreferrer"
                        className="btn btn-wa btn-sm btn-pill"
                        style={{ padding: '3px 10px', fontSize: '.7rem' }}
                        onClick={e => e.stopPropagation()}>
                        <WaIcon /> Chat
                      </a>
                    )}
                  </div>
                </div>
              )}
              {ticket.sqmpest && (
                <div className="detail-row">
                  <span className="d-key">SQMPEST</span>
                  <span className="d-val">{ticket.sqmpest}</span>
                </div>
              )}
              {ticket.estimate_time && (
                <div className="detail-row">
                  <span className="d-key">Est. Time</span>
                  <span className="d-val">{ticket.estimate_time}</span>
                </div>
              )}
              {ticket.notes && (
                <div className="detail-row">
                  <span className="d-key">Catatan</span>
                  <span className="d-val" style={{ whiteSpace: 'pre-wrap' }}>{ticket.notes}</span>
                </div>
              )}
            </div>
          )}

          {/* Comments */}
          <div className="card fade-up s5">
            <div className="card-hdr">
              <span className="card-title">
                <MessageCircle size={14} style={{ marginRight: 6, verticalAlign: 'middle' }} />
                Updates & Komentar
              </span>
              <span className="badge badge-neutral">{ticket.logs?.length || 0}</span>
            </div>

            {!ticket.logs?.length ? (
              <div className="empty" style={{ padding: 28 }}>
                <div className="empty-ico"><MessageCircle size={20} /></div>
                <p>Belum ada komentar</p>
              </div>
            ) : (
              <div style={{ padding: '14px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                {ticket.logs.map(log => {
                  const isStaff = log.urole === 'admin' || log.urole === 'executor';
                  return (
                    <div key={log.id} style={{ display: 'flex', gap: 10, flexDirection: isStaff ? 'row' : 'row-reverse' }}>
                      <div className="avatar av-sm" style={{
                        background: isStaff
                          ? 'linear-gradient(135deg,var(--ios-blue),var(--ios-indigo))'
                          : 'linear-gradient(135deg,var(--ios-purple),var(--ios-pink))',
                      }}>
                        {initials(log.uname || '?')}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="fc g6 mb4" style={{ flexDirection: isStaff ? 'row' : 'row-reverse' }}>
                          <span className="tsm fw6">{log.uname}</span>
                          {isStaff && (
                            <span className="badge badge-info" style={{ fontSize: '.4375rem', padding: '2px 5px' }}>
                              {log.urole}
                            </span>
                          )}
                          <span className="txs t3">{ago(log.created_at)}</span>
                        </div>
                        <div style={{
                          background: isStaff ? 'var(--fill-blue)' : 'var(--fill-1)',
                          padding: '10px 14px',
                          borderRadius: isStaff ? '4px 14px 14px 14px' : '14px 4px 14px 14px',
                          fontSize: '.875rem', lineHeight: 1.6, whiteSpace: 'pre-wrap',
                          border: `1px solid ${isStaff ? 'rgba(0,122,255,.15)' : 'var(--sep)'}`,
                        }}>
                          {log.message}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {ticket.status !== 'close' ? (
              <div style={{ padding: '14px 18px', borderTop: '1px solid var(--sep)' }}>
                <form onSubmit={submitComment}>
                  <textarea className="form-ctrl" rows={2} value={comment}
                    onChange={e => setComment(e.target.value)}
                    placeholder="Tambah update atau komentar…"
                    style={{ marginBottom: 10 }}
                  />
                  <div className="fe">
                    <button type="submit" className="btn btn-primary btn-sm btn-pill"
                      disabled={sending || !comment.trim()}>
                      {sending ? <span className="spinner spinner-sm" /> : <Send size={13} />} Kirim
                    </button>
                  </div>
                </form>
              </div>
            ) : (
              <div className="fc g8" style={{
                padding: '12px 18px', background: 'var(--fill-green)', borderTop: '1px solid var(--sep)',
              }}>
                <CheckCircle size={14} style={{ color: 'var(--ios-green)', flexShrink: 0 }} />
                <span className="tsm" style={{ color: 'var(--ios-green)' }}>Ticket ini sudah ditutup.</span>
              </div>
            )}
          </div>
        </div>

        {/* Right sidebar */}
        <div className="fcol g14">

          {/* Requester card */}
          <div className="card fade-up s2">
            <div className="card-hdr"><span className="card-title">Requester</span></div>
            <div className="card-body tc">
              <div className="avatar av-lg mxa mb12"
                style={{ background: 'linear-gradient(135deg,var(--ios-purple),var(--ios-pink))' }}>
                {initials(ticket.rname || '?')}
              </div>
              <div className="fw7 tsm">{ticket.rname}</div>
              <div className="t3 txs">{ticket.rnip}</div>
              {ticket.rno_wa && <div className="t3 txs mt4">📱 {ticket.rno_wa}</div>}
              <div className="fcol g8 mt12">
                {ticket.remail && (
                  <a href={`mailto:${ticket.remail}`} className="btn btn-secondary btn-sm btn-block btn-pill">
                    ✉️ Email
                  </a>
                )}
                {waNo && (
                  <a href={`https://wa.me/${waNo}`} target="_blank" rel="noreferrer"
                    className="btn btn-wa btn-sm btn-block btn-pill">
                    <WaIcon /> Chat WA User
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Admin quick update */}
          {isAdmin && ticket.status !== 'close' && (
            <div className="card fade-up s3">
              <div className="card-hdr"><span className="card-title">Quick Update</span></div>
              <div className="card-body fcol g8">
                {ticket.status === 'waiting' && (
                  <button className="btn btn-success btn-block btn-pill" onClick={() => quickStatus('accepted')}>
                    <CheckCircle size={14} /> Accept Ticket
                  </button>
                )}
                {ticket.status === 'accepted' && ticket.job_status === 'on_progress' && (
                  <button className="btn btn-primary btn-block btn-pill" onClick={() => quickStatus('close', 'complete')}>
                    <Check size={14} /> Close Ticket
                  </button>
                )}
                <button className="btn btn-secondary btn-block btn-pill" onClick={() => setManageOpen(true)}>
                  <Settings2 size={14} /> Full Management
                </button>
              </div>
            </div>
          )}

          {/* Executor job update */}
          {isExecutor && ticket.executor_id === user?.id && ticket.status !== 'close' && (
            <div className="card fade-up s3">
              <div className="card-hdr"><span className="card-title">Update Progress</span></div>
              <div className="card-body fcol g8">
                {['pending', 'on_progress', 'complete'].map(js => (
                  <button key={js}
                    className={`btn btn-block btn-pill ${ticket.job_status === js ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={async () => {
                      try {
                        await api.put(`/tickets/${id}`, { job_status: js, executor_id: ticket.executor_id });
                        toast.success('Updated');
                        fetchTicket();
                      } catch (ex) {
                        toast.error(ex.response?.data?.message || 'Failed');
                      }
                    }}>
                    {js === 'pending' ? '📋 Pending' : js === 'on_progress' ? '🔧 In Progress' : '✅ Complete'}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Meta card */}
          <div className="card fade-up s4">
            <div className="card-hdr"><span className="card-title">Meta</span></div>
            <div>
              {[
                ['Status',    <span className={`badge ${sb.cls}`}>{sb.label}</span>],
                ['Job',       <span className={`badge ${jb.cls}`}>{jb.label}</span>],
                ['Prioritas', <PriorityIcon p={ticket.priority} />],
                ['Kategori',  <span className="tsm trunc">{ticket.category}</span>],
              ].map(([k, v]) => (
                <div key={k} className="g-row">
                  <span className="t3 tsm" style={{ minWidth: 70 }}>{k}</span>
                  {v}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Manage Modal */}
      {manageOpen && (
        <ManageModal
          ticket={ticket}
          onClose={() => setManageOpen(false)}
          onSaved={() => { setManageOpen(false); fetchTicket(); }}
        />
      )}

      {/* iOS Delete Alert */}
      <IosAlert
        open={deleteAlert}
        title="Hapus Ticket?"
        message="Tindakan ini tidak bisa dibatalkan. Semua data terkait ticket ini akan dihapus permanen."
        confirmLabel="Hapus"
        cancelLabel="Batal"
        destructive
        onConfirm={deleteTicket}
        onCancel={() => setDeleteAlert(false)}
      />
    </div>
  );
}
