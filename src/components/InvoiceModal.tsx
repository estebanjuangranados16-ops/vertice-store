import React, { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X, Download, Share2, Printer, FileText,
  CheckCircle, Package, MapPin, Truck, Copy,
  FileSpreadsheet, FileJson, ChevronDown, Send,
} from 'lucide-react';
import { Order } from '../types';
import { formatCurrency } from '../utils';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

// ─── Props ────────────────────────────────────────────────────────────────────

interface InvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  order: Order;
  isDarkMode: boolean;
  showToast: (msg: string, type: 'success' | 'info' | 'error') => void;
  companyAddress?: string;
  companyWhatsapp?: string;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('es-CO', {
    year: 'numeric', month: 'long', day: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

function invoiceNumber(orderId: string) {
  const num = orderId.replace('VT-', '').padStart(6, '0');
  return `FAC-${num}`;
}

// ─── Invoice template (rendered as HTML, captured for PDF) ───────────────────

const InvoiceTemplate = React.forwardRef<HTMLDivElement, { order: Order; companyAddress: string; companyWhatsapp: string }>(
  ({ order, companyAddress, companyWhatsapp }, ref) => {
    const subtotal = order.items.reduce((s, i) => s + i.product.price * i.quantity, 0);
    const shippingCost = order.total >= 350000 ? 0 : (order.shippingMethod === 'express' ? 25000 : 12000);
    const discount = subtotal + shippingCost - order.total;

    return (
      <div
        ref={ref}
        style={{
          fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
          background: '#ffffff',
          color: '#111111',
          width: '794px',
          minHeight: '1123px',
          padding: '60px 64px',
          boxSizing: 'border-box',
          position: 'relative',
        }}
      >
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '48px', borderBottom: '3px solid #FF5500', paddingBottom: '28px' }}>
          <div>
            <div style={{ fontSize: '32px', fontWeight: '900', letterSpacing: '-1px', color: '#111' }}>
              VÉRTICE<span style={{ color: '#FF5500' }}>.</span>
            </div>
            <div style={{ fontSize: '11px', color: '#888', marginTop: '6px', letterSpacing: '2px', textTransform: 'uppercase' }}>
              Streetwear Premium · Colombia
            </div>
            <div style={{ fontSize: '10px', color: '#aaa', marginTop: '4px' }}>{companyAddress}</div>
            <div style={{ fontSize: '10px', color: '#aaa' }}>WhatsApp: {companyWhatsapp}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '11px', fontWeight: '700', letterSpacing: '3px', textTransform: 'uppercase', color: '#FF5500' }}>FACTURA</div>
            <div style={{ fontSize: '22px', fontWeight: '900', fontFamily: 'monospace', color: '#111', marginTop: '4px' }}>{invoiceNumber(order.id)}</div>
            <div style={{ fontSize: '10px', color: '#888', marginTop: '6px' }}>Pedido: <strong style={{ color: '#FF5500' }}>{order.id}</strong></div>
            <div style={{ fontSize: '10px', color: '#888', marginTop: '2px' }}>{formatDate(order.createdAt)}</div>
            <div style={{ display: 'inline-block', marginTop: '10px', padding: '3px 10px', background: order.status === 'Entregado' ? '#10b981' : '#FF5500', color: '#fff', fontSize: '9px', fontWeight: '700', letterSpacing: '2px', borderRadius: '2px' }}>
              {order.status.toUpperCase()}
            </div>
          </div>
        </div>

        {/* Bill-to */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', marginBottom: '36px' }}>
          <div>
            <div style={{ fontSize: '9px', fontWeight: '700', letterSpacing: '3px', textTransform: 'uppercase', color: '#aaa', marginBottom: '10px' }}>Facturar a</div>
            <div style={{ fontSize: '13px', fontWeight: '800', color: '#111' }}>{order.customerName}</div>
            <div style={{ fontSize: '11px', color: '#555', marginTop: '3px' }}>{order.customerEmail}</div>
            <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>{order.customerPhone}</div>
            <div style={{ fontSize: '11px', color: '#555', marginTop: '2px' }}>{order.customerAddress}</div>
            <div style={{ fontSize: '11px', color: '#555' }}>{order.customerCity}, Colombia</div>
          </div>
          <div>
            <div style={{ fontSize: '9px', fontWeight: '700', letterSpacing: '3px', textTransform: 'uppercase', color: '#aaa', marginBottom: '10px' }}>Detalles de envío</div>
            <div style={{ fontSize: '11px', color: '#555' }}>
              <span style={{ fontWeight: '700', color: '#111' }}>Método: </span>
              {order.shippingMethod === 'express' ? 'Express Prioritario (24-48h)' : 'Estándar Premium (3-5 días)'}
            </div>
            <div style={{ fontSize: '11px', color: '#555', marginTop: '4px' }}>
              <span style={{ fontWeight: '700', color: '#111' }}>Estimado: </span>
              {(() => {
                const d = new Date(order.createdAt);
                d.setDate(d.getDate() + (order.shippingMethod === 'express' ? 2 : 5));
                return d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
              })()}
            </div>
            <div style={{ fontSize: '11px', color: '#555', marginTop: '4px' }}>
              <span style={{ fontWeight: '700', color: '#111' }}>Ciudad: </span>{order.customerCity}
            </div>
          </div>
        </div>

        {/* Items table */}
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '8px' }}>
          <thead>
            <tr style={{ background: '#111', color: '#fff' }}>
              {['#', 'Producto', 'Talla / Color', 'Cant.', 'Precio unit.', 'Total'].map((h, i) => (
                <th key={i} style={{ padding: '10px 12px', fontSize: '9px', fontWeight: '700', letterSpacing: '2px', textTransform: 'uppercase', textAlign: i === 0 ? 'center' : i >= 3 ? 'right' : 'left' }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {order.items.map((item, idx) => (
              <tr key={idx} style={{ borderBottom: '1px solid #f0f0f0', background: idx % 2 === 0 ? '#fff' : '#fafafa' }}>
                <td style={{ padding: '12px', fontSize: '10px', color: '#aaa', textAlign: 'center', fontFamily: 'monospace' }}>{idx + 1}</td>
                <td style={{ padding: '12px', fontSize: '12px', fontWeight: '700', color: '#111' }}>{item.product.name}</td>
                <td style={{ padding: '12px', fontSize: '10px', color: '#666' }}>{item.selectedSize} / {item.selectedColor}</td>
                <td style={{ padding: '12px', fontSize: '12px', color: '#111', textAlign: 'right', fontFamily: 'monospace' }}>{item.quantity}</td>
                <td style={{ padding: '12px', fontSize: '12px', color: '#555', textAlign: 'right', fontFamily: 'monospace' }}>{formatCurrency(item.product.price)}</td>
                <td style={{ padding: '12px', fontSize: '12px', fontWeight: '700', color: '#111', textAlign: 'right', fontFamily: 'monospace' }}>{formatCurrency(item.product.price * item.quantity)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '36px' }}>
          <div style={{ width: '260px' }}>
            {[
              { label: 'Subtotal', value: formatCurrency(subtotal), muted: true },
              ...(discount > 0 ? [{ label: 'Descuento aplicado', value: `−${formatCurrency(discount)}`, color: '#10b981' }] : []),
              { label: `Envío (${order.shippingMethod === 'express' ? 'Express' : 'Estándar'})`, value: shippingCost === 0 ? 'GRATIS' : formatCurrency(shippingCost), muted: true },
            ].map(({ label, value, muted, color }: { label: string; value: string; muted?: boolean; color?: string }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: '1px solid #f0f0f0', fontSize: '11px', color: color ?? (muted ? '#888' : '#111') }}>
                <span>{label}</span><span style={{ fontFamily: 'monospace', fontWeight: '600' }}>{value}</span>
              </div>
            ))}
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '12px 0 8px', borderTop: '2px solid #FF5500', marginTop: '4px', fontSize: '14px', fontWeight: '900', color: '#111' }}>
              <span>TOTAL PAGADO</span>
              <span style={{ color: '#FF5500', fontFamily: 'monospace' }}>{formatCurrency(order.total)}</span>
            </div>
          </div>
        </div>

        {/* Terms footer */}
        <div style={{ borderTop: '1px solid #eee', paddingTop: '20px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div style={{ fontSize: '9px', color: '#bbb', maxWidth: '420px', lineHeight: '1.6' }}>
            VÉRTICE S.A.S. · NIT 901.432.781-5 · Todos los precios en pesos colombianos (COP).
            Cambios y devoluciones hasta 30 días con presentación de este documento.
            Este comprobante tiene validez como soporte de compra electrónica.
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '9px', color: '#bbb', letterSpacing: '1px' }}>Generado por VÉRTICE POS</div>
            <div style={{ fontSize: '18px', fontWeight: '900', color: '#FF5500', letterSpacing: '-0.5px', marginTop: '2px' }}>
              VÉRTICE<span style={{ color: '#111' }}>.</span>
            </div>
          </div>
        </div>

        {/* Watermark */}
        <div style={{ position: 'absolute', bottom: '80px', left: '50%', transform: 'translateX(-50%) rotate(-30deg)', fontSize: '80px', fontWeight: '900', color: 'rgba(255,85,0,0.04)', letterSpacing: '-4px', pointerEvents: 'none', whiteSpace: 'nowrap' }}>
          VÉRTICE
        </div>
      </div>
    );
  }
);
InvoiceTemplate.displayName = 'InvoiceTemplate';

