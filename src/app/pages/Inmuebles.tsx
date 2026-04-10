import { useEffect, useState, useMemo } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Search, Plus, Edit2, Trash2, Lock, X, Tag, Printer, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { LabelGenerator } from '../components/LabelGenerator';
import { usePermissions } from '../hooks/usePermissions';
import { InventoryPrintDialog } from '../components/InventoryPrintDialog';
import { ImageIndicator } from '../components/ImageIndicator';

interface Inmueble {
  _id: string;
  'Número de inventario': string;
  'Clave Armonizada': string;
  'Descripción del bien inmueble': string;
  'Número del documento que ampara la propiedad del bien': string;
  'Documento que ampara la propiedad del bien': string;
  'Responsable de la guardia y custodia del documento que ampara la propiedad': string;
  'Situación legal del bien inmueble': string;
  'Ubicación': string;
  'Uso o destino': string;
  'Forma de adquisición': string;
  'Fecha de adquisición /movimiento': number;
  'Valor de adquisición /movimiento': number;
  Observaciones: string;
}

const ITEMS_PER_PAGE = 20;

export default function Inmuebles() {
  const [items, setItems] = useState<Inmueble[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedForLabels, setSelectedForLabels] = useState<string[]>([]);
  const [showLabelGenerator, setShowLabelGenerator] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState('');
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<Omit<Inmueble, '_id'>>({
    'Número de inventario': '',
    'Clave Armonizada': '',
    'Descripción del bien inmueble': '',
    'Número del documento que ampara la propiedad del bien': '',
    'Documento que ampara la propiedad del bien': '',
    'Responsable de la guardia y custodia del documento que ampara la propiedad': '',
    'Situación legal del bien inmueble': 'EN REGLA',
    'Ubicación': '',
    'Uso o destino': '',
    'Forma de adquisición': '',
    'Fecha de adquisición /movimiento': new Date().getFullYear(),
    'Valor de adquisición /movimiento': 0,
    Observaciones: '',
  });

  const perms = usePermissions();

  // Verificar permiso de acceso al módulo
  if (!perms.canViewInmuebles) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <Lock className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Acceso Denegado</h2>
        <p className="text-gray-600 max-w-md">
          No tienes permisos para acceder al módulo de <strong>Bienes Inmuebles</strong>.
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
      let allItems: Inmueble[] = [];
      let page = 1;
      const limit = 200;
      const MAX_PAGES = 50;
      let hasMore = true;

      while (hasMore && page <= MAX_PAGES) {
        setLoadingProgress(`Cargando página ${page}...`);
        const response = await api.getInmuebles({ page, limit });
        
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
      toast.error('Error al cargar inmuebles');
      setLoadingProgress('');
    }
    
    setLoading(false);
  };

  const filteredItems = items.filter((item) => {
    const search = searchTerm.toLowerCase();
    
    // Buscar en TODAS las columnas de la tabla
    return (
      item['Número de inventario']?.toLowerCase().includes(search) ||
      item['Clave Armonizada']?.toLowerCase().includes(search) ||
      item['Descripción del bien inmueble']?.toLowerCase().includes(search) ||
      item['Número del documento que ampara la propiedad del bien']?.toLowerCase().includes(search) ||
      item['Documento que ampara la propiedad del bien']?.toLowerCase().includes(search) ||
      item['Responsable de la guardia y custodia del documento que ampara la propiedad']?.toLowerCase().includes(search) ||
      item['Situación legal del bien inmueble']?.toLowerCase().includes(search) ||
      item['Ubicación']?.toLowerCase().includes(search) ||
      item['Uso o destino']?.toLowerCase().includes(search) ||
      item['Forma de adquisición']?.toLowerCase().includes(search) ||
      item['Fecha de adquisición /movimiento']?.toString().toLowerCase().includes(search) ||
      item['Valor de adquisición /movimiento']?.toString().toLowerCase().includes(search) ||
      item['Observaciones']?.toLowerCase().includes(search)
    );
  });

  // Si hay búsqueda activa, mostrar TODOS los resultados sin paginación
  const displayedItems = searchTerm.trim() ? filteredItems : filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );
  
  const totalPages = searchTerm.trim() ? 1 : Math.ceil(filteredItems.length / ITEMS_PER_PAGE);

  const handleOpenModal = (item?: Inmueble) => {
    if (item) {
      setEditingId(item._id);
      setFormData({
        'Número de inventario': item['Número de inventario'],
        'Clave Armonizada': item['Clave Armonizada'],
        'Descripción del bien inmueble': item['Descripción del bien inmueble'],
        'Número del documento que ampara la propiedad del bien':
          item['Número del documento que ampara la propiedad del bien'],
        'Documento que ampara la propiedad del bien':
          item['Documento que ampara la propiedad del bien'],
        'Responsable de la guardia y custodia del documento que ampara la propiedad':
          item['Responsable de la guardia y custodia del documento que ampara la propiedad'],
        'Situación legal del bien inmueble': item['Situación legal del bien inmueble'],
        'Ubicación': item['Ubicación'],
        'Uso o destino': item['Uso o destino'],
        'Forma de adquisición': item['Forma de adquisición'],
        'Fecha de adquisición /movimiento': item['Fecha de adquisición /movimiento'],
        'Valor de adquisición /movimiento': item['Valor de adquisición /movimiento'],
        Observaciones: item.Observaciones,
      });
    } else {
      setEditingId(null);
      setFormData({
        'Número de inventario': '',
        'Clave Armonizada': '',
        'Descripción del bien inmueble': '',
        'Número del documento que ampara la propiedad del bien': '',
        'Documento que ampara la propiedad del bien': '',
        'Responsable de la guardia y custodia del documento que ampara la propiedad': '',
        'Situación legal del bien inmueble': 'EN REGLA',
        'Ubicación': '',
        'Uso o destino': '',
        'Forma de adquisición': '',
        'Fecha de adquisición /movimiento': new Date().getFullYear(),
        'Valor de adquisición /movimiento': 0,
        Observaciones: '',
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
        const response = await api.updateInmueble(editingId, formData);
        if (response.success) {
          toast.success('Inmueble actualizado exitosamente');
          loadItems();
          handleCloseModal();
        } else {
          toast.error('Error al actualizar el inmueble');
        }
      } else {
        const response = await api.createInmueble(formData);
        if (response.success) {
          toast.success('Inmueble creado exitosamente');
          loadItems();
          handleCloseModal();
        } else {
          toast.error('Error al crear el inmueble');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar este inmueble?')) {
      const response = await api.deleteInmueble(id);
      if (response.success) {
        toast.success('Inmueble eliminado exitosamente');
        loadItems();
      } else {
        toast.error('Error al eliminar el inmueble');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <LoadingSpinner size="lg" text={loadingProgress || "Cargando inmuebles..."} />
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
          <h1 className="text-3xl font-bold text-gray-900">Inmuebles</h1>
          <p className="text-gray-500 mt-1">Bienes raíces municipales</p>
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
          {perms.canCreateInmuebles && (
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Agregar Inmueble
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">No. Inventario</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Clave Armonizada</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Descripción</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">No. Documento</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Doc. Propiedad</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Responsable Custodia</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Situación Legal</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Ubicación</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Uso/Destino</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Forma Adquisición</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Fecha Adquisición</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Valor Adquisición</th>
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
                    {item['Número de inventario']}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item['Clave Armonizada']}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item['Descripción del bien inmueble']}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item['Número del documento que ampara la propiedad del bien']}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item['Documento que ampara la propiedad del bien']}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item['Responsable de la guardia y custodia del documento que ampara la propiedad']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      item['Situación legal del bien inmueble'] === 'EN REGLA'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-yellow-100 text-yellow-800'
                    }`}>
                      {item['Situación legal del bien inmueble']}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item['Ubicación']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item['Uso o destino']}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item['Forma de adquisición']}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item['Fecha de adquisición /movimiento']}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    ${(item['Valor de adquisición /movimiento'] || 0).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {item.Observaciones || 'Sin observaciones'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <ImageIndicator noResguardo={item['Número de inventario']} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex gap-2">
                      {perms.canEditInmuebles && (
                      <button
                        onClick={() => handleOpenModal(item)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      )}
                      {perms.canDeleteInmuebles && (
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
            <div className="text-center py-12 text-gray-500">No se encontraron inmuebles</div>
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

      {/* Modal Create/Edit */}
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
                  {editingId ? 'Editar Inmueble' : 'Nuevo Inmueble'}
                </h2>
                <button
                  onClick={handleCloseModal}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Número de Inventario
                    </label>
                    <input
                      type="text"
                      value={formData['Número de inventario']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'Número de inventario': e.target.value })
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
                      value={formData['Clave Armonizada']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'Clave Armonizada': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción del Bien Inmueble
                  </label>
                  <textarea
                    value={formData['Descripción del bien inmueble']}
                    onChange={(e) =>
                      setFormData({ ...formData, 'Descripción del bien inmueble': e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    rows={3}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Ubicación
                    </label>
                    <input
                      type="text"
                      value={formData['Ubicación']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'Ubicación': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Uso o Destino
                    </label>
                    <input
                      type="text"
                      value={formData['Uso o destino']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'Uso o destino': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Documento que Ampara la Propiedad
                    </label>
                    <input
                      type="text"
                      value={formData['Documento que ampara la propiedad del bien']}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          'Documento que ampara la propiedad del bien': e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Número del Documento
                    </label>
                    <input
                      type="text"
                      value={formData['Número del documento que ampara la propiedad del bien']}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          'Número del documento que ampara la propiedad del bien': e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Responsable de Guardia y Custodia del Documento
                  </label>
                  <input
                    type="text"
                    value={
                      formData[
                        'Responsable de la guardia y custodia del documento que ampara la propiedad'
                      ]
                    }
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        'Responsable de la guardia y custodia del documento que ampara la propiedad':
                          e.target.value,
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Situación Legal
                    </label>
                    <select
                      value={formData['Situación legal del bien inmueble']}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          'Situación legal del bien inmueble': e.target.value,
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    >
                      <option value="EN REGLA">EN REGLA</option>
                      <option value="EN TRAMITE">EN TRAMITE</option>
                      <option value="PENDIENTE">PENDIENTE</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Forma de Adquisición
                    </label>
                    <input
                      type="text"
                      value={formData['Forma de adquisición']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'Forma de adquisición': e.target.value })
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
                      type="number"
                      value={formData['Fecha de adquisición /movimiento']}
                      onChange={(e) =>
                        setFormData({
                          ...formData,
                          'Fecha de adquisición /movimiento': Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Valor de Adquisición
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData['Valor de adquisición /movimiento']}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        'Valor de adquisición /movimiento': Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Observaciones
                  </label>
                  <textarea
                    value={formData.Observaciones}
                    onChange={(e) =>
                      setFormData({ ...formData, Observaciones: e.target.value })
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

      {/* Label Generator */}
      <LabelGenerator
        isOpen={showLabelGenerator}
        onClose={() => {
          setShowLabelGenerator(false);
          setSelectedForLabels([]);
        }}
        items={items.filter((item) => selectedForLabels.includes(item._id))}
        tableName="Inmuebles"
        availableFields={[
          { key: 'Número de inventario', label: 'No. Inventario' },
          { key: 'Clave Armonizada', label: 'Clave Armonizada' },
          { key: 'Descripción del bien inmueble', label: 'Descripción' },
          { key: 'Ubicación', label: 'Ubicación' },
          { key: 'Uso o destino', label: 'Uso/Destino' },
          { key: 'Situación legal del bien inmueble', label: 'Situación Legal' },
          { key: 'Documento que ampara la propiedad del bien', label: 'Documento Propiedad' },
          { key: 'Número del documento que ampara la propiedad del bien', label: 'No. Documento' },
          { key: 'Forma de adquisición', label: 'Forma Adquisición' },
          { key: 'Fecha de adquisición /movimiento', label: 'Fecha Adquisición' },
          { key: 'Valor de adquisición /movimiento', label: 'Valor' },
        ]}
      />

      {/* Print Dialog */}
      <InventoryPrintDialog
        open={showPrintDialog}
        onClose={() => {
          setShowPrintDialog(false);
          setSelectedForLabels([]);
        }}
        inventoryType="inmuebles"
        data={items.filter((item) => selectedForLabels.includes(item._id))}
        columns={[
          { key: 'Número de inventario', label: 'No. Inventario' },
          { key: 'Clave Armonizada', label: 'Clave Armonizada' },
          { key: 'Descripción del bien inmueble', label: 'Descripción' },
          { key: 'Ubicación', label: 'Ubicación' },
          { key: 'Uso o destino', label: 'Uso/Destino' },
          { key: 'Situación legal del bien inmueble', label: 'Situación Legal' },
          { key: 'Valor de adquisición /movimiento', label: 'Valor' },
        ]}
      />
    </div>
  );
}