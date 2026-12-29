export interface Category {
  categoryId: string;
  name: string;
  description?: string;
  imageUrl?: string;
  tags?: string[];
}

export interface Product {
  product_id: string;
  name: string;
  name_lower?: string;
  description: string;
  imageurl: string;
  imageUrls?: string[];
  category?: string;
  price: number;
  categoryDescription?: string;
  categoryBgImageUrl?: string;
  subcategory?: string;
  tags?: string[];
}

export interface User {
  user_id: string;
  name: string;
  password?: string;
  address?: string;
  contact?: string;
  email: string;
  role: 'USER' | 'ADMIN';
}

export interface OrderItem {
  product_id: string;
  name?: string;
  quantity: number;
  price: number;
  imageurl?: string;
}

export interface Order {
  order_id: string;
  user_id: string;
  items: OrderItem[];
  totalPrice: number;
  deliveryFee?: number;
  discountAmount?: number;
  couponCode?: string;
  status: string;
  orderDate: string;
  addressId: string;
  shippingAddressId?: string;
  senderName?: string;
  courierService?: string;
  trackingId?: string;
  paymentId?: string;
}

export interface Address {
  addressId: string;
  userId: string;
  name: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
  lat?: number;
  lng?: number;
}

export interface Coupon {
  id: string;
  code: string;
  discount: number;
  description: string;
  active: boolean;
  productId?: string;
  nthOrder?: number;
  createdAt?: string;
}

export interface Reply {
  replyId?: string;
  userId: string;
  userName?: string;
  comment: string;
  createdAt?: string | { seconds: number; nanos?: number };
}

export interface Review {
  reviewId: string;
  productId: string;
  userId: string;
  userName?: string;
  rating: number;
  comment: string;
  createdAt?: string | { seconds: number; nanos?: number };
  replies?: Reply[];
}

export interface AppSettings {
  emailNotifications: boolean;
  orderUpdates: boolean;
  whatsappNumber: string;
  upiId: string;
  businessName: string;
}
