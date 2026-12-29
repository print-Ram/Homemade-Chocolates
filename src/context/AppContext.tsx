import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, getSettings, saveSettings } from '../lib/api';
import type { AppSettings, Product, User } from '../lib/types';

export interface CartEntry {
  product: Product;
  quantity: number;
}

interface ToastItem {
  id: number;
  message: string;
}

interface AppContextValue {
  user: User | null;
  role: 'USER' | 'ADMIN' | null;
  isAuthenticated: boolean;
  cart: CartEntry[];
  cartCount: number;
  cartSubtotal: number;
  settings: AppSettings;
  login: (username: string, password: string) => Promise<void>;
  register: (payload: Partial<User>) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  addToCart: (product: Product, qty?: number) => void;
  updateCartQty: (productId: string, qty: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  updateSettings: (next: AppSettings) => void;
  toast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const CART_KEY = 'krishva_cart_v1';

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [role, setRole] = useState<'USER' | 'ADMIN' | null>(
    () => (sessionStorage.getItem('role') as 'USER' | 'ADMIN' | null)
  );
  const [cart, setCart] = useState<CartEntry[]>(() => {
    try {
      const raw = sessionStorage.getItem(CART_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });
  const [settings, setSettings] = useState<AppSettings>(() => getSettings());
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const toast = (message: string) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  };

  const refreshUser = async () => {
    const userId = sessionStorage.getItem('userId');
    const token = sessionStorage.getItem('token');
    if (!userId || !token) {
      setUser(null);
      setRole(null);
      return;
    }
    try {
      const found = await api.getUserById(userId);
      if (found) {
        setUser(found);
        setRole(found.role);
        sessionStorage.setItem('role', found.role);
      }
    } catch {
      sessionStorage.removeItem('token');
      sessionStorage.removeItem('role');
      sessionStorage.removeItem('userId');
      setUser(null);
      setRole(null);
    }
  };

  useEffect(() => {
    refreshUser();
  }, []);

  useEffect(() => {
    sessionStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  const login = async (username: string, password: string) => {
    const res = await api.login(username, password);
    sessionStorage.setItem('token', res.token);
    sessionStorage.setItem('role', res.role);
    sessionStorage.setItem('userId', res.userId);
    setRole(res.role);
    await refreshUser();
    toast(`Welcome back${res.role === 'ADMIN' ? ', Admin' : ''}!`);
  };

  const register = async (payload: Partial<User>) => {
    const res = await api.register(payload);
    sessionStorage.setItem('token', res.token);
    sessionStorage.setItem('role', 'USER');
    sessionStorage.setItem('userId', res.userId);
    setRole('USER');
    await refreshUser();
    toast('Account created! Welcome to Krishva Chocolates.');
  };

  const logout = () => {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('role');
    sessionStorage.removeItem('userId');
    setUser(null);
    setRole(null);
    toast('Signed out successfully.');
  };

  const addToCart = (product: Product, qty = 1) => {
    if (qty <= 0) return;
    setCart((prev) => {
      const existing = prev.find((e) => e.product.product_id === product.product_id);
      if (existing) {
        return prev.map((e) =>
          e.product.product_id === product.product_id
            ? { ...e, quantity: e.quantity + qty }
            : e
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    toast(`Added ${qty} × ${product.name} to cart.`);
  };

  const updateCartQty = (productId: string, qty: number) => {
    if (qty <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((e) => (e.product.product_id === productId ? { ...e, quantity: qty } : e))
    );
  };

  const removeFromCart = (productId: string) => {
    setCart((prev) => prev.filter((e) => e.product.product_id !== productId));
  };

  const clearCart = () => setCart([]);

  const updateSettings = (next: AppSettings) => {
    saveSettings(next);
    setSettings(next);
    toast('Settings saved.');
  };

  const cartCount = cart.reduce((sum, e) => sum + e.quantity, 0);
  const cartSubtotal = cart.reduce((sum, e) => sum + e.product.price * e.quantity, 0);

  return (
    <AppContext.Provider
      value={{
        user,
        role,
        isAuthenticated: !!sessionStorage.getItem('token'),
        cart,
        cartCount,
        cartSubtotal,
        settings,
        login,
        register,
        logout,
        refreshUser,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        updateSettings,
        toast,
      }}
    >
      {children}
      <div className="toast-container" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast">
            {t.message}
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
