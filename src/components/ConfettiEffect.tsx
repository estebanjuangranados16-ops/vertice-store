import React, { useEffect, useState } from 'react';
import { motion } from 'motion/react';

interface ConfettiPiece {
  id: number;
  x: number;
  y: number;
  size: number;
  color: string;
  delay: number;
  duration: number;
  rotation: number;
  shape: 'circle' | 'square' | 'triangle';
}

export default function ConfettiEffect({ active }: { active: boolean }) {
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);

  useEffect(() => {
    if (!active) {
      setPieces([]);
      return;
    }

    const colors = [
      '#FF5500', // orange-electric
      '#FF8F00', // bright orange
      '#10B981', // emerald
      '#3B82F6', // blue
      '#EC4899', // pink
      '#F59E0B', // amber
      '#8B5CF6', // violet
    ];

    const shapes: ('circle' | 'square' | 'triangle')[] = ['circle', 'square', 'triangle'];

    const newPieces = Array.from({ length: 85 }).map((_, i) => {
      const size = Math.random() * 8 + 6; // 6px to 14px
      return {
        id: i,
        x: Math.random() * 100, // percentage of screen width
        y: -10 - Math.random() * 20, // start above viewport
        size,
        color: colors[Math.floor(Math.random() * colors.length)],
        delay: Math.random() * 1.5, // 0s to 1.5s delay
        duration: Math.random() * 2.5 + 2.5, // 2.5s to 5s fall duration
        rotation: Math.random() * 360,
        shape: shapes[Math.floor(Math.random() * shapes.length)]
      };
    });

    setPieces(newPieces);
  }, [active]);

  if (!active || pieces.length === 0) return null;

  return (
    <div className="fixed inset-0 pointer-events-none z-[100] overflow-hidden">
      {pieces.map((p) => (
        <motion.div
          key={p.id}
          className="absolute"
          style={{
            left: `${p.x}%`,
            width: p.size,
            height: p.size,
            backgroundColor: p.shape !== 'triangle' ? p.color : undefined,
            borderRadius: p.shape === 'circle' ? '50%' : '0px',
            borderColor: p.shape === 'triangle' ? `transparent transparent ${p.color} transparent` : undefined,
            borderStyle: p.shape === 'triangle' ? 'solid' : undefined,
            borderWidth: p.shape === 'triangle' ? `0 ${p.size / 2}px ${p.size}px ${p.size / 2}px` : undefined,
          }}
          initial={{ 
            y: `${p.y}vh`, 
            rotate: p.rotation,
            opacity: 1 
          }}
          animate={{ 
            y: '110vh', 
            rotate: p.rotation + 720,
            x: [0, Math.sin(p.id) * 35, Math.sin(p.id + 1) * -35, 0],
            opacity: [1, 1, 0.8, 0]
          }}
          transition={{ 
            duration: p.duration, 
            delay: p.delay,
            ease: 'linear',
          }}
        />
      ))}
    </div>
  );
}
