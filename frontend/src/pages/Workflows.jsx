import { useEffect, useState } from 'react';
import { ArrowRight, Bot, CalendarClock, CheckCircle2, Plus, Workflow, X } from 'lucide-react';
import api from '../services/api';

const statuses = ['Pending', 'In progress', 'Completed'];
const emptyTask = { title: '', type: 'Interview', description: '', owner: 'HR Team', dueDate: '' };

export default function Workflows() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyTask);
  const [show, setShow] = useState(false);
  const [brief, setBrief] = useState(null);
  const [briefForm, setBriefForm] = useState({ role: 'Frontend Engineer', candidateName: 'Candidate', skills: 'React, JavaScript, CSS', interviewStage: 'Technical' });
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });

  const load = () => api.get('/workflows').then(response => setItems(response.data.workflows || []));
  useEffect(() => { load().catch(error => setMessage({ type: 'error', text: error.response?.data?.message || 'Could not load workflows.' })); }, []);

  const create = async event => {
    event.preventDefault(); setBusy(true);
    try { await api.post('/workflows', form); setForm(emptyTask); setShow(false); setMessage({ type: 'success', text: 'Workflow task created.' }); await load(); }
    catch (error) { setMessage({ type: 'error', text: error.response?.data?.message || 'Unable to create workflow.' }); }
    finally { setBusy(false); }
  };

  const updateStatus = async (workflow, status) => {
    setBusyId(workflow._id);
    try { await api.patch(`/workflows/${workflow._id}/status`, { status }); await load(); }
    catch (error) { setMessage({ type: 'error', text: error.response?.data?.message || 'Unable to update workflow.' }); }
    finally { setBusyId(''); }
  };

  const assist = async event => {
    event.preventDefault(); setBusy(true); setMessage({ type: '', text: '' });
    try {
      const { data } = await api.post('/workflows/interview-assist', { ...briefForm, skills: briefForm.skills.split(',').map(value => value.trim()).filter(Boolean) });
      setBrief(data.suggestion);
    } catch (error) { setMessage({ type: 'error', text: error.response?.data?.message || 'Interview assistant could not generate a brief.' }); }
    finally { setBusy(false); }
  };

  return <div className="page-content">
    <div className="page-heading"><div><div className="eyebrow">WORKFLOW AUTOMATION</div><h1>Workflow studio</h1><p className="muted">Coordinate repeatable HR tasks and prepare structured interview plans.</p></div><button className="button-primary" onClick={() => setShow(value => !value)}><Plus size={16}/>{show ? 'Close form' : 'New workflow'}</button></div>
    {message.text && <div className={`notice ${message.type === 'error' ? 'notice-error' : 'notice-success'}`}>{message.text}<button className="notice-close" onClick={() => setMessage({ type: '', text: '' })}><X size={15}/></button></div>}
    {show && <form className="panel form-grid" onSubmit={create}><div className="panel-heading span-2"><h3>Create workflow task</h3></div><label>Task title<input required value={form.title} onChange={event => setForm({ ...form, title: event.target.value })}/></label><label>Type<select value={form.type} onChange={event => setForm({ ...form, type: event.target.value })}><option>Interview</option><option>Onboarding</option><option>Notification</option><option>Review</option><option>Other</option></select></label><label>Owner<input value={form.owner} onChange={event => setForm({ ...form, owner: event.target.value })}/></label><label>Due date<input type="date" value={form.dueDate} onChange={event => setForm({ ...form, dueDate: event.target.value })}/></label><label className="span-2">Description<textarea rows="2" value={form.description} onChange={event => setForm({ ...form, description: event.target.value })}/></label><div className="span-2 form-actions"><button className="button-primary" disabled={busy}>{busy ? 'Creating…' : 'Create task'}</button><button className="button-secondary" type="button" onClick={() => setShow(false)}>Cancel</button></div></form>}

    <div className="workflow-grid">
      <section className="panel"><div className="panel-heading"><div><div className="eyebrow">OPERATIONS QUEUE</div><h3>Workflow tasks</h3></div><Workflow/></div>
        <div className="workflow-list">{items.map(workflow => <article className="workflow-item" key={workflow._id}><div className={`workflow-state-icon ${workflow.status === 'Completed' ? 'done' : ''}`}><CheckCircle2 size={19}/></div><div className="workflow-text"><b>{workflow.title}</b><small>{workflow.type} · {workflow.owner}{workflow.dueDate ? ` · Due ${new Date(workflow.dueDate).toLocaleDateString()}` : ''}</small><p>{workflow.description}</p></div><select className="status-select workflow-status-select" aria-label={`Update ${workflow.title}`} value={workflow.status} disabled={busyId === workflow._id} onChange={event => updateStatus(workflow, event.target.value)}>{statuses.map(status => <option key={status}>{status}</option>)}</select></article>)}{!items.length && <div className="empty-state">Create a workflow task to get started.</div>}</div>
      </section>
      <section className="panel"><div className="panel-heading"><div><div className="eyebrow">AI INTERVIEW PLANNER</div><h3><Bot className="inline-spark"/> Interview assist</h3></div></div>
        <form className="stack-form" onSubmit={assist}><label>Role<input value={briefForm.role} onChange={event => setBriefForm({ ...briefForm, role: event.target.value })}/></label><label>Candidate name<input value={briefForm.candidateName} onChange={event => setBriefForm({ ...briefForm, candidateName: event.target.value })}/></label><label>Job-related skills<input value={briefForm.skills} onChange={event => setBriefForm({ ...briefForm, skills: event.target.value })}/></label><label>Interview stage<select value={briefForm.interviewStage} onChange={event => setBriefForm({ ...briefForm, interviewStage: event.target.value })}><option>Recruiter screen</option><option>Technical</option><option>Hiring manager</option><option>Final</option></select></label><button className="button-primary full" disabled={busy}>{busy ? 'Preparing brief…' : 'Generate interview brief'} <ArrowRight size={16}/></button></form>
      </section>
    </div>

    {brief && <section className="panel interview-brief"><div className="panel-heading"><div><div className="eyebrow">GENERATED BRIEF</div><h3>Interview preparation</h3></div><CalendarClock/></div><div className="brief-columns"><div><h4>Suggested agenda</h4><ol>{brief.agenda?.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ol><h4>Evaluation areas</h4><ul>{brief.evaluationAreas?.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul></div><div><h4>Structured questions</h4>{brief.questions?.map((question, index) => <article className="brief-question" key={index}><b>{index + 1}. {question.question}</b><p><strong>Listen for:</strong> {question.whatToListenFor}</p></article>)}<div className="notice notice-info">{brief.fairnessReminder}</div></div></div></section>}
  </div>;
}
