import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, BriefcaseBusiness, FileUp, Plus, Search, UserRoundSearch, X, Eye, RefreshCw } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import api from '../services/api';

const candidateStatuses = ['New', 'Reviewing', 'Shortlisted', 'Interview', 'Offer', 'Hired', 'Rejected'];
const jobStatuses = ['Open', 'On hold', 'Closed'];

export default function Recruitment() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [jobs, setJobs] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [jobId, setJobId] = useState('');
  const [file, setFile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [message, setMessage] = useState({ type: '', text: '' });
  const [query, setQuery] = useState(searchParams.get('search') || '');
  const [statusFilter, setStatusFilter] = useState('All');
  const [newJob, setNewJob] = useState(false);
  const [selected, setSelected] = useState(null);
  const [jobForm, setJobForm] = useState({ title: '', department: 'Engineering', location: 'Hybrid', employmentType: 'Full-time', description: '', requiredSkills: 'React, JavaScript', minExperience: 0 });
  const [review, setReview] = useState({ status: 'New', reviewerNotes: '' });

  const load = async () => {
    const [jobResponse, candidateResponse] = await Promise.all([api.get('/jobs'), api.get('/candidates')]);
    setJobs(jobResponse.data.jobs || []);
    setCandidates(candidateResponse.data.candidates || []);
  };

  useEffect(() => { load().catch(error => setMessage({ type: 'error', text: error.response?.data?.message || 'Could not load recruitment data.' })); }, []);
  useEffect(() => { setQuery(searchParams.get('search') || ''); }, [searchParams]);

  const filteredCandidates = useMemo(() => candidates.filter(candidate => {
    const matchesStatus = statusFilter === 'All' || candidate.status === statusFilter;
    const haystack = `${candidate.name} ${candidate.email} ${candidate.headline} ${(candidate.skills || []).join(' ')}`.toLowerCase();
    return matchesStatus && haystack.includes(query.toLowerCase());
  }), [candidates, query, statusFilter]);

  const upload = async event => {
    event.preventDefault();
    if (!file) return setMessage({ type: 'error', text: 'Choose a PDF resume first.' });
    setBusy(true); setMessage({ type: '', text: '' });
    const form = new FormData(); form.append('resume', file); if (jobId) form.append('jobId', jobId);
    try {
      const { data } = await api.post('/candidates/upload', form);
      const score = data.matching?.score;
      setMessage({ type: 'success', text: `Resume parsed and ${data.candidate.name} was added${score == null ? '.' : ` with a ${score}% job-match score.`} Verify extracted details against the original PDF.` });
      setFile(null); event.target.reset(); await load();
    } catch (error) { setMessage({ type: 'error', text: error.response?.data?.message || 'Resume upload failed. Check the AI service and Gemini configuration.' }); }
    finally { setBusy(false); }
  };

  const createJob = async event => {
    event.preventDefault(); setBusyAction('create-job');
    try {
      await api.post('/jobs', { ...jobForm, minExperience: Number(jobForm.minExperience) });
      setMessage({ type: 'success', text: 'Job requisition created.' }); setNewJob(false);
      setJobForm({ title: '', department: 'Engineering', location: 'Hybrid', employmentType: 'Full-time', description: '', requiredSkills: '', minExperience: 0 });
      await load();
    } catch (error) { setMessage({ type: 'error', text: error.response?.data?.message || 'Could not create job.' }); }
    finally { setBusyAction(''); }
  };

  const updateJob = async (id, status) => {
    setBusyAction(id);
    try { await api.patch(`/jobs/${id}/status`, { status }); setMessage({ type: 'success', text: 'Job status updated.' }); await load(); }
    catch (error) { setMessage({ type: 'error', text: error.response?.data?.message || 'Could not update job status.' }); }
    finally { setBusyAction(''); }
  };

  const openCandidate = candidate => {
    setSelected(candidate);
    setReview({ status: candidate.status, reviewerNotes: candidate.reviewerNotes || '' });
  };

  const saveReview = async () => {
    if (!selected) return;
    setBusyAction(selected._id);
    try {
      await api.patch(`/candidates/${selected._id}/status`, review);
      setMessage({ type: 'success', text: `Candidate review saved for ${selected.name}.` });
      setSelected(null); await load();
    } catch (error) { setMessage({ type: 'error', text: error.response?.data?.message || 'Could not save candidate review.' }); }
    finally { setBusyAction(''); }
  };

  const updateSearch = value => { setQuery(value); setSearchParams(value ? { search: value } : {}); };

  return <div className="page-content">
    <div className="page-heading"><div><div className="eyebrow">TALENT ACQUISITION</div><h1>Recruitment</h1><p className="muted">Create roles, parse resumes and review job-related candidate evidence.</p></div><button className="button-primary" onClick={() => setNewJob(value => !value)}><Plus size={17}/>{newJob ? 'Close form' : 'Create job'}</button></div>
    {message.text && <div className={`notice ${message.type === 'error' ? 'notice-error' : 'notice-success'}`}>{message.text}<button className="notice-close" onClick={() => setMessage({ type: '', text: '' })} aria-label="Dismiss"><X size={15}/></button></div>}

    <div className="stats-grid compact-stats">
      <div className="mini-stat tone-blue"><BriefcaseBusiness/><div><b>{jobs.filter(job => job.status === 'Open').length}</b><span>Open jobs</span></div></div>
      <div className="mini-stat tone-purple"><UserRoundSearch/><div><b>{candidates.length}</b><span>Total candidates</span></div></div>
      <div className="mini-stat tone-green"><ArrowUpRight/><div><b>{candidates.filter(candidate => candidate.status === 'Interview').length}</b><span>At interview</span></div></div>
    </div>

    {newJob && <form className="panel form-grid job-create-form" onSubmit={createJob}>
      <div className="panel-heading span-2"><div><div className="eyebrow">NEW REQUISITION</div><h3>Create a position</h3></div></div>
      <label>Job title<input required value={jobForm.title} onChange={event => setJobForm({ ...jobForm, title: event.target.value })}/></label>
      <label>Department<input value={jobForm.department} onChange={event => setJobForm({ ...jobForm, department: event.target.value })}/></label>
      <label>Location<input value={jobForm.location} onChange={event => setJobForm({ ...jobForm, location: event.target.value })}/></label>
      <label>Employment type<select value={jobForm.employmentType} onChange={event => setJobForm({ ...jobForm, employmentType: event.target.value })}><option>Full-time</option><option>Part-time</option><option>Contract</option><option>Internship</option></select></label>
      <label>Minimum experience (years)<input type="number" min="0" value={jobForm.minExperience} onChange={event => setJobForm({ ...jobForm, minExperience: event.target.value })}/></label>
      <label className="span-2">Required skills (comma separated)<input value={jobForm.requiredSkills} onChange={event => setJobForm({ ...jobForm, requiredSkills: event.target.value })}/></label>
      <label className="span-2">Job description<textarea rows="3" value={jobForm.description} onChange={event => setJobForm({ ...jobForm, description: event.target.value })}/></label>
      <div className="span-2 form-actions"><button className="button-primary" disabled={busyAction === 'create-job'}>{busyAction === 'create-job' ? 'Saving…' : 'Save position'}</button><button type="button" className="button-secondary" onClick={() => setNewJob(false)}>Cancel</button></div>
    </form>}

    <div className="recruitment-columns">
      <section className="panel upload-panel"><div className="panel-heading"><div><div className="eyebrow">AI-ASSISTED SCREENING</div><h3>Parse a resume</h3></div><div className="upload-icon"><FileUp/></div></div>
        <form onSubmit={upload} className="stack-form"><label className="dropzone"><FileUp size={27}/><b>{file ? file.name : 'Choose a PDF resume'}</b><span>PDF only · up to 5 MB</span><input type="file" accept="application/pdf,.pdf" onChange={event => setFile(event.target.files?.[0] || null)}/></label>
          <label>Match against a job<select value={jobId} onChange={event => setJobId(event.target.value)}><option value="">No specific job</option>{jobs.filter(job => job.status === 'Open').map(job => <option value={job._id} key={job._id}>{job.title}</option>)}</select></label>
          <button className="button-primary full" disabled={busy || !file}>{busy ? 'Parsing resume…' : 'Upload & extract profile'} <ArrowUpRight size={16}/></button>
          <p className="field-help">Gemini extracts information from readable PDF text. HR must verify every field against the original resume.</p>
        </form>
      </section>
      <section className="panel jobs-panel"><div className="panel-heading"><div><div className="eyebrow">OPEN REQUISITIONS</div><h3>Job positions</h3></div><span className="count-chip">{jobs.length} roles</span></div>
        <div className="job-list">{jobs.map(job => <article className="job-row" key={job._id}><div className="job-icon"><BriefcaseBusiness size={19}/></div><div className="job-main"><b>{job.title}</b><small>{job.department} · {job.location} · {job.minExperience || 0}+ yrs</small><div className="skill-tags">{(job.requiredSkills || []).slice(0, 4).map(skill => <span key={skill}>{skill}</span>)}</div></div><select className="status-select job-status-select" value={job.status} disabled={busyAction === job._id} onChange={event => updateJob(job._id, event.target.value)} aria-label={`Status for ${job.title}`}>{jobStatuses.map(status => <option key={status}>{status}</option>)}</select></article>)}{!jobs.length && <div className="empty-state">Create your first job requisition.</div>}</div>
      </section>
    </div>

    <section className="panel candidates-panel"><div className="panel-heading"><div><div className="eyebrow">CANDIDATE DATABASE</div><h3>All candidates</h3></div><div className="table-tools"><div className="table-search"><Search size={16}/><input placeholder="Search name, email or skills…" value={query} onChange={event => updateSearch(event.target.value)}/></div><select className="filter-select" value={statusFilter} onChange={event => setStatusFilter(event.target.value)}><option>All</option>{candidateStatuses.map(status => <option key={status}>{status}</option>)}</select></div></div>
      <div className="table-scroll"><table className="data-table"><thead><tr><th>Candidate</th><th>Skills</th><th>Experience</th><th>Match score</th><th>Status</th><th>Profile</th></tr></thead><tbody>{filteredCandidates.map(candidate => <tr key={candidate._id}><td><div className="table-person"><div className="avatar avatar-soft">{candidate.name?.slice(0, 1)}</div><div><b>{candidate.name}</b><small>{candidate.email || candidate.headline}</small></div></div></td><td><div className="skill-tags">{(candidate.skills || []).slice(0, 3).map(skill => <span key={skill}>{skill}</span>)}</div></td><td>{candidate.experienceYears || 0} yrs</td><td>{candidate.matchScore == null ? '—' : <b className="match-score">{candidate.matchScore}%</b>}</td><td><span className={`status-pill ${candidate.status === 'Hired' ? 'pill-green' : candidate.status === 'Rejected' ? 'pill-red' : candidate.status === 'Interview' ? 'pill-blue' : 'pill-amber'}`}>{candidate.status}</span></td><td><button className="icon-button profile-open" onClick={() => openCandidate(candidate)} aria-label={`View ${candidate.name}`}><Eye size={18}/></button></td></tr>)}{!filteredCandidates.length && <tr><td colSpan="6" className="empty-state">No matching candidates.</td></tr>}</tbody></table></div>
    </section>
    <div className="notice notice-info">Candidate matching is an assistive signal based on job-related skills and stated experience. It must not make hiring or rejection decisions automatically.</div>

    {selected && <div className="modal-backdrop" onClick={event => { if (event.target === event.currentTarget) setSelected(null); }}><section className="review-modal candidate-modal" role="dialog" aria-modal="true" aria-labelledby="candidate-title">
      <div className="modal-heading"><div><div className="eyebrow">CANDIDATE PROFILE</div><h3 id="candidate-title">{selected.name}</h3></div><button className="icon-button" onClick={() => setSelected(null)} aria-label="Close"><X/></button></div>
      <p className="candidate-headline">{selected.headline || 'Candidate profile'}</p>
      <div className="candidate-facts"><div><small>Email</small><b>{selected.email || 'Not extracted'}</b></div><div><small>Experience</small><b>{selected.experienceYears || 0} years</b></div><div><small>Education</small><b>{selected.education || 'Not extracted'}</b></div><div><small>Applied role</small><b>{selected.job?.title || 'General application'}</b></div></div>
      <div className="review-reason"><small>Professional summary</small><p>{selected.summary || 'No summary was extracted.'}</p></div>
      <div className="candidate-skill-list"><small>Extracted skills</small><div className="skill-tags">{(selected.skills || []).map(skill => <span key={skill}>{skill}</span>)}{!selected.skills?.length && <span>No skills extracted</span>}</div></div>
      {selected.matchExplanation && <div className="review-reason"><small>Job-match explanation · {selected.matchScore}%</small><p>{selected.matchExplanation}</p></div>}
      <label className="review-note-label">Review status<select value={review.status} onChange={event => setReview({ ...review, status: event.target.value })}>{candidateStatuses.map(status => <option key={status}>{status}</option>)}</select></label>
      <label className="review-note-label">Reviewer notes<textarea rows="3" value={review.reviewerNotes} onChange={event => setReview({ ...review, reviewerNotes: event.target.value })} placeholder="Record job-related evidence to verify…"/></label>
      <div className="review-actions"><button className="button-secondary" onClick={() => setSelected(null)}>Close</button><button className="button-primary" onClick={saveReview} disabled={Boolean(busyAction)}>{busyAction ? 'Saving…' : 'Save review'}</button></div>
    </section></div>}
  </div>;
}
