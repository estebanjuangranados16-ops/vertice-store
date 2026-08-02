// Tipos generados manualmente para el schema de VÉRTICE en Supabase.
// Cuando tengas el CLI de Supabase instalado, puedes regenerarlos con:
//   npx supabase gen types typescript --project-id <tu-project-id> > src/lib/database.types.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;           // uuid, references auth.users
          name: string;
          email: string;
          avatar_url: string | null;
          role: 'customer' | 'admin';
          created_at: string;
        };
        Insert: {
          id: string;
          name: string;
          email: string;
          avatar_url?: string | null;
          role?: 'customer' | 'admin';
          created_at?: string;
        };
        Update: {
          name?: string;
          avatar_url?: string | null;
          role?: 'customer' | 'admin';
        };
      };

      products: {
        Row: {
          id: string;
          name: string;
          category: 'Hombre' | 'Mujer' | 'Niños' | 'Calzado' | 'Accesorios';
          price: number;
          previous_price: number | null;
          rating: number;
          reviews_count: number;
          image: string;
          hover_image: string | null;
          images: string[];
          description: string;
          sizes: string[];
          colors: { name: string; class: string }[];
          tags: string[];
          created_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          category: 'Hombre' | 'Mujer' | 'Niños' | 'Calzado' | 'Accesorios';
          price: number;
          previous_price?: number | null;
          rating?: number;
          reviews_count?: number;
          image: string;
          hover_image?: string | null;
          images?: string[];
          description: string;
          sizes: string[];
          colors: { name: string; class: string }[];
          tags?: string[];
        };
        Update: {
          name?: string;
          category?: 'Hombre' | 'Mujer' | 'Niños' | 'Calzado' | 'Accesorios';
          price?: number;
          previous_price?: number | null;
          rating?: number;
          reviews_count?: number;
          image?: string;
          hover_image?: string | null;
          images?: string[];
          description?: string;
          sizes?: string[];
          colors?: { name: string; class: string }[];
          tags?: string[];
        };
      };

      orders: {
        Row: {
          id: string;
          user_id: string | null;   // null = guest checkout
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          customer_address: string;
          customer_city: string;
          shipping_method: 'standard' | 'express';
          items: Json;              // CartItem[] serializado
          total: number;
          status: 'Pendiente' | 'Preparando' | 'Despachado' | 'Entregado';
          coupon_code: string | null;
          discount_percent: number;
          payment_reference: string | null;  // referencia de Wompi
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          customer_name: string;
          customer_email: string;
          customer_phone: string;
          customer_address: string;
          customer_city: string;
          shipping_method: 'standard' | 'express';
          items: Json;
          total: number;
          status?: 'Pendiente' | 'Preparando' | 'Despachado' | 'Entregado';
          coupon_code?: string | null;
          discount_percent?: number;
          payment_reference?: string | null;
          created_at?: string;
        };
        Update: {
          status?: 'Pendiente' | 'Preparando' | 'Despachado' | 'Entregado';
          payment_reference?: string | null;
        };
      };

      coupons: {
        Row: {
          id: string;
          code: string;
          discount_percent: number;
          description: string;
          min_order_amount: number;
          active: boolean;
          usage_limit: number | null;
          used_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          code: string;
          discount_percent: number;
          description?: string;
          min_order_amount?: number;
          active?: boolean;
          usage_limit?: number | null;
        };
        Update: {
          discount_percent?: number;
          description?: string;
          min_order_amount?: number;
          active?: boolean;
          usage_limit?: number | null;
          used_count?: number;
        };
      };

      chat_messages: {
        Row: {
          id: string;
          session_id: string;
          sender: 'user' | 'admin' | 'ai';
          content: string;
          read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          session_id: string;
          sender: 'user' | 'admin' | 'ai';
          content: string;
          read?: boolean;
        };
        Update: {
          read?: boolean;
          content?: string;
        };
      };

      company_config: {
        Row: {
          id: number;       // siempre 1, tabla de una sola fila
          address: string;
          whatsapp: string;
          terms: string;
          maps_url: string;
          updated_at: string;
        };
        Insert: {
          address?: string;
          whatsapp?: string;
          terms?: string;
          maps_url?: string;
        };
        Update: {
          address?: string;
          whatsapp?: string;
          terms?: string;
          maps_url?: string;
        };
      };
    };
  };
}
