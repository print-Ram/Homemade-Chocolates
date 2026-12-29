import type {
  Address,
  AppSettings,
  Category,
  Coupon,
  Order,
  Product,
  Reply,
  Review,
  User,
} from './types';

// Live Google Cloud Run backend (proxied via /live-api in Vite dev & Vercel rewrites to avoid CORS)
export const CLOUD_RUN_URL = 'https://deploytest-400542225228.asia-south1.run.app';
const BASE_URL = '/live-api';

const SETTINGS_KEY = 'krishva_app_settings_v2';

export function getSettings(): AppSettings {
  const raw = localStorage.getItem(SETTINGS_KEY);
  if (raw) {
    try {
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      return {
        emailNotifications: parsed.emailNotifications ?? true,
        orderUpdates: parsed.orderUpdates ?? true,
        whatsappNumber: parsed.whatsappNumber && parsed.whatsappNumber !== '+91-9121969139' ? parsed.whatsappNumber : '+91-9281295036',
        upiId: parsed.upiId ?? '',
        businessName: parsed.businessName ?? 'Krishva Homemade Chocolates',
      };
    } catch {
      // ignore invalid JSON
    }
  }
  return {
    emailNotifications: true,
    orderUpdates: true,
    whatsappNumber: '+91-9281295036',
    upiId: '',
    businessName: 'Krishva Homemade Chocolates',
  };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function getToken(): string | null {
  return sessionStorage.getItem('token');
}

async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options.headers as Record<string, string>) || {}),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${path}`, { ...options, headers });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `Request failed with status ${res.status}`);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return (await res.json()) as T;
  }
  return (await res.text()) as unknown as T;
}

export const api = {
  // ===== PRODUCTS =====
  getProducts(): Promise<Product[]> {
    return apiFetch<Product[]>('/api/products');
  },

  getProductById(id: string): Promise<Product> {
    return apiFetch<Product>(`/api/products/${encodeURIComponent(id)}`);
  },

  searchProducts(name: string): Promise<Product[]> {
    return apiFetch<Product[]>(`/api/products/search/${encodeURIComponent(name)}`);
  },

  addProduct(product: Omit<Product, 'product_id'>): Promise<{ productId: string }> {
    return apiFetch<{ productId: string }>('/api/products/auth/add_item', {
      method: 'POST',
      body: JSON.stringify(product),
    });
  },

  updateProduct(id: string, product: Partial<Product>): Promise<string> {
    return apiFetch<string>(`/api/products/auth/update_item/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(product),
    });
  },

  deleteProduct(id: string): Promise<string> {
    return apiFetch<string>(`/api/products/auth/delete_item/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // ===== CATEGORIES =====
  getCategories(): Promise<Category[]> {
    return apiFetch<Category[]>('/api/categories');
  },

  createCategory(category: Omit<Category, 'categoryId'>): Promise<{ categoryId: string }> {
    return apiFetch<{ categoryId: string }>('/api/categories/auth/create', {
      method: 'POST',
      body: JSON.stringify(category),
    });
  },

  deleteCategory(id: string): Promise<string> {
    return apiFetch<string>(`/api/categories/auth/delete/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // ===== AUTH & USERS =====
  login(
    username: string,
    password: string
  ): Promise<{ token: string; role: 'USER' | 'ADMIN'; userId: string }> {
    return apiFetch('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  },

  register(payload: Partial<User>): Promise<{ token: string; userId: string }> {
    return apiFetch('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getAllUsers(): Promise<User[]> {
    return apiFetch<User[]>('/api/auth');
  },

  getUserById(userId: string): Promise<User> {
    return apiFetch<User>(`/api/auth/${encodeURIComponent(userId)}`);
  },

  updateUser(userId: string, updated: Partial<User>): Promise<string> {
    return apiFetch<string>(`/api/auth/${encodeURIComponent(userId)}/update`, {
      method: 'PUT',
      body: JSON.stringify(updated),
    });
  },

  deleteUser(userId: string): Promise<string> {
    return apiFetch<string>(`/api/auth/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
    });
  },

  // ===== ADDRESSES =====
  getAddresses(userId: string): Promise<Address[]> {
    return apiFetch<Address[]>(`/api/addresses/user/${encodeURIComponent(userId)}`);
  },

  addAddress(address: Omit<Address, 'addressId'>): Promise<string> {
    return apiFetch<string>('/api/addresses', {
      method: 'POST',
      body: JSON.stringify(address),
    });
  },

  updateAddress(addressId: string, address: Partial<Address>): Promise<string> {
    return apiFetch<string>(`/api/addresses/${encodeURIComponent(addressId)}`, {
      method: 'PUT',
      body: JSON.stringify(address),
    });
  },

  deleteAddress(userId: string, addressId: string): Promise<string> {
    return apiFetch<string>(
      `/api/addresses/user/${encodeURIComponent(userId)}/${encodeURIComponent(addressId)}`,
      { method: 'DELETE' }
    );
  },

  setDefaultAddress(userId: string, addressId: string): Promise<string> {
    return apiFetch<string>(
      `/api/addresses/setDefault/${encodeURIComponent(userId)}/${encodeURIComponent(addressId)}`,
      { method: 'POST' }
    );
  },

  calculateFee(lat: number, lng: number): Promise<{ distanceKm: number; deliveryFee: number }> {
    return apiFetch<{ distanceKm: number; deliveryFee: number }>(
      `/auth/orders/calculate-fee?lat=${encodeURIComponent(lat)}&lng=${encodeURIComponent(lng)}`
    );
  },

  suggestAddresses(query: string): Promise<{ fullAddress: string }[]> {
    return apiFetch<{ fullAddress: string }[]>(
      `/auth/orders/address-suggestions?query=${encodeURIComponent(query)}`
    );
  },

  // ===== COUPONS =====
  getActiveCoupons(): Promise<Coupon[]> {
    return apiFetch<Coupon[]>('/api/coupons/active');
  },

  getAllCoupons(): Promise<Coupon[]> {
    return apiFetch<Coupon[]>('/api/coupons/admin/all');
  },

  applyCoupon(payload: {
    code: string;
    userId: string;
    orderTotal: number;
    items: { productId: string; price: number; quantity: number }[];
  }): Promise<{ valid: boolean; discount: number; message: string }> {
    return apiFetch('/api/coupons/apply', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  createCoupon(coupon: Omit<Coupon, 'id'>): Promise<Coupon> {
    return apiFetch<Coupon>('/api/coupons/admin/create', {
      method: 'POST',
      body: JSON.stringify(coupon),
    });
  },

  updateCoupon(id: string, coupon: Partial<Coupon>): Promise<Coupon> {
    return apiFetch<Coupon>(`/api/coupons/admin/update/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: JSON.stringify(coupon),
    });
  },

  deleteCoupon(id: string): Promise<string> {
    return apiFetch<string>(`/api/coupons/admin/delete/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // ===== ORDERS =====
  getMyOrders(): Promise<Order[]> {
    return apiFetch<Order[]>('/auth/orders/my');
  },

  getOrderById(orderId: string): Promise<Order> {
    return apiFetch<Order>(`/auth/orders/my/${encodeURIComponent(orderId)}`);
  },

  getAllOrders(): Promise<Order[]> {
    return apiFetch<Order[]>('/auth/orders');
  },

  placeOrder(order: {
    items: { product_id: string; quantity: number; price: number; name?: string }[];
    totalPrice: number;
    addressId: string;
    shippingAddressId?: string;
    couponCode?: string;
  }): Promise<string> {
    return apiFetch<string>('/auth/orders/place', {
      method: 'POST',
      body: JSON.stringify(order),
    });
  },

  updateOrderStatus(orderId: string, status: string): Promise<string> {
    return apiFetch<string>(
      `/auth/orders/${encodeURIComponent(orderId)}/status?status=${encodeURIComponent(status)}`,
      { method: 'PUT' }
    );
  },

  updateShipping(
    orderId: string,
    senderName: string,
    courierService: string,
    trackingId: string
  ): Promise<string> {
    return apiFetch<string>(
      `/auth/orders/update-shipping?orderId=${encodeURIComponent(orderId)}&senderName=${encodeURIComponent(senderName)}&courierService=${encodeURIComponent(courierService)}&trackingId=${encodeURIComponent(trackingId)}`,
      { method: 'POST' }
    );
  },

  deleteOrder(orderId: string): Promise<string> {
    return apiFetch<string>(`/auth/orders/${encodeURIComponent(orderId)}`, {
      method: 'DELETE',
    });
  },

  // ===== REVIEWS =====
  getReviews(productId: string): Promise<Review[]> {
    return apiFetch<Review[]>(`/api/reviews/product/${encodeURIComponent(productId)}`);
  },

  addReview(review: {
    productId: string;
    userId: string;
    rating: number;
    comment: string;
  }): Promise<string> {
    return apiFetch<string>('/api/reviews', {
      method: 'POST',
      body: JSON.stringify(review),
    });
  },

  addReply(reviewId: string, reply: Omit<Reply, 'replyId' | 'createdAt'>): Promise<string> {
    return apiFetch<string>(`/api/reviews/${encodeURIComponent(reviewId)}/reply`, {
      method: 'POST',
      body: JSON.stringify(reply),
    });
  },
};
