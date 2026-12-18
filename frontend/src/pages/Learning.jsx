import { useEffect, useState } from 'react';
import { BookOpenCheck, BrainCircuit, CheckCircle2, GraduationCap, Sparkles, History, RotateCcw } from 'lucide-react';
import api from '../services/api';

export default function Learning() {
  const [role, setRole] = useState('Full Stack Developer');
  const [skills, setSkills] = useState('JavaScript, React, Node.js');
  const [level, setLevel] = useState('Intermediate');
  const [path, setPath] = useState(null);
  const [history, setHistory] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [topic, setTopic] = useState('REST API design');
  const [quiz, setQuiz] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const loadHistory = async () => {
    try { const { data } = await api.get('/learning/paths'); setHistory(data.paths || []); }
    catch { /* The generator remains usable if history cannot be loaded. */ }
  };
  useEffect(() => { loadHistory(); }, []);

  const generate = async event => {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const { data } = await api.post('/learning/path', { targetRole: role, currentSkills: skills.split(',').map(value => value.trim()).filter(Boolean), experienceLevel: level });
      setPath(data.path.path); await loadHistory();
    } catch (error) { setError(error.response?.data?.message || 'Learning path generation failed. Check your Gemini API configuration.'); }
    finally { setBusy(false); }
  };

  const makeQuiz = async () => {
    if (!topic.trim()) { setError('Enter a quiz topic first.'); return; }
    setBusy(true); setError('');
    try {
      const { data } = await api.post('/learning/quiz', { topic, difficulty: level });
      setQuiz(data.quiz); setAnswers({}); setSubmitted(false);
    } catch (error) { setError(error.response?.data?.message || 'Quiz generation failed.'); }
    finally { setBusy(false); }
  };

  const checkQuiz = () => {
    if (!quiz) return;
    if (Object.keys(answers).length !== quiz.questions.length) { setError('Answer all five questions before checking your score.'); return; }
    setError(''); setSubmitted(true);
  };

  const restorePath = saved => { setPath(saved.path); setRole(saved.targetRole); setSkills((saved.currentSkills || []).join(', ')); };
  const score = quiz?.questions?.filter((question, index) => answers[index] === question.correctIndex).length || 0;

  return <div className="page-content">
    <div className="page-heading"><div><div className="eyebrow">LEARNING INTELLIGENCE</div><h1>Learning studio</h1><p className="muted">Turn skill gaps into practical, measurable development plans.</p></div><div className="heading-icon"><GraduationCap size={26}/></div></div>
    {error && <div className="notice notice-error">{error}</div>}
    <div className="learning-layout">
      <section className="panel learning-generator"><div className="panel-heading"><div><div className="eyebrow">PERSONALISED DEVELOPMENT</div><h3><Sparkles className="inline-spark"/> Build a learning path</h3></div></div><p className="muted">Tell Gemini the target role, current skills and experience level.</p>
        <form onSubmit={generate} className="stack-form"><label>Target role<input value={role} onChange={event => setRole(event.target.value)} required maxLength={100}/></label><label>Current skills<input value={skills} onChange={event => setSkills(event.target.value)} maxLength={500}/><small>Separate skills with commas.</small></label><label>Experience level<select value={level} onChange={event => setLevel(event.target.value)}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label><button className="button-primary full" disabled={busy}>{busy ? 'Building your plan…' : 'Generate learning path'} <Sparkles size={16}/></button></form>
      </section>
      <section className="panel learning-result"><div className="panel-heading"><div><div className="eyebrow">YOUR DEVELOPMENT PLAN</div><h3>{path?.summary ? 'Your recommended path' : 'A clearer path starts here'}</h3></div><div className="result-icon"><BrainCircuit/></div></div>
        {path ? <><p className="muted">{path.summary}</p><div className="gap-chips">{(path.skillGaps || []).map(item => <span key={item}>{item}</span>)}</div><div className="week-list">{(path.weeks || []).map(week => <article className="week-card" key={week.week}><div className="week-number">W{week.week}</div><div><b>{week.focus}</b><ul>{(week.tasks || []).map(task => <li key={task}>{task}</li>)}</ul><small><CheckCircle2 size={14}/> Deliverable: {week.deliverable}</small></div></article>)}</div><h4>Success metrics</h4><ul className="plain-list">{(path.successMetrics || []).map(item => <li key={item}>{item}</li>)}</ul></> : <div className="empty-illustration"><div><BookOpenCheck size={34}/></div><b>Your plan will appear here</b><span>Start with a target role and current skills.</span></div>}
      </section>
    </div>

    <section className="panel saved-learning-panel"><div className="panel-heading"><div><div className="eyebrow">PERSONAL HISTORY</div><h3><History className="inline-spark"/> Saved learning paths</h3></div><button className="button-secondary" onClick={loadHistory}><RotateCcw size={15}/> Refresh</button></div>
      {history.length ? <div className="saved-path-list">{history.map(item => <button className="saved-path-item" key={item._id} onClick={() => restorePath(item)}><span><b>{item.targetRole}</b><small>{new Date(item.createdAt).toLocaleDateString()} · {(item.currentSkills || []).slice(0, 3).join(', ')}</small></span><span>View path ↗</span></button>)}</div> : <p className="empty-state">Generated learning paths will be saved here for your account.</p>}
    </section>

    <section className="panel quiz-panel"><div className="panel-heading"><div><div className="eyebrow">KNOWLEDGE CHECK</div><h3>AI quiz generator</h3></div><div className="quiz-icon"><BrainCircuit/></div></div>
      <div className="quiz-controls"><label>Quiz topic<input value={topic} onChange={event => setTopic(event.target.value)} maxLength={120}/></label><button className="button-secondary" onClick={makeQuiz} disabled={busy}>{busy ? 'Generating…' : 'Generate 5-question quiz'}</button></div>
      {quiz && <div className="quiz-questions"><h4>{quiz.title}</h4>{quiz.questions?.map((question, index) => <article className="quiz-question" key={index}><b>{index + 1}. {question.question}</b><div className="quiz-options">{question.options.map((option, optionIndex) => <label key={optionIndex} className={submitted && optionIndex === question.correctIndex ? 'correct-option' : submitted && answers[index] === optionIndex ? 'incorrect-option' : ''}><input type="radio" name={`q${index}`} checked={answers[index] === optionIndex} onChange={() => setAnswers({ ...answers, [index]: optionIndex })} disabled={submitted}/>{option}</label>)}</div>{submitted && <p className="answer-explain">{answers[index] === question.correctIndex ? 'Correct. ' : 'Not quite. '}{question.explanation}</p>}</article>)}
        {!submitted ? <button className="button-primary" onClick={checkQuiz} disabled={busy}>Check answers ({Object.keys(answers).length}/5)</button> : <div className="quiz-result"><b>Your score: {score} / {quiz.questions.length}</b><span>{score >= 4 ? 'Great work!' : 'Review the explanations and try another quiz.'}</span><button className="button-secondary" onClick={makeQuiz} disabled={busy}>Generate another quiz</button></div>}
      </div>}
    </section>
  </div>;
}
