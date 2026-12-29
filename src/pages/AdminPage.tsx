import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FolderPlus, ImagePlus, Package, Plus, Shield, Tag, Trash2, Upload, Users } from 'lucide-react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';
import type { Category, Coupon, Order, Product, User } from '../lib/types';

type Tab = 'products' | 'orders' | 'coupons' | 'users';
type CreateMode = 'product' | 'category';

function readFileAsDataUrl(file: File): Promise<string> {
  // Resize & compress images before storing so Firestore's 1 MiB doc limit is never exceeded
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => resolve(String(reader.result || ''));
      img.onload = () => {
        const maxSide = 900;
        let { width, height } = img;
        if (width > maxSide || height > maxSide) {
          if (width >= height) {
            height = Math.round((height * maxSide) / width);
            width = maxSide;
          } else {
            width = Math.round((width * maxSide) / height);
            height = maxSide;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(String(reader.result || ''));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  });
}

export function AdminPage() {
  const { role, isAuthenticated, toast } = useApp();
  const [tab, setTab] = useState<Tab>('products');
  const [createMode, setCreateMode] = useState<CreateMode>('product');

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [users, setUsers] = useState<User[]>([]);

  // Category creation state
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    tagsInput: '',
    imageUrl: '',
  });

  // Product creation state (multi-image!)
  const [prodForm, setProdForm] = useState({
    name: '',
    category: '',
    price: 0,
    description: '',
    tagsInput: '',
    imageUrlDraft: '',
    imageUrls: [] as string[],
  });

  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discount: 10,
    description: '',
    nthOrder: 0,
    active: true,
  });

  const loadAll = async () => {
    if (!isAuthenticated || role !== 'ADMIN') return;
    try {
      const [p, o, c, u] = await Promise.all([
        api.getProducts(),
        api.getAllOrders(),
        api.getAllCoupons(),
        api.getAllUsers(),
      ]);
      setProducts(Array.isArray(p) ? p : []);
      setOrders(Array.isArray(o) ? o : []);
      setCoupons(Array.isArray(c) ? c : []);
      setUsers(Array.isArray(u) ? u : []);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to load admin data.');
    }

    try {
      const cats = await api.getCategories();
      setCategories(Array.isArray(cats) ? cats : []);
    } catch {
      // Backend /api/categories will be available once updated BackendProcess is deployed
      setCategories([]);
    }
  };

  useEffect(() => {
    loadAll();
  }, [isAuthenticated, role]);

  // Group products category-wise, including standalone 0-product categories
  const categoryGroups = useMemo(() => {
    const groups: Record<
      string,
      { meta?: Category; description: string; imageUrl: string; tags: string[]; items: Product[] }
    > = {};

    categories.forEach((cat) => {
      const key = cat.name?.trim() || 'Others';
      groups[key] = {
        meta: cat,
        description: cat.description || '',
        imageUrl: cat.imageUrl || '/choco.jpg',
        tags: cat.tags || [],
        items: [],
      };
    });

    products.forEach((p) => {
      const raw = p.category?.trim();
      const key = !raw || raw.toLowerCase() === 'general' ? 'Others' : raw;
      if (!groups[key]) {
        groups[key] = {
          description: p.categoryDescription || '',
          imageUrl: p.categoryBgImageUrl || p.imageurl || '/choco.jpg',
          tags: [],
          items: [],
        };
      }
      groups[key].items.push(p);
    });

    return groups;
  }, [categories, products]);

  const knownCategoryNames = useMemo(() => Object.keys(categoryGroups), [categoryGroups]);

  if (!isAuthenticated || role !== 'ADMIN') {
    return (
      <div className="container page-section">
        <div className="panel glass-light" style={{ textAlign: 'center', padding: '64px 24px' }}>
          <Shield size={40} style={{ margin: '0 auto 12px' }} />
          <h1 className="font-serif" style={{ margin: '0 0 8px' }}>Admin Studio</h1>
          <p className="text-muted" style={{ margin: '0 0 20px' }}>
            Please sign in with an administrator account to manage categories, products, orders, and coupons.
          </p>
          <Link to="/login" className="btn btn-primary">Sign In</Link>
        </div>
      </div>
    );
  }

  const totalRevenue = orders.reduce((s, o) => s + (o.totalPrice || 0), 0);

  const handleCategoryFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const url = await readFileAsDataUrl(file);
      setCatForm((prev) => ({ ...prev, imageUrl: url }));
      toast('Category image attached.');
    } catch {
      toast('Failed to read image file.');
    }
  };

  const handleProductFilesUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    try {
      const urls = await Promise.all(files.map(readFileAsDataUrl));
      setProdForm((prev) => ({ ...prev, imageUrls: [...prev.imageUrls, ...urls] }));
      toast(`Added ${urls.length} image(s) to product.`);
    } catch {
      toast('Failed to read image files.');
    }
  };

  const addDraftImageUrl = () => {
    const trimmed = prodForm.imageUrlDraft.trim();
    if (!trimmed) return;
    setProdForm((prev) => ({
      ...prev,
      imageUrls: [...prev.imageUrls, trimmed],
      imageUrlDraft: '',
    }));
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catForm.name.trim()) return;
    const tags = catForm.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    try {
      await api.createCategory({
        name: catForm.name.trim(),
        description: catForm.description.trim(),
        imageUrl: catForm.imageUrl.trim() || '/choco.jpg',
        tags,
      });
      setCatForm({ name: '', description: '', tagsInput: '', imageUrl: '' });
      toast('Category created successfully.');
      loadAll();
    } catch (err) {
      toast(
        err instanceof Error
          ? err.message
          : 'Failed to create category. Push & deploy the updated backend to enable /api/categories.'
      );
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const tags = prodForm.tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const chosenCategory = prodForm.category.trim() || 'Others';
    const images = [...prodForm.imageUrls];
    if (prodForm.imageUrlDraft.trim()) images.push(prodForm.imageUrlDraft.trim());
    const primaryImage = images[0] || '/choco.jpg';

    try {
      await api.addProduct({
        name: prodForm.name.trim(),
        category: chosenCategory,
        price: Number(prodForm.price),
        description: prodForm.description.trim(),
        imageurl: primaryImage,
        imageUrls: images.length > 0 ? images : [primaryImage],
        tags,
      });
      setProdForm({
        name: '',
        category: '',
        price: 0,
        description: '',
        tagsInput: '',
        imageUrlDraft: '',
        imageUrls: [],
      });
      toast(`Product added under "${chosenCategory}".`);
      loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to add product.');
    }
  };

  const handleDeleteCategory = async (categoryName: string, meta?: Category, itemCount = 0) => {
    const ok = window.confirm(
      `Delete category "${categoryName}"${itemCount > 0 ? ` and its ${itemCount} product(s)` : ''}?`
    );
    if (!ok) return;
    try {
      if (meta?.categoryId) {
        await api.deleteCategory(meta.categoryId);
      }
      const itemsToDelete = categoryGroups[categoryName]?.items || [];
      await Promise.all(itemsToDelete.map((p) => api.deleteProduct(p.product_id)));
      toast(`Deleted category "${categoryName}".`);
      loadAll();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Failed to delete category.');
    }
  };

  return (
    <div className="container page-section">
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-end', gap: 16, marginBottom: 24 }}>
        <div>
          <span className="badge badge-dark" style={{ marginBottom: 8 }}>Admin Studio</span>
          <h1 className="font-serif" style={{ fontSize: '2.1rem', margin: 0 }}>Operations Dashboard</h1>
        </div>
        <div className="chip-row chip-row-scroll">
          {(
            [
              { id: 'products', label: 'Catalog', icon: Package },
              { id: 'orders', label: 'Orders', icon: Shield },
              { id: 'coupons', label: 'Coupons', icon: Tag },
              { id: 'users', label: 'Users', icon: Users },
            ] as const
          ).map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              className={`chip ${tab === id ? 'active' : ''}`}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
              onClick={() => setTab(id)}
            >
              <Icon size={14} /> {label}
            </button>
          ))}
        </div>
      </div>

      {/* KPI Cards */}
      <div className="stat-grid">
        <div className="stat-card glass-light">
          <div className="label">Categories</div>
          <div className="value">{knownCategoryNames.length}</div>
        </div>
        <div className="stat-card glass-light">
          <div className="label">Products</div>
          <div className="value">{products.length}</div>
        </div>
        <div className="stat-card glass-light">
          <div className="label">Orders</div>
          <div className="value">{orders.length}</div>
        </div>
        <div className="stat-card glass-light">
          <div className="label">Revenue</div>
          <div className="value price-num" style={{ fontSize: '1.65rem' }}>₹{totalRevenue.toFixed(0)}</div>
        </div>
      </div>

      {/* Catalog Tab */}
      {tab === 'products' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
          <div className="panel glass-light">
            {/* Two Creation Options Toggle */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 20, flexWrap: 'wrap' }}>
              <h2 className="font-serif" style={{ margin: 0, fontSize: '1.35rem' }}>
                {createMode === 'category' ? 'Create a Category' : 'Add a New Product'}
              </h2>
              <div className="chip-row">
                <button
                  type="button"
                  className={`chip ${createMode === 'category' ? 'active' : ''}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => setCreateMode('category')}
                >
                  <FolderPlus size={14} /> Create Category
                </button>
                <button
                  type="button"
                  className={`chip ${createMode === 'product' ? 'active' : ''}`}
                  style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  onClick={() => setCreateMode('product')}
                >
                  <ImagePlus size={14} /> Create Product
                </button>
              </div>
            </div>

            {/* OPTION 1: CREATE CATEGORY */}
            {createMode === 'category' ? (
              <form onSubmit={handleCreateCategory} className="responsive-form-grid">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Category Name</label>
                  <input
                    className="input"
                    placeholder="e.g. Festive Hampers"
                    value={catForm.name}
                    onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Tags (comma separated)</label>
                  <input
                    className="input"
                    placeholder="e.g. gift, seasonal, luxury"
                    value={catForm.tagsInput}
                    onChange={(e) => setCatForm({ ...catForm, tagsInput: e.target.value })}
                  />
                </div>
                <div className="form-group form-span-all" style={{ marginBottom: 0 }}>
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    placeholder="Describe this collection (shown even when introducing with zero products)..."
                    value={catForm.description}
                    onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                  />
                </div>
                <div className="form-group form-span-all" style={{ marginBottom: 0 }}>
                  <label className="form-label">Category Image (Paste URL or Upload)</label>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <input
                      className="input"
                      style={{ flex: '1 1 240px' }}
                      placeholder="https://... or upload an image"
                      value={catForm.imageUrl}
                      onChange={(e) => setCatForm({ ...catForm, imageUrl: e.target.value })}
                    />
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={14} /> Upload Image
                      <input type="file" accept="image/*" hidden onChange={handleCategoryFileUpload} />
                    </label>
                  </div>
                  {catForm.imageUrl && (
                    <div className="upload-thumb-strip">
                      <div className="upload-thumb">
                        <img src={catForm.imageUrl} alt="Category preview" />
                        <button type="button" onClick={() => setCatForm({ ...catForm, imageUrl: '' })}>×</button>
                      </div>
                    </div>
                  )}
                </div>
                <div className="form-span-all">
                  <button type="submit" className="btn btn-primary">
                    <FolderPlus size={15} /> Create Category Tab
                  </button>
                </div>
              </form>
            ) : (
              /* OPTION 2: CREATE PRODUCT (defaults to "Others" if no category!) */
              <form onSubmit={handleCreateProduct} className="responsive-form-grid">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Product Name</label>
                  <input
                    className="input"
                    placeholder="e.g. Hazelnut Praline Box"
                    value={prodForm.name}
                    onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Category (blank → Others)</label>
                  <input
                    list="existing-categories"
                    className="input"
                    placeholder="Select or leave blank for Others"
                    value={prodForm.category}
                    onChange={(e) => setProdForm({ ...prodForm, category: e.target.value })}
                  />
                  <datalist id="existing-categories">
                    {knownCategoryNames.map((n) => (
                      <option key={n} value={n} />
                    ))}
                  </datalist>
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Price (INR)</label>
                  <input
                    className="input"
                    type="number"
                    min="0"
                    placeholder="299"
                    value={prodForm.price || ''}
                    onChange={(e) => setProdForm({ ...prodForm, price: Number(e.target.value) })}
                    required
                  />
                </div>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label">Tags (comma separated)</label>
                  <input
                    className="input"
                    placeholder="e.g. dark, nutty, bestseller"
                    value={prodForm.tagsInput}
                    onChange={(e) => setProdForm({ ...prodForm, tagsInput: e.target.value })}
                  />
                </div>
                <div className="form-group form-span-all" style={{ marginBottom: 0 }}>
                  <label className="form-label">Description</label>
                  <textarea
                    className="textarea"
                    rows={2}
                    placeholder="Describe flavor, ingredients, and box size..."
                    value={prodForm.description}
                    onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })}
                    required
                  />
                </div>
                <div className="form-group form-span-all" style={{ marginBottom: 0 }}>
                  <label className="form-label">Product Images (Add multiple for Carousel)</label>
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                    <input
                      className="input"
                      style={{ flex: '1 1 220px' }}
                      placeholder="Paste image URL..."
                      value={prodForm.imageUrlDraft}
                      onChange={(e) => setProdForm({ ...prodForm, imageUrlDraft: e.target.value })}
                    />
                    <button type="button" className="btn btn-outline btn-sm" onClick={addDraftImageUrl}>
                      <Plus size={14} /> Add URL
                    </button>
                    <label className="btn btn-outline btn-sm" style={{ cursor: 'pointer' }}>
                      <Upload size={14} /> Upload Image(s)
                      <input type="file" accept="image/*" multiple hidden onChange={handleProductFilesUpload} />
                    </label>
                  </div>
                  {prodForm.imageUrls.length > 0 && (
                    <div className="upload-thumb-strip">
                      {prodForm.imageUrls.map((url, idx) => (
                        <div key={idx} className="upload-thumb">
                          <img src={url} alt={`Product preview ${idx + 1}`} />
                          <button
                            type="button"
                            onClick={() =>
                              setProdForm((prev) => ({
                                ...prev,
                                imageUrls: prev.imageUrls.filter((_, i) => i !== idx),
                              }))
                            }
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <div className="form-span-all">
                  <button type="submit" className="btn btn-primary">
                    <Plus size={15} /> Add Product
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Category-wise Catalog Display with Delete Category & Delete Product */}
          {Object.entries(categoryGroups).map(([catName, group]) => (
            <div key={catName} className="panel glass-light">
              <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12, marginBottom: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <img
                    src={group.imageUrl || '/choco.jpg'}
                    alt={catName}
                    style={{ width: 48, height: 48, borderRadius: 12, objectFit: 'cover', border: '1px solid var(--cream-line)' }}
                  />
                  <div>
                    <h3 className="font-serif" style={{ margin: 0, fontSize: '1.25rem' }}>
                      {catName}{' '}
                      <span className="badge" style={{ marginLeft: 6, fontSize: '0.72rem' }}>
                        {group.items.length} item{group.items.length === 1 ? '' : 's'}
                      </span>
                    </h3>
                    {group.description && (
                      <div className="text-muted" style={{ fontSize: '0.82rem' }}>{group.description}</div>
                    )}
                    {group.tags.length > 0 && (
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                        {group.tags.map((t) => (
                          <span key={t} className="badge" style={{ fontSize: '0.68rem', padding: '2px 8px' }}>#{t}</span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  onClick={() => handleDeleteCategory(catName, group.meta, group.items.length)}
                >
                  <Trash2 size={14} /> Delete Category
                </button>
              </div>

              {group.items.length === 0 ? (
                <p className="text-muted" style={{ margin: 0, fontSize: '0.86rem' }}>
                  No products yet — this standalone category tab is ready for upcoming launches.
                </p>
              ) : (
                <div className="table-wrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Product</th>
                        <th>Images</th>
                        <th>Price</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.items.map((p) => {
                        const imgCount = p.imageUrls?.length || (p.imageurl ? 1 : 0);
                        return (
                          <tr key={p.product_id}>
                            <td>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                <img
                                  src={p.imageurl || '/choco.jpg'}
                                  alt={p.name}
                                  style={{ width: 38, height: 38, borderRadius: 8, objectFit: 'cover' }}
                                  onError={(e) => {
                                    e.currentTarget.src = '/choco.jpg';
                                  }}
                                />
                                <strong>{p.name}</strong>
                              </div>
                            </td>
                            <td><span className="badge">{imgCount} photo{imgCount === 1 ? '' : 's'}</span></td>
                            <td className="price-num" style={{ fontSize: '0.92rem' }}>₹{Number(p.price || 0).toFixed(2)}</td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={async () => {
                                  try {
                                    await api.deleteProduct(p.product_id);
                                    toast('Product deleted.');
                                    loadAll();
                                  } catch (err) {
                                    toast(err instanceof Error ? err.message : 'Delete failed.');
                                  }
                                }}
                              >
                                <Trash2 size={14} /> Delete
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Orders Tab */}
      {tab === 'orders' && (
        <div className="panel glass-light">
          <h2 className="font-serif" style={{ margin: '0 0 16px', fontSize: '1.35rem' }}>Manage Orders</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Total</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.order_id}>
                    <td><strong>{o.order_id}</strong></td>
                    <td>{o.user_id}</td>
                    <td className="price-num" style={{ fontSize: '0.92rem' }}>₹{Number(o.totalPrice || 0).toFixed(2)}</td>
                    <td><span className="badge badge-dark">{o.status}</span></td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            try {
                              await api.updateOrderStatus(o.order_id, 'SHIPPED');
                              toast(`Marked ${o.order_id} as shipped.`);
                              loadAll();
                            } catch (err) {
                              toast(err instanceof Error ? err.message : 'Update failed.');
                            }
                          }}
                        >
                          Ship
                        </button>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            try {
                              await api.updateOrderStatus(o.order_id, 'DELIVERED');
                              toast(`Marked ${o.order_id} as delivered.`);
                              loadAll();
                            } catch (err) {
                              toast(err instanceof Error ? err.message : 'Update failed.');
                            }
                          }}
                        >
                          Deliver
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Coupons Tab */}
      {tab === 'coupons' && (
        <div className="panel glass-light">
          <h2 className="font-serif" style={{ margin: '0 0 6px', fontSize: '1.35rem' }}>Create Coupon</h2>
          <p className="text-muted" style={{ margin: '0 0 16px', fontSize: '0.84rem' }}>
            Order Number: <strong>0</strong> applies to all orders, <strong>1</strong> = 1st order only, <strong>20</strong> = 20th order only, etc.
          </p>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api.createCoupon({
                  ...newCoupon,
                  code: newCoupon.code.trim().toUpperCase(),
                  nthOrder: Math.max(0, Number(newCoupon.nthOrder) || 0),
                });
                setNewCoupon({ code: '', discount: 10, description: '', nthOrder: 0, active: true });
                toast('Coupon created.');
                loadAll();
              } catch (err) {
                toast(err instanceof Error ? err.message : 'Failed to create coupon.');
              }
            }}
            className="responsive-form-grid"
            style={{ marginBottom: 24 }}
          >
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Coupon Code</label>
              <input name="couponCode" className="input" placeholder="e.g. FIRST50" value={newCoupon.code} onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })} required />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Discount (₹ flat)</label>
              <input name="couponDiscount" className="input" type="number" min="1" placeholder="50" value={newCoupon.discount} onChange={(e) => setNewCoupon({ ...newCoupon, discount: Number(e.target.value) })} required />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Order Number (0 = All Orders)</label>
              <input name="couponNthOrder" className="input" type="number" min="0" placeholder="0" value={newCoupon.nthOrder} onChange={(e) => setNewCoupon({ ...newCoupon, nthOrder: Number(e.target.value) })} />
            </div>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Status</label>
              <select
                name="couponStatus"
                className="select"
                value={newCoupon.active ? 'active' : 'inactive'}
                onChange={(e) => setNewCoupon({ ...newCoupon, active: e.target.value === 'active' })}
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
            <div className="form-group form-span-all" style={{ marginBottom: 0 }}>
              <label className="form-label">Description</label>
              <input name="couponDesc" className="input" placeholder="e.g. Flat ₹50 off on your first handcrafted order" value={newCoupon.description} onChange={(e) => setNewCoupon({ ...newCoupon, description: e.target.value })} required />
            </div>
            <div className="form-span-all">
              <button type="submit" className="btn btn-primary">
                <Plus size={15} /> Create Coupon
              </button>
            </div>
          </form>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Discount</th>
                  <th>Applies To</th>
                  <th>Status</th>
                  <th>Description</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {coupons.map((c) => {
                  const orderNum = c.nthOrder ?? 0;
                  return (
                    <tr key={c.id}>
                      <td><strong>{c.code}</strong></td>
                      <td className="price-num" style={{ fontSize: '0.9rem' }}>₹{Number(c.discount || 0).toFixed(0)}</td>
                      <td>
                        <span className="badge">
                          {orderNum === 0 ? 'All Orders' : `Order #${orderNum}`}
                        </span>
                      </td>
                      <td>
                        <button
                          type="button"
                          className={`badge ${c.active ? 'badge-dark' : ''}`}
                          style={{ cursor: 'pointer' }}
                          title="Click to toggle Active / Inactive"
                          onClick={async () => {
                            try {
                              await api.updateCoupon(c.id, { ...c, active: !c.active });
                              toast(`${c.code} marked ${!c.active ? 'Active' : 'Inactive'}.`);
                              loadAll();
                            } catch (err) {
                              toast(err instanceof Error ? err.message : 'Status update failed.');
                            }
                          }}
                        >
                          {c.active ? 'Active' : 'Inactive'}
                        </button>
                      </td>
                      <td>{c.description}</td>
                      <td>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={async () => {
                            try {
                              await api.deleteCoupon(c.id);
                              toast('Coupon deleted.');
                              loadAll();
                            } catch (err) {
                              toast(err instanceof Error ? err.message : 'Delete failed.');
                            }
                          }}
                        >
                          <Trash2 size={14} /> Delete
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Users Tab */}
      {tab === 'users' && (
        <div className="panel glass-light">
          <h2 className="font-serif" style={{ margin: '0 0 16px', fontSize: '1.35rem' }}>Registered Users</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.user_id}>
                    <td>{u.user_id}</td>
                    <td><strong>{u.name}</strong></td>
                    <td>{u.email}</td>
                    <td><span className={`badge ${u.role === 'ADMIN' ? 'badge-dark' : ''}`}>{u.role}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
