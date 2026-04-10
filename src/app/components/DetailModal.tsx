import { X, Calendar, DollarSign, FileText, User, Hash, Package } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface DetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  mueble: any | null; // Aceptamos cualquier tipo de bien
}

export function DetailModal({ isOpen, onClose, mueble }: DetailModalProps) {
  if (!mueble) return null;

  // Convertir el objeto en campos para mostrar
  const fields = Object.entries(mueble)
    .filter(([key]) => key !== '_id' && key !== '__v') // Excluir campos internos
    .map(([key, value]) => {
      let type: 'text' | 'date' | 'currency' | 'status' = 'text';
      let icon = FileText;

      // Detectar tipo de campo
      if (key.includes('FECHA')) {
        type = 'date';
        icon = Calendar;
      } else if (key.includes('COSTO') || key.includes('PRECIO') || key.includes('VALOR')) {
        type = 'currency';
        icon = DollarSign;
      } else if (key.includes('CONDICIÓN') || key.includes('ESTADO')) {
        type = 'status';
        icon = Package;
      } else if (
        key.includes('NOMBRE') ||
        key.includes('RESGUARDANTE') ||
        key.includes('PROPIETARIO') ||
        key.includes('RESPONSABLE')
      ) {
        icon = User;
      } else if (
        key.includes('NO.') ||
        key.includes('CLAVE') ||
        key.includes('SERIE') ||
        key.includes('NÚMERO')
      ) {
        icon = Hash;
      }

      return {
        label: key,
        value: value,
        type,
        icon,
      };
    });

  const getFieldIcon = (type?: string) => {
    switch (type) {
      case 'date':
        return Calendar;
      case 'currency':
        return DollarSign;
      default:
        return FileText;
    }
  };

  const formatValue = (value: string | number | undefined | null, type?: string) => {
    if (value === undefined || value === null || value === '') {
      return <span className="text-gray-400">No especificado</span>;
    }

    if (type === 'currency') {
      return `$${Number(value).toLocaleString('es-MX', { minimumFractionDigits: 2 })}`;
    }

    if (type === 'date') {
      try {
        return new Date(value).toLocaleDateString('es-MX', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
        });
      } catch {
        return value;
      }
    }

    return value;
  };

  const getStatusColor = (value: string | number | undefined | null) => {
    const strValue = String(value || '').toUpperCase();
    
    if (strValue === 'BUENO' || strValue === 'ACTIVO' || strValue === 'FUNCIONAL') {
      return 'bg-green-100 text-green-800';
    }
    if (strValue === 'REGULAR' || strValue === 'EN USO') {
      return 'bg-yellow-100 text-yellow-800';
    }
    if (strValue === 'MALO' || strValue === 'INACTIVO' || strValue === 'NO FUNCIONAL') {
      return 'bg-red-100 text-red-800';
    }
    return 'bg-gray-100 text-gray-800';
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
          />

          {/* Modal */}
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden"
            >
              {/* Header */}
              <div className="bg-gradient-to-r from-cyan-500 to-cyan-600 px-6 py-6 text-white">
                <div className="flex items-start justify-between">
                  <div>
                    <h2 className="text-2xl font-bold">{mueble.NOMBRE || 'Bien'}</h2>
                    {mueble.DESCRIPCIÓN && (
                      <p className="text-cyan-100 mt-1 text-sm">{mueble.DESCRIPCIÓN}</p>
                    )}
                  </div>
                  <button
                    onClick={onClose}
                    className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Content */}
              <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {fields.map((field, index) => {
                    const Icon = field.icon || getFieldIcon(field.type);
                    
                    return (
                      <motion.div
                        key={index}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: index * 0.03 }}
                        className={`p-4 bg-gray-50 rounded-xl border border-gray-200 ${
                          field.label.includes('DESCRIPCIÓN') || 
                          field.label.includes('OBSERVACIONES') ||
                          field.label.includes('UBICACIÓN')
                            ? 'md:col-span-2'
                            : ''
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-cyan-100 rounded-lg">
                            <Icon className="w-4 h-4 text-cyan-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium text-gray-500 uppercase tracking-wide mb-1">
                              {field.label}
                            </p>
                            {field.type === 'status' ? (
                              <span
                                className={`inline-block px-3 py-1 text-sm font-medium rounded-full ${getStatusColor(
                                  field.value
                                )}`}
                              >
                                {formatValue(field.value, field.type)}
                              </span>
                            ) : (
                              <p className="text-sm font-medium text-gray-900 break-words">
                                {formatValue(field.value, field.type)}
                              </p>
                            )}
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
                <button
                  onClick={onClose}
                  className="w-full px-4 py-3 bg-gray-900 text-white rounded-xl hover:bg-gray-800 transition-colors font-medium"
                >
                  Cerrar
                </button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
}