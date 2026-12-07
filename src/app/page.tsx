'use client';

import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface Property {
  id: string;
  title: string;
  address: string;
  operation: 'alquiler' | 'venta' | 'temporario';
  property_type: 'casa' | 'departamento' | 'local' | 'quinta' | 'terreno';
  price: number;
  currency: 'ARS' | 'USD';
  badge_text: string;
  description: string;
  status: 'disponible' | 'reservado' | 'alquilado' | 'vendido';
  image_url: string;
  images?: string[];
}

const STORE_ID = process.env.NEXT_PUBLIC_STORE_ID || 'inmobiliaria-colon-demo';
const WHATSAPP_NUMBER = '5492473416572';
const WHATSAPP_DISPLAY = '+54 2473 41-6572';
const INMOBILIARIA_NOMBRE = 'LEBRINI ROBBA';
const INMOBILIARIA_SUBTITULO = 'INMOBILIARIA · VENTAS · ALQUILERES · TASACIONES';
const INMOBILIARIA_DIRECCION = 'Colón, Provincia de Buenos Aires';
const INSTAGRAM_URL = 'https://www.instagram.com/inmobiliaria.lebrinirobba/';

export default function InmobiliariaHome() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);

  const [cardPhotoIndex, setCardPhotoIndex] = useState<Record<string, number>>({});
  const [selectedProp, setSelectedProp] = useState<Property | null>(null);
  const [modalPhotoIndex, setModalPhotoIndex] = useState<number>(0);

  // Filtros
  const [filterOp, setFilterOp] = useState<'todos' | 'venta' | 'alquiler'>('todos');
  const [filterType, setFilterType] = useState<string>('todos');
  const [searchStreet, setSearchStreet] = useState<string>('');
  const [maxPrice, setMaxPrice] = useState<string>('');
  const [hideClosed, setHideClosed] = useState<boolean>(false);

  const catalogRef = useRef<HTMLElement | null>(null);
  const contactRef = useRef<HTMLElement | null>(null);
  const carouselRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    fetchProperties();
  }, []);

  async function fetchProperties() {
    setLoading(true);
    const { data, error } = await supabase
      .from('properties')
      .select('*')
      .eq('store_id', STORE_ID)
      .order('created_at', { ascending: false });

    if (!error && data) {
      setProperties(data);
    }
    setLoading(false);
  }

  const getPropImages = (prop: Property): string[] => {
    if (prop.images && prop.images.length > 0) return prop.images;
    if (prop.image_url) return [prop.image_url];
    return ['https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800'];
  };

  const handleCardNextPhoto = (e: React.MouseEvent, prop: Property, dir: 'prev' | 'next') => {
    e.stopPropagation();
    const imgs = getPropImages(prop);
    const current = cardPhotoIndex[prop.id] || 0;
    const next = dir === 'next' ? (current + 1) % imgs.length : (current - 1 + imgs.length) % imgs.length;
    setCardPhotoIndex((prev) => ({ ...prev, [prop.id]: next }));
  };

  const openModal = (prop: Property) => {
    setSelectedProp(prop);
    setModalPhotoIndex(cardPhotoIndex[prop.id] || 0);
  };

  const filteredProperties = properties.filter((prop) => {
    if (filterOp !== 'todos' && prop.operation !== filterOp) return false;
    if (filterType !== 'todos' && prop.property_type !== filterType) return false;
    if (hideClosed && (prop.status === 'alquilado' || prop.status === 'vendido')) return false;
    if (
      searchStreet.trim() !== '' &&
      !prop.address.toLowerCase().includes(searchStreet.toLowerCase()) &&
      !prop.title.toLowerCase().includes(searchStreet.toLowerCase())
    ) {
      return false;
    }
    if (maxPrice !== '' && !isNaN(Number(maxPrice)) && prop.price > Number(maxPrice)) {
      return false;
    }
    return true;
  });

  const handleTopNavSelect = (op: 'venta' | 'alquiler') => {
    setFilterOp(op);
    setFilterType('todos');
    setSearchStreet('');
    setMaxPrice('');
    catalogRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const scrollCarousel = (direction: 'left' | 'right') => {
    if (!carouselRef.current) return;
    carouselRef.current.scrollBy({
      left: direction === 'left' ? -340 : 340,
      behavior: 'smooth',
    });
  };

  const formatPrice = (price: number, currency: 'ARS' | 'USD') => {
    const formatted = new Intl.NumberFormat('es-AR').format(price);
    return currency === 'USD' ? `U$S ${formatted}` : `$ ${formatted}`;
  };

  const getWhatsAppLink = (prop: Property) => {
    const opLabel = prop.operation === 'venta' ? 'en venta' : 'en alquiler';
    const text = `Hola Lebrini Robba! Vi en su página la propiedad ${opLabel}: *${prop.title}* (${prop.address}) por ${formatPrice(prop.price, prop.currency)}. Quisiera consultar disponibilidad.`;
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;
  };

  const hasActiveSubFilters = filterType !== 'todos' || searchStreet !== '' || maxPrice !== '' || hideClosed;

  const arrowBtnStyle: React.CSSProperties = {
    width: '32px',
    height: '32px',
    borderRadius: '50%',
    backgroundColor: 'rgba(0, 0, 0, 0.58)',
    color: '#FFFFFF',
    border: '1px solid rgba(255,255,255,0.4)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    fontSize: '1.1rem',
    fontWeight: 700,
    zIndex: 8,
  };

  return (
    <div style={{ backgroundColor: '#FFFFFF', color: '#221E1B', fontFamily: 'system-ui, -apple-system, sans-serif', overflowX: 'hidden' }}>
      {/* ================= 1. HERO LIMPIO ================= */}
      <section
        style={{
          backgroundColor: '#564232',
          backgroundImage: 'radial-gradient(circle at 50% 25%, #6E5541 0%, #483729 100%)',
          color: '#FFFFFF',
          padding: '32px 20px 92px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
        }}
      >
        <div onClick={() => setFilterOp('todos')} style={{ textAlign: 'center', marginBottom: '24px', cursor: 'pointer' }}>
          <div style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: '1.85rem', letterSpacing: '4px', fontWeight: 400 }}>
            {INMOBILIARIA_NOMBRE}
          </div>
          <div style={{ fontSize: '0.68rem', letterSpacing: '3px', textTransform: 'uppercase', color: '#E6C89C', marginTop: '5px' }}>
            {INMOBILIARIA_SUBTITULO}
          </div>
        </div>

        <nav
          style={{
            display: 'flex',
            gap: '38px',
            justifyContent: 'center',
            flexWrap: 'wrap',
            borderTop: '1px solid rgba(255,255,255,0.18)',
            borderBottom: '1px solid rgba(255,255,255,0.18)',
            padding: '13px 24px',
            width: '100%',
            maxWidth: '720px',
            marginBottom: '64px',
          }}
        >
          <button
            onClick={() => handleTopNavSelect('venta')}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: filterOp === 'venta' ? '2px solid #E6C89C' : '2px solid transparent',
              paddingBottom: '4px',
              color: filterOp === 'venta' ? '#E6C89C' : '#FFF',
              fontSize: '0.84rem',
              letterSpacing: '2px',
              fontWeight: 600,
              cursor: 'pointer',
              textTransform: 'uppercase',
            }}
          >
            COMPRAR
          </button>
          <button
            onClick={() => handleTopNavSelect('alquiler')}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: filterOp === 'alquiler' ? '2px solid #E6C89C' : '2px solid transparent',
              paddingBottom: '4px',
              color: filterOp === 'alquiler' ? '#E6C89C' : '#FFF',
              fontSize: '0.84rem',
              letterSpacing: '2px',
              fontWeight: 600,
              cursor: 'pointer',
              textTransform: 'uppercase',
            }}
          >
            ALQUILAR
          </button>
          <button
            onClick={() => contactRef.current?.scrollIntoView({ behavior: 'smooth' })}
            style={{
              background: 'none',
              border: 'none',
              borderBottom: '2px solid transparent',
              paddingBottom: '4px',
              color: '#FFF',
              fontSize: '0.84rem',
              letterSpacing: '2px',
              fontWeight: 600,
              cursor: 'pointer',
              textTransform: 'uppercase',
            }}
          >
            CONTACTO
          </button>
        </nav>

        <h1
          style={{
            fontFamily: 'Georgia, "Times New Roman", serif',
            fontSize: 'clamp(1.95rem, 4.6vw, 3.2rem)',
            fontWeight: 400,
            textAlign: 'center',
            letterSpacing: '2px',
            lineHeight: 1.25,
            maxWidth: '840px',
            margin: '0 0 18px',
            textTransform: 'uppercase',
          }}
        >
          TU PRÓXIMO HOGAR O INVERSIÓN EN COLÓN
        </h1>

        <p style={{ margin: '0 0 34px', fontSize: '0.96rem', color: '#EBD9C3', textAlign: 'center', maxWidth: '580px', lineHeight: 1.6 }}>
          Ventas, alquileres y tasaciones con atención directa y personalizada en nuestra ciudad.
        </p>

        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            onClick={() => handleTopNavSelect('venta')}
            style={{
              padding: '13px 28px',
              backgroundColor: '#E6C89C',
              color: '#2C221A',
              border: 'none',
              fontSize: '0.8rem',
              letterSpacing: '2px',
              fontWeight: 700,
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            Ver Ventas
          </button>
          <button
            onClick={() => handleTopNavSelect('alquiler')}
            style={{
              padding: '13px 28px',
              backgroundColor: 'transparent',
              color: '#FFFFFF',
              border: '1px solid rgba(255,255,255,0.65)',
              fontSize: '0.8rem',
              letterSpacing: '2px',
              fontWeight: 600,
              textTransform: 'uppercase',
              cursor: 'pointer',
            }}
          >
            Ver Alquileres
          </button>
        </div>
      </section>

      {/* ================= 2. SECCIÓN EDITORIAL ================= */}
      <section style={{ maxWidth: '1120px', margin: '0 auto', padding: '72px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '48px', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: 'clamp(1.8rem, 3.2vw, 2.5rem)', fontWeight: 400, lineHeight: 1.2, color: '#1E1A17', margin: '0 0 24px' }}>
              Lebrini Robba Inmobiliaria, donde encontrás tu lugar en Colón
            </h2>
            <p style={{ fontSize: '0.96rem', lineHeight: 1.75, color: '#554E48', margin: '0 0 16px' }}>
              <strong>Colón</strong> invita a vivir con tranquilidad y cercanía. Desde las calles arboladas del centro y los locales comerciales más buscados, hasta casas familiares y terrenos cerca del Lago Municipal.
            </p>
            <p style={{ fontSize: '0.96rem', lineHeight: 1.75, color: '#554E48', margin: 0 }}>
              Te acompañamos de manera directa y transparente en cada operación de venta, alquiler o tasación, conectando propietarios y vecinos de toda la zona sin vueltas.
            </p>
          </div>

          <div style={{ backgroundColor: '#FAF8F5', border: '1px solid #EAE2D7', padding: '36px 32px', borderRadius: '4px' }}>
            <div style={{ fontSize: '0.75rem', letterSpacing: '2px', textTransform: 'uppercase', color: '#B85D38', fontWeight: 700, marginBottom: '10px' }}>
              ATENCIÓN PERSONALIZADA EN COLÓN
            </div>
            <h3 style={{ fontFamily: 'Georgia, serif', fontSize: '1.4rem', fontWeight: 400, margin: '0 0 14px', color: '#221E1B' }}>
              ¿Querés vender o alquilar tu propiedad?
            </h3>
            <p style={{ fontSize: '0.9rem', lineHeight: 1.65, color: '#615850', margin: '0 0 22px' }}>
              Realizamos tasaciones reales acordes al mercado actual de Colón y publicamos tu inmueble con difusión directa a interesados verificados.
            </p>
            <a
              href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hola Lebrini Robba! Quisiera consultar por una tasación / publicar una propiedad en Colón.')}`}
              target="_blank"
              rel="noopener noreferrer"
              style={{ display: 'inline-block', padding: '12px 24px', backgroundColor: '#5C4938', color: '#FFF', textDecoration: 'none', fontSize: '0.82rem', letterSpacing: '1.5px', textTransform: 'uppercase', fontWeight: 600 }}
            >
              Solicitar Tasación
            </a>
          </div>
        </div>
      </section>

      {/* ================= 3. CATÁLOGO CON FILTROS Y CARRUSEL ================= */}
      <section ref={catalogRef} style={{ backgroundColor: '#FAF7F4', padding: '64px 24px 76px' }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: '16px', marginBottom: '20px' }}>
            <div>
              <h2 style={{ fontFamily: 'Georgia, "Times New Roman", serif', fontSize: '1.95rem', fontWeight: 400, margin: '0 0 14px', color: '#1E1A17' }}>
                {filterOp === 'venta'
                  ? 'Propiedades en Venta'
                  : filterOp === 'alquiler'
                  ? 'Propiedades en Alquiler'
                  : 'Selección Lebrini Robba'}
              </h2>

              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                {[
                  { id: 'todos', label: 'Todas' },
                  { id: 'venta', label: 'En Venta' },
                  { id: 'alquiler', label: 'En Alquiler' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setFilterOp(tab.id as 'todos' | 'venta' | 'alquiler')}
                    style={{
                      padding: '7px 18px',
                      borderRadius: '20px',
                      border: filterOp === tab.id ? '1px solid #5C4938' : '1px solid #D5C9BC',
                      backgroundColor: filterOp === tab.id ? '#5C4938' : '#FFFFFF',
                      color: filterOp === tab.id ? '#FFFFFF' : '#5C4938',
                      fontSize: '0.82rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                    }}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={() => scrollCarousel('left')} aria-label="Anterior" style={{ width: '40px', height: '40px', borderRadius: '50%', border: '1px solid #C8BEB2', backgroundColor: '#FFF', cursor: 'pointer', fontSize: '1rem' }}>
                ←
              </button>
              <button onClick={() => scrollCarousel('right')} aria-label="Siguiente" style={{ width: '40px', height: '40px', borderRadius: '50%', border: '1px solid #C8BEB2', backgroundColor: '#FFF', cursor: 'pointer', fontSize: '1rem' }}>
                →
              </button>
            </div>
          </div>

          {/* Barra de Filtros */}
          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E4DBD0', borderRadius: '10px', padding: '14px 18px', marginBottom: '26px', display: 'flex', flexWrap: 'wrap', gap: '14px', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', flex: 1 }}>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid #D6CBBF', backgroundColor: '#FAF8F5', fontSize: '0.86rem', color: '#2C2520', fontWeight: 500, cursor: 'pointer' }}>
                <option value="todos">Tipo: Todos</option>
                <option value="casa">Casas</option>
                <option value="departamento">Departamentos</option>
                <option value="local">Locales</option>
                <option value="quinta">Quintas</option>
                <option value="terreno">Terrenos / Lotes</option>
              </select>

              <input type="text" placeholder="Filtrar por calle o zona..." value={searchStreet} onChange={(e) => setSearchStreet(e.target.value)} style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid #D6CBBF', backgroundColor: '#FAF8F5', fontSize: '0.86rem', color: '#2C2520', minWidth: '190px' }} />

              <input type="number" placeholder="Precio máximo..." value={maxPrice} onChange={(e) => setMaxPrice(e.target.value)} style={{ padding: '9px 14px', borderRadius: '8px', border: '1px solid #D6CBBF', backgroundColor: '#FAF8F5', fontSize: '0.86rem', color: '#2C2520', width: '155px' }} />

              <label style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.84rem', color: '#5C4938', cursor: 'pointer' }}>
                <input type="checkbox" checked={hideClosed} onChange={(e) => setHideClosed(e.target.checked)} />
                Solo disponibles
              </label>
            </div>

            {hasActiveSubFilters && (
              <button onClick={() => { setFilterType('todos'); setSearchStreet(''); setMaxPrice(''); setHideClosed(false); }} style={{ background: 'none', border: 'none', color: '#B85D38', fontSize: '0.82rem', fontWeight: 600, textDecoration: 'underline', cursor: 'pointer' }}>
                Limpiar filtros
              </button>
            )}
          </div>

          {/* Carrusel de Propiedades */}
          {loading ? (
            <p style={{ padding: '40px 0', color: '#6E5A49' }}>Cargando propiedades...</p>
          ) : filteredProperties.length === 0 ? (
            <div style={{ padding: '48px 24px', backgroundColor: '#FFF', border: '1px solid #E5DDD3', textAlign: 'center' }}>
              <p style={{ margin: '0 0 12px', fontSize: '1rem' }}>No hay propiedades que coincidan con esos filtros.</p>
              <button onClick={() => { setFilterOp('todos'); setFilterType('todos'); setSearchStreet(''); setMaxPrice(''); setHideClosed(false); }} style={{ padding: '10px 20px', backgroundColor: '#5C4938', color: '#FFF', border: 'none', cursor: 'pointer', fontSize: '0.85rem', letterSpacing: '1px', textTransform: 'uppercase' }}>
                Ver todas las propiedades
              </button>
            </div>
          ) : (
            <div ref={carouselRef} style={{ display: 'flex', gap: '20px', overflowX: 'auto', scrollSnapType: 'x mandatory', paddingBottom: '12px' }}>
              {filteredProperties.map((prop) => {
                const isClosed = prop.status === 'alquilado' || prop.status === 'vendido';
                const imgs = getPropImages(prop);
                const currentIdx = cardPhotoIndex[prop.id] || 0;
                const activeImage = imgs[currentIdx] || imgs[0];

                return (
                  <div
                    key={prop.id}
                    onClick={() => openModal(prop)}
                    style={{
                      flex: '0 0 300px',
                      height: '430px',
                      position: 'relative',
                      scrollSnapAlign: 'start',
                      overflow: 'hidden',
                      backgroundColor: '#221E1B',
                      color: '#FFFFFF',
                      cursor: 'pointer',
                      borderRadius: '4px',
                    }}
                  >
                    <img
                      src={activeImage}
                      alt={prop.title}
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        filter: isClosed ? 'grayscale(45%) brightness(0.8)' : 'brightness(0.92)',
                      }}
                    />

                    {/* Flechitas para cambiar foto si tiene más de 1 imagen */}
                    {imgs.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Foto anterior"
                          onClick={(e) => handleCardNextPhoto(e, prop, 'prev')}
                          style={{ ...arrowBtnStyle, position: 'absolute', left: '10px', top: '42%', transform: 'translateY(-50%)' }}
                        >
                          ‹
                        </button>
                        <button
                          type="button"
                          aria-label="Foto siguiente"
                          onClick={(e) => handleCardNextPhoto(e, prop, 'next')}
                          style={{ ...arrowBtnStyle, position: 'absolute', right: '10px', top: '42%', transform: 'translateY(-50%)' }}
                        >
                          ›
                        </button>
                        <span
                          style={{
                            position: 'absolute',
                            top: '16px',
                            right: '16px',
                            backgroundColor: 'rgba(0,0,0,0.6)',
                            padding: '2px 8px',
                            borderRadius: '10px',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            zIndex: 7,
                          }}
                        >
                          {currentIdx + 1} / {imgs.length}
                        </span>
                      </>
                    )}

                    {/* Tipo de propiedad arriba (sin badge_text en la tarjeta principal) */}
                    <div style={{ position: 'absolute', top: '18px', left: '18px' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '1.8px', textTransform: 'uppercase', textShadow: '0 1px 4px rgba(0,0,0,0.6)' }}>
                        {prop.property_type}
                      </span>
                    </div>

                    {/* Banda Roja Diagonal si está ALQUILADO o VENDIDO */}
                    {isClosed && (
                      <div style={{ position: 'absolute', top: '44%', left: '50%', transform: 'translate(-50%, -50%) rotate(-12deg)', backgroundColor: '#C62828', color: '#FFF', padding: '8px 26px', fontSize: '1.25rem', fontWeight: 800, letterSpacing: '2.5px', border: '2px solid #FFF', boxShadow: '0 4px 16px rgba(0,0,0,0.5)', zIndex: 5 }}>
                        {prop.status.toUpperCase()}
                      </div>
                    )}

                    {/* Textos Inferiores */}
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '54px 20px 18px', background: 'linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.55) 70%, transparent 100%)' }}>
                      <div style={{ fontSize: '0.72rem', letterSpacing: '1.5px', textTransform: 'uppercase', opacity: 0.9, marginBottom: '4px' }}>
                        {prop.address}
                      </div>
                      <div style={{ fontFamily: 'Georgia, serif', fontSize: '1.25rem', letterSpacing: '0.5px', marginBottom: '12px', lineHeight: 1.2 }}>
                        {prop.title}
                      </div>
                      <div style={{ borderTop: '1px solid rgba(255,255,255,0.35)', paddingTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.75rem', letterSpacing: '1.8px', textTransform: 'uppercase', fontWeight: 600 }}>
                          {prop.operation}
                        </span>
                        <span style={{ fontSize: '1rem', fontWeight: 700 }}>
                          {formatPrice(prop.price, prop.currency)}
                        </span>
                      </div>
                      <div style={{ marginTop: '8px', fontSize: '0.72rem', color: '#E6C89C', letterSpacing: '0.8px', textTransform: 'uppercase', fontWeight: 600 }}>
                        Ver detalles →
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ================= MODAL DE DETALLE CON GALERÍA, ETIQUETA Y DESCRIPCIÓN ================= */}
      {selectedProp && (() => {
        const modalImgs = getPropImages(selectedProp);
        const activeModalImg = modalImgs[modalPhotoIndex] || modalImgs[0];

        return (
          <div
            onClick={() => setSelectedProp(null)}
            style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(20, 16, 13, 0.72)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', zIndex: 100 }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              style={{ backgroundColor: '#FFFFFF', borderRadius: '14px', maxWidth: '600px', width: '100%', maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 50px rgba(0,0,0,0.4)', position: 'relative' }}
            >
              <button
                onClick={() => setSelectedProp(null)}
                aria-label="Cerrar"
                style={{ position: 'absolute', top: '14px', right: '14px', width: '36px', height: '36px', borderRadius: '50%', backgroundColor: 'rgba(0,0,0,0.68)', color: '#FFF', border: 'none', fontSize: '1.1rem', cursor: 'pointer', zIndex: 12 }}
              >
                ✕
              </button>

              {/* Imagen Ampliada + Flechitas */}
              <div style={{ position: 'relative', height: '320px', backgroundColor: '#221E1B' }}>
                <img src={activeModalImg} alt={selectedProp.title} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />

                {modalImgs.length > 1 && (
                  <>
                    <button
                      type="button"
                      aria-label="Anterior"
                      onClick={() => setModalPhotoIndex((prev) => (prev - 1 + modalImgs.length) % modalImgs.length)}
                      style={{ ...arrowBtnStyle, width: '38px', height: '38px', position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '1.3rem' }}
                    >
                      ‹
                    </button>
                    <button
                      type="button"
                      aria-label="Siguiente"
                      onClick={() => setModalPhotoIndex((prev) => (prev + 1) % modalImgs.length)}
                      style={{ ...arrowBtnStyle, width: '38px', height: '38px', position: 'absolute', right: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '1.3rem' }}
                    >
                      ›
                    </button>
                    <div
                      style={{
                        position: 'absolute',
                        bottom: '12px',
                        right: '14px',
                        backgroundColor: 'rgba(0,0,0,0.68)',
                        color: '#FFF',
                        padding: '4px 10px',
                        borderRadius: '12px',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                      }}
                    >
                      Foto {modalPhotoIndex + 1} de {modalImgs.length}
                    </div>
                  </>
                )}

                {(selectedProp.status === 'alquilado' || selectedProp.status === 'vendido') && (
                  <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%) rotate(-12deg)', backgroundColor: '#C62828', color: '#FFF', padding: '8px 28px', fontSize: '1.4rem', fontWeight: 800, letterSpacing: '2.5px', border: '2px solid #FFF' }}>
                    {selectedProp.status.toUpperCase()}
                  </div>
                )}
              </div>

              {/* Info, Etiqueta y Descripción (solo visibles al hacer clic) */}
              <div style={{ padding: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '1.5px', textTransform: 'uppercase', color: '#B85D38' }}>
                    {selectedProp.property_type} · EN {selectedProp.operation}
                  </span>
                  {selectedProp.badge_text && (
                    <span style={{ backgroundColor: '#EFE9E1', color: '#5C4938', padding: '4px 10px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
                      {selectedProp.badge_text}
                    </span>
                  )}
                </div>

                <h3 style={{ fontFamily: 'Georgia, serif', fontSize: '1.55rem', fontWeight: 400, margin: '0 0 6px', color: '#1E1A17' }}>
                  {selectedProp.title}
                </h3>

                <div style={{ fontSize: '0.9rem', color: '#6E5A49', marginBottom: '14px' }}>
                  📍 {selectedProp.address}
                </div>

                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#221E1B', paddingBottom: '16px', borderBottom: '1px solid #EAE2D7', marginBottom: '16px' }}>
                  {formatPrice(selectedProp.price, selectedProp.currency)}
                </div>

                <div style={{ marginBottom: '24px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, letterSpacing: '1px', textTransform: 'uppercase', color: '#7A6E63', marginBottom: '6px' }}>
                    Descripción y detalles
                  </div>
                  <p style={{ margin: 0, fontSize: '0.95rem', lineHeight: 1.65, color: '#3D3630', whiteSpace: 'pre-line' }}>
                    {selectedProp.description || 'Consultanos por WhatsApp para coordinar una visita o recibir más información sobre esta propiedad.'}
                  </p>
                </div>

                {selectedProp.status === 'alquilado' || selectedProp.status === 'vendido' ? (
                  <button disabled style={{ width: '100%', padding: '14px', borderRadius: '8px', border: 'none', backgroundColor: '#E5DDD3', color: '#7A6E63', fontWeight: 700, fontSize: '0.92rem', cursor: 'not-allowed' }}>
                    Esta propiedad ya se encuentra {selectedProp.status}
                  </button>
                ) : (
                  <a
                    href={getWhatsAppLink(selectedProp)}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ display: 'block', textAlign: 'center', width: '100%', padding: '14px', borderRadius: '8px', backgroundColor: '#25D366', color: '#FFFFFF', fontWeight: 700, fontSize: '0.95rem', textDecoration: 'none', boxSizing: 'border-box' }}
                  >
                    Consultar por WhatsApp
                  </a>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ================= 4. FOOTER SIMPLE ================= */}
      <footer ref={contactRef} style={{ backgroundColor: '#FFFFFF', borderTop: '1px solid #EAE4DC', padding: '56px 24px 32px' }}>
        <div style={{ maxWidth: '1120px', margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '24px', paddingBottom: '36px', borderBottom: '1px solid #EAE4DC' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
              <div style={{ width: '74px', height: '74px', borderRadius: '50%', border: '1px solid #221E1B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'Georgia, serif', fontSize: '1.45rem', letterSpacing: '1px', flexShrink: 0 }}>
                LR
              </div>
              <div>
                <div style={{ fontFamily: 'Georgia, serif', fontSize: '1.2rem', marginBottom: '4px' }}>
                  LEBRINI ROBBA INMOBILIARIA
                </div>
                <div style={{ fontSize: '0.85rem', color: '#615850', lineHeight: 1.5 }}>
                  {INMOBILIARIA_DIRECCION}<br />
                  WhatsApp: {WHATSAPP_DISPLAY} · Instagram: @inmobiliaria.lebrinirobba
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <a href={`https://wa.me/${WHATSAPP_NUMBER}`} target="_blank" rel="noopener noreferrer" aria-label="WhatsApp" style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#111', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 700 }}>
                WA
              </a>
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" aria-label="Instagram" style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#111', color: '#FFF', display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none', fontSize: '0.85rem', fontWeight: 700 }}>
                IG
              </a>
            </div>
          </div>

          <div style={{ padding: '24px 0', borderBottom: '1px solid #EAE4DC', fontSize: '0.84rem', color: '#6E655D', lineHeight: 1.65 }}>
            <strong>LEBRINI ROBBA INMOBILIARIA</strong> — Ventas, alquileres y tasaciones de casas, departamentos, locales comerciales y terrenos en Colón, Buenos Aires y zona de influencia.
          </div>

          <div style={{ paddingTop: '20px', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', fontSize: '0.78rem', color: '#8A8178' }}>
            <span>© 2026 LEBRINI ROBBA INMOBILIARIA — Todos los derechos reservados.</span>
            <span>Colón, Buenos Aires, Argentina</span>
          </div>
        </div>
      </footer>

      {/* Botón Flotante Negro de WhatsApp */}
      <a
        href={`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Hola Lebrini Robba! Quisiera hacer una consulta.')}`}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Consultar por WhatsApp"
        style={{ position: 'fixed', bottom: '22px', right: '22px', width: '52px', height: '52px', borderRadius: '50%', backgroundColor: '#111111', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 18px rgba(0,0,0,0.28)', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 700, zIndex: 50 }}
      >
        WA
      </a>
    </div>
  );
}