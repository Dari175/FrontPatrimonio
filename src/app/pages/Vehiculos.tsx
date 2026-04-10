import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Plus, Edit2, Trash2, Search, X, Tag, Printer, Lock } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { LabelGenerator } from '../components/LabelGenerator';
import { InventoryPrintDialog } from '../components/InventoryPrintDialog';
import { usePermissions } from '../hooks/usePermissions';

interface Vehiculo {
  id: number;
  numero_inventario: string;
  descripcion: string;
  id_area: number;
  id_estado: number;
  observaciones?: string;
  placas: string;
  marca: string;
  modelo: string;
  anio: number;
  numero_serie: string;
  color: string;
  area?: string;
  estado?: string;
}

interface Area {
  id: number;
  nombre: string;
}

interface Estado {
  id: number;
  nombre: string;
}

const ITEMS_PER_PAGE = 20;

export default function Vehiculos() {
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [areas, setAreas] = useState<Area[]>([]);
  const [estados, setEstados] = useState<Estado[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingVehiculo, setEditingVehiculo] = useState<Vehiculo | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedForLabels, setSelectedForLabels] = useState<number[]>([]);
  const [showLabelGenerator, setShowLabelGenerator] = useState(false);
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [formData, setFormData] = useState({
    numero_inventario: '',
    descripcion: '',
    id_area: 0,
    id_estado: 1,
    observaciones: '',
    placas: '',
    marca: '',
    modelo: '',
    anio: new Date().getFullYear(),
    numero_serie: '',
    color: '',
  });

  const perms = usePermissions();

  // Verificar permiso de acceso al módulo
  if (!perms.canViewVehiculos) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <Lock className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Acceso Denegado</h2>
        <p className="text-gray-600 max-w-md">
          No tienes permisos para acceder al módulo de <strong>Vehículos</strong>.
          Contacta al administrador del sistema para solicitar acceso.
        </p>
      </div>
    );
  }

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [vehiculosRes, areasRes, estadosRes] = await Promise.all([
      api.getVehiculos(),
      api.getAreas(),
      api.getEstados(),
    ]);

    if (vehiculosRes.success && vehiculosRes.data)
      setVehiculos(vehiculosRes.data);
    if (areasRes.success && areasRes.data) setAreas(areasRes.data);
    if (estadosRes.success && estadosRes.data) setEstados(estadosRes.data);
    setLoading(false);
  };

  const filteredVehiculos = vehiculos.filter((vehiculo) => {
    const search = searchQuery.toLowerCase();
    return (
      vehiculo.marca?.toLowerCase().includes(search) ||
      vehiculo.modelo?.toLowerCase().includes(search) ||
      vehiculo.placas?.toLowerCase().includes(search) ||
      vehiculo.numero_inventario?.toLowerCase().includes(search) ||
      vehiculo.color?.toLowerCase().includes(search) ||
      vehiculo.area?.toLowerCase().includes(search)
    );
  });

  // Si hay búsqueda activa, mostrar TODOS los resultados sin paginación
  const displayedVehiculos = searchQuery.trim() ? filteredVehiculos : filteredVehiculos.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );
  
  const totalPages = searchQuery.trim() ? 1 : Math.ceil(filteredVehiculos.length / ITEMS_PER_PAGE);

  const handleOpenModal = (vehiculo?: Vehiculo) => {
    if (vehiculo) {
      setEditingVehiculo(vehiculo);
      setFormData({
        numero_inventario: vehiculo.numero_inventario,
        descripcion: vehiculo.descripcion,
        id_area: vehiculo.id_area,
        id_estado: vehiculo.id_estado,
        observaciones: vehiculo.observaciones || '',
        placas: vehiculo.placas,
        marca: vehiculo.marca,
        modelo: vehiculo.modelo,
        anio: vehiculo.anio,
        numero_serie: vehiculo.numero_serie,
        color: vehiculo.color,
      });
    } else {
      setEditingVehiculo(null);
      setFormData({
        numero_inventario: '',
        descripcion: '',
        id_area: 0,
        id_estado: 1,
        observaciones: '',
        placas: '',
        marca: '',
        modelo: '',
        anio: new Date().getFullYear(),
        numero_serie: '',
        color: '',
      });
    }
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setEditingVehiculo(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const response = editingVehiculo
      ? await api.updateVehiculo(editingVehiculo.id, formData)
      : await api.createVehiculo(formData);

    if (response.success) {
      toast.success(response.message || 'Operación exitosa');
      handleCloseModal();
      loadData();
    } else {
      toast.error(response.message || 'Error en la operación');
    }
  };

  const handleDelete = async (id: number) => {
    if (confirm('¿Estás seguro de eliminar este vehículo?')) {
      const response = await api.deleteVehiculo(id);
      if (response.success) {
        toast.success('Vehículo eliminado correctamente');
        loadData();
      } else {
        toast.error(response.message || 'Error al eliminar');
      }
    }
  };

  const getEstadoColor = (estado?: string) => {
    switch (estado) {
      case 'Activo':
        return 'bg-green-100 text-green-800';
      case 'Baja':
        return 'bg-red-100 text-red-800';
      case 'Reparacion':
        return 'bg-yellow-100 text-yellow-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" text="Cargando vehículos..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Vehículos</h1>
          <p className="text-gray-500 mt-1">Gestión de vehículos municipales</p>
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
          {perms.canCreateVehiculos && (
            <button
              onClick={() => handleOpenModal()}
              className="flex items-center gap-2 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
            >
              <Plus className="w-5 h-5" />
              Agregar Vehículo
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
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
                      displayedVehiculos.length > 0 &&
                      displayedVehiculos.every((v) => selectedForLabels.includes(v.id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedForLabels([
                          ...selectedForLabels,
                          ...displayedVehiculos.filter((v) => !selectedForLabels.includes(v.id)).map((v) => v.id),
                        ]);
                      } else {
                        setSelectedForLabels(
                          selectedForLabels.filter((id) => !displayedVehiculos.find((v) => v.id === id))
                        );
                      }
                    }}
                    className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  No. Inventario
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Placas
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Marca
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Modelo
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Año
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Color
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  No. Serie
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Descripción
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Área
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Estado
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Observaciones
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">
                  Acciones
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {displayedVehiculos.map((vehiculo, index) => (
                <motion.tr
                  key={vehiculo.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="hover:bg-gray-50"
                >
                  <td className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={selectedForLabels.includes(vehiculo.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedForLabels([...selectedForLabels, vehiculo.id]);
                        } else {
                          setSelectedForLabels(selectedForLabels.filter((id) => id !== vehiculo.id));
                        }
                      }}
                      className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {vehiculo.numero_inventario}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                    {vehiculo.placas}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {vehiculo.marca}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {vehiculo.modelo}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {vehiculo.anio}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {vehiculo.color}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {vehiculo.numero_serie}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {vehiculo.descripcion}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {vehiculo.area || 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${getEstadoColor(vehiculo.estado)}`}>
                      {vehiculo.estado || 'N/A'}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                    {vehiculo.observaciones || 'Sin observaciones'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleOpenModal(vehiculo)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(vehiculo.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
          {filteredVehiculos.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No se encontraron vehículos
            </div>
          )}
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredVehiculos.length}
          itemsPerPage={ITEMS_PER_PAGE}
          onPageChange={setCurrentPage}
        />
      </div>

      {/* Modal Create/Edit */}
      <AnimatePresence>
        {modalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-xl shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
                <h2 className="text-xl font-semibold text-gray-900">
                  {editingVehiculo ? 'Editar Vehículo' : 'Nuevo Vehículo'}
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
                      No. Inventario
                    </label>
                    <input
                      type="text"
                      value={formData.numero_inventario}
                      onChange={(e) =>
                        setFormData({ ...formData, numero_inventario: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Placas
                    </label>
                    <input
                      type="text"
                      value={formData.placas}
                      onChange={(e) =>
                        setFormData({ ...formData, placas: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Marca
                    </label>
                    <input
                      type="text"
                      value={formData.marca}
                      onChange={(e) =>
                        setFormData({ ...formData, marca: e.target.value })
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
                      value={formData.modelo}
                      onChange={(e) =>
                        setFormData({ ...formData, modelo: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Año
                    </label>
                    <input
                      type="number"
                      value={formData.anio}
                      onChange={(e) =>
                        setFormData({ ...formData, anio: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Color
                    </label>
                    <input
                      type="text"
                      value={formData.color}
                      onChange={(e) =>
                        setFormData({ ...formData, color: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Número de Serie
                  </label>
                  <input
                    type="text"
                    value={formData.numero_serie}
                    onChange={(e) =>
                      setFormData({ ...formData, numero_serie: e.target.value })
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
                    value={formData.descripcion}
                    onChange={(e) =>
                      setFormData({ ...formData, descripcion: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    rows={2}
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Área
                    </label>
                    <select
                      value={formData.id_area}
                      onChange={(e) =>
                        setFormData({ ...formData, id_area: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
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
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Estado
                    </label>
                    <select
                      value={formData.id_estado}
                      onChange={(e) =>
                        setFormData({ ...formData, id_estado: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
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
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Observaciones
                  </label>
                  <textarea
                    value={formData.observaciones}
                    onChange={(e) =>
                      setFormData({ ...formData, observaciones: e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    rows={2}
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 bg-cyan-600 text-white rounded-lg hover:bg-cyan-700 transition-colors"
                  >
                    {editingVehiculo ? 'Actualizar' : 'Crear'}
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
        items={vehiculos.filter((v) => selectedForLabels.includes(v.id))}
        tableName="Vehículos"
        availableFields={[
          { key: 'numero_inventario', label: 'No. Inventario' },
          { key: 'placas', label: 'Placas' },
          { key: 'marca', label: 'Marca' },
          { key: 'modelo', label: 'Modelo' },
          { key: 'anio', label: 'Año' },
          { key: 'color', label: 'Color' },
          { key: 'numero_serie', label: 'No. Serie' },
          { key: 'descripcion', label: 'Descripción' },
        ]}
      />

      {/* Inventory Print Dialog */}
      <InventoryPrintDialog
        open={showPrintDialog}
        onClose={() => {
          setShowPrintDialog(false);
          setSelectedForLabels([]);
        }}
        inventoryType="vehiculos"
        data={vehiculos.filter((v) => selectedForLabels.includes(v.id))}
        columns={[
          { key: 'numero_inventario', label: 'No. Inventario' },
          { key: 'placas', label: 'Placas' },
          { key: 'marca', label: 'Marca' },
          { key: 'modelo', label: 'Modelo' },
          { key: 'anio', label: 'Año' },
          { key: 'color', label: 'Color' },
          { key: 'numero_serie', label: 'No. Serie' },
          { key: 'descripcion', label: 'Descripción' },
        ]}
      />
    </div>
  );
}