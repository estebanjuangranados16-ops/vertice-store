/**
 * Utility functions for the VÉRTICE application.
 */

/**
 * Formats a numeric price into Colombian Pesos (COP) format.
 * Example: 349000 -> $349.000 COP
 */
export const formatCurrency = (amount: number): string => {
  return `$${Math.round(amount).toLocaleString('es-CO')} COP`;
};

/**
 * Plays a premium synthesized success chime using Web Audio API.
 * High-quality dual-note frequency sweep that sounds premium and modern.
 */
export const playSuccessChime = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    
    const now = ctx.currentTime;
    
    // FIRST NOTE: Soft sub-tone frequency sweep (Warmth)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(523.25, now); // C5
    osc1.frequency.exponentialRampToValueAtTime(659.25, now + 0.12); // E5
    
    gain1.gain.setValueAtTime(0.12, now);
    gain1.gain.exponentialRampToValueAtTime(0.01, now + 0.28);
    
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.3);
    
    // SECOND NOTE: High crystal bell tone (Staggered highlight)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(659.25, now + 0.1); // E5
    osc2.frequency.exponentialRampToValueAtTime(880.00, now + 0.22); // A5 (higher and bright)
    
    gain2.gain.setValueAtTime(0, now);
    gain2.gain.setValueAtTime(0.12, now + 0.1);
    gain2.gain.exponentialRampToValueAtTime(0.01, now + 0.42);
    
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.1);
    osc2.stop(now + 0.45);
    
    // THIRD NOTE: Tiny ultra-high harmonic ring
    const osc3 = ctx.createOscillator();
    const gain3 = ctx.createGain();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(1046.50, now + 0.18); // C6
    
    gain3.gain.setValueAtTime(0, now);
    gain3.gain.setValueAtTime(0.04, now + 0.18);
    gain3.gain.exponentialRampToValueAtTime(0.001, now + 0.5);
    
    osc3.connect(gain3);
    gain3.connect(ctx.destination);
    osc3.start(now + 0.18);
    osc3.stop(now + 0.5);
  } catch (error) {
    console.warn('Silent fallback: AudioContext blocked or unsupported', error);
  }
};

/**
 * Plays a premium synthesized system alert chime using Web Audio API.
 * Styled to sound like a luxurious OS notification pop.
 */
export const playAlertChime = () => {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    // Node 1: Crisp high pop frequency sweep
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    osc1.frequency.setValueAtTime(880.00, now + 0.08); // A5
    
    gain1.gain.setValueAtTime(0.15, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.4);

    // Node 2: Subtle warm undertone
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(293.66, now); // D4
    
    gain2.gain.setValueAtTime(0.05, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now);
    osc2.stop(now + 0.3);
  } catch (e) {
    console.warn('Silent fallback: AudioContext blocked', e);
  }
};


