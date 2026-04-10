import { LabelGenerator } from '../components/LabelGenerator';
import { usePermissions } from '../hooks/usePermissions';
import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Search, Plus, Edit2, Trash2, X, Filter, Tag, Printer, Lock, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { Pagination } from '../components/Pagination';
import { ImageIndicator } from '../components/ImageIndicator';
import { InventoryPrintDialog } from '../components/InventoryPrintDialog';

interface Vehiculo {
  _id: string;
  'CLAVE ': string;
  Marca: string;
  Tipo: string;
  Color: string;
  Placas: string;
  'MatrÍcula': string;
  Serie: string;
  'No. de Motor': string;
  'Tarjeta de circulación': string;
  Verificación: string;
  Tenencia: string;
  'Estado fisico del vehículo': string;
  'No. De Factura': string;
  'Valor Factura': number;
  'Precio en libros': number;
  'Nombre del Resguardante': string;
  'Propiedad del Ayuntamiento / Comodato': string;
  'Ubicación': string;
  Observaciones: string;
}

const ITEMS_PER_PAGE = 20;

export default function VehiculosRender() {
  const [vehiculos, setVehiculos] = useState<Vehiculo[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [filterMarca, setFilterMarca] = useState('');
  const [filterTipo, setFilterTipo] = useState('');
  const [filterEstado, setFilterEstado] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedForLabels, setSelectedForLabels] = useState<string[]>([]);
  const [showLabelGenerator, setShowLabelGenerator] = useState(false);
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [loadingProgress, setLoadingProgress] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<Omit<Vehiculo, '_id'>>({
    'CLAVE ': '',
    Marca: '',
    Tipo: '',
    Color: '',
    Placas: '',
    'MatrÍcula': '',
    Serie: '',
    'No. de Motor': '',
    'Tarjeta de circulación': '',
    Verificación: '',
    Tenencia: '',
    'Estado fisico del vehículo': 'BUENO',
    'No. De Factura': '',
    'Valor Factura': 0,
    'Precio en libros': 0,
    'Nombre del Resguardante': '',
    'Propiedad del Ayuntamiento / Comodato': '',
    'Ubicación': '',
    Observaciones: '',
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
    loadVehiculos();
  }, []);

  const loadVehiculos = async () => {
    setLoading(true);
    setLoadingProgress('Cargando registros...');
    
    try {
      let allVehiculos: Vehiculo[] = [];
      let page = 1;
      const limit = 200;
      const MAX_PAGES = 50;
      let hasMore = true;

      while (hasMore && page <= MAX_PAGES) {
        setLoadingProgress(`Cargando página ${page}...`);
        const response = await api.getVehiculosRender({ page, limit });
        
        if (response.success && response.data && response.data.length > 0) {
          allVehiculos = [...allVehiculos, ...response.data];
          if (response.data.length < limit) {
            hasMore = false;
          } else {
            page++;
          }
        } else {
          hasMore = false;
        }
      }

      setVehiculos(allVehiculos);
      setLoadingProgress('');
      toast.success(`${allVehiculos.length} registros cargados correctamente`);
    } catch (error) {
      toast.error('Error al cargar vehículos');
      setLoadingProgress('');
    }
    
    setLoading(false);
  };

  const filteredVehiculos = vehiculos.filter((v) => {
    const search = searchTerm.toLowerCase();
    
    // Buscar en TODAS las columnas de la tabla
    return (
      v['CLAVE ']?.toLowerCase().includes(search) ||
      v['Marca']?.toLowerCase().includes(search) ||
      v['Tipo']?.toLowerCase().includes(search) ||
      v['Color']?.toLowerCase().includes(search) ||
      v['Placas']?.toLowerCase().includes(search) ||
      v['MatrÍcula']?.toLowerCase().includes(search) ||
      v['Serie']?.toLowerCase().includes(search) ||
      v['No. de Motor']?.toLowerCase().includes(search) ||
      v['Tarjeta de circulación']?.toLowerCase().includes(search) ||
      v['Verificación']?.toLowerCase().includes(search) ||
      v['Tenencia']?.toLowerCase().includes(search) ||
      v['Estado fisico del vehículo']?.toLowerCase().includes(search) ||
      v['No. De Factura']?.toLowerCase().includes(search) ||
      v['Valor Factura']?.toString().toLowerCase().includes(search) ||
      v['Precio en libros']?.toString().toLowerCase().includes(search) ||
      v['Nombre del Resguardante']?.toLowerCase().includes(search) ||
      v['Propiedad del Ayuntamiento / Comodato']?.toLowerCase().includes(search) ||
      v['Ubicación']?.toLowerCase().includes(search) ||
      v['Observaciones']?.toLowerCase().includes(search)
    );
  });

  const filteredVehiculosWithFilters = filteredVehiculos.filter((v) => {
    const marcaMatch = filterMarca ? v.Marca?.toLowerCase().includes(filterMarca.toLowerCase()) : true;
    const tipoMatch = filterTipo ? v.Tipo?.toLowerCase().includes(filterTipo.toLowerCase()) : true;
    const estadoMatch = filterEstado ? v['Estado fisico del vehículo'] === filterEstado : true;
    return marcaMatch && tipoMatch && estadoMatch;
  });

  const displayedVehiculos = searchTerm.trim() ? filteredVehiculosWithFilters : filteredVehiculosWithFilters.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  const totalPages = searchTerm.trim() ? 1 : Math.ceil(filteredVehiculosWithFilters.length / ITEMS_PER_PAGE);

  const handleOpenModal = (item?: Vehiculo) => {
    if (item) {
      setEditingId(item._id);
      setFormData({
        'CLAVE ': item['CLAVE '],
        Marca: item.Marca,
        Tipo: item.Tipo,
        Color: item.Color,
        Placas: item.Placas,
        'MatrÍcula': item['MatrÍcula'],
        Serie: item.Serie,
        'No. de Motor': item['No. de Motor'],
        'Tarjeta de circulación': item['Tarjeta de circulación'],
        Verificación: item.Verificación,
        Tenencia: item.Tenencia,
        'Estado fisico del vehículo': item['Estado fisico del vehículo'],
        'No. De Factura': item['No. De Factura'],
        'Valor Factura': item['Valor Factura'],
        'Precio en libros': item['Precio en libros'],
        'Nombre del Resguardante': item['Nombre del Resguardante'],
        'Propiedad del Ayuntamiento / Comodato': item['Propiedad del Ayuntamiento / Comodato'],
        'Ubicación': item['Ubicación'],
        Observaciones: item.Observaciones,
      });
    } else {
      setEditingId(null);
      setFormData({
        'CLAVE ': '',
        Marca: '',
        Tipo: '',
        Color: '',
        Placas: '',
        'MatrÍcula': '',
        Serie: '',
        'No. de Motor': '',
        'Tarjeta de circulación': '',
        Verificación: '',
        Tenencia: '',
        'Estado fisico del vehículo': 'BUENO',
        'No. De Factura': '',
        'Valor Factura': 0,
        'Precio en libros': 0,
        'Nombre del Resguardante': '',
        'Propiedad del Ayuntamiento / Comodato': '',
        'Ubicación': '',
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
        const response = await api.updateVehiculoRender(editingId, formData);
        if (response.success) {
          toast.success('Vehículo actualizado exitosamente');
          loadVehiculos();
          handleCloseModal();
        } else {
          toast.error('Error al actualizar el vehículo');
        }
      } else {
        const response = await api.createVehiculoRender(formData);
        if (response.success) {
          toast.success('Vehículo creado exitosamente');
          loadVehiculos();
          handleCloseModal();
        } else {
          toast.error('Error al crear el vehículo');
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm('¿Estás seguro de eliminar este vehículo?')) {
      const response = await api.deleteVehiculoRender(id);
      if (response.success) {
        toast.success('Vehículo eliminado exitosamente');
        loadVehiculos();
      } else {
        toast.error('Error al eliminar el vehículo');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <LoadingSpinner size="lg" text={loadingProgress || "Cargando vehículos..."} />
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
          <h1 className="text-3xl font-bold text-gray-900">Vehículos</h1>
          <p className="text-gray-500 mt-1">Parque vehicular municipal</p>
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

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
        <div className="relative mb-4">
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
            {Array.from(new Set(vehiculos.map(v => v.Marca).filter(Boolean))).sort().map(marca => (
              <option key={marca} value={marca}>{marca}</option>
            ))}
          </select>

          <select
            value={filterTipo}
            onChange={(e) => {
              setFilterTipo(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
          >
            <option value="">Todos los tipos</option>
            {Array.from(new Set(vehiculos.map(v => v.Tipo).filter(Boolean))).sort().map(tipo => (
              <option key={tipo} value={tipo}>{tipo}</option>
            ))}
          </select>

          <select
            value={filterEstado}
            onChange={(e) => {
              setFilterEstado(e.target.value);
              setCurrentPage(1);
            }}
            className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
          >
            <option value="">Todos los estados</option>
            <option value="BUENO">BUENO</option>
            <option value="REGULAR">REGULAR</option>
            <option value="MALO">MALO</option>
          </select>

          {(filterMarca || filterTipo || filterEstado) && (
            <button
              onClick={() => {
                setFilterMarca('');
                setFilterTipo('');
                setFilterEstado('');
                setCurrentPage(1);
              }}
              className="ml-auto text-sm text-cyan-600 hover:text-cyan-700 font-medium"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      </div>

      {/* Table */}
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
                      displayedVehiculos.every((v) => selectedForLabels.includes(v._id))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedForLabels([
                          ...new Set([...selectedForLabels, ...displayedVehiculos.map((v) => v._id)]),
                        ]);
                      } else {
                        setSelectedForLabels(
                          selectedForLabels.filter(
                            (id) => !displayedVehiculos.map((v) => v._id).includes(id)
                          )
                        );
                      }
                    }}
                    className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Clave</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Marca</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Tipo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Color</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Placas</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Matrícula</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Serie</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">No. Motor</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">T. Circulación</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Verificación</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Tenencia</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Estado Físico</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">No. Factura</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Valor Factura</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Precio Libros</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Resguardante</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Propiedad</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Ubicación</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Observaciones</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Imagen</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase whitespace-nowrap">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {displayedVehiculos.map((v, index) => (
                <motion.tr
                  key={v._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="hover:bg-gray-50"
                >
                  <td className="px-4 py-4">
                    <input
                      type="checkbox"
                      checked={selectedForLabels.includes(v._id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedForLabels([...selectedForLabels, v._id]);
                        } else {
                          setSelectedForLabels(selectedForLabels.filter((id) => id !== v._id));
                        }
                      }}
                      className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v['CLAVE ']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v.Marca}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v.Tipo}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v.Color}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v.Placas}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v['MatrÍcula']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v.Serie}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v['No. de Motor']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v['Tarjeta de circulación']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v['Verificación']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v['Tenencia']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      v['Estado fisico del vehículo'] === 'BUENO'
                        ? 'bg-green-100 text-green-800'
                        : v['Estado fisico del vehículo'] === 'REGULAR'
                        ? 'bg-yellow-100 text-yellow-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {v['Estado fisico del vehículo']}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v['No. De Factura']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${(v['Valor Factura'] || 0).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    ${(v['Precio en libros'] || 0).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v['Nombre del Resguardante']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v['Propiedad del Ayuntamiento / Comodato']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v['Ubicación']}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {v.Observaciones || 'Sin observaciones'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <ImageIndicator noResguardo={v['CLAVE ']} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    <div className="flex gap-2">
                      {perms.canEditVehiculos && (
                      <button
                        onClick={() => handleOpenModal(v)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Editar"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      )}
                      {perms.canDeleteVehiculos && (
                      <button
                        onClick={() => handleDelete(v._id)}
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
          {filteredVehiculosWithFilters.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              No se encontraron vehículos
            </div>
          )}
        </div>

        <Pagination
          currentPage={currentPage}
          totalPages={totalPages}
          totalItems={filteredVehiculosWithFilters.length}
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
                  {editingId ? 'Editar Vehículo' : 'Nuevo Vehículo'}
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
                      Clave
                    </label>
                    <input
                      type="text"
                      value={formData['CLAVE ']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'CLAVE ': e.target.value })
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
                      value={formData.Placas}
                      onChange={(e) =>
                        setFormData({ ...formData, Placas: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Matrícula
                    </label>
                    <input
                      type="text"
                      value={formData['MatrÍcula']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'MatrÍcula': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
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
                      Tipo
                    </label>
                    <input
                      type="text"
                      value={formData.Tipo}
                      onChange={(e) =>
                        setFormData({ ...formData, Tipo: e.target.value })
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
                      value={formData.Color}
                      onChange={(e) =>
                        setFormData({ ...formData, Color: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Serie
                    </label>
                    <input
                      type="text"
                      value={formData.Serie}
                      onChange={(e) =>
                        setFormData({ ...formData, Serie: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      No. de Motor
                    </label>
                    <input
                      type="text"
                      value={formData['No. de Motor']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'No. de Motor': e.target.value })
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
                    value={formData['Nombre del Resguardante']}
                    onChange={(e) =>
                      setFormData({ ...formData, 'Nombre del Resguardante': e.target.value })
                    }
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                    required
                  />
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tarjeta de Circulación
                    </label>
                    <input
                      type="text"
                      value={formData['Tarjeta de circulación']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'Tarjeta de circulación': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Verificación
                    </label>
                    <input
                      type="text"
                      value={formData.Verificación}
                      onChange={(e) =>
                        setFormData({ ...formData, Verificación: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Tenencia
                    </label>
                    <input
                      type="text"
                      value={formData.Tenencia}
                      onChange={(e) =>
                        setFormData({ ...formData, Tenencia: e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Estado Físico
                    </label>
                    <select
                      value={formData['Estado fisico del vehículo']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'Estado fisico del vehículo': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    >
                      <option value="BUENO">BUENO</option>
                      <option value="REGULAR">REGULAR</option>
                      <option value="MALO">MALO</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Propiedad
                    </label>
                    <input
                      type="text"
                      value={formData['Propiedad del Ayuntamiento / Comodato']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'Propiedad del Ayuntamiento / Comodato': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                </div>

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

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      No. de Factura
                    </label>
                    <input
                      type="text"
                      value={formData['No. De Factura']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'No. De Factura': e.target.value })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Valor Factura
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData['Valor Factura']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'Valor Factura': Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Precio en Libros
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formData['Precio en libros']}
                      onChange={(e) =>
                        setFormData({ ...formData, 'Precio en libros': Number(e.target.value) })
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 outline-none"
                      required
                    />
                  </div>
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
          items={vehiculos.filter((v) => selectedForLabels.includes(v._id))}
          tableName="Vehículos"
          availableFields={[
            { key: 'CLAVE ', label: 'Clave' },
            { key: 'Placas', label: 'Placas' },
            { key: 'MatrÍcula', label: 'Matrícula' },
            { key: 'Marca', label: 'Marca' },
            { key: 'Tipo', label: 'Tipo' },
            { key: 'Color', label: 'Color' },
            { key: 'Serie', label: 'Serie' },
            { key: 'No. de Motor', label: 'No. de Motor' },
            { key: 'Nombre del Resguardante', label: 'Resguardante' },
            { key: 'Estado fisico del vehículo', label: 'Estado Físico' },
            { key: 'Ubicación', label: 'Ubicación' },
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
          inventoryType="vehiculos"
          data={vehiculos.filter((v) => selectedForLabels.includes(v._id))}
          columns={[
            { key: 'CLAVE ', label: 'Clave' },
            { key: 'Marca', label: 'Marca' },
            { key: 'Tipo', label: 'Tipo' },
            { key: 'Color', label: 'Color' },
            { key: 'Placas', label: 'Placas' },
            { key: 'MatrÍcula', label: 'Matrícula' },
            { key: 'Serie', label: 'Serie' },
            { key: 'No. de Motor', label: 'No. Motor' },
            { key: 'Estado fisico del vehículo', label: 'Estado Físico' },
            { key: 'Nombre del Resguardante', label: 'Resguardante' },
            { key: 'Propiedad del Ayuntamiento / Comodato', label: 'Propiedad' },
            { key: 'Ubicación', label: 'Ubicación' },
            { key: 'Observaciones', label: 'Observaciones' },
          ]}
        />
      )}
    </div>
  );
}