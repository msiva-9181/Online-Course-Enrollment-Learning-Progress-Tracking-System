import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { GraduationCap } from 'lucide-react';
import { Button } from '../components/Button.jsx';
import { Input } from '../components/Input.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

export function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: 'ada@student.demo', password: 'Password123!' });
  const [loading, setLoading] = useState(false);
  const from = location.state?.from?.pathname || '/dashboard';

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    try {
      const payload = await login(form);
      showToast(payload.message);
      navigate(from, { replace: true });
    } catch (error) {
      showToast(error.message, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <div className="auth-brand">
          <GraduationCap size={34} />
          <div>
            <h1>LearnTrack</h1>
            <p>Sign in to manage courses, progress, and analytics.</p>
          </div>
        </div>
        <form className="stacked-form" onSubmit={handleSubmit}>
          <Input label="Email" type="email" required value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
          <Input label="Password" type="password" required value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
          <Button type="submit" disabled={loading}>{loading ? 'Signing in...' : 'Login'}</Button>
        </form>
        <p className="auth-switch">
          New learner? <Link to="/register">Create an account</Link>
        </p>
        <div className="demo-logins">
          <strong>Demo password: Password123!</strong>
          <span>ada@student.demo, noah@academy.demo, omar@academy.demo, iris@academy.demo</span>
        </div>
      </section>
    </main>
  );
}

