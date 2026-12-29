import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Truck } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { Order } from '../lib/types';

export function OrdersPage() {
  const { user, isAuthenticated } = useApp();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api
      .getMyOrders()
      .then((list) => setOrders(Array.isArray(list) ? list : []))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to load orders.'))
      .finally(() => setLoading(false));
  }, [user?.user_id]);

  if (!isAuthenticated) {
    return (
      <div className="container page-section">
        <div className="panel glass-light" style={{ textAlign: 'center', padding: '56px 24px' }}>
          <h1 className="font-serif" style={{ margin: '0 0 8px' }}>Sign In to View Orders</h1>
          <p className="text-muted" style={{ margin: '0 0 20px' }}>Track your past and active chocolate deliveries.</p>
          <Link to="/login" className="btn btn-primary">Sign In</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <h1 className="font-serif" style={{ fontSize: '2.1rem', margin: '0 0 24px' }}>My Orders</h1>

      {loading ? (
        <div className="panel glass-light">Loading orders...</div>
      ) : error ? (
        <div className="panel glass-light" style={{ textAlign: 'center', padding: '44px 20px' }}>
          <p style={{ margin: 0 }}>{error}</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="panel glass-light" style={{ textAlign: 'center', padding: '56px 24px' }}>
          <Package size={40} style={{ margin: '0 auto 12px', color: 'var(--cocoa-muted)' }} />
          <h3 className="font-serif" style={{ margin: '0 0 6px' }}>No orders yet</h3>
          <p className="text-muted" style={{ margin: '0 0 18px' }}>Your sweet deliveries will appear here.</p>
          <Link to="/" className="btn btn-primary">Shop Now</Link>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {orders.map((order) => (
            <div key={order.order_id} className="panel glass-light">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, paddingBottom: 14, borderBottom: '1px solid var(--cream-line)' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <h3 className="font-serif" style={{ margin: 0 }}>{order.order_id}</h3>
                    <span className="badge badge-dark">{order.status}</span>
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.82rem', marginTop: 4 }}>
                    Placed on {order.orderDate ? new Date(order.orderDate).toLocaleString() : '—'}
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="font-serif" style={{ fontSize: '1.35rem', fontWeight: 700 }}>
                    ₹{Number(order.totalPrice || 0).toFixed(2)}
                  </div>
                  {order.couponCode && (
                    <div className="text-muted" style={{ fontSize: '0.78rem' }}>Coupon: {order.couponCode}</div>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, marginTop: 14 }}>
                {(order.items || []).map((item, idx) => (
                  <div key={`${item.product_id}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: '0.9rem' }}>
                    <span>
                      <strong>{item.quantity}×</strong> {item.name || item.product_id}
                    </span>
                    <span>₹{((item.price || 0) * item.quantity).toFixed(2)}</span>
                  </div>
                ))}
              </div>

              {order.trackingId && (
                <div
                  style={{
                    marginTop: 16,
                    padding: '12px 16px',
                    borderRadius: 12,
                    background: 'rgba(35, 20, 14, 0.06)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    fontSize: '0.86rem',
                    flexWrap: 'wrap',
                  }}
                >
                  <Truck size={16} />
                  <span>
                    Dispatched via <strong>{order.courierService}</strong> · Tracking ID:{' '}
                    <strong>{order.trackingId}</strong>
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
