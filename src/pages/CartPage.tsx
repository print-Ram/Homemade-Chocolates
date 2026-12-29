import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  MapPin,
  MessageCircle,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { Address } from '../lib/types';

const PLATFORM_FEE = 15.0;
const GST_RATE = 0.05; // 5% GST

interface OrderReceipt {
  orderRef: string;
  customerName: string;
  customerPhone: string;
  addressText: string;
  items: { name: string; quantity: number; price: number }[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  shipping: number;
  platformFee: number;
  gst: number;
  total: number;
  whatsappUrl: string;
  upiUri: string;
  qrImageUrl: string;
}

export function CartPage() {
  const {
    user,
    isAuthenticated,
    cart,
    cartSubtotal,
    settings,
    updateCartQty,
    removeFromCart,
    clearCart,
    toast,
  } = useApp();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState<Address[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState('');
  const [distanceKm, setDistanceKm] = useState(0);
  const [shippingFee, setShippingFee] = useState(39);
  const [couponCode, setCouponCode] = useState('');
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponMsg, setCouponMsg] = useState('');
  const [placing, setPlacing] = useState(false);
  const [receipt, setReceipt] = useState<OrderReceipt | null>(null);

  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddr, setNewAddr] = useState({
    name: user?.name || '',
    phone: user?.contact || '',
    line1: '',
    line2: '',
    city: '',
    state: '',
    postalCode: '',
    country: 'India',
  });

  const updateDeliveryForAddress = async (addr: Address) => {
    if (typeof addr.lat === 'number' && typeof addr.lng === 'number') {
      try {
        const fee = await api.calculateFee(addr.lat, addr.lng);
        setDistanceKm(fee.distanceKm);
        setShippingFee(fee.deliveryFee);
        return;
      } catch {
        // fallback to base slab fee if distance endpoint fails
      }
    }
    setDistanceKm(0);
    setShippingFee(39);
  };

  const loadAddresses = async () => {
    if (!user) return;
    try {
      const list = await api.getAddresses(user.user_id);
      const safe = Array.isArray(list) ? list : [];
      setAddresses(safe);
      const def = safe.find((a) => a.isDefault) || safe[0];
      if (def) {
        setSelectedAddressId(def.addressId);
        await updateDeliveryForAddress(def);
      }
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to load addresses.');
    }
  };

  useEffect(() => {
    loadAddresses();
  }, [user?.user_id]);

  const selectedAddress = addresses.find((a) => a.addressId === selectedAddressId) || null;

  const handleSelectAddress = async (addr: Address) => {
    setSelectedAddressId(addr.addressId);
    await updateDeliveryForAddress(addr);
  };

