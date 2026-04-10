import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, Printer, Settings, QrCode, Check, Barcode as BarcodeIcon } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import Barcode from 'react-barcode';
import { useReactToPrint } from 'react-to-print';

interface LabelGeneratorProps {
  isOpen: boolean;
  onClose: () => void;
  items: any[];
  tableName: string;
  availableFields: { key: string; label: string }[];
}

export function LabelGenerator({
  isOpen,
  onClose,
  items,
  tableName,
  availableFields,
}: LabelGeneratorProps) {
  const [selectedFields, setSelectedFields] = useState<string[]>(
    availableFields.slice(0, 5).map((f) => f.key)
  );
  const [codeType, setCodeType] = useState<'qr' | 'barcode' | 'none'>('qr');
  const [labelSize, setLabelSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [showLogo, setShowLogo] = useState(true);
  
  const printRef = useRef<HTMLDivElement>(null);

  // react-to-print v3: usa contentRef (no la antigua API "content: () => ref.current")
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `Etiquetas-${tableName}-${new Date().toLocaleDateString()}`,
  });

  const toggleField = (key: string) => {
    setSelectedFields((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const sizeClasses = {
    small: 'w-[12cm] h-[4cm]',
    medium: 'w-[15cm] h-[7cm]',
    large: 'w-[15cm] h-[10cm]',
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        />

        {/* Modal */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          className="relative bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col"
        >
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div>
              <h2 className="text-2xl font-bold text-gray-900">
                Generar Etiquetas
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {items.length} {items.length === 1 ? 'elemento seleccionado' : 'elementos seleccionados'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-6 h-6 text-gray-500" />
            </button>
          </div>

          <div className="flex flex-1 overflow-hidden">
            {/* Configuración Sidebar */}
            <div className="w-80 border-r border-gray-200 p-6 overflow-y-auto bg-gray-50">
              <div className="space-y-6">
                {/* Tamaño */}
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold text-gray-700 mb-3">
                    <Settings className="w-4 h-4" />
                    Tamaño de Etiqueta
                  </label>
                  <div className="space-y-2">
                    {[
                      { value: 'small', label: 'Pequeña (12×4 cm)', desc: 'Compacta' },
                      { value: 'medium', label: 'Mediana (15×7 cm)', desc: 'Recomendada' },
                      { value: 'large', label: 'Grande (15×10 cm)', desc: 'Más información' },
                    ].map((size) => (
                      <button
                        key={size.value}
                        onClick={() => setLabelSize(size.value as any)}
                        className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                          labelSize === size.value
                            ? 'border-cyan-500 bg-cyan-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium text-sm">{size.label}</div>
                            <div className="text-xs text-gray-500">{size.desc}</div>
                          </div>
                          {labelSize === size.value && (
                            <Check className="w-5 h-5 text-cyan-600" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Tipo de Código */}
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-3 block">
                    Tipo de Código
                  </label>
                  <div className="space-y-2">
                    {[
                      { value: 'qr', label: 'Código QR', icon: QrCode },
                      { value: 'barcode', label: 'Código de Barras', icon: BarcodeIcon },
                      { value: 'none', label: 'Sin código', icon: X },
                    ].map((type) => (
                      <button
                        key={type.value}
                        onClick={() => setCodeType(type.value as any)}
                        className={`w-full p-3 rounded-lg border-2 transition-all text-left ${
                          codeType === type.value
                            ? 'border-cyan-500 bg-cyan-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <type.icon className="w-4 h-4 text-gray-600" />
                            <span className="font-medium text-sm">{type.label}</span>
                          </div>
                          {codeType === type.value && (
                            <Check className="w-5 h-5 text-cyan-600" />
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Opciones */}
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-3 block">
                    Opciones
                  </label>
                  <div className="space-y-2">
                    <label className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50">
                      <input
                        type="checkbox"
                        checked={showLogo}
                        onChange={(e) => setShowLogo(e.target.checked)}
                        className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                      />
                      <span className="text-sm font-medium">Mostrar logo municipal</span>
                    </label>
                  </div>
                </div>

                {/* Campos */}
                <div>
                  <label className="text-sm font-semibold text-gray-700 mb-3 block">
                    Campos a Mostrar ({selectedFields.length})
                  </label>
                  <div className="space-y-2 max-h-64 overflow-y-auto">
                    {availableFields.map((field) => (
                      <label
                        key={field.key}
                        className="flex items-center gap-3 p-3 bg-white rounded-lg border border-gray-200 cursor-pointer hover:bg-gray-50"
                      >
                        <input
                          type="checkbox"
                          checked={selectedFields.includes(field.key)}
                          onChange={() => toggleField(field.key)}
                          className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                        />
                        <span className="text-sm">{field.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Vista Previa */}
            <div className="flex-1 p-6 overflow-y-auto bg-gray-100">
              <div className="mb-4 flex justify-between items-center">
                <h3 className="font-semibold text-gray-700">Vista Previa</h3>
                <button
                  onClick={() => handlePrint()}
                  className="px-4 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors flex items-center gap-2"
                >
                  <Printer className="w-4 h-4" />
                  Imprimir Etiquetas
                </button>
              </div>

              {/* Print Area */}
              <div ref={printRef} className="print-container">
                <style>
                  {`
                    @media print {
                      @page {
                        size: A4;
                        margin: 1cm;
                      }
                      body {
                        -webkit-print-color-adjust: exact;
                        print-color-adjust: exact;
                      }
                      .print-container {
                        display: flex;
                        flex-wrap: wrap;
                        gap: 0.5cm;
                      }
                      .no-print {
                        display: none !important;
                      }
                    }
                  `}
                </style>
                <div className="flex flex-wrap gap-4">
                  {items.map((item, index) => (
                    <div
                      key={item._id || index}
                      className={`${sizeClasses[labelSize]} bg-white border-2 border-gray-300 rounded-lg p-4 flex flex-col justify-between print:break-inside-avoid`}
                      style={{ pageBreakInside: 'avoid' }}
                    >
                      {/* Header con logo y código arriba */}
                      <div className="flex items-start justify-between gap-2 border-b-2 border-gray-200 pb-2 mb-2">
                        <div className="flex-1">
                          {showLogo && (
                            <div className="flex items-center gap-2 mb-1">
                              <div className={`bg-gradient-to-br from-cyan-500 to-cyan-600 rounded${labelSize === 'small' ? '' : '-lg'} flex items-center justify-center ${labelSize === 'small' ? 'w-6 h-6' : 'w-8 h-8'}`}>
                                <span className={`text-white font-bold ${labelSize === 'small' ? 'text-[10px]' : 'text-xs'}`}>PM</span>
                              </div>
                              <div>
                                <div className={`font-bold text-gray-800 ${labelSize === 'small' ? 'text-[10px]' : 'text-xs'}`}>
                                  Presidencia Municipal
                                </div>
                                <div className={`text-gray-600 ${labelSize === 'small' ? 'text-[8px]' : 'text-[10px]'}`}>
                                  Atotonilco de Tula
                                </div>
                              </div>
                            </div>
                          )}
                          {/* Footer movido aquí - debajo del logo */}
                          <div className={`text-gray-500 mt-1 ${labelSize === 'small' ? 'text-[8px]' : 'text-[10px]'}`}>
                            {labelSize === 'small' ? (
                              <div className="truncate">
                                ID: {item._id?.substring(item._id.length - 6) || 'N/A'} | {new Date().toLocaleDateString('es-MX', { day: '2-digit', month: '2-digit', year: '2-digit' })}
                              </div>
                            ) : (
                              <>ID: {item._id?.substring(0, 8)}... | {new Date().toLocaleDateString()}</>
                            )}
                          </div>
                        </div>
                        {codeType !== 'none' && (
                          <div className="flex-shrink-0">
                            {codeType === 'qr' ? (
                              <QRCodeSVG
                                value={JSON.stringify({
                                  id: item._id,
                                  type: tableName,
                                  ...Object.fromEntries(
                                    selectedFields.slice(0, 3).map((key) => [key, item[key]])
                                  ),
                                })}
                                size={labelSize === 'small' ? 70 : labelSize === 'medium' ? 80 : 100}
                                level="M"
                              />
                            ) : (
                              <Barcode
                                value={labelSize === 'small' ? (item._id?.substring(item._id.length - 8) || '12345678') : (item._id || 'NO-ID')}
                                width={labelSize === 'small' ? 1.5 : labelSize === 'medium' ? 1.0 : 1.2}
                                height={labelSize === 'small' ? 35 : labelSize === 'medium' ? 50 : 60}
                                fontSize={labelSize === 'small' ? 8 : 10}
                                displayValue={true}
                                margin={0}
                                format="CODE128"
                              />
                            )}
                          </div>
                        )}
                      </div>

                      {/* Content - Datos en grid de 2 columnas SIEMPRE */}
                      <div className="flex-1 grid grid-cols-2 gap-x-3 gap-y-0.5">
                        {selectedFields.map((fieldKey) => {
                          const field = availableFields.find((f) => f.key === fieldKey);
                          const value = item[fieldKey];
                          if (!value || !field) return null;

                          return (
                            <div key={fieldKey} className={labelSize === 'small' ? 'text-[9px]' : 'text-xs'}>
                              <span className="font-semibold text-gray-700">
                                {field.label}:{' '}
                              </span>
                              <span className="text-gray-900 break-words">
                                {typeof value === 'object'
                                  ? JSON.stringify(value)
                                  : String(value)}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}