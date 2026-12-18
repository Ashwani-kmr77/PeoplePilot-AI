import { useEffect, useState } from 'react';
import { Bell, Menu, Search, CalendarCheck, ArrowUpRight } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const routeLabels = {
  '/': 'Overview', '/recruitment': 'Recruitment', '/learning': 'Learning studio',
  '/people': 'People analytics', '/employee-hub': 'Employee hub',
  '/leave-management': 'Leave approvals', '/workflows': 'Workflow studio', '/policies': 'HR knowledge base'
};

export default function Topbar({ onMenu }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState({ count: 0, items: [] });
  const isHR = ['admin', 'hr'].includes(user?.role);

  useEffect(() => { setNotificationsOpen(false); }, [location.pathname]);

  const search = (event) => {
    event.preventDefault();
    if (!query.trim()) return;
    if (isHR) navigate(`/recruitment?search=${encodeURIComponent(query.trim())}`);
    else navigate(`/policies?search=${encodeURIComponent(query.trim())}`);
  };

  const toggleNotifications = async () => {
    const next = !notificationsOpen;
    setNotificationsOpen(next);
    if (next) {
      try { const { data } = await api.get('/notifications'); setNotifications(data); }
      catch { setNotifications({ count: 0, items: [] }); }
    }
  };

  return <header className="topbar">
    <button className="icon-button menu-toggle" onClick={onMenu} aria-label="Open navigation"><Menu size={20} /></button>
    <div className="breadcrumb">Workspace <span>/</span> <b>{routeLabels[location.pathname] || 'Workspace'}</b></div>
    <div className="topbar-actions">
      <form className="global-search" onSubmit={search}>
        <Search size={17} /><input placeholder="Search candidates by name or skill…" value={query} onChange={event => setQuery(event.target.value)} aria-label="Search workspace" />
        <button type="submit" className="search-submit" aria-label="Submit search"><kbd>Enter</kbd></button>
      </form>
      <div className="notification-wrap">
        <button className="icon-button notification-button" onClick={toggleNotifications} aria-label="Notifications" aria-expanded={notificationsOpen}>
          <Bell size={20} />{notifications.count > 0 && <i />}
        </button>
        {notificationsOpen && <div className="notification-popover">
          <div className="notification-heading"><b>Notifications</b><span>{notifications.count} pending</span></div>
          {isHR && notifications.items.length ? notifications.items.map(item => <button key={item.id} className="notification-item" onClick={() => navigate(item.href)}>
            <span className="notification-icon"><CalendarCheck size={17} /></span><span>{item.title}<small>{new Date(item.createdAt).toLocaleDateString()}</small></span><ArrowUpRight size={15}/>
          </button>) : <div className="notification-empty">{isHR ? 'You are all caught up.' : 'No new notifications.'}</div>}
          {isHR && <button className="notification-footer" onClick={() => navigate('/leave-management')}>Open leave approvals</button>}
        </div>}
      </div>
      <div className="topbar-profile" title={`${user?.name || 'User'} · ${user?.role || 'Member'}`}><div className="avatar avatar-indigo">{(user?.name || 'U').slice(0, 1).toUpperCase()}</div></div>
    </div>
  </header>;
}