  const handleSaveNewAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    try {
      await api.addAddress({
        ...newAddr,
        userId: user.user_id,
        isDefault: addresses.length === 0,
      });
      setShowNewAddress(false);
      setNewAddr({
        name: user.name,
        phone: user.contact || '',
        line1: '',
        line2: '',
        city: '',
        state: '',
        postalCode: '',
        country: 'India',
      });
      toast('Delivery address saved.');
      loadAddresses();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to save address.');
    }
  };

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    if (!isAuthenticated || !user) {
      setCouponMsg('Please sign in to apply a coupon code.');
      return;
    }
    try {
      const res = await api.applyCoupon({
        code: couponCode.trim().toUpperCase(),
        userId: user.user_id,
        orderTotal: cartSubtotal,
        items: cart.map((c) => ({
          productId: c.product.product_id,
          price: Number(c.product.price || 0),
          quantity: c.quantity,
        })),
      });
      setCouponMsg(res.message);
      setDiscountAmount(res.valid ? Number(res.discount || 0) : 0);
    } catch (err) {
      setCouponMsg(err instanceof Error ? err.message : 'Failed to apply coupon.');
      setDiscountAmount(0);
    }
  };

  // Detailed pricing breakdown
  const taxableAmount = Math.max(0, cartSubtotal - discountAmount);
  const gstAmount = Number((taxableAmount * GST_RATE).toFixed(2));
  const grandTotal = Number(
    (taxableAmount + (cart.length > 0 ? shippingFee + PLATFORM_FEE : 0) + gstAmount).toFixed(2)
  );

  const buildWhatsappAndQr = (orderRef: string): OrderReceipt => {
    const addressText = selectedAddress
      ? `${selectedAddress.name}, ${selectedAddress.line1}${
          selectedAddress.line2 ? `, ${selectedAddress.line2}` : ''
        }, ${selectedAddress.city}, ${selectedAddress.state} - ${selectedAddress.postalCode} (Ph: ${
          selectedAddress.phone
        })`
      : user?.address || 'To be confirmed on WhatsApp';

    const itemsSnapshot = cart.map((c) => ({
      name: c.product.name,
      quantity: c.quantity,
      price: Number(c.product.price || 0),
    }));

    const itemLines = itemsSnapshot
      .map((i) => `• ${i.name} × ${i.quantity} = ₹${(i.price * i.quantity).toFixed(2)}`)
      .join('\n');

    const bizName = settings.businessName || 'Krishva Homemade Chocolates';
    const upiId = settings.upiId.trim();
    const waNumber = settings.whatsappNumber.replace(/[^\d]/g, '');

    const upiUri = upiId
      ? `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(
          bizName
        )}&am=${grandTotal.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Order ${orderRef}`)}`
      : `https://wa.me/${waNumber || ''}?text=${encodeURIComponent(
          `Payment request for ${bizName} Order ${orderRef} - Total ₹${grandTotal.toFixed(2)}`
        )}`;

    const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
      upiUri
    )}`;

    const msg = [
      `🍫 *New Order Request — ${bizName}*`,
      `Order Ref: *${orderRef}*`,
      ``,
      `*Customer:* ${selectedAddress?.name || user?.name || 'Customer'}`,
      `*Phone:* ${selectedAddress?.phone || user?.contact || 'N/A'}`,
      `*Delivery Address:* ${addressText}`,
      ``,
      `*Order Items:*`,
      itemLines,
      ``,
      `*Bill Breakdown:*`,
      `Subtotal: ₹${cartSubtotal.toFixed(2)}`,
      discountAmount > 0 ? `Offer Discount (${couponCode.toUpperCase()}): −₹${discountAmount.toFixed(2)}` : null,
      `Shipping Cost${distanceKm > 0 ? ` (${distanceKm.toFixed(1)} km)` : ''}: ₹${shippingFee.toFixed(2)}`,
      `Platform Fee: ₹${PLATFORM_FEE.toFixed(2)}`,
      `GST & Taxes (5%): ₹${gstAmount.toFixed(2)}`,
      `*Total Payable: ₹${grandTotal.toFixed(2)}*`,
      upiId ? `\n*UPI Payment ID:* ${upiId}` : null,
      ``,
      `Please review this order and confirm payment to start preparing my handcrafted chocolates! ✨`,
    ]
      .filter(Boolean)
      .join('\n');

    const whatsappUrl = waNumber
      ? `https://wa.me/${waNumber}?text=${encodeURIComponent(msg)}`
      : `https://wa.me/?text=${encodeURIComponent(msg)}`;

    return {
      orderRef,
      customerName: selectedAddress?.name || user?.name || 'Customer',
      customerPhone: selectedAddress?.phone || user?.contact || 'N/A',
      addressText,
      items: itemsSnapshot,
      subtotal: cartSubtotal,
      discount: discountAmount,
      couponCode: discountAmount > 0 ? couponCode.toUpperCase() : undefined,
      shipping: shippingFee,
      platformFee: PLATFORM_FEE,
      gst: gstAmount,
      total: grandTotal,
      whatsappUrl,
      upiUri,
      qrImageUrl,
    };
  };

  const handleCheckout = async () => {
    if (!isAuthenticated || !user) {
      toast('Please sign in to place your order.');
      navigate('/login');
      return;
    }
    if (!selectedAddressId) {
      toast('Please select or add a delivery address.');
      return;
    }

    setPlacing(true);
    try {
      const responseMsg = await api.placeOrder({
        items: cart.map((c) => ({
          product_id: c.product.product_id,
          name: c.product.name,
          quantity: c.quantity,
          price: c.product.price,
        })),
        totalPrice: grandTotal,
        couponCode: discountAmount > 0 ? couponCode.toUpperCase() : undefined,
        addressId: selectedAddressId,
        shippingAddressId: selectedAddressId,
      });

      const idMatch = typeof responseMsg === 'string' ? responseMsg.match(/ID:\s*(\S+)/i) : null;
      const orderRef = idMatch ? idMatch[1] : `ORD-${Date.now().toString().slice(-6)}`;
      const generated = buildWhatsappAndQr(orderRef);
      setReceipt(generated);
      clearCart();
      toast('Order placed! Review payment QR and send on WhatsApp.');
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to place order.');
    } finally {
      setPlacing(false);
    }
  };

  if (cart.length === 0 && !receipt) {
    return (
      <div className="container page-section">
        <div className="panel glass-light" style={{ textAlign: 'center', padding: '64px 24px' }}>
          <ShoppingBag size={42} style={{ margin: '0 auto 14px', color: 'var(--cocoa-muted)' }} />
          <h1 className="font-serif" style={{ margin: '0 0 8px' }}>Your Chocolate Box is Empty</h1>
          <p className="text-muted" style={{ margin: '0 0 24px' }}>
            Explore our handcrafted truffles, bars, and hampers to begin your order.
          </p>
          <Link to="/" className="btn btn-primary">Explore Collection</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="container page-section">
      <h1 className="font-serif" style={{ fontSize: '2.1rem', margin: '0 0 24px' }}>Your Cart</h1>

      <div className="two-col">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
          {/* Items */}
          <div className="panel glass-light">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 16, flexWrap: 'wrap' }}>
              <h2 className="font-serif" style={{ margin: 0, fontSize: '1.3rem' }}>
                Selected Treats ({cart.length})
              </h2>
              <button type="button" className="btn btn-outline btn-sm" onClick={clearCart}>
                Clear Cart
              </button>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {cart.map(({ product, quantity }) => (
                <div key={product.product_id} className="cart-item-row">
                  <img
                    src={product.imageurl || '/choco.jpg'}
                    alt={product.name}
                    className="cart-item-img"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.dataset.fallbackApplied) return;
                      img.dataset.fallbackApplied = '1';
                      img.src = '/choco.jpg';
                    }}
                  />
                  <div className="cart-item-info">
                    <h4 className="font-serif" style={{ margin: '0 0 4px' }}>{product.name}</h4>
                    <div className="text-muted" style={{ fontSize: '0.84rem' }}>
                      ₹{Number(product.price).toFixed(2)} each
                    </div>
                  </div>
                  <div className="cart-item-controls">
                    <div className="qty-stepper">
                      <button type="button" onClick={() => updateCartQty(product.product_id, quantity - 1)} aria-label="Decrease">
                        <Minus size={14} />
                      </button>
                      <span>{quantity}</span>
                      <button type="button" onClick={() => updateCartQty(product.product_id, quantity + 1)} aria-label="Increase">
                        <Plus size={14} />
                      </button>
                    </div>
                    <div className="cart-item-total">
                      ₹{(product.price * quantity).toFixed(2)}
                    </div>
                    <button
                      type="button"
                      className="btn btn-icon"
                      style={{ width: 34, height: 34 }}
                      onClick={() => removeFromCart(product.product_id)}
                      aria-label="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Delivery Address */}
          <div className="panel glass-light">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 14, flexWrap: 'wrap' }}>
              <h2 className="font-serif" style={{ margin: 0, fontSize: '1.3rem', display: 'flex', alignItems: 'center', gap: 8 }}>
                <MapPin size={18} /> Delivery Address
              </h2>
              {isAuthenticated && (
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowNewAddress((s) => !s)}>
                  {showNewAddress ? 'Cancel' : '+ Add Address'}
                </button>
              )}
            </div>

            {!isAuthenticated ? (
              <p className="text-muted" style={{ margin: 0 }}>
                <Link to="/login" style={{ textDecoration: 'underline', fontWeight: 600 }}>Sign in</Link>{' '}
                to select a saved address and calculate shipping.
              </p>
            ) : (
              <>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {addresses.map((a) => (
                    <label
                      key={a.addressId}
                      style={{
                        display: 'flex',
                        gap: 12,
                        padding: 14,
                        borderRadius: 12,
                        border: `1.5px solid ${selectedAddressId === a.addressId ? 'var(--cocoa)' : 'var(--cream-line)'}`,
                        background: selectedAddressId === a.addressId ? 'rgba(35,20,14,0.05)' : 'transparent',
                        cursor: 'pointer',
                      }}
                    >
                      <input
                        type="radio"
                        name="address"
                        checked={selectedAddressId === a.addressId}
                        onChange={() => handleSelectAddress(a)}
                      />
                      <div>
                        <strong>{a.name}</strong> · <span className="text-muted">{a.phone}</span>
                        {a.isDefault && <span className="badge badge-dark" style={{ marginLeft: 8 }}>Default</span>}
                        <div style={{ fontSize: '0.86rem', color: 'var(--cocoa-muted)' }}>
                          {a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} - {a.postalCode}
                        </div>
                      </div>
                    </label>
                  ))}
                  {addresses.length === 0 && !showNewAddress && (
                    <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
                      No saved addresses yet. Click &ldquo;+ Add Address&rdquo; to continue.
                    </p>
                  )}
                </div>

                {showNewAddress && (
                  <form onSubmit={handleSaveNewAddress} className="responsive-form-grid" style={{ marginTop: 16 }}>
                    <input name="addrName" className="input" placeholder="Recipient Name" value={newAddr.name} onChange={(e) => setNewAddr({ ...newAddr, name: e.target.value })} required />
                    <input name="addrPhone" className="input" placeholder="Phone" value={newAddr.phone} onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })} required />
                    <input name="addrLine1" className="input form-span-all" placeholder="Street / House No." value={newAddr.line1} onChange={(e) => setNewAddr({ ...newAddr, line1: e.target.value })} required />
                    <input name="addrLine2" className="input" placeholder="Landmark (optional)" value={newAddr.line2} onChange={(e) => setNewAddr({ ...newAddr, line2: e.target.value })} />
                    <input name="addrCity" className="input" placeholder="City" value={newAddr.city} onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })} required />
                    <input name="addrState" className="input" placeholder="State" value={newAddr.state} onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })} required />
                    <input name="addrPostal" className="input" placeholder="PIN Code" value={newAddr.postalCode} onChange={(e) => setNewAddr({ ...newAddr, postalCode: e.target.value })} required />
                    <button type="submit" className="btn btn-primary form-span-all">Save Address</button>
                  </form>
                )}
              </>
            )}
          </div>
        </div>

        {/* Summary Card with Full Breakdown */}
        <aside className="panel glass-dark summary-sticky">
          <h2 className="font-serif" style={{ margin: '0 0 16px', fontSize: '1.4rem' }}>
            Order Summary
          </h2>

          {selectedAddress && (
            <div style={{ padding: '10px 12px', borderRadius: 10, background: 'rgba(250,246,240,0.09)', marginBottom: 14, fontSize: '0.8rem', color: 'rgba(250,246,240,0.84)' }}>
              <strong>Delivering to:</strong> {selectedAddress.name} — {selectedAddress.line1}, {selectedAddress.city} ({selectedAddress.postalCode})
            </div>
          )}

          <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
            <input
              id="coupon-code"
              name="couponCode"
              className="input"
              style={{ background: 'rgba(250,246,240,0.12)', color: 'var(--cream)', borderColor: 'rgba(250,246,240,0.24)' }}
              placeholder="Coupon code"
              value={couponCode}
              onChange={(e) => setCouponCode(e.target.value)}
            />
            <button type="button" className="btn btn-cream btn-sm" onClick={handleApplyCoupon}>
              <Tag size={14} /> Apply
            </button>
          </div>
          {couponMsg && (
            <div style={{ fontSize: '0.8rem', color: 'rgba(250,246,240,0.88)', marginBottom: 12 }}>
              {couponMsg}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '16px 0', borderTop: '1px solid var(--light-line)', borderBottom: '1px solid var(--light-line)', fontSize: '0.9rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'rgba(250,246,240,0.78)' }}>Subtotal</span>
              <span>₹{cartSubtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: 'rgba(250,246,240,0.78)' }}>Offer Discount</span>
                <span>−₹{discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'rgba(250,246,240,0.78)' }}>
                Shipping Cost {distanceKm > 0 ? `(${distanceKm.toFixed(1)} km)` : ''}
              </span>
              <span>₹{shippingFee.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'rgba(250,246,240,0.78)' }}>Platform Fee</span>
              <span>₹{PLATFORM_FEE.toFixed(2)}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: 'rgba(250,246,240,0.78)' }}>GST &amp; Taxes (5%)</span>
              <span>₹{gstAmount.toFixed(2)}</span>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', margin: '18px 0 22px' }}>
            <span style={{ fontWeight: 600 }}>Total Payable</span>
            <span className="price-num" style={{ fontSize: '1.75rem', color: 'var(--cream)' }}>
              ₹{grandTotal.toFixed(2)}
            </span>
          </div>

          <button
            type="button"
            className="btn btn-cream btn-lg"
            style={{ width: '100%' }}
            disabled={placing}
            onClick={handleCheckout}
          >
            {placing ? 'Processing...' : 'Pay Now'}
          </button>
          <p style={{ fontSize: '0.78rem', color: 'rgba(250,246,240,0.74)', margin: '10px 0 0', textAlign: 'center' }}>
            We are chatty — just one step away to grab your things... :)
          </p>
        </aside>
      </div>

      {/* WhatsApp Business Checkout & UPI Payment QR Modal */}
      {receipt && (
        <div className="modal-backdrop" onClick={() => setReceipt(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, marginBottom: 12 }}>
              <div>
                <span className="badge badge-dark" style={{ marginBottom: 6 }}>
                  <CheckCircle2 size={13} style={{ marginRight: 5 }} /> Order Confirmed
                </span>
                <h3 className="font-serif" style={{ margin: 0, fontSize: '1.45rem' }}>
                  Ref: {receipt.orderRef}
                </h3>
              </div>
              <button type="button" className="btn btn-icon" onClick={() => setReceipt(null)} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className="panel-sm glass-light" style={{ fontSize: '0.84rem', marginBottom: 12 }}>
              <div><strong>Customer:</strong> {receipt.customerName} ({receipt.customerPhone})</div>
              <div className="text-muted" style={{ marginTop: 4 }}>{receipt.addressText}</div>
            </div>

            <div className="panel-sm glass-light" style={{ fontSize: '0.85rem' }}>
              {receipt.items.map((item, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span>{item.name} × {item.quantity}</span>
                  <span>₹{(item.price * item.quantity).toFixed(2)}</span>
                </div>
              ))}
              <hr style={{ border: 'none', borderTop: '1px solid var(--cream-line)', margin: '8px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Subtotal</span><span>₹{receipt.subtotal.toFixed(2)}</span></div>
              {receipt.discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Offers ({receipt.couponCode})</span><span>−₹{receipt.discount.toFixed(2)}</span></div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Shipping</span><span>₹{receipt.shipping.toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Platform Fee</span><span>₹{receipt.platformFee.toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>GST &amp; Taxes (5%)</span><span>₹{receipt.gst.toFixed(2)}</span></div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, fontSize: '1rem', marginTop: 8 }}>
                <span>Total Payable</span><span>₹{receipt.total.toFixed(2)}</span>
              </div>
            </div>

            <div className="qr-box">
              <img src={receipt.qrImageUrl} alt="Payment QR Code" />
              <div style={{ fontSize: '0.8rem', color: 'var(--cocoa-muted)', marginTop: 8, textAlign: 'center' }}>
                {settings.upiId
                  ? `Scan with any UPI app to pay ₹${receipt.total.toFixed(2)} (${settings.upiId})`
                  : `Scan to open payment request on WhatsApp (set your UPI ID in Settings for direct UPI QR).`}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <a
                href={receipt.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-whatsapp btn-lg"
                style={{ width: '100%' }}
              >
                <MessageCircle size={18} /> Send
              </a>
              <p className="text-muted" style={{ fontSize: '0.78rem', margin: '0', textAlign: 'center' }}>
                We are chatty — just one step away to grab your things... :)
              </p>
              <button
                type="button"
                className="btn btn-outline"
                style={{ width: '100%' }}
                onClick={() => {
                  setReceipt(null);
                  navigate('/orders');
                }}
              >
                View My Orders
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
