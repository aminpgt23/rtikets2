import { useState, useEffect, useRef, useCallback } from 'react';
import { Outlet, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, Ticket, Users, Settings, BarChart2, BookOpen,
  Activity, Bell, User, Moon, Sun, Menu, X, LogOut, ChevronRight,
  Briefcase, AlertTriangle, ClipboardList, FolderKanban,Calendar
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { initials, roleBadge } from '../utils/helpers';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useFCM } from '../hooks/useFCM';
import { Wrench } from 'lucide-react';
import AiTicket from './AiTicket';
import NotificationToast from '../NotificationToast';

/* ── WA SVG inline ──────────────────────── */
const WaSvg = () => (
  <svg viewBox="0 0 24 24" fill="currentColor" style={{ width:16,height:16,flexShrink:0 }}>
    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
  </svg>
);

/* ── iOS notification toast ─────────────── */
function showIosNotif({ title, body, url, navigate: nav }) {
  toast.custom((t) => (
    <div
      className="ios-notif-toast"
      style={{ cursor: url ? 'pointer' : 'default', opacity: t.visible ? 1 : 0, transition: 'opacity .2s' }}
      onClick={() => { if (url && nav) nav(url); toast.dismiss(t.id); }}
    >
      <div className="ios-notif-icon" style={{ background:'var(--fill-blue)',color:'var(--ios-blue)' }}>
        <Bell size={18}/>
      </div>
      <div style={{ flex:1,minWidth:0 }}>
        <div className="ios-notif-title">{title}</div>
        {body && <div className="ios-notif-body">{body}</div>}
        <div className="ios-notif-time">sekarang</div>
      </div>
    </div>
  ), { duration: 5000, position: 'top-right' });
}

