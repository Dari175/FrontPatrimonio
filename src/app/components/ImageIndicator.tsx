import { useState, useEffect, useRef } from 'react';
import { Image as ImageIcon, Eye, X } from 'lucide-react';
import { imageCacheManager } from '../utils/imageCache';

interface ImageData {
  _id: string;
  noResguardo: string;
  filename: string;
  url: string;
  uploadedAt: string;
}

interface ImageIndicatorProps {
  noResguardo: string;
}

const GATEWAY_URL = 'https://patrimonio-gateway.onrender.com';

export function ImageIndicator({ noResguardo }: ImageIndicatorProps) {
  const [loading, setLoading] = useState(false);
  const [imageCount, setImageCount] = useState<number | null>(null);
  const [images, setImages] = useState<ImageData[]>([]);
  const [showModal, setShowModal] = useState(false);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const elementRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);

  // Intersection Observer para cargar solo cuando sea visible
  useEffect(() => {
    if (!elementRef.current) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setIsVisible(true);
          }
        });
      },
      { rootMargin: '50px' } // Cargar un poco antes de ser visible
    );

    observerRef.current.observe(elementRef.current);

    return () => {
      if (observerRef.current) {
        observerRef.current.disconnect();
      }
    };
  }, []);

  useEffect(() => {
    if (!noResguardo || !isVisible) return;

    const fetchImages = async () => {
      // Verificar caché
      const cached = imageCacheManager.get(noResguardo);

      if (cached) {
        setImageCount(cached.count);
        setImages(cached.images);
        return;
      }

      // Verificar si ya hay una petición pendiente para este resguardo
      const pendingRequest = imageCacheManager.getPendingRequest(noResguardo);
      if (pendingRequest) {
        const result = await pendingRequest;
        setImageCount(result.count);
        setImages(result.images);
        return;
      }

      setLoading(true);

      // Crear una nueva promesa para esta petición
      const requestPromise = (async () => {
        try {
          const token = sessionStorage.getItem('access_token');

          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 segundos

          const response = await fetch(
            `${GATEWAY_URL}/api/upload/images/${encodeURIComponent(noResguardo)}`,
            {
              headers: {
                'Content-Type': 'application/json',
                ...(token && { 'Authorization': `Bearer ${token}` }),
              },
              signal: controller.signal,
            }
          );

          clearTimeout(timeoutId);

          if (response.ok) {
            const data = await response.json();
            const result = {
              count: data.total || 0,
              images: data.imagenes || [],
            };

            // Guardar en caché
            imageCacheManager.set(noResguardo, result);

            return result;
          } else {
            return { count: 0, images: [] };
          }
        } catch (error) {
          return { count: 0, images: [] };
        } finally {
          imageCacheManager.deletePendingRequest(noResguardo);
        }
      })();

      imageCacheManager.setPendingRequest(noResguardo, requestPromise);

      const result = await requestPromise;
      setImageCount(result.count);
      setImages(result.images);
      setLoading(false);
    };

    fetchImages();
  }, [noResguardo, isVisible]);

  if (loading) {
    return (
      <div ref={elementRef} className="flex items-center justify-center">
        <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (imageCount === null || imageCount === 0) {
    return (
      <div ref={elementRef} className="flex items-center justify-center">
        <div className="p-1.5 rounded-md bg-gray-100">
          <ImageIcon className="w-4 h-4 text-gray-400" />
        </div>
      </div>
    );
  }

  return (
    <div ref={elementRef}>
      <button
        onClick={() => setShowModal(true)}
        className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-md hover:from-cyan-600 hover:to-cyan-700 transition-all shadow-sm hover:shadow text-xs font-semibold"
        title={`Ver ${imageCount} ${imageCount === 1 ? 'imagen' : 'imágenes'}`}
      >
        <ImageIcon className="w-4 h-4" />
        <span>{imageCount}</span>
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">
                  Imágenes - {noResguardo}
                </h3>
                <p className="text-sm text-gray-500 mt-0.5">
                  {imageCount} {imageCount === 1 ? 'imagen' : 'imágenes'}
                </p>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            {/* Image Grid */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {images.filter(img => img && img.url).map((img) => {
                  // Construir URL completa si es relativa
                  let imageUrl = img.url;

                  // Si la URL no empieza con http/https, construir URL completa
                  if (!imageUrl.startsWith('http://') && !imageUrl.startsWith('https://')) {
                    // Asegurar que hay una barra inicial
                    if (!imageUrl.startsWith('/')) {
                      imageUrl = '/' + imageUrl;
                    }
                    imageUrl = `${GATEWAY_URL}${imageUrl}`;
                  }

                  // Obtener filename: intentar desde img.filename, si no desde public_id, si no desde url
                  let filename = img.filename;
                  if (!filename && (img as any).public_id) {
                    // Extraer el nombre del archivo desde public_id (ej: "bienes/bienes_control/1015_ATTO" -> "1015_ATTO")
                    const parts = (img as any).public_id.split('/');
                    filename = parts[parts.length - 1];
                  }
                  if (!filename && img.url) {
                    // Extraer desde URL como último recurso
                    const urlParts = img.url.split('/');
                    filename = urlParts[urlParts.length - 1].split('.')[0];
                  }
                  filename = filename || 'Sin nombre';

                  // Obtener fecha: intentar uploadedAt, si no createdAt
                  const dateString = img.uploadedAt || (img as any).createdAt;
                  const dateDisplay = dateString
                    ? new Date(dateString).toLocaleDateString('es-MX', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                      })
                    : 'Fecha desconocida';

                  return (
                    <div
                      key={img._id}
                      className="group relative bg-gray-50 rounded-xl overflow-hidden border border-gray-200 hover:border-cyan-400 transition-all"
                    >
                      {/* Image */}
                      <div className="aspect-square bg-gray-100 flex items-center justify-center overflow-hidden">
                        <img
                          src={imageUrl}
                          alt={filename}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.onerror = null;
                            const displayName = filename.length > 20 ? filename.substring(0, 20) : filename;
                            target.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="200" height="200"%3E%3Crect fill="%23fee" width="200" height="200"/%3E%3Ctext x="50%25" y="45%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="12" fill="%23c00"%3EError al cargar%3C/text%3E%3Ctext x="50%25" y="60%25" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="10" fill="%23888"%3E' + encodeURIComponent(displayName) + '%3C/text%3E%3C/svg%3E';
                          }}
                        />
                      </div>

                      {/* Info */}
                      <div className="p-3 bg-white">
                        <p className="text-xs font-medium text-gray-700 truncate">
                          {filename}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          {dateDisplay}
                        </p>
                      </div>

                      {/* View Button Overlay */}
                      <a
                        href={imageUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="absolute inset-0 bg-black/0 hover:bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all"
                      >
                        <div className="bg-white rounded-full p-2.5 transform scale-75 group-hover:scale-100 transition-transform">
                          <Eye className="w-5 h-5 text-cyan-600" />
                        </div>
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}