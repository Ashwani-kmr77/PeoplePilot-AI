import { useEffect, useMemo, useState } from 'react';
import { CalendarCheck, Check, Clock3, RefreshCw, Search, ShieldAlert, X } from 'lucide-react';
import api from '../services/api';

const filters = ['All', 'Pending', 'Approved', 'Declined'];
const dateLabel = value => new Date(value).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });

export default function LeaveManagement() {
  const [leaves, setLeaves] = useState([]);
  const [filter, setFilter] = useState('Pending');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(null);
  const [reviewNote, setReviewNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyId, setBusyId] = useState('');
  const [notice, setNotice] = useState({ type: '', text: '' });

  const load = async () => {
    setBusy(true);
    try { const { data } = await api.get('/leaves'); setLeaves(data.leaves || []); }
    catch (error) { setNotice({ type: 'error', text: error.response?.data?.message || 'Unable to load leave requests.' }); }
    finally { setBusy(false); }
  };

  useEffect(() => { load(); }, []);

  const counts = useMemo(() => ({
    All: leaves.length,
    Pending: leaves.filter(item => item.status === 'Pending').length,
    Approved: leaves.filter(item => item.status === 'Approved').length,
    Declined: leaves.filter(item => item.status === 'Declined').length
  }), [leaves]);

  const visible = useMemo(() => leaves.filter(item => {
    const matchesStatus = filter === 'All' || item.status === filter;
    const haystack = `${item.employeeName} ${item.type} ${item.reason} ${item.employee?.email || ''}`.toLowerCase();
    return matchesStatus && haystack.includes(query.toLowerCase());
  }), [leaves, filter, query]);

  const decide = async status => {
    if (!selected || busyId) return;
    setBusyId(selected._id);
    try {
      await api.patch(`/leaves/${selected._id}/status`, { status, reviewNote });
      setNotice({ type: 'success', text: `Leave request ${status.toLowerCase()} successfully.` });
      setSelected(null); setReviewNote('');
      await load();
    } catch (error) {
      setNotice({ type: 'error', text: error.response?.data?.message || 'Could not update this leave request.' });
    } finally { setBusyId(''); }
  };

  return <div className="page-content">
    <div className="page-heading">
      <div><div className="eyebrow">PEOPLE OPERATIONS · APPROVALS</div><h1>Leave management</h1><p className="muted">Review employee time-off requests and record a clear decision.</p></div>
      <button className="button-secondary" onClick={load} disabled={busy}><RefreshCw size={17} className={busy ? 'spin' : ''}/> Refresh</button>
    </div>
    {notice.text && <div className={`notice ${notice.type === 'error' ? 'notice-error' : 'notice-success'}`}>{notice.text}<button className="notice-close" onClick={() => setNotice({ type: '', text: '' })} aria-label="Dismiss message"><X size={16}/></button></div>}

    <div className="leave-summary-grid">
      <article className="leave-summary-card leave-pending"><span>Pending review</span><strong>{counts.Pending}</strong><small>Awaiting HR decision</small><Clock3/></article>
      <article className="leave-summary-card leave-approved"><span>Approved</span><strong>{counts.Approved}</strong><small>Confirmed requests</small><Check/></article>
      <article className="leave-summary-card leave-declined"><span>Declined</span><strong>{counts.Declined}</strong><small>Requests not approved</small><ShieldAlert/></article>
      <article className="leave-summary-card leave-total"><span>Total requests</span><strong>{counts.All}</strong><small>All time-off requests</small><CalendarCheck/></article>
    </div>

    <section className="panel leave-management-panel">
      <div className="panel-heading leave-toolbar">
        <div><div className="eyebrow">REQUEST INBOX</div><h3>Employee leave requests</h3></div>
        <div className="table-search"><Search size={16}/><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Search employee or leave type…"/></div>
      </div>
      <div className="leave-filter-tabs" role="tablist" aria-label="Filter leave requests">
        {filters.map(item => <button key={item} className={filter === item ? 'active' : ''} onClick={() => setFilter(item)}>{item}<span>{counts[item]}</span></button>)}
      </div>
      <div className="table-scroll">
        <table className="data-table leave-table">
          <thead><tr><th>Employee</th><th>Leave type</th><th>Dates</th><th>Reason</th><th>Status</th><th>Review</th></tr></thead>
          <tbody>{visible.map(item => <tr key={item._id}>
            <td><div className="table-person"><div className="avatar avatar-soft">{(item.employeeName || 'E').slice(0, 1).toUpperCase()}</div><div><b>{item.employeeName}</b><small>{item.employee?.email || 'Employee account'}</small></div></div></td>
            <td><span className="leave-type-chip">{item.type}</span></td>
            <td><b>{dateLabel(item.startDate)}</b><small className="table-subline">to {dateLabel(item.endDate)}</small></td>
            <td className="leave-reason-cell">{item.reason || 'No reason provided'}</td>
            <td><span className={`status-pill ${item.status === 'Approved' ? 'pill-green' : item.status === 'Declined' ? 'pill-red' : 'pill-amber'}`}>{item.status}</span></td>
            <td>{item.status === 'Pending' ? <button className="button-primary button-small" onClick={() => { setSelected(item); setReviewNote(''); }}>Review request</button> : <span className="reviewed-by">{item.reviewedBy?.name ? `By ${item.reviewedBy.name}` : 'Reviewed'}</span>}</td>
          </tr>)}
          {!visible.length && <tr><td colSpan="6" className="empty-state">{busy ? 'Loading requests…' : 'No leave requests match this filter.'}</td></tr>}</tbody>
        </table>
      </div>
    </section>

    {selected && <div className="modal-backdrop" role="presentation" onClick={event => { if (event.target === event.currentTarget && !busyId) setSelected(null); }}>
      <section className="review-modal" role="dialog" aria-modal="true" aria-labelledby="review-title">
        <div className="modal-heading"><div><div className="eyebrow">HR REVIEW</div><h3 id="review-title">Review leave request</h3></div><button className="icon-button" onClick={() => setSelected(null)} aria-label="Close review"><X/></button></div>
        <div className="review-employee"><div className="avatar avatar-indigo">{(selected.employeeName || 'E').slice(0, 1)}</div><div><b>{selected.employeeName}</b><small>{selected.employee?.email || 'Employee'}</small></div></div>
        <div className="review-detail-grid"><div><small>Leave type</small><b>{selected.type}</b></div><div><small>Duration</small><b>{dateLabel(selected.startDate)} – {dateLabel(selected.endDate)}</b></div></div>
        <div className="review-reason"><small>Employee reason</small><p>{selected.reason || 'No reason provided.'}</p></div>
        <label className="review-note-label">Reviewer note (optional)<textarea rows="3" value={reviewNote} onChange={event => setReviewNote(event.target.value)} placeholder="Add a short note for the employee…"/></label>
        <div className="review-actions"><button className="button-secondary" disabled={Boolean(busyId)} onClick={() => decide('Declined')}><X size={16}/> Decline</button><button className="button-primary" disabled={Boolean(busyId)} onClick={() => decide('Approved')}><Check size={16}/> {busyId ? 'Saving…' : 'Approve leave'}</button></div>
      </section>
    </div>}
  </div>;
}
