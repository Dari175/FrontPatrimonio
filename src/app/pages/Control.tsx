import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, Search, X, Tag, Printer, Lock, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { LabelGenerator } from '../components/LabelGenerator';
import { InventoryPrintDialog } from '../components/InventoryPrintDialog';
import { usePermissions } from '../hooks/usePermissions';
import { ImageIndicator } from '../components/ImageIndicator';

interface Control {
  _id: string;
  'NO. RESGUARDO': number;
  'NO. DE INVENTARIO': string;
  'CLAVE ARMONIZADA': string;
  'NOMBRE DEL RESGUARDANTE': string;
  'UNIDAD ADMINISTRATIVA': string;
  'UBICACIÓN ACTUAL': string;
  UNIDAD: string;
  'DESCRIPCIÓN FÍSICA DEL BIEN': string;
  MARCA: string;
  MODELO: string;
  'NO. DE SERIE': string;
  'FACTURA O DOCUMENTO QUE AMPARA': string;
  'FECHA DE ADQUISICIÓN': string;
  'VALOR DE ADQUISICIÓN': number;
  'CONDICIÓN FÍSICA DEL BIEN': string;
  'OBSERVACIÓNES': string;
}

const ITEMS_PER_PAGE = 20;

export default function Control() {
  const [items, setItems] = useState<Control[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedForLabels, setSelectedForLabels] = useState<string[]>([]);
  const [showLabelGenerator, setShowLabelGenerator] = useState(false);
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<Omit<Control, '_id'>>({
    'NO. RESGUARDO': 0,
    'NO. DE INVENTARIO': '',
    'CLAVE ARMONIZADA': '',
    'NOMBRE DEL RESGUARDANTE': '',
    'UNIDAD ADMINISTRATIVA': '',
    'UBICACIÓN ACTUAL': '',
    UNIDAD: '',
    'DESCRIPCIÓN FÍSICA DEL BIEN': '',
    MARCA: '',
    MODELO: '',
    'NO. DE SERIE': '',
    'FACTURA O DOCUMENTO QUE AMPARA': '',
    'FECHA DE ADQUISICIÓN': '',
    'VALOR DE ADQUISICIÓN': 0,
    'CONDICIÓN FÍSICA DEL BIEN': 'BUENO',
    'OBSERVACIÓNES': '',
  });

  const perms = usePermissions();

  // Verificar permiso de acceso al módulo
  if (!perms.canViewControl) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <Lock className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Acceso Denegado</h2>
        <p className="text-gray-600 max-w-md">
          No tienes permisos para acceder al módulo de <strong>Control de Inventarios</strong>.
          Contacta al administrador del sistema para solicitar acceso.
        </p>
      </div>
    );
  }

  useEffect(() => {
    loadItems();
  }, []);

  const loadItems = async () => {
    setLoading(true);
    setLoadingProgress('Cargando registros...');
    
    try {
      let allItems: Control[] = [];
      let page = 1;
      const limit = 200;
      const MAX_PAGES = 50;
      let hasMore = true;

      while (hasMore && page <= MAX_PAGES) {
        setLoadingProgress(`Cargando página ${page}...`);
        const response = await api.getControl({ page, limit });
        
        if (response.success && response.data && response.data.length > 0) {
          allItems = [...allItems, ...response.data];
          if (response.data.length < limit) {
            hasMore = false;
          } else {
            page++;
          }
        } else {
          hasMore = false;
        }
      }

      setItems(allItems);
      setLoadingProgress('');
      toast.success(`${allItems.length} registros cargados correctamente`);
    } catch (error) {
      toast.error('Error al cargar equipos de control');
      setLoadingProgress('');
    }
    
    setLoading(false);
  };

  const filteredItems = items.filter((item) => {
    const search = searchTerm.toLowerCase();
    
    // Buscar en TODAS las columnas de la tabla
    return (
      item['NO. RESGUARDO']?.toString().toLowerCase().includes(search) ||
      item['NO. DE INVENTARIO']?.toLowerCase().includes(search) ||
      item['CLAVE ARMONIZADA']?.toLowerCase().includes(search) ||
      item['NOMBRE DEL RESGUARDANTE']?.toLowerCase().includes(search) ||
      item['UNIDAD ADMINISTRATIVA']?.toLowerCase().includes(search) ||
      item['UBICACIÓN ACTUAL']?.toLowerCase().includes(search) ||
      item['DESCRIPCIÓN FÍSICA DEL BIEN']?.toLowerCase().includes(search) ||
      item.MARCA?.toLowerCase().includes(search) ||
      item.MODELO?.toLowerCase().includes(search) ||
      item['NO. DE SERIE']?.toLowerCase().includes(search) ||
      item['FACTURA O DOCUMENTO QUE AMPARA']?.toLowerCase().includes(search) ||
      item['FECHA DE ADQUISICIÓN']?.toLowerCase().includes(search) ||
      item['VALOR DE ADQUISICIÓN']?.toString().toLowerCase().includes(search) ||
      item['CONDICIÓN FÍSICA DEL BIEN']?.toLowerCase().includes(search) ||
      item['OBSERVACIÓNES']?.toLowerCase().includes(search)
    );
  });

  // Si hay búsqueda activa, mostrar TODOS los resultados sin paginación
  const displayedItems = searchTerm.trim() ? filteredItems : filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );
  
  const totalPages = searchTerm.trim() ? 1 : Math.ceil(filteredItems.length / ITEMS_PER_PAGE);

  const handleOpenModal = (item?: Control) => {
    if (item) {
      setEditingId(item._id);
      setFormData({
        'NO. RESGUARDO': item['NO. RESGUARDO'],
        'NO. DE INVENTARIO': item['NO. DE INVENTARIO'],
        'CLAVE ARMONIZADA': item['CLAVE ARMONIZADA'],
        'NOMBRE DEL RESGUARDANTE': item['NOMBRE DEL RESGUARDANTE'],
        'UNIDAD ADMINISTRATIVA': item['UNIDAD ADMINISTRATIVA'],
        'UBICACIÓN ACTUAL': item['UBICACIÓN ACTUAL'],
        UNIDAD: item.UNIDAD,
        'DESCRIPCIÓN FÍSICA DEL BIEN': item['DESCRIPCIÓN FÍSICA DEL BIEN'],
        MARCA: item.MARCA,
        MODELO: item.MODELO,
        'NO. DE SERIE': item['NO. DE SERIE'],
        'FACTURA O DOCUMENTO QUE AMPARA': item['FACTURA O DOCUMENTO QUE AMPARA'],
        'FECHA DE ADQUISICIÓN': item['FECHA DE ADQUISICIÓN'],
        'VALOR DE ADQUISICIÓN': item['VALOR DE ADQUISICIÓN'],
        'CONDICIÓN FÍSICA DEL BIEN': item['CONDICIÓN FÍSICA DEL BIEN'],
        'OBSERVACIÓNES': item['OBSERVACIÓNES'],
      });
    } else {
      setEditingId(null);
      setFormData({
        'NO. RESGUARDO': 0,
        'NO. DE INVENTARIO': '',
        'CLAVE ARMONIZADA': '',
        'NOMBRE DEL RESGUARDANTE': '',
        'UNIDAD ADMINISTRATIVA': '',
        'UBICACIÓN ACTUAL': '',
        UNIDAD: '',
        'DESCRIPCIÓN FÍSICA DEL BIEN': '',
        MARCA: '',
        MODELO: '',
        'NO. DE SERIE': '',
        'FACTURA O DOCUMENTO QUE AMPARA': '',
        'FECHA DE ADQUISICIÓN': '',
        'VALOR DE ADQUISICIÓN': 0,
        'CONDICIÓN FÍSICA DEL BIEN': 'BUENO',
        'OBSERVACIÓNES': '',
      });
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return; // Prevenir doble clic

    setIsSubmitting(true);
    try {
      if (editingId) {
        const response = await api.updateControl(editingId, formData);
        if (response.success) {
          toast.success('Bien de control actualizado exitosamente');
          loadItems();
          handleCloseModal();
        } else {
          toast.error('Error al actualizar el bien de control');
        }
      } else {
        const response = await api.createControl(formData);
        if (response.success) {
          toast.success('Bien de control creado exitosamente');
          loadItems();
          handleCloseModal();
        } else {
          toast.error('Error al crear el bien de control');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar este bien de control?')) {
      const response = await api.deleteControl(id);
      if (response.success) {
        toast.success('Bien de control eliminado exitosamente');
        loadItems();
      } else {
        toast.error('Error al eliminar el bien de control');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <LoadingSpinner size="lg" text={loadingProgress || "Cargando bienes de control..."} />
        {loadingProgress && (
          <p className="text-sm text-gray-600 font-medium">{loadingProgress}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Control</h1>
          <p className="text-gray-500 mt-1">Bienes bajo control especial</p>
        </div>
        <div className="flex items-center gap-3">
          {selectedForLabels.length > 0 && (
            <>
              <button
                onClick={() => setShowLabelGenerator(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg hover:from-purple-600 hover:to-purple-700 transition-all shadow-lg"
              >
                <Tag className="w-5 h-5" />
                Generar {selectedForLabels.length} Etiqueta{selectedForLabels.length > 1 ? 's' : ''}
              </button>
              <button
                onClick={() => setShowPrintDialog(true)}
                className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-gray-600 to-gray-700 text-white rounded-lg hover:from-gray-700 hover:to-gray-800 transition-all shadow-lg"
              >
                <Printer className="w-5 h-5" />
                Imprimir {selectedForLabels.length} Seleccionado{selectedForLabels.length > 1 ? 's' : ''}
              </button>
            </>
          )}
          {perms.canCreateControl && (
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Agregar Bien
          </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
            placeholder="Buscar en todos los registros..."
          />
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-4 py-3 text-left">
                  <input
                    type="checkbox"
                    checked={
                      displayedItems.length > 0 &&
                      displayedItems.every((item) => selectedForLabels.includes(item._id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedForLabels([
                          ...selectedForLabels,
                          ...displayedItems.filter((item) => !selectedForLabels.includes(item._id)).map((item) => item._id),
                        ]);
                      } else {
                        setSelectedForLabels(
                          selectedForLabels.filter((id) => !displayedItems.find((item) => item._id === id))
                        );
                      }
                    }}
                    className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">No. Resguardo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">No. Inventario</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Clave Armonizada</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Resguardante</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Unidad Admin</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Ubicación</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Unidad</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Descripción</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Marca</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Modelo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">No. Serie</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Factura</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Fecha Adquisición</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Valor Adquisición</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Condición</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Observaciones</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Imagen</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {displayedItems.map((item, index) => (
                <motion.tr
                  key={item._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="hover:bg-gray-50"
                >
                  <td className="px-4 py-4">
                    <input
                      type="checkbox"
                      checked={selectedForLabels.includes(item._id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedForLabels([...selectedForLabels, item._id]);
                        } else {
                          setSelectedForLabels(selectedForLabels.filter((id) => id !== item._id));
                        }
                      }}
                      className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item['NO. RESGUARDO']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item['NO. DE INVENTARIO']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item['CLAVE ARMONIZADA']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item['NOMBRE DEL RESGUARDANTE']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item['UNIDAD ADMINISTRATIVA']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item['UBICACIÓN ACTUAL']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.UNIDAD}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item['DESCRIPCIÓN FÍSICA DEL BIEN']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.MARCA}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.MODELO}
                  </td>
                  <td className="px-4 py-4 text-xs text-gray-700">
                    {(() => {
                      const series = item['NO. DE SERIE']?.split(',').map(s => s.trim()).filter(Boolean) || [];
                      if (series.length === 0) return 'S/N';
                      if (series.length <= 2) return item['NO. DE SERIE'];
                      return (
                        <div className="space-y-1">
                          <div>{series.slice(0, 2).join(', ')}</div>
                          <div className="text-cyan-600 font-medium">+{series.length - 2} más</div>
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item['FACTURA O DOCUMENTO QUE AMPARA']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item['FECHA DE ADQUISICIÓN']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${(item['VALOR DE ADQUISICIÓN'] || 0).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      item['CONDICIÓN FÍSICA DEL BIEN'] === 'BUENO'
                        ? 'bg-green-100 text-green-800'
                        : item['CONDICIÓN FÍSICA DEL BIEN'] === 'REGULAR'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {item['CONDICIÓN FÍSICA DEL BIEN']}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item['OBSERVACIÓNES'] || 'Sin observaciones'}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <ImageIndicator noResguardo={String(item['NO. RESGUARDO'])} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex gap-2">
                      {perms.canEditControl && (
                      <button
                        onClick={() => handleOpenModal(item)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      )}
                      {perms.canDeleteControl && (
                      <button
                        onClick={() => handleDelete(item._id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                      )}
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {filteredItems.length === 0 && (
            <div className="text-center py-12 text-gray-500">No se encontraron bienes</div>
          )}
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredItems.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Modal Create/Edit - Parte 1 del form con scroll */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">
                  {editingId ? 'Editar Bien de Control' : 'Nuevo Bien de Control'}
                </h2>
                <button
                  onClick={handleCloseModal}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      No. Resguardo
                    </label>
                    <input
                      type="number"
                      value={formData['NO. RESGUARDO']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'NO. RESGUARDO': Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      No. Inventario
                    </label>
                    <input
                      type="text"
                      value={formData['NO. DE INVENTARIO']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'NO. DE INVENTARIO': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Clave Armonizada
                    </label>
                    <input
                      type="text"
                      value={formData['CLAVE ARMONIZADA']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'CLAVE ARMONIZADA': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre del Resguardante
                  </label>
                  <input
                    type="text"
                    value={formData['NOMBRE DEL RESGUARDANTE']}
                    onChange={(e) =>
                      setFormData({ ...formData, 'NOMBRE DEL RESGUARDANTE': e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Unidad Administrativa
                    </label>
                    <input
                      type="text"
                      value={formData['UNIDAD ADMINISTRATIVA']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'UNIDAD ADMINISTRATIVA': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Ubicación Actual
                    </label>
                    <input
                      type="text"
                      value={formData['UBICACIÓN ACTUAL']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'UBICACIÓN ACTUAL': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Unidad
                  </label>
                  <input
                    type="text"
                    value={formData.UNIDAD}
                    onChange={(e) =>
                      setFormData({ ...formData, UNIDAD: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción
                  </label>
                  <textarea
                    value={formData['DESCRIPCIÓN FÍSICA DEL BIEN']}
                    onChange={(e) =>
                      setFormData({ ...formData, 'DESCRIPCIÓN FÍSICA DEL BIEN': e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    rows={3}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Marca
                    </label>
                    <input
                      type="text"
                      value={formData.MARCA}
                      onChange={(e) =>
                        setFormData({ ...formData, MARCA: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Modelo
                    </label>
                    <input
                      type="text"
                      value={formData.MODELO}
                      onChange={(e) =>
                        setFormData({ ...formData, MODELO: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Número de Serie (separados por comas)
                  </label>
                  <input
                    type="text"
                    value={formData['NO. DE SERIE']}
                    onChange={(e) =>
                      setFormData({ ...formData, 'NO. DE SERIE': e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    placeholder="280090037, 280090038, 280090039..."
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Factura o Documento que Ampara
                    </label>
                    <input
                      type="text"
                      value={formData['FACTURA O DOCUMENTO QUE AMPARA']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'FACTURA O DOCUMENTO QUE AMPARA': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Fecha de Adquisición
                    </label>
                    <input
                      type="text"
                      value={formData['FECHA DE ADQUISICIÓN']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'FECHA DE ADQUISICIÓN': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Valor de Adquisición
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData['VALOR DE ADQUISICIÓN']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'VALOR DE ADQUISICIÓN': Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Condición Física del Bien
                    </label>
                    <select
                      value={formData['CONDICIÓN FÍSICA DEL BIEN']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'CONDICIÓN FÍSICA DEL BIEN': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    >
                      <option value="BUENO">BUENO</option>
                      <option value="REGULAR">REGULAR</option>
                      <option value="MALO">MALO</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Observaciones
                  </label>
                  <textarea
                    value={formData['OBSERVACIÓNES']}
                    onChange={(e) =>
                      setFormData({ ...formData, 'OBSERVACIÓNES': e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    rows={3}
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {editingId ? 'Actualizar' : 'Crear'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCloseModal}
                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Generador de Etiquetas */}
      <LabelGenerator
        isOpen={showLabelGenerator}
        onClose={() => {
          setShowLabelGenerator(false);
          setSelectedForLabels([]);
        }}
        items={items.filter((item) => selectedForLabels.includes(item._id))}
        tableName="Control"
        availableFields={[
          { key: 'NO. RESGUARDO', label: 'No. Resguardo' },
          { key: 'NO. DE INVENTARIO', label: 'No. Inventario' },
          { key: 'CLAVE ARMONIZADA', label: 'Clave Armonizada' },
          { key: 'NOMBRE DEL RESGUARDANTE', label: 'Resguardante' },
          { key: 'UNIDAD ADMINISTRATIVA', label: 'Unidad Admin.' },
          { key: 'UBICACIÓN ACTUAL', label: 'Ubicación' },
          { key: 'UNIDAD', label: 'Unidad' },
          { key: 'DESCRIPCIÓN FÍSICA DEL BIEN', label: 'Descripción' },
          { key: 'MARCA', label: 'Marca' },
          { key: 'MODELO', label: 'Modelo' },
          { key: 'NO. DE SERIE', label: 'No. Serie' },
          { key: 'CONDICIÓN FÍSICA DEL BIEN', label: 'Condición' },
          { key: 'VALOR DE ADQUISICIÓN', label: 'Valor' },
        ]}
      />

      {/* Diálogo de Impresión */}
      <InventoryPrintDialog
        open={showPrintDialog}
        onClose={() => {
          setShowPrintDialog(false);
          setSelectedForLabels([]);
        }}
        inventoryType="control"
        data={items.filter((item) => selectedForLabels.includes(item._id))}
        columns={[
          { key: 'NO. RESGUARDO', label: 'No. Resguardo' },
          { key: 'NO. DE INVENTARIO', label: 'No. Inventario' },
          { key: 'CLAVE ARMONIZADA', label: 'Clave Armonizada' },
          { key: 'NOMBRE DEL RESGUARDANTE', label: 'Resguardante' },
          { key: 'UNIDAD ADMINISTRATIVA', label: 'Unidad Admin.' },
          { key: 'UBICACIÓN ACTUAL', label: 'Ubicación' },
          { key: 'UNIDAD', label: 'Unidad' },
          { key: 'DESCRIPCIÓN FÍSICA DEL BIEN', label: 'Descripción' },
          { key: 'MARCA', label: 'Marca' },
          { key: 'MODELO', label: 'Modelo' },
          { key: 'NO. DE SERIE', label: 'No. Serie' },
          { key: 'CONDICIÓN FÍSICA DEL BIEN', label: 'Condición' },
          { key: 'VALOR DE ADQUISICIÓN', label: 'Valor' },
        ]}
      />
    </div>
  );
}