import React from 'react';
import { MapPin, Navigation, Compass, ExternalLink } from 'lucide-react';

interface LocationMapProps {
  address: string;
  mapsUrl: string;
  isDarkMode: boolean;
}

export default function LocationMap({ address, mapsUrl, isDarkMode }: LocationMapProps) {
  // Generate a clean iframe-safe embed URL based on the address
  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(address)}&t=&z=16&ie=UTF8&iwloc=&output=embed`;

  return (
    <div className={`w-full border-t border-b ${
      isDarkMode ? 'bg-[#0E0E0E] border-neutral-900 text-white' : 'bg-neutral-50 border-neutral-200 text-neutral-900'
    }`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          
          {/* Map details block */}
          <div className="lg:col-span-4 flex flex-col justify-between space-y-6 text-left">
            <div className="space-y-4">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-orange-electric text-white text-[9px] font-mono font-bold uppercase tracking-widest">
                <Compass size={11} className="animate-spin-slow" />
                Nuestra Sede Principal
              </span>
              <h2 className="text-2xl sm:text-3xl font-display font-black uppercase tracking-tight leading-none">
                VISÍTANOS EN <span className="text-orange-electric">BOGOTÁ</span>
              </h2>
              <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-neutral-400' : 'text-neutral-600'}`}>
                Ven a vivir la experiencia VÉRTICE en persona. Conoce nuestro showroom exclusivo de colecciones limitadas, recibe asesoría de estilo personalizada y realiza retiros o cambios de tus compras online al instante.
              </p>
            </div>

            <div className={`p-5 space-y-4 border ${
              isDarkMode ? 'bg-black/40 border-white/5' : 'bg-white border-neutral-250 shadow-xs'
            }`}>
              <div className="flex items-start gap-3">
                <div className="p-2 bg-orange-electric/10 text-orange-electric mt-0.5">
                  <MapPin size={16} />
                </div>
                <div className="space-y-1">
                  <span className="block text-[9px] uppercase font-mono tracking-wider text-neutral-400 font-bold">Dirección Oficial</span>
                  <span className="text-xs font-mono font-medium">{address}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-neutral-800/10 dark:border-white/5 flex flex-wrap gap-3">
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-electric hover:bg-[#e05e00] text-white text-[10px] font-display font-black uppercase tracking-wider transition-colors"
                >
                  <Navigation size={12} />
                  <span>Cómo llegar</span>
                </a>
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-[10px] font-display font-bold uppercase tracking-wider border transition-colors ${
                    isDarkMode 
                      ? 'border-white/10 hover:bg-white hover:text-black text-white' 
                      : 'border-neutral-350 hover:bg-neutral-900 hover:text-white text-neutral-800'
                  }`}
                >
                  <span>Abrir Maps</span>
                  <ExternalLink size={11} />
                </a>
              </div>
            </div>

            <div className="hidden lg:block text-[10px] font-mono text-neutral-400">
              <span className="font-bold text-orange-electric">• Horario:</span> Lunes a Sábado de 10:00 AM a 8:00 PM. Domingos y Festivos de 11:00 AM a 6:00 PM.
            </div>
          </div>

          {/* Embedded Interactive Map Canvas Container */}
          <div className="lg:col-span-8 relative min-h-[300px] sm:min-h-[400px] h-full border border-neutral-800/10 dark:border-white/5 bg-neutral-900/10 flex">
            {/* Embedded interactive Google Maps Iframe */}
            <iframe
              title="Mapa de Ubicación Vértice"
              src={embedUrl}
              className="w-full h-full min-h-[300px] sm:min-h-[400px] border-none grayscale-[40%] contrast-[110%] select-all"
              allowFullScreen={true}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />

            {/* Premium visual styling frame edge lines */}
            <div className="absolute top-0 left-0 w-3 h-3 border-t-2 border-l-2 border-orange-electric pointer-events-none" />
            <div className="absolute top-0 right-0 w-3 h-3 border-t-2 border-r-2 border-orange-electric pointer-events-none" />
            <div className="absolute bottom-0 left-0 w-3 h-3 border-b-2 border-l-2 border-orange-electric pointer-events-none" />
            <div className="absolute bottom-0 right-0 w-3 h-3 border-b-2 border-r-2 border-orange-electric pointer-events-none" />
          </div>

        </div>
      </div>
    </div>
  );
}
