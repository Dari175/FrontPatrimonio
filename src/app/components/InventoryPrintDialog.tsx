import { useState, useRef, useEffect, useMemo } from 'react';
import { X, Printer, Eye, Users, CheckSquare, Upload, Image as ImageIcon, Plus, Trash2 } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { useReactToPrint } from 'react-to-print';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface InventoryPrintDialogProps {
  open: boolean;
  onClose: () => void;
  inventoryType: 'muebles' | 'computo' | 'balistico' | 'inmuebles' | 'vehiculos' | 'control' | 'catalogo';
  data: any[]; // Registros seleccionados
  columns: {
    key: string;
    label: string;
  }[];
}

interface Firma {
  id: string;
  nombre: string;
  cargo: string;
  etiqueta: string;
}

interface SignatureConfig {
  elaboro: {
    nombre: string;
    cargo: string;
  };
  reviso: {
    nombre: string;
    cargo: string;
  };
  autorizo: {
    nombre: string;
    cargo: string;
  };
}

interface ResguardoInfo {
  nombreResguardante: string;
  puestoResguardante: string;
  area: string;
  fechaResguardo: string;
}

interface FacturaInfo {
  factura: string; // Número de factura o documento (texto)
  fechaFactura: string; // Fecha de factura
}

interface ImagenBienConfig {
  incluir: boolean; // Si se debe incluir la imagen del bien
}

interface ImageData {
  _id: string;
  noResguardo: string;
  filename: string;
  url: string;
  uploadedAt: string;
}

const GATEWAY_URL = 'https://patrimonio-gateway.onrender.com';

// ─── Componente para imprimir ────────────────────────────────────────────────

interface PrintableInventoryProps {
  inventoryType: string;
  data: any[];
  columns: { key: string; label: string }[];
  signatures: Firma[];
  resguardo: ResguardoInfo;
  factura: FacturaInfo;
  manifiesto: string;
  escudoUrl?: string;
  membretadaUrl?: string;
  incluirFactura: boolean;
}

