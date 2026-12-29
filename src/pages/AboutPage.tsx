import React from 'react';
import { Link } from 'react-router-dom';
import { Gift, Leaf, Truck } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="container page-section">
      <div className="hero" style={{ minHeight: 340, marginBottom: 32 }}>
        <div className="hero-content">
          <div className="eyebrow">Our Craft & Heritage</div>
          <h1>Know More About Krishva</h1>
          <p>
            Homemade. Handcrafted. Heartfelt. Our chocolates aren't just treats — they're an
            experience born in the warmth of a kitchen and wrapped with care for every celebration.
          </p>
          <div>
            <Link to="/" className="btn btn-cream">Browse Collection</Link>
          </div>
        </div>
        <div className="hero-visual">
          <img src="/krishva_logo.jpg" alt="Krishva Chocolates Emblem" />
        </div>
      </div>

      <div className="three-col" style={{ marginBottom: 32 }}>
        <div className="panel glass-light">
          <Leaf size={26} style={{ marginBottom: 12 }} />
          <h3 className="font-serif" style={{ margin: '0 0 8px', fontSize: '1.3rem' }}>
            Natural Ingredients
          </h3>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.92rem' }}>
            Crafted with locally sourced, organic cocoa and farm-fresh dairy. No preservatives, no
            shortcuts — pure, guilt-free indulgence in every square.
          </p>
        </div>

        <div className="panel glass-light">
          <Gift size={26} style={{ marginBottom: 12 }} />
          <h3 className="font-serif" style={{ margin: '0 0 8px', fontSize: '1.3rem' }}>
            Customized Gifting
          </h3>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.92rem' }}>
            Turn special moments into lasting memories with personalized chocolate boxes tailored
            for birthdays, weddings, anniversaries, and corporate hampers.
          </p>
        </div>

        <div className="panel glass-light">
          <Truck size={26} style={{ marginBottom: 12 }} />
          <h3 className="font-serif" style={{ margin: '0 0 8px', fontSize: '1.3rem' }}>
            Fast Local Delivery
          </h3>
          <p className="text-muted" style={{ margin: 0, fontSize: '0.92rem' }}>
            Speedy doorstep delivery via Rapido Parcel with transparent distance-based slab pricing
            calculated directly from our Bengaluru chocolate room.
          </p>
        </div>
      </div>

      <div className="panel glass-dark" style={{ padding: '40px 38px' }}>
        <h2 className="font-serif" style={{ margin: '0 0 12px', fontSize: '1.85rem' }}>
          Our Story
        </h2>
        <p style={{ margin: 0, color: 'rgba(250, 246, 240, 0.84)', maxWidth: '72ch', fontSize: '0.98rem' }}>
          What began as a small kitchen dream has blossomed into Krishva Homemade Chocolates — a
          cherished destination for families, sweethearts, and celebration seekers. Rooted in love
          and passion, we craft each batch with the belief that every bite should spark joy, stir
          nostalgia, and create unforgettable memories.
        </p>
      </div>
    </div>
  );
}
