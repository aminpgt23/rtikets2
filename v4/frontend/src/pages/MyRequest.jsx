import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, ArrowRight, ClipboardList } from 'lucide-react';
import api from '../utils/api';
import { tid, ago, statusBadge, jobBadge } from '../utils/helpers';
import PriorityIcon from '../components/PriorityIcon';

export default function MyRequest() {
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusF, setStatusF] = useState('');

  useEffect(() => { fetch(); }, [statusF]);

  const fetch = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tickets', { params: { limit:50, sort:'newest', status: statusF||undefined } });
      setTickets(data.rows||[]);
    } catch {} finally { setLoading(false); }
  };

  const waiting  = tickets.filter(t => t.status === 'waiting').length;
  const accepted = tickets.filter(t => t.status === 'accepted').length;
  const closed   = tickets.filter(t => t.status === 'close').length;

  return (
    <div>
      <div className="fb mb20">
        <div>
          <h2 style={{ fontSize:'1.25rem', fontWeight:800, letterSpacing:'-.02em' }}>My Request</h2>
          <p className="t3 tsm">Semua ticket yang Anda buat</p>
        </div>
        <Link to="/tickets/new" className="btn btn-primary btn-sm btn-pill">
          <Plus size={14}/> New Ticket
        </Link>
      </div>

      <div className="stat-grid mb16 fade-up s1" style={{ gridTemplateColumns:'repeat(3,1fr)' }}>
        {[
          { label:'Waiting',  val:waiting,  bg:'var(--fill-yellow)', c:'#8A6500' },
          { label:'Accepted', val:accepted, bg:'var(--fill-blue)',   c:'var(--ios-blue)' },
          { label:'Closed',   val:closed,   bg:'var(--fill-green)',  c:'var(--ios-green)' },
        ].map(({ label,val,bg,c }) => (
          <div key={label} className="stat-card">
            <div className="stat-ico" style={{ background:bg, color:c }}><ClipboardList size={18}/></div>
            <div className="stat-val">{val}</div>
            <div className="stat-lbl">{label}</div>
          </div>
        ))}
      </div>

      <div className="card fade-up s2">
        <div className="card-hdr">
          <span className="card-title">Daftar Request</span>
          <span className="badge badge-neutral">{tickets.length}</span>
        </div>
        <div className="filter-bar">
          <div className="pills">
            {[['','Semua'],['waiting','Waiting'],['accepted','Accepted'],['close','Closed']].map(([v,l]) => (
              <span key={v} className={`pill ${statusF===v?'active':''}`} onClick={() => setStatusF(v)}>{l}</span>
            ))}
          </div>
        </div>
        <div className="tbl-wrap">
          {loading ? <div className="empty"><div className="spinner"/></div> :
          tickets.length === 0 ? (
            <div className="empty">
              <div className="empty-ico"><ClipboardList size={24}/></div>
              <h5>Belum ada request</h5>
              <Link to="/tickets/new" className="btn btn-primary btn-sm mt12 btn-pill"><Plus size={13}/> Buat Ticket</Link>
            </div>
          ) : (
            <table>
              <thead>
                <tr><th>ID</th><th>Judul</th><th>Prioritas</th><th>Status</th><th>Job</th><th>Executor</th><th>Update</th><th></th></tr>
              </thead>
              <tbody>
                {tickets.map(t => {
                  const sb = statusBadge(t.status);
                  const jb = jobBadge(t.job_status);
                  return (
                    <tr key={t.id} style={{ cursor:'pointer' }} onClick={() => navigate(`/tickets/${t.id}`)}>
                      <td className="td-id">{tid(t.id)}</td>
                      <td style={{ maxWidth:220 }}>
                        <div className="trunc fw6 tsm">{t.title}</div>
                        <div className="trunc txs t3">{t.category}{t.lokasi?` · ${t.lokasi}`:''}</div>
                      </td>
                      <td><PriorityIcon p={t.priority}/></td>
                      <td><span className={`badge ${sb.cls}`}>{sb.label}</span></td>
                      <td><span className={`badge ${jb.cls}`}>{jb.label}</span></td>
                      <td className="td-muted tsm">{t.executor_name||<span className="t3">Belum ditugaskan</span>}</td>
                      <td className="td-muted txs">{ago(t.updated_at)}</td>
                      <td><ArrowRight size={13} className="t3"/></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
