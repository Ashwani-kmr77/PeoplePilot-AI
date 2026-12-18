import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck, Sparkles, UserPlus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={user.role === 'employee' ? '/employee-hub' : '/'} replace />;

  const submit = async event => {
    event.preventDefault();
    setError('');
    if (form.password.length < 8) return setError('Use a password with at least 8 characters.');
    if (form.password !== form.confirmPassword) return setError('The passwords do not match.');
    setBusy(true);
    try {
      await register(form.name, form.email, form.password);
      navigate('/employee-hub');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not create your account. Please try again.');
    } finally { setBusy(false); }
  };

  return <main className="login-page">
    <div className="login-visual">
      <div className="login-brand"><div className="brand-mark"><Sparkles /></div><b>PeoplePilot <span>AI</span></b></div>
      <div className="login-visual-copy"><div className="eyebrow"><UserPlus size={14}/> EMPLOYEE SELF-SERVICE</div><h1>Your workday,<br/><em>better connected.</em></h1><p>Create your employee account to manage leave requests, explore learning plans and get answers from company policy guidance.</p><div className="login-metrics"><div><b>01</b><span>Manage time off</span></div><div><b>02</b><span>Grow your skills</span></div><div><b>03</b><span>Find policy guidance</span></div></div></div>
      <div className="login-visual-footer"><ShieldCheck size={15}/> Secure employee access · Demo environment</div>
    </div>
    <div className="login-form-wrap"><form className="login-form" onSubmit={submit}>
      <div className="mobile-login-brand"><Sparkles/> PeoplePilot <span>AI</span></div>
      <div className="eyebrow">CREATE YOUR ACCOUNT</div><h2>Join your employee workspace</h2><p className="muted">Create an employee account using your work details.</p>
      <label>Full name<input autoComplete="name" value={form.name} onChange={event => setForm({ ...form, name: event.target.value })} required maxLength={100}/></label>
      <label>Work email<input type="email" autoComplete="email" value={form.email} onChange={event => setForm({ ...form, email: event.target.value })} required maxLength={160}/></label>
      <label>Password<input type="password" autoComplete="new-password" value={form.password} onChange={event => setForm({ ...form, password: event.target.value })} required minLength={8}/></label>
      <label>Confirm password<input type="password" autoComplete="new-password" value={form.confirmPassword} onChange={event => setForm({ ...form, confirmPassword: event.target.value })} required minLength={8}/></label>
      {error && <div className="form-error">{error}</div>}
      <button className="button-primary full" disabled={busy}>{busy ? 'Creating account…' : 'Create employee account'} <ArrowRight size={17}/></button>
      <div className="register-notice">Self-registration creates an Employee account. HR and Admin access must be assigned by an administrator.</div>
      <div className="register-switch">Already have an account? <Link to="/login">Sign in</Link></div>
    </form></div>
  </main>;
}
