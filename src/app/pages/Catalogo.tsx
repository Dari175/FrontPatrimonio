import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Search, Book, Plus, Edit2, Trash2, Lock, X, Tag, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { LabelGenerator } from '../components/LabelGenerator';
import { usePermissions } from '../hooks/usePermissions';

interface Catalogo {
  _id: string;
  subcuenta_clave: string;
  subcuenta_descripcion: string;
  clasificador_codigo: number;
  clasificador_descripcion: string;
}

const ITEMS_PER_PAGE = 20;

export default function Catalogo() {
  const [items, setItems] = useState<Catalogo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedForLabels, setSelectedForLabels] = useState<string[]>([]);
  const [showLabelGenerator, setShowLabelGenerator] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<Omit<Catalogo, '_id'>>({
    subcuenta_clave: '',
    subcuenta_descripcion: '',
    clasificador_codigo: 0,
    clasificador_descripcion: '',
  });

  const perms = usePermissions();

  // Verificar permiso de acceso al módulo
  if (!perms.canViewCatalogo) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <Lock className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Acceso Denegado</h2>
        <p className="text-gray-600 max-w-md">
          No tienes permisos para acceder al módulo de <strong>Catálogo de Bienes</strong>.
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
    const response = await api.getCatalogos();
    if (response.success && response.data) {
      setItems(response.data);
    } else {
      toast.error('Error al cargar catálogo');
    }
    setLoading(false);
  };

  const filteredItems = items.filter((item) => {
    const search = searchTerm.toLowerCase();
    
    // Buscar en TODAS las columnas de la tabla
    return (
      item.subcuenta_clave?.toLowerCase().includes(search) ||
      item.subcuenta_descripcion?.toLowerCase().includes(search) ||
      item.clasificador_codigo?.toString().toLowerCase().includes(search) ||
      item.clasificador_descripcion?.toLowerCase().includes(search)
    );
  });

  // Si hay búsqueda activa, mostrar TODOS los resultados sin paginación
  const displayedItems = searchTerm.trim() ? filteredItems : filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );
  
  const totalPages = searchTerm.trim() ? 1 : Math.ceil(filteredItems.length / ITEMS_PER_PAGE);

  const handleOpenModal = (item?: Catalogo) => {
    if (item) {
      setEditingId(item._id);
      setFormData({
        subcuenta_clave: item.subcuenta_clave,
        subcuenta_descripcion: item.subcuenta_descripcion,
        clasificador_codigo: item.clasificador_codigo,
        clasificador_descripcion: item.clasificador_descripcion,
      });
    } else {
      setEditingId(null);
      setFormData({
        subcuenta_clave: '',
        subcuenta_descripcion: '',
        clasificador_codigo: 0,
        clasificador_descripcion: '',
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
        const response = await api.updateCatalogo(editingId, formData);
        if (response.success) {
          toast.success('Catálogo actualizado exitosamente');
          loadItems();
          handleCloseModal();
        } else {
          toast.error('Error al actualizar el catálogo');
        }
      } else {
        const response = await api.createCatalogo(formData);
        if (response.success) {
          toast.success('Catálogo creado exitosamente');
          loadItems();
          handleCloseModal();
        } else {
          toast.error('Error al crear el catálogo');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar este registro del catálogo?')) {
      const response = await api.deleteCatalogo(id);
      if (response.success) {
        toast.success('Catálogo eliminado exitosamente');
        loadItems();
      } else {
        toast.error('Error al eliminar el catálogo');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" text="Cargando catálogo..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-xl flex items-center justify-center">
            <Book className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Catálogo</h1>
            <p className="text-gray-500 mt-1">Catálogo de clasificación armonizada</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {selectedForLabels.length > 0 && (
            <button
              onClick={() => setShowLabelGenerator(true)}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-purple-500 to-purple-600 text-white rounded-lg hover:from-purple-600 hover:to-purple-700 transition-all shadow-lg"
            >
              <Tag className="w-5 h-5" />
              Generar {selectedForLabels.length} Etiqueta{selectedForLabels.length > 1 ? 's' : ''}
            </button>
          )}
          {perms.canCreateCatalogo && (
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Agregar Registro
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
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Clave Subcuenta
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Descripción Subcuenta
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Código Clasificador
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Descripción Clasificador
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Acciones
                </th>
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
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-cyan-600">
                    {item.subcuenta_clave}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {item.subcuenta_descripcion}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {item.clasificador_codigo}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900">
                    {item.clasificador_descripcion}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex gap-2">
                      {perms.canEditCatalogo && (
                        <button
                          onClick={() => handleOpenModal(item)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                      )}
                      {perms.canDeleteCatalogo && (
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
            <div className="text-center py-12 text-gray-500">
              No se encontraron resultados
            </div>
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
                  {editingId ? 'Editar Catálogo' : 'Nuevo Catálogo'}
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
                    Clave de Subcuenta
                  </label>
                  <input
                    type="text"
                    value={formData.subcuenta_clave}
                    onChange={(e) =>
                      setFormData({ ...formData, subcuenta_clave: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción de Subcuenta
                  </label>
                  <textarea
                    value={formData.subcuenta_descripcion}
                    onChange={(e) =>
                      setFormData({ ...formData, subcuenta_descripcion: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    rows={3}
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Código del Clasificador
                  </label>
                  <input
                    type="number"
                    value={formData.clasificador_codigo}
                    onChange={(e) =>
                      setFormData({ ...formData, clasificador_codigo: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Descripción del Clasificador
                  </label>
                  <textarea
                    value={formData.clasificador_descripcion}
                    onChange={(e) =>
                      setFormData({ ...formData, clasificador_descripcion: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    rows={3}
                    required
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
        tableName="Catálogo"
        availableFields={[
          { key: 'subcuenta_clave', label: 'Clave Subcuenta' },
          { key: 'subcuenta_descripcion', label: 'Descripción Subcuenta' },
          { key: 'clasificador_codigo', label: 'Código Clasificador' },
          { key: 'clasificador_descripcion', label: 'Descripción Clasificador' },
        ]}
      />
    </div>
  );
}