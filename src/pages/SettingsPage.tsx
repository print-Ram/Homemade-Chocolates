import React, { useState } from 'react';
import { Bell, MessageCircle, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function SettingsPage() {
  const { settings, updateSettings } = useApp();
  const [form, setForm] = useState(settings);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(form);
  };

  return (
    <div className="container page-section">
      <h1 className="font-serif" style={{ fontSize: '2.1rem', margin: '0 0 8px' }}>Preferences</h1>
      <p className="text-muted" style={{ margin: '0 0 24px' }}>
        Manage notification preferences, WhatsApp Business checkout, and UPI payment details.
      </p>

      <div className="two-col">
        <form onSubmit={save} className="panel glass-light">
          <h2 className="font-serif" style={{ margin: '0 0 18px', fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <MessageCircle size={18} /> WhatsApp Business & Payment QR
          </h2>

          <div className="form-group">
            <label className="form-label" htmlFor="biz-name">Business Display Name</label>
            <input
              id="biz-name"
              name="businessName"
              className="input"
              placeholder="Krishva Homemade Chocolates"
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="wa-number">WhatsApp Business Number (with country code)</label>
            <input
              id="wa-number"
              name="whatsappNumber"
              className="input"
              placeholder="e.g. 919876543210"
              value={form.whatsappNumber}
              onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="upi-id">UPI ID (for Checkout Payment QR)</label>
            <input
              id="upi-id"
              name="upiId"
              className="input"
              placeholder="e.g. krishvachocolates@upi"
              value={form.upiId}
              onChange={(e) => setForm({ ...form, upiId: e.target.value })}
            />
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid var(--cream-line)', margin: '20px 0' }} />

          <h3 className="font-serif" style={{ margin: '0 0 14px', fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Bell size={16} /> Notifications
          </h3>

          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                id="pref-email"
                name="emailNotifications"
                type="checkbox"
                checked={form.emailNotifications}
                onChange={(e) => setForm({ ...form, emailNotifications: e.target.checked })}
              />
              <span>Receive email notifications for seasonal launches and offers</span>
            </label>
          </div>
          <div className="form-group">
            <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
              <input
                id="pref-orders"
                name="orderUpdates"
                type="checkbox"
                checked={form.orderUpdates}
                onChange={(e) => setForm({ ...form, orderUpdates: e.target.checked })}
              />
              <span>Receive order confirmation, dispatch, and tracking updates</span>
            </label>
          </div>

          <button type="submit" className="btn btn-primary">Save Preferences</button>
        </form>

        <div className="panel glass-dark">
          <h2 className="font-serif" style={{ margin: '0 0 12px', fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <ShieldCheck size={18} /> Connected Live Store
          </h2>
          <p style={{ color: 'rgba(250,246,240,0.82)', fontSize: '0.9rem', margin: '0 0 14px' }}>
            All products, orders, addresses, coupons, and reviews are synchronized directly with your
            live Krishva Chocolates backend and Firestore database.
          </p>
          <p style={{ color: 'rgba(250,246,240,0.72)', fontSize: '0.82rem', margin: 0 }}>
            <strong>Note on automated WhatsApp messages:</strong> Checkout redirects customers to your
            WhatsApp Business chat with the full pre-filled order summary &amp; payment request, and
            displays a scannable UPI QR. True server-initiated automated messages sent from the
            business account require configuring Meta&apos;s WhatsApp Business Cloud API on your backend.
          </p>
        </div>
      </div>
    </div>
  );
}
