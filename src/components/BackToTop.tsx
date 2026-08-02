import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowUp } from 'lucide-react';

interface BackToTopProps {
  isDarkMode: boolean;
}

export default function BackToTop({ isDarkMode }: BackToTopProps) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => setVisible(window.scrollY > 400);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          initial={{ opacity: 0, y: 16, scale: 0.85 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 16, scale: 0.85 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          onClick={scrollToTop}
          aria-label="Volver al inicio de la página"
          className={`fixed bottom-28 right-6 z-40 w-11 h-11 flex items-center justify-center border shadow-lg transition-colors duration-200 ${
            isDarkMode
              ? 'bg-[#0D0D0D] border-white/10 text-neutral-400 hover:bg-orange-electric hover:border-orange-electric hover:text-white'
              : 'bg-white border-neutral-200 text-neutral-500 hover:bg-orange-electric hover:border-orange-electric hover:text-white'
          }`}
        >
          <ArrowUp size={16} />
        </motion.button>
      )}
    </AnimatePresence>
  );
}