/* ── Nav definitions ────────────────────── */
const buildNav = (role) => {
  const common = [
    { to:'/',          label:'Dashboard',    icon:LayoutDashboard, exact:true },
    { to:'/knowledge', label:'Knowledge',    icon:BookOpen },
    { to:'/notifications', label:'Notifikasi', icon:Bell, badge:true },
    { to:'/maintenance', label:'Maintenance', icon:Wrench },
    { to:'/daily-jobs', label:'Daily Jobs', icon:Calendar },
  ];
  if (role === 'user') return [
    ...common,
    { to:'/my-request', label:'My Request',  icon:ClipboardList },
    { to:'/tickets',    label:'Semua Ticket', icon:Ticket },
    { to:'/projects',   label:'Projects',     icon:FolderKanban },
    { to:'/activity',  label:'Activity',     icon:Activity },
    { to:'/profile',   label:'Profile',      icon:User },
  ];
  if (role === '4g3s') return [
    ...common,
    { to:'/maintenance/sla', label:'SLA Maintenance', icon:AlertTriangle },
    { to:'/tickets',   label:'Tickets',      icon:Ticket },
    { to:'/activity',  label:'Activity',     icon:Activity },
    { to:'/profile',   label:'Profile',      icon:User },
  ];
  if (role === 'executor') return [
    ...common,
    { to:'/tickets',   label:'Tickets',      icon:Ticket },
    { to:'/my-work',   label:'My Work',      icon:Briefcase },
    { to:'/projects',  label:'Projects',     icon:FolderKanban },
    { to:'/sla',       label:'SLA Tiket',    icon:AlertTriangle },
    { to:'/maintenance/sla', label:'SLA Maintenance', icon:AlertTriangle },
    { to:'/activity',  label:'Activity',     icon:Activity },
    { to:'/profile',   label:'Profile',      icon:User },
  ];
  // admin
  return [
    ...common,
    { to:'/tickets',   label:'Tickets',      icon:Ticket },
    { to:'/my-work',   label:'My Work',      icon:Briefcase },
    { to:'/projects',  label:'Projects',     icon:FolderKanban },
    { to:'/users',     label:'Users',        icon:Users },
    { to:'/reports',   label:'Reports',      icon:BarChart2 },
    { to:'/sla',       label:'SLA Tiket',    icon:AlertTriangle },
    { to:'/maintenance/sla', label:'SLA Maintenance', icon:AlertTriangle },
    { to:'/activity',  label:'Activity',     icon:Activity },
    { to:'/settings',  label:'Settings',     icon:Settings },
    { to:'/profile',   label:'Profile',      icon:User },
  ];
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate  = useNavigate();
  const location  = useLocation();
  //  const [toastNotif, setToastNotif] = useState(null);

  // FCM hook
  const { permission, fcmToken, isLoading, requestPermissionAndToken, deleteToken } = useFCM(user);

  // Sidebar state
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem('theme') === 'dark');
  
  // Notifications state
  const [unread, setUnread] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [prevUnread, setPrevUnread] = useState(0);
  const notifRef = useRef(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef(null);
  
  // Helper to check mobile viewport
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768);
  useEffect(() => {
    const handleResize = () => {
      const mobile = window.innerWidth < 768;
      setIsMobile(mobile);
      if (!mobile && mobileOpen) setMobileOpen(false);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [mobileOpen]);

  // Theme
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    localStorage.setItem('theme', dark ? 'dark' : 'light');
  }, [dark]);


  // Close mobile sidebar on route change
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  // Fetch unread count
  const fetchUnread = useCallback(async () => {
    try {
      const { data } = await api.get('/notifications/unread');
      const count = data.count || 0;
      // Show iOS notification toast if count increased and we have previous state
      if (count > prevUnread && prevUnread > 0) {
        const { data: nd } = await api.get('/notifications?limit=1');
        const latest = nd.rows?.[0];
        if (latest && !latest.is_read) {
          showIosNotif({ title: latest.title, body: latest.message, url: latest.ticket_id ? `/tickets/${latest.ticket_id}` : null, navigate });
        }
      }
      setPrevUnread(count);
      setUnread(count);
    } catch (err) {
      console.error('Failed to fetch unread count', err);
    }
  }, [prevUnread, navigate]);

  // Polling for unread count
  useEffect(() => {
    fetchUnread();
    const interval = setInterval(fetchUnread, 20000);
    return () => clearInterval(interval);
  }, [fetchUnread]);

  // Notification and Profile dropdown outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const openNotif = async () => {
    setNotifOpen(v => !v);
    if (!notifOpen) {
      try {
        const { data } = await api.get('/notifications?limit=6');
        setNotifs(data.rows || []);
      } catch {}
    }
  };

  const markAllRead = async () => {
    try {
      await api.put('/notifications/all/read');
      setUnread(0);
      setPrevUnread(0);
      setNotifs(n => n.map(x => ({ ...x, is_read: 1 })));
    } catch {}
  };

  const handleLogout = async () => {
    // Delete FCM token before logout
    if (fcmToken) {
      await deleteToken(); // call the hook's deleteToken function
    }
    logout();
    navigate('/login');
  };

  const toggleSidebar = () => {
    if (isMobile) setMobileOpen(v => !v);
    else setCollapsed(v => !v);
  };

  const nav = buildNav(user?.role);
  const rb  = roleBadge(user?.role);

  // Determine current page title for topbar
  const currentPageTitle = (() => {
    const match = nav.find(n => n.exact ? location.pathname === n.to : location.pathname.startsWith(n.to) && location.pathname !== '/');
    return match?.label || (location.pathname === '/' ? 'Dashboard' : '');
  })();

  // Determine button text and disabled state
  const getNotificationButton = () => {
    if (permission === 'granted' && fcmToken) {
      return {
        text: 'Notifikasi Aktif',
        disabled: true,
      };
    }
    return {
      text: isLoading ? 'Memproses...' : 'Aktifkan Notifikasi',
      disabled: isLoading,
    };
  };

  const notifButton = getNotificationButton();

  return (
    <>
    <div className="app-layout">
      {/* Mobile overlay */}
      <div className={`overlay ${mobileOpen ? 'show' : ''}`} onClick={() => setMobileOpen(false)} />

      {/* ── Sidebar ───────────────────────── */}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-logo">
          <div className="logo-icon">
            <img src="/logo.png" alt="logo"
              onError={e => { e.target.style.display='none'; e.target.parentElement.innerHTML='<span style="color:#fff;font-size:.75rem;font-weight:800;font-family:var(--font)">IT</span>'; }}
            />
          </div>
          {!collapsed && (
            <div>
              <div className="logo-text">R-Ticket</div>
              <div className="logo-ver">v4.0</div>
            </div>
          )}
        </div>

        <nav className="sidebar-nav">
          {nav.map(({ to, label, icon: Icon, exact, badge }) => (
            <NavLink
              key={to} to={to} end={exact}
              data-label={label}
              className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
            >
              <Icon size={16} />
              {!collapsed && <span>{label}</span>}
              {badge && unread > 0 && <span className="nav-badge">{unread > 99 ? '99+' : unread}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card" onClick={() => navigate('/profile')}>
            <div className="avatar av-sm" style={{ background:'linear-gradient(135deg,var(--ios-purple),var(--ios-pink))', flexShrink:0 }}>
              {initials(user?.name)}
            </div>
            {!collapsed && (
              <>
                <div style={{ flex:1, minWidth:0 }}>
                  <div className="tsm fw6 trunc">{user?.name}</div>
                  <span className={`badge ${rb.cls}`} style={{ fontSize:'.5rem', padding:'1px 5px' }}>{rb.label}</span>
                </div>
                <ChevronRight size={13} className="t3" />
              </>
            )}
          </div>
        </div>
      </aside>

      {/* ── Main content ──────────────────── */}
      <div className={`main-content ${collapsed ? 'sidebar-collapsed' : ''}`}>
        {/* ── Top bar ───────────────────── */}
        <header className="topbar">
          <div className="topbar-left">
            <button className="hamburger" onClick={toggleSidebar} aria-label="Toggle sidebar">
              {mobileOpen ? <X size={18}/> : <Menu size={18}/>}
            </button>
            <span className="t3 tsm hidden-xs" style={{ letterSpacing:'-.01em', maxWidth:200, overflow:'hidden', whiteSpace:'nowrap', textOverflow:'ellipsis' }}>
              {currentPageTitle}
            </span>
          </div>
          <div className="topbar-right">
            <button className="theme-btn" onClick={() => setDark(v => !v)} title="Toggle theme">
              {dark ? <Sun size={16}/> : <Moon size={16}/>}
            </button>

            {/* Notifications */}
            <div className="notif-wrap" ref={notifRef}>
              <button className="notif-btn" onClick={openNotif} aria-label="Notifications">
                <Bell size={17}/>
                <span className={`notif-dot ${unread > 0 ? 'on' : ''}`}/>
              </button>
              <div className={`notif-drop ${notifOpen ? 'open' : ''}`}>
                <div className="notif-hdr-bar">
                  <span className="fw6 tsm">
                    Notifikasi
                    {unread > 0 && <span className="badge badge-danger" style={{ fontSize:'.5rem',padding:'1px 5px',marginLeft:5 }}>{unread}</span>}
                  </span>
                  <button className="btn btn-ghost btn-sm" style={{ fontSize:'.7rem',padding:'3px 8px' }} onClick={markAllRead}>Baca semua</button>
                </div>
                <div style={{ maxHeight:300, overflowY:'auto' }}>
                  {!notifs.length
                    ? <div className="empty" style={{ padding:20 }}><p>Tidak ada notifikasi</p></div>
                    : notifs.map(n => (
                      <div key={n.id} className={`notif-item ${!n.is_read ? 'unread' : ''}`}
                        onClick={() => { if (n.ticket_id) { navigate(`/tickets/${n.ticket_id}`); setNotifOpen(false); } }}>
                        <Bell size={14} style={{ color:'var(--ios-blue)', flexShrink:0, marginTop:2 }}/>
                        <div style={{ flex:1, minWidth:0 }}>
                          <div className="tsm fw6 trunc">{n.title}</div>
                          <div className="txs t3 trunc">{n.message}</div>
                        </div>
                      </div>
                    ))
                  }
                </div>
                <div style={{ padding:'8px 10px', borderTop:'1px solid var(--sep)' }}>
                  <button className="btn btn-secondary btn-sm btn-block btn-pill"
                    onClick={() => { navigate('/notifications'); setNotifOpen(false); }}>
                    Lihat Semua
                  </button>
                </div>
              </div>
            </div>

            {/* Profile Dropdown */}
            <div className="notif-wrap" ref={profileRef} style={{ marginLeft: 8 }}>
              <div 
                className="user-card" 
                onClick={() => setProfileOpen(!profileOpen)} 
                style={{ padding: '4px 8px', margin: 0, border: '1px solid var(--sep)', background: 'var(--bg-card)' }}
              >
                <div className="avatar av-sm" style={{ background:'linear-gradient(135deg,var(--ios-blue),var(--ios-teal))', flexShrink:0 }}>
                  {initials(user?.name)}
                </div>
                <ChevronRight size={13} className="t3" style={{ transform: profileOpen ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
              </div>

              <div className={`notif-drop ${profileOpen ? 'open' : ''}`} style={{ width: 220, padding: 12, right: 0 }}>
                <div style={{ padding: '0 8px 12px', borderBottom: '1px solid var(--sep)', marginBottom: 8 }}>
                  <div className="fw6 tsm trunc">{user?.name}</div>
                  <div className="txs t3">{user?.email || rb.label}</div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <button 
                    onClick={() => { navigate('/profile'); setProfileOpen(false); }}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', width: '100%', border: 'none', background: 'transparent', borderRadius: 'var(--r-sm)', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--label)', cursor: 'pointer', transition: 'background 0.15s' }}
                    onMouseOver={e => e.currentTarget.style.background = 'var(--fill-2)'}
                    onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <User size={15}/> Profil Saya
                  </button>
                  
                  <button 
                    onClick={() => { requestPermissionAndToken(); setProfileOpen(false); }}
                    disabled={notifButton.disabled}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', width: '100%', border: 'none', background: 'transparent', borderRadius: 'var(--r-sm)', fontSize: '0.8125rem', fontWeight: 500, color: 'var(--label)', cursor: notifButton.disabled ? 'not-allowed' : 'pointer', transition: 'background 0.15s', opacity: notifButton.disabled ? 0.6 : 1 }}
                    onMouseOver={e => { if (!notifButton.disabled) e.currentTarget.style.background = 'var(--fill-2)' }}
                    onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <Bell size={15}/> {notifButton.text}
                  </button>

                  <div style={{ height: 1, background: 'var(--sep)', margin: '4px 0' }} />

                  <button 
                    onClick={handleLogout}
                    style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', width: '100%', border: 'none', background: 'transparent', borderRadius: 'var(--r-sm)', fontSize: '0.8125rem', fontWeight: 600, color: 'var(--ios-red)', cursor: 'pointer', transition: 'background 0.15s' }}
                    onMouseOver={e => e.currentTarget.style.background = 'var(--fill-red)'}
                    onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <LogOut size={15}/> Keluar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* ── Page content ──────────────── */}
        <main className="page-body">
          <Outlet />
        </main>
      </div>
    </div>
    {/* AI Ticket floating bubble */}
    <AiTicket />
  </>
  );
}