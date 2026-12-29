import React, { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Minus,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Star,
} from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { Category, Product, Review } from '../lib/types';
import { ReviewsModal, resolveReviewerName } from '../components/ReviewsModal';

function getProductLabel(avgRating: number, reviewCount: number): string {
  if (reviewCount >= 2 && avgRating >= 4.6) return 'Best Seller';
  if (reviewCount >= 1 && avgRating >= 4.2) return 'Hot Sale';
  if (reviewCount >= 1 && avgRating >= 3.8) return 'Top Rated';
  return 'Newly Launched';
}

function getDisplayReviews(product: Product, realReviews: Review[]): Review[] {
  if (realReviews.length > 0) return realReviews;
  return [
    {
      reviewId: `sample-${product.product_id}-1`,
      productId: product.product_id,
      userId: 'Customer Highlight',
      userName: 'Tasting Note',
      rating: 5,
      comment: `Freshly handcrafted ${product.name.toLowerCase()} with pure cocoa and smooth finish.`,
    },
    {
      reviewId: `sample-${product.product_id}-2`,
      productId: product.product_id,
      userId: 'Gift Highlight',
      userName: 'Fresh Batch',
      rating: 5,
      comment: 'Packed with care for gifting & quick Bengaluru delivery.',
    },
  ];
}

function getLabelClass(label: string): string {
  if (label === 'Best Seller') return 'label-best';
  if (label === 'Hot Sale') return 'label-hot';
  if (label === 'Top Rated') return 'label-top';
  return '';
}

