import React, { useState, useEffect, useRef } from 'react';
import { Product, Order, CartItem } from '../types';
import { formatCurrency } from '../utils';
import { supabase } from '../lib/supabase';
import { 
  X, ShoppingBag, Plus, Trash2, Edit2, Bell, Package, Clock, 
  Truck, CheckCircle, AlertCircle, FileText, Filter, Upload, 
  DollarSign, Check, Settings, Layers, Star, PlusCircle, Volume2, VolumeX,
  Activity, TrendingUp, Users, Target, Percent, Award, Menu, Headphones, Building2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import type { Coupon as CouponType, CompanyConfig } from '../hooks/useSupabaseData';

const InvoiceModal = React.lazy(() => import('./InvoiceModal'));

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  products: Product[];
  setProducts: (updater: Product[] | ((prev: Product[]) => Product[])) => void;
  orders: Order[];
  setOrders: (updater: Order[] | ((prev: Order[]) => Order[])) => void;
  isDarkMode: boolean;
  showToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  isStandalone?: boolean;
  onNewOrderNotification?: (order: { id: string; customerName: string; total: number; items?: { name: string; qty: number }[]; city?: string }) => void;
  companyConfig: CompanyConfig;
  onUpdateCompanyConfig: (config: CompanyConfig) => void;
  // Operaciones Supabase
  onAddProduct?: (product: Omit<Product, 'id'>) => Promise<Product>;
  onUpdateProductPrice?: (id: string, price: number) => Promise<void>;
  onUpdateProduct?: (id: string, fields: Partial<Omit<Product, 'id'>>) => Promise<void>;
  onDeleteProduct?: (id: string) => Promise<void>;
  onUpdateOrderStatus?: (id: string, status: Order['status']) => Promise<void>;
  onDeleteOrder?: (id: string) => Promise<void>;
  onMarkAllNotificationsRead?: () => void;
  coupons: CouponType[];
  setCoupons: (updater: CouponType[] | ((prev: CouponType[]) => CouponType[])) => void;
  onAddCoupon?: (coupon: Omit<CouponType, 'id' | 'usedCount'>) => Promise<CouponType>;
  onToggleCoupon?: (code: string, active: boolean) => Promise<void>;
  onDeleteCoupon?: (code: string) => Promise<void>;
}

