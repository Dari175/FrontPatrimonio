import { LabelGenerator } from '../components/LabelGenerator';
import { usePermissions } from '../hooks/usePermissions';
import { useEffect, useState, useMemo } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Search, Plus, Edit2, Trash2, Lock, X, Filter, Tag, Printer, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { InventoryPrintDialog } from '../components/InventoryPrintDialog';
import { ImageIndicator } from '../components/ImageIndicator';

interface Balistico {
  _id: string;
  'Nombre del resguardante': string;
  Unidad: number;
  'Descripción': string;
  Marca: string;
  Modelo: string;
  'No. Serie': string;
  Observaciones: string;
}

const ITEMS_PER_PAGE = 20;

export default function Balistico() {
  const [items, setItems] = useState<Balistico[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [filterMarca, setFilterMarca] = useState('');
  const [filterUnidad, setFilterUnidad] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedForLabels, setSelectedForLabels] = useState<string[]>([]);
  const [showLabelGenerator, setShowLabelGenerator] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState('');
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [expandedSeries, setExpandedSeries] = useState<Set<string>>(new Set());
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<Omit<Balistico, '_id'>>({
    'Nombre del resguardante': '',
    Unidad: 1,
    'Descripción': '',
    Marca: '',
    Modelo: '',
    'No. Serie': '',
    Observaciones: '',
  });

  const perms = usePermissions();

  // Verificar permiso de acceso al módulo
  if (!perms.canViewBalistico) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <Lock className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Acceso Denegado</h2>
        <p className="text-gray-600 max-w-md">
          No tienes permisos para acceder al módulo de <strong>Material Balístico</strong>.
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
      let allItems: Balistico[] = [];
      let page = 1;
      const limit = 200;
      const MAX_PAGES = 50;
      let hasMore = true;

      while (hasMore && page <= MAX_PAGES) {
        setLoadingProgress(`Cargando página ${page}...`);
        const response = await api.getBalistico({ page, limit });
        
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
      toast.error('Error al cargar equipo balístico');
      setLoadingProgress('');
    }
    
    setLoading(false);
  };

  // Búsqueda global sobre TODOS los registros
  const filteredItems = items.filter((item) => {
    const search = searchTerm.toLowerCase();
    
    return (
      item['Nombre del resguardante']?.toLowerCase().includes(search) ||
      item.Unidad?.toString().toLowerCase().includes(search) ||
      item['Descripción']?.toLowerCase().includes(search) ||
      item.Marca?.toLowerCase().includes(search) ||
      item.Modelo?.toLowerCase().includes(search) ||
      item['No. Serie']?.toLowerCase().includes(search) ||
      item.Observaciones?.toLowerCase().includes(search)
    );
  });

  // Si hay búsqueda activa, mostrar TODOS los resultados sin paginación
  const displayedItems = searchTerm.trim() ? filteredItems : filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );
  
  const totalPages = searchTerm.trim() ? 1 : Math.ceil(filteredItems.length / ITEMS_PER_PAGE);

  const handleOpenModal = (item?: Balistico) => {
    if (item) {
      setEditingId(item._id);
      setFormData({
        'Nombre del resguardante': item['Nombre del resguardante'],
        Unidad: item.Unidad,
        'Descripción': item['Descripción'],
        Marca: item.Marca,
        Modelo: item.Modelo,
        'No. Serie': item['No. Serie'],
        Observaciones: item.Observaciones,
      });
    } else {
      setEditingId(null);
      setFormData({
        'Nombre del resguardante': '',
        Unidad: 1,
        'Descripción': '',
        Marca: '',
        Modelo: '',
        'No. Serie': '',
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
        const response = await api.updateBalistico(editingId, formData);
        if (response.success) {
          toast.success('Equipo balístico actualizado exitosamente');
          loadItems();
          handleCloseModal();
        } else {
          toast.error('Error al actualizar el equipo balístico');
        }
      } else {
        const response = await api.createBalistico(formData);
        if (response.success) {
          toast.success('Equipo balístico creado exitosamente');
          loadItems();
          handleCloseModal();
        } else {
          toast.error('Error al crear el equipo balístico');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar este equipo balístico?')) {
      const response = await api.deleteBalistico(id);
      if (response.success) {
        toast.success('Equipo balístico eliminado exitosamente');
        loadItems();
      } else {
        toast.error('Error al eliminar el equipo balístico');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <LoadingSpinner size="lg" text={loadingProgress || "Cargando equipo balístico..."} />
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
          <h1 className="text-3xl font-bold text-gray-900">Equipo Balístico</h1>
          <p className="text-gray-500 mt-1">Equipo balístico y chalecos</p>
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
          {perms.canCreateBalistico && (
          <button
            onClick={() => handleOpenModal()}
            className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
          >
            <Plus className="w-5 h-5" />
            Agregar Equipo
          </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1); // Reset a página 1 al buscar
            }}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
            placeholder="Buscar en todos los registros..."
          />
        </div>

        {/* Filtros Avanzados */}
        <div className="flex items-center gap-3 pt-3 border-t border-gray-200">
          <Filter className="w-4 h-4 text-gray-500" />
          <span className="text-sm font-medium text-gray-700">Filtros:</span>
          
          <select
            value={filterMarca}
            onChange={(e) => {
              setFilterMarca(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
          >
            <option value="">Todas las marcas</option>
            {Array.from(new Set(items.map(item => item.Marca).filter(Boolean))).map(marca => (
              <option key={marca} value={marca}>{marca}</option>
            ))}
          </select>

          <select
            value={filterUnidad}
            onChange={(e) => {
              setFilterUnidad(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
          >
            <option value="">Todas las unidades</option>
            {Array.from(new Set(items.map(item => item.Unidad.toString()).filter(Boolean))).sort().map(unidad => (
              <option key={unidad} value={unidad}>{unidad} unidades</option>
            ))}
          </select>

          {(filterMarca || filterUnidad) && (
            <button
              onClick={() => {
                setFilterMarca('');
                setFilterUnidad('');
                setCurrentPage(1);
              }}
              className="ml-auto text-sm text-cyan-600 hover:text-cyan-700 font-medium"
            >
              Limpiar filtros
            </button>
          )}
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
                          ...new Set([...selectedForLabels, ...displayedItems.map((i) => i._id)]),
                        ]);
                      } else {
                        setSelectedForLabels(
                          selectedForLabels.filter(
                            (id) => !displayedItems.map((i) => i._id).includes(id)
                          )
                        );
                      }
                    }}
                    className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Resguardante</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Unidades</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Descripción</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Marca</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Modelo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">No. Serie</th>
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
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {item['Nombre del resguardante']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.Unidad}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {item['Descripción']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.Marca}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.Modelo}
                  </td>
                  <td className="px-4 py-4 text-xs text-gray-700">
                    {(() => {
                      const series = item['No. Serie']?.split(',').map(s => s.trim()).filter(Boolean) || [];
                      if (series.length === 0) return 'S/N';
                      if (series.length <= 2) return item['No. Serie'];
                      return (
                        <div className="space-y-1">
                          <div>{series.slice(0, 2).join(', ')}</div>
                          <div
                            className="text-cyan-600 font-medium cursor-pointer"
                            onClick={() => {
                              const currentSet = new Set(expandedSeries);
                              if (currentSet.has(item._id)) {
                                currentSet.delete(item._id);
                              } else {
                                currentSet.add(item._id);
                              }
                              setExpandedSeries(currentSet);
                            }}
                          >
                            +{series.length - 2} más
                          </div>
                          {expandedSeries.has(item._id) && (
                            <div className="bg-gray-50 p-3 rounded-lg mt-1">
                              <p className="text-gray-900 whitespace-pre-wrap break-words">
                                {series.join(', ')}
                              </p>
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {item.Observaciones || 'Sin observaciones'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <ImageIndicator noResguardo={item._id} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex gap-2">
                      {perms.canEditBalistico && (
                      <button
                        onClick={() => handleOpenModal(item)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      )}
                      {perms.canDeleteBalistico && (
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
            <div className="text-center py-12 text-gray-500">No se encontraron equipos</div>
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
              className="bg-white rounded-xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">
                  {editingId ? 'Editar Equipo Balístico' : 'Nuevo Equipo Balístico'}
                </h2>
                <button
                  onClick={handleCloseModal}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción
                  </label>
                  <input
                    type="text"
                    value={formData['Descripción']}
                    onChange={(e) =>
                      setFormData({ ...formData, 'Descripción': e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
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
                      value={formData.Marca}
                      onChange={(e) =>
                        setFormData({ ...formData, Marca: e.target.value })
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
                      value={formData.Modelo}
                      onChange={(e) =>
                        setFormData({ ...formData, Modelo: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    No. Serie (separados por comas)
                  </label>
                  <input
                    type="text"
                    value={formData['No. Serie']}
                    onChange={(e) =>
                      setFormData({ ...formData, 'No. Serie': e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    placeholder="280090037, 280090038, 280090039..."
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Unidades
                  </label>
                  <input
                    type="number"
                    value={formData.Unidad}
                    onChange={(e) =>
                      setFormData({ ...formData, Unidad: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    min="1"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Nombre del Resguardante
                  </label>
                  <input
                    type="text"
                    value={formData['Nombre del resguardante']}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        'Nombre del resguardante': e.target.value,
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

      {/* Generador de Etiquetas */}
      {showLabelGenerator && (
        <LabelGenerator
          isOpen={showLabelGenerator}
          onClose={() => {
            setShowLabelGenerator(false);
            setSelectedForLabels([]);
          }}
          items={items.filter((item) => selectedForLabels.includes(item._id))}
          tableName="Balístico"
          availableFields={[
            { key: 'Descripción', label: 'Descripción' },
            { key: 'Marca', label: 'Marca' },
            { key: 'Modelo', label: 'Modelo' },
            { key: 'No. Serie', label: 'No. Serie' },
            { key: 'Unidad', label: 'Unidades' },
            { key: 'Nombre del resguardante', label: 'Resguardante' },
            { key: 'Observaciones', label: 'Observaciones' },
          ]}
        />
      )}

      {/* Diálogo de Impresión */}
      {showPrintDialog && (
        <InventoryPrintDialog
          open={showPrintDialog}
          onClose={() => {
            setShowPrintDialog(false);
            setSelectedForLabels([]);
          }}
          inventoryType="balistico"
          data={items.filter((item) => selectedForLabels.includes(item._id))}
          columns={[
            { key: 'Descripción', label: 'Descripción' },
            { key: 'Marca', label: 'Marca' },
            { key: 'Modelo', label: 'Modelo' },
            { key: 'No. Serie', label: 'No. Serie' },
            { key: 'Unidad', label: 'Unidades' },
            { key: 'Nombre del resguardante', label: 'Resguardante' },
            { key: 'Observaciones', label: 'Observaciones' },
          ]}
        />
      )}
    </div>
  );
}