// ─── Main modal component ─────────────────────────────────────────────────────

export default function InvoiceModal({
  isOpen, onClose, order, isDarkMode, showToast,
  companyAddress = 'Calle 85 # 11-53, Bogotá, Colombia',
  companyWhatsapp = '+57 300 123 4567',
}: InvoiceModalProps) {
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [generating, setGenerating] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [downloadMenuOpen, setDownloadMenuOpen] = useState(false);

  // Close dropdowns on outside click
  React.useEffect(() => {
    if (!shareMenuOpen && !downloadMenuOpen) return;
    const handler = () => { setShareMenuOpen(false); setDownloadMenuOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [shareMenuOpen, downloadMenuOpen]);

  // ── Core: capture template as canvas ──────────────────────────────────────
  const captureCanvas = async () => {
    if (!invoiceRef.current) throw new Error('Template not mounted');
    return html2canvas(invoiceRef.current, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
    });
  };

  // ── Download PDF ──────────────────────────────────────────────────────────
  const handleDownloadPDF = async () => {
    setGenerating(true);
    try {
      const canvas = await captureCanvas();
      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
      pdf.save(`factura-${invoiceNumber(order.id)}-vertice.pdf`);
      showToast('✅ Factura PDF descargada correctamente', 'success');
    } catch (e) {
      console.error(e);
      showToast('Error al generar el PDF. Intenta de nuevo.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  // ── Download PNG ──────────────────────────────────────────────────────────
  const handleDownloadPNG = async () => {
    setGenerating(true);
    try {
      const canvas = await captureCanvas();
      const link = document.createElement('a');
      link.download = `factura-${invoiceNumber(order.id)}-vertice.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      showToast('✅ Factura PNG descargada', 'success');
    } catch (e) {
      showToast('Error al generar imagen.', 'error');
    } finally {
      setGenerating(false);
    }
  };

  // ── Print ─────────────────────────────────────────────────────────────────
  const handlePrint = () => {
    const el = invoiceRef.current;
    if (!el) return;
    const printWin = window.open('', '_blank', 'width=900,height=1200');
    if (!printWin) { showToast('Permite ventanas emergentes para imprimir.', 'error'); return; }
    printWin.document.write(`
      <!DOCTYPE html><html><head>
        <title>Factura ${invoiceNumber(order.id)} — VÉRTICE</title>
        <style>
          @page { margin: 0; size: A4; }
          body { margin: 0; background: #fff; }
          * { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
        </style>
      </head><body>${el.outerHTML}</body></html>`);
    printWin.document.close();
    printWin.focus();
    setTimeout(() => { printWin.print(); printWin.close(); }, 500);
    showToast('Enviando a impresora...', 'info');
  };

  // ── Copy order link ───────────────────────────────────────────────────────
  const handleCopyLink = () => {
    const url = `${window.location.origin}/order/${order.id}`;
    navigator.clipboard?.writeText(url)
      .then(() => showToast('Enlace del pedido copiado', 'success'))
      .catch(() => showToast('No se pudo copiar el enlace', 'error'));
    setShareMenuOpen(false);
  };

  // ── Share via Web Share API ───────────────────────────────────────────────
  const handleShareNative = () => {
    if (navigator.share) {
      navigator.share({
        title: `Factura ${invoiceNumber(order.id)} — VÉRTICE`,
        text: `Mi pedido ${order.id} en VÉRTICE por ${formatCurrency(order.total)}`,
        url: `${window.location.origin}/order/${order.id}`,
      }).catch(() => {});
    } else {
      handleCopyLink();
    }
    setShareMenuOpen(false);
  };

  // ── Share via WhatsApp ────────────────────────────────────────────────────
  const handleShareWhatsApp = () => {
    const msg = encodeURIComponent(
      `🛍️ *Pedido VÉRTICE confirmado*\n📦 Orden: ${order.id}\n💰 Total: ${formatCurrency(order.total)}\n📍 ${order.customerCity}\n\n${window.location.origin}/order/${order.id}`
    );
    window.open(`https://wa.me/?text=${msg}`, '_blank');
    setShareMenuOpen(false);
  };

  // ── Share via Email ───────────────────────────────────────────────────────
  const handleShareEmail = () => {
    const subject = encodeURIComponent(`Factura ${invoiceNumber(order.id)} — VÉRTICE`);
    const body = encodeURIComponent(
      `Hola,\n\nAdjunto los detalles de mi pedido en VÉRTICE.\n\nOrden: ${order.id}\nFecha: ${formatDate(order.createdAt)}\nTotal: ${formatCurrency(order.total)}\n\nVer pedido: ${window.location.origin}/order/${order.id}\n\nGracias,\n${order.customerName}`
    );
    window.location.href = `mailto:?subject=${subject}&body=${body}`;
    setShareMenuOpen(false);
  };

  // ── Share via Telegram ────────────────────────────────────────────────────
  const handleShareTelegram = () => {
    const msg = encodeURIComponent(
      `🛍️ Pedido VÉRTICE\n📦 ${order.id}\n💰 ${formatCurrency(order.total)}\n📍 ${order.customerCity}`
    );
    window.open(`https://t.me/share/url?url=${encodeURIComponent(`${window.location.origin}/order/${order.id}`)}&text=${msg}`, '_blank');
    setShareMenuOpen(false);
  };

  // ── Copy invoice number ───────────────────────────────────────────────────
  const handleCopyInvoiceNumber = () => {
    navigator.clipboard?.writeText(invoiceNumber(order.id))
      .then(() => showToast(`Número de factura ${invoiceNumber(order.id)} copiado`, 'success'))
      .catch(() => showToast('No se pudo copiar', 'error'));
    setShareMenuOpen(false);
  };

  // ── Download CSV ──────────────────────────────────────────────────────────
  const handleDownloadCSV = () => {
    const subtotal = order.items.reduce((s, i) => s + i.product.price * i.quantity, 0);
    const shippingCost = order.total >= 350000 ? 0 : (order.shippingMethod === 'express' ? 25000 : 12000);
    const discount = subtotal + shippingCost - order.total;

    const rows: string[][] = [
      ['FACTURA VÉRTICE'],
      [`Número de factura:`, invoiceNumber(order.id)],
      [`Número de pedido:`, order.id],
      [`Fecha:`, formatDate(order.createdAt)],
      [`Estado:`, order.status],
      [],
      ['DATOS DEL CLIENTE'],
      ['Nombre', 'Correo', 'Teléfono', 'Dirección', 'Ciudad'],
      [order.customerName, order.customerEmail, order.customerPhone, order.customerAddress, order.customerCity],
      [],
      ['ITEMS DEL PEDIDO'],
      ['#', 'Producto', 'Talla', 'Color', 'Cantidad', 'Precio unitario', 'Total'],
      ...order.items.map((item, i) => [
        String(i + 1),
        item.product.name,
        item.selectedSize,
        item.selectedColor,
        String(item.quantity),
        String(item.product.price),
        String(item.product.price * item.quantity),
      ]),
      [],
      ['TOTALES'],
      ['Subtotal', String(subtotal)],
      ...(discount > 0 ? [['Descuento', String(-discount)]] : []),
      ['Envío', String(shippingCost)],
      ['TOTAL PAGADO', String(order.total)],
    ];

    const csv = rows.map(r => r.map(cell => `"${String(cell).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `factura-${invoiceNumber(order.id)}-vertice.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('✅ Factura CSV descargada', 'success');
    setDownloadMenuOpen(false);
  };

  // ── Download JSON ─────────────────────────────────────────────────────────
  const handleDownloadJSON = () => {
    const subtotal = order.items.reduce((s, i) => s + i.product.price * i.quantity, 0);
    const shippingCost = order.total >= 350000 ? 0 : (order.shippingMethod === 'express' ? 25000 : 12000);
    const payload = {
      invoice: {
        number: invoiceNumber(order.id),
        orderId: order.id,
        date: order.createdAt,
        status: order.status,
        issuer: {
          name: 'VÉRTICE S.A.S.',
          nit: '901.432.781-5',
          address: companyAddress,
          whatsapp: companyWhatsapp,
          country: 'Colombia',
        },
      },
      customer: {
        name: order.customerName,
        email: order.customerEmail,
        phone: order.customerPhone,
        address: order.customerAddress,
        city: order.customerCity,
      },
      shipping: {
        method: order.shippingMethod,
        cost: shippingCost,
        estimatedDays: order.shippingMethod === 'express' ? '24-48h' : '3-5 días',
      },
      items: order.items.map((item, i) => ({
        line: i + 1,
        product: item.product.name,
        size: item.selectedSize,
        color: item.selectedColor,
        quantity: item.quantity,
        unitPrice: item.product.price,
        lineTotal: item.product.price * item.quantity,
      })),
      totals: {
        subtotal,
        shipping: shippingCost,
        discount: subtotal + shippingCost - order.total,
        total: order.total,
        currency: 'COP',
      },
      generatedAt: new Date().toISOString(),
      generatedBy: 'VÉRTICE POS',
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `factura-${invoiceNumber(order.id)}-vertice.json`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('✅ Factura JSON descargada', 'success');
    setDownloadMenuOpen(false);
  };

  const btnBase = `flex items-center gap-2 px-4 py-2.5 text-[11px] font-display font-black uppercase tracking-widest transition-all`;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-[200] bg-black/85 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className={`relative my-6 w-full max-w-4xl border shadow-2xl flex flex-col ${isDarkMode ? 'bg-[#0E0E0E] border-neutral-800' : 'bg-neutral-100 border-neutral-200'}`}
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* ── Toolbar ── */}
            <div className={`flex items-center justify-between px-5 py-3.5 border-b ${isDarkMode ? 'border-neutral-800 bg-[#111]' : 'border-neutral-200 bg-white'}`}>
              <div className="flex items-center gap-2">
                <FileText size={16} className="text-orange-electric" />
                <span className="text-xs font-display font-black uppercase tracking-widest">
                  Factura <span className="text-orange-electric font-mono">{invoiceNumber(order.id)}</span>
                </span>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-1.5">
                {/* Download dropdown */}
                <div className="relative">
                  <div className="flex">
                    <button
                      onClick={handleDownloadPDF}
                      disabled={generating}
                      title="Descargar PDF"
                      className={`${btnBase} bg-orange-electric hover:bg-[#e04a00] text-white disabled:opacity-50 rounded-r-none pr-3`}
                    >
                      {generating ? <span className="animate-spin border-2 border-white/30 border-t-white rounded-full w-3 h-3" /> : <Download size={13} />}
                      PDF
                    </button>
                    <button
                      onClick={() => { setDownloadMenuOpen(!downloadMenuOpen); setShareMenuOpen(false); }}
                      disabled={generating}
                      title="Más formatos"
                      className={`${btnBase} bg-orange-electric hover:bg-[#e04a00] text-white disabled:opacity-50 border-l border-[#e04a00] pl-2 pr-2`}
                    >
                      <ChevronDown size={11} />
                    </button>
                  </div>

                  <AnimatePresence>
                    {downloadMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.95 }}
                        transition={{ duration: 0.12 }}
                        className={`absolute left-0 top-full mt-1.5 w-52 border shadow-xl z-20 overflow-hidden ${isDarkMode ? 'bg-[#111] border-neutral-800' : 'bg-white border-neutral-200'}`}
                      >
                        <div className={`px-3 py-1.5 text-[9px] font-black uppercase tracking-widest ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                          Exportar como
                        </div>
                        {[
                          { icon: <Download size={13} />, label: 'PDF', desc: 'Documento portátil', action: () => { handleDownloadPDF(); setDownloadMenuOpen(false); } },
                          { icon: <Download size={13} />, label: 'PNG', desc: 'Imagen de alta resolución', action: handleDownloadPNG },
                          { icon: <FileSpreadsheet size={13} />, label: 'CSV', desc: 'Compatible con Excel', action: handleDownloadCSV },
                          { icon: <FileJson size={13} />, label: 'JSON', desc: 'Datos estructurados', action: handleDownloadJSON },
                        ].map(({ icon, label, desc, action }) => (
                          <button
                            key={label}
                            onClick={action}
                            disabled={generating}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors disabled:opacity-50 ${isDarkMode ? 'text-neutral-300 hover:bg-white/5 hover:text-white' : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'}`}
                          >
                            <span className="text-orange-electric">{icon}</span>
                            <div>
                              <div className="text-[11px] font-bold">{label}</div>
                              <div className={`text-[9px] ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>{desc}</div>
                            </div>
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Print */}
                <button
                  onClick={() => { handlePrint(); setDownloadMenuOpen(false); }}
                  title="Imprimir"
                  className={`${btnBase} border ${isDarkMode ? 'border-neutral-700 text-neutral-300 hover:border-orange-electric hover:text-orange-electric' : 'border-neutral-300 text-neutral-600 hover:border-orange-electric hover:text-orange-electric'}`}
                >
                  <Printer size={13} />
                  <span className="hidden sm:inline">Imprimir</span>
                </button>

                {/* Share dropdown */}
                <div className="relative">
                  <button
                    onClick={() => { setShareMenuOpen(!shareMenuOpen); setDownloadMenuOpen(false); }}
                    title="Compartir"
                    className={`${btnBase} border ${isDarkMode ? 'border-neutral-700 text-neutral-300 hover:border-orange-electric hover:text-orange-electric' : 'border-neutral-300 text-neutral-600 hover:border-orange-electric hover:text-orange-electric'}`}
                  >
                    <Share2 size={13} />
                    <span className="hidden sm:inline">Compartir</span>
                  </button>

                  <AnimatePresence>
                    {shareMenuOpen && (
                      <motion.div
                        initial={{ opacity: 0, y: 6, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.95 }}
                        transition={{ duration: 0.12 }}
                        className={`absolute right-0 top-full mt-1.5 w-56 border shadow-xl z-20 overflow-hidden ${isDarkMode ? 'bg-[#111] border-neutral-800' : 'bg-white border-neutral-200'}`}
                      >
                        <div className={`px-3 py-1.5 text-[9px] font-black uppercase tracking-widest ${isDarkMode ? 'text-neutral-600' : 'text-neutral-400'}`}>
                          Compartir factura
                        </div>
                        {[
                          { icon: <Share2 size={13} />, label: 'Compartir...', action: handleShareNative },
                          { icon: <Copy size={13} />, label: 'Copiar enlace del pedido', action: handleCopyLink },
                          { icon: <Copy size={13} />, label: `Copiar N° ${invoiceNumber(order.id)}`, action: handleCopyInvoiceNumber },
                          { icon: <span className="text-[13px]">💬</span>, label: 'WhatsApp', action: handleShareWhatsApp },
                          { icon: <Send size={13} />, label: 'Telegram', action: handleShareTelegram },
                          { icon: <span className="text-[13px]">✉️</span>, label: 'Correo electrónico', action: handleShareEmail },
                        ].map(({ icon, label, action }) => (
                          <button
                            key={label}
                            onClick={action}
                            className={`w-full flex items-center gap-3 px-4 py-2.5 text-[11px] font-medium transition-colors text-left ${isDarkMode ? 'text-neutral-300 hover:bg-white/5 hover:text-white' : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'}`}
                          >
                            {icon}
                            {label}
                          </button>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                <button
                  onClick={onClose}
                  className={`p-2 transition-colors ${isDarkMode ? 'text-neutral-500 hover:text-white' : 'text-neutral-400 hover:text-neutral-900'}`}
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* ── Invoice preview ── */}
            <div className="overflow-auto p-4 sm:p-6 flex justify-center">
              <div style={{ transformOrigin: 'top center', maxWidth: '100%', overflowX: 'auto' }}>
                <InvoiceTemplate
                  ref={invoiceRef}
                  order={order}
                  companyAddress={companyAddress}
                  companyWhatsapp={companyWhatsapp}
                />
              </div>
            </div>

            {/* ── Quick summary bar ── */}
            <div className={`px-5 py-3 border-t flex flex-wrap items-center gap-4 text-[11px] font-mono ${isDarkMode ? 'border-neutral-800 bg-[#111] text-neutral-500' : 'border-neutral-200 bg-white text-neutral-400'}`}>
              {[
                { icon: <CheckCircle size={11} className="text-emerald-500" />, label: `Pedido ${order.id}` },
                { icon: <Package size={11} className="text-orange-electric" />, label: `${order.items.reduce((s, i) => s + i.quantity, 0)} productos` },
                { icon: <MapPin size={11} />, label: order.customerCity },
                { icon: <Truck size={11} />, label: order.shippingMethod === 'express' ? 'Express' : 'Estándar' },
              ].map(({ icon, label }) => (
                <span key={label} className="flex items-center gap-1.5">{icon}{label}</span>
              ))}
              <span className={`ml-auto font-black text-xs ${isDarkMode ? 'text-white' : 'text-neutral-900'}`}>
                Total: <span className="text-orange-electric">{formatCurrency(order.total)}</span>
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
