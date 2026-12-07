'use client';

import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

interface Property {
  id: string;
  title: string;
  address: string;
  operation: 'alquiler' | 'venta' | 'temporario';
  property_type: 'casa' | 'departamento' | 'local' | 'quinta' | 'terreno';
  price: number | null;
  currency: 'ARS' | 'USD';
  badge_text: string;
  description: string;
  status: 'disponible' | 'reservado' | 'alquilado' | 'vendido';
  image_url: string;
  images?: string[];
}

const STORE_ID = process.env.NEXT_PUBLIC_STORE_ID || 'inmobiliaria-colon-demo';
const ADMIN_PIN = process.env.NEXT_PUBLIC_ADMIN_PIN || '2473';

export default function AdminInmobiliaria() {
  // Estados de autenticación con contraseña
  const [authorized, setAuthorized] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [pinInput, setPinInput] = useState('');

  // Estados de propiedades
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Estados de edición
  const [editingId, setEditingId] = useState<string | null>(null);
  const [existingImages, setExistingImages] = useState<string[]>([]);

  // Campos del formulario
  const [title, setTitle] = useState('');
  const [address, setAddress] = useState('');
  const [operation, setOperation] = useState<'alquiler' | 'venta'>('alquiler');
  const [propertyType, setPropertyType] = useState<'casa' | 'departamento' | 'local' | 'quinta' | 'terreno'>('casa');
  const [price, setPrice] = useState('');
  const [currency, setCurrency] = useState<'ARS' | 'USD'>('ARS');
  const [badgeText, setBadgeText] = useState('');
  const [description, setDescription] = useState('');
  const [imageFiles, setImageFiles] = useState<File[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);

  const formRef = useRef<HTMLElement | null>(null);

  // Verificar si ya inició sesión en este dispositivo
  useEffect(() => {
    const savedAuth = localStorage.getItem(`admin_auth_${STORE_ID}`);
    if (savedAuth === 'true') {
      setAuthorized(true);
      loadProperties();
    }
    setCheckingAuth(false);
  }, []);

  function handlePinSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (pinInput.trim() === ADMIN_PIN) {
      localStorage.setItem(`admin_auth_${STORE_ID}`, 'true');
      setAuthorized(true);
      loadProperties();
    } else {
      alert('Contraseña incorrecta');
      setPinInput('');
    }
  }

  function handleLogout() {
    localStorage.removeItem(`admin_auth_${STORE_ID}`);
    setAuthorized(false);
    setPinInput('');
  }

  async function loadProperties() {
    setLoading(true);
    const { data } = await supabase
      .from('properties')
      .select('*')
      .eq('store_id', STORE_ID)
      .order('created_at', { ascending: false });
    if (data) setProperties(data);
    setLoading(false);
  }

  function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    setImageFiles(files);
    setPreviewUrls(files.map((file) => URL.createObjectURL(file)));
  }

  function resetForm() {
    setEditingId(null);
    setExistingImages([]);
    setTitle('');
    setAddress('');
    setOperation('alquiler');
    setPropertyType('casa');
    setPrice('');
    setCurrency('ARS');
    setBadgeText('');
    setDescription('');
    setImageFiles([]);
    setPreviewUrls([]);
  }

  function startEditing(prop: Property) {
    setEditingId(prop.id);
    setTitle(prop.title);
    setAddress(prop.address);
    setOperation(prop.operation === 'venta' ? 'venta' : 'alquiler');
    setPropertyType(prop.property_type);
    setPrice(prop.price && prop.price > 0 ? String(prop.price) : '');
    setCurrency(prop.currency || 'ARS');
    setBadgeText(prop.badge_text || '');
    setDescription(prop.description || '');

    const currentImgs =
      prop.images && prop.images.length > 0
        ? prop.images
        : prop.image_url
        ? [prop.image_url]
        : [];
    setExistingImages(currentImgs);
    setImageFiles([]);
    setPreviewUrls([]);

    formRef.current?.scrollIntoView({ behavior: 'smooth' });
  }

  function removeExistingImage(indexToRemove: number) {
    setExistingImages((prev) => prev.filter((_, idx) => idx !== indexToRemove));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !address.trim()) {
      return alert('Completá título y dirección antes de guardar.');
    }

    setUploading(true);
    const newlyUploadedUrls: string[] = [];

    for (let i = 0; i < imageFiles.length; i++) {
      const file = imageFiles[i];
      const fileExt = file.name.split('.').pop();
      const fileName = `${STORE_ID}/${Date.now()}_${i}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('property-images')
        .upload(fileName, file);

      if (!uploadError) {
        const { data: publicUrlData } = supabase.storage
          .from('property-images')
          .getPublicUrl(fileName);
        newlyUploadedUrls.push(publicUrlData.publicUrl);
      } else {
        alert('Error subiendo una imagen: ' + uploadError.message);
      }
    }

    const combinedImages = [...existingImages, ...newlyUploadedUrls];
    const finalImages =
      combinedImages.length > 0
        ? combinedImages
        : ['https://images.unsplash.com/photo-1568605114967-8130f3a36994?w=800'];

    const numericPrice = price.trim() !== '' && Number(price) > 0 ? Number(price) : null;

    const payload = {
      title: title.trim(),
      address: address.trim(),
      operation,
      property_type: propertyType,
      price: numericPrice,
      currency,
      badge_text: badgeText.trim(),
      description: description.trim(),
      image_url: finalImages[0],
      images: finalImages,
    };

    if (editingId) {
      const { error } = await supabase
        .from('properties')
        .update(payload)
        .eq('id', editingId);

      setUploading(false);
      if (error) {
        alert('Error al actualizar: ' + error.message);
      } else {
        resetForm();
        loadProperties();
      }
    } else {
      const { error } = await supabase.from('properties').insert([
        {
          ...payload,
          store_id: STORE_ID,
          status: 'disponible',
        },
      ]);

      setUploading(false);
      if (error) {
        alert('Error al guardar: ' + error.message);
      } else {
        resetForm();
        loadProperties();
      }
    }
  }

  async function handleStatusChange(id: string, newStatus: Property['status']) {
    await supabase.from('properties').update({ status: newStatus }).eq('id', id);
    loadProperties();
  }

  async function handleDelete(id: string) {
    if (!confirm('¿Seguro que querés eliminar esta propiedad?')) return;
    if (editingId === id) resetForm();
    await supabase.from('properties').delete().eq('id', id);
    loadProperties();
  }

  const formatPrice = (val: number | null, curr: 'ARS' | 'USD') => {
    if (!val || val <= 0) return 'Consultar precio';
    const formatted = new Intl.NumberFormat('es-AR').format(val);
    return curr === 'USD' ? `U$S ${formatted}` : `$ ${formatted}`;
  };

  if (checkingAuth) {
    return <div style={{ minHeight: '100vh', backgroundColor: '#F4EFE8' }} />;
  }

  // Pantalla de contraseña si no está autenticado
  if (!authorized) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#F4EFE8',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '20px',
          fontFamily: 'system-ui, -apple-system, sans-serif',
        }}
      >
        <form
          onSubmit={handlePinSubmit}
          style={{
            backgroundColor: '#FFFFFF',
            padding: '36px 28px',
            borderRadius: '14px',
            border: '1px solid #E3DAD0',
            maxWidth: '380px',
            width: '100%',
            textAlign: 'center',
            boxShadow: '0 10px 30px rgba(44,37,32,0.08)',
          }}
        >
          <div style={{ fontFamily: 'Georgia, serif', fontSize: '1.35rem', letterSpacing: '3px', color: '#221E1B', marginBottom: '6px' }}>
            LEBRINI ROBBA
          </div>
          <div style={{ fontSize: '0.68rem', letterSpacing: '2px', textTransform: 'uppercase', color: '#B85D38', fontWeight: 700, marginBottom: '18px' }}>
            PANEL DE ADMINISTRACIÓN
          </div>
          <p style={{ fontSize: '0.88rem', color: '#6E5A49', margin: '0 0 20px', lineHeight: 1.5 }}>
            Ingresá la contraseña para publicar, editar o administrar propiedades.
          </p>
          <input
            type="password"
            placeholder="Ingresá la contraseña..."
            value={pinInput}
            onChange={(e) => setPinInput(e.target.value)}
            autoFocus
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: '8px',
              border: '1px solid #D8CFC4',
              backgroundColor: '#FAF8F5',
              fontSize: '1rem',
              textAlign: 'center',
              marginBottom: '14px',
              boxSizing: 'border-box',
              outline: 'none',
            }}
          />
          <button
            type="submit"
            style={{
              width: '100%',
              padding: '13px',
              backgroundColor: '#5C4938',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontSize: '0.92rem',
              fontWeight: 700,
              cursor: 'pointer',
              marginBottom: '14px',
            }}
          >
            Ingresar al Panel
          </button>
          <a href="/" style={{ fontSize: '0.82rem', color: '#7A6E63', textDecoration: 'underline' }}>
            ← Volver a la página pública
          </a>
        </form>
      </div>
    );
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    padding: '11px 14px',
    borderRadius: '8px',
    border: '1px solid #D8CFC4',
    backgroundColor: '#FAF8F5',
    color: '#221E1B',
    fontSize: '0.92rem',
    boxSizing: 'border-box',
    outline: 'none',
  };

  const labelStyle: React.CSSProperties = {
    display: 'block',
    fontSize: '0.72rem',
    fontWeight: 700,
    letterSpacing: '0.8px',
    textTransform: 'uppercase',
    color: '#6E5A49',
    marginBottom: '6px',
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#F4EFE8', color: '#221E1B', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      <header style={{ backgroundColor: '#4E3D2E', color: '#FFFFFF', padding: '18px 24px', boxShadow: '0 2px 10px rgba(0,0,0,0.12)' }}>
        <div style={{ maxWidth: '1040px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <div style={{ fontFamily: 'Georgia, serif', fontSize: '1.25rem', letterSpacing: '2px' }}>
              PANEL DE GESTIÓN — LEBRINI ROBBA
            </div>
            <div style={{ fontSize: '0.75rem', color: '#E6C89C', letterSpacing: '1px' }}>
              Administración de Propiedades · Colón
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
            <a
              href="/"
              style={{
                padding: '9px 16px',
                backgroundColor: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.35)',
                borderRadius: '6px',
                color: '#FFFFFF',
                textDecoration: 'none',
                fontSize: '0.82rem',
                fontWeight: 600,
              }}
            >
              ← Ver web pública
            </a>
            <button
              type="button"
              onClick={handleLogout}
              style={{
                padding: '9px 14px',
                backgroundColor: 'transparent',
                border: '1px solid rgba(255,255,255,0.25)',
                borderRadius: '6px',
                color: '#E6C89C',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              Salir
            </button>
          </div>
        </div>
      </header>

      <main style={{ maxWidth: '1040px', margin: '0 auto', padding: '32px 20px 64px' }}>
        <section
          ref={formRef}
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '14px',
            border: editingId ? '2px solid #B85D38' : '1px solid #E3DAD0',
            boxShadow: '0 6px 24px rgba(44,37,32,0.06)',
            padding: '28px',
            marginBottom: '40px',
          }}
        >
          <div style={{ borderBottom: '1px solid #EFE9E1', paddingBottom: '14px', marginBottom: '22px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <h1 style={{ margin: 0, fontFamily: 'Georgia, serif', fontSize: '1.45rem', fontWeight: 400, color: '#221E1B' }}>
                {editingId ? 'Editando propiedad' : 'Publicar nueva propiedad'}
              </h1>
              <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#7A6E63' }}>
                {editingId
                  ? 'Modificá los datos o fotos que necesites y guardá los cambios.'
                  : 'Podés seleccionar una o varias fotos juntas desde tu galería.'}
              </p>
            </div>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                style={{
                  padding: '8px 14px',
                  borderRadius: '6px',
                  border: '1px solid #C8BBAE',
                  backgroundColor: '#FAF8F5',
                  color: '#5C4938',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                }}
              >
                ✕ Cancelar edición
              </button>
            )}
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px', marginBottom: '18px' }}>
              <div>
                <label style={labelStyle}>Título del inmueble *</label>
                <input type="text" placeholder="Ej: Casa 3 dormitorios" value={title} onChange={(e) => setTitle(e.target.value)} required style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Dirección / Calle *</label>
                <input type="text" placeholder="Ej: Calle 47 e/ 21 y 22" value={address} onChange={(e) => setAddress(e.target.value)} required style={inputStyle} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '18px', marginBottom: '18px' }}>
              <div>
                <label style={labelStyle}>Operación *</label>
                <select value={operation} onChange={(e) => setOperation(e.target.value as 'alquiler' | 'venta')} style={inputStyle}>
                  <option value="alquiler">En Alquiler</option>
                  <option value="venta">En Venta</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Tipo de propiedad *</label>
                <select value={propertyType} onChange={(e) => setPropertyType(e.target.value as any)} style={inputStyle}>
                  <option value="casa">Casa</option>
                  <option value="departamento">Departamento</option>
                  <option value="local">Local Comercial</option>
                  <option value="quinta">Quinta</option>
                  <option value="terreno">Terreno / Lote</option>
                </select>
              </div>
              <div>
                <label style={labelStyle}>Etiqueta destacada (opcional)</label>
                <input type="text" placeholder="Ej: LISTO PARA INGRESAR" value={badgeText} onChange={(e) => setBadgeText(e.target.value)} style={inputStyle} />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '18px', marginBottom: '20px' }}>
              <div>
                <label style={labelStyle}>Moneda y Valor (opcional)</label>
                <div style={{ display: 'flex', gap: '10px' }}>
                  <select value={currency} onChange={(e) => setCurrency(e.target.value as 'ARS' | 'USD')} style={{ ...inputStyle, width: '115px', flexShrink: 0, fontWeight: 700 }}>
                    <option value="ARS">ARS ($)</option>
                    <option value="USD">USD (U$S)</option>
                  </select>
                  <input type="number" placeholder="Dejar vacío para 'Consultar'" value={price} onChange={(e) => setPrice(e.target.value)} style={inputStyle} />
                </div>
              </div>
              <div>
                <label style={labelStyle}>Descripción breve (opcional)</label>
                <input type="text" placeholder="Ej: 2 dormitorios, patio, cochera..." value={description} onChange={(e) => setDescription(e.target.value)} style={inputStyle} />
              </div>
            </div>

            {editingId && existingImages.length > 0 && (
              <div style={{ marginBottom: '16px' }}>
                <label style={labelStyle}>Fotos actuales (tocá la × para quitar alguna)</label>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {existingImages.map((url, idx) => (
                    <div key={idx} style={{ position: 'relative', width: '74px', height: '74px' }}>
                      <img
                        src={url}
                        alt={`Actual ${idx + 1}`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '8px', border: idx === 0 ? '2px solid #5C4938' : '1px solid #D8CFC4' }}
                      />
                      <button
                        type="button"
                        onClick={() => removeExistingImage(idx)}
                        title="Quitar foto"
                        style={{
                          position: 'absolute',
                          top: '-6px',
                          right: '-6px',
                          width: '22px',
                          height: '22px',
                          borderRadius: '50%',
                          backgroundColor: '#C62828',
                          color: '#FFF',
                          border: '2px solid #FFF',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div
              style={{
                backgroundColor: '#FAF8F5',
                border: '1px dashed #C8BBAE',
                borderRadius: '10px',
                padding: '16px 20px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '16px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                {previewUrls.length > 0 ? (
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {previewUrls.map((url, idx) => (
                      <img
                        key={idx}
                        src={url}
                        alt={`Nueva ${idx + 1}`}
                        style={{ width: '64px', height: '64px', objectFit: 'cover', borderRadius: '8px', border: '2px solid #B85D38' }}
                      />
                    ))}
                  </div>
                ) : (
                  <div style={{ width: '64px', height: '64px', borderRadius: '8px', backgroundColor: '#EDE6DC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', color: '#7A6E63', textAlign: 'center' }}>
                    {editingId ? '+ Fotos' : 'Sin fotos'}
                  </div>
                )}

                <div>
                  <label
                    style={{
                      display: 'inline-block',
                      padding: '8px 16px',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #C8BBAE',
                      borderRadius: '6px',
                      fontSize: '0.84rem',
                      fontWeight: 600,
                      color: '#4E3D2E',
                      cursor: 'pointer',
                    }}
                  >
                    {imageFiles.length > 0
                      ? `Cambiar selección (${imageFiles.length} nuevas)`
                      : editingId
                      ? 'Agregar más fotos'
                      : 'Seleccionar fotos (1 o varias)'}
                    <input type="file" accept="image/*" multiple onChange={handleFilesChange} style={{ display: 'none' }} />
                  </label>
                  <div style={{ fontSize: '0.76rem', color: '#7A6E63', marginTop: '4px' }}>
                    {editingId
                      ? 'Las fotos nuevas se suman a las actuales.'
                      : 'La primera foto será la portada principal.'}
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={uploading}
                style={{
                  padding: '13px 28px',
                  backgroundColor: uploading ? '#8C7A6B' : editingId ? '#B85D38' : '#5C4938',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  fontSize: '0.9rem',
                  fontWeight: 700,
                  cursor: uploading ? 'not-allowed' : 'pointer',
                }}
              >
                {uploading
                  ? 'Guardando...'
                  : editingId
                  ? '✓ Guardar Cambios'
                  : '+ Publicar Propiedad'}
              </button>
            </div>
          </form>
        </section>

        <section>
          <h2 style={{ margin: '0 0 16px', fontFamily: 'Georgia, serif', fontSize: '1.35rem', fontWeight: 400 }}>
            Propiedades Publicadas ({properties.length})
          </h2>

          {loading ? (
            <p style={{ color: '#6E5A49' }}>Cargando propiedades...</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {properties.map((prop) => {
                const isClosed = prop.status === 'alquilado' || prop.status === 'vendido';
                const totalPhotos = prop.images && prop.images.length > 0 ? prop.images.length : 1;
                const isBeingEdited = editingId === prop.id;

                return (
                  <div
                    key={prop.id}
                    style={{
                      backgroundColor: isBeingEdited ? '#FFF9F5' : '#FFFFFF',
                      borderRadius: '12px',
                      border: isBeingEdited ? '2px solid #B85D38' : '1px solid #E3DAD0',
                      padding: '14px 18px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: '14px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <img
                        src={prop.image_url}
                        alt={prop.title}
                        style={{ width: '68px', height: '68px', objectFit: 'cover', borderRadius: '8px', filter: isClosed ? 'grayscale(50%)' : 'none' }}
                      />
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <strong style={{ fontSize: '1rem' }}>{prop.title}</strong>
                          <span style={{ fontSize: '0.68rem', fontWeight: 700, textTransform: 'uppercase', padding: '2px 8px', borderRadius: '4px', backgroundColor: '#EFE9E1', color: '#5C4938' }}>
                            {prop.operation}
                          </span>
                          <span style={{ fontSize: '0.72rem', color: '#7A6E63' }}>
                            ({totalPhotos} {totalPhotos === 1 ? 'foto' : 'fotos'})
                          </span>
                        </div>
                        <div style={{ fontSize: '0.84rem', color: '#6E5A49', marginTop: '2px' }}>
                          📍 {prop.address} · <strong>{formatPrice(prop.price, prop.currency)}</strong>
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      {(['disponible', 'alquilado', 'vendido'] as const).map((st) => (
                        <button
                          key={st}
                          onClick={() => handleStatusChange(prop.id, st)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            fontSize: '0.78rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            textTransform: 'capitalize',
                            border: prop.status === st ? `1px solid ${st === 'disponible' ? '#2E7D32' : '#C62828'}` : '1px solid #DDD',
                            backgroundColor: prop.status === st ? (st === 'disponible' ? '#E8F5E9' : '#FFEBEE') : '#FFF',
                            color: prop.status === st ? (st === 'disponible' ? '#2E7D32' : '#C62828') : '#777',
                          }}
                        >
                          {st}
                        </button>
                      ))}

                      <button
                        onClick={() => startEditing(prop)}
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: '1px solid #5C4938',
                          backgroundColor: '#5C4938',
                          color: '#FFFFFF',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          marginLeft: '4px',
                        }}
                      >
                        Editar
                      </button>

                      <button
                        onClick={() => handleDelete(prop.id)}
                        style={{ padding: '6px 10px', borderRadius: '6px', border: '1px solid #E0D6CC', backgroundColor: '#FAF8F5', color: '#9E2A2B', fontSize: '0.78rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}