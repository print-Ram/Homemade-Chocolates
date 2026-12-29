import React from 'react';
import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <img src="/krishva_logo.jpg" alt="Krishva Chocolates Logo" className="footer-logo" />
            <h3 className="font-serif" style={{ margin: '0 0 8px', fontSize: '1.35rem' }}>
              Krishva Homemade Chocolates
            </h3>
            <p style={{ margin: 0, color: 'rgba(250, 246, 240, 0.76)', maxWidth: '38ch', fontSize: '0.9rem' }}>
              Where every bite tells a story. Crafted with organic cocoa, farm-fresh dairy, and zero preservatives.
            </p>
          </div>
          <div>
            <h4 style={{ fontSize: '0.78rem', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 12, color: 'rgba(250,246,240,0.65)' }}>
              Explore
            </h4>
            <Link to="/" className="footer-link">Chocolate Collection</Link>
            <Link to="/coupons" className="footer-link">Offers & Coupons</Link>
            <Link to="/about" className="footer-link">Know More About Krishva</Link>
            <Link to="/orders" className="footer-link">Track Orders</Link>
          </div>
          <div>
            <h4 style={{ fontSize: '0.78rem', letterSpacing: '0.14em', textTransform: 'uppercase', marginBottom: 12, color: 'rgba(250,246,240,0.65)' }}>
              Account
            </h4>
            <Link to="/login" className="footer-link">Sign In</Link>
            <Link to="/register" className="footer-link">Create Account</Link>
            <Link to="/accounts" className="footer-link">My Profile & Addresses</Link>
            <Link to="/settings" className="footer-link">Preferences</Link>
          </div>
        </div>
        <div style={{ paddingTop: 22, display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, fontSize: '0.82rem', color: 'rgba(250,246,240,0.64)' }}>
          <span>© 2026 Krishva Homemade Chocolates. Crafted with care in India.</span>
          <span>Homemade · Handcrafted · Heartfelt</span>
        </div>
      </div>
    </footer>
  );
}
