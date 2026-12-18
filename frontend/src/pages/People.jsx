import { useEffect, useMemo, useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { Users, Building2, Sparkles, Search, Plus, X, UserPlus, RefreshCw } from 'lucide-react';
import api from '../services/api';

const COLORS = ['#536dfe', '#8b5cf6', '#14b8a6', '#f59e0b', '#ec4899', '#0ea5e9'];
const emptyForm = { name: '', email: '', role: 'Employee', department: 'Engineering', location: 'Hybrid', skills: '', manager: '' };

export default function People() {
  const [data, setData] = useState({ departments: [], topSkills: [], headcount: 0 });
  const [employees, setEmployees] = useState([]);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');

  const load = async () => {
    const [analytics, employeeList] = await Promise.all([api.get('/analytics/people'), api.get('/employees')]);
    setData(analytics.data); setEmployees(employeeList.data.employees || []);
  };
  useEffect(() => { load().catch(error => setError(error.response?.data?.message || 'Unable to load people analytics.')); }, []);

  const filtered = useMemo(() => employees.filter(employee => `${employee.name} ${employee.email} ${employee.role} ${employee.department} ${(employee.skills || []).join(' ')}`.toLowerCase().includes(query.toLowerCase())), [employees, query]);

  const createEmployee = async event => {
    event.preventDefault(); setBusy(true); setNotice('');
    try {
      await api.post('/employees', form);
      setForm(emptyForm); setShowForm(false); setNotice('Employee record created.'); await load();
    } catch (error) { setNotice(error.response?.data?.message || 'Could not create employee record.'); }
    finally { setBusy(false); }
  };

  return <div className="page-content">
    <div className="page-heading"><div><div className="eyebrow">PEOPLE INTELLIGENCE</div><h1>People analytics</h1><p className="muted">Explore workforce composition, team capabilities and employee records.</p></div><button className="button-primary" onClick={() => setShowForm(value => !value)}><Plus size={17}/>{showForm ? 'Close form' : 'Add employee'}</button></div>
    {error && <div className="notice notice-error">{error}</div>}{notice && <div className="notice notice-success">{notice}</div>}
    <div className="stats-grid compact-stats"><div className="mini-stat tone-blue"><Users/><div><b>{data.headcount}</b><span>Active employees</span></div></div><div className="mini-stat tone-purple"><Building2/><div><b>{data.departments.length}</b><span>Departments</span></div></div><div className="mini-stat tone-green"><Sparkles/><div><b>{data.topSkills.length}</b><span>Tracked top skills</span></div></div></div>

    {showForm && <form className="panel form-grid employee-create-form" onSubmit={createEmployee}>
      <div className="panel-heading span-2"><div><div className="eyebrow">PEOPLE DIRECTORY</div><h3>New employee record</h3></div><UserPlus/></div>
      <label>Full name<input required value={form.name} onChange={event => setForm({ ...form, name: event.target.value })}/></label>
      <label>Work email<input type="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })}/></label>
      <label>Job title<input value={form.role} onChange={event => setForm({ ...form, role: event.target.value })}/></label>
      <label>Department<input value={form.department} onChange={event => setForm({ ...form, department: event.target.value })}/></label>
      <label>Location<input value={form.location} onChange={event => setForm({ ...form, location: event.target.value })}/></label>
      <label>Manager<input value={form.manager} onChange={event => setForm({ ...form, manager: event.target.value })}/></label>
      <label className="span-2">Skills (comma separated)<input value={form.skills} onChange={event => setForm({ ...form, skills: event.target.value })}/></label>
      <div className="span-2 form-actions"><button className="button-primary" disabled={busy}>{busy ? 'Saving…' : 'Create employee'}</button><button type="button" className="button-secondary" onClick={() => setShowForm(false)}>Cancel</button></div>
    </form>}

    <div className="analytics-grid">
      <section className="panel"><div className="panel-heading"><div><div className="eyebrow">WORKFORCE SNAPSHOT</div><h3>Team distribution</h3></div></div>
        {data.departments.length ? <div className="donut-wrap"><ResponsiveContainer width="58%" height={240}><PieChart><Pie data={data.departments} dataKey="value" nameKey="_id" innerRadius={65} outerRadius={98} paddingAngle={3}>{data.departments.map((item, index) => <Cell key={item._id} fill={COLORS[index % COLORS.length]}/>)}</Pie><Tooltip/></PieChart></ResponsiveContainer><div className="legend-list">{data.departments.map((department, index) => <div key={department._id}><i style={{ background: COLORS[index % COLORS.length] }}/><span>{department._id || 'Unassigned'}</span><b>{department.value}</b></div>)}</div></div> : <div className="empty-state">Add employee records to build the department chart.</div>}
      </section>
      <section className="panel"><div className="panel-heading"><div><div className="eyebrow">CAPABILITY MAP</div><h3>Most common skills</h3></div></div>
        {data.topSkills.length ? <div className="skill-chart"><ResponsiveContainer width="100%" height={250}><BarChart data={data.topSkills} layout="vertical" margin={{ left: 15, right: 20 }}><CartesianGrid strokeDasharray="3 4" horizontal={false}/><XAxis type="number" axisLine={false} tickLine={false}/><YAxis type="category" dataKey="_id" width={110} axisLine={false} tickLine={false} tick={{ fontSize: 13, fill: '#64748b' }}/><Tooltip/><Bar dataKey="value" fill="#6d5dfc" radius={[0, 7, 7, 0]} barSize={17}/></BarChart></ResponsiveContainer></div> : <div className="empty-state">Skill distribution will appear after employees have skills.</div>}
      </section>
    </div>

    <section className="panel"><div className="panel-heading"><div><div className="eyebrow">EMPLOYEE DIRECTORY</div><h3>People at Northstar Labs</h3></div><div className="table-search"><Search size={16}/><input placeholder="Search people, roles or skills…" value={query} onChange={event => setQuery(event.target.value)}/></div></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Employee</th><th>Role</th><th>Department</th><th>Skills</th><th>Status</th></tr></thead><tbody>{filtered.map(employee => <tr key={employee._id}><td><div className="table-person"><div className="avatar avatar-soft">{employee.name.slice(0, 1)}</div><div><b>{employee.name}</b><small>{employee.email || 'No email on file'}</small></div></div></td><td>{employee.role}</td><td>{employee.department}</td><td><div className="skill-tags">{(employee.skills || []).slice(0, 3).map(skill => <span key={skill}>{skill}</span>)}</div></td><td><span className={`status-pill ${employee.status === 'Active' ? 'pill-green' : 'pill-amber'}`}>{employee.status}</span></td></tr>)}{!filtered.length && <tr><td colSpan="5" className="empty-state">No employee records match your search.</td></tr>}</tbody></table></div>
    </section>
  </div>;
}
