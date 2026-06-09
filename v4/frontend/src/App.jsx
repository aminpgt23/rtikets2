import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Layout        from './components/Layout';
import Login         from './pages/Login';
import Dashboard     from './pages/Dashboard';
import Tickets       from './pages/Tickets';
import TicketDetail  from './pages/TicketDetail';
import TicketForm    from './pages/TicketForm';
import MyRequest     from './pages/MyRequest';
import MyWork        from './pages/MyWork';
import Users         from './pages/Users';
import Settings      from './pages/Settings';
import Reports       from './pages/Reports';
import SLA           from './pages/SLA';
import Knowledge     from './pages/Knowledge';
import Activity      from './pages/Activity';   
import Notifications from './pages/Notifications';
import Profile       from './pages/Profile';
import Projects      from './pages/Projects';
import ProjectBoard  from './pages/ProjectBoard';
import Maintenance from './pages/Maintenance';
import MaintenanceSLA from './pages/MaintenanceSLA';
import DailyJobs from './pages/DailyJobs';
import ResetPasswordPage from './pages/ResetPasswordPage';

function Require({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div className="loading-page">
      <div className="spinner-lg spinner" />
      <p className="t3 tsm">Memuat…</p>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/" element={<Require><Layout /></Require>}>
        <Route index element={<Dashboard />} />
        <Route path="tickets"     element={<Tickets />} />
        <Route path="tickets/new" element={<TicketForm />} />
        <Route path="tickets/:id" element={<TicketDetail />} />
        <Route path="my-request"  element={<Require roles={['user']}><MyRequest /></Require>} />
        <Route path="my-work"     element={<Require roles={['executor','admin']}><MyWork /></Require>} />
        <Route path="users"       element={<Require roles={['admin']}><Users /></Require>} />
        <Route path="reports"     element={<Require roles={['admin']}><Reports /></Require>} />
        <Route path="sla"         element={<Require roles={['admin','executor']}><SLA /></Require>} />
        <Route path="settings"    element={<Require roles={['admin']}><Settings /></Require>} />
        <Route path="knowledge"   element={<Knowledge />} />
        <Route path="activity"    element={<Activity />} />
        <Route path="notifications" element={<Notifications />} />
        <Route path="profile"     element={<Profile />} />
        <Route path="projects"    element={<Projects />} />
        <Route path="projects/:id" element={<ProjectBoard />} />
        <Route path="maintenance" element={<Require roles={['admin','executor','4g3s']}><Maintenance /></Require>} />
        <Route path="maintenance/sla" element={<Require roles={['admin','executor']}><MaintenanceSLA /></Require>} />
        <Route path="daily-jobs" element={<DailyJobs />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
