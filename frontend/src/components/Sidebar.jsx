import { NavLink } from 'react-router-dom';
import {
  BookOpenCheck, BriefcaseBusiness, CalendarCheck, ChartNoAxesCombined,
  CircleHelp, ClipboardList, LayoutDashboard, LogOut, Network, Sparkles, Users, X
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Sidebar({ open, onClose }) {
  const { user, logout } = useAuth();
  const isHR = ['admin', 'hr'].includes(user?.role);
  const groups = isHR ? [
    { label: 'Workspace', items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard },
      { to: '/recruitment', label: 'Recruitment', icon: BriefcaseBusiness },
      { to: '/learning', label: 'Learning studio', icon: BookOpenCheck },
      { to: '/people', label: 'People analytics', icon: ChartNoAxesCombined }
    ] },
    { label: 'People operations', items: [
      { to: '/employee-hub', label: 'Employee hub', icon: Users },
      { to: '/leave-management', label: 'Leave approvals', icon: CalendarCheck },
      { to: '/workflows', label: 'Workflow studio', icon: Network },
      { to: '/policies', label: 'HR knowledge base', icon: ClipboardList }
    ] }
  ] : [
    { label: 'My workspace', items: [
      { to: '/employee-hub', label: 'Employee hub', icon: Users },
      { to: '/learning', label: 'Learning studio', icon: BookOpenCheck },
      { to: '/policies', label: 'HR knowledge base', icon: ClipboardList }
    ] }
  ];

  return <>
    <div className={`sidebar-backdrop ${open ? 'show' : ''}`} onClick={onClose} />
    <aside className={`sidebar ${open ? 'open' : ''}`}>
      <div className="brand">
        <div className="brand-mark"><Sparkles size={22} /></div>
        <div><strong>PeoplePilot <span>AI</span></strong><small>PEOPLE · POWERED · BETTER</small></div>
        <button className="icon-button mobile-close" onClick={onClose} aria-label="Close menu"><X size={18} /></button>
      </div>
      <div className="workspace-switch">
        <div className="workspace-avatar">N</div>
        <div><b>Northstar Labs</b><small>People workspace</small></div>
        <span className="workspace-plan">DEMO</span>
      </div>
      {groups.map(group => <div className="nav-group" key={group.label}>
        <div className="nav-label">{group.label}</div>
        {group.items.map(item => <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={onClose}
          className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
          <item.icon size={19} /><span>{item.label}</span>
        </NavLink>)}
      </div>)}
      <div className="sidebar-spacer" />
      <div className="sidebar-help">
        <div className="help-icon"><CircleHelp size={18} /></div>
        <b>Need a hand?</b>
        <p>Explore the Gemini API guide and project setup notes.</p>
        <a href="https://ai.google.dev/gemini-api/docs/get-started" target="_blank" rel="noreferrer">View guide <span>↗</span></a>
      </div>
      <div className="sidebar-user">
        <div className="avatar avatar-indigo">{(user?.name || 'U').slice(0, 1).toUpperCase()}</div>
        <div className="sidebar-user-meta"><b>{user?.name || 'User'}</b><small>{user?.role || 'Member'}</small></div>
        <button className="icon-button" title="Sign out" onClick={logout}><LogOut size={18} /></button>
      </div>
    </aside>
  </>;
}