const PrintableInventory = ({ inventoryType, data, columns, signatures, resguardo, factura, manifiesto, escudoUrl, membretadaUrl, incluirFactura }: PrintableInventoryProps) => {
  const today = new Date().toLocaleDateString('es-MX', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const typeLabels: Record<string, string> = {
    muebles: 'Bienes Muebles',
    computo: 'Equipo de Cómputo',
    balistico: 'Material Balístico',
    inmuebles: 'Bienes Inmuebles',
    vehiculos: 'Vehículos',
    control: 'Control de Inventarios',
    catalogo: 'Catálogo de Bienes'
  };

  // Detectar si hay columnas con imágenes
  const tieneImagenes = columns.some(col => 
    col.key.toLowerCase().includes('imagen') || 
    col.key.toLowerCase().includes('foto') ||
    col.key.toLowerCase().includes('image')
  );

  // Dividir datos en páginas: 5 registros si hay imágenes, 10 si no
  const REGISTROS_POR_PAGINA = tieneImagenes ? 5 : 10;
  const totalPaginas = Math.ceil(data.length / REGISTROS_POR_PAGINA);
  const paginas = Array.from({ length: totalPaginas }, (_, i) => {
    const inicio = i * REGISTROS_POR_PAGINA;
    const fin = inicio + REGISTROS_POR_PAGINA;
    return data.slice(inicio, fin);
  });

  // Función para verificar si una columna es de imagen
  const esColumnaImagen = (key: string) => {
    return key.toLowerCase().includes('imagen') || 
           key.toLowerCase().includes('foto') ||
           key.toLowerCase().includes('image');
  };

  return (
    <div>
      <style>
        {`
          @media print {
            @page {
              size: A4 landscape;
              margin: 0;
            }
            body {
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
          }
          
          @page {
            size: A4 landscape;
            margin: 0;
          }
          
          .print-page {
            width: 297mm;
            height: 210mm;
            position: relative;
            page-break-after: always;
            overflow: hidden;
          }
          
          .print-page:last-child {
            page-break-after: auto;
          }
          
          .membretada-background {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            z-index: 0;
            opacity: 0.95;
          }
          
          .print-content {
            position: relative;
            z-index: 1;
            padding: 12mm;
            height: 100%;
            display: flex;
            flex-direction: column;
          }
        `}
      </style>

      {paginas.map((registrosPagina, indexPagina) => (
        <div key={indexPagina} className="print-page">
          {/* Hoja membretada de fondo */}
          {membretadaUrl && (
            <img src={membretadaUrl} alt="Membretada" className="membretada-background" />
          )}

          <div className="print-content">
            {/* Header */}
            <div style={{ borderBottom: '2px solid #8B1538', paddingBottom: '8px', marginBottom: '10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ flex: 1 }}>
                <h1 style={{ fontSize: '16px', fontWeight: 'bold', color: '#0f2131', margin: 0, marginBottom: '3px' }}>
                  Presidencia Municipal de Atotonilco de Tula
                </h1>
                <h2 style={{ fontSize: '12px', fontWeight: '600', color: '#8B1538', margin: 0 }}>
                  Sistema de Gestión de Patrimonio Municipal
                </h2>
              </div>
              {escudoUrl ? (
                <img src={escudoUrl} alt="Escudo" style={{ width: '55px', height: '55px', objectFit: 'contain', flexShrink: 0 }} />
              ) : (
                <div style={{ width: '55px', height: '55px', border: '2px solid #8B1538', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#fef2f2', borderRadius: '4px', flexShrink: 0 }}>
                  <span style={{ fontSize: '8px', color: '#8B1538', fontWeight: 'bold' }}>ESCUDO</span>
                </div>
              )}
            </div>

            {/* Título del reporte */}
            <div style={{ marginBottom: '8px', textAlign: 'center' }}>
              <h3 style={{ fontSize: '14px', fontWeight: 'bold', color: '#0f2131', margin: 0, marginBottom: '3px' }}>
                Reporte de {typeLabels[inventoryType] || 'Inventario'}
              </h3>
              <p style={{ fontSize: '10px', color: '#64748b', margin: 0 }}>
                Generado el {today} · Página {indexPagina + 1} de {totalPaginas}
              </p>
            </div>

            {/* Información del documento - Campos adicionales */}
            {indexPagina === 0 && (
              <>
                <div style={{ marginBottom: '8px', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                  <div style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', backgroundColor: 'rgba(249, 250, 251, 0.9)' }}>
                    <p style={{ fontSize: '8px', color: '#6b7280', margin: 0, marginBottom: '2px', fontWeight: '600' }}>NOMBRE DEL RESGUARDANTE:</p>
                    <p style={{ fontSize: '10px', color: '#1f2937', margin: 0, fontWeight: 'bold' }}>{resguardo.nombreResguardante || '_______________________'}</p>
                  </div>
                  <div style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', backgroundColor: 'rgba(249, 250, 251, 0.9)' }}>
                    <p style={{ fontSize: '8px', color: '#6b7280', margin: 0, marginBottom: '2px', fontWeight: '600' }}>PUESTO DEL RESGUARDANTE:</p>
                    <p style={{ fontSize: '10px', color: '#1f2937', margin: 0, fontWeight: 'bold' }}>{resguardo.puestoResguardante || '_______________________'}</p>
                  </div>
                </div>

                <div style={{ marginBottom: '8px', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
                  <div style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', backgroundColor: 'rgba(249, 250, 251, 0.9)' }}>
                    <p style={{ fontSize: '8px', color: '#6b7280', margin: 0, marginBottom: '2px', fontWeight: '600' }}>ÁREA:</p>
                    <p style={{ fontSize: '10px', color: '#1f2937', margin: 0, fontWeight: 'bold' }}>{resguardo.area || '_______________________'}</p>
                  </div>
                  <div style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', backgroundColor: 'rgba(249, 250, 251, 0.9)' }}>
                    <p style={{ fontSize: '8px', color: '#6b7280', margin: 0, marginBottom: '2px', fontWeight: '600' }}>FECHA DE RESGUARDO:</p>
                    <p style={{ fontSize: '10px', color: '#1f2937', margin: 0, fontWeight: 'bold' }}>{resguardo.fechaResguardo || '_______________________'}</p>
                  </div>
                </div>

                {/* Información de factura (opcional) */}
                {incluirFactura && (factura.factura || factura.fechaFactura) && (
                  <div style={{ marginBottom: '8px', display: 'grid', gridTemplateColumns: factura.factura && factura.fechaFactura ? '1fr 1fr' : '1fr', gap: '8px' }}>
                    {factura.factura && (
                      <div style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', backgroundColor: 'rgba(249, 250, 251, 0.9)' }}>
                        <p style={{ fontSize: '8px', color: '#6b7280', margin: 0, marginBottom: '2px', fontWeight: '600' }}>FACTURA:</p>
                        <p style={{ fontSize: '10px', color: '#1f2937', margin: 0, fontWeight: 'bold' }}>{factura.factura || '_______________________'}</p>
                      </div>
                    )}
                    {factura.fechaFactura && (
                      <div style={{ padding: '6px 10px', border: '1px solid #d1d5db', borderRadius: '4px', backgroundColor: 'rgba(249, 250, 251, 0.9)' }}>
                        <p style={{ fontSize: '8px', color: '#6b7280', margin: 0, marginBottom: '2px', fontWeight: '600' }}>FECHA DE FACTURA:</p>
                        <p style={{ fontSize: '10px', color: '#1f2937', margin: 0, fontWeight: 'bold' }}>{factura.fechaFactura || '_______________________'}</p>
                      </div>
                    )}
                  </div>
                )}
              </>
            )}

            {/* Resumen de la página */}
            <div style={{ marginBottom: '8px', padding: '6px 10px', backgroundColor: 'rgba(254, 242, 242, 0.95)', border: '1.5px solid #8B1538', borderRadius: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontSize: '9px', color: '#7f1d1d', margin: 0 }}>
                    Registros en esta página: {registrosPagina.length}
                  </p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <p style={{ fontSize: '9px', color: '#7f1d1d', margin: 0 }}>
                    Total: {data.length} registros
                  </p>
                </div>
              </div>
            </div>

            {/* Tabla */}
            <div style={{ marginBottom: '10px' }}>
              <table style={{ 
                width: '100%', 
                borderCollapse: 'collapse', 
                fontSize: '7.5px',
                tableLayout: 'auto',
                backgroundColor: 'rgba(255, 255, 255, 0.95)'
              }}>
                <thead>
                  <tr style={{ backgroundColor: '#8B1538' }}>
                    <th style={{ 
                      padding: '5px 3px', 
                      textAlign: 'center', 
                      color: '#fff', 
                      fontWeight: 'bold', 
                      border: '1px solid #6b1229',
                      fontSize: '7.5px',
                      width: '30px'
                    }}>#</th>
                    {columns.map((col) => (
                      <th key={col.key} style={{ 
                        padding: '5px 3px', 
                        textAlign: 'left', 
                        color: '#fff', 
                        fontWeight: 'bold', 
                        border: '1px solid #6b1229',
                        fontSize: '7.5px',
                        whiteSpace: 'nowrap'
                      }}>
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {registrosPagina.map((item, idx) => {
                    const numeroGlobal = indexPagina * REGISTROS_POR_PAGINA + idx + 1;
                    return (
                      <tr key={idx} style={{ backgroundColor: idx % 2 === 0 ? 'rgba(248, 250, 252, 0.95)' : 'rgba(255, 255, 255, 0.95)' }}>
                        <td style={{ 
                          padding: '3px 2px', 
                          border: '1px solid #e2e8f0', 
                          color: '#64748b', 
                          textAlign: 'center',
                          fontSize: '7.5px',
                          verticalAlign: 'middle'
                        }}>{numeroGlobal}</td>
                        {columns.map((col) => (
                          <td key={col.key} style={{ 
                            padding: esColumnaImagen(col.key) ? '5px' : '3px 2px', 
                            border: '1px solid #e2e8f0', 
                            color: '#1e293b',
                            fontSize: '7.5px',
                            wordWrap: 'break-word',
                            lineHeight: '1.2',
                            maxWidth: esColumnaImagen(col.key) ? '120px' : '100px',
                            overflow: 'hidden',
                            verticalAlign: 'middle',
                            textAlign: esColumnaImagen(col.key) ? 'center' : 'left'
                          }}>
                            {esColumnaImagen(col.key) ? (
                              item[col.key] ? (
                                <img 
                                  src={item[col.key]} 
                                  alt={col.label} 
                                  style={{ 
                                    width: '100px', 
                                    height: '80px', 
                                    objectFit: 'cover',
                                    borderRadius: '4px',
                                    border: '1px solid #e2e8f0'
                                  }} 
                                />
                              ) : (
                                <span style={{ color: '#cbd5e1', fontSize: '8px' }}>Sin imagen</span>
                              )
                            ) : (
                              item[col.key] !== undefined && item[col.key] !== null ? String(item[col.key]) : '-'
                            )}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                  {/* Rellenar filas vacías si hay menos de 10 registros */}
                  {Array.from({ length: REGISTROS_POR_PAGINA - registrosPagina.length }).map((_, idx) => (
                    <tr key={`empty-${idx}`} style={{ backgroundColor: (registrosPagina.length + idx) % 2 === 0 ? 'rgba(248, 250, 252, 0.95)' : 'rgba(255, 255, 255, 0.95)' }}>
                      <td style={{ padding: '3px 2px', border: '1px solid #e2e8f0', textAlign: 'center', fontSize: '7.5px', color: '#cbd5e1' }}>-</td>
                      {columns.map((col) => (
                        <td key={col.key} style={{ padding: '3px 2px', border: '1px solid #e2e8f0', fontSize: '7.5px' }}>&nbsp;</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Manifiesto de responsabilidad */}
            {manifiesto && manifiesto.trim() !== '' && (
              <div style={{ marginBottom: '10px', padding: '8px 10px', backgroundColor: 'rgba(249, 250, 251, 0.95)', border: '1px solid #d1d5db', borderRadius: '4px' }}>
                <p style={{ fontSize: '8px', color: '#1f2937', margin: 0, textAlign: 'justify', lineHeight: '1.4' }}>
                  {manifiesto}
                </p>
              </div>
            )}

            {/* Sección de firmas */}
            <div style={{ marginTop: 'auto', paddingTop: '10px' }}>
              <div style={{ 
                display: 'grid', 
                gridTemplateColumns: `repeat(${Math.min(signatures.length, 5)}, 1fr)`, 
                gap: signatures.length <= 3 ? '20px' : '15px' 
              }}>
                {signatures.map((firma) => (
                  <div key={firma.id} style={{ textAlign: 'center' }}>
                    <div style={{ 
                      borderTop: '2px solid #0f2131', 
                      paddingTop: '5px', 
                      marginBottom: '3px', 
                      backgroundColor: 'rgba(255, 255, 255, 0.9)', 
                      paddingLeft: '8px', 
                      paddingRight: '8px' 
                    }}>
                      <p style={{ fontSize: '10px', fontWeight: 'bold', color: '#0f2131', margin: 0 }}>
                        {firma.nombre || '_______________________'}
                      </p>
                      <p style={{ fontSize: '8px', color: '#64748b', margin: 0, marginTop: '3px' }}>
                        {firma.cargo || 'Cargo'}
                      </p>
                    </div>
                    <p style={{ 
                      fontSize: '8px', 
                      color: '#94a3b8', 
                      margin: 0, 
                      marginTop: '4px', 
                      textTransform: 'uppercase', 
                      letterSpacing: '0.5px' 
                    }}>
                      {firma.etiqueta}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div style={{ marginTop: '8px', paddingTop: '6px', borderTop: '1px solid #e2e8f0', textAlign: 'center', backgroundColor: 'rgba(255, 255, 255, 0.9)' }}>
              <p style={{ fontSize: '8px', color: '#94a3b8', margin: 0 }}>
                Este documento fue generado electrónicamente por el Sistema de Gestión de Patrimonio Municipal
              </p>
              <p style={{ fontSize: '8px', color: '#cbd5e1', margin: 0, marginTop: '3px' }}>
                H. Ayuntamiento de Atotonilco de Tula, Hidalgo · {new Date().getFullYear()} · Página {indexPagina + 1}/{totalPaginas}
              </p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// ─── Componente principal del diálogo ─────────────────────────────────────────

export function InventoryPrintDialog({
  open,
  onClose,
  inventoryType,
  data,
  columns,
}: InventoryPrintDialogProps) {
  // Estado para columnas seleccionadas (todas por defecto)
  const [selectedColumns, setSelectedColumns] = useState<Set<string>>(
    () => new Set(columns.map(c => c.key))
  );
  
  const [signatures, setSignatures] = useState<Firma[]>([
    { id: '1', nombre: '', cargo: '', etiqueta: 'ELABORÓ' },
    { id: '2', nombre: '', cargo: '', etiqueta: 'REVISÓ' },
    { id: '3', nombre: '', cargo: '', etiqueta: 'AUTORIZÓ' },
  ]);

  // Funciones para manejar firmas dinámicas
  const agregarFirma = () => {
    const nuevaFirma: Firma = {
      id: Date.now().toString(),
      nombre: '',
      cargo: '',
      etiqueta: 'FIRMA',
    };
    setSignatures([...signatures, nuevaFirma]);
  };

  const eliminarFirma = (id: string) => {
    if (signatures.length <= 1) {
      toast.error('Debe haber al menos una firma');
      return;
    }
    setSignatures(signatures.filter(sig => sig.id !== id));
  };

  const actualizarFirma = (id: string, campo: keyof Firma, valor: string) => {
    setSignatures(signatures.map(sig => 
      sig.id === id ? { ...sig, [campo]: valor } : sig
    ));
  };

  // Obtener nombre del resguardante de los datos de la tabla
  const getNombreResguardante = () => {
    // Buscar en las columnas posibles nombres de resguardante
    const posiblesColumnas = [
      'NOMBRE DEL RESGUARDANTE',
      'resguardante',
      'RESGUARDANTE',
      'responsable',
      'RESPONSABLE',
      'encargado',
      'ENCARGADO'
    ];

    if (data.length > 0) {
      const primerRegistro = data[0];
      for (const col of posiblesColumnas) {
        if (primerRegistro[col]) {
          return String(primerRegistro[col]);
        }
      }
    }
    
    // Si no encuentra, intentar extraer del usuario actual
    const userStr = sessionStorage.getItem('user');
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        return user.nombre || '';
      } catch {
        return '';
      }
    }
    return '';
  };

  const [resguardo, setResguardo] = useState<ResguardoInfo>({
    nombreResguardante: getNombreResguardante(),
    puestoResguardante: '',
    area: '',
    fechaResguardo: new Date().toISOString().split('T')[0], // Fecha actual por defecto
  });

  const [factura, setFactura] = useState<FacturaInfo>({
    factura: '',
    fechaFactura: '',
  });

  const [manifiesto, setManifiesto] = useState<string>(
    'MANIFIESTO EXPRESAMENTE QUE RECIBO DE CONFORMIDAD EL BIEN ANTES MENCIONADO Y A PARTIR DE LA FECHA DE HOY ME HAGO RESPONSABLE DE DARLE EL USO ADECUADO, MANTENERLO EN BUENAS CONDICIONES. ASÍ COMO DAR AVISO OPORTUNO Y FORMAL DE CUALQUIER TRASPASO DE ÁREA O BAJA DEL BIEN RECIBIDO.'
  );

  const [showPreview, setShowPreview] = useState(false);
  const [escudoUrl, setEscudoUrl] = useState<string>('');
  const [membretadaUrl, setMembretadaUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const printRef = useRef<HTMLDivElement>(null);

  // Estados para manejar imágenes del bien
  const [incluirImagenBien, setIncluirImagenBien] = useState(false);
  const [imagenesMap, setImagenesMap] = useState<Map<string, string>>(new Map());
  const [loadingImagenes, setLoadingImagenes] = useState(false);

  // Estado para controlar si se incluye información de factura
  const [incluirFactura, setIncluirFactura] = useState(false);

  // Función para obtener la primera imagen de un bien
  const fetchImagenBien = async (noResguardo: string): Promise<string | null> => {
    try {
      const token = sessionStorage.getItem('access_token');
      
      const response = await fetch(
        `${GATEWAY_URL}/api/upload/images/${encodeURIComponent(noResguardo)}`,
        {
          headers: {
            'Content-Type': 'application/json',
            ...(token && { 'Authorization': `Bearer ${token}` }),
          },
        }
      );

      if (response.ok) {
        const data = await response.json();
        if (data.imagenes && data.imagenes.length > 0) {
          const firstImage = data.imagenes[0];
          // Construir URL completa
          const imageUrl = firstImage.url.startsWith('http') 
            ? firstImage.url 
            : `${GATEWAY_URL}${firstImage.url.startsWith('/') ? '' : '/'}${firstImage.url}`;
          return imageUrl;
        }
      }
      return null;
    } catch (error) {
      return null;
    }
  };

  // Función para cargar todas las imágenes de los bienes
  const cargarImagenesBienes = async () => {
    setLoadingImagenes(true);
    const newMap = new Map<string, string>();

    // Encontrar la columna que contiene el número de resguardo
    const posiblesColumnasResguardo = [
      'NO. DE RESGUARDO',
      'NO RESGUARDO',
      'noResguardo',
      'numero_resguardo',
      'numeroResguardo',
      'NUMERO DE RESGUARDO',
      'N° RESGUARDO'
    ];

    let columnaResguardo: string | null = null;
    for (const col of posiblesColumnasResguardo) {
      if (data.length > 0 && data[0][col] !== undefined) {
        columnaResguardo = col;
        break;
      }
    }

    if (!columnaResguardo) {
      toast.error('No se encontró la columna de número de resguardo');
      setLoadingImagenes(false);
      return;
    }

    // Cargar imágenes para cada registro
    const promises = data.map(async (item) => {
      const noResguardo = item[columnaResguardo!];
      if (noResguardo) {
        const imageUrl = await fetchImagenBien(String(noResguardo));
        if (imageUrl) {
          newMap.set(String(noResguardo), imageUrl);
        }
      }
    });

    await Promise.all(promises);
    setImagenesMap(newMap);
    setLoadingImagenes(false);
    
    const cantidadImagenes = newMap.size;
    if (cantidadImagenes > 0) {
      toast.success(`${cantidadImagenes} imagen${cantidadImagenes !== 1 ? 'es' : ''} cargada${cantidadImagenes !== 1 ? 's' : ''}`);
    } else {
      toast.info('No se encontraron imágenes para los bienes seleccionados');
    }
  };

  // Efecto para cargar imágenes cuando se activa la opción
  useEffect(() => {
    if (incluirImagenBien && imagenesMap.size === 0) {
      cargarImagenesBienes();
    }
  }, [incluirImagenBien]);

  // Efecto para activar automáticamente la columna "imagenBien" cuando se carguen las imágenes
  useEffect(() => {
    if (incluirImagenBien && imagenesMap.size > 0) {
      // Activar la columna imagenBien en las seleccionadas
      setSelectedColumns(prev => {
        const newSet = new Set(prev);
        newSet.add('imagenBien');
        return newSet;
      });
    }
  }, [incluirImagenBien, imagenesMap]);

  // Método alternativo de impresión sin react-to-print
  const handlePrintAlternative = () => {
    if (!printRef.current) return;
    
    // Crear una ventana temporal para imprimir
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      toast.error('Por favor permite ventanas emergentes para imprimir');
      return;
    }

    const printContent = printRef.current.innerHTML;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Inventario ${inventoryType} - ${new Date().toLocaleDateString()}</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            
            @page {
              size: landscape;
              margin: 10mm;
            }
            
            @media print {
              @page {
                size: A4 landscape;
                margin: 10mm;
              }
              
              html, body {
                width: 297mm;
                height: 210mm;
              }
              
              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
                color-adjust: exact;
              }
            }
            
            body {
              margin: 0;
              padding: 0;
              width: 100%;
              height: 100%;
            }
          </style>
        </head>
        <body>
          ${printContent}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    
    // Esperar a que cargue y luego imprimir
    printWindow.onload = () => {
      printWindow.focus();
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
        toast.success(`Documento con ${data.length} registros enviado a impresora`);
      }, 250);
    };
  };

  // Configurar react-to-print
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${inventoryType.toUpperCase()}_${new Date().toLocaleDateString('es-MX')}`,
    onBeforePrint: () => {
      return Promise.resolve();
    },
  });

  // Preparar columnas y datos con imagen del bien si está activado
  const columnasConImagen = useMemo(() => {
    if (!incluirImagenBien || imagenesMap.size === 0) {
      return columns;
    }
    
    // Verificar si ya existe una columna de imagen
    const yaExisteImagenBien = columns.some(col => col.key === 'imagenBien');
    if (yaExisteImagenBien) {
      return columns;
    }
    
    // Agregar columna de imagen del bien
    return [...columns, { key: 'imagenBien', label: 'IMAGEN DEL BIEN' }];
  }, [columns, incluirImagenBien, imagenesMap]);

  const datosConImagen = useMemo(() => {
    if (!incluirImagenBien || imagenesMap.size === 0) {
      return data;
    }

    // Encontrar la columna que contiene el número de resguardo
    const posiblesColumnasResguardo = [
      'NO. DE RESGUARDO',
      'NO RESGUARDO',
      'noResguardo',
      'numero_resguardo',
      'numeroResguardo',
      'NUMERO DE RESGUARDO',
      'N° RESGUARDO'
    ];

    let columnaResguardo: string | null = null;
    for (const col of posiblesColumnasResguardo) {
      if (data.length > 0 && data[0][col] !== undefined) {
        columnaResguardo = col;
        break;
      }
    }

    if (!columnaResguardo) {
      return data;
    }

    // Agregar URL de imagen a cada registro
    return data.map(item => {
      const noResguardo = item[columnaResguardo!];
      const imagenUrl = imagenesMap.get(String(noResguardo)) || null;
      
      return {
        ...item,
        imagenBien: imagenUrl
      };
    });
  }, [data, incluirImagenBien, imagenesMap]);

  // Filtrar columnas seleccionadas (usar las columnas con imagen si corresponde)
  const filteredColumns = useMemo(() => {
    return columnasConImagen.filter(col => selectedColumns.has(col.key));
  }, [columnasConImagen, selectedColumns]);

  // Toggle columna
  const toggleColumn = (key: string) => {
    const newSelected = new Set(selectedColumns);
    if (newSelected.has(key)) {
      newSelected.delete(key);
    } else {
      newSelected.add(key);
    }
    setSelectedColumns(newSelected);
  };

  // Seleccionar/Deseleccionar todas
  const toggleAll = () => {
    if (selectedColumns.size === columns.length) {
      setSelectedColumns(new Set());
    } else {
      setSelectedColumns(new Set(columns.map(c => c.key)));
    }
  };

  if (!open) return null;

  return (
    <>
      {/* Overlay */}
      <div className="fixed inset-0 z-[60] bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Dialog */}
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 pointer-events-none">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl shadow-2xl w-full max-w-7xl max-h-[95vh] flex flex-col pointer-events-auto"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-100 flex-shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center">
                <Printer className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Configurar Impresión</h2>
                <p className="text-sm text-gray-500">
                  {data.length} registro{data.length !== 1 ? 's' : ''} seleccionado{data.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
            >
              <X className="w-4 h-4 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-hidden flex">
            {/* Panel izquierdo - Configuración */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 border-r border-gray-100">
              {/* Selección de columnas */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-cyan-600" />
                    <h3 className="text-sm font-semibold text-gray-900">Columnas a incluir</h3>
                  </div>
                  <button
                    onClick={toggleAll}
                    className="text-xs text-cyan-600 hover:text-cyan-700 font-medium"
                  >
                    {selectedColumns.size === columns.length ? 'Deseleccionar todas' : 'Seleccionar todas'}
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto p-3 bg-gray-50 rounded-lg border border-gray-200">
                  {columns.map((col) => (
                    <label
                      key={col.key}
                      className="flex items-center gap-2 p-2 hover:bg-white rounded cursor-pointer transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={selectedColumns.has(col.key)}
                        onChange={() => toggleColumn(col.key)}
                        className="w-4 h-4 text-cyan-600 rounded focus:ring-2 focus:ring-cyan-500"
                      />
                      <span className="text-sm text-gray-700">{col.label}</span>
                    </label>
                  ))}
                </div>

                <p className="text-xs text-gray-500">
                  {selectedColumns.size} de {columns.length} columnas seleccionadas
                </p>
              </div>

              {/* Información de resguardo */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-600" />
                  <h3 className="text-sm font-semibold text-gray-900">Información de resguardo</h3>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  {/* Nombre del Resguardante */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-gray-600">Nombre del resguardante</label>
                    <input
                      type="text"
                      placeholder="Nombre completo del resguardante"
                      value={resguardo.nombreResguardante}
                      onChange={(e) =>
                        setResguardo({
                          ...resguardo,
                          nombreResguardante: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                    />
                  </div>

                  {/* Puesto del Resguardante */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-gray-600">Puesto del resguardante</label>
                    <input
                      type="text"
                      placeholder="Puesto o cargo"
                      value={resguardo.puestoResguardante}
                      onChange={(e) =>
                        setResguardo({
                          ...resguardo,
                          puestoResguardante: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                    />
                  </div>

                  {/* Área */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-gray-600">Área</label>
                    <input
                      type="text"
                      placeholder="Área o departamento"
                      value={resguardo.area}
                      onChange={(e) =>
                        setResguardo({
                          ...resguardo,
                          area: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                    />
                  </div>

                  {/* Fecha de Resguardo */}
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-gray-600">Fecha de resguardo</label>
                    <div className="relative">
                      <input
                        type="date"
                        value={resguardo.fechaResguardo}
                        onChange={(e) =>
                          setResguardo({
                            ...resguardo,
                            fechaResguardo: e.target.value,
                          })
                        }
                        className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm cursor-pointer"
                        style={{ colorScheme: 'light' }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Información de factura (Opcional con Toggle) */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-cyan-600" />
                  <h3 className="text-sm font-semibold text-gray-900">Información de factura (Opcional)</h3>
                </div>

                <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50 border border-purple-200 rounded-lg">
                  <label className="flex items-center justify-between cursor-pointer">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Agregar información de factura</p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Incluye número y fecha de factura en el documento
                      </p>
                    </div>
                    <div className="relative ml-4">
                      <input
                        type="checkbox"
                        checked={incluirFactura}
                        onChange={(e) => setIncluirFactura(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-purple-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                    </div>
                  </label>

                  {incluirFactura && (
                    <div className="mt-4 grid grid-cols-1 gap-4 pt-4 border-t border-purple-200">
                      {/* Número de Factura */}
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-gray-600">Número de factura o documento</label>
                        <input
                          type="text"
                          placeholder="Ej: FAC-2024-001 o N/A"
                          value={factura.factura}
                          onChange={(e) =>
                            setFactura({
                              ...factura,
                              factura: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none text-sm bg-white"
                        />
                      </div>

                      {/* Fecha de Factura */}
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-gray-600">Fecha de la factura</label>
                        <input
                          type="date"
                          value={factura.fechaFactura}
                          onChange={(e) =>
                            setFactura({
                              ...factura,
                              fechaFactura: e.target.value,
                            })
                          }
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent outline-none text-sm cursor-pointer bg-white"
                          style={{ colorScheme: 'light' }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Mensaje del manifiesto */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-cyan-600" />
                  <h3 className="text-sm font-semibold text-gray-900">Manifiesto de responsabilidad</h3>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-gray-600">Texto del manifiesto</label>
                  <textarea
                    placeholder="MANIFIESTO EXPRESAMENTE QUE RECIBO DE CONFORMIDAD EL BIEN ANTES MENCIONADO Y A PARTIR DE LA FECHA DE HOY ME HAGO RESPONSABLE DE DARLE EL USO ADECUADO, MANTENERLO EN BUENAS CONDICIONES. ASÍ COMO DAR AVISO OPORTUNO Y FORMAL DE CUALQUIER TRASPASO DE ÁREA O BAJA DEL BIEN RECIBIDO."
                    value={manifiesto}
                    onChange={(e) => setManifiesto(e.target.value)}
                    rows={4}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm resize-none"
                  />
                  <p className="text-xs text-gray-500">Este texto aparecerá entre la tabla y las firmas</p>
                </div>
              </div>

              {/* Incluir imágenes del bien */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-cyan-600" />
                  <h3 className="text-sm font-semibold text-gray-900">Imagen del bien (Opcional)</h3>
                </div>

                <div className="p-4 bg-gradient-to-br from-cyan-50 to-blue-50 border border-cyan-200 rounded-lg">
                  <label className="flex items-center justify-between cursor-pointer">
                    <div className="flex-1">
                      <p className="text-sm font-medium text-gray-900">Incluir imagen del bien</p>
                      <p className="text-xs text-gray-600 mt-0.5">
                        Agrega automáticamente la primera imagen de cada bien al formato
                      </p>
                    </div>
                    <div className="relative ml-4">
                      <input
                        type="checkbox"
                        checked={incluirImagenBien}
                        onChange={(e) => setIncluirImagenBien(e.target.checked)}
                        className="sr-only peer"
                      />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-cyan-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-cyan-600"></div>
                    </div>
                  </label>

                  {loadingImagenes && (
                    <div className="mt-3 flex items-center gap-2 text-xs text-cyan-700">
                      <div className="w-4 h-4 border-2 border-cyan-600 border-t-transparent rounded-full animate-spin" />
                      <span>Cargando imágenes...</span>
                    </div>
                  )}

                  {incluirImagenBien && imagenesMap.size > 0 && (
                    <div className="mt-3 p-2 bg-white rounded border border-cyan-200">
                      <p className="text-xs text-green-700 font-medium">
                        ✓ {imagenesMap.size} imagen{imagenesMap.size !== 1 ? 'es' : ''} cargada{imagenesMap.size !== 1 ? 's' : ''}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Configuración de firmas dinámicas */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Users className="w-4 h-4 text-cyan-600" />
                  <h3 className="text-sm font-semibold text-gray-900">Firmas del documento</h3>
                  <button
                    onClick={agregarFirma}
                    className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-cyan-600 bg-cyan-50 hover:bg-cyan-100 rounded-lg transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Agregar firma
                  </button>
                </div>

                <div className="space-y-4">
                  {signatures.map((firma, index) => (
                    <div key={firma.id} className="relative p-4 bg-gray-50 border border-gray-200 rounded-lg space-y-3">
                      {/* Botón eliminar */}
                      {signatures.length > 1 && (
                        <button
                          onClick={() => eliminarFirma(firma.id)}
                          className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Eliminar firma"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}

                      {/* Etiqueta */}
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-gray-600">
                          Etiqueta de la firma #{index + 1}
                        </label>
                        <input
                          type="text"
                          placeholder="Ej: ELABORÓ, REVISÓ, AUTORIZÓ"
                          value={firma.etiqueta}
                          onChange={(e) => actualizarFirma(firma.id, 'etiqueta', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                        />
                      </div>

                      {/* Nombre */}
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-gray-600">Nombre completo</label>
                        <input
                          type="text"
                          placeholder="Nombre de quien firma"
                          value={firma.nombre}
                          onChange={(e) => actualizarFirma(firma.id, 'nombre', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                        />
                      </div>

                      {/* Cargo */}
                      <div className="space-y-2">
                        <label className="block text-xs font-medium text-gray-600">Cargo</label>
                        <input
                          type="text"
                          placeholder="Cargo o puesto"
                          value={firma.cargo}
                          onChange={(e) => actualizarFirma(firma.id, 'cargo', e.target.value)}
                          className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <p className="text-xs text-gray-500">
                  {signatures.length} firma{signatures.length !== 1 ? 's' : ''} configurada{signatures.length !== 1 ? 's' : ''}
                </p>
              </div>

              {/* Cargar escudo */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-cyan-600" />
                  <h3 className="text-sm font-semibold text-gray-900">Cargar escudo</h3>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-gray-600">Escudo</label>
                    <input
                      type="file"
                      accept="image/*"
                      ref={fileInputRef}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setEscudoUrl(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                    />
                  </div>
                </div>
              </div>

              {/* Cargar membretada */}
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-cyan-600" />
                  <h3 className="text-sm font-semibold text-gray-900">Cargar membretada</h3>
                </div>

                <div className="grid grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-gray-600">Membretada</label>
                    <input
                      type="file"
                      accept="image/*"
                      ref={fileInputRef}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onloadend = () => {
                            setMembretadaUrl(reader.result as string);
                          };
                          reader.readAsDataURL(file);
                        }
                      }}
                      className="w-full px-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Panel derecho - Vista previa */}
            <div className="w-1/2 overflow-y-auto p-6 bg-gray-50">
              <div className="flex items-center gap-2 mb-4">
                <Eye className="w-4 h-4 text-cyan-600" />
                <h3 className="text-sm font-semibold text-gray-900">Vista previa</h3>
              </div>

              {selectedColumns.size === 0 ? (
                <div className="flex items-center justify-center h-64 text-gray-400 text-sm">
                  Selecciona al menos una columna
                </div>
              ) : (
                <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-auto" style={{ maxHeight: '70vh' }}>
                  <div style={{ transform: 'scale(0.5)', transformOrigin: 'top left', width: '200%' }}>
                    <PrintableInventory
                      inventoryType={inventoryType}
                      data={datosConImagen.slice(0, 10)} // Primeros 10 registros con imágenes para preview
                      columns={filteredColumns}
                      signatures={signatures}
                      resguardo={resguardo}
                      factura={factura}
                      manifiesto={manifiesto}
                      escudoUrl={escudoUrl}
                      membretadaUrl={membretadaUrl}
                      incluirFactura={incluirFactura}
                    />
                  </div>
                  {data.length > 10 && (
                    <div className="text-center text-xs text-gray-400 py-2 border-t border-gray-200">
                      Mostrando 10 de {data.length} registros en vista previa
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Footer con botones */}
          <div className="flex gap-3 p-6 border-t border-gray-100 flex-shrink-0">
            <button
              onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-50 transition-colors text-sm font-medium"
            >
              Cancelar
            </button>
            <button
              onClick={() => {
                if (selectedColumns.size === 0) {
                  toast.error('Selecciona al menos una columna');
                  return;
                }
                handlePrintAlternative();
              }}
              disabled={selectedColumns.size === 0}
              className="flex-1 py-2.5 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-xl hover:from-cyan-600 hover:to-cyan-700 transition-all text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Printer className="w-4 h-4" />
              Imprimir {data.length} registro{data.length !== 1 ? 's' : ''}
            </button>
          </div>
        </motion.div>
      </div>

      {/* Contenido oculto para impresión */}
      <div style={{ display: 'none' }}>
        <div ref={printRef}>
          <PrintableInventory
            inventoryType={inventoryType}
            data={datosConImagen}
            columns={filteredColumns}
            signatures={signatures}
            resguardo={resguardo}
            factura={factura}
            manifiesto={manifiesto}
            escudoUrl={escudoUrl}
            membretadaUrl={membretadaUrl}
            incluirFactura={incluirFactura}
          />
        </div>
      </div>
    </>
  );
}