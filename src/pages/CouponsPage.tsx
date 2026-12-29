import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Copy, Tag } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { Coupon } from '../lib/types';

export function CouponsPage() {
  const { isAuthenticated, toast } = useApp();
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .getActiveCoupons()
      .then((list) => setCoupons(Array.isArray(list) ? list : []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Unable to load offers.'))
      .finally(() => setLoading(false));
  }, []);

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code);
    toast(`Copied coupon code: ${code}`);
  };

  return (
    <div className="container page-section">
      <div style={{ marginBottom: 28 }}>
        <span className="badge" style={{ marginBottom: 10 }}>Exclusive Offers</span>
        <h1 className="font-serif" style={{ fontSize: '2.1rem', margin: '0 0 8px' }}>
          Coupons & Privileges
        </h1>
        <p className="text-muted" style={{ margin: 0 }}>
          Apply any active code directly in your cart before checkout.
        </p>
      </div>

      {loading ? (
        <div className="panel glass-light">Loading active offers...</div>
      ) : error ? (
        <div className="panel glass-light" style={{ textAlign: 'center', padding: '44px 20px' }}>
          <p className="text-muted" style={{ margin: '0 0 16px' }}>
            {!isAuthenticated ? 'Sign in to view your available coupon offers.' : error}
          </p>
          {!isAuthenticated && <Link to="/login" className="btn btn-primary btn-sm">Sign In</Link>}
        </div>
      ) : coupons.length === 0 ? (
        <div className="panel glass-light" style={{ textAlign: 'center', padding: '44px 20px' }}>
          <p className="text-muted" style={{ margin: 0 }}>No active coupons at the moment. Check back soon!</p>
        </div>
      ) : (
        <div className="three-col">
          {coupons.map((c) => (
            <div key={c.id} className="panel glass-dark" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <Tag size={20} />
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <span className="badge" style={{ background: 'rgba(250,246,240,0.16)', color: 'var(--cream)', borderColor: 'rgba(250,246,240,0.28)' }}>
                    {(c.nthOrder ?? 0) === 0 ? 'All Orders' : `Order #${c.nthOrder}`}
                  </span>
                  <span className="badge" style={{ background: 'rgba(250,246,240,0.16)', color: 'var(--cream)', borderColor: 'rgba(250,246,240,0.28)' }}>
                    ₹{Number(c.discount || 0).toFixed(0)} OFF
                  </span>
                </div>
              </div>
              <div>
                <h2 className="font-serif" style={{ margin: '0 0 6px', fontSize: '1.55rem', letterSpacing: '0.04em' }}>
                  {c.code}
                </h2>
                <p style={{ margin: 0, fontSize: '0.9rem', color: 'rgba(250,246,240,0.78)' }}>
                  {c.description}
                </p>
              </div>
              <button type="button" className="btn btn-cream btn-sm" style={{ marginTop: 'auto' }} onClick={() => copyCode(c.code)}>
                <Copy size={14} /> Copy Code
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