export default function AdminPanel({
  isOpen,
  onClose,
  products,
  setProducts,
  orders,
  setOrders,
  isDarkMode,
  showToast,
  isStandalone = false,
  onNewOrderNotification,
  companyConfig,
  onUpdateCompanyConfig,
  onAddProduct,
  onUpdateProductPrice,
  onUpdateProduct,
  onDeleteProduct,
  onUpdateOrderStatus,
  onDeleteOrder,
  onMarkAllNotificationsRead,
  coupons,
  setCoupons,
  onAddCoupon,
  onToggleCoupon,
  onDeleteCoupon,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'orders' | 'coupons' | 'support' | 'upload' | 'inventory' | 'notifications' | 'company'>('dashboard');
  const [orderFilter, setOrderFilter] = useState<'TODOS' | 'Pendiente' | 'Preparando' | 'Despachado' | 'Entregado'>('TODOS');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponDiscount, setNewCouponDiscount] = useState('');
  const [newCouponDesc, setNewCouponDesc] = useState('');
  const [newCouponMinAmount, setNewCouponMinAmount] = useState('');
  const [newCouponLimit, setNewCouponLimit] = useState('');

  // --- Live Support Chat CRM Setup ---
  interface ChatMessage {
    id: string;
    sender: 'user' | 'agent';
    text: string;
    timestamp: string | Date;
    sessionId?: string;
  }

  // Todos los mensajes cargados, agrupados por session_id en la UI
  const [allChatMessages, setAllChatMessages] = useState<ChatMessage[]>([]);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [adminReplyText, setAdminReplyText] = useState('');

  // Sesiones únicas derivadas de los mensajes
  const chatSessions = React.useMemo(() => {
    const sessionMap = new Map<string, { lastMessage: string; lastTime: string | Date; unread: number }>();
    allChatMessages.forEach((m) => {
      const sid = m.sessionId ?? 'unknown';
      const existing = sessionMap.get(sid);
      if (!existing || new Date(m.timestamp) > new Date(existing.lastTime)) {
        sessionMap.set(sid, {
          lastMessage: m.text,
          lastTime: m.timestamp,
          unread: (existing?.unread ?? 0) + (m.sender === 'user' ? 1 : 0),
        });
      }
    });
    return Array.from(sessionMap.entries())
      .map(([id, info]) => ({ id, ...info }))
      .sort((a, b) => new Date(b.lastTime).getTime() - new Date(a.lastTime).getTime());
  }, [allChatMessages]);

  // Mensajes filtrados por sesión seleccionada
  const chatMessages = React.useMemo(() => {
    if (!selectedSessionId) return [];
    return allChatMessages.filter((m) => m.sessionId === selectedSessionId);
  }, [allChatMessages, selectedSessionId]);

  // Seleccionar automáticamente la primera sesión cuando cargan los datos
  useEffect(() => {
    if (chatSessions.length > 0 && !selectedSessionId) {
      setSelectedSessionId(chatSessions[0].id);
    }
  }, [chatSessions, selectedSessionId]);

  // Chat en tiempo real con Supabase Realtime — filtra por session_id en el admin
  useEffect(() => {
    // Carga inicial de mensajes — todos, el admin puede ver todas las sesiones
    supabase
      .from('chat_messages')
      .select('*')
      .order('created_at', { ascending: true })
      .limit(500)
      .then(({ data }) => {
        if (data) {
          setAllChatMessages(data.map((m) => ({
            id: m.id,
            sender: m.sender === 'admin' ? 'agent' : 'user',
            text: m.content,
            timestamp: m.created_at,
            sessionId: m.session_id,
          })));
        }
      });

    // Suscripción en tiempo real — llega cada nuevo mensaje de cualquier sesión
    const channel = supabase
      .channel('admin-chat-all')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'chat_messages' }, (payload) => {
        const m = payload.new as { id: string; sender: string; content: string; created_at: string; session_id: string };
        setAllChatMessages((prev) => {
          if (prev.find((p) => p.id === m.id)) return prev;
          return [
            ...prev,
            { id: m.id, sender: m.sender === 'admin' ? 'agent' : 'user', text: m.content, timestamp: m.created_at, sessionId: m.session_id },
          ];
        });
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // --- Printable Invoices Setup ---
  const [selectedInvoiceOrder, setSelectedInvoiceOrder] = useState<Order | null>(null);

  // --- Company Config Edit Form States ---
  const [compAddress, setCompAddress] = useState(companyConfig.address);
  const [compWhatsapp, setCompWhatsapp] = useState(companyConfig.whatsapp);
  const [compTerms, setCompTerms] = useState(companyConfig.terms);
  const [compMapsUrl, setCompMapsUrl] = useState(companyConfig.mapsUrl);

  // Sync state if prop changes
  useEffect(() => {
    setCompAddress(companyConfig.address);
    setCompWhatsapp(companyConfig.whatsapp);
    setCompTerms(companyConfig.terms);
    setCompMapsUrl(companyConfig.mapsUrl);
  }, [companyConfig]);

  const handleSaveCompanyConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!compAddress.trim()) {
      showToast('Por favor ingrese la dirección física de la tienda.', 'error');
      return;
    }
    if (!compWhatsapp.trim()) {
      showToast('Por favor ingrese el teléfono de WhatsApp Business.', 'error');
      return;
    }
    if (!compTerms.trim()) {
      showToast('Por favor ingrese los términos y condiciones para Colombia.', 'error');
      return;
    }
    if (!compMapsUrl.trim()) {
      showToast('Por favor ingrese el enlace de Google Maps.', 'error');
      return;
    }
    if (!compMapsUrl.trim().startsWith('http://') && !compMapsUrl.trim().startsWith('https://')) {
      showToast('Por favor ingrese un enlace de Google Maps válido (debe empezar con http:// o https://).', 'error');
      return;
    }

    onUpdateCompanyConfig({
      address: compAddress.trim(),
      whatsapp: compWhatsapp.trim(),
      terms: compTerms.trim(),
      mapsUrl: compMapsUrl.trim()
    });
    showToast('💼 ¡Configuración de Empresa actualizada y reflejada en el Footer!', 'success');
  };

  // Web Notification Permission State
  const [notificationPermission, setNotificationPermission] = useState<string>(() => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      return Notification.permission;
    }
    return 'unsupported';
  });

  const requestNotificationPermission = () => {
    if (typeof window !== 'undefined' && 'Notification' in window) {
      Notification.requestPermission().then((perm) => {
        setNotificationPermission(perm);
        if (perm === 'granted') {
          showToast('🔔 ¡Notificaciones de escritorio autorizadas!', 'success');
          if (onNewOrderNotification) {
            onNewOrderNotification({
              id: `TEST-${Math.floor(1000 + Math.random() * 9000)}`,
              customerName: 'Cliente VIP Pruebas',
              total: 349000
            });
          }
        } else {
          showToast('⚠️ Las notificaciones han sido denegadas o desactivadas.', 'info');
        }
      });
    } else {
      showToast('❌ Las notificaciones nativas no son compatibles con este navegador.', 'error');
    }
  };
  
  // Real-time visitor simulation and interactive states
  const [activeVisitors, setActiveVisitors] = useState(18);
  const [hoveredDayIndex, setHoveredDayIndex] = useState<number | null>(null);
  const [salesGoal, setSalesGoal] = useState(12000000); // 12M COP goal
  
  // Periodic visitor simulation
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveVisitors(prev => {
        const change = Math.floor(Math.random() * 5) - 2; // -2 to +2
        const next = prev + change;
        return next < 6 ? 6 : next > 38 ? 38 : next;
      });
    }, 7000);
    return () => clearInterval(interval);
  }, []);

  // Quick automated sell-out simulation
  const handleSimulateRandomOrder = async () => {
    if (products.length === 0) {
      showToast('No hay productos disponibles para simular un pedido.', 'error');
      return;
    }
    
    const randomProduct = products[Math.floor(Math.random() * products.length)];
    const randomNames = ['Alejandro Rojas', 'Laura Castro', 'Mateo Gómez', 'Sofía Villa', 'Camilo Torres', 'Valeria Ortiz', 'Diego Mendoza', 'Camila Benítez'];
    const randomCities = ['Bogotá', 'Medellín', 'Cali', 'Barranquilla', 'Cartagena', 'Pereira', 'Bucaramanga'];
    const randomSizes = randomProduct.sizes.length > 0 ? randomProduct.sizes : ['M'];
    const randomColors = randomProduct.colors.length > 0 ? randomProduct.colors : [{ name: 'Negro Puro', class: 'bg-black' }];
    const size = randomSizes[Math.floor(Math.random() * randomSizes.length)];
    const color = randomColors[Math.floor(Math.random() * randomColors.length)].name;
    const quantity = Math.floor(Math.random() * 2) + 1;
    const orderId = `VT-${Math.floor(100000 + Math.random() * 900000)}`;
    
    const newOrder: Order = {
      id: orderId,
      customerName: randomNames[Math.floor(Math.random() * randomNames.length)],
      customerEmail: `cliente.${Math.floor(Math.random() * 9999)}@gmail.com`,
      customerPhone: `+57 31${Math.floor(Math.random() * 9)} ${Math.floor(100 + Math.random() * 900)} ${Math.floor(1000 + Math.random() * 9000)}`,
      customerAddress: `Calle ${Math.floor(Math.random() * 100)} # ${Math.floor(Math.random() * 80)} - ${Math.floor(Math.random() * 50)}`,
      customerCity: randomCities[Math.floor(Math.random() * randomCities.length)],
      shippingMethod: Math.random() > 0.5 ? 'express' : 'standard',
      items: [
        {
          product: randomProduct,
          selectedSize: size,
          selectedColor: color,
          quantity
        }
      ],
      total: Number((randomProduct.price * quantity).toFixed(2)),
      status: 'Pendiente',
      createdAt: new Date().toISOString(),
      notificationsViewed: false
    };
    
    // Persistir en Supabase — el Realtime actualizará la lista automáticamente
    const { error } = await supabase.from('orders').insert({
      id: newOrder.id,
      user_id: null,
      customer_name: newOrder.customerName,
      customer_email: newOrder.customerEmail,
      customer_phone: newOrder.customerPhone,
      customer_address: newOrder.customerAddress,
      customer_city: newOrder.customerCity,
      shipping_method: newOrder.shippingMethod,
      items: newOrder.items as unknown as Record<string, unknown>[],
      total: newOrder.total,
      status: newOrder.status,
      coupon_code: null,
      discount_percent: 0,
      created_at: newOrder.createdAt,
    });

    if (error) {
      console.warn('handleSimulateRandomOrder insert error:', error.message);
      // Fallback: actualizar solo estado local si Supabase falla
      setOrders(prev => [newOrder, ...prev]);
    }
    // Si Supabase tiene éxito, el canal Realtime ya añade la orden al estado.
    // Añadimos localmente igual para respuesta inmediata en esta pestaña:
    setOrders(prev => {
      if (prev.find(o => o.id === newOrder.id)) return prev;
      return [newOrder, ...prev];
    });

    showToast(`⚡ ¡Simulado pedido ${orderId} con éxito por ${formatCurrency(newOrder.total)}!`, 'success');
    
    // Trigger desktop notification event
    if (onNewOrderNotification) {
      onNewOrderNotification({
        id: newOrder.id,
        customerName: newOrder.customerName,
        total: newOrder.total,
        items: newOrder.items.map(i => ({ name: i.product.name, qty: i.quantity })),
        city: newOrder.customerCity,
      });
    }
  };

  // Group orders by day of week
  const getSalesChartData = () => {
    const daysOfWeek = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const data = [];
    const now = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const d = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const dateStr = d.toISOString().split('T')[0];
      const label = daysOfWeek[d.getDay()];
      
      const dailyOrders = orders.filter(o => o.createdAt.startsWith(dateStr));
      const totalRevenue = dailyOrders.reduce((sum, o) => sum + o.total, 0);
      const orderCount = dailyOrders.length;
      
      data.push({
        label,
        date: dateStr,
        revenue: Number(totalRevenue.toFixed(2)),
        orders: orderCount
      });
    }
    return data;
  };

  // Group sales by category
  const getCategorySalesData = () => {
    const categoryTotals: Record<string, number> = {
      'Hombre': 0,
      'Mujer': 0,
      'Niños': 0,
      'Calzado': 0,
      'Accesorios': 0
    };
    
    orders.forEach(o => {
      o.items.forEach(item => {
        const cat = item.product.category;
        if (cat in categoryTotals) {
          categoryTotals[cat] += item.product.price * item.quantity;
        } else {
          categoryTotals['Accesorios'] += item.product.price * item.quantity;
        }
      });
    });
    
    return Object.entries(categoryTotals).map(([name, total]) => ({
      name,
      total: Number(total.toFixed(2))
    }));
  };

  // Top Selling products calculation
  const getTopSellingProducts = () => {
    const productSales: Record<string, { product: Product; quantity: number; total: number }> = {};
    
    orders.forEach(o => {
      o.items.forEach(item => {
        const pId = item.product.id;
        if (!productSales[pId]) {
          productSales[pId] = { product: item.product, quantity: 0, total: 0 };
        }
        productSales[pId].quantity += item.quantity;
        productSales[pId].total += item.product.price * item.quantity;
      });
    });
    
    return Object.values(productSales)
      .sort((a, b) => b.total - a.total)
      .slice(0, 4);
  };

  // Sound configuration
  const [soundEnabled, setSoundEnabled] = useState(true);

  // New product form states
  const [prodName, setProdName] = useState('');
  const [prodCategory, setProdCategory] = useState<Product['category']>('Hombre');
  const [prodPrice, setProdPrice] = useState('');
  const [prodPrevPrice, setProdPrevPrice] = useState('');
  const [prodDesc, setProdDesc] = useState('');
  const [prodImage, setProdImage] = useState('');
  const [prodHoverImage, setProdHoverImage] = useState('');
  const [prodImages, setProdImages] = useState<string[]>([]);
  const [prodNewImageUrl, setProdNewImageUrl] = useState('');
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadingHoverImage, setUploadingHoverImage] = useState(false);
  const [uploadingGalleryImage, setUploadingGalleryImage] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState<string[]>(['M', 'L', 'XL']);
  const [colorInput, setColorInput] = useState('');
  const [prodColors, setProdColors] = useState<{ name: string; class: string }[]>([
    { name: 'Negro Puro', class: 'bg-black' },
    { name: 'Blanco Crudo', class: 'bg-neutral-100' }
  ]);
  const [prodTags, setProdTags] = useState<string[]>(['NUEVO', 'TEMPORADA']);
  const [tagInput, setTagInput] = useState('');

  // Sample image template gallery
  const unsplashTemplates = [
    { name: 'Camiseta Minimalista', url: 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=600' },
    { name: 'Hoodie Oversized', url: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&q=80&w=600' },
    { name: 'Sudadera Streetwear', url: 'https://images.unsplash.com/photo-1620799140408-edc6dcb6d633?auto=format&fit=crop&q=80&w=600' },
    { name: 'Gorra Urbana', url: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&q=80&w=600' },
    { name: 'Sneakers Flúor', url: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=600' },
    { name: 'Mochila Minimalista', url: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&q=80&w=600' }
  ];

  // Inline product edits (price only)
  const [editingProdId, setEditingProdId] = useState<string | null>(null);
  const [editPriceVal, setEditPriceVal] = useState('');

  // Full product edit modal
  const [editProductOpen, setEditProductOpen] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  // edit form fields
  const [epName, setEpName] = useState('');
  const [epCategory, setEpCategory] = useState<Product['category']>('Hombre');
  const [epPrice, setEpPrice] = useState('');
  const [epPrevPrice, setEpPrevPrice] = useState('');
  const [epDesc, setEpDesc] = useState('');
  const [epImage, setEpImage] = useState('');
  const [epHoverImage, setEpHoverImage] = useState('');
  const [epImages, setEpImages] = useState<string[]>([]);
  const [epNewImageUrl, setEpNewImageUrl] = useState('');
  const [epSizes, setEpSizes] = useState<string[]>([]);
  const [epColors, setEpColors] = useState<{ name: string; class: string }[]>([]);
  const [epColorInput, setEpColorInput] = useState('');
  const [epTags, setEpTags] = useState<string[]>([]);
  const [epTagInput, setEpTagInput] = useState('');
  const [epUploading, setEpUploading] = useState(false);

  const openEditProduct = (p: Product) => {
    setEditProduct(p);
    setEpName(p.name);
    setEpCategory(p.category);
    setEpPrice(String(p.price));
    setEpPrevPrice(p.previousPrice ? String(p.previousPrice) : '');
    setEpDesc(p.description);
    setEpImage(p.image);
    setEpHoverImage(p.hoverImage ?? '');
    setEpImages(p.images ?? []);
    setEpSizes([...p.sizes]);
    setEpColors([...p.colors]);
    setEpTags([...p.tags]);
    setEpColorInput('');
    setEpTagInput('');
    setEpNewImageUrl('');
    setEditProductOpen(true);
  };

  const handleEpToggleSize = (size: string) =>
    setEpSizes(prev => prev.includes(size) ? prev.filter(s => s !== size) : [...prev, size]);

  const handleEpAddColor = () => {
    if (!epColorInput.trim()) return;
    const cleanName = epColorInput.trim();
    let twClass = 'bg-neutral-500';
    const lower = cleanName.toLowerCase();
    if (lower.includes('rojo')) twClass = 'bg-red-500';
    else if (lower.includes('azul')) twClass = 'bg-blue-600';
    else if (lower.includes('amarillo')) twClass = 'bg-yellow-400';
    else if (lower.includes('verde')) twClass = 'bg-emerald-500';
    else if (lower.includes('negro')) twClass = 'bg-black';
    else if (lower.includes('blanco')) twClass = 'bg-white border border-neutral-300';
    else if (lower.includes('gris')) twClass = 'bg-gray-400';
    else if (lower.includes('naranja')) twClass = 'bg-orange-500';
    else if (lower.includes('neon') || lower.includes('flúor')) twClass = 'bg-lime-400';
    else if (lower.includes('rosa')) twClass = 'bg-pink-400';
    setEpColors(prev => [...prev, { name: cleanName, class: twClass }]);
    setEpColorInput('');
  };

  // Upload image for gallery inside edit modal
  const handleEpImageUpload = async (file: File, target: 'main' | 'hover' | 'gallery') => {
    if (!file.type.startsWith('image/')) { showToast('Solo imágenes (JPG, PNG, WEBP).', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { showToast('Máx. 5 MB por imagen.', 'error'); return; }
    setEpUploading(true);
    try {
      const ext = file.name.split('.').pop() ?? 'jpg';
      const fileName = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(fileName, file, { upsert: false, contentType: file.type });
      if (uploadError) throw new Error(uploadError.message);
      const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(fileName);
      const url = urlData.publicUrl;
      if (target === 'main') setEpImage(url);
      else if (target === 'hover') setEpHoverImage(url);
      else setEpImages(prev => [...prev, url]);
      showToast('Imagen subida correctamente.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error al subir imagen.', 'error');
    } finally {
      setEpUploading(false);
    }
  };

  const handleSaveEditProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProduct) return;
    const priceNum = parseFloat(epPrice);
    if (isNaN(priceNum) || priceNum <= 0) { showToast('Precio inválido.', 'error'); return; }
    if (!epName.trim()) { showToast('Nombre requerido.', 'error'); return; }
    if (!epImage.trim()) { showToast('Imagen principal requerida.', 'error'); return; }

    const fields: Partial<Omit<Product, 'id'>> = {
      name: epName.trim(),
      category: epCategory,
      price: priceNum,
      previousPrice: epPrevPrice ? parseFloat(epPrevPrice) : undefined,
      description: epDesc.trim(),
      image: epImage.trim(),
      hoverImage: epHoverImage.trim() || undefined,
      images: epImages,
      sizes: epSizes,
      colors: epColors,
      tags: epTags,
    };

    try {
      if (onUpdateProduct) {
        await onUpdateProduct(editProduct.id, fields);
      } else {
        setProducts(prev => prev.map(p => p.id === editProduct.id ? { ...p, ...fields } : p));
      }
      showToast(`Producto "${epName}" actualizado correctamente.`, 'success');
      setEditProductOpen(false);
      setEditProduct(null);
    } catch (err) {
      showToast('Error al guardar los cambios.', 'error');
    }
  };

  // Synthesized audio notification chime using Web Audio API
  const playNotificationSound = () => {
    if (!soundEnabled) return;
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // First high pitch bell sound
      const osc1 = audioCtx.createOscillator();
      const gain1 = audioCtx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(880, audioCtx.currentTime); // A5 note
      gain1.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.5);
      osc1.connect(gain1);
      gain1.connect(audioCtx.destination);
      osc1.start();
      osc1.stop(audioCtx.currentTime + 0.5);

      // Second harmonized bell note a bit later
      setTimeout(() => {
        const osc2 = audioCtx.createOscillator();
        const gain2 = audioCtx.createGain();
        osc2.type = 'sine';
        osc2.frequency.setValueAtTime(1318.51, audioCtx.currentTime); // E6 note
        gain2.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.6);
        osc2.connect(gain2);
        gain2.connect(audioCtx.destination);
        osc2.start();
        osc2.stop(audioCtx.currentTime + 0.6);
      }, 120);

    } catch (err) {
      console.log('Audio contextual note failed or was muted by browser configuration:', err);
    }
  };

  // Play chime whenever unread orders length changes upward
  const unreadCount = orders.filter(o => !o.notificationsViewed).length;
  const prevOrdersLengthRef = useRef(orders.length);
  useEffect(() => {
    // Solo suena si hay pedidos nuevos (longitud aumentó), no en la carga inicial
    if (orders.length > prevOrdersLengthRef.current) {
      playNotificationSound();
    }
    prevOrdersLengthRef.current = orders.length;
  }, [orders.length]);

  const handleMarkAllNotificationsAsRead = () => {
    if (onMarkAllNotificationsRead) onMarkAllNotificationsRead();
    else setOrders(prev => prev.map(o => ({ ...o, notificationsViewed: true })));
    showToast('Notificaciones marcadas como leídas', 'success');
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: Order['status']) => {
    if (onUpdateOrderStatus) {
      await onUpdateOrderStatus(orderId, newStatus);
    } else {
      setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status: newStatus } : o));
    }
    showToast(`Pedido ${orderId} actualizado a "${newStatus}"`, 'success');
  };

  const handleDeleteOrder = async (orderId: string) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar el pedido ${orderId}?`)) {
      if (onDeleteOrder) {
        await onDeleteOrder(orderId);
      } else {
        setOrders(prev => prev.filter(o => o.id !== orderId));
      }
      showToast('Pedido eliminado del historial', 'info');
    }
  };

  const handleToggleSize = (size: string) => {
    if (selectedSizes.includes(size)) {
      setSelectedSizes(prev => prev.filter(s => s !== size));
    } else {
      setSelectedSizes(prev => [...prev, size]);
    }
  };

  const handleAddColor = () => {
    if (!colorInput.trim()) return;
    const cleanName = colorInput.trim();
    // Guess tailwind class or map basic ones
    let twClass = 'bg-neutral-500';
    const lower = cleanName.toLowerCase();
    if (lower.includes('rojo')) twClass = 'bg-red-500';
    else if (lower.includes('azul')) twClass = 'bg-blue-600';
    else if (lower.includes('amarillo')) twClass = 'bg-yellow-400';
    else if (lower.includes('verde')) twClass = 'bg-emerald-500';
    else if (lower.includes('negro')) twClass = 'bg-black';
    else if (lower.includes('blanco')) twClass = 'bg-white border border-neutral-300';
    else if (lower.includes('gris')) twClass = 'bg-gray-400';
    else if (lower.includes('naranja')) twClass = 'bg-orange-500';
    else if (lower.includes('neon') || lower.includes('flúor')) twClass = 'bg-lime-400';
    else if (lower.includes('rosa')) twClass = 'bg-pink-400';

    setProdColors(prev => [...prev, { name: cleanName, class: twClass }]);
    setColorInput('');
  };

  const handleRemoveColor = (index: number) => {
    setProdColors(prev => prev.filter((_, idx) => idx !== index));
  };

  const handleAddTag = () => {
    if (!tagInput.trim()) return;
    setProdTags(prev => [...prev, tagInput.trim().toUpperCase()]);
    setTagInput('');
  };

  const handleRemoveTag = (tag: string) => {
    setProdTags(prev => prev.filter(t => t !== tag));
  };

  // ── Upload imagen a Supabase Storage ──────────────────────────────────────
  const handleImageFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      showToast('Solo se permiten archivos de imagen (JPG, PNG, WEBP).', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('La imagen no puede superar 5 MB.', 'error');
      return;
    }
    setUploadingImage(true);
    try {
      const ext = file.name.split('.').pop() ?? 'jpg';
      const fileName = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('product-images')
        .upload(fileName, file, { upsert: false, contentType: file.type });
      if (uploadError) throw new Error(uploadError.message);
      const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(fileName);
      setProdImage(urlData.publicUrl);
      showToast('Imagen subida correctamente.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error al subir la imagen.', 'error');
    } finally {
      setUploadingImage(false);
    }
  };

  const handleHoverImageFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) { showToast('Solo imágenes (JPG, PNG, WEBP).', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { showToast('Máx. 5 MB por imagen.', 'error'); return; }
    setUploadingHoverImage(true);
    try {
      const ext = file.name.split('.').pop() ?? 'jpg';
      const fileName = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('product-images').upload(fileName, file, { upsert: false, contentType: file.type });
      if (uploadError) throw new Error(uploadError.message);
      const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(fileName);
      setProdHoverImage(urlData.publicUrl);
      showToast('Imagen hover subida correctamente.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error al subir imagen.', 'error');
    } finally {
      setUploadingHoverImage(false);
    }
  };

  const handleGalleryImageFileUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) { showToast('Solo imágenes (JPG, PNG, WEBP).', 'error'); return; }
    if (file.size > 5 * 1024 * 1024) { showToast('Máx. 5 MB por imagen.', 'error'); return; }
    setUploadingGalleryImage(true);
    try {
      const ext = file.name.split('.').pop() ?? 'jpg';
      const fileName = `products/${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: uploadError } = await supabase.storage.from('product-images').upload(fileName, file, { upsert: false, contentType: file.type });
      if (uploadError) throw new Error(uploadError.message);
      const { data: urlData } = supabase.storage.from('product-images').getPublicUrl(fileName);
      setProdImages(prev => [...prev, urlData.publicUrl]);
      showToast('Imagen añadida a la galería.', 'success');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Error al subir imagen.', 'error');
    } finally {
      setUploadingGalleryImage(false);
    }
  };

  const handleAddProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName || !prodPrice || !prodDesc) {
      showToast('Por favor completa nombre, precio y descripción.', 'error');
      return;
    }
    const priceNum = parseFloat(prodPrice);
    if (isNaN(priceNum)) { showToast('El precio debe ser un número válido.', 'error'); return; }

    const finalImage = prodImage || 'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&q=80&w=600';

    const productData = {
      name: prodName,
      category: prodCategory,
      price: priceNum,
      previousPrice: prodPrevPrice ? parseFloat(prodPrevPrice) : undefined,
      rating: 5,
      reviewsCount: 0,
      image: finalImage,
      hoverImage: prodHoverImage || undefined,
      images: prodImages,
      description: prodDesc,
      sizes: selectedSizes,
      colors: prodColors,
      tags: prodTags,
    };

    try {
      if (onAddProduct) {
        await onAddProduct(productData);
      } else {
        setProducts(prev => [{ ...productData, id: String(Date.now()) }, ...prev]);
      }
      showToast(`¡Producto "${prodName}" creado con éxito!`, 'success');
      setProdName(''); setProdPrice(''); setProdPrevPrice(''); setProdDesc(''); setProdImage('');
      setProdHoverImage(''); setProdImages([]); setProdNewImageUrl('');
      setSelectedSizes(['M', 'L', 'XL']);
      setProdColors([{ name: 'Negro Puro', class: 'bg-black' }, { name: 'Blanco Crudo', class: 'bg-neutral-100' }]);
      setProdTags(['NUEVO', 'TEMPORADA']);
      setActiveTab('inventory');
    } catch (err) {
      showToast('Error al crear el producto. Intenta de nuevo.', 'error');
    }
  };

  const handleDeleteProduct = async (prodId: string, prodNameStr: string) => {
    if (window.confirm(`¿Estás seguro de que deseas eliminar "${prodNameStr}"?`)) {
      try {
        if (onDeleteProduct) {
          await onDeleteProduct(prodId);
        } else {
          setProducts(prev => prev.filter(p => p.id !== prodId));
        }
        showToast('Producto eliminado del catálogo', 'info');
      } catch (err) {
        showToast('Error al eliminar el producto.', 'error');
      }
    }
  };

  const handleSavePriceEdit = async (prodId: string) => {
    const nextPrice = parseFloat(editPriceVal);
    if (isNaN(nextPrice) || nextPrice <= 0) { showToast('Precio inválido.', 'error'); return; }
    try {
      if (onUpdateProductPrice) {
        await onUpdateProductPrice(prodId, nextPrice);
      } else {
        setProducts(prev => prev.map(p => p.id === prodId ? { ...p, price: nextPrice } : p));
      }
      setEditingProdId(null);
      showToast('Precio actualizado correctamente', 'success');
    } catch (err) {
      showToast('Error al actualizar el precio.', 'error');
    }
  };

  const handleStartEditingPrice = (p: Product) => {
    setEditingProdId(p.id);
    setEditPriceVal(String(p.price));
  };

  // --- Coupon Handlers ---
  const handleCreateCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCouponCode.trim() || !newCouponDiscount) {
      showToast('Por favor ingrese código y porcentaje de descuento.', 'error');
      return;
    }
    const discount = parseInt(newCouponDiscount, 10);
    if (isNaN(discount) || discount <= 0 || discount > 100) {
      showToast('El descuento debe ser entre 1 y 100.', 'error');
      return;
    }
    const codeClean = newCouponCode.trim().toUpperCase();
    if (coupons.some(c => c.code === codeClean)) {
      showToast(`Ya existe el cupón "${codeClean}".`, 'error');
      return;
    }
    const newCouponData = {
      code: codeClean,
      discountPercent: discount,
      description: newCouponDesc.trim() || 'Descuento especial',
      minOrderAmount: parseFloat(newCouponMinAmount) || 0,
      active: true,
      limit: newCouponLimit ? parseInt(newCouponLimit, 10) : undefined,
    };
    try {
      if (onAddCoupon) {
        await onAddCoupon(newCouponData);
      } else {
        setCoupons(prev => [{ ...newCouponData, usedCount: 0 }, ...prev]);
      }
      showToast(`Cupón "${codeClean}" creado con éxito.`, 'success');
      setNewCouponCode(''); setNewCouponDiscount(''); setNewCouponDesc('');
      setNewCouponMinAmount(''); setNewCouponLimit('');
    } catch (err) {
      showToast('Error al crear el cupón.', 'error');
    }
  };

  const handleDeleteCouponLocal = async (code: string) => {
    if (window.confirm(`¿Eliminar el cupón ${code}?`)) {
      try {
        if (onDeleteCoupon) {
          await onDeleteCoupon(code);
        } else {
          setCoupons(prev => prev.filter(c => c.code !== code));
        }
        showToast('Cupón eliminado.', 'info');
      } catch (err) {
        showToast('Error al eliminar el cupón.', 'error');
      }
    }
  };

  const handleToggleCouponLocal = async (code: string, currentActive: boolean) => {
    try {
      if (onToggleCoupon) {
        await onToggleCoupon(code, !currentActive);
      } else {
        setCoupons(prev => prev.map(c => c.code === code ? { ...c, active: !c.active } : c));
      }
      showToast(`Cupón "${code}" ${!currentActive ? 'activado' : 'desactivado'}.`, 'success');
    } catch (err) {
      showToast('Error al cambiar estado del cupón.', 'error');
    }
  };

  // --- CRM Live Chat Handlers ---
  const handleSendAdminReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminReplyText.trim() || !selectedSessionId) return;

    const text = adminReplyText.trim();
    setAdminReplyText('');

    // Inserta la respuesta en la misma sesión del cliente seleccionado
    const { error } = await supabase.from('chat_messages').insert({
      session_id: selectedSessionId,
      sender: 'admin',
      content: text,
    });

    if (error) {
      showToast('Error al enviar respuesta.', 'error');
      return;
    }
    playNotificationSound();
    showToast('Respuesta enviada al cliente', 'success');
  };

  const handleClearChatHistory = async () => {
    if (!selectedSessionId) return;
    if (window.confirm(`¿Vaciar el historial de la sesión ${selectedSessionId.slice(0, 8)}...?`)) {
      await supabase.from('chat_messages').delete().eq('session_id', selectedSessionId);
      setAllChatMessages((prev) => prev.filter((m) => m.sessionId !== selectedSessionId));
      setSelectedSessionId(null);
      showToast('Historial de sesión eliminado.', 'info');
    }
  };

  // --- CSV Export Handler ---
  const handleExportOrdersCSV = () => {
    if (filteredOrders.length === 0) {
      showToast('No hay pedidos en la lista para exportar.', 'error');
      return;
    }

    let csvContent = "ID,Fecha,Cliente,Email,Telefono,Direccion,Ciudad,Metodo Envio,Total Cobrado (COP),Estado,Items Comprados\n";

    filteredOrders.forEach(o => {
      const itemsStr = o.items.map(i => `${i.product.name} (Talla ${i.selectedSize} Color ${i.selectedColor} Qty ${i.quantity})`).join(' | ');
      const row = [
        `"${o.id}"`,
        `"${new Date(o.createdAt).toLocaleString()}"`,
        `"${o.customerName.replace(/"/g, '""')}"`,
        `"${o.customerEmail}"`,
        `"${o.customerPhone}"`,
        `"${o.customerAddress.replace(/"/g, '""')}"`,
        `"${o.customerCity}"`,
        `"${o.shippingMethod}"`,
        o.total.toFixed(2),
        `"${o.status}"`,
        `"${itemsStr.replace(/"/g, '""')}"`
      ].join(',');
      csvContent += row + "\n";
    });

    try {
      const blob = new Blob([new Uint8Array([0xEF, 0xBB, 0xBF]), csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.setAttribute("href", url);
      link.setAttribute("download", `reporte_ventas_vertice_${orderFilter.toLowerCase()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Reporte CSV generado y descargado correctamente.', 'success');
    } catch (e) {
      showToast('Error al exportar reporte CSV.', 'error');
    }
  };

  // Calculations for KPI metric highlights
  const totalIncomeSimulated = orders.reduce((sum, o) => sum + o.total, 0);
  const totalItemsSold = orders.reduce((sum, o) => sum + o.items.reduce((acc, i) => acc + i.quantity, 0), 0);

  const filteredOrders = orders.filter(o => {
    if (orderFilter === 'TODOS') return true;
    return o.status === orderFilter;
  });

  const renderDashboardTabContent = () => {
    const salesData = getSalesChartData();
    const catSales = getCategorySalesData();
    const topProducts = getTopSellingProducts();
    const totalRevenue = totalIncomeSimulated;
    
    // Calculations for sales target progress
    const targetProgress = Math.min((totalRevenue / salesGoal) * 100, 100);
    const avgOrderValue = orders.length > 0 ? totalRevenue / orders.length : 0;
    
    // Total sum of category values to calculate percentages
    const totalCatSum = catSales.reduce((acc, curr) => acc + curr.total, 0) || 1;

    // Custom Tooltip component for Recharts
    const CustomTooltip = ({ active, payload }: any) => {
      if (active && payload && payload.length) {
        const data = payload[0].payload;
        return (
          <div className="bg-neutral-950 text-white p-3 border border-neutral-850 shadow-xl space-y-1.5 font-mono text-left">
            <p className="text-[10px] uppercase font-bold text-neutral-400 tracking-wider">
              {data.date} ({data.label})
            </p>
            <div className="space-y-1">
              <p className="text-xs text-white flex items-center justify-between gap-6">
                <span>Facturación:</span>
                <span className="font-bold">{formatCurrency(data.revenue)}</span>
              </p>
              <p className="text-xs text-[#FF6B00] flex items-center justify-between gap-6">
                <span>Volumen:</span>
                <span className="font-bold">{data.orders} {data.orders === 1 ? 'orden' : 'órdenes'}</span>
              </p>
            </div>
          </div>
        );
      }
      return null;
    };

    return (
      <div className="space-y-6 animate-fade-in" id="dashboard-tab-content">
        {/* Banner de Sandbox / Alerta Superior */}
        <div className="bg-neutral-50 border border-neutral-200 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="p-2 bg-neutral-100 text-neutral-900 shrink-0">
              <Activity size={16} className="animate-pulse" />
            </div>
            <div>
              <h4 className="font-display font-bold text-xs uppercase tracking-widest text-neutral-950">Módulo de Monitoreo Gerencial</h4>
              <p className="text-[11px] text-neutral-500 font-mono mt-0.5">
                Vista de control en tiempo real. Puede simular transacciones de compra, ajustar metas comerciales o vaciar los historiales locales.
              </p>
            </div>
          </div>
          <button
            onClick={handleSimulateRandomOrder}
            className="px-4 py-2 bg-neutral-950 hover:bg-neutral-800 text-white text-[10px] font-mono font-black uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-1.5 self-start md:self-auto shrink-0"
          >
            <Plus size={14} />
            <span>Simular Transacción (COP)</span>
          </button>
        </div>

        {/* Grid de KPIs Clave */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Tarjeta 1: Ingresos Totales */}
          <div className="bg-white border border-neutral-200 p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] uppercase font-mono tracking-widest text-neutral-400 font-bold">Ingresos Totales</span>
                <p className="text-lg sm:text-xl font-display font-black font-mono mt-1 text-neutral-950">
                  {formatCurrency(totalRevenue)}
                </p>
              </div>
              <div className="p-2 bg-neutral-100 text-neutral-900">
                <TrendingUp size={16} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-[9px] font-mono text-neutral-500 mb-1.5">
                <span>Meta: {formatCurrency(salesGoal)}</span>
                <span className="font-bold text-neutral-950">{targetProgress.toFixed(0)}%</span>
              </div>
              <div className="w-full bg-neutral-100 h-1 rounded-none overflow-hidden">
                <div 
                  className="bg-neutral-950 h-full transition-all duration-500" 
                  style={{ width: `${targetProgress}%` }}
                />
              </div>
            </div>
          </div>

          {/* Tarjeta 2: Pedidos Recibidos */}
          <div className="bg-white border border-neutral-200 p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] uppercase font-mono tracking-widest text-neutral-400 font-bold">Órdenes Registradas</span>
                <p className="text-xl sm:text-2xl font-display font-black font-mono mt-1 text-neutral-950">
                  {orders.length}
                </p>
              </div>
              <div className="p-2 bg-neutral-100 text-neutral-900">
                <ShoppingBag size={16} />
              </div>
            </div>
            <div className="text-[10px] font-mono text-neutral-500">
              Ticket Promedio: <span className="font-bold text-neutral-900">{formatCurrency(avgOrderValue)}</span>
            </div>
          </div>

          {/* Tarjeta 3: Visitantes Activos en Tiempo Real */}
          <div className="bg-white border border-neutral-200 p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] uppercase font-mono tracking-widest text-neutral-400 font-bold">Tráfico en Vivo</span>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-xl sm:text-2xl font-display font-black font-mono text-neutral-900">
                    {activeVisitors}
                  </p>
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                  </span>
                </div>
              </div>
              <div className="p-2 bg-neutral-100 text-neutral-800">
                <Users size={16} />
              </div>
            </div>
            <div className="text-[10px] font-mono text-neutral-500">
              Tasa Conversión: <span className="font-bold text-neutral-900">3.42% (Simulado)</span>
            </div>
          </div>

          {/* Tarjeta 4: Artículos Despachados */}
          <div className="bg-white border border-neutral-200 p-5 flex flex-col justify-between space-y-4 shadow-sm">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] uppercase font-mono tracking-widest text-neutral-400 font-bold">Unidades Vendidas</span>
                <p className="text-xl sm:text-2xl font-display font-black font-mono mt-1 text-neutral-900">
                  {totalItemsSold} u.
                </p>
              </div>
              <div className="p-2 bg-neutral-100 text-neutral-900">
                <Package size={16} />
              </div>
            </div>
            <div className="text-[10px] font-mono text-neutral-500">
              Catálogo Activo: <span className="font-bold text-neutral-900">{products.length} SKU</span>
            </div>
          </div>
        </div>

        {/* Fila de Gráficos de Análisis */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Gráfico 1: Ventas Semanales (Recharts Line Chart) */}
          <div className="lg:col-span-2 bg-white border border-neutral-200 p-5 space-y-4 shadow-sm flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-display font-bold text-xs uppercase tracking-widest text-neutral-950">Volumen de Ventas Diario & Facturación</h4>
                <p className="text-[9px] text-neutral-500 font-mono">Análisis de volumen de órdenes y facturación de los últimos 7 días.</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-mono px-2 py-0.5 border border-neutral-200 text-neutral-700 bg-neutral-50 uppercase tracking-wider">
                  Métricas Consolidadas
                </span>
              </div>
            </div>

            {/* Recharts Line Chart Container */}
            <div className="relative pt-2 h-48 w-full border border-neutral-200 bg-neutral-50/50 flex items-center justify-center">
              {orders.length === 0 ? (
                <div className="text-center py-6 space-y-1.5">
                  <Activity size={20} className="mx-auto text-neutral-400 animate-pulse" />
                  <p className="text-[10px] uppercase font-mono text-neutral-400">Esperando transacciones de prueba...</p>
                </div>
              ) : (
                <div className="w-full h-full relative p-2">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={salesData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                      <CartesianGrid stroke="#e5e7eb" strokeDasharray="4 4" vertical={false} />
                      <XAxis 
                        dataKey="label" 
                        tickLine={false} 
                        axisLine={false}
                        tick={{ fill: '#737373', fontSize: 9, fontFamily: 'monospace', fontWeight: 'bold' }} 
                      />
                      <YAxis 
                        yAxisId="left"
                        tickLine={false} 
                        axisLine={false}
                        tick={{ fill: '#0A0A0A', fontSize: 8, fontFamily: 'monospace' }} 
                        tickFormatter={(value) => {
                          if (value >= 1000000) return `$${(value / 1000000).toFixed(1)}M`;
                          if (value >= 1000) return `$${(value / 1000).toFixed(0)}k`;
                          return `$${value}`;
                        }}
                      />
                      <YAxis 
                        yAxisId="right"
                        orientation="right"
                        tickLine={false} 
                        axisLine={false}
                        tick={{ fill: '#FF6B00', fontSize: 8, fontFamily: 'monospace' }}
                      />
                      <Tooltip content={<CustomTooltip />} />
                      <Line 
                        yAxisId="left"
                        type="monotone" 
                        dataKey="revenue" 
                        stroke="#0A0A0A" 
                        strokeWidth={2}
                        dot={{ stroke: '#0A0A0A', strokeWidth: 1.5, r: 3, fill: '#ffffff' }}
                        activeDot={{ r: 5, stroke: '#0A0A0A', strokeWidth: 2 }}
                        name="Facturación"
                      />
                      <Line 
                        yAxisId="right"
                        type="monotone" 
                        dataKey="orders" 
                        stroke="#FF6B00" 
                        strokeWidth={2}
                        dot={{ stroke: '#FF6B00', strokeWidth: 1.5, r: 3, fill: '#ffffff' }}
                        activeDot={{ r: 5, stroke: '#FF6B00', strokeWidth: 2 }}
                        name="Volumen de Ventas"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            {/* Custom chart legend and details */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-2 pt-2 border-t border-neutral-100 text-[9px] font-mono font-bold">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-neutral-950 inline-block" />
                  <span className="text-neutral-700">Facturación (COP, Izq)</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-[#FF6B00] inline-block" />
                  <span className="text-[#FF6B00]">Volumen de Ventas (Órdenes, Der)</span>
                </div>
              </div>
              <span className="text-neutral-400 font-light text-[8px]">
                ÚLTIMOS 7 DÍAS CONSOLIDADOS
              </span>
            </div>
          </div>

          {/* Gráfico 2: Ventas por Categoría de Producto */}
          <div className="bg-white border border-neutral-200 p-5 space-y-4 shadow-sm">
            <div>
              <h4 className="font-display font-bold text-xs uppercase tracking-widest text-neutral-950">Desglose por Categoría</h4>
              <p className="text-[9px] text-neutral-500 font-mono">Participación de venta real por división del catálogo.</p>
            </div>

            <div className="space-y-3.5 pt-1">
              {catSales.map((cat, idx) => {
                const percent = totalRevenue > 0 ? (cat.total / totalCatSum) * 100 : 0;
                return (
                  <div key={idx} className="space-y-1.5 font-mono text-xs">
                    <div className="flex items-center justify-between text-[11px]">
                      <div className="flex items-center gap-2">
                        <span className="w-1.5 h-1.5 bg-neutral-950" />
                        <span className="font-bold text-neutral-700">{cat.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-[11px]">{formatCurrency(cat.total)}</span>
                        <span className="text-neutral-500 ml-1.5 text-[9px] font-light">({percent.toFixed(0)}%)</span>
                      </div>
                    </div>
                    <div className="w-full bg-neutral-100 h-1.5 rounded-none overflow-hidden">
                      <div 
                        className="bg-neutral-950 h-full transition-all duration-500" 
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}

              {orders.length === 0 && (
                <div className="text-center py-10 text-[10px] text-neutral-400 uppercase tracking-widest font-mono">
                  Sin ventas registradas
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Fila Inferior: Top Sellers & Simulador de Metas */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Columna 1: Artículos de Mayor Rendimiento */}
          <div className="bg-white border border-neutral-200 p-5 space-y-4 shadow-sm">
            <div>
              <h4 className="font-display font-bold text-xs uppercase tracking-widest flex items-center gap-2 text-neutral-950">
                <Award size={13} className="text-neutral-900" />
                Artículos Estrella (Bestsellers)
              </h4>
              <p className="text-[9px] text-neutral-500 font-mono">Top de artículos con mayor facturación en tienda.</p>
            </div>

            {topProducts.length === 0 ? (
              <div className="text-center py-14 border border-dashed border-neutral-200 space-y-2">
                <Star className="mx-auto text-neutral-300" size={18} />
                <p className="text-[10px] uppercase font-mono text-neutral-400">Esperando métricas de órdenes...</p>
              </div>
            ) : (
              <div className="space-y-3.5">
                {topProducts.map((item, idx) => (
                  <div key={idx} className="flex items-center gap-3.5 border-b border-dashed border-neutral-100 pb-3 last:border-b-0 last:pb-0 font-mono text-xs">
                    {/* Rank Badge */}
                    <div className="w-5 h-5 bg-neutral-950 text-white text-[10px] font-black flex items-center justify-center">
                      {idx + 1}
                    </div>

                    {/* Image */}
                    <div className="w-7 h-9 border border-neutral-200 shrink-0 bg-neutral-50">
                      <img src={item.product.image} className="w-full h-full object-cover" alt="" referrerPolicy="no-referrer" />
                    </div>

                    {/* Detail block */}
                    <div className="flex-1 min-w-0">
                      <h5 className="font-sans font-bold truncate text-[11px] text-neutral-900">{item.product.name}</h5>
                      <span className="text-[10px] text-neutral-500">{item.product.category} • {item.quantity} unidades vendidas</span>
                    </div>

                    {/* Income block */}
                    <div className="text-right shrink-0">
                      <p className="font-bold text-neutral-950 text-xs">{formatCurrency(item.total)}</p>
                      <p className="text-[8px] text-neutral-400">Aportación</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Columna 2: Simulador Avanzado y Configuración de Metas */}
          <div className="bg-white border border-neutral-200 p-5 space-y-4 shadow-sm">
            <div>
              <h4 className="font-display font-bold text-xs uppercase tracking-widest flex items-center gap-2 text-neutral-950">
                <Target size={13} className="text-neutral-900" />
                Metas Presupuestarias
              </h4>
              <p className="text-[9px] text-neutral-500 font-mono">Modifica la meta comercial del mes para calibrar los medidores.</p>
            </div>

            <div className="space-y-4 font-mono text-xs pt-1.5">
              {/* Meta Slider */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="text-neutral-500 font-bold">Presupuesto Comercial Mensual:</span>
                  <span className="text-neutral-950 font-black text-xs">{formatCurrency(salesGoal)}</span>
                </div>
                <input 
                  type="range"
                  min={1000000}
                  max={50000000}
                  step={1000000}
                  value={salesGoal}
                  onChange={(e) => setSalesGoal(Number(e.target.value))}
                  className="w-full accent-neutral-950 bg-neutral-100 border border-neutral-200 h-2 cursor-pointer"
                />
                <div className="flex justify-between text-[8px] text-neutral-400">
                  <span>Mín: $1M</span>
                  <span>Med: $25M</span>
                  <span>Máx: $50M</span>
                </div>
              </div>

              {/* Sandbox controls row */}
              <div className="pt-3 border-t border-neutral-100 space-y-3">
                <span className="text-[10px] uppercase font-bold tracking-wider text-neutral-400 block">Acciones de Base de Datos:</span>
                
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      if (window.confirm('¿Deseas reiniciar los pedidos de prueba al estado inicial?')) {
                        const defaults: Order[] = [
                          {
                            id: 'VT-485920',
                            customerName: 'Santiago Bernabéu',
                            customerEmail: 'santiago@gmail.com',
                            customerPhone: '+57 320 482 1953',
                            customerAddress: 'Carrera 7 # 72 - 15',
                            customerCity: 'Bogotá',
                            shippingMethod: 'express',
                            items: [
                              {
                                product: products[0] || { id: '1', name: 'HOODIE VÉRTICE LOGO OVERSISTED', category: 'Hombre', price: 499000, image: '', description: '', sizes: ['M'], colors: [], rating: 5, reviewsCount: 12, tags: ['NUEVO'] },
                                selectedSize: 'M',
                                selectedColor: 'Negro Puro',
                                quantity: 1
                              }
                            ],
                            total: products[0]?.price || 499000,
                            status: 'Preparando',
                            createdAt: new Date(Date.now() - 3600000 * 3).toISOString(), // 3 hours ago
                            notificationsViewed: true
                          },
                          {
                            id: 'VT-104928',
                            customerName: 'Mariana Pajón',
                            customerEmail: 'mariana.pajon@outlook.com',
                            customerPhone: '+57 312 948 1039',
                            customerAddress: 'Calle 10 sur # 48 - 20',
                            customerCity: 'Medellín',
                            shippingMethod: 'standard',
                            items: [
                              {
                                product: products[1] || { id: '2', name: 'OVERSIZED HEAVYWEIGHT T-SHIRT', category: 'Mujer', price: 349000, image: '', description: '', sizes: ['S'], colors: [], rating: 5, reviewsCount: 12, tags: ['NUEVO'] },
                                selectedSize: 'S',
                                selectedColor: 'Blanco Crudo',
                                quantity: 2
                              }
                            ],
                            total: (products[1]?.price || 349000) * 2,
                            status: 'Pendiente',
                            createdAt: new Date(Date.now() - 3600000 * 24).toISOString(), // 24 hours ago
                            notificationsViewed: false
                          }
                        ];
                        setOrders(defaults);
                        showToast('Registro de transacciones reiniciado correctamente.', 'info');
                      }
                    }}
                    className="p-3 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 text-[9px] uppercase font-bold tracking-wider text-neutral-600 hover:text-neutral-900 transition-all cursor-pointer text-center"
                  >
                    Recargar Predeterminados
                  </button>

                  <button
                    onClick={() => {
                      if (window.confirm('¿Seguro que quieres borrar todos los pedidos del historial?')) {
                        setOrders([]);
                        showToast('Historial vaciado. Gráficas listas para nuevas pruebas.', 'info');
                      }
                    }}
                    className="p-3 bg-neutral-50 hover:bg-red-50 hover:border-red-200 hover:text-red-600 border border-neutral-200 text-[9px] uppercase font-bold tracking-wider text-neutral-500 transition-all cursor-pointer text-center"
                  >
                    Limpiar Historial Órdenes
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderOrdersTabContent = () => {
    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 border border-neutral-200 shadow-xs">
          <div>
            <h3 className="font-display font-black text-xs uppercase tracking-widest text-neutral-950">Cola de Despacho Automática</h3>
            <p className="text-[10px] text-neutral-500 font-mono mt-0.5">Visualiza y actualiza los flujos logísticos de compra en tiempo real.</p>
          </div>
          
          {/* Filter pill chips */}
          <div className="flex flex-wrap items-center gap-1">
            {(['TODOS', 'Pendiente', 'Preparando', 'Despachado', 'Entregado'] as const).map((status) => (
              <button
                key={status}
                onClick={() => setOrderFilter(status)}
                className={`px-3 py-1 text-[9px] font-mono font-bold tracking-wider uppercase border cursor-pointer transition-all ${
                  orderFilter === status
                    ? 'bg-neutral-950 border-neutral-950 text-white font-black'
                    : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-400'
                }`}
              >
                {status === 'TODOS' ? 'Todos' : status}
              </button>
            ))}

            <button
              onClick={handleExportOrdersCSV}
              className="px-3 py-1 bg-white hover:bg-neutral-950 hover:text-white text-neutral-950 border border-neutral-250 text-[9px] font-mono font-bold uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 ml-1.5"
              title="Exportar órdenes filtradas a reporte CSV"
            >
              <FileText size={11} />
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>

        {filteredOrders.length === 0 ? (
          <div className="text-center py-20 bg-white border border-dashed border-neutral-200 space-y-3">
            <Clock className="mx-auto text-neutral-400" size={28} />
            <p className="text-xs uppercase font-mono tracking-widest text-neutral-700 font-bold">No hay pedidos en esta cola de despacho.</p>
            <p className="text-[10px] text-neutral-500">Prueba completando una compra en el carrito mediante el Simulador de Pago.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredOrders.map((order) => {
              const statusConfig = {
                Pendiente: { color: 'text-amber-600 border-amber-300 bg-amber-50', icon: AlertCircle },
                Preparando: { color: 'text-blue-600 border-blue-300 bg-blue-50', icon: Clock },
                Despachado: { color: 'text-purple-600 border-purple-300 bg-purple-50', icon: Truck },
                Entregado: { color: 'text-emerald-600 border-emerald-300 bg-emerald-50', icon: CheckCircle }
              }[order.status];

              const IconComponent = statusConfig.icon;

              return (
                <div 
                  key={order.id}
                  className={`border p-6 bg-white border-neutral-200 relative transition-all hover:shadow-xs ${
                    !order.notificationsViewed ? 'ring-1 ring-neutral-950' : ''
                  }`}
                >
                  {/* New Ribbon */}
                  {!order.notificationsViewed && (
                    <div className="absolute top-0 right-0 bg-neutral-950 text-white text-[8px] font-mono px-2 py-0.5 uppercase tracking-widest font-black">
                      NUEVO PEDIDO
                    </div>
                  )}

                  <div className="flex flex-col lg:flex-row justify-between gap-6">
                    <div className="space-y-4 flex-1">
                      {/* Title & Date */}
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="font-display font-black text-sm text-neutral-950 font-mono">
                          {order.id}
                        </span>
                        <span className="text-[10px] font-mono text-neutral-400">
                          {new Date(order.createdAt).toLocaleString()}
                        </span>
                        <span className={`px-2 py-0.5 border text-[9px] font-mono font-bold uppercase flex items-center gap-1 ${statusConfig.color}`}>
                          <IconComponent size={10} />
                          {order.status}
                        </span>
                      </div>

                      {/* Customer information details */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2 text-[11px] leading-relaxed text-neutral-700">
                        <div>
                          <span className="text-neutral-500 font-mono">Cliente:</span>{' '}
                          <strong className="font-black text-neutral-900">{order.customerName}</strong>
                        </div>
                        <div>
                          <span className="text-neutral-500 font-mono">Contacto:</span>{' '}
                          <strong className="font-mono text-neutral-900">{order.customerPhone}</strong>
                        </div>
                        <div>
                          <span className="text-neutral-500 font-mono">Correo:</span>{' '}
                          <span className="text-neutral-900 underline font-mono">{order.customerEmail}</span>
                        </div>
                        <div className="sm:col-span-2">
                          <span className="text-neutral-500 font-mono">Destino:</span>{' '}
                          <strong className="font-sans text-neutral-900">{order.customerCity}, {order.customerAddress}</strong>
                        </div>
                        <div>
                          <span className="text-neutral-500 font-mono">Envío:</span>{' '}
                          <strong className="font-mono uppercase text-neutral-950 text-[10px] font-black">{order.shippingMethod === 'express' ? '⚡ EXPRESS' : '🐢 ESTÁNDAR'}</strong>
                        </div>
                      </div>

                      {/* Products summary */}
                      <div className="pt-3 border-t border-dashed border-neutral-200 space-y-2">
                        <span className="text-[10px] uppercase font-mono tracking-widest text-neutral-500 font-black block">
                          Ítems de la orden:
                        </span>
                        <div className="space-y-2">
                          {order.items.map((item, idx) => (
                            <div key={idx} className="flex items-center gap-3 text-[11px] font-mono text-neutral-850">
                              <div className="w-5 h-7 bg-neutral-100 border border-neutral-200 overflow-hidden shrink-0">
                                <img src={item.product.image} className="w-full h-full object-cover" alt="" referrerPolicy="no-referrer" />
                              </div>
                              <span className="font-bold text-neutral-900 truncate max-w-[200px]">{item.product.name}</span>
                              <span className="text-neutral-500">• Talla {item.selectedSize}</span>
                              <span className="text-neutral-500">• {item.selectedColor}</span>
                              <span className="text-neutral-950 text-xs font-black ml-auto">
                                {item.quantity} x {formatCurrency(item.product.price)}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Action controls */}
                    <div className="flex flex-col sm:flex-row lg:flex-col justify-between items-end gap-4 shrink-0 border-t lg:border-t-0 lg:border-l border-neutral-200 pt-4 lg:pt-0 lg:pl-6 min-w-[150px]">
                      <div className="text-left sm:text-right w-full lg:w-auto">
                        <span className="text-[10px] text-neutral-500 uppercase font-mono tracking-widest">Total Cobrado</span>
                        <p className="text-base sm:text-xl font-display font-black text-neutral-950 font-mono mt-0.5">
                          {formatCurrency(order.total)}
                        </p>
                      </div>

                      <div className="flex flex-col gap-2 w-full">
                        <div className="flex flex-wrap items-center gap-1 w-full justify-end">
                          {(['Pendiente', 'Preparando', 'Despachado', 'Entregado'] as const).map((st) => (
                            <button
                              key={st}
                              onClick={() => handleUpdateOrderStatus(order.id, st)}
                              className={`px-1.5 py-0.5 text-[8px] font-mono font-bold tracking-wider uppercase border cursor-pointer transition-colors ${
                                order.status === st
                                  ? 'bg-neutral-950 text-white border-neutral-950'
                                  : 'bg-white text-neutral-500 border-neutral-200 hover:text-neutral-900 hover:border-neutral-400'
                              }`}
                              title={`Actualizar estado a ${st}`}
                            >
                              {st === 'Pendiente' ? 'Pend' : st === 'Preparando' ? 'Prep' : st === 'Despachado' ? 'Desp' : 'Entr'}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setSelectedInvoiceOrder(order)}
                            className="px-2 py-1 text-[8px] font-mono font-bold tracking-wider uppercase border border-neutral-250 hover:border-neutral-950 bg-white hover:bg-neutral-50 text-neutral-900 transition-colors cursor-pointer flex items-center gap-1 shrink-0"
                            title="Generar Factura Corporativa"
                          >
                            <FileText size={10} />
                            <span>Factura</span>
                          </button>

                          <button
                            onClick={() => handleDeleteOrder(order.id)}
                            className="p-1.5 text-neutral-400 hover:text-red-600 transition-colors cursor-pointer border border-neutral-200 hover:border-red-200 bg-white"
                            title="Borrar del registro"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  const renderCouponsTabContent = () => {
    return (
      <div className="space-y-6 animate-fade-in" id="coupons-tab-content">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left column: Add coupon form */}
          <div className="bg-white p-6 border border-neutral-200 shadow-sm space-y-4">
            <div>
              <h4 className="font-display font-bold text-xs uppercase tracking-widest text-neutral-950">Crear Nuevo Cupón</h4>
              <p className="text-[10px] text-neutral-500 font-mono mt-0.5">Registre ofertas de descuento para incentivar compras.</p>
            </div>

            <form onSubmit={handleCreateCoupon} className="space-y-4 font-mono text-xs">
              <div className="space-y-1">
                <label className="block text-[10px] uppercase font-bold text-neutral-600">Código del Cupón *</label>
                <input 
                  type="text"
                  required
                  placeholder="Ej. VERANOSASTRE30"
                  value={newCouponCode}
                  onChange={(e) => setNewCouponCode(e.target.value)}
                  className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 placeholder-neutral-400 focus:outline-none uppercase focus:border-neutral-950"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold text-neutral-600">% Descuento *</label>
                  <input 
                    type="number"
                    required
                    min="1"
                    max="100"
                    placeholder="30"
                    value={newCouponDiscount}
                    onChange={(e) => setNewCouponDiscount(e.target.value)}
                    className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-neutral-950"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold text-neutral-600">Compra Mínima (COP)</label>
                  <input 
                    type="number"
                    min="0"
                    placeholder="150000"
                    value={newCouponMinAmount}
                    onChange={(e) => setNewCouponMinAmount(e.target.value)}
                    className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-neutral-950"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] uppercase font-bold text-neutral-600">Límite de Usos (Opcional)</label>
                <input 
                  type="number"
                  min="1"
                  placeholder="Ej. 100"
                  value={newCouponLimit}
                  onChange={(e) => setNewCouponLimit(e.target.value)}
                  className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-neutral-950"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[10px] uppercase font-bold text-neutral-600">Descripción Corta</label>
                <input 
                  type="text"
                  placeholder="Ej. 30% Off en toda la línea de Hombre"
                  value={newCouponDesc}
                  onChange={(e) => setNewCouponDesc(e.target.value)}
                  className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 placeholder-neutral-400 focus:outline-none focus:border-neutral-950"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3 bg-neutral-950 hover:bg-neutral-850 text-white font-mono font-bold uppercase tracking-wider text-[10px] transition-colors cursor-pointer"
              >
                + Guardar Código de Descuento
              </button>
            </form>
          </div>

          {/* Right column: coupons database grid */}
          <div className="lg:col-span-2 bg-white p-6 border border-neutral-200 shadow-sm space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h4 className="font-display font-bold text-xs uppercase tracking-widest text-neutral-950">Base de Datos de Cupones Activos</h4>
                <p className="text-[10px] text-neutral-500 font-mono mt-0.5">Administre códigos de descuento que la pasarela validará de forma dinámica.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left font-mono text-xs border-collapse">
                <thead>
                  <tr className="border-b border-neutral-200 text-neutral-500 bg-neutral-50">
                    <th className="p-3 font-bold uppercase tracking-wider text-[10px]">CÓDIGO</th>
                    <th className="p-3 font-bold uppercase tracking-wider text-[10px]">DESCUENTO</th>
                    <th className="p-3 font-bold uppercase tracking-wider text-[10px]">RESTRICCIONES</th>
                    <th className="p-3 font-bold uppercase tracking-wider text-[10px]">USOS</th>
                    <th className="p-3 font-bold uppercase tracking-wider text-[10px]">ESTADO</th>
                    <th className="p-3 font-bold uppercase tracking-wider text-[10px]">ACCIONES</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100">
                  {coupons.map((c) => (
                    <tr key={c.code} className="hover:bg-neutral-50/50 font-mono text-xs">
                      <td className="p-3 font-black text-neutral-900">
                        <span className="px-2 py-1 bg-neutral-100 text-neutral-900 rounded-none border border-neutral-200">
                          {c.code}
                        </span>
                      </td>
                      <td className="p-3 text-emerald-600 font-bold">
                        {c.discountPercent}% OFF
                      </td>
                      <td className="p-3 text-neutral-550">
                        <div className="space-y-0.5">
                          <p className="text-neutral-900 font-medium">{c.description}</p>
                          <p className="text-[10px] text-neutral-400">
                            Mínimo: {formatCurrency(c.minOrderAmount)} • Límite: {c.limit ? `${c.limit} usos` : 'Ilimitado'}
                          </p>
                        </div>
                      </td>
                      <td className="p-3 text-neutral-700">
                        <strong>{c.usedCount}</strong> usos
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => handleToggleCouponLocal(c.code, c.active)}
                          className={`px-2 py-0.5 text-[9px] font-bold uppercase border cursor-pointer transition-colors ${
                            c.active
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                              : 'bg-red-50 text-red-700 border-red-300'
                          }`}
                        >
                          {c.active ? 'ACTIVO' : 'INACTIVO'}
                        </button>
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => handleDeleteCouponLocal(c.code)}
                          className="p-1.5 text-neutral-400 hover:text-red-600 transition-colors cursor-pointer border border-neutral-200 hover:border-red-200 bg-white"
                          title="Eliminar"
                        >
                          <Trash2 size={12} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderSupportTabContent = () => {
    return (
      <div className="space-y-6 animate-fade-in font-sans text-xs" id="support-tab-content">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[550px]">
          {/* Left Panel: Lista de sesiones activas */}
          <div className="bg-white border border-neutral-200 p-4 flex flex-col shadow-sm overflow-hidden">
            <div className="mb-3 shrink-0">
              <h4 className="font-display font-bold text-xs uppercase tracking-widest text-neutral-950">Centro de Operaciones CRM</h4>
              <p className="text-[10px] text-neutral-500 font-mono mt-0.5">Selecciona una sesión para responder.</p>
            </div>

            {/* Lista de sesiones */}
            <div className="flex-1 overflow-y-auto space-y-1.5 min-h-0">
              {chatSessions.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center gap-2">
                  <Headphones size={20} className="text-neutral-300" />
                  <p className="text-[10px] font-mono text-neutral-400 uppercase">Sin conversaciones activas</p>
                </div>
              ) : (
                chatSessions.map((session) => (
                  <button
                    key={session.id}
                    onClick={() => setSelectedSessionId(session.id)}
                    className={`w-full text-left p-3 border flex items-start gap-2.5 transition-all ${
                      selectedSessionId === session.id
                        ? 'bg-orange-electric/5 border-l-2 border-orange-electric'
                        : 'border-neutral-100 hover:bg-neutral-50'
                    }`}
                  >
                    <div className={`p-1.5 shrink-0 ${selectedSessionId === session.id ? 'bg-orange-electric text-white' : 'bg-neutral-100 text-neutral-500'}`}>
                      <Headphones size={12} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono font-bold text-[10px] text-neutral-700 truncate">
                          {session.id.length > 16 ? `...${session.id.slice(-12)}` : session.id}
                        </span>
                        {session.unread > 0 && (
                          <span className="bg-orange-electric text-white text-[8px] font-bold px-1.5 py-0.5 shrink-0">
                            {session.unread}
                          </span>
                        )}
                      </div>
                      <p className="text-[9px] text-neutral-400 font-mono mt-0.5 truncate">{session.lastMessage}</p>
                    </div>
                  </button>
                ))
              )}
            </div>

            <div className="pt-3 border-t border-dashed border-neutral-150 shrink-0 mt-2">
              <button
                onClick={handleClearChatHistory}
                disabled={!selectedSessionId}
                className="w-full py-2 bg-neutral-100 hover:bg-red-50 hover:text-red-600 disabled:opacity-40 text-neutral-700 text-[9px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer text-center"
              >
                Eliminar Sesión Seleccionada
              </button>
            </div>
          </div>

          {/* Right Panel: Chat message log and reply action */}
          <div className="lg:col-span-2 bg-white border border-neutral-200 flex flex-col justify-between shadow-sm overflow-hidden h-full">
            {/* Header */}
            <div className="p-4 border-b border-neutral-150 flex items-center justify-between bg-neutral-50 shrink-0">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                </span>
                <span className="text-xs font-mono font-bold text-neutral-800 truncate">
                  {selectedSessionId
                    ? `SESIÓN: ${selectedSessionId.length > 20 ? `...${selectedSessionId.slice(-16)}` : selectedSessionId}`
                    : 'SELECCIONA UNA SESIÓN'}
                </span>
              </div>
              <span className="text-[9px] font-mono bg-neutral-200 text-neutral-700 px-1.5 py-0.5 font-bold shrink-0">
                {chatMessages.length} mensajes
              </span>
            </div>

            {/* Chat message bubbles roll panel */}
            <div className="flex-1 p-5 overflow-y-auto space-y-4 bg-[#FAFAFA] min-h-0 text-left text-xs">
              {!selectedSessionId ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-20 space-y-2">
                  <Headphones size={24} className="text-neutral-300" />
                  <p className="text-[10px] uppercase font-mono text-neutral-400">Selecciona una sesión de la lista para ver la conversación.</p>
                </div>
              ) : chatMessages.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center py-20 space-y-2">
                  <Headphones size={24} className="text-neutral-300" />
                  <p className="text-[10px] uppercase font-mono text-neutral-400">No hay mensajes en esta sesión.</p>
                </div>
              ) : (
                chatMessages.map((msg, index) => (
                  <div
                    key={msg.id || index}
                    className={`flex flex-col ${msg.sender === 'agent' ? 'items-end' : 'items-start'}`}
                  >
                    <div className={`max-w-[75%] p-3 text-xs leading-relaxed ${
                      msg.sender === 'agent'
                        ? 'bg-neutral-950 text-white rounded-none border border-neutral-900'
                        : 'bg-white border border-neutral-200 text-neutral-800 rounded-none shadow-xs'
                    }`}>
                      {msg.text}
                    </div>
                    <span className="text-[8px] font-mono text-neutral-450 mt-1 uppercase px-1">
                      {msg.sender === 'agent' ? 'TÚ (ASESOR VIP)' : 'CLIENTE'} • {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Input Form Footer */}
            <form onSubmit={handleSendAdminReply} className="p-3.5 border-t border-neutral-150 flex gap-2 items-center bg-white shrink-0">
              <input
                type="text"
                placeholder={selectedSessionId ? 'Escribe tu respuesta...' : 'Selecciona una sesión primero...'}
                value={adminReplyText}
                onChange={(e) => setAdminReplyText(e.target.value)}
                disabled={!selectedSessionId}
                className="flex-1 py-2 px-3 font-mono text-xs bg-white border border-neutral-250 focus:outline-none focus:border-neutral-950 rounded-none text-neutral-900 disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!adminReplyText.trim() || !selectedSessionId}
                className="px-5 py-2.5 bg-neutral-950 hover:bg-orange-electric border border-neutral-950 hover:border-transparent text-white text-[10px] font-mono font-bold uppercase tracking-wider rounded-none transition-colors disabled:opacity-40 disabled:hover:bg-neutral-950 cursor-pointer"
              >
                Enviar Respuesta
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  };

  const renderUploadTabContent = () => {
    return (
      <div className="max-w-3xl mx-auto bg-white p-6 sm:p-8 border border-neutral-200 shadow-xs space-y-6">
        <div>
          <h3 className="font-display font-black text-xs uppercase tracking-widest text-neutral-950">Formulario de Carga Logística</h3>
          <p className="text-[10px] text-neutral-500 font-mono mt-0.5">Añade productos de temporada directamente al catálogo sin modificar el código.</p>
        </div>

        <form onSubmit={handleAddProductSubmit} className="space-y-5 text-xs font-mono text-neutral-900">
          <div>
            <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600 mb-1.5">Nombre del Producto *</label>
            <input
              type="text"
              required
              placeholder="Ej. SNEAKERS URBAN SPORT V1"
              value={prodName}
              onChange={(e) => setProdName(e.target.value)}
              className="w-full p-3 bg-white border border-neutral-250 text-neutral-900 placeholder-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600 mb-1.5">Categoría General *</label>
              <select
                value={prodCategory}
                onChange={(e) => setProdCategory(e.target.value as Product['category'])}
                className="w-full p-3 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950"
              >
                <option value="Hombre">Hombre</option>
                <option value="Mujer">Mujer</option>
                <option value="Niños">Niños</option>
                <option value="Calzado">Calzado</option>
                <option value="Accesorios">Accesorios</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600 mb-1.5">Precio de Venta (COP) *</label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-neutral-400 font-bold">$</span>
                <input
                  type="number"
                  required
                  step="1"
                  placeholder="349000"
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  className="w-full p-3 pl-7 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600 mb-1.5">Precio Anterior / Tachado</label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-neutral-400 font-bold">$</span>
                <input
                  type="number"
                  step="0.01"
                  placeholder="Opcional. Ej. 120.00"
                  value={prodPrevPrice}
                  onChange={(e) => setProdPrevPrice(e.target.value)}
                  className="w-full p-3 pl-7 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600 mb-1.5">Tallas con Stock Disponible</label>
            <div className="flex flex-wrap gap-1.5">
              {['XS', 'S', 'M', 'L', 'XL', '38', '39', '40', '41', '42', 'U'].map((size) => {
                const isSelected = selectedSizes.includes(size);
                return (
                  <button
                    type="button"
                    key={size}
                    onClick={() => handleToggleSize(size)}
                    className={`w-9 h-9 border cursor-pointer font-mono font-bold flex items-center justify-center transition-colors ${
                      isSelected 
                        ? 'bg-neutral-950 border-neutral-950 text-white font-black' 
                        : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-400'
                    }`}
                  >
                    {size}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600 mb-1.5">Colores del Producto</label>
            <div className="flex items-center gap-2 mb-2">
              <input
                type="text"
                placeholder="Ej. Flúor Neon, Blanco, Rojo Fuego"
                value={colorInput}
                onChange={(e) => setColorInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddColor();
                  }
                }}
                className="flex-1 p-2 bg-white border border-neutral-250 text-neutral-900 text-xs focus:outline-none focus:ring-1 focus:ring-neutral-950"
              />
              <button
                type="button"
                onClick={handleAddColor}
                className="px-4 py-2 bg-neutral-950 hover:bg-neutral-800 text-white font-bold transition-all text-xs shrink-0 cursor-pointer"
              >
                Añadir Color
              </button>
            </div>
            
            <div className="flex flex-wrap gap-1.5">
              {prodColors.map((color, idx) => (
                <div key={idx} className="px-2.5 py-1 bg-neutral-50 border border-neutral-200 rounded-none flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full shrink-0 border border-neutral-300 ${color.class}`} />
                  <span className="text-[10px] text-neutral-800 font-bold">{color.name}</span>
                  <button 
                    type="button" 
                    onClick={() => handleRemoveColor(idx)}
                    className="text-neutral-400 hover:text-red-500 transition-colors ml-1 font-bold font-sans cursor-pointer text-[10px]"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600 mb-1.5">Ficha Descriptiva del Producto *</label>
            <textarea
              required
              rows={3}
              placeholder="Describe los detalles premium, tejidos y materiales del producto de moda..."
              value={prodDesc}
              onChange={(e) => setProdDesc(e.target.value)}
              className="w-full p-3 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950 leading-relaxed font-sans"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600 mb-1.5">Imagen del Producto *</label>

            {/* Opción A: subir archivo local */}
            <div className={`border-2 border-dashed rounded-none p-4 mb-3 text-center transition-colors ${
              uploadingImage ? 'border-orange-electric bg-orange-electric/5' : 'border-neutral-200 hover:border-neutral-400'
            }`}>
              <label className="cursor-pointer flex flex-col items-center gap-2">
                {uploadingImage ? (
                  <span className="text-[10px] font-mono text-orange-electric animate-pulse">Subiendo imagen...</span>
                ) : (
                  <>
                    <Upload size={18} className="text-neutral-400" />
                    <span className="text-[10px] font-mono text-neutral-500">
                      {prodImage && !prodImage.startsWith('http') ? 'Imagen cargada' : 'Subir desde tu equipo (JPG, PNG, WEBP · máx. 5 MB)'}
                    </span>
                    {prodImage && (
                      <span className="text-[9px] text-emerald-600 font-mono break-all text-center max-w-xs">✓ {prodImage.split('/').pop()}</span>
                    )}
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  disabled={uploadingImage}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleImageFileUpload(file);
                  }}
                />
              </label>
            </div>

            {/* Opción B: URL externa */}
            <input
              type="url"
              placeholder="O pega una URL de imagen externa..."
              value={prodImage}
              onChange={(e) => setProdImage(e.target.value)}
              className="w-full p-3 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:ring-1 focus:ring-neutral-950 focus:border-neutral-950 text-[11px]"
            />
            
            <div className="mt-3">
              <span className="text-[10px] text-neutral-500 block mb-2">Plantillas rápidas de Unsplash:</span>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2">
                {unsplashTemplates.map((item, idx) => {
                  const isSelected = prodImage === item.url;
                  return (
                    <div 
                      key={idx}
                      onClick={() => setProdImage(item.url)}
                      className={`group relative h-16 border cursor-pointer overflow-hidden transition-all ${
                        isSelected ? 'border-neutral-950 ring-1 ring-neutral-950' : 'border-neutral-200 hover:border-neutral-400'
                      }`}
                    >
                      <img src={item.url} className="w-full h-full object-cover group-hover:scale-105 transition-transform" alt="" referrerPolicy="no-referrer" />
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center p-1 text-center">
                        <span className="text-[8px] leading-tight text-white font-bold tracking-wide">{item.name}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Imagen Hover */}
          <div>
            <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600 mb-1.5">Imagen Hover (al pasar el cursor por la tarjeta)</label>
            <div className="flex gap-3 items-start">
              {prodHoverImage && <img src={prodHoverImage} alt="hover preview" className="w-14 border border-neutral-200 shrink-0 object-cover" style={{ height: '72px' }} referrerPolicy="no-referrer" />}
              <div className="flex-1 space-y-2">
                <div className={`border-2 border-dashed p-3 text-center transition-colors ${uploadingHoverImage ? 'border-orange-electric bg-orange-electric/5' : 'border-neutral-200 hover:border-neutral-400'}`}>
                  <label className="cursor-pointer flex flex-col items-center gap-1.5">
                    {uploadingHoverImage ? <span className="text-[10px] font-mono text-orange-electric animate-pulse">Subiendo...</span> : <>
                      <Upload size={15} className="text-neutral-400" />
                      <span className="text-[10px] font-mono text-neutral-500">Subir imagen de hover (opcional)</span>
                      {prodHoverImage && <span className="text-[9px] text-emerald-600 font-mono">✓ Cargada</span>}
                    </>}
                    <input type="file" accept="image/*" className="hidden" disabled={uploadingHoverImage}
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleHoverImageFileUpload(f); }} />
                  </label>
                </div>
                <input type="url" placeholder="O URL de imagen hover..." value={prodHoverImage}
                  onChange={(e) => setProdHoverImage(e.target.value)}
                  className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950 text-[11px]" />
              </div>
            </div>
          </div>

          {/* Galería de imágenes adicionales */}
          <div>
            <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600 mb-1.5">
              Galería de Imágenes Adicionales <span className="text-neutral-400 font-normal normal-case">({prodImages.length} imagen{prodImages.length !== 1 ? 'es' : ''})</span>
            </label>
            <p className="text-[9px] text-neutral-400 font-mono mb-2">Se mostrarán en el detalle del producto. Puedes agregar hasta 10 imágenes.</p>
            {/* Thumbnails */}
            {prodImages.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-3">
                {prodImages.map((url, idx) => (
                  <div key={idx} className="relative group">
                    <img src={url} alt="" className="w-14 object-cover border border-neutral-200" style={{ height: '72px', width: '56px' }} referrerPolicy="no-referrer" />
                    <button type="button" onClick={() => setProdImages(prev => prev.filter((_, i) => i !== idx))}
                      className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-[9px] font-bold">×</button>
                  </div>
                ))}
              </div>
            )}
            {/* Upload + URL */}
            <div className="flex gap-2">
              <div className={`border border-dashed p-2.5 text-center transition-colors shrink-0 cursor-pointer ${uploadingGalleryImage ? 'border-orange-electric bg-orange-electric/5' : 'border-neutral-200 hover:border-neutral-400'}`}>
                <label className="cursor-pointer flex flex-col items-center gap-1 text-[10px] font-mono text-neutral-500">
                  {uploadingGalleryImage ? <span className="text-orange-electric animate-pulse text-[9px]">Subiendo...</span> : <><Upload size={13} className="text-neutral-400" /><span>Subir</span></>}
                  <input type="file" accept="image/*" className="hidden" disabled={uploadingGalleryImage}
                    onChange={(e) => { const f = e.target.files?.[0]; if (f) handleGalleryImageFileUpload(f); }} />
                </label>
              </div>
              <input type="url" placeholder="O pegar URL de imagen de galería + Enter..."
                value={prodNewImageUrl}
                onChange={(e) => setProdNewImageUrl(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const url = prodNewImageUrl.trim();
                    if (url) { setProdImages(prev => [...prev, url]); setProdNewImageUrl(''); }
                  }
                }}
                className="flex-1 p-2.5 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950 text-[11px]" />
              <button type="button" onClick={() => {
                const url = prodNewImageUrl.trim();
                if (url) { setProdImages(prev => [...prev, url]); setProdNewImageUrl(''); }
              }} className="px-4 py-2 bg-neutral-950 text-white text-[10px] font-bold cursor-pointer hover:bg-neutral-800 shrink-0">
                Añadir
              </button>
            </div>
          </div>

          <div className="pt-4 border-t border-neutral-200">
            <button
              type="submit"
              className="w-full py-4 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-display font-black uppercase tracking-widest transition-colors duration-200 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Plus size={16} />
              Subir e Incorporar al Catálogo de VÉRTICE
            </button>
          </div>
        </form>
      </div>
    );
  };

  const renderInventoryTabContent = () => {
    return (
      <div className="space-y-4">
        <div className="bg-white p-6 border border-neutral-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-black text-xs uppercase tracking-widest text-neutral-950">Catálogo e Inventario General ({products.length} productos)</h3>
            <p className="text-[10px] text-neutral-500 font-mono mt-0.5">Ajusta precios de venta y remueve stock permanentemente del escaparate.</p>
          </div>
        </div>

        <div className="border border-neutral-200 overflow-x-auto rounded-none text-xs font-mono bg-white shadow-xs">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-neutral-50 text-neutral-600 border-b border-neutral-200 uppercase text-[9px] tracking-widest font-black">
                <th className="p-4">Producto</th>
                <th className="p-4">Categoría</th>
                <th className="p-4">Precio base</th>
                <th className="p-4">Medidas</th>
                <th className="p-4">Colores</th>
                <th className="p-4">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-neutral-50/50 transition-colors">
                  <td className="p-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-10 border border-neutral-200 bg-neutral-50 shrink-0">
                        <img src={p.image} className="w-full h-full object-cover" alt="" referrerPolicy="no-referrer" />
                      </div>
                      <div>
                        <strong className="block text-[11px] font-black font-sans text-neutral-900 truncate max-w-[160px]">{p.name}</strong>
                        <span className="text-[9px] text-neutral-400 font-mono">ID: {p.id}</span>
                      </div>
                    </div>
                  </td>
                  <td className="p-4">
                    <span className="px-2 py-0.5 bg-neutral-100 text-neutral-800 font-bold uppercase text-[9px] border border-neutral-200">
                      {p.category}
                    </span>
                  </td>
                  <td className="p-4">
                    {editingProdId === p.id ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.01"
                          value={editPriceVal}
                          onChange={(e) => setEditPriceVal(e.target.value)}
                          className="w-20 p-1 bg-white border border-neutral-900 text-neutral-900 text-[11px] focus:outline-none"
                        />
                        <button
                          onClick={() => handleSavePriceEdit(p.id)}
                          className="p-1.5 bg-neutral-950 hover:bg-neutral-850 text-white cursor-pointer"
                        >
                          <Check size={11} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-neutral-950 font-black font-mono">{formatCurrency(p.price)}</span>
                        <button
                          onClick={() => handleStartEditingPrice(p)}
                          className="text-neutral-400 hover:text-neutral-900 transition-colors cursor-pointer"
                        >
                          <Edit2 size={11} />
                        </button>
                      </div>
                    )}
                  </td>
                  <td className="p-4 text-neutral-650 max-w-[140px] truncate">{p.sizes.join(', ')}</td>
                  <td className="p-4">
                    <div className="flex -space-x-1.5 overflow-hidden">
                      {p.colors.map((c, idx) => (
                        <div
                          key={idx}
                          className={`w-3.5 h-3.5 rounded-full border border-neutral-300 ring-1 ring-white ${c.class}`}
                          title={c.name}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="p-4">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => openEditProduct(p)}
                        className="p-1.5 text-neutral-400 hover:text-neutral-900 transition-colors cursor-pointer border border-neutral-200 hover:border-neutral-400 bg-white"
                        title="Editar producto completo"
                      >
                        <Edit2 size={13} />
                      </button>
                      <button
                        onClick={() => handleDeleteProduct(p.id, p.name)}
                        className="p-1.5 text-neutral-400 hover:text-red-600 transition-colors cursor-pointer border border-neutral-200 hover:border-red-200 bg-white"
                        title="Eliminar producto"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  const renderNotificationsTabContent = () => {
    return (
      <div className="space-y-6 animate-fade-in text-neutral-900" id="notifications-tab-content">
        {/* Setup and Configuration Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Web Notification Permission & Testing Panel */}
          <div className="bg-white p-6 border border-neutral-200 shadow-sm space-y-5">
            <div>
              <h4 className="font-display font-black text-xs uppercase tracking-widest text-neutral-950 flex items-center gap-2">
                <Settings size={14} className="text-orange-electric" />
                Configuración de Notificaciones
              </h4>
              <p className="text-[10px] text-neutral-500 font-mono mt-0.5">
                Active notificaciones push del sistema o simule alertas de escritorio en tiempo real.
              </p>
            </div>

            <div className="space-y-4 font-mono text-xs">
              {/* Permission Status Line */}
              <div className="flex items-center justify-between p-3 bg-neutral-50 border border-neutral-200">
                <span className="text-neutral-600">API Web Standard:</span>
                <div className="flex items-center gap-2">
                  <span className={`inline-block w-2.5 h-2.5 rounded-full ${
                    notificationPermission === 'granted' 
                      ? 'bg-emerald-500 animate-pulse' 
                      : notificationPermission === 'denied' 
                        ? 'bg-red-500' 
                        : 'bg-amber-500'
                  }`} />
                  <span className="font-bold uppercase tracking-wider text-[10px]">
                    {notificationPermission === 'granted' 
                      ? 'Autorizado' 
                      : notificationPermission === 'denied' 
                        ? 'Bloqueado' 
                        : 'Sin Configurar'}
                  </span>
                </div>
              </div>

              {/* Sandbox info disclaimer banner */}
              <div className="p-3.5 bg-orange-electric/5 border border-orange-electric/15 text-[11px] text-neutral-600 leading-normal">
                <span className="font-bold text-orange-electric uppercase tracking-wider block mb-1">Nota del Entorno Iframe:</span>
                Los entornos virtuales y vistas previas en iframe pueden bloquear los permisos nativos de notificaciones del sistema. Por ello, hemos implementado una <strong className="text-neutral-900">Simulación Vértice OS de Escritorio</strong> premium incorporada para asegurar el correcto flujo interactivo en todo momento.
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={requestNotificationPermission}
                  className="px-4 py-2.5 bg-neutral-950 hover:bg-neutral-850 text-white font-mono font-bold text-[10px] uppercase tracking-wider rounded-none transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Bell size={12} />
                  <span>Solicitar Permiso Web</span>
                </button>
                <button
                  type="button"
                  onClick={handleSimulateRandomOrder}
                  className="px-4 py-2.5 bg-orange-electric hover:bg-orange-600 text-white font-mono font-bold text-[10px] uppercase tracking-wider rounded-none transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Clock size={12} className="animate-spin-slow" />
                  <span>Simular Pedido de Prueba</span>
                </button>
              </div>
            </div>
          </div>

          {/* Quick Metrics of Logistical Stream */}
          <div className="bg-white p-6 border border-neutral-200 shadow-sm space-y-4">
            <div>
              <h4 className="font-display font-black text-xs uppercase tracking-widest text-neutral-950 flex items-center gap-2">
                <Activity size={14} className="text-emerald-500" />
                Métricas del Canal de Despachos
              </h4>
              <p className="text-[10px] text-neutral-500 font-mono mt-0.5">
                Estados de procesamiento en la central de envíos y logística de Vértice.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-4 font-mono">
              <div className="p-4 bg-neutral-50 border border-neutral-200 text-left">
                <span className="text-[9px] text-neutral-400 uppercase tracking-widest block font-bold">Total Recibido</span>
                <span className="text-xl font-black text-neutral-950 block mt-1">{orders.length}</span>
                <span className="text-[9px] text-emerald-600 block mt-0.5">Pedidos activos</span>
              </div>
              <div className="p-4 bg-neutral-50 border border-neutral-200 text-left">
                <span className="text-[9px] text-neutral-400 uppercase tracking-widest block font-bold">Pendientes Despacho</span>
                <span className="text-xl font-black text-orange-electric block mt-1">
                  {orders.filter(o => o.status === 'Pendiente' || o.status === 'Preparando').length}
                </span>
                <span className="text-[9px] text-neutral-400 block mt-0.5">Requieren atención</span>
              </div>
            </div>
          </div>
        </div>

        {/* List of order receipt timestamps */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h4 className="font-display font-black text-xs uppercase tracking-widest text-neutral-950">
              Historial de Recepción y Horarios (Tiempo Real)
            </h4>
            <span className="text-[10px] font-mono text-neutral-450 bg-neutral-150 px-2 py-0.5 rounded-sm">
              {orders.length} Transacciones logradas
            </span>
          </div>

          {orders.length === 0 ? (
            <div className="text-center py-20 bg-white border border-dashed border-neutral-200 space-y-2">
              <Bell className="mx-auto text-neutral-300 animate-bounce" size={24} />
              <p className="text-xs uppercase font-mono tracking-widest text-neutral-500">Sin registros de órdenes todavía</p>
            </div>
          ) : (
            <div className="space-y-2 font-mono text-xs">
              {orders.map((o) => {
                const isUrgent = o.shippingMethod === 'express';
                const formattedTime = o.createdAt ? new Date(o.createdAt).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '12:00:00';
                const formattedDate = o.createdAt ? new Date(o.createdAt).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' }) : 'Hoy';

                return (
                  <div 
                    key={`notif-${o.id}`} 
                    className={`p-4 bg-white border transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm ${
                      isUrgent ? 'border-l-4 border-l-orange-electric border-neutral-200' : 'border-neutral-200'
                    }`}
                  >
                    <div className="flex items-start gap-3.5 flex-1 min-w-0">
                      <div className={`p-2.5 shrink-0 ${
                        isUrgent ? 'bg-orange-electric/10 text-orange-electric' : 'bg-neutral-100 text-neutral-600'
                      }`} style={{ borderRadius: '6px' }}>
                        <Clock size={15} />
                      </div>
                      
                      <div className="space-y-1 min-w-0 text-left">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-neutral-950 uppercase tracking-wide">
                            Nuevo Pedido Registrado en Sistema
                          </span>
                          <span className="text-[9px] bg-emerald-50 text-emerald-700 border border-emerald-150 font-bold px-1.5 py-0.5 uppercase">
                            Exitoso
                          </span>
                          {isUrgent && (
                            <span className="text-[9px] bg-red-50 text-red-600 border border-red-150 font-black px-1.5 py-0.5 uppercase tracking-widest animate-pulse">
                              ENVÍO EXPRESS
                            </span>
                          )}
                        </div>
                        
                        <p className="text-[11px] text-neutral-500 leading-normal">
                          La orden <strong className="font-bold text-neutral-800 bg-neutral-100 px-1 py-0.5 rounded-xs">#{o.id}</strong> fue recibida a nombre de <strong className="font-bold text-neutral-800">{o.customerName}</strong> de la ciudad de <span className="font-bold">{o.customerCity}</span> por un importe neto de <strong className="text-neutral-950 font-black">{formatCurrency(o.total)}</strong>.
                        </p>
                      </div>
                    </div>

                    {/* Timestamp & Status controls */}
                    <div className="flex items-center justify-between md:justify-end gap-4 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-neutral-100">
                      <div className="text-left md:text-right">
                        <span className="text-[10px] text-neutral-400 block">Hora de Recepción</span>
                        <span className="text-xs font-bold text-neutral-950 font-mono block">
                          {formattedTime} <span className="text-[9px] text-neutral-400 uppercase font-mono">({formattedDate})</span>
                        </span>
                      </div>
                      
                      <span className={`px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider border ${
                        o.status === 'Pendiente'
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : o.status === 'Preparando'
                            ? 'bg-blue-50 border-blue-200 text-blue-800'
                            : o.status === 'Despachado'
                              ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                      }`}>
                        {o.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderCompanyTabContent = () => {
    return (
      <div className="space-y-6 animate-fade-in text-neutral-900" id="company-config-tab-content">
        <div className="bg-white p-6 border border-neutral-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="text-left">
            <h3 className="font-display font-black text-xs uppercase tracking-widest text-neutral-950 flex items-center gap-2">
              <Building2 size={14} className="text-orange-electric" />
              Configuración de Empresa
            </h3>
            <p className="text-[10px] text-neutral-500 font-mono mt-0.5">
              Personaliza los datos corporativos, canales de atención directa y términos requeridos por la Superintendencia de Industria y Comercio en Colombia.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Column 1 & 2: Edit Form */}
          <div className="lg:col-span-2 bg-white p-6 border border-neutral-200 shadow-sm space-y-6">
            <h4 className="font-display font-black text-xs uppercase tracking-widest text-neutral-950 border-b border-neutral-100 pb-3 text-left">
              Editar Información Comercial
            </h4>

            <form onSubmit={handleSaveCompanyConfig} className="space-y-5">
              {/* Dirección Física */}
              <div className="space-y-1.5 text-left">
                <label className="block text-[10px] uppercase font-mono font-bold text-neutral-600">
                  📍 Dirección Física de la Tienda
                </label>
                <input 
                  type="text"
                  required
                  placeholder="Ej. Calle 85 # 11-53, Bogotá, Colombia"
                  value={compAddress}
                  onChange={(e) => setCompAddress(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 border border-neutral-250 text-neutral-900 text-xs font-mono placeholder-neutral-400 focus:bg-white focus:outline-none focus:border-neutral-950 transition-colors"
                />
                <p className="text-[9px] text-neutral-400 font-mono">Dirección que se mostrará en el footer como punto de contacto y centro de cambios.</p>
              </div>

              {/* Enlace de Google Maps */}
              <div className="space-y-1.5 text-left">
                <label className="block text-[10px] uppercase font-mono font-bold text-neutral-600">
                  🗺️ Enlace de Google Maps de la ubicación
                </label>
                <input 
                  type="url"
                  required
                  placeholder="Ej. https://maps.app.goo.gl/... o https://maps.google.com/?q=..."
                  value={compMapsUrl}
                  onChange={(e) => setCompMapsUrl(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 border border-neutral-250 text-neutral-900 text-xs font-mono placeholder-neutral-400 focus:bg-white focus:outline-none focus:border-neutral-950 transition-colors"
                />
                <p className="text-[9px] text-neutral-400 font-mono">El enlace directo de ubicación en Google Maps (Google Maps URL o enlace corto compartir) que se abrirá al dar clic sobre la dirección en el footer.</p>
              </div>

              {/* WhatsApp Business */}
              <div className="space-y-1.5 text-left">
                <label className="block text-[10px] uppercase font-mono font-bold text-neutral-600">
                  💬 Teléfono de contacto WhatsApp Business
                </label>
                <input 
                  type="text"
                  required
                  placeholder="Ej. +57 300 123 4567"
                  value={compWhatsapp}
                  onChange={(e) => setCompWhatsapp(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 border border-neutral-250 text-neutral-900 text-xs font-mono placeholder-neutral-400 focus:bg-white focus:outline-none focus:border-neutral-950 transition-colors"
                />
                <p className="text-[9px] text-neutral-400 font-mono">Número telefónico (incluyendo indicativo de país). En el footer se creará un enlace directo de WhatsApp wa.me.</p>
              </div>

              {/* Términos y Condiciones específicos para Colombia */}
              <div className="space-y-1.5 text-left">
                <label className="block text-[10px] uppercase font-mono font-bold text-neutral-600">
                  🇨🇴 Términos y Condiciones Específicos para Colombia
                </label>
                <textarea 
                  required
                  rows={5}
                  placeholder="Escriba los términos legales, NIT de la empresa, derecho de retracto, cobertura de envíos, políticas de cambios, etc."
                  value={compTerms}
                  onChange={(e) => setCompTerms(e.target.value)}
                  className="w-full p-2.5 bg-neutral-50 border border-neutral-250 text-neutral-900 text-xs font-mono placeholder-neutral-400 focus:bg-white focus:outline-none focus:border-neutral-950 transition-colors resize-y leading-relaxed"
                />
                <p className="text-[9px] text-neutral-400 font-mono">Términos regulatorios e información de la sociedad (NIT, estatutos del consumidor, derecho de retracto de 5 días hábiles, etc.) que se exige en el footer de comercio electrónico colombiano.</p>
              </div>

              <div className="pt-2 text-left">
                <button
                  type="submit"
                  className="px-6 py-3 bg-neutral-950 hover:bg-neutral-850 text-white font-mono font-bold uppercase tracking-wider text-[10px] rounded-none transition-colors cursor-pointer flex items-center gap-2 inline-flex"
                >
                  <Check size={12} />
                  <span>Guardar y Aplicar Cambios</span>
                </button>
              </div>
            </form>
          </div>

          {/* Column 3: Live Preview and context card */}
          <div className="space-y-6">
            {/* Context info banner */}
            <div className="bg-neutral-950 text-white p-5 border border-neutral-850 space-y-3 font-mono text-left">
              <span className="text-[9px] bg-orange-electric text-white font-bold px-1.5 py-0.5 uppercase tracking-widest inline-block">
                Estatuto del Consumidor
              </span>
              <h4 className="text-xs font-black uppercase tracking-wider">Ley 1480 de 2011 (Colombia)</h4>
              <p className="text-[10px] text-neutral-400 leading-normal">
                En Colombia, la Superintendencia de Industria y Comercio exige que las plataformas de comercio electrónico informen claramente su razón social, NIT, dirección de notificación judicial, teléfonos de contacto directos, costo total del envío, cobertura y condiciones sobre el Derecho de Retracto y políticas de cambios.
              </p>
            </div>

            {/* Live mockup footer widget preview */}
            <div className="bg-[#0D0D0D] text-[#FAFAFA] p-5 border border-white/5 space-y-4 text-left font-mono">
              <span className="text-[9px] text-neutral-500 uppercase tracking-widest block font-bold">
                Vista Previa del Footer (En tiempo real)
              </span>

              <div className="border border-white/5 p-4 bg-neutral-900/40 space-y-3.5">
                <div className="space-y-1">
                  <p className="text-[8px] uppercase tracking-widest text-neutral-400 font-bold">Información de Tienda</p>
                  <p className="text-[10px] text-neutral-200 flex items-center gap-1">
                    <span className="text-orange-electric font-black">📍</span> 
                    <a 
                      href={compMapsUrl || companyConfig.mapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="hover:text-orange-electric underline decoration-dotted"
                    >
                      {compAddress || companyConfig.address}
                    </a>
                  </p>
                  <p className="text-[10px] text-neutral-200 flex items-center gap-1">
                    <span className="text-orange-electric font-black">💬</span> 
                    <span className="text-neutral-400">WA:</span>
                    <span className="font-bold text-white underline decoration-dotted">
                      {compWhatsapp || companyConfig.whatsapp}
                    </span>
                  </p>
                </div>

                <div className="border-t border-white/5 pt-3 space-y-1">
                  <span className="font-bold text-neutral-400 text-[8px] uppercase tracking-wider block">
                    Términos, Condiciones y Estatuto del Consumidor para Colombia:
                  </span>
                  <p className="text-[9px] text-neutral-500 leading-normal line-clamp-3">
                    {compTerms || companyConfig.terms}
                  </p>
                </div>
              </div>
              <div className="text-[8px] text-center text-neutral-500">
                Mockup simulado con los valores actuales del formulario.
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  if (!isOpen) return null;

  if (isStandalone) {
    return (
      <>
      <div className={`w-full min-h-screen flex flex-col md:flex-row ${
        isDarkMode ? 'bg-[#0B0B0B] text-white' : 'bg-[#FAFAFA] text-neutral-900'
      }`} id="admin-standalone-panel">
        
        {/* Mobile Toggle Bar */}
        <div className="md:hidden flex items-center justify-between p-4 border-b border-neutral-800/10 dark:border-white/5 bg-neutral-950 text-white">
          <div className="flex items-center gap-2">
            <div className="bg-orange-electric p-1.5 text-white">
              <Settings size={14} className="animate-spin-slow" />
            </div>
            <span className="font-display font-black text-xs tracking-widest">VÉRTICE SYS</span>
          </div>
          <button 
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="p-2 border border-white/10 hover:border-orange-electric text-neutral-400 hover:text-white"
          >
            <Menu size={16} />
          </button>
        </div>

        {/* Sidebar Container */}
        <div className={`
          fixed inset-y-0 left-0 z-40 w-64 sm:w-72 bg-[#0D0D0D] border-r border-white/5 flex flex-col justify-between transition-transform duration-300 md:relative md:translate-x-0
          ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}>
          {/* Top content */}
          <div className="flex flex-col flex-1 overflow-y-auto">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-orange-electric p-2 text-white">
                  <Settings size={16} className="animate-spin-slow" />
                </div>
                <div>
                  <h3 className="font-display font-black text-sm tracking-widest text-white uppercase flex items-center gap-1">
                    VÉRTICE
                    <span className="text-[8px] font-mono font-bold px-1 py-0.2 bg-orange-electric/25 text-orange-electric">SYS</span>
                  </h3>
                  <p className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider">Control Logístico</p>
                </div>
              </div>
              <button 
                className="md:hidden p-1 hover:text-orange-electric text-neutral-500"
                onClick={() => setMobileSidebarOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {/* Nav links */}
            <div className="p-4 space-y-1.5 flex-1">
              {[
                { id: 'dashboard', label: 'Análisis & Métricas', icon: Activity, badge: 0 },
                { id: 'orders', label: 'Cola de Despachos', icon: ShoppingBag, badge: unreadCount },
                { id: 'coupons', label: 'Cupones & Ofertas', icon: Percent, badge: 0 },
                { id: 'support', label: 'Soporte CRM VIP', icon: Headphones, badge: allChatMessages.filter(m => m.sender === 'user').length },
                { id: 'upload', label: 'Subir Producto', icon: PlusCircle, badge: 0 },
                { id: 'inventory', label: 'Control Inventario', icon: Package, badge: 0 },
                { id: 'notifications', label: 'Alertas Logísticas', icon: Bell, badge: 0 },
                { id: 'company', label: 'Configuración Empresa', icon: Building2, badge: 0 }
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      if (tab.id === 'notifications') {
                        handleMarkAllNotificationsAsRead();
                      }
                      setActiveTab(tab.id as any);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full py-3 px-4 flex items-center justify-between text-left font-mono text-xs tracking-wider uppercase font-extrabold transition-all duration-150 border-l-2 cursor-pointer ${
                      isActive 
                        ? 'bg-orange-electric/5 border-orange-electric text-orange-electric font-black' 
                        : 'bg-transparent border-transparent text-neutral-400 hover:text-white hover:bg-white/[0.01]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={14} className={isActive ? "text-orange-electric" : "text-neutral-500"} />
                      <span>{tab.label}</span>
                    </div>
                    {tab.badge > 0 && (
                      <span className="bg-red-500 text-white font-mono text-[9px] font-black px-1.5 py-0.2 rounded-full">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom actions */}
          <div className="p-4 border-t border-white/5 space-y-3 bg-[#0A0A0A] shrink-0">
            {/* Quick Metrics mini-summary */}
            <div className="p-3 bg-white/[0.02] border border-white/5 space-y-1.5">
              <div className="flex items-center justify-between text-[9px] font-mono text-neutral-500">
                <span>TRÁFICO EN VIVO</span>
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                </span>
              </div>
              <p className="text-sm font-display font-black text-white font-mono">{activeVisitors} activos</p>
            </div>

            {/* Audio configuration toggle */}
            <button
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                showToast(soundEnabled ? 'Chime de alerta silenciado' : 'Chime de alerta activado', 'info');
              }}
              className={`w-full p-2.5 border transition-all cursor-pointer flex items-center justify-center gap-2 text-[10px] font-mono font-bold ${
                soundEnabled 
                  ? 'border-orange-electric/20 bg-orange-electric/5 text-orange-electric' 
                  : 'border-white/5 text-neutral-500 bg-transparent'
              }`}
            >
              {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              <span>SONIDO: {soundEnabled ? 'ACTIVO' : 'MUTE'}</span>
            </button>

            {/* Back to shop */}
            <button
              onClick={onClose}
              className="w-full py-2.5 bg-neutral-900 hover:bg-orange-electric hover:text-white border border-white/5 text-[10px] font-mono font-black uppercase tracking-wider text-neutral-300 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <X size={12} />
              <span>Cerrar Panel</span>
            </button>
          </div>
        </div>

        {/* Overlay Backdrop for Mobile Sidebar */}
        {mobileSidebarOpen && (
          <div 
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
          />
        )}

        {/* Right workspace panel */}
        <div className="flex-1 h-screen overflow-hidden flex flex-col bg-white">
          {/* Upper Info Status Bar */}
          <div className="p-4 sm:p-6 border-b border-neutral-200 flex items-center justify-between bg-white text-neutral-950">
            <div>
              <span className="text-[9px] uppercase font-mono tracking-widest text-neutral-450 font-bold">Ruta Actual: /admin</span>
              <h2 className="text-base sm:text-lg font-display font-black uppercase tracking-widest text-neutral-950 mt-0.5 flex items-center gap-2.5">
                {activeTab === 'dashboard' && '📊 Análisis & Métricas'}
                {activeTab === 'orders' && '📦 Cola de Despacho'}
                {activeTab === 'upload' && '🏷️ Registrar Nuevo Producto'}
                {activeTab === 'inventory' && '🗄️ Control de Inventario'}
                {activeTab === 'notifications' && '🔔 Alertas de Logística'}
                <span className="text-[9px] font-mono px-2 py-0.5 bg-neutral-100 text-neutral-700 border border-neutral-200">
                  ADMINISTRADOR
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-block text-[9px] font-mono text-neutral-500">
                VENTAS HOY: <strong className="text-neutral-950 font-black">${totalIncomeSimulated.toFixed(2)} USD</strong>
              </span>
              <button
                onClick={handleSimulateRandomOrder}
                className="px-3.5 py-2 bg-neutral-950 hover:bg-neutral-800 border border-neutral-900 text-white text-[9px] font-mono font-bold uppercase tracking-widest transition-all cursor-pointer"
              >
                + SIMULAR ORDEN
              </button>
            </div>
          </div>

          {/* Tab Work Workspace */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#F9FAFB] text-neutral-900">
          
          {/* TAB 0: ANALYTICS & STATS DASHBOARD */}
          {activeTab === 'dashboard' && renderDashboardTabContent()}
          
          {/* TAB 1: ORDERS DISPATCH SYSTEM */}
          {activeTab === 'orders' && renderOrdersTabContent()}

          {/* TAB 1.5: COUPONS */}
          {activeTab === 'coupons' && renderCouponsTabContent()}

          {/* TAB 1.8: SUPPORT CRM */}
          {activeTab === 'support' && renderSupportTabContent()}

          {/* TAB 2: UPLOAD */}
          {activeTab === 'upload' && renderUploadTabContent()}

          {/* TAB 3: INVENTORY */}
          {activeTab === 'inventory' && renderInventoryTabContent()}

          {/* TAB 4: NOTIFICATIONS */}
          {activeTab === 'notifications' && renderNotificationsTabContent()}

          {/* TAB 5: COMPANY CONFIGURATION */}
          {activeTab === 'company' && renderCompanyTabContent()}

        </div>

        {/* Footer */}
        <div className="p-4 border-t border-neutral-200 bg-white text-center text-[10px] font-mono text-neutral-500 shrink-0">
          📌 Módulo Logístico Vértice • Sesión Local Activa • Las adiciones de productos persisten en localStorage.
        </div>
        
        </div>
      </div>

      {/* INVOICE MODAL — standalone */}
      {selectedInvoiceOrder && (
        <React.Suspense fallback={null}>
          <InvoiceModal
            isOpen={!!selectedInvoiceOrder}
            onClose={() => setSelectedInvoiceOrder(null)}
            order={selectedInvoiceOrder}
            isDarkMode={false}
            showToast={showToast}
            companyAddress={companyConfig.address}
            companyWhatsapp={companyConfig.whatsapp}
          />
        </React.Suspense>
      )}

      {/* FULL EDIT PRODUCT MODAL — standalone */}
      <AnimatePresence>
        {editProductOpen && editProduct && (
          <motion.div
            className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setEditProductOpen(false)}
          >
            <motion.div
              className="relative my-6 w-full max-w-3xl bg-white border border-neutral-200 shadow-2xl flex flex-col"
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-white sticky top-0 z-10">
                <div className="flex items-center gap-2">
                  <Edit2 size={15} className="text-orange-electric" />
                  <span className="text-xs font-display font-black uppercase tracking-widest">
                    Editar Producto — <span className="text-orange-electric font-mono">{editProduct.name}</span>
                  </span>
                </div>
                <button onClick={() => setEditProductOpen(false)} className="p-1.5 text-neutral-400 hover:text-neutral-900 transition-colors cursor-pointer">
                  <X size={16} />
                </button>
              </div>
              <form onSubmit={handleSaveEditProduct} className="p-6 space-y-5 font-mono text-xs text-neutral-900">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 space-y-1">
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Nombre *</label>
                    <input type="text" required value={epName} onChange={(e) => setEpName(e.target.value)}
                      className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950" />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Categoría *</label>
                    <select value={epCategory} onChange={(e) => setEpCategory(e.target.value as Product['category'])}
                      className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950">
                      <option value="Hombre">Hombre</option><option value="Mujer">Mujer</option>
                      <option value="Niños">Niños</option><option value="Calzado">Calzado</option>
                      <option value="Accesorios">Accesorios</option>
                    </select>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Precio *</label>
                    <input type="number" required value={epPrice} onChange={(e) => setEpPrice(e.target.value)}
                      className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950" />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Precio Anterior</label>
                    <input type="number" value={epPrevPrice} onChange={(e) => setEpPrevPrice(e.target.value)}
                      className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950" />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Descripción *</label>
                  <textarea required rows={3} value={epDesc} onChange={(e) => setEpDesc(e.target.value)}
                    className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950 resize-y font-sans leading-relaxed" />
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Imagen Principal *</label>
                  <div className="flex gap-3 items-start">
                    {epImage && <img src={epImage} alt="preview" className="w-16 h-20 object-cover border border-neutral-200 shrink-0" referrerPolicy="no-referrer" />}
                    <div className="flex-1 space-y-2">
                      <label className="flex items-center gap-2 p-3 border-2 border-dashed border-neutral-200 hover:border-neutral-400 cursor-pointer transition-colors">
                        <Upload size={14} className="text-neutral-400" />
                        <span className="text-[10px] text-neutral-500">Subir desde equipo</span>
                        <input type="file" accept="image/*" className="hidden" disabled={epUploading}
                          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleEpImageUpload(f, 'main'); }} />
                      </label>
                      <input type="url" placeholder="O URL de imagen..." value={epImage} onChange={(e) => setEpImage(e.target.value)}
                        className="w-full p-2 bg-white border border-neutral-200 text-neutral-900 text-[11px] focus:outline-none focus:border-neutral-950" />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Imagen Hover</label>
                  <div className="flex gap-3 items-start">
                    {epHoverImage && <img src={epHoverImage} alt="hover" className="w-16 h-20 object-cover border border-neutral-200 shrink-0" referrerPolicy="no-referrer" />}
                    <div className="flex-1 space-y-2">
                      <label className="flex items-center gap-2 p-3 border-2 border-dashed border-neutral-200 hover:border-neutral-400 cursor-pointer transition-colors">
                        <Upload size={14} className="text-neutral-400" />
                        <span className="text-[10px] text-neutral-500">Subir imagen hover</span>
                        <input type="file" accept="image/*" className="hidden" disabled={epUploading}
                          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleEpImageUpload(f, 'hover'); }} />
                      </label>
                      <input type="url" placeholder="O URL hover..." value={epHoverImage} onChange={(e) => setEpHoverImage(e.target.value)}
                        className="w-full p-2 bg-white border border-neutral-200 text-neutral-900 text-[11px] focus:outline-none focus:border-neutral-950" />
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">
                    Galería ({epImages.length} imagen{epImages.length !== 1 ? 'es' : ''})
                  </label>
                  {epImages.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {epImages.map((url, idx) => (
                        <div key={idx} className="relative group">
                          <img src={url} alt="" className="w-14 object-cover border border-neutral-200" style={{ height: '72px', width: '56px' }} referrerPolicy="no-referrer" />
                          <button type="button" onClick={() => setEpImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-[9px] font-bold">×</button>
                        </div>
                      ))}
                    </div>
                  )}
                  <div className="flex gap-2">
                    <label className="flex items-center gap-2 px-3 py-2 border border-dashed border-neutral-200 hover:border-neutral-400 cursor-pointer transition-colors text-[10px] font-mono text-neutral-500 shrink-0">
                      <Upload size={12} /><span>Subir a galería</span>
                      <input type="file" accept="image/*" className="hidden" disabled={epUploading}
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleEpImageUpload(f, 'gallery'); }} />
                    </label>
                    <input type="url" placeholder="URL imagen galería + Enter..." value={epNewImageUrl}
                      onChange={(e) => setEpNewImageUrl(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); const url = epNewImageUrl.trim(); if (url) { setEpImages(prev => [...prev, url]); setEpNewImageUrl(''); } } }}
                      className="flex-1 p-2 bg-white border border-neutral-200 text-neutral-900 text-[11px] focus:outline-none focus:border-neutral-950" />
                    <button type="button" onClick={() => { const url = epNewImageUrl.trim(); if (url) { setEpImages(prev => [...prev, url]); setEpNewImageUrl(''); } }}
                      className="px-3 py-2 bg-neutral-950 text-white text-[10px] font-bold cursor-pointer hover:bg-neutral-800">Añadir</button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Tallas</label>
                  <div className="flex flex-wrap gap-1.5">
                    {['XS', 'S', 'M', 'L', 'XL', '38', '39', '40', '41', '42', 'U'].map((size) => {
                      const sel = epSizes.includes(size);
                      return <button type="button" key={size} onClick={() => handleEpToggleSize(size)}
                        className={`w-9 h-9 border cursor-pointer font-mono font-bold flex items-center justify-center transition-colors ${sel ? 'bg-neutral-950 border-neutral-950 text-white' : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-400'}`}>{size}</button>;
                    })}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Colores</label>
                  <div className="flex gap-2 mb-2">
                    <input type="text" placeholder="Ej. Rojo Fuego" value={epColorInput} onChange={(e) => setEpColorInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleEpAddColor(); } }}
                      className="flex-1 p-2 bg-white border border-neutral-200 text-neutral-900 text-xs focus:outline-none focus:border-neutral-950" />
                    <button type="button" onClick={handleEpAddColor} className="px-3 py-2 bg-neutral-950 text-white font-bold text-[10px] cursor-pointer hover:bg-neutral-800">Añadir</button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {epColors.map((color, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 bg-neutral-50 border border-neutral-200">
                        <span className={`w-3 h-3 rounded-full shrink-0 border border-neutral-300 ${color.class}`} />
                        <span className="text-[10px] text-neutral-800 font-bold">{color.name}</span>
                        <button type="button" onClick={() => setEpColors(prev => prev.filter((_, i) => i !== idx))}
                          className="text-neutral-400 hover:text-red-500 cursor-pointer text-[10px] font-bold ml-1">×</button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Etiquetas</label>
                  <div className="flex gap-2 mb-2">
                    <input type="text" placeholder="Ej. BEST SELLER" value={epTagInput} onChange={(e) => setEpTagInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (epTagInput.trim()) { setEpTags(prev => [...prev, epTagInput.trim().toUpperCase()]); setEpTagInput(''); } } }}
                      className="flex-1 p-2 bg-white border border-neutral-200 text-neutral-900 text-xs focus:outline-none focus:border-neutral-950" />
                    <button type="button" onClick={() => { if (epTagInput.trim()) { setEpTags(prev => [...prev, epTagInput.trim().toUpperCase()]); setEpTagInput(''); } }}
                      className="px-3 py-2 bg-neutral-950 text-white font-bold text-[10px] cursor-pointer hover:bg-neutral-800">Añadir</button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {epTags.map((tag) => (
                      <div key={tag} className="flex items-center gap-1.5 px-2 py-0.5 bg-neutral-100 border border-neutral-200">
                        <span className="text-[10px] font-bold text-neutral-700">{tag}</span>
                        <button type="button" onClick={() => setEpTags(prev => prev.filter(t => t !== tag))}
                          className="text-neutral-400 hover:text-red-500 cursor-pointer text-[10px] font-bold">×</button>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="flex gap-3 pt-2 border-t border-neutral-200">
                  <button type="button" onClick={() => setEditProductOpen(false)}
                    className="flex-1 py-3 border border-neutral-200 text-neutral-600 hover:border-neutral-400 font-mono font-bold uppercase tracking-wider text-[10px] transition-colors cursor-pointer">
                    Cancelar
                  </button>
                  <button type="submit"
                    className="flex-1 py-3 bg-neutral-950 hover:bg-neutral-800 text-white font-mono font-bold uppercase tracking-wider text-[10px] transition-colors cursor-pointer flex items-center justify-center gap-2">
                    <Check size={13} />Guardar Cambios
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </>
    );
  }

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex justify-end">
      {/* Container Slide over */}
      <motion.div 
        initial={{ x: '100%' }}
        animate={{ x: 0 }}
        exit={{ x: '100%' }}
        transition={{ type: 'spring', damping: 26, stiffness: 220 }}
        className={`w-full lg:w-5/6 h-full flex flex-col md:flex-row ${
          isDarkMode ? 'bg-[#0B0B0B] text-white border-l border-white/5' : 'bg-[#FAFAFA] text-neutral-900 border-l border-neutral-200'
        }`}
      >
        {/* Mobile Toggle Bar for Slide-over */}
        <div className="md:hidden flex items-center justify-between p-4 border-b border-neutral-800/10 dark:border-white/5 bg-neutral-950 text-white w-full">
          <div className="flex items-center gap-2">
            <div className="bg-orange-electric p-1.5 text-white">
              <Settings size={14} className="animate-spin-slow" />
            </div>
            <span className="font-display font-black text-xs tracking-widest">VÉRTICE PANEL</span>
          </div>
          <button 
            onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
            className="p-2 border border-white/10 hover:border-orange-electric text-neutral-400 hover:text-white cursor-pointer"
          >
            <Menu size={16} />
          </button>
        </div>

        {/* Sidebar Container */}
        <div className={`
          fixed inset-y-0 left-0 z-40 w-64 sm:w-72 bg-[#0D0D0D] border-r border-white/5 flex flex-col justify-between transition-transform duration-300 md:relative md:translate-x-0 h-full
          ${mobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}>
          {/* Top content */}
          <div className="flex flex-col flex-1 overflow-y-auto">
            <div className="p-6 border-b border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="bg-orange-electric p-2 text-white">
                  <Settings size={16} className="animate-spin-slow" />
                </div>
                <div>
                  <h3 className="font-display font-black text-sm tracking-widest text-white uppercase flex items-center gap-1">
                    VÉRTICE
                    <span className="text-[8px] font-mono font-bold px-1 py-0.2 bg-orange-electric/25 text-orange-electric">SYS</span>
                  </h3>
                  <p className="text-[9px] font-mono text-neutral-500 uppercase tracking-wider">Control Logístico</p>
                </div>
              </div>
              <button 
                className="md:hidden p-1 hover:text-orange-electric text-neutral-500 cursor-pointer"
                onClick={() => setMobileSidebarOpen(false)}
              >
                <X size={16} />
              </button>
            </div>

            {/* Nav links */}
            <div className="p-4 space-y-1.5 flex-1">
              {[
                { id: 'dashboard', label: 'Análisis & Métricas', icon: Activity, badge: 0 },
                { id: 'orders', label: 'Cola de Despachos', icon: ShoppingBag, badge: unreadCount },
                { id: 'coupons', label: 'Cupones & Ofertas', icon: Percent, badge: 0 },
                { id: 'support', label: 'Soporte CRM VIP', icon: Headphones, badge: allChatMessages.filter(m => m.sender === 'user').length },
                { id: 'upload', label: 'Subir Producto', icon: PlusCircle, badge: 0 },
                { id: 'inventory', label: 'Control Inventario', icon: Package, badge: 0 },
                { id: 'notifications', label: 'Alertas Logísticas', icon: Bell, badge: 0 },
                { id: 'company', label: 'Configuración Empresa', icon: Building2, badge: 0 }
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      if (tab.id === 'notifications') {
                        handleMarkAllNotificationsAsRead();
                      }
                      setActiveTab(tab.id as any);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full py-3 px-4 flex items-center justify-between text-left font-mono text-xs tracking-wider uppercase font-extrabold transition-all duration-150 border-l-2 cursor-pointer ${
                      isActive 
                        ? 'bg-orange-electric/5 border-orange-electric text-orange-electric font-black' 
                        : 'bg-transparent border-transparent text-neutral-400 hover:text-white hover:bg-white/[0.01]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Icon size={14} className={isActive ? "text-orange-electric" : "text-neutral-500"} />
                      <span>{tab.label}</span>
                    </div>
                    {tab.badge > 0 && (
                      <span className="bg-red-500 text-white font-mono text-[9px] font-black px-1.5 py-0.2 rounded-full">
                        {tab.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Bottom actions */}
          <div className="p-4 border-t border-white/5 space-y-3 bg-[#0A0A0A] shrink-0">
            {/* Quick Metrics mini-summary */}
            <div className="p-3 bg-white/[0.02] border border-white/5 space-y-1.5">
              <div className="flex items-center justify-between text-[9px] font-mono text-neutral-500">
                <span>TRÁFICO EN VIVO</span>
                <span className="relative flex h-1.5 w-1.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-500"></span>
                </span>
              </div>
              <p className="text-sm font-display font-black text-white font-mono">{activeVisitors} activos</p>
            </div>

            {/* Audio configuration toggle */}
            <button
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                showToast(soundEnabled ? 'Chime de alerta silenciado' : 'Chime de alerta activado', 'info');
              }}
              className={`w-full p-2.5 border transition-all cursor-pointer flex items-center justify-center gap-2 text-[10px] font-mono font-bold ${
                soundEnabled 
                  ? 'border-orange-electric/20 bg-orange-electric/5 text-orange-electric' 
                  : 'border-white/5 text-neutral-500 bg-transparent'
              }`}
            >
              {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
              <span>SONIDO: {soundEnabled ? 'ACTIVO' : 'MUTE'}</span>
            </button>

            {/* Close Panel */}
            <button
              onClick={onClose}
              className="w-full py-2.5 bg-neutral-900 hover:bg-orange-electric hover:text-white border border-white/5 text-[10px] font-mono font-black uppercase tracking-wider text-neutral-300 transition-all cursor-pointer flex items-center justify-center gap-1.5"
            >
              <X size={12} />
              <span>Cerrar Panel</span>
            </button>
          </div>
        </div>

        {/* Overlay Backdrop for Mobile Sidebar */}
        {mobileSidebarOpen && (
          <div 
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs md:hidden"
          />
        )}

        {/* Right workspace panel */}
        <div className="flex-1 h-full overflow-hidden flex flex-col bg-white">
          {/* Upper Info Status Bar */}
          <div className="p-4 sm:p-6 border-b border-neutral-200 flex items-center justify-between bg-white text-neutral-950 w-full shrink-0">
            <div>
              <span className="text-[9px] uppercase font-mono tracking-widest text-neutral-450 font-bold">Ruta Actual: /store#panel</span>
              <h2 className="text-base sm:text-lg font-display font-black uppercase tracking-widest text-neutral-950 mt-0.5 flex items-center gap-2.5">
                {activeTab === 'dashboard' && '📊 Análisis & Métricas'}
                {activeTab === 'orders' && '📦 Cola de Despacho'}
                {activeTab === 'coupons' && '🎟️ Gestión de Cupones'}
                {activeTab === 'support' && '🎧 Mesa de Soporte VIP'}
                {activeTab === 'upload' && '🏷️ Registrar Nuevo Producto'}
                {activeTab === 'inventory' && '🗄️ Control de Inventario'}
                {activeTab === 'notifications' && '🔔 Alertas de Logística'}
                <span className="text-[9px] font-mono px-2 py-0.5 bg-neutral-100 text-neutral-700 border border-neutral-200">
                  MODAL
                </span>
              </h2>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-block text-[9px] font-mono text-neutral-500">
                VENTAS HOY: <strong className="text-neutral-950 font-black">${totalIncomeSimulated.toFixed(2)} USD</strong>
              </span>
              <button
                onClick={handleSimulateRandomOrder}
                className="px-3.5 py-2 bg-neutral-950 hover:bg-neutral-800 border border-neutral-900 text-white text-[9px] font-mono font-bold uppercase tracking-widest transition-all cursor-pointer"
              >
                + SIMULAR ORDEN
              </button>
            </div>
          </div>

          {/* Tab Work Workspace */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-8 bg-[#F9FAFB] text-neutral-900">
          
          {/* TAB 0: ANALYTICS & STATS DASHBOARD */}
          {activeTab === 'dashboard' && renderDashboardTabContent()}
          
          {/* TAB 1: ORDERS DISPATCH SYSTEM */}
          {activeTab === 'orders' && renderOrdersTabContent()}

          {/* TAB 1.5: COUPONS */}
          {activeTab === 'coupons' && renderCouponsTabContent()}

          {/* TAB 1.8: SUPPORT CRM */}
          {activeTab === 'support' && renderSupportTabContent()}

          {/* TAB 2: UPLOAD MORE PRODUCTS FORM */}
          {activeTab === 'upload' && renderUploadTabContent()}

          {/* TAB 3: INVENTORY MANAGER LIST */}
          {activeTab === 'inventory' && renderInventoryTabContent()}

          {/* TAB 4: SYSTEM ALERTS LOGISTICA */}
          {activeTab === 'notifications' && renderNotificationsTabContent()}

          {/* TAB 5: COMPANY CONFIGURATION */}
          {activeTab === 'company' && renderCompanyTabContent()}

        </div>

        {/* Footer simulation indicator */}
        <div className="p-3 border-t border-neutral-200 bg-white text-center shrink-0 print:hidden">
          <span className="text-[8px] uppercase tracking-widest font-mono text-neutral-500 font-extrabold flex items-center justify-center gap-1.5">
            📌 Módulo Logístico Vértice • Sesión Local Activa • Las adiciones de productos persisten en localStorage.
          </span>
        </div>

        </div>
      </motion.div>

      {/* INVOICE MODAL — full-featured PDF/PNG/CSV/JSON/Share */}
      {selectedInvoiceOrder && (
        <React.Suspense fallback={null}>
          <InvoiceModal
            isOpen={!!selectedInvoiceOrder}
            onClose={() => setSelectedInvoiceOrder(null)}
            order={selectedInvoiceOrder}
            isDarkMode={false}
            showToast={showToast}
            companyAddress={companyConfig.address}
            companyWhatsapp={companyConfig.whatsapp}
          />
        </React.Suspense>
      )}

      {/* FULL EDIT PRODUCT MODAL */}
      <AnimatePresence>
        {editProductOpen && editProduct && (
          <motion.div
            className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={() => setEditProductOpen(false)}
          >
            <motion.div
              className="relative my-6 w-full max-w-3xl bg-white border border-neutral-200 shadow-2xl flex flex-col"
              initial={{ scale: 0.95, opacity: 0, y: 20 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.95, opacity: 0, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 bg-white sticky top-0 z-10">
                <div className="flex items-center gap-2">
                  <Edit2 size={15} className="text-orange-electric" />
                  <span className="text-xs font-display font-black uppercase tracking-widest">
                    Editar Producto — <span className="text-orange-electric font-mono">{editProduct.name}</span>
                  </span>
                </div>
                <button onClick={() => setEditProductOpen(false)} className="p-1.5 text-neutral-400 hover:text-neutral-900 transition-colors cursor-pointer">
                  <X size={16} />
                </button>
              </div>

              {/* Form body */}
              <form onSubmit={handleSaveEditProduct} className="p-6 space-y-5 font-mono text-xs text-neutral-900">

                {/* Nombre y Categoría */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 space-y-1">
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Nombre del Producto *</label>
                    <input type="text" required value={epName} onChange={(e) => setEpName(e.target.value)}
                      className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950"
                      placeholder="Ej. HOODIE OVERSIZED V2" />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Categoría *</label>
                    <select value={epCategory} onChange={(e) => setEpCategory(e.target.value as Product['category'])}
                      className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950">
                      <option value="Hombre">Hombre</option>
                      <option value="Mujer">Mujer</option>
                      <option value="Niños">Niños</option>
                      <option value="Calzado">Calzado</option>
                      <option value="Accesorios">Accesorios</option>
                    </select>
                  </div>
                </div>

                {/* Precios */}
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Precio de Venta (COP) *</label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-neutral-400 font-bold">$</span>
                      <input type="number" required step="1" placeholder="349000" value={epPrice} onChange={(e) => setEpPrice(e.target.value)}
                        className="w-full p-2.5 pl-7 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Precio Anterior (Tachado)</label>
                    <div className="relative flex items-center">
                      <span className="absolute left-3 text-neutral-400 font-bold">$</span>
                      <input type="number" step="1" placeholder="Opcional" value={epPrevPrice} onChange={(e) => setEpPrevPrice(e.target.value)}
                        className="w-full p-2.5 pl-7 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950" />
                    </div>
                  </div>
                </div>

                {/* Descripción */}
                <div className="space-y-1">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Descripción *</label>
                  <textarea required rows={3} value={epDesc} onChange={(e) => setEpDesc(e.target.value)}
                    className="w-full p-2.5 bg-white border border-neutral-250 text-neutral-900 focus:outline-none focus:border-neutral-950 resize-y font-sans leading-relaxed"
                    placeholder="Descripción premium del producto..." />
                </div>

                {/* Imagen principal */}
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Imagen Principal *</label>
                  <div className="flex gap-3 items-start">
                    {epImage && <img src={epImage} alt="preview" className="w-16 h-20 object-cover border border-neutral-200 shrink-0" referrerPolicy="no-referrer" />}
                    <div className="flex-1 space-y-2">
                      <label className={`flex items-center justify-center gap-2 p-3 border-2 border-dashed cursor-pointer transition-colors ${epUploading ? 'border-orange-electric bg-orange-electric/5' : 'border-neutral-200 hover:border-neutral-400'}`}>
                        {epUploading ? <span className="text-[10px] font-mono text-orange-electric animate-pulse">Subiendo...</span> : <><Upload size={14} className="text-neutral-400" /><span className="text-[10px] text-neutral-500">Subir desde equipo (JPG, PNG, WEBP · máx. 5 MB)</span></>}
                        <input type="file" accept="image/*" className="hidden" disabled={epUploading}
                          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleEpImageUpload(f, 'main'); }} />
                      </label>
                      <input type="url" placeholder="O pegar URL de imagen..." value={epImage} onChange={(e) => setEpImage(e.target.value)}
                        className="w-full p-2 bg-white border border-neutral-200 text-neutral-900 text-[11px] focus:outline-none focus:border-neutral-950" />
                    </div>
                  </div>
                </div>

                {/* Imagen Hover */}
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Imagen Hover (al pasar el cursor)</label>
                  <div className="flex gap-3 items-start">
                    {epHoverImage && <img src={epHoverImage} alt="hover preview" className="w-16 h-20 object-cover border border-neutral-200 shrink-0" referrerPolicy="no-referrer" />}
                    <div className="flex-1 space-y-2">
                      <label className={`flex items-center justify-center gap-2 p-3 border-2 border-dashed cursor-pointer transition-colors ${epUploading ? 'border-orange-electric bg-orange-electric/5' : 'border-neutral-200 hover:border-neutral-400'}`}>
                        {epUploading ? <span className="text-[10px] font-mono text-orange-electric animate-pulse">Subiendo...</span> : <><Upload size={14} className="text-neutral-400" /><span className="text-[10px] text-neutral-500">Subir imagen de hover</span></>}
                        <input type="file" accept="image/*" className="hidden" disabled={epUploading}
                          onChange={(e) => { const f = e.target.files?.[0]; if (f) handleEpImageUpload(f, 'hover'); }} />
                      </label>
                      <input type="url" placeholder="O pegar URL de imagen hover..." value={epHoverImage} onChange={(e) => setEpHoverImage(e.target.value)}
                        className="w-full p-2 bg-white border border-neutral-200 text-neutral-900 text-[11px] focus:outline-none focus:border-neutral-950" />
                    </div>
                  </div>
                </div>

                {/* Galería de imágenes adicionales */}
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">
                    Galería de Imágenes Adicionales <span className="text-neutral-400 font-normal normal-case">({epImages.length} imagen{epImages.length !== 1 ? 'es' : ''})</span>
                  </label>
                  {/* Thumbnails de galería */}
                  {epImages.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-2">
                      {epImages.map((url, idx) => (
                        <div key={idx} className="relative group">
                          <img src={url} alt={`gallery-${idx}`} className="w-14 h-18 object-cover border border-neutral-200" style={{ height: '72px', width: '56px' }} referrerPolicy="no-referrer" />
                          <button type="button" onClick={() => setEpImages(prev => prev.filter((_, i) => i !== idx))}
                            className="absolute -top-1.5 -right-1.5 bg-red-500 text-white rounded-full w-4 h-4 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-[9px] font-bold">
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Subir imagen a galería */}
                  <div className="flex gap-2">
                    <label className={`flex items-center gap-2 px-3 py-2 border border-dashed cursor-pointer transition-colors text-[10px] font-mono shrink-0 ${epUploading ? 'border-orange-electric text-orange-electric' : 'border-neutral-200 text-neutral-500 hover:border-neutral-400'}`}>
                      {epUploading ? <span className="animate-pulse">Subiendo...</span> : <><Upload size={12} /><span>Subir a galería</span></>}
                      <input type="file" accept="image/*" className="hidden" disabled={epUploading}
                        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleEpImageUpload(f, 'gallery'); }} />
                    </label>
                    <input type="url" placeholder="O pegar URL y presionar Enter..." value={epNewImageUrl}
                      onChange={(e) => setEpNewImageUrl(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          const url = epNewImageUrl.trim();
                          if (url) { setEpImages(prev => [...prev, url]); setEpNewImageUrl(''); }
                        }
                      }}
                      className="flex-1 p-2 bg-white border border-neutral-200 text-neutral-900 text-[11px] focus:outline-none focus:border-neutral-950" />
                    <button type="button" onClick={() => {
                      const url = epNewImageUrl.trim();
                      if (url) { setEpImages(prev => [...prev, url]); setEpNewImageUrl(''); }
                    }} className="px-3 py-2 bg-neutral-950 text-white text-[10px] font-bold cursor-pointer hover:bg-neutral-800 shrink-0">
                      Añadir
                    </button>
                  </div>
                </div>

                {/* Tallas */}
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Tallas disponibles</label>
                  <div className="flex flex-wrap gap-1.5">
                    {['XS', 'S', 'M', 'L', 'XL', '38', '39', '40', '41', '42', 'U'].map((size) => {
                      const sel = epSizes.includes(size);
                      return (
                        <button type="button" key={size} onClick={() => handleEpToggleSize(size)}
                          className={`w-9 h-9 border cursor-pointer font-mono font-bold flex items-center justify-center transition-colors ${sel ? 'bg-neutral-950 border-neutral-950 text-white' : 'bg-white border-neutral-200 text-neutral-600 hover:border-neutral-400'}`}>
                          {size}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Colores */}
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Colores</label>
                  <div className="flex gap-2 mb-2">
                    <input type="text" placeholder="Nombre del color (ej. Rojo Fuego)" value={epColorInput}
                      onChange={(e) => setEpColorInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleEpAddColor(); } }}
                      className="flex-1 p-2 bg-white border border-neutral-200 text-neutral-900 text-xs focus:outline-none focus:border-neutral-950" />
                    <button type="button" onClick={handleEpAddColor}
                      className="px-3 py-2 bg-neutral-950 text-white font-bold text-[10px] cursor-pointer hover:bg-neutral-800">
                      Añadir
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {epColors.map((color, idx) => (
                      <div key={idx} className="flex items-center gap-1.5 px-2.5 py-1 bg-neutral-50 border border-neutral-200">
                        <span className={`w-3 h-3 rounded-full shrink-0 border border-neutral-300 ${color.class}`} />
                        <span className="text-[10px] text-neutral-800 font-bold">{color.name}</span>
                        <button type="button" onClick={() => setEpColors(prev => prev.filter((_, i) => i !== idx))}
                          className="text-neutral-400 hover:text-red-500 cursor-pointer text-[10px] font-bold ml-1">×</button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Tags */}
                <div className="space-y-2">
                  <label className="block text-[10px] uppercase font-bold tracking-wider text-neutral-600">Etiquetas (Tags)</label>
                  <div className="flex gap-2 mb-2">
                    <input type="text" placeholder="Ej. BEST SELLER, OFERTA, NUEVO..." value={epTagInput}
                      onChange={(e) => setEpTagInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (epTagInput.trim()) { setEpTags(prev => [...prev, epTagInput.trim().toUpperCase()]); setEpTagInput(''); } } }}
                      className="flex-1 p-2 bg-white border border-neutral-200 text-neutral-900 text-xs focus:outline-none focus:border-neutral-950" />
                    <button type="button" onClick={() => { if (epTagInput.trim()) { setEpTags(prev => [...prev, epTagInput.trim().toUpperCase()]); setEpTagInput(''); } }}
                      className="px-3 py-2 bg-neutral-950 text-white font-bold text-[10px] cursor-pointer hover:bg-neutral-800">
                      Añadir
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {epTags.map((tag) => (
                      <div key={tag} className="flex items-center gap-1.5 px-2 py-0.5 bg-neutral-100 border border-neutral-200">
                        <span className="text-[10px] font-bold text-neutral-700">{tag}</span>
                        <button type="button" onClick={() => setEpTags(prev => prev.filter(t => t !== tag))}
                          className="text-neutral-400 hover:text-red-500 cursor-pointer text-[10px] font-bold">×</button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Botones de acción */}
                <div className="flex gap-3 pt-2 border-t border-neutral-200">
                  <button type="button" onClick={() => setEditProductOpen(false)}
                    className="flex-1 py-3 border border-neutral-200 text-neutral-600 hover:border-neutral-400 font-mono font-bold uppercase tracking-wider text-[10px] transition-colors cursor-pointer">
                    Cancelar
                  </button>
                  <button type="submit"
                    className="flex-1 py-3 bg-neutral-950 hover:bg-neutral-800 text-white font-mono font-bold uppercase tracking-wider text-[10px] transition-colors cursor-pointer flex items-center justify-center gap-2">
                    <Check size={13} />
                    Guardar Cambios
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
