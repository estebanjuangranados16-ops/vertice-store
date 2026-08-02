import { Product, Review } from './types';

export const products: Product[] = [
  {
    id: '1',
    name: 'Chaqueta Impermeable Tech-Shield VÉRTICE',
    category: 'Hombre',
    price: 499000,
    previousPrice: 640000,
    rating: 4.8,
    reviewsCount: 124,
    image: 'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&q=80&w=800',
    description: 'Confeccionada con tecnología impermeable de triple capa, costuras termo-selladas y cremalleras de alta gama. Su silueta premium combina la estética urbana de Zara con el rendimiento técnico de Nike.',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Negro Profundo', class: 'bg-[#0A0A0A]' },
      { name: 'Naranja Eléctrico', class: 'bg-[#FF5500]' },
      { name: 'Gris Grafito', class: 'bg-[#2E2E2E]' }
    ],
    tags: ['NUEVOS', 'OFERTA', 'BEST SELLER']
  },
  {
    id: '2',
    name: 'Hoodie Oversized VÉRTICE "Raw-Neon"',
    category: 'Hombre',
    price: 349000,
    rating: 4.9,
    reviewsCount: 98,
    image: 'https://images.unsplash.com/photo-1505022610485-0249ba5b3675?auto=format&fit=crop&q=80&w=800',
    description: 'Algodón pesado francés de 450 gsm. Corte ultra-relajado con hombros caídos y bordado geométrico de alta precisión. Acabado en tacto ultra suave premium.',
    sizes: ['M', 'L', 'XL'],
    colors: [
      { name: 'Naranja Eléctrico', class: 'bg-[#FF5500]' },
      { name: 'Tiza Suave', class: 'bg-[#E5E5E5]' },
      { name: 'Negro Mate', class: 'bg-[#121212]' }
    ],
    tags: ['POPULARES', 'BEST SELLER']
  },
  {
    id: '3',
    name: 'Pantalón Cargo Ajustable "Cipher-Urban"',
    category: 'Hombre',
    price: 369000,
    previousPrice: 420000,
    rating: 4.6,
    reviewsCount: 76,
    image: 'https://images.unsplash.com/photo-1516257984-b1b4d707412e?auto=format&fit=crop&q=80&w=800',
    description: 'Diseño utilitario avanzado con bolsillos ergonómicos camuflados de perfil plano. Correas de ajuste rápido de nylon balístico y terminaciones elásticas premium.',
    sizes: ['30', '32', '34', '36'],
    colors: [
      { name: 'Khaki Profundo', class: 'bg-[#8B7D6B]' },
      { name: 'Negro Ónix', class: 'bg-[#0D0D0D]' }
    ],
    tags: ['OFERTA']
  },
  {
    id: '4',
    name: 'Piloto Trench Minimalist "Valkyrie-II"',
    category: 'Mujer',
    price: 819000,
    rating: 5.0,
    reviewsCount: 45,
    image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&q=80&w=800',
    description: 'La reinvención del abrigo clásico bajo la estética vanguardista de VÉRTICE. Corte sastre estructurado de alta modistería, solapas amplias y cinturón de hebilla metálica.',
    sizes: ['XS', 'S', 'M', 'L'],
    colors: [
      { name: 'Naranja Sunset', class: 'bg-[#FF6622]' },
      { name: 'Hueso', class: 'bg-[#F5F5F0]' },
      { name: 'Negro Absoluto', class: 'bg-[#000000]' }
    ],
    tags: ['NUEVOS', 'CREATIVO']
  },
  {
    id: '5',
    name: 'Top de Punto Cruzado "Asym-Cutout"',
    category: 'Mujer',
    price: 159000,
    rating: 4.7,
    reviewsCount: 153,
    image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&q=80&w=800',
    description: 'Silueta asimétrica sofisticada confeccionada en tejido de punto ultra-stretch. Ideal para estilismos de noche o street smart. Inspirado en pasarelas de alta costura.',
    sizes: ['S', 'M', 'L'],
    colors: [
      { name: 'Mostaza Premium', class: 'bg-[#E3A813]' },
      { name: 'Negro Ónix', class: 'bg-[#0B0B0B]' }
    ],
    tags: ['BEST SELLER', 'POPULARES']
  },
  {
    id: '6',
    name: 'Camisa Lino Premium "Breathe-Mao"',
    category: 'Mujer',
    price: 249000,
    previousPrice: 320000,
    rating: 4.5,
    reviewsCount: 62,
    image: 'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&q=80&w=800',
    description: 'Lino 100% orgánico certificado con caída fluida espectacular. Cuello Mao elegante y botones de nácar ocultos. Una fusión entre frescura costera y sofisticación Zara.',
    sizes: ['S', 'M', 'L', 'XL'],
    colors: [
      { name: 'Blanco Lino', class: 'bg-[#F2F2F2]' },
      { name: 'Azul Egeo', class: 'bg-[#4B6F96]' }
    ],
    tags: ['OFERTA']
  },
  {
    id: '7',
    name: 'Sneakers "VÉRTICE Orion-X90"',
    category: 'Calzado',
    price: 719000,
    previousPrice: 890000,
    rating: 4.9,
    reviewsCount: 231,
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&q=80&w=800',
    description: 'Suela amortiguadora reactiva con inserciones de gel de alta densidad. Empeine híbrido de malla transpirable, neopreno táctico y detalles reflectantes 3M de noche.',
    sizes: ['38', '39', '40', '41', '42', '43'],
    colors: [
      { name: 'Flúor Neon', class: 'bg-[#FF5500]' },
      { name: 'Dark Void', class: 'bg-[#151515]' }
    ],
    tags: ['NUEVOS', 'OFERTA', 'BEST SELLER']
  },
  {
    id: '8',
    name: 'Chaqueta Bomber "Retro-Volt" Infantil',
    category: 'Niños',
    price: 299000,
    previousPrice: 380000,
    rating: 4.8,
    reviewsCount: 34,
    image: 'https://images.unsplash.com/photo-1519457431-44ccd64a579b?auto=format&fit=crop&q=80&w=800',
    description: 'Inspirada en el estilo colegial retro. Tejido satinado repelente al agua, acolchado térmico ligero de pluma sintética y mangas en contraste cromático.',
    sizes: ['6-8 años', '8-10 años', '10-12 años'],
    colors: [
      { name: 'Verde Pino', class: 'bg-[#1C3B2B]' },
      { name: 'Negro Varsity', class: 'bg-[#1A1A1A]' }
    ],
    tags: ['OFERTA']
  },
  {
    id: '9',
    name: 'Trendy Fashion Set "Street-Kid"',
    category: 'Niños',
    price: 229000,
    rating: 4.7,
    reviewsCount: 42,
    image: 'https://images.unsplash.com/photo-1503919545889-aef636e10ad4?auto=format&fit=crop&q=80&w=800',
    description: 'Conjunto urbano de sudadera con capucha y pantalón de jogging de felpa premium. Confort extremo para las exploraciones diarias de las futuras generaciones del streetwear.',
    sizes: ['4-6 años', '6-8 años', '8-10 años'],
    colors: [
      { name: 'Amarillo Sol', class: 'bg-[#EBD154]' },
      { name: 'Gris Melange', class: 'bg-[#BCBCBC]' }
    ],
    tags: ['NUEVOS']
  },
  {
    id: '10',
    name: 'Gafas de Sol Urban "Obsidian-Shade"',
    category: 'Accesorios',
    price: 229000,
    rating: 4.9,
    reviewsCount: 104,
    image: 'https://images.unsplash.com/photo-1572635196237-14b3f281503f?auto=format&fit=crop&q=80&w=800',
    description: 'Cristal polarizado con protección total UV400. Montura hecha a mano en acetato de celulosa ultra ligero. Silueta geométrica audaz con firma grabada a láser en dorado.',
    sizes: ['Talla única'],
    colors: [
      { name: 'Negro Obsidiana', class: 'bg-[#000000]' },
      { name: 'Havana Carey', class: 'bg-[#5C4033]' }
    ],
    tags: ['BEST SELLER']
  },
  {
    id: '11',
    name: 'Bolso de Cuero Minimal "Cyber-Sack"',
    category: 'Accesorios',
    price: 579000,
    previousPrice: 740000,
    rating: 4.8,
    reviewsCount: 51,
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&q=80&w=800',
    description: 'Cuero de grano entero curtido al vegetal. Compartimento para laptop de 13 pulgadas acolchado y correas de hombro modulares cruzadas de herrajes de acero negro pulido.',
    sizes: ['Talla única'],
    colors: [
      { name: 'Negro Ónix', class: 'bg-[#101010]' },
      { name: 'Cuero Coñac', class: 'bg-[#7C3F00]' }
    ],
    tags: ['POPULARES', 'OFERTA']
  }
];

