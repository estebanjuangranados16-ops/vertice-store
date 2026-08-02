export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'customer' | 'admin';
  createdAt: string;
}

export interface Product {
  id: string;
  name: string;
  category: 'Hombre' | 'Mujer' | 'Niños' | 'Calzado' | 'Accesorios';
  price: number;
  previousPrice?: number;
  rating: number;
  reviewsCount: number;
  image: string;
  hoverImage?: string;
  /** Gallery of additional images (up to ~10). First entry mirrors `image`. */
  images?: string[];
  description: string;
  sizes: string[];
  colors: { name: string; class: string }[];
  tags: string[];
}

export interface CartItem {
  product: Product;
  selectedSize: string;
  selectedColor: string;
  quantity: number;
}

export interface Review {
  id: string;
  author: string;
  comment: string;
  rating: number;
  avatar: string;
  role: string;
  date: string;
}

export interface Order {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  shippingMethod: 'standard' | 'express';
  items: CartItem[];
  total: number;
  /** Código de cupón aplicado en el checkout */
  couponCode?: string;
  /** Porcentaje de descuento aplicado (0-100) */
  discountPercent?: number;
  status: 'Pendiente' | 'Preparando' | 'Despachado' | 'Entregado';
  createdAt: string;
  notificationsViewed?: boolean;
}
