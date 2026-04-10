import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Plus, Edit, Trash2, Package, Search, Filter } from 'lucide-react';
import { Modal } from '../components/Modal';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { motion } from 'motion/react';

interface Bien {
  id: number;
  numero_inventario: string;
  descripcion: string;
  id_area: number;
  id_tipo_bien: number;
  id_estado: number;
  observaciones?: string;
  area?: string;
  tipo_bien?: string;
  estado?: string;
}

interface Area {
  id: number;
  nombre: string;
}

interface TipoBien {
  id: number;
  nombre: string;
}

interface Estado {
  id: number;
  nombre: string;
}

export default function Bienes() {
  const [bienes, setBienes] = useState<Bien[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [tipos, setTipos] = useState<TipoBien[]>([]);
  const [estados, setEstados] = useState<Estado[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingBien, setEditingBien] = useState<Bien | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    numero_inventario: '',
    descripcion: '',
    id_area: 0,
    id_tipo_bien: 1,
    id_estado: 1,
    observaciones: '',
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [bienesRes, areasRes, tiposRes, estadosRes] = await Promise.all([
      api.getBienes(),
      api.getAreas(),
      api.getTiposBien(),
      api.getEstados(),
    ]);

    if (bienesRes.success && bienesRes.data) setBienes(bienesRes.data);
    if (areasRes.success && areasRes.data) setAreas(areasRes.data);
    if (tiposRes.success && tiposRes.data) setTipos(tiposRes.data);
    if (estadosRes.success && estadosRes.data) setEstados(estadosRes.data);
    setLoading(false);
  };

  const handleSearch = async () => {
    if (searchQuery.trim()) {
      const response = await api.searchBienes(searchQuery);
      if (response.success && response.data) {
        setBienes(response.data);
      }
    } else {
      loadData();
    }
  };

  const handleOpenModal = (bien?: Bien) => {
    if (bien) {
      setEditingBien(bien);
      setFormData({
        numero_inventario: bien.numero_inventario,
        descripcion: bien.descripcion,
        id_area: bien.id_area,
        id_tipo_bien: bien.id_tipo_bien,
        id_estado: bien.id_estado,
        observaciones: bien.observaciones || '',
      });
    } else {
      setEditingBien(null);
      setFormData({
        numero_inventario: '',
        descripcion: '',
        id_area: 0,
        id_tipo_bien: 1,
        id_estado: 1,
        observaciones: '',
      });
    }
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingBien(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const response = editingBien
      ? await api.updateBien(editingBien.id, formData)
      : await api.createBien(formData);

    if (response.success) {
      toast.success(response.message || 'Operación exitosa');
      handleCloseModal();
      loadData();
    } else {
      toast.error(response.message || 'Error en la operación');
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('¿Estás seguro de eliminar este bien?')) {
      const response = await api.deleteBien(id);
      if (response.success) {
        toast.success('Bien eliminado correctamente');
        loadData();
      } else {
        toast.error(response.message || 'Error al eliminar');
      }
    }
  };

  const getEstadoColor = (estado?: string) => {
    switch (estado) {
      case 'Activo':
        return 'bg-green-50 text-green-700';
      case 'Baja':
        return 'bg-red-50 text-red-700';
      case 'Reparacion':
        return 'bg-yellow-50 text-yellow-700';
      default:
        return 'bg-gray-50 text-gray-700';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Bienes</h1>
          <p className="text-gray-500 mt-1">
            Gestión de inventario de bienes municipales
          </p>
        </div>
        <button
          onClick={() => handleOpenModal()}
          className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-lg hover:from-cyan-600 hover:to-cyan-700 transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          Nuevo Bien
        </button>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
        <div className="flex gap-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="Buscar por número de inventario o descripción..."
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
            />
          </div>
          <button
            onClick={handleSearch}
            className="px-6 py-2 bg-cyan-500 text-white rounded-lg hover:bg-cyan-600 transition-colors"
          >
            Buscar
          </button>
          <button
            onClick={() => {
              setSearchQuery('');
              loadData();
            }}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
          >
            Limpiar
          </button>
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner text="Cargando bienes..." />
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    No. Inventario
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Descripción
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Área
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-4 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {bienes.map((bien) => (
                  <motion.tr
                    key={bien.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-gradient-to-br from-cyan-500 to-cyan-600 rounded-lg flex items-center justify-center">
                          <Package className="w-5 h-5 text-white" />
                        </div>
                        <div className="font-medium text-gray-900">
                          {bien.numero_inventario}
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-600">
                      {bien.descripcion}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-sm">
                        {bien.tipo_bien || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                      {bien.area || 'N/A'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-3 py-1 rounded-full text-sm ${getEstadoColor(
                          bien.estado
                        )}`}
                      >
                        {bien.estado || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleOpenModal(bien)}
                          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                        >
                          <Edit className="w-4 h-4 text-gray-600" />
                        </button>
                        <button
                          onClick={() => handleDelete(bien.id)}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}

                {bienes.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-6 py-12 text-center text-gray-400"
                    >
                      No hay bienes registrados
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        title={editingBien ? 'Editar Bien' : 'Nuevo Bien'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                No. Inventario
              </label>
              <input
                type="text"
                value={formData.numero_inventario}
                onChange={(e) =>
                  setFormData({ ...formData, numero_inventario: e.target.value })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Tipo de Bien
              </label>
              <select
                value={formData.id_tipo_bien}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    id_tipo_bien: Number(e.target.value),
                  })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
              >
                {tipos.map((tipo) => (
                  <option key={tipo.id} value={tipo.id}>
                    {tipo.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Descripción
            </label>
            <textarea
              value={formData.descripcion}
              onChange={(e) =>
                setFormData({ ...formData, descripcion: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none resize-none"
              rows={3}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Área
              </label>
              <select
                value={formData.id_area}
                onChange={(e) =>
                  setFormData({ ...formData, id_area: Number(e.target.value) })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
                required
              >
                <option value={0}>Seleccionar área</option>
                {areas.map((area) => (
                  <option key={area.id} value={area.id}>
                    {area.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Estado
              </label>
              <select
                value={formData.id_estado}
                onChange={(e) =>
                  setFormData({ ...formData, id_estado: Number(e.target.value) })
                }
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
              >
                {estados.map((estado) => (
                  <option key={estado.id} value={estado.id}>
                    {estado.nombre}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Observaciones
            </label>
            <textarea
              value={formData.observaciones}
              onChange={(e) =>
                setFormData({ ...formData, observaciones: e.target.value })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none resize-none"
              rows={2}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={handleCloseModal}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-lg hover:from-cyan-600 hover:to-cyan-700 transition-all"
            >
              {editingBien ? 'Guardar' : 'Crear'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}