export const reviews: Review[] = [
  {
    id: 'r1',
    author: 'Mateo Fernández',
    comment: 'La calidad del Hoodie Raw-Neon supera mis expectativas. El algodón es pesadísimo, se nota robusto y el color naranja eléctrico en persona vibra muchísimo. Ya he pedido dos prendas más.',
    rating: 5,
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&q=80&w=150',
    role: 'Diseñador de Moda Junior',
    date: 'Hace 3 días'
  },
  {
    id: 'r2',
    author: 'Valentina Restrepo',
    comment: 'Compré la chaqueta Valkyrie-II y es sencillamente espectacular. Tiene ese corte impecable que esperas de Zara pero con una rigidez y material de lujo superior. Las costuras son perfectas.',
    rating: 5,
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&q=80&w=150',
    role: 'Cliente VIP VÉRTICE',
    date: 'Hace 1 semana'
  },
  {
    id: 'r3',
    author: 'Sebastián Alarcón',
    comment: 'Los Sneakers Orion-X90 son ridículamente cómodos. Los uso para entrenar y para vestir de diario con joggers. La suela reactiva realmente se siente elástica. Envíos veloces, llegaron en 24 horas.',
    rating: 5,
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&q=80&w=150',
    role: 'Coleccionista de Sneakers',
    date: 'Hace 2 semanas'
  }
];
