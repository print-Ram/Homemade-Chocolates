import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Home,
  LogOut,
  Menu,
  Package,
  Settings,
  Shield,
  ShoppingBag,
  Tag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

export function Header() {
  const { user, role, isAuthenticated, cartCount, logout } = useApp();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    window.addEventListener('scroll', onScroll);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, []);

  const closeAll = () => {
    setMenuOpen(false);
    setMobileOpen(false);
  };

  return (
    <header className={`site-header ${scrolled ? 'scrolled' : ''}`}>
      <div className="container header-inner">
        <Link to="/" className="brand-link" onClick={closeAll}>
          <img src="/krishva_logo.jpg" alt="Krishva Chocolates" className="brand-logo" />
          <div className="brand-wordmark">
            <strong>Krishva Chocolates</strong>
            <span>Homemade Atelier</span>
          </div>
        </Link>

        <nav className="header-nav" aria-label="Main navigation">
          <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end>
            Collection
          </NavLink>
          <NavLink to="/coupons" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Offers
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Our Story
          </NavLink>
          {isAuthenticated && role === 'ADMIN' && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              Admin Studio
            </NavLink>
          )}
        </nav>

        <div className="header-actions" ref={menuRef}>
          {role !== 'ADMIN' && (
            <Link to="/cart" className="btn btn-icon" aria-label="Shopping cart" onClick={closeAll}>
              <ShoppingBag size={18} />
              {cartCount > 0 && <span className="cart-badge">{cartCount}</span>}
            </Link>
          )}

          {!isAuthenticated ? (
            <Link to="/login" className="btn btn-primary btn-sm desktop-only-btn">
              Sign In
            </Link>
          ) : (
            <div className="desktop-only-btn" style={{ position: 'relative' }}>
              <button
                type="button"
                className="btn btn-icon"
                aria-label="Account menu"
                onClick={() => setMenuOpen((o) => !o)}
              >
                <UserIcon size={18} />
              </button>

              {menuOpen && (
                <div className="profile-menu">
                  <div className="profile-menu-header">
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                      {user?.name || 'Member'}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {user?.email || role}
                    </div>
                  </div>
                  <Link to="/" className="profile-menu-item" onClick={closeAll}>
                    <Home size={16} /> Home
                  </Link>
                  {role === 'ADMIN' && (
                    <Link to="/admin" className="profile-menu-item" onClick={closeAll}>
                      <Shield size={16} /> Admin Studio
                    </Link>
                  )}
                  {role !== 'ADMIN' && (
                    <Link to="/orders" className="profile-menu-item" onClick={closeAll}>
                      <Package size={16} /> My Orders
                    </Link>
                  )}
                  <Link to="/coupons" className="profile-menu-item" onClick={closeAll}>
                    <Tag size={16} /> Offers & Coupons
                  </Link>
                  <Link to="/accounts" className="profile-menu-item" onClick={closeAll}>
                    <UserIcon size={16} /> My Account
                  </Link>
                  <Link to="/settings" className="profile-menu-item" onClick={closeAll}>
                    <Settings size={16} /> Settings
                  </Link>
                  <hr style={{ border: 'none', borderTop: '1px solid var(--cream-line)', margin: '6px 0' }} />
                  <button
                    type="button"
                    className="profile-menu-item"
                    onClick={() => {
                      logout();
                      closeAll();
                      navigate('/login');
                    }}
                  >
                    <LogOut size={16} /> Logout
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Mobile Hamburger */}
          <button
            type="button"
            className="btn btn-icon mobile-menu-btn"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMobileOpen((o) => !o)}
          >
            {mobileOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Glassy Slide-Down Drawer */}
      {mobileOpen && (
        <div className="mobile-drawer">
          <div className="container mobile-drawer-inner">
            <Link to="/" className="mobile-drawer-link" onClick={closeAll}>
              <Home size={17} /> Collection
            </Link>
            <Link to="/coupons" className="mobile-drawer-link" onClick={closeAll}>
              <Tag size={17} /> Offers & Coupons
            </Link>
            <Link to="/about" className="mobile-drawer-link" onClick={closeAll}>
              <Shield size={17} /> Our Story
            </Link>
            {isAuthenticated && role !== 'ADMIN' && (
              <Link to="/orders" className="mobile-drawer-link" onClick={closeAll}>
                <Package size={17} /> My Orders
              </Link>
            )}
            {isAuthenticated && role === 'ADMIN' && (
              <Link to="/admin" className="mobile-drawer-link" onClick={closeAll}>
                <Shield size={17} /> Admin Studio
              </Link>
            )}
            {isAuthenticated && (
              <>
                <Link to="/accounts" className="mobile-drawer-link" onClick={closeAll}>
                  <UserIcon size={17} /> My Account
                </Link>
                <Link to="/settings" className="mobile-drawer-link" onClick={closeAll}>
                  <Settings size={17} /> Settings
                </Link>
              </>
            )}
            <div style={{ paddingTop: 8, marginTop: 6, borderTop: '1px solid var(--cream-line)' }}>
              {!isAuthenticated ? (
                <Link to="/login" className="btn btn-primary" style={{ width: '100%' }} onClick={closeAll}>
                  Sign In
                </Link>
              ) : (
                <button
                  type="button"
                  className="btn btn-outline"
                  style={{ width: '100%' }}
                  onClick={() => {
                    logout();
                    closeAll();
                    navigate('/login');
                  }}
                >
                  <LogOut size={16} /> Logout
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