function ProductImageCarousel({
  product,
  label,
}: {
  product: Product;
  label: string;
}) {
  const images = useMemo(() => {
    const arr = (product.imageUrls || []).filter(Boolean);
    if (arr.length > 0) return arr;
    return [product.imageurl || '/choco.jpg'];
  }, [product.imageUrls, product.imageurl]);

  const [index, setIndex] = useState(0);

  const prev = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIndex((i) => (i - 1 + images.length) % images.length);
  };

  const next = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIndex((i) => (i + 1) % images.length);
  };

  return (
    <div className="product-media">
      <img
        src={images[index] || '/choco.jpg'}
        alt={product.name}
        loading="lazy"
        onError={(e) => {
          const img = e.currentTarget;
          if (img.dataset.fallbackApplied) return;
          img.dataset.fallbackApplied = '1';
          img.src = '/choco.jpg';
        }}
      />
      <span className={`product-label-pill ${getLabelClass(label)}`}>{label}</span>

      {images.length > 1 && (
        <>
          <button type="button" className="carousel-btn prev" onClick={prev} aria-label="Previous image">
            <ChevronLeft size={14} />
          </button>
          <button type="button" className="carousel-btn next" onClick={next} aria-label="Next image">
            <ChevronRight size={14} />
          </button>
          <div className="carousel-dots">
            {images.map((_, i) => (
              <button
                key={i}
                type="button"
                className={`carousel-dot ${i === index ? 'active' : ''}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setIndex(i);
                }}
                aria-label={`Image ${i + 1}`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export function HomePage() {
  const { category: routeCategory } = useParams();
  const { cart, addToCart, updateCartQty, isAuthenticated, user } = useApp();

  const [products, setProducts] = useState<Product[]>([]);
  const [standaloneCategories, setStandaloneCategories] = useState<Category[]>([]);
  const [reviewsByProduct, setReviewsByProduct] = useState<Record<string, Review[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>(routeCategory || 'All');
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [activeReviewProduct, setActiveReviewProduct] = useState<Product | null>(null);

  useEffect(() => {
    setSelectedCategory(routeCategory || 'All');
  }, [routeCategory]);

  const normalizeCategory = (raw?: string) => {
    const trimmed = raw?.trim();
    if (!trimmed || trimmed.toLowerCase() === 'general') return 'Others';
    return trimmed;
  };

  const loadProductReviews = async (list: Product[]) => {
    if (!isAuthenticated || list.length === 0) return;
    const entries = await Promise.all(
      list.map(async (p) => {
        try {
          const data = await api.getReviews(p.product_id);
          return [p.product_id, Array.isArray(data) ? data : ([] as Review[])] as const;
        } catch {
          return [p.product_id, [] as Review[]] as const;
        }
      })
    );
    const map: Record<string, Review[]> = {};
    entries.forEach(([id, revs]) => {
      map[id] = revs;
    });
    setReviewsByProduct(map);
  };

  const loadProducts = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await api.getProducts();
      const list = Array.isArray(data) ? data : [];
      setProducts(list);

      let cats: Category[] = [];
      try {
        const fetchedCats = await api.getCategories();
        cats = Array.isArray(fetchedCats) ? fetchedCats : [];
      } catch {
        cats = [];
      }
      setStandaloneCategories(cats);

      // Keep ALL categories collapsed by default for a clean scannable catalog
      const initialExpanded: Record<string, boolean> = {};
      cats.forEach((c) => {
        initialExpanded[normalizeCategory(c.name)] = false;
      });
      list.forEach((p) => {
        initialExpanded[normalizeCategory(p.category)] = false;
      });
      setExpanded(initialExpanded);
      loadProductReviews(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load products from the server.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProducts();
  }, [isAuthenticated]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    standaloneCategories.forEach((c) => set.add(normalizeCategory(c.name)));
    products.forEach((p) => set.add(normalizeCategory(p.category)));
    return ['All', ...Array.from(set)];
  }, [standaloneCategories, products]);

  const grouped = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    const map: Record<string, { description: string; imageUrl: string; tags: string[]; items: Product[] }> = {};

    standaloneCategories.forEach((c) => {
      const cat = normalizeCategory(c.name);
      if (selectedCategory !== 'All' && cat.toLowerCase() !== selectedCategory.toLowerCase()) return;
      if (q && !cat.toLowerCase().includes(q) && !(c.description || '').toLowerCase().includes(q)) return;
      map[cat] = {
        description: c.description || 'Newly introduced collection — launching soon.',
        imageUrl: c.imageUrl || '/choco.jpg',
        tags: c.tags || [],
        items: [],
      };
    });

    products.forEach((p) => {
      const cat = normalizeCategory(p.category);
      if (selectedCategory !== 'All' && cat.toLowerCase() !== selectedCategory.toLowerCase()) return;
      if (
        q &&
        !(p.name || '').toLowerCase().includes(q) &&
        !(p.description || '').toLowerCase().includes(q) &&
        !cat.toLowerCase().includes(q)
      ) {
        return;
      }
      if (!map[cat]) {
        map[cat] = {
          description:
            p.categoryDescription ||
            'A delightful collection of small-batch handcrafted chocolates and specials.',
          imageUrl: p.categoryBgImageUrl || p.imageurl || '/choco.jpg',
          tags: [],
          items: [],
        };
      }
      map[cat].items.push(p);
    });
    return map;
  }, [standaloneCategories, products, searchTerm, selectedCategory]);

  const getCartQty = (productId: string) =>
    cart.find((c) => c.product.product_id === productId)?.quantity || 0;

  return (
    <div className="container page-section" style={{ paddingTop: 0 }}>
      {/* Dual-Tone Classic Hero with Glassy Stat Card */}
      <section className="hero">
        <div className="hero-content">
          <div className="eyebrow">
            <Sparkles size={13} /> Small-Batch Artisan Confectionery
          </div>
          <h1>Welcome to Krishva Chocolates</h1>
          <p>
            Handcrafted delights for every occasion. From rich single-origin dark bars to velvety
            hazelnut truffles, every piece is tempered with organic cocoa and zero preservatives.
          </p>
          <div className="hero-cta-row">
            <a href="#collection" className="btn btn-cream btn-lg">
              Explore Collection
            </a>
            <Link to="/coupons" className="btn btn-glass-light btn-lg">
              View Offers
            </Link>
          </div>
        </div>
        <div className="hero-visual">
          <img src="/choco.jpg" alt="Handcrafted Krishva Chocolates" />
          <div className="hero-glass-stat">
            <div>
              <div style={{ fontFamily: 'var(--font-serif)', fontSize: '1.2rem', fontWeight: 600 }}>
                100% Pure Cocoa
              </div>
              <div style={{ fontSize: '0.78rem', color: 'rgba(250,246,240,0.8)' }}>
                No preservatives · Freshly made in Bengaluru
              </div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div className="price-num" style={{ fontSize: '1.35rem', color: 'var(--cream)' }}>
                {loading ? '—' : products.length}
              </div>
              <div style={{ fontSize: '0.7rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(250,246,240,0.75)' }}>
                Live Creations
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Search & Category Filter Toolbar */}
      <div id="collection" className="toolbar glass-light">
        <div className="search-wrap">
          <Search size={17} />
          <input
            id="search-products"
            name="search"
            type="text"
            className="input search-input"
            placeholder="Search truffles, hot cocoa, dark bars..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="chip-row chip-row-scroll">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`chip ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Skeleton Loading State + Message */}
      {loading ? (
        <div>
          <div className="panel-sm glass-light" style={{ textAlign: 'center', marginBottom: 22 }}>
            <p className="font-serif" style={{ fontSize: '1.25rem', margin: '0 0 4px' }}>
              Melting chocolate magic...
            </p>
            <p className="text-muted" style={{ margin: 0, fontSize: '0.88rem' }}>
              Fetching live creations from Krishva Cloud Run.
            </p>
          </div>
          <div className="skeleton skeleton-banner" />
          <div className="product-grid" style={{ marginTop: 0 }}>
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="skeleton-card">
                <div className="skeleton skeleton-img" />
                <div style={{ padding: 14 }}>
                  <div className="skeleton skeleton-line medium" />
                  <div className="skeleton skeleton-line" />
                  <div className="skeleton skeleton-line short" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : error ? (
        <div className="panel glass-light" style={{ textAlign: 'center', padding: '56px 20px' }}>
          <p className="font-serif" style={{ fontSize: '1.35rem', margin: '0 0 8px' }}>
            Unable to load products right now
          </p>
          <p className="text-muted" style={{ margin: '0 0 18px', fontSize: '0.9rem' }}>{error}</p>
          <button type="button" className="btn btn-primary btn-sm" onClick={loadProducts}>
            <RefreshCw size={14} /> Retry
          </button>
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="panel glass-light" style={{ textAlign: 'center', padding: '56px 20px' }}>
          <p className="font-serif" style={{ fontSize: '1.35rem', margin: '0 0 6px' }}>
            No matching chocolates found
          </p>
          <p className="text-muted" style={{ margin: '0 0 18px' }}>
            Try clearing your search or selecting another category.
          </p>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => {
              setSearchTerm('');
              setSelectedCategory('All');
            }}
          >
            Show All Creations
          </button>
        </div>
      ) : (
        Object.entries(grouped).map(([category, group]) => {
          // Auto-open when user filters to a specific category or types a search query
          const isOpen =
            searchTerm.trim().length > 0 || selectedCategory !== 'All'
              ? true
              : (expanded[category] ?? false);
          return (
            <section key={category} className="category-section">
              <div
                className={`category-banner ${isOpen ? 'is-open' : ''}`}
                style={{ backgroundImage: `url(${group.imageUrl})` }}
                onClick={() =>
                  setExpanded((prev) => ({ ...prev, [category]: !(prev[category] ?? false) }))
                }
              >
                <div className="category-banner-glass">
                  <span className="category-eyebrow">Collection</span>
                  <h2>{category}</h2>
                  <p>{group.description}</p>
                  {group.tags.length > 0 && (
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
                      {group.tags.map((t) => (
                        <span
                          key={t}
                          className="badge"
                          style={{ background: 'rgba(233,209,166,0.2)', color: '#fff', borderColor: 'rgba(233,209,166,0.4)', fontSize: '0.68rem' }}
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                <span className="category-toggle-badge">
                  {group.items.length} item{group.items.length === 1 ? '' : 's'} {isOpen ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </span>
              </div>

              {isOpen && (
                <div className="category-products-tray">
                {group.items.length === 0 ? (
                  <div className="panel-sm glass-light" style={{ textAlign: 'center' }}>
                    <strong className="font-serif" style={{ fontSize: '1.05rem' }}>Coming Soon</strong>
                    <p className="text-muted" style={{ margin: '4px 0 0', fontSize: '0.84rem' }}>
                      We are crafting new creations for this collection.
                    </p>
                  </div>
                ) : (
                  <div className="product-grid">
                    {group.items.map((product) => {
                      const realRevs = reviewsByProduct[product.product_id] || [];
                      const displayRevs = getDisplayReviews(product, realRevs);
                      const reviewCount = realRevs.length;
                      const avgRating =
                        reviewCount > 0
                          ? realRevs.reduce((sum, r) => sum + (Number(r.rating) || 0), 0) / reviewCount
                          : 0;
                      const label = getProductLabel(avgRating, reviewCount);
                      const inCartQty = getCartQty(product.product_id);

                      return (
                        <article key={product.product_id} className="product-card">
                          <ProductImageCarousel product={product} label={label} />

                          <div className="product-body">
                            <div className="product-rating-row">
                              <span className="rating-chip">
                                <Star size={12} fill="#c58b3b" color="#c58b3b" />
                                {reviewCount > 1
                                  ? `${avgRating.toFixed(1)} (${reviewCount})`
                                  : reviewCount === 1
                                  ? `${Number(realRevs[0].rating).toFixed(1)}/5`
                                  : 'New'}
                              </span>
                              <span className="text-muted">{category}</span>
                            </div>

                            <h3>{product.name}</h3>
                            <p>{product.description}</p>

                            <div className="product-footer">
                              <span className="price-tag">₹{Number(product.price || 0).toFixed(2)}</span>

                              {inCartQty === 0 ? (
                                <button
                                  type="button"
                                  className="btn btn-primary btn-sm"
                                  onClick={() => addToCart(product, 1)}
                                >
                                  <ShoppingBag size={13} /> Add
                                </button>
                              ) : (
                                <div className="qty-stepper" aria-label="Cart quantity">
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(product.product_id, inCartQty - 1)}
                                    aria-label="Decrease quantity"
                                  >
                                    <Minus size={13} />
                                  </button>
                                  <span>{inCartQty}</span>
                                  <button
                                    type="button"
                                    onClick={() => updateCartQty(product.product_id, inCartQty + 1)}
                                    aria-label="Increase quantity"
                                  >
                                    <Plus size={13} />
                                  </button>
                                </div>
                              )}
                            </div>

                            {/* Horizontally scrollable review strip */}
                            <div className="inline-reviews-scroll" aria-label="Product reviews">
                              {displayRevs.map((rev) => (
                                <button
                                  key={rev.reviewId}
                                  type="button"
                                  className="inline-review-preview"
                                  onClick={() => setActiveReviewProduct(product)}
                                  title="Click to view full review"
                                >
                                  <div className="inline-review-head">
                                    <strong className="inline-review-author">
                                      {resolveReviewerName(rev, user)}
                                    </strong>
                                    <span className="rating-chip">
                                      <Star size={11} fill="#c58b3b" color="#c58b3b" /> {rev.rating}/5
                                    </span>
                                  </div>
                                  <span className="inline-review-text">{rev.comment}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
                </div>
              )}
            </section>
          );
        })
      )}

      {activeReviewProduct && (
        <ReviewsModal
          product={activeReviewProduct}
          onClose={() => {
            setActiveReviewProduct(null);
            loadProductReviews(products);
          }}
        />
      )}
    </div>
  );
}
