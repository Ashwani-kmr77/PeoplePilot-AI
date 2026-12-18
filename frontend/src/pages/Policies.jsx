import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle, BookOpen, CheckCircle2, Eye, FileText, LoaderCircle,
  RefreshCw, Search, ShieldCheck, Sparkles, Trash2, Upload, X
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import ChatWidget from '../components/ChatWidget';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

function formatBytes(bytes = 0) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value) {
  if (!value) return 'Available in knowledge base';
  return new Date(value).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function Policies() {
  const { user } = useAuth();
  const isManager = ['admin', 'hr'].includes(String(user?.role || '').toLowerCase());
  const fileInput = useRef(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const [query, setQuery] = useState(searchParams.get('search') || '');
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const loadDocuments = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    else setRefreshing(true);
    setError('');
    try {
      const { data } = await api.get('/policies/documents');
      setDocuments(Array.isArray(data.documents) ? data.documents : []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not load policy documents. Check that the AI service is running.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadDocuments(); }, [loadDocuments]);

  const filtered = useMemo(() => documents.filter(document =>
    `${document.title} ${document.filename} ${document.type}`.toLowerCase().includes(query.toLowerCase())
  ), [documents, query]);

  const updateQuery = value => {
    setQuery(value);
    setSearchParams(value ? { search: value } : {});
  };

  const uploadDocument = async event => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    const allowed = /\.(pdf|md|txt)$/i.test(file.name);
    if (!allowed) {
      setError('Choose a PDF, Markdown (.md), or text (.txt) policy document.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('The selected file is larger than 10 MB.');
      return;
    }
    const body = new FormData();
    body.append('document', file);
    setUploading(true);
    setError('');
    setNotice('');
    try {
      const { data } = await api.post('/policies/documents', body);
      setNotice(data.message || `${file.name} uploaded and added to the policy knowledge base.`);
      await loadDocuments(true);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Document upload failed. Please try again.');
    } finally {
      setUploading(false);
    }
  };

  const openPreview = async document => {
    setPreviewLoading(true);
    setPreview({ title: document.title, filename: document.filename, content: '' });
    try {
      const { data } = await api.get(`/policies/documents/${encodeURIComponent(document.filename)}`);
      setPreview(data);
    } catch (requestError) {
      setPreview(null);
      setError(requestError.response?.data?.message || 'Could not open this policy document.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const removeDocument = async document => {
    const confirmed = window.confirm(`Remove ${document.filename} from the policy knowledge base?`);
    if (!confirmed) return;
    setError('');
    setNotice('');
    try {
      const { data } = await api.delete(`/policies/documents/${encodeURIComponent(document.filename)}`);
      setNotice(data.message || 'Policy document removed.');
      await loadDocuments(true);
      if (preview?.filename === document.filename) setPreview(null);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not remove the policy document.');
    }
  };

  return <div className="page-content">
    <div className="page-heading">
      <div>
        <div className="eyebrow">EMPLOYEE EXPERIENCE · RAG</div>
        <h1>HR knowledge base</h1>
        <p className="muted">Browse the actual policy files used by the PeoplePilot AI assistant.</p>
      </div>
      <div className="heading-actions policy-library-actions">
        {isManager && <>
          <input ref={fileInput} type="file" accept=".pdf,.md,.txt,application/pdf,text/plain,text/markdown" hidden onChange={uploadDocument}/>
          <button className="button-primary" onClick={() => fileInput.current?.click()} disabled={uploading}>
            {uploading ? <LoaderCircle size={17} className="spin"/> : <Upload size={17}/>} {uploading ? 'Uploading…' : 'Upload policy'}
          </button>
        </>}
        <button className="button-secondary" onClick={() => loadDocuments(true)} disabled={refreshing || loading}>
          <RefreshCw size={16} className={refreshing ? 'spin' : ''}/> Refresh
        </button>
      </div>
    </div>

    <section className="policy-assistant-banner">
      <div className="policy-ai-icon"><Sparkles size={25}/></div>
      <div><span className="eyebrow">PEOPLEPILOT AI ASSISTANT</span><h2>Answers grounded in company knowledge.</h2><p>Ask about leave, remote work or workplace guidance. The assistant retrieves passages from the documents listed below and cites the source files.</p></div>
      <div className="policy-shield"><ShieldCheck size={34}/><small>Source-aware<br/>responses</small></div>
    </section>

    {error && <div className="notice notice-error" role="alert"><AlertCircle size={16}/> {error}</div>}
    {notice && <div className="notice notice-success" role="status"><CheckCircle2 size={16}/> {notice}<button className="notice-close" onClick={() => setNotice('')} aria-label="Dismiss notice"><X size={15}/></button></div>}

    <section className="panel">
      <div className="panel-heading policy-doc-heading">
        <div><div className="eyebrow">REFERENCE LIBRARY</div><h3>Available policy documents</h3><p className="muted policy-count">{loading ? 'Checking the knowledge base…' : `${documents.length} document${documents.length === 1 ? '' : 's'} available to RAG`}</p></div>
        <div className="table-search"><Search size={16}/><input placeholder="Search policy library…" value={query} onChange={event => updateQuery(event.target.value)}/></div>
      </div>

      {loading ? <div className="policy-library-state"><LoaderCircle className="spin" size={22}/> Loading documents from the AI knowledge base…</div> :
        filtered.length > 0 ? <div className="document-grid">{filtered.map((document, index) => {
          const colors = ['blue', 'purple', 'green', 'orange'];
          return <article className={`document-card document-${colors[index % colors.length]}`} key={document.filename}>
            <div className="document-card-top"><div className="doc-icon"><FileText size={21}/></div><span className={`document-type-badge ${document.indexed ? 'indexed' : 'not-indexed'}`}>{document.indexed ? 'RAG indexed' : 'No readable text'}</span></div>
            <b>{document.title}</b>
            <p>{document.sections || 0} section{document.sections === 1 ? '' : 's'} · {document.type} file · {formatBytes(document.sizeBytes)}</p>
            <small>{document.filename}</small>
            <small>Updated {formatDate(document.updatedAt)}</small>
            <div className="document-card-actions">
              <button className="button-secondary button-small" onClick={() => openPreview(document)}><Eye size={14}/> View document</button>
              {isManager && <button className="icon-button document-delete" onClick={() => removeDocument(document)} title="Remove document" aria-label={`Remove ${document.filename}`}><Trash2 size={16}/></button>}
            </div>
          </article>;
        })}</div> : <div className="policy-library-empty">
          <div className="policy-empty-icon"><BookOpen size={25}/></div>
          <h3>{query ? 'No matching policy documents' : 'No policy documents found'}</h3>
          <p>{query ? 'Try a different search term.' : isManager ? 'Upload company-approved PDF, Markdown or text policies. The assistant will use them in RAG as soon as they are added.' : 'Your HR team has not uploaded any policy documents yet. Please contact HR.'}</p>
          {!query && isManager && <button className="button-primary" onClick={() => fileInput.current?.click()} disabled={uploading}><Upload size={16}/> Upload your first policy</button>}
        </div>}

      <div className="notice notice-info policy-library-note"><ShieldCheck size={16}/><span>Only readable text can be indexed. Text-based PDFs, Markdown and TXT files are supported up to 10 MB. Scanned image-only PDFs need OCR before they can be searched. Documents are stored in <code>ai-service/knowledge_base</code>.</span></div>
    </section>
    <ChatWidget/>

    {preview && <div className="modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setPreview(null); }}>
      <section className="review-modal policy-preview-modal" role="dialog" aria-modal="true" aria-labelledby="policy-preview-title">
        <div className="modal-heading"><div><div className="eyebrow">POLICY DOCUMENT</div><h3 id="policy-preview-title">{preview.title}</h3><small className="muted">{preview.filename}</small></div><button className="icon-button" onClick={() => setPreview(null)} aria-label="Close preview"><X/></button></div>
        {previewLoading ? <div className="policy-library-state"><LoaderCircle className="spin" size={22}/> Opening document…</div> : <pre className="policy-document-preview">{preview.content}</pre>}
      </section>
    </div>}
  </div>;
}
