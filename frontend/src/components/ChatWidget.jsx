import { useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, Sparkles, X, RotateCcw, FileText } from 'lucide-react';
import api from '../services/api';

const welcome = { role: 'assistant', content: 'Hello! Ask me about a company policy, leave process, remote work or workplace guidance. I will show the policy sources used for my answer.' };

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState([welcome]);
  const [historyReady, setHistoryReady] = useState(false);
  const messageEnd = useRef(null);

  useEffect(() => {
    let active = true;
    api.get('/chat/history').then(({ data }) => {
      if (!active) return;
      setMessages(data.messages?.length ? data.messages : [welcome]);
    }).catch(() => { if (active) setMessages([welcome]); }).finally(() => { if (active) setHistoryReady(true); });
    return () => { active = false; };
  }, []);

  useEffect(() => { messageEnd.current?.scrollIntoView({ behavior: 'smooth', block: 'end' }); }, [messages, open, busy]);

  const send = async event => {
    event.preventDefault();
    const message = input.trim();
    if (!message || busy) return;
    setMessages(previous => [...previous, { role: 'user', content: message }]);
    setInput(''); setBusy(true);
    try {
      const { data } = await api.post('/chat', { message });
      setMessages(previous => [...previous, { role: 'assistant', content: data.answer, sources: data.sources, grounded: data.grounded }]);
    } catch (error) {
      setMessages(previous => [...previous, { role: 'assistant', content: error.response?.data?.message || 'I could not reach the policy assistant. Please check the AI service and Gemini configuration.' }]);
    } finally { setBusy(false); }
  };

  const clearHistory = async () => {
    if (busy) return;
    try { await api.delete('/chat/history'); setMessages([welcome]); }
    catch { setMessages(previous => [...previous, { role: 'assistant', content: 'I could not clear conversation history. Please try again.' }]); }
  };

  return <>
    <button className="chat-fab" onClick={() => setOpen(value => !value)} aria-label="Open HR assistant" aria-expanded={open}>{open ? <X size={22}/> : <MessageCircle size={22}/>}<span/></button>
    {open && <section className="chat-panel" aria-label="HR policy assistant">
      <header><div className="chat-avatar"><Sparkles size={18}/></div><div><b>PeoplePilot Assistant</b><small><i/>{historyReady ? 'Policy knowledge assistant' : 'Loading conversation…'}</small></div><button className="icon-button" onClick={clearHistory} title="Clear chat history" aria-label="Clear chat history"><RotateCcw size={16}/></button><button className="icon-button" onClick={() => setOpen(false)} aria-label="Close assistant"><X size={18}/></button></header>
      <div className="chat-messages">{messages.map((message, index) => <div className={`chat-message ${message.role}`} key={`${index}-${message.content.slice(0, 16)}`}><div>{message.content}</div>{message.sources?.length > 0 && <div className="chat-sources"><b><FileText size={13}/> Sources used</b>{message.sources.map((source, sourceIndex) => <small key={`${source.file}-${source.chunk}-${sourceIndex}`}>{source.file} · section {source.chunk}</small>)}</div>}{message.role === 'assistant' && typeof message.grounded === 'boolean' && <small className={`grounding-label ${message.grounded ? 'grounded' : 'not-grounded'}`}>{message.grounded ? 'Based on retrieved policy text' : 'No relevant policy source found'}</small>}</div>)}{busy && <div className="chat-message assistant thinking-message"><span className="thinking-dots">•••</span> Checking policy documents…</div>}<div ref={messageEnd}/></div>
      <form onSubmit={send} className="chat-compose"><input value={input} onChange={event => setInput(event.target.value)} placeholder="Ask about leave, remote work…" maxLength={4000} aria-label="Ask a policy question"/><button className="primary-icon" disabled={busy || !input.trim()} aria-label="Send message"><Send size={17}/></button></form>
      <div className="chat-disclaimer">Answers use sample policy files. Confirm important matters with HR.</div>
    </section>}
  </>;
}
