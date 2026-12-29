import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Plus, Trash2, User as UserIcon } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { Address } from '../lib/types';

export function AccountPage() {
  const { user, isAuthenticated, refreshUser, toast } = useApp();
  const [profile, setProfile] = useState({
    name: '',
    email: '',
    contact: '',
    address: '',
  });
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    name: '',
    phone: '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });

  const loadAddresses = async () => {
    if (!user) return;
    try {
      const list = await api.getAddresses(user.user_id);
      setAddresses(Array.isArray(list) ? list : []);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to load addresses.');
    }
  };

  useEffect(() => {
    if (!user) return;
    setProfile({
      name: user.name || '',
      email: user.email || '',
      contact: user.contact || '',
      address: user.address || '',
    });
    setNewAddr((prev) => ({
      ...prev,
      name: prev.name || user.name || '',
      phone: prev.phone || user.contact || '',
    }));
    loadAddresses();
  }, [user?.user_id]);

  if (!isAuthenticated || !user) {
    return (
      <div className="container page-section">
        <div className="panel glass-light" style={{ textAlign: 'center', padding: '64px 24px' }}>
          <h1 className="font-serif" style={{ margin: '0 0 8px' }}>Sign In Required</h1>
          <p className="text-muted" style={{ margin: '0 0 20px' }}>Manage your profile and saved delivery addresses.</p>
          <Link to="/login" className="btn btn-primary">Sign In</Link>
        </div>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.updateUser(user.user_id, profile);
      await refreshUser();
      toast('Profile updated successfully.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to update profile.');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.addAddress({
        ...newAddr,
        userId: user.user_id,
        isDefault: addresses.length === 0,
      });
      setShowAddAddress(false);
      setNewAddr({
        name: user.name || '',
        phone: user.contact || '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
      });
      toast('Delivery address added.');
      loadAddresses();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to add address.');
    }
  };

  return (
    <div className="container page-section">
      <h1 className="font-serif" style={{ fontSize: '2.1rem', margin: '0 0 24px' }}>My Account</h1>
      <div className="two-col">
        <form onSubmit={handleSaveProfile} className="panel glass-light">
          <h2 className="font-serif" style={{ margin: '0 0 18px', fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <UserIcon size={18} /> Profile Details
          </h2>
          <div className="form-group">
            <label className="form-label" htmlFor="prof-name">Full Name</label>
            <input id="prof-name" className="input" value={profile.name} onChange={(e) => setProfile({ ...profile, name: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="prof-email">Email</label>
            <input id="prof-email" type="email" className="input" value={profile.email} onChange={(e) => setProfile({ ...profile, email: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="prof-phone">Contact Number</label>
            <input id="prof-phone" className="input" value={profile.contact} onChange={(e) => setProfile({ ...profile, contact: e.target.value })} required />
          </div>
          <div className="form-group">
            <label className="form-label" htmlFor="prof-addr">Primary Address</label>
            <textarea id="prof-addr" className="textarea" rows={2} value={profile.address} onChange={(e) => setProfile({ ...profile, address: e.target.value })} />
          </div>
          <button type="submit" className="btn btn-primary">Save Changes</button>
        </form>

        <div className="panel glass-light">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 18, flexWrap: 'wrap' }}>
            <h2 className="font-serif" style={{ margin: 0, fontSize: '1.35rem', display: 'flex', alignItems: 'center', gap: 8 }}>
              <MapPin size={18} /> Saved Addresses
            </h2>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowAddAddress((s) => !s)}>
              <Plus size={14} /> {showAddAddress ? 'Cancel' : 'Add Address'}
            </button>
          </div>

          {showAddAddress && (
            <form onSubmit={handleAddAddress} className="responsive-form-grid" style={{ marginBottom: 18, paddingBottom: 18, borderBottom: '1px solid var(--cream-line)' }}>
              <input name="name" className="input" placeholder="Recipient Name" value={newAddr.name} onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })} required />
              <input name="phone" className="input" placeholder="Phone Number" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} required />
              <input name="line1" className="input form-span-all" placeholder="House No. / Street / Area" value={newAddr.line1} onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })} required />
              <input name="line2" className="input" placeholder="Landmark (optional)" value={newAddr.line2} onChange={(e) => setNewAddr({ ...newAddr, line2: e.target.value })} />
              <input name="city" className="input" placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} required />
              <input name="state" className="input" placeholder="State" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} required />
              <input name="postalCode" className="input" placeholder="PIN Code" value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} required />
              <button type="submit" className="btn btn-primary form-span-all">Save Address</button>
            </form>
          )}

          {addresses.length === 0 ? (
            <p className="text-muted" style={{ margin: 0 }}>
              No saved addresses yet. Click &ldquo;Add Address&rdquo; above to add your delivery location.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {addresses.map((a) => (
                <div key={a.addressId} className="panel-sm" style={{ border: '1px solid var(--cream-line)', background: 'rgba(255,255,255,0.6)' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <strong>{a.name}</strong>
                    {a.isDefault && <span className="badge badge-dark">Default</span>}
                  </div>
                  <div className="text-muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>
                    {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} - {a.postalCode} · {a.phone}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {!a.isDefault && (
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={async () => {
                          try {
                            await api.setDefaultAddress(user.user_id, a.addressId);
                            toast('Default address updated.');
                            loadAddresses();
                          } catch (err) {
                            toast(err instanceof Error ? err.message : 'Update failed.');
                          }
                        }}
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={async () => {
                        try {
                          await api.deleteAddress(user.user_id, a.addressId);
                          toast('Address removed.');
                          loadAddresses();
                        } catch (err) {
                          toast(err instanceof Error ? err.message : 'Delete failed.');
                        }
                      }}
                    >
                      <Trash2 size={14} /> Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
