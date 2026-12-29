import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function RegisterPage() {
  const { register } = useApp();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    contact: '',
    address: '',
    password: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-shell">
      <div className="auth-card glass-light">
        <div style={{ textAlign: 'center', marginBottom: 22 }}>
          <h1 className="font-serif" style={{ margin: '0 0 6px', fontSize: '1.9rem' }}>Create Account</h1>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.9rem' }}>
            Join Krishva Homemade Chocolates
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <input className="input" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label">Address</label>
            <input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
          </div>

          {error && (
            <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(35,20,14,0.08)', fontSize: '0.84rem', marginBottom: 14 }}>
              {error}
            </div>
          )}

          <button type="submit" className="btn btn-primary btn-lg" style={{ width: '100%' }} disabled={loading}>
            <UserPlus size={16} /> {loading ? 'Creating...' : 'Create Account'}
          </button>
        </form>

        <p className="text-muted" style={{ textAlign: 'center', fontSize: '0.86rem', margin: '18px 0 0' }}>
          Already have an account? <Link to="/login" style={{ fontWeight: 700, textDecoration: 'underline' }}>Sign in</Link>
        </p>
      </div>
    </div>
  );
}
