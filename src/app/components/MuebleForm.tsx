import { useState, useEffect } from 'react';

interface Mueble {
  _id?: string;
  'NO. DE RESGUARDO': string;
  'CLAVE ARMONIZADA': string;
  'NOMBRE DEL RESGUARDANTE': string;
  'DESCRIPCIÓN FÍSICA DEL BIEN': string;
  'CONDICIÓN FÍSICA DEL BIEN': string;
  MARCA?: string;
  MODELO?: string;
  SERIE?: string;
  PROPIETARIO?: string;
  FACTURA?: string;
  COSTO?: number;
  'FECHA DE ADQUISICIÓN'?: string;
}

interface MuebleFormProps {
  mueble?: Mueble | null;
  onSubmit: (data: any) => void;
  onCancel: () => void;
}

export function MuebleForm({ mueble, onSubmit, onCancel }: MuebleFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    'NO. DE RESGUARDO': '',
    'CLAVE ARMONIZADA': '',
    'NOMBRE DEL RESGUARDANTE': '',
    'DESCRIPCIÓN FÍSICA DEL BIEN': '',
    'CONDICIÓN FÍSICA DEL BIEN': '',
    MARCA: '',
    MODELO: '',
    SERIE: '',
    PROPIETARIO: '',
    FACTURA: '',
    COSTO: 0,
    'FECHA DE ADQUISICIÓN': '',
  });

  useEffect(() => {
    if (mueble) {
      setFormData({
        'NO. DE RESGUARDO': mueble['NO. DE RESGUARDO'] || '',
        'CLAVE ARMONIZADA': mueble['CLAVE ARMONIZADA'] || '',
        'NOMBRE DEL RESGUARDANTE': mueble['NOMBRE DEL RESGUARDANTE'] || '',
        'DESCRIPCIÓN FÍSICA DEL BIEN': mueble['DESCRIPCIÓN FÍSICA DEL BIEN'] || '',
        'CONDICIÓN FÍSICA DEL BIEN': mueble['CONDICIÓN FÍSICA DEL BIEN'] || '',
        MARCA: mueble.MARCA || '',
        MODELO: mueble.MODELO || '',
        SERIE: mueble.SERIE || '',
        PROPIETARIO: mueble.PROPIETARIO || '',
        FACTURA: mueble.FACTURA || '',
        COSTO: mueble.COSTO || 0,
        'FECHA DE ADQUISICIÓN': mueble['FECHA DE ADQUISICIÓN'] || '',
      });
    } else {
      setFormData({
        'NO. DE RESGUARDO': '',
        'CLAVE ARMONIZADA': '',
        'NOMBRE DEL RESGUARDANTE': '',
        'DESCRIPCIÓN FÍSICA DEL BIEN': '',
        'CONDICIÓN FÍSICA DEL BIEN': '',
        MARCA: '',
        MODELO: '',
        SERIE: '',
        PROPIETARIO: '',
        FACTURA: '',
        COSTO: 0,
        'FECHA DE ADQUISICIÓN': '',
      });
    }
  }, [mueble]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return; // Prevenir doble clic

    setIsSubmitting(true);
    try {
      await onSubmit(formData);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            No. de Resguardo *
          </label>
          <input
            type="text"
            value={formData['NO. DE RESGUARDO']}
            onChange={(e) =>
              setFormData({ ...formData, 'NO. DE RESGUARDO': e.target.value })
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Clave Armonizada *
          </label>
          <input
            type="text"
            value={formData['CLAVE ARMONIZADA']}
            onChange={(e) =>
              setFormData({ ...formData, 'CLAVE ARMONIZADA': e.target.value })
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Nombre del Resguardante *
        </label>
        <input
          type="text"
          value={formData['NOMBRE DEL RESGUARDANTE']}
          onChange={(e) =>
            setFormData({ ...formData, 'NOMBRE DEL RESGUARDANTE': e.target.value })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Descripción Física del Bien *
        </label>
        <textarea
          value={formData['DESCRIPCIÓN FÍSICA DEL BIEN']}
          onChange={(e) =>
            setFormData({
              ...formData,
              'DESCRIPCIÓN FÍSICA DEL BIEN': e.target.value,
            })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
          rows={3}
          required
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Marca
          </label>
          <input
            type="text"
            value={formData.MARCA}
            onChange={(e) => setFormData({ ...formData, MARCA: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Modelo
          </label>
          <input
            type="text"
            value={formData.MODELO}
            onChange={(e) => setFormData({ ...formData, MODELO: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Serie
          </label>
          <input
            type="text"
            value={formData.SERIE}
            onChange={(e) => setFormData({ ...formData, SERIE: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Condición Física del Bien *
        </label>
        <select
          value={formData['CONDICIÓN FÍSICA DEL BIEN']}
          onChange={(e) =>
            setFormData({ ...formData, 'CONDICIÓN FÍSICA DEL BIEN': e.target.value })
          }
          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
          required
        >
          <option value="">Seleccionar...</option>
          <option value="BUENO">BUENO</option>
          <option value="REGULAR">REGULAR</option>
          <option value="MALO">MALO</option>
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Propietario
          </label>
          <input
            type="text"
            value={formData.PROPIETARIO}
            onChange={(e) =>
              setFormData({ ...formData, PROPIETARIO: e.target.value })
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Factura
          </label>
          <input
            type="text"
            value={formData.FACTURA}
            onChange={(e) => setFormData({ ...formData, FACTURA: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Costo
          </label>
          <input
            type="number"
            step="0.01"
            value={formData.COSTO}
            onChange={(e) =>
              setFormData({ ...formData, COSTO: Number(e.target.value) })
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Fecha de Adquisición
          </label>
          <input
            type="date"
            value={formData['FECHA DE ADQUISICIÓN']}
            onChange={(e) =>
              setFormData({ ...formData, 'FECHA DE ADQUISICIÓN': e.target.value })
            }
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
          />
        </div>
      </div>

      <div className="flex gap-2 justify-end pt-4 border-t border-gray-200">
        <button
          type="button"
          onClick={onCancel}
          disabled={isSubmitting}
          className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors font-medium disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-lg hover:from-cyan-600 hover:to-cyan-700 transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
        >
          {isSubmitting && (
            <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
            </svg>
          )}
          {isSubmitting ? 'Guardando...' : (mueble ? 'Actualizar' : 'Crear')}
        </button>
      </div>
    </form>
  );
}
