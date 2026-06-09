import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Briefcase, CheckCircle, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../utils/api';
import { useAuth } from '../context/AuthContext';
import { tid, ago, statusBadge, jobBadge } from '../utils/helpers';
import PriorityIcon from '../components/PriorityIcon';
import { WaIconLink } from '../components/WaBtn';

export default function MyWork() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/tickets', { params: { limit:60, sort:'updated' } });
      setTickets(data.rows||[]);
    } catch {} finally { setLoading(false); }
  };

  const updateJob = async (id, job_status, executor_id) => {
    try {
      await api.put(`/tickets/${id}`, { job_status, executor_id: executor_id || user?.id });
      toast.success('Progress diperbarui');
      fetchData();
    } catch (ex) { toast.error(ex.response?.data?.message || 'Gagal'); }
  };

  const open   = tickets.filter(t => t.status !== 'close');
  const closed = tickets.filter(t => t.status === 'close');
  const closedPct = tickets.length > 0 ? Math.round(closed.length / tickets.length * 100) : 0;

  return (
    <div>
      <div className="mb20">
        <h2 style={{ fontSize:'1.25rem', fontWeight:800, letterSpacing:'-.02em' }}>My Work</h2>
        <p className="t3 tsm">Ticket yang ditugaskan kepada Anda</p>
      </div>

      <div className="stat-grid mb16 fade-up s1" style={{ gridTemplateColumns:'repeat(3,1fr)' }}>
        {[
          { label:'Total',   val:tickets.length, bg:'var(--fill-blue)',   c:'var(--ios-blue)' },
          { label:'Open',    val:open.length,    bg:'var(--fill-orange)', c:'var(--ios-orange)' },
          { label:'Selesai', val:closed.length,  bg:'var(--fill-green)',  c:'var(--ios-green)' },
        ].map(({ label,val,bg,c }) => (
          <div key={label} className="stat-card">
            <div className="stat-ico" style={{ background:bg, color:c }}><Briefcase size={18}/></div>
            <div className="stat-val">{val}</div>
            <div className="stat-lbl">{label}</div>
          </div>
        ))}
      </div>

      {tickets.length > 0 && (
        <div className="card mb14" style={{ padding:'14px 18px' }}>
          <div className="fb mb6">
            <span className="tsm fw7">Tingkat Penyelesaian</span>
            <span className="fw7" style={{ color:'var(--ios-green)' }}>{closedPct}%</span>
          </div>
          <div style={{ height:8, background:'var(--fill-2)', borderRadius:4, overflow:'hidden' }}>
            <div style={{ width:`${closedPct}%`, height:'100%', background:'var(--ios-green)', borderRadius:4, transition:'width .6s' }}/>
          </div>
        </div>
      )}

      {loading ? (
        <div className="empty"><div className="spinner"/></div>
      ) : tickets.length === 0 ? (
        <div className="empty">
          <div className="empty-ico"><Briefcase size={24}/></div>
          <h5>Belum ada penugasan</h5>
          <p>Tidak ada ticket yang ditugaskan kepada Anda</p>
        </div>
      ) : (
        <div className="fcol g14">
          {open.length > 0 && (
            <div className="card fade-up s2">
              <div className="card-hdr"><span className="card-title">Sedang Berjalan ({open.length})</span></div>
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr><th>ID</th><th>Judul</th><th>Requester</th><th>Prioritas</th><th>Job</th><th>Update</th><th>Action</th></tr>
                  </thead>
                  <tbody>
                    {open.map(t => {
                      const jb = jobBadge(t.job_status);
                      return (
                        <tr key={t.id}>
                          <td className="td-id" style={{ cursor:'pointer' }} onClick={() => navigate(`/tickets/${t.id}`)}>{tid(t.id)}</td>
                          <td style={{ cursor:'pointer', maxWidth:180 }} onClick={() => navigate(`/tickets/${t.id}`)}>
                            <div className="trunc fw6 tsm">{t.title}</div>
                            <div className="trunc txs t3">{t.category}</div>
                          </td>
                          <td>
                            <div className="fc g5">
                              <span className="tsm trunc" style={{ maxWidth:70 }}>{t.rname||'—'}</span>
                              <WaIconLink no={t.rno_wa||t.no_wa_user}/>
                            </div>
                          </td>
                          <td><PriorityIcon p={t.priority}/></td>
                          <td><span className={`badge ${jb.cls}`}>{jb.label}</span></td>
                          <td className="td-muted txs">{ago(t.updated_at)}</td>
                          <td onClick={e => e.stopPropagation()}>
                            <div className="fc g4">
                              {['pending','on_progress','complete'].map(js => (
                                <button key={js} className={`btn btn-sm ${t.job_status===js?'btn-primary':'btn-secondary'}`}
                                  style={{ padding:'3px 7px', fontSize:'.65rem', borderRadius:6 }}
                                  title={js}
                                  onClick={() => updateJob(t.id, js, t.executor_id)}>
                                  {js==='pending'?'📋':js==='on_progress'?'🔧':'✅'}
                                </button>
                              ))}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {closed.length > 0 && (
            <div className="card fade-up s3">
              <div className="card-hdr">
                <span className="card-title">Selesai ({closed.length})</span>
                <span className="badge badge-complete">{closedPct}%</span>
              </div>
              <div className="tbl-wrap">
                <table>
                  <thead>
                    <tr><th>ID</th><th>Judul</th><th>Requester</th><th>Prioritas</th><th>Ditutup</th></tr>
                  </thead>
                  <tbody>
                    {closed.map(t => (
                      <tr key={t.id} style={{ cursor:'pointer' }} onClick={() => navigate(`/tickets/${t.id}`)}>
                        <td className="td-id">{tid(t.id)}</td>
                        <td style={{ maxWidth:220 }}><div className="trunc fw6 tsm">{t.title}</div></td>
                        <td className="td-muted tsm">{t.rname||'—'}</td>
                        <td><PriorityIcon p={t.priority}/></td>
                        <td className="td-muted txs">{ago(t.updated_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
