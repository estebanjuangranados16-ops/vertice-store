import React, { useState, useEffect, useRef, useCallback } from 'react';
import { MessageSquare, X, Send, Headphones, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { supabase } from '../lib/supabase';

// ─── Types ────────────────────────────────────────────────────────────────────

interface Message {
  id: string;
  sender: 'user' | 'agent';
  text: string;
  timestamp: Date;
}

interface FloatingChatProps {
  isDarkMode: boolean;
}

// ─── Session ID — identifica al visitante anónimo ─────────────────────────────
// Se genera una vez por sesión de navegador y se reutiliza.
function getSessionId(): string {
  const key = 'vertice_session_id';
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = 'anon-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
    sessionStorage.setItem(key, id);
  }
  return id;
}

// ─── Respuestas automáticas locales ──────────────────────────────────────────
function generateAgentResponse(userText: string): string {
  const text = userText.toLowerCase();
  if (text.includes('pedido') || text.includes('rastre') || text.includes('orden') || text.includes('compra'))
    return 'Para rastrear tu pedido, introduce tu número de compra (p. ej. VT-123456) que llegó a tu correo. El despacho toma entre 12 y 24 horas hábiles.';
  if (text.includes('pago') || text.includes('tarjeta') || text.includes('pasarela') || text.includes('visa') || text.includes('transacc'))
    return 'Nuestra pasarela acepta Visa, MasterCard y Amex con cifrado SSL de 256 bits. Si hay problemas, abre una pestaña en modo incógnito o verifica si tu banco requiere autorización biométrica.';
  if (text.includes('envio') || text.includes('entreg') || text.includes('demora') || text.includes('tarda'))
    return 'Envío Estándar gratuito para compras mayores a $350.000 COP. Express a $25.000 COP con entrega en 24-48 h.';
  if (text.includes('talla') || text.includes('medida') || text.includes('calz'))
    return 'Nuestras tallas siguen moldes de sastrería premium. Si estás entre dos tallas, elige la mayor — los tejidos premium se adaptan.';
  if (text.includes('devolu') || text.includes('cambi') || text.includes('garant'))
    return 'Tienes hasta 30 días para cambios gratuitos. La prenda debe conservar los sellos originales.';
  if (text.includes('contacto') || text.includes('asesor') || text.includes('humano') || text.includes('whatsapp'))
    return 'Escríbenos a hola@vertice.premium o al WhatsApp de la tienda. Tiempo de respuesta promedio: 8 minutos.';
  if (text.includes('hola') || text.includes('buen') || text.includes('hey'))
    return '¡Hola! ¿En qué te puedo ayudar hoy?';
  if (text.includes('gracias') || text.includes('listo') || text.includes('perfecto'))
    return '¡Con gusto! Si necesitas algo más, aquí estamos.';
  return 'Para darte la mejor respuesta, ¿podrías indicarnos tu correo registrado o detallar un poco más tu consulta?';
}

