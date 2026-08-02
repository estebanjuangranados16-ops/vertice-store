import React, { useState, useEffect } from 'react';
import { Product } from '../types';
import { X, Star, ShoppingBag, Heart, Shield, RefreshCw, Truck, Ruler } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { formatCurrency } from '../utils';

interface QuickViewModalProps {
  isOpen: boolean;
  onClose: () => void;
  product: Product | null;
  onAddToCart: (product: Product, size: string, color: string, qty: number) => void;
  onToggleFavorite: (product: Product) => void;
  isFavorite: boolean;
  isDarkMode: boolean;
}

export default function QuickViewModal({
  isOpen,
  onClose,
  product,
  onAddToCart,
  onToggleFavorite,
  isFavorite,
  isDarkMode
}: QuickViewModalProps) {
  const [selectedSize, setSelectedSize] = useState('');
  const [selectedColor, setSelectedColor] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'descripcion' | 'materiales' | 'envio'>('descripcion');
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Prevent background scroll when modal is active
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!product) return null;

  // Set initial selected values if empty
  if (!selectedSize && product.sizes.length > 0) {
    setSelectedSize(product.sizes[0]);
  }
  if (!selectedColor && product.colors.length > 0) {
    setSelectedColor(product.colors[0].name);
  }

  const handleAdd = () => {
    onAddToCart(product, selectedSize, selectedColor, quantity);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-start md:items-center justify-center p-4 overflow-y-auto"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          >
            {/* Modal Body Container (Stop propagation so clicking it won't close) */}
            <motion.div
              className={`relative my-auto w-full max-w-4xl shadow-2xl rounded-xs overflow-hidden flex flex-col md:flex-row ${
                isDarkMode ? 'bg-[#0E0E0E] text-white border border-neutral-800' : 'bg-white text-neutral-900'
              }`}
              initial={{ scale: 0.9, y: 50, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.9, y: 50, opacity: 0 }}
              transition={{ type: 'spring', damping: 25, stiffness: 220 }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button Absolute */}
              <button
                onClick={onClose}
                className={`absolute top-4 right-4 z-10 p-2 rounded-full transition-colors ${
                  isDarkMode ? 'bg-black/60 hover:bg-neutral-800 text-neutral-400 hover:text-white' : 'bg-neutral-100 hover:bg-neutral-200 text-neutral-700'
                }`}
                id="close-quickview-modal"
              >
                <X size={18} />
              </button>

              {/* Left Side: Product Gallery */}
              <div className="w-full md:w-1/2 relative bg-neutral-950 aspect-[4/5] md:aspect-auto md:min-h-[500px]">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                  id="modal-product-img"
                />
                
                {/* Floating tags */}
                <div className="absolute top-4 left-4 z-10 flex flex-wrap gap-1.5 pointer-events-none">
                  {product.tags.map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-0.5 text-[9px] font-display font-black tracking-wider bg-orange-electric text-white uppercase rounded-2xs"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              {/* Right Side: details & selectors */}
              <div className="w-full md:w-1/2 p-6 md:p-8 flex flex-col justify-between overflow-y-auto max-h-[90vh] md:max-h-[600px]">
                <div className="space-y-5">
                  {/* Category & Stars */}
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-widest font-display text-neutral-500 font-bold">
                      {product.category}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <div className="flex items-center text-amber-400">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            size={12}
                            className={i < Math.floor(product.rating) ? 'fill-amber-400' : 'text-neutral-600'}
                          />
                        ))}
                      </div>
                      <span className="text-xs font-semibold text-neutral-500">
                        {product.rating} ({product.reviewsCount} opiniones)
                      </span>
                    </div>
                  </div>

                  {/* Title & Price */}
                  <div>
                    <h1 className="text-xl md:text-2xl font-display font-extrabold tracking-tight mb-2">
                      {product.name}
                    </h1>
                    <div className="flex items-baseline gap-3">
                      <span className="text-xl font-black text-orange-electric font-display">
                        {formatCurrency(product.price)}
                      </span>
                      {product.previousPrice && (
                        <span className="text-sm text-neutral-500 line-through">
                          {formatCurrency(product.previousPrice)}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Tab Selector for specifications */}
                  <div className="flex border-b border-neutral-800 text-xs">
                    <button
                      onClick={() => setActiveTab('descripcion')}
                      className={`pb-2 pr-4 font-bold border-b-2 transition-colors uppercase ${
                        activeTab === 'descripcion' ? 'border-orange-electric text-orange-electric' : 'border-transparent text-neutral-400'
                      }`}
                    >
                      Descripción
                    </button>
                    <button
                      onClick={() => setActiveTab('materiales')}
                      className={`pb-2 px-4 font-bold border-b-2 transition-colors uppercase ${
                        activeTab === 'materiales' ? 'border-orange-electric text-orange-electric' : 'border-transparent text-neutral-400'
                      }`}
                    >
                      Materiales
                    </button>
                    <button
                      onClick={() => setActiveTab('envio')}
                      className={`pb-2 pl-4 font-bold border-b-2 transition-colors uppercase ${
                        activeTab === 'envio' ? 'border-orange-electric text-orange-electric' : 'border-transparent text-neutral-400'
                      }`}
                    >
                      Envío & Cambios
                    </button>
                  </div>

                  {/* Specifications Details Box */}
                  <div className="text-xs text-neutral-400 leading-relaxed min-h-[70px]">
                    {activeTab === 'descripcion' && <p>{product.description}</p>}
                    {activeTab === 'materiales' && (
                      <ul className="list-disc pl-4 space-y-1">
                        <li>Fibras sustentables certificadas (Lino orgánico / Algodón Pima).</li>
                        <li>Tratamiento de teñido ecológico libre de carbono pesado.</li>
                        <li>Cremalleras reforzadas YKK de acero inoxidable satinado.</li>
                        <li>Lavar a mano o máquina baja revolución en frío para mayor cuidado.</li>
                      </ul>
                    )}
                    {activeTab === 'envio' && (
                      <p>
                        Envío Express Nacional e Internacional (24-72 horas hábiles). Cambios gratis
                        durante los primeros 30 días posteriores a la recepción de tu orden. VÉRTICE garantiza
                        reembolsos íntegros inmediatos ante defectos de confección.
                      </p>
                    )}
                  </div>

                  {/* Colors Section */}
                  <div>
                    <span className="block text-xs font-extrabold uppercase tracking-widest text-neutral-400 mb-2">
                      Color: <strong className="text-white font-medium">{selectedColor}</strong>
                    </span>
                    <div className="flex items-center gap-2">
                      {product.colors.map((color, i) => (
                        <button
                          key={i}
                          onClick={() => setSelectedColor(color.name)}
                          className={`w-6 h-6 rounded-full border transition-all duration-200 relative ${
                            selectedColor === color.name ? 'ring-2 ring-orange-electric ring-offset-2 ring-offset-black scale-110' : 'border-neutral-700'
                          } ${color.class}`}
                          title={color.name}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Sizes Section */}
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-xs font-extrabold uppercase tracking-widest text-neutral-400">
                        Seleccionar Talla
                      </span>
                      <span
                        onClick={() => setSizeGuideOpen(true)}
                        className="text-[10px] text-orange-electric font-semibold underline cursor-pointer flex items-center gap-1"
                      >
                        <Ruler size={11} />
                        Guía de Tallas
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {product.sizes.map((size) => (
                        <button
                          key={size}
                          onClick={() => setSelectedSize(size)}
                          className={`min-w-[40px] h-10 px-3 flex items-center justify-center text-xs font-bold rounded-xs transition-all duration-200 ${
                            selectedSize === size
                              ? 'bg-orange-electric text-white hover:bg-orange-electric font-black'
                              : isDarkMode
                                ? 'bg-[#181818] text-white hover:bg-neutral-805 border border-neutral-800'
                                : 'bg-neutral-100 text-neutral-900 hover:bg-neutral-200 border border-neutral-200'
                          }`}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Adding Actions */}
                <div className="pt-6 border-t border-neutral-805 mt-6 space-y-4">
                  <div className="flex items-center gap-4">
                    {/* Quantity selectors */}
                    <div className="flex items-center h-12 border border-neutral-800 rounded-xs bg-[#121212]">
                      <button
                        onClick={() => setQuantity(Math.max(1, quantity - 1))}
                        className="w-10 h-full text-lg hover:text-orange-electric text-neutral-400 transition-colors"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-sm font-bold">{quantity}</span>
                      <button
                        onClick={() => setQuantity(quantity + 1)}
                        className="w-10 h-full text-lg hover:text-orange-electric text-neutral-400 transition-colors"
                      >
                        +
                      </button>
                    </div>

                    {/* Standard CTA */}
                    <button
                      onClick={handleAdd}
                      className="flex-1 h-12 bg-orange-electric hover:bg-[#e04a00] text-white text-xs font-display font-extrabold uppercase tracking-widest rounded-xs transition-colors duration-200 flex items-center justify-center gap-2.5"
                    >
                      <ShoppingBag size={15} />
                      Añadir al Carrito
                    </button>

                    {/* Heart wishlist toggle button */}
                    <button
                      onClick={() => onToggleFavorite(product)}
                      className={`h-12 w-12 flex items-center justify-center border rounded-xs transition-colors duration-200 ${
                        isFavorite
                          ? 'bg-orange-electric border-transparent text-white'
                          : isDarkMode
                            ? 'border-neutral-800 text-neutral-400 hover:bg-neutral-800 hover:text-white'
                            : 'border-neutral-300 text-neutral-600 hover:bg-neutral-100 hover:text-black'
                      }`}
                      title={isFavorite ? 'Quitar de favoritos' : 'Guardar en favoritos'}
                    >
                      <Heart size={16} fill={isFavorite ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  {/* Highlights Grid */}
                  <div className="grid grid-cols-3 gap-2 text-[10px] text-neutral-500 pt-2">
                    <div className="flex items-center gap-1.5">
                      <Truck size={12} className="text-orange-electric" />
                      <span>Envío Ultra Seguro</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <RefreshCw size={12} className="text-orange-electric" />
                      <span>Cambios en 30 días</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Shield size={12} className="text-orange-electric" />
                      <span>Garantía VÉRTICE</span>
                    </div>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>

          {/* ── Size Guide Modal ── */}
          <AnimatePresence>
            {sizeGuideOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 z-[60] bg-black/70 flex items-center justify-center p-4"
                onClick={() => setSizeGuideOpen(false)}
              >
                <motion.div
                  initial={{ scale: 0.93, y: 20, opacity: 0 }}
                  animate={{ scale: 1, y: 0, opacity: 1 }}
                  exit={{ scale: 0.93, y: 20, opacity: 0 }}
                  transition={{ type: 'spring', damping: 26, stiffness: 240 }}
                  className={`relative w-full max-w-lg border shadow-2xl overflow-hidden ${
                    isDarkMode ? 'bg-[#0E0E0E] border-white/10 text-white' : 'bg-white border-neutral-200 text-neutral-900'
                  }`}
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className={`flex items-center justify-between px-6 py-4 border-b ${isDarkMode ? 'border-white/8' : 'border-neutral-100'}`}>
                    <div className="flex items-center gap-2">
                      <Ruler size={16} className="text-orange-electric" />
                      <span className="text-sm font-display font-black uppercase tracking-widest">Guía de Tallas</span>
                    </div>
                    <button
                      onClick={() => setSizeGuideOpen(false)}
                      className={`p-1.5 transition-colors ${isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-400 hover:text-neutral-900'}`}
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="p-6 overflow-x-auto">
                    <p className={`text-xs mb-4 ${isDarkMode ? 'text-neutral-400' : 'text-neutral-500'}`}>
                      Medidas en centímetros. Para un ajuste perfecto, toma tus medidas corporales antes de elegir.
                    </p>
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className={isDarkMode ? 'bg-white/5' : 'bg-neutral-50'}>
                          {['Talla', 'Pecho', 'Cintura', 'Cadera', 'Largo'].map((h) => (
                            <th key={h} className={`px-3 py-2.5 text-left font-black uppercase tracking-wider text-[10px] border-b ${
                              isDarkMode ? 'border-white/8 text-neutral-400' : 'border-neutral-200 text-neutral-500'
                            }`}>{h}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          { talla: 'XS',  pecho: '82–86',   cintura: '62–66',  cadera: '88–92',   largo: '66' },
                          { talla: 'S',   pecho: '87–91',   cintura: '67–71',  cadera: '93–97',   largo: '68' },
                          { talla: 'M',   pecho: '92–96',   cintura: '72–76',  cadera: '98–102',  largo: '70' },
                          { talla: 'L',   pecho: '97–102',  cintura: '77–82',  cadera: '103–108', largo: '72' },
                          { talla: 'XL',  pecho: '103–108', cintura: '83–88',  cadera: '109–114', largo: '74' },
                          { talla: 'XXL', pecho: '109–116', cintura: '89–96',  cadera: '115–122', largo: '76' },
                        ].map((row, i) => (
                          <tr key={row.talla} className={`border-b ${
                            isDarkMode
                              ? `${i % 2 === 0 ? '' : 'bg-white/2'} border-white/6 hover:bg-white/4`
                              : `${i % 2 === 0 ? '' : 'bg-neutral-50/60'} border-neutral-100 hover:bg-orange-electric/5`
                          }`}>
                            <td className="px-3 py-2.5 font-black text-orange-electric">{row.talla}</td>
                            <td className="px-3 py-2.5">{row.pecho}</td>
                            <td className="px-3 py-2.5">{row.cintura}</td>
                            <td className="px-3 py-2.5">{row.cadera}</td>
                            <td className="px-3 py-2.5">{row.largo}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    <p className={`text-[10px] mt-4 leading-relaxed ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                      ¿Estás entre dos tallas? Elige la mayor para un fit holgado o la menor para un fit ceñido.
                    </p>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </>
      )}
    </AnimatePresence>
  );
}
