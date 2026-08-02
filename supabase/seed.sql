-- ═══════════════════════════════════════════════════════════════
-- VÉRTICE — Seed inicial de productos
-- Ejecutar DESPUÉS de schema.sql
-- ═══════════════════════════════════════════════════════════════

insert into public.products (name, category, price, previous_price, rating, reviews_count, image, description, sizes, colors, tags) values

('Chaqueta Impermeable Tech-Shield VÉRTICE', 'Hombre', 499000, 640000, 4.8, 124,
 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&q=80&w=800',
 'Confeccionada con tecnología impermeable de triple capa, costuras termo-selladas y cremalleras de alta gama.',
 array['S','M','L','XL'],
 '[{"name":"Negro Profundo","class":"bg-[#0A0A0A]"},{"name":"Naranja Eléctrico","class":"bg-[#FF5500]"},{"name":"Gris Grafito","class":"bg-[#2E2E2E]"}]',
 array['NUEVOS','OFERTA','BEST SELLER']),

('Hoodie Oversized VÉRTICE "Raw-Neon"', 'Hombre', 349000, null, 4.9, 98,
 'https://images.unsplash.com/photo-1505022610485-0249ba5b3675?auto=format&fit=crop&q=80&w=800',
 'Algodón pesado francés de 450 gsm. Corte ultra-relajado con hombros caídos y bordado geométrico de alta precisión.',
 array['M','L','XL'],
 '[{"name":"Naranja Eléctrico","class":"bg-[#FF5500]"},{"name":"Tiza Suave","class":"bg-[#E5E5E5]"},{"name":"Negro Mate","class":"bg-[#121212]"}]',
 array['POPULARES','BEST SELLER']),

('Pantalón Cargo Ajustable "Cipher-Urban"', 'Hombre', 369000, 420000, 4.6, 76,
 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&q=80&w=800',
 'Diseño utilitario avanzado con bolsillos ergonómicos camuflados. Correas de ajuste rápido de nylon balístico.',
 array['30','32','34','36'],
 '[{"name":"Khaki Profundo","class":"bg-[#8B7D6B]"},{"name":"Negro Ónix","class":"bg-[#0D0D0D]"}]',
 array['OFERTA']),

('Piloto Trench Minimalist "Valkyrie-II"', 'Mujer', 819000, null, 5.0, 45,
 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&q=80&w=800',
 'La reinvención del abrigo clásico bajo la estética vanguardista de VÉRTICE. Corte sastre estructurado de alta modistería.',
 array['XS','S','M','L'],
 '[{"name":"Naranja Sunset","class":"bg-[#FF6622]"},{"name":"Hueso","class":"bg-[#F5F5F0]"},{"name":"Negro Absoluto","class":"bg-[#000000]"}]',
 array['NUEVOS','CREATIVO']),

('Top de Punto Cruzado "Asym-Cutout"', 'Mujer', 159000, null, 4.7, 153,
 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800',
 'Silueta asimétrica sofisticada en tejido de punto ultra-stretch. Ideal para estilismos de noche o street smart.',
 array['S','M','L'],
 '[{"name":"Mostaza Premium","class":"bg-[#E3A813]"},{"name":"Negro Ónix","class":"bg-[#0B0B0B]"}]',
 array['BEST SELLER','POPULARES']),

('Camisa Lino Premium "Breathe-Mao"', 'Mujer', 249000, 320000, 4.5, 62,
 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=800',
 'Lino 100% orgánico certificado con caída fluida espectacular. Cuello Mao elegante y botones de nácar ocultos.',
 array['S','M','L','XL'],
 '[{"name":"Blanco Lino","class":"bg-[#F2F2F2]"},{"name":"Azul Egeo","class":"bg-[#4B6F96]"}]',
 array['OFERTA']),

('Sneakers "VÉRTICE Orion-X90"', 'Calzado', 719000, 890000, 4.9, 231,
 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=800',
 'Suela amortiguadora reactiva con inserciones de gel. Empeine híbrido de malla transpirable y detalles reflectantes 3M.',
 array['38','39','40','41','42','43'],
 '[{"name":"Flúor Neon","class":"bg-[#FF5500]"},{"name":"Dark Void","class":"bg-[#151515]"}]',
 array['NUEVOS','OFERTA','BEST SELLER']),

('Chaqueta Bomber "Retro-Volt" Infantil', 'Niños', 299000, 380000, 4.8, 34,
 'https://images.unsplash.com/photo-1519457431-44ccd64a579b?auto=format&fit=crop&q=80&w=800',
 'Tejido satinado repelente al agua, acolchado térmico ligero de pluma sintética y mangas en contraste cromático.',
 array['6-8 años','8-10 años','10-12 años'],
 '[{"name":"Verde Pino","class":"bg-[#1C3B2B]"},{"name":"Negro Varsity","class":"bg-[#1A1A1A]"}]',
 array['OFERTA']),

('Trendy Fashion Set "Street-Kid"', 'Niños', 229000, null, 4.7, 42,
 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&q=80&w=800',
 'Conjunto urbano de sudadera con capucha y pantalón de jogging de felpa premium.',
 array['4-6 años','6-8 años','8-10 años'],
 '[{"name":"Amarillo Sol","class":"bg-[#EBD154]"},{"name":"Gris Melange","class":"bg-[#BCBCBC]"}]',
 array['NUEVOS']),

('Gafas de Sol Urban "Obsidian-Shade"', 'Accesorios', 229000, null, 4.9, 104,
 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&q=80&w=800',
 'Cristal polarizado UV400. Montura en acetato de celulosa ultra ligero. Silueta geométrica con firma grabada a láser en dorado.',
 array['Talla única'],
 '[{"name":"Negro Obsidiana","class":"bg-[#000000]"},{"name":"Havana Carey","class":"bg-[#5C4033]"}]',
 array['BEST SELLER']),

('Bolso de Cuero Minimal "Cyber-Sack"', 'Accesorios', 579000, 740000, 4.8, 51,
 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=80&w=800',
 'Cuero de grano entero curtido al vegetal. Compartimento para laptop 13" acolchado y correas modulares de acero negro.',
 array['Talla única'],
 '[{"name":"Negro Ónix","class":"bg-[#101010]"},{"name":"Cuero Coñac","class":"bg-[#7C3F00]"}]',
 array['POPULARES','OFERTA']);