// ─── Mensajes de bienvenida ───────────────────────────────────────────────────
const WELCOME_MESSAGES: Omit<Message, 'id'>[] = [
  { sender: 'agent', text: '¡Hola! Bienvenido al canal de Soporte VIP de VÉRTICE.', timestamp: new Date() },
  { sender: 'agent', text: 'Estamos en línea. ¿Tienes alguna pregunta sobre tu pedido, pagos, tallas o envíos?', timestamp: new Date() },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function FloatingChat({ isDarkMode }: FloatingChatProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [sessionId] = useState(getSessionId);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  // ── Carga inicial de mensajes desde Supabase ──────────────────────────────
  useEffect(() => {
    let cancelled = false;

    supabase
      .from('chat_messages')
      .select('id, sender, content, created_at')
      .eq('session_id', sessionId)
      .order('created_at', { ascending: true })
      .limit(100)
      .then(({ data }) => {
        if (cancelled) return;
        if (data && data.length > 0) {
          setMessages(data.map((m) => ({
            id: m.id,
            sender: m.sender === 'admin' ? 'agent' : 'user',
            text: m.content,
            timestamp: new Date(m.created_at),
          })));
        } else {
          // Primera visita — insertar mensajes de bienvenida
          const welcomeRows = WELCOME_MESSAGES.map((m) => ({
            session_id: sessionId,
            sender: 'admin' as const,
            content: m.text,
          }));
          supabase.from('chat_messages').insert(welcomeRows).select().then(({ data: rows }) => {
            if (cancelled || !rows) return;
            setMessages(rows.map((r) => ({
              id: r.id,
              sender: 'agent' as const,
              text: r.content,
              timestamp: new Date(r.created_at),
            })));
          });
        }
      });

    return () => { cancelled = true; };
  }, [sessionId]);

  // ── Suscripción Realtime — llegan respuestas del admin en vivo ────────────
  useEffect(() => {
    const channel = supabase
      .channel(`chat-client-${sessionId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'chat_messages', filter: `session_id=eq.${sessionId}` },
        (payload) => {
          const m = payload.new as { id: string; sender: string; content: string; created_at: string };
          // Evitar duplicar mensajes que ya insertamos nosotros localmente
          setMessages((prev) => {
            if (prev.find((p) => p.id === m.id)) return prev;
            return [
              ...prev,
              {
                id: m.id,
                sender: m.sender === 'admin' ? 'agent' : 'user',
                text: m.content,
                timestamp: new Date(m.created_at),
              },
            ];
          });
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [sessionId]);

  // ── Contador de no leídos ─────────────────────────────────────────────────
  useEffect(() => {
    const lastMsg = messages[messages.length - 1];
    if (!isOpen && lastMsg?.sender === 'agent' && messages.length > 2) {
      setUnreadCount((prev) => prev + 1);
    }
  }, [messages]);

  // ── Scroll al fondo ───────────────────────────────────────────────────────
  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => {
    if (isOpen) {
      const t = setTimeout(scrollToBottom, 100);
      return () => clearTimeout(t);
    }
  }, [messages, isOpen, isTyping, scrollToBottom]);

  // ── Toggle chat ───────────────────────────────────────────────────────────
  const toggleChat = () => {
    setIsOpen((prev) => !prev);
    setUnreadCount(0);
  };

  // ── Enviar mensaje ────────────────────────────────────────────────────────
  const handleSendMessage = async (e?: React.FormEvent, customText?: string) => {
    if (e) e.preventDefault();
    const messageText = (customText || inputValue).trim();
    if (!messageText) return;
    if (!customText) setInputValue('');

    // 1. Insertar en Supabase (el Realtime lo añade a la lista)
    const { data: inserted } = await supabase
      .from('chat_messages')
      .insert({ session_id: sessionId, sender: 'user', content: messageText })
      .select()
      .single();

    // Añadirlo localmente de inmediato para UX optimista
    if (inserted) {
      setMessages((prev) => {
        if (prev.find((p) => p.id === inserted.id)) return prev;
        return [...prev, { id: inserted.id, sender: 'user', text: messageText, timestamp: new Date(inserted.created_at) }];
      });
    }

    // 2. Generar respuesta automática (simula al agente)
    setIsTyping(true);
    setTimeout(async () => {
      const responseText = generateAgentResponse(messageText);
      const { data: agentRow } = await supabase
        .from('chat_messages')
        .insert({ session_id: sessionId, sender: 'admin', content: responseText })
        .select()
        .single();

      if (agentRow) {
        setMessages((prev) => {
          if (prev.find((p) => p.id === agentRow.id)) return prev;
          return [...prev, { id: agentRow.id, sender: 'agent', text: responseText, timestamp: new Date(agentRow.created_at) }];
        });
      }
      setIsTyping(false);
    }, 1400);
  };

  const handleQuickQuestion = (question: string) => handleSendMessage(undefined, question);

  // ─── Render ───────────────────────────────────────────────────────────────
  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end pointer-events-none font-sans" id="vertice-floating-chat-container">
      <AnimatePresence>
        {isOpen && (
          <motion.div
            id="chat-window-panel"
            initial={{ opacity: 0, y: 30, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.95 }}
            transition={{ type: 'spring', damping: 20, stiffness: 260 }}
            className={`w-[350px] sm:w-[380px] h-[500px] mb-4 flex flex-col border shadow-2xl pointer-events-auto rounded-none overflow-hidden relative ${
              isDarkMode
                ? 'bg-[#0E0E0E] text-white border-white/10'
                : 'bg-white text-neutral-900 border-neutral-200'
            }`}
          >
            {/* Header */}
            <div className={`p-4 border-b flex items-center justify-between ${isDarkMode ? 'bg-[#121212] border-white/5' : 'bg-neutral-50 border-neutral-200'}`}>
              <div className="flex items-center gap-3">
                <div className="relative">
                  <div className="p-2.5 bg-orange-electric text-white flex items-center justify-center">
                    <Headphones size={16} />
                  </div>
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-emerald-500 border-2 border-white" />
                </div>
                <div>
                  <h4 className="text-xs font-display font-black tracking-widest uppercase">Soporte Tecnico VIP</h4>
                  <span className="text-[9px] font-mono font-bold uppercase text-emerald-500 tracking-wider">AGENTE EN LÍNEA / 8MIN</span>
                </div>
              </div>
              <button onClick={toggleChat} className={`p-1.5 transition-colors cursor-pointer ${isDarkMode ? 'text-neutral-400 hover:text-white' : 'text-neutral-500 hover:text-black'}`}>
                <X size={16} />
              </button>
            </div>

            {/* Mensajes */}
            <div className={`flex-1 p-4 overflow-y-auto space-y-4 text-left text-xs ${isDarkMode ? 'bg-[#0A0A0A]' : 'bg-[#FAFAFA]'}`}>
              <div className={`p-3 border text-[10px] leading-relaxed ${isDarkMode ? 'bg-neutral-900/40 border-white/5 text-neutral-400' : 'bg-neutral-100/60 border-neutral-200 text-neutral-500'}`}>
                🔒 Tus mensajes se sincronizan en tiempo real con el equipo de VÉRTICE.
              </div>

              {messages.map((msg) => (
                <div key={msg.id} className={`flex flex-col ${msg.sender === 'user' ? 'items-end' : 'items-start'}`}>
                  <div className={`max-w-[85%] p-3 text-xs leading-relaxed ${
                    msg.sender === 'user'
                      ? 'bg-orange-electric text-white'
                      : isDarkMode
                        ? 'bg-neutral-900 border border-white/5 text-neutral-100'
                        : 'bg-white border border-neutral-200 text-neutral-800 shadow-xs'
                  }`}>
                    {msg.text}
                  </div>
                  <span className="text-[8px] font-mono text-neutral-400 mt-1 uppercase px-1">
                    {msg.sender === 'user' ? 'TÚ' : 'AGENTE'} · {msg.timestamp instanceof Date ? msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>
              ))}

              {isTyping && (
                <div className="flex flex-col items-start">
                  <div className={`p-3 flex items-center gap-1.5 ${isDarkMode ? 'bg-neutral-900 border border-white/5' : 'bg-white border border-neutral-200 shadow-xs'}`}>
                    <Loader2 size={12} className="text-orange-electric animate-spin" />
                    <span className="text-[9px] font-mono text-neutral-400 uppercase tracking-widest">Asesor redactando...</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Quick options */}
            <div className={`p-2 border-t flex flex-wrap gap-1.5 ${isDarkMode ? 'bg-[#121212] border-white/5' : 'bg-neutral-50 border-neutral-200'}`}>
              {['Guía de tallas', 'Status de envío', 'Fallo de pasarela', 'Hablar con asesor'].map((faq) => (
                <button
                  key={faq}
                  onClick={() => handleQuickQuestion(faq)}
                  disabled={isTyping}
                  className={`px-2 py-1 text-[9px] font-mono uppercase border cursor-pointer transition-colors ${
                    isDarkMode
                      ? 'bg-[#181818] border-white/5 hover:border-orange-electric text-neutral-400 hover:text-white disabled:pointer-events-none'
                      : 'bg-white border-neutral-200 hover:border-orange-electric text-neutral-600 hover:text-black disabled:pointer-events-none'
                  }`}
                >
                  {faq}
                </button>
              ))}
            </div>

            {/* Input */}
            <form
              onSubmit={handleSendMessage}
              className={`p-3 border-t flex gap-2 items-center ${isDarkMode ? 'bg-[#0E0E0E] border-white/5' : 'bg-white border-neutral-200'}`}
            >
              <input
                type="text"
                placeholder="Escribe tu consulta VIP..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isTyping}
                className="flex-1 py-2 px-3 text-xs bg-transparent focus:outline-none placeholder-neutral-500 text-current"
              />
              <button
                type="submit"
                disabled={!inputValue.trim() || isTyping}
                className="p-2.5 bg-orange-electric text-white hover:bg-[#e15e00] transition-colors disabled:opacity-40 flex items-center justify-center cursor-pointer"
              >
                <Send size={13} />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* FAB */}
      <motion.button
        onClick={toggleChat}
        className="pointer-events-auto p-4 bg-orange-electric text-white hover:bg-black uppercase font-black text-xs tracking-widest flex items-center gap-2.5 transition-all duration-300 shadow-2xl relative select-none cursor-pointer"
        whileHover={{ scale: 1.03 }}
        whileTap={{ scale: 0.98 }}
        title="Canal de Asistencia Vértice"
      >
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
              className="absolute -top-1.5 -left-1.5 w-5 h-5 bg-black text-white text-[9px] font-mono font-black flex items-center justify-center border border-orange-electric"
            >
              {unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
        {isOpen ? <X size={18} /> : <MessageSquare size={18} />}
        <span className="hidden sm:inline font-display text-[10px]">Soporte VIP</span>
      </motion.button>
    </div>
  );
}
