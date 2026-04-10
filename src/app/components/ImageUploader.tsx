import { useState, useRef, useCallback } from 'react';
import { Upload, X, CheckCircle2, AlertCircle, Loader2, Image as ImageIcon, FolderOpen } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { toast } from 'sonner';

// ─── Tipos ────────────────────────────────────────────────────────────────────

interface UploadResult {
  success: boolean;
  filename: string;
  url?: string;
  cloudinaryId?: string;
  error?: string;
}

interface BatchUploadResponse {
  total: number;
  uploaded: number;
  failed: number;
  results: any[];
}

interface SingleUploadResponse {
  ok: boolean;
  url?: string;
  cloudinaryId?: string;
  message?: string;
}

// ─── Constantes ───────────────────────────────────────────────────────────────

const GATEWAY_URL = 'https://patrimonio-gateway.onrender.com';
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

// ─── Componente Principal ─────────────────────────────────────────────────────

export default function ImageUploader() {
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [results, setResults] = useState<UploadResult[]>([]);
  const [showResults, setShowResults] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  // ─── Validación de archivos ───────────────────────────────────────────────

  const validateFile = (file: File): string | null => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return `${file.name}: Tipo de archivo no permitido. Solo se aceptan imágenes JPG, PNG o WebP.`;
    }
    if (file.size > MAX_FILE_SIZE) {
      return `${file.name}: El archivo es muy grande (máx. 10MB).`;
    }
    return null;
  };

  // ─── Manejo de selección de archivos ──────────────────────────────────────

  const handleFileSelect = useCallback((selectedFiles: FileList | null) => {
    if (!selectedFiles || selectedFiles.length === 0) return;

    const filesArray = Array.from(selectedFiles);
    const validFiles: File[] = [];
    const errors: string[] = [];

    filesArray.forEach((file) => {
      const error = validateFile(file);
      if (error) {
        errors.push(error);
      } else {
        validFiles.push(file);
      }
    });

    if (errors.length > 0) {
      errors.forEach((err) => toast.error(err, { duration: 4000 }));
    }

    if (validFiles.length > 0) {
      setFiles((prev) => [...prev, ...validFiles]);
      toast.success(`${validFiles.length} archivo(s) añadido(s)`);
    }
  }, []);

  const handleRemoveFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const handleClearAll = () => {
    setFiles([]);
    setResults([]);
    setShowResults(false);
  };

  // ─── Subida individual ─────────────────────────────────────────────────────

  const uploadSingle = async (file: File): Promise<UploadResult> => {
    const formData = new FormData();
    formData.append('image', file);

    try {
      const token = sessionStorage.getItem('access_token');
      const headers: Record<string, string> = {};

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Sin timeout - esperará indefinidamente hasta que el servidor responda
      const response = await fetch(`${GATEWAY_URL}/api/upload/single`, {
        method: 'POST',
        headers,
        body: formData,
        keepalive: true, // Mantener conexión viva
      });

      let data: SingleUploadResponse;

      try {
        data = await response.json();
      } catch (parseError) {
        console.error('Error parseando respuesta del servidor:', parseError);
        return {
          success: false,
          filename: file.name,
          error: `Error del servidor (${response.status}): No se pudo procesar la respuesta`,
        };
      }

      // Log para debug cuando hay error
      if (!response.ok || !data.ok) {
        console.error('Error del servidor:', {
          status: response.status,
          statusText: response.statusText,
          data,
        });
      }

      if (data.ok && data.url) {
        return {
          success: true,
          filename: file.name,
          url: data.url,
          cloudinaryId: data.cloudinaryId,
        };
      } else {
        return {
          success: false,
          filename: file.name,
          error: data.message || `Error del servidor (${response.status})`,
        };
      }
    } catch (error) {
      console.error('Error en uploadSingle:', error);
      return {
        success: false,
        filename: file.name,
        error: error instanceof Error
          ? `Error de red: ${error.message}. El servidor puede estar procesando, intenta esperar un momento.`
          : 'Error de conexión con el servidor',
      };
    }
  };

  // ─── Subida múltiple (batch) ───────────────────────────────────────────────

  const uploadBatch = async (filesToUpload: File[]): Promise<UploadResult[]> => {
    const formData = new FormData();
    filesToUpload.forEach((file) => {
      formData.append('images', file);
    });

    try {
      const token = sessionStorage.getItem('access_token');
      const headers: Record<string, string> = {};

      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      // Sin timeout - esperará indefinidamente hasta que el servidor responda
      const response = await fetch(`${GATEWAY_URL}/api/upload/batch`, {
        method: 'POST',
        headers,
        body: formData,
        keepalive: true, // Mantener conexión viva
      });

      let data: any;

      try {
        data = await response.json();
      } catch (parseError) {
        console.error('Error parseando respuesta del servidor (batch):', parseError);
        return filesToUpload.map((file) => ({
          success: false,
          filename: file.name,
          error: `Error del servidor (${response.status}): No se pudo procesar la respuesta`,
        }));
      }

      // Log para debug cuando hay error
      if (!response.ok) {
        console.error('Error del servidor (batch):', {
          status: response.status,
          statusText: response.statusText,
          data,
        });
      }

      return data.results.map((r: any) => ({
        success: r.success,
        filename: r.filename,
        url: r.cloudinary?.secure_url,
        cloudinaryId: r.cloudinary?.public_id,
        error: r.error
      }));

    } catch (error) {
      console.error('Error en uploadBatch:', error);
      return filesToUpload.map((file) => ({
        success: false,
        filename: file.name,
        error: error instanceof Error
          ? `Error de red: ${error.message}. El servidor puede estar procesando, intenta esperar un momento.`
          : 'Error de conexión con el servidor',
      }));
    }
  };

  // ─── Proceso de subida ─────────────────────────────────────────────────────

  const handleUpload = async () => {
    if (files.length === 0) {
      toast.error('Selecciona al menos una imagen');
      return;
    }

    setUploading(true);
    setProgress(0);
    setResults([]);
    setShowResults(true);

    try {
      let uploadResults: UploadResult[];

      if (files.length === 1) {
        // Subida individual
        toast.info('Subiendo imagen al servidor...', {
          description: 'Esto puede tomar varios minutos. Por favor espera sin cerrar la ventana.',
          duration: 10000,
        });
        setProgress(50);
        uploadResults = [await uploadSingle(files[0])];
        setProgress(100);
      } else {
        // Subida batch
        toast.info(`Subiendo ${files.length} imágenes al servidor...`, {
          description: 'Esto puede tomar varios minutos dependiendo del tamaño de las imágenes. Por favor espera.',
          duration: 10000,
        });
        setProgress(30);
        uploadResults = await uploadBatch(files);
        setProgress(100);
      }

      setResults(uploadResults);

      // Resumen
      const successful = uploadResults.filter((r) => r.success).length;
      const failed = uploadResults.filter((r) => !r.success).length;

      if (failed === 0) {
        toast.success(`✅ ${successful} imagen(es) subida(s) correctamente`);
      } else if (successful === 0) {
        toast.error(`❌ Error al subir las ${failed} imagen(es)`);
      } else {
        toast.warning(
          `⚠️ ${successful} exitosas, ${failed} fallidas`,
          { duration: 5000 }
        );
      }

      // Limpiar selección después de subir
      if (successful > 0) {
        setFiles([]);
      }
    } catch (error) {
      toast.error('Error inesperado durante la subida');
    } finally {
      setUploading(false);
    }
  };

  // ─── Formateo de tamaño ────────────────────────────────────────────────────

  const formatSize = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`;
  };

  // ─── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900 mb-1">
          Subida de Imágenes a Cloudinary
        </h3>
        <p className="text-sm text-gray-500 mb-2">
          Sube imágenes individuales, múltiples o carpetas completas al servidor
        </p>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
          <p className="text-xs text-amber-800">
            ⏱️ <strong>Nota importante:</strong> La subida puede tomar varios minutos dependiendo del tamaño y cantidad de imágenes.
            Por favor no cierres esta ventana ni navegues a otra página mientras se procesan las imágenes.
          </p>
        </div>
      </div>

      {/* Zona de carga */}
      <div className="border-2 border-dashed border-gray-300 rounded-xl p-8 text-center hover:border-cyan-400 transition-colors bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-cyan-100 rounded-full flex items-center justify-center">
            <Upload className="w-8 h-8 text-cyan-600" />
          </div>

          <div>
            <p className="text-base font-medium text-gray-700 mb-1">
              Arrastra archivos aquí o selecciona
            </p>
            <p className="text-xs text-gray-500">
              JPG, PNG o WebP · Máx. 10MB por archivo · Hasta 200 archivos
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-2 px-4 py-2.5 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
            >
              <ImageIcon className="w-4 h-4" />
              Seleccionar archivos
            </button>

            <button
              onClick={() => folderInputRef.current?.click()}
              disabled={uploading}
              className="flex items-center gap-2 px-4 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm font-medium"
            >
              <FolderOpen className="w-4 h-4" />
              Seleccionar carpeta
            </button>
          </div>

          {/* Inputs ocultos */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            multiple
            onChange={(e) => handleFileSelect(e.target.files)}
            className="hidden"
          />
          <input
            ref={folderInputRef}
            type="file"
            accept="image/jpeg,image/jpg,image/png,image/webp"
            // @ts-ignore - webkitdirectory es soportado pero no está en los tipos de TS
            webkitdirectory=""
            onChange={(e) => handleFileSelect(e.target.files)}
            className="hidden"
          />
        </div>
      </div>

      {/* Lista de archivos seleccionados */}
      {files.length > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white border border-gray-200 rounded-xl p-4"
        >
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-sm font-semibold text-gray-700">
              {files.length} archivo(s) seleccionado(s)
            </h4>
            <button
              onClick={handleClearAll}
              disabled={uploading}
              className="text-xs text-gray-500 hover:text-red-600 transition-colors disabled:opacity-50"
            >
              Limpiar todo
            </button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="flex items-center justify-between p-2 bg-gray-50 rounded-lg group"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <ImageIcon className="w-4 h-4 text-gray-400 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-gray-700 truncate">{file.name}</p>
                    <p className="text-xs text-gray-500">{formatSize(file.size)}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleRemoveFile(index)}
                  disabled={uploading}
                  className="p-1 hover:bg-red-100 rounded transition-colors disabled:opacity-50"
                >
                  <X className="w-4 h-4 text-gray-400 hover:text-red-600" />
                </button>
              </div>
            ))}
          </div>

          {/* Botón de subida */}
          <div className="mt-4 pt-4 border-t border-gray-200">
            <button
              onClick={handleUpload}
              disabled={uploading || files.length === 0}
              className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {uploading ? (
                <div className="flex flex-col items-center gap-1">
                  <div className="flex items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>Procesando en el servidor...</span>
                  </div>
                  <span className="text-xs opacity-75">Puede tomar varios minutos, por favor espera</span>
                </div>
              ) : (
                <>
                  <Upload className="w-5 h-5" />
                  Subir {files.length} imagen(es)
                </>
              )}
            </button>
          </div>
        </motion.div>
      )}

      {/* Resultados de la subida */}
      <AnimatePresence>
        {showResults && results.length > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="bg-white border border-gray-200 rounded-xl p-4 overflow-hidden"
          >
            <div className="flex justify-between items-center mb-3">
              <h4 className="text-sm font-semibold text-gray-700">
                Resultados de la subida
              </h4>
              <button
                onClick={() => setShowResults(false)}
                className="text-xs text-gray-500 hover:text-gray-700"
              >
                Ocultar
              </button>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto">
              {results.map((result, index) => (
                <div
                  key={`result-${index}`}
                  className={`flex items-start gap-3 p-3 rounded-lg ${
                    result.success ? 'bg-green-50' : 'bg-red-50'
                  }`}
                >
                  {result.success ? (
                    <CheckCircle2 className="w-5 h-5 text-green-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {result.filename}
                    </p>
                    {result.success && result.url && (
                      <a
                        href={result.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-cyan-600 hover:underline"
                      >
                        Ver imagen
                      </a>
                    )}
                    {!result.success && result.error && (
                      <p className="text-xs text-red-600">{result.error}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Resumen */}
            <div className="mt-4 pt-4 border-t border-gray-200 flex gap-4 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600" />
                <span className="text-gray-600">
                  Exitosas: <span className="font-semibold text-gray-900">{results.filter((r) => r.success).length}</span>
                </span>
              </div>
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-red-600" />
                <span className="text-gray-600">
                  Fallidas: <span className="font-semibold text-gray-900">{results.filter((r) => !r.success).length}</span>
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}