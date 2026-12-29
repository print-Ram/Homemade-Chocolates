import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function LoginPage() {
  const { login, toast } = useApp();
  const navigate = useNavigate();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(username, password);
      const role = sessionStorage.getItem('role');
      navigate(role === 'ADMIN' ? '/admin' : '/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid credentials. Please try again.');
      toast('Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card glass-light">
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <img
            src="/krishva_logo.jpg"
            alt="Krishva Chocolates"
            style={{ width: 62, height: 62, borderRadius: '50%', margin: '0 auto 14px', objectFit: 'cover', border: '1.5px solid var(--cocoa)' }}
          />
          <h1 className="font-serif" style={{ margin: '0 0 6px', fontSize: '1.9rem' }}>Welcome Back</h1>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
            Sign in to Krishva Homemade Chocolates
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">Email or Username</label>
            <input
              id="login-email"
              name="username"
              autoComplete="username"
              className="input"
              placeholder="Enter your email or username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="login-password">Password</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              className="input"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error && (
            <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(35,20,14,0.08)', fontSize: '0.84rem', marginBottom: 14 }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
            <Lock size={16} /> {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="text-muted" style={{ textAlign: 'center', fontSize: '0.86rem', margin: '18px 0 0' }}>
          New to Krishva? <Link to="/register" style={{ fontWeight: 700, textDecoration: 'underline' }}>Create an account</Link>
        </p>
      </div>
    </div>
  );
}
