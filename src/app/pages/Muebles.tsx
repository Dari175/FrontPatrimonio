import { useEffect, useState, useMemo } from 'react';
import { api } from '../services/api';
import { Plus, Edit2, Trash2, Search, Armchair, Tag, Printer, Lock } from 'lucide-react';
import { Modal } from '../components/Modal';
import { MuebleForm } from '../components/MuebleForm';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { toast } from 'sonner';
import { motion } from 'motion/react';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { EmptyState } from '../components/EmptyState';
import { Pagination } from '../components/Pagination';
import { LabelGenerator } from '../components/LabelGenerator';
import { usePermissions } from '../hooks/usePermissions';
import { ImageIndicator } from '../components/ImageIndicator';
import { InventoryPrintDialog } from '../components/InventoryPrintDialog';

interface Mueble {
  _id: string;
  'NO. DE RESGUARDO': number;
  'NO. DE INVENTARIO': number;
  'CLAVE ARMONIZADA': string;
  'NOMBRE DEL RESGUARDANTE': string;
  'UNIDAD ADMINISTRATIVA': string;
  'UBICACIÓN ACTUAL': string;
  'DESCRIPCIÓN FÍSICA DEL BIEN': string;
  MARCA: string;
  MODELO: string;
  'NO. DE SERIE': string;
  'FACTURA O DOCUMENTO QUE AMPARA': string;
  'FECHA DE ADQUISICIÓN': string | null;
  'VALOR DE ADQUISICIÓN': number | null;
  'CONDICIÓN FÍSICA DEL BIEN': string;
  OBSERVACIONES?: string;
}

const ITEMS_PER_PAGE = 20;

export default function Muebles() {
  const [muebles, setMuebles] = useState<Mueble[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedMueble, setSelectedMueble] = useState<Mueble | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [selectedForLabels, setSelectedForLabels] = useState<string[]>([]);
  const [showLabelGenerator, setShowLabelGenerator] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState('');
  const [showPrintDialog, setShowPrintDialog] = useState(false);
  const perms = usePermissions();

  // Verificar permiso de acceso al módulo
  if (!perms.canViewMuebles) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] text-center">
        <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mb-4">
          <Lock className="w-10 h-10 text-red-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Acceso Denegado</h2>
        <p className="text-gray-600 max-w-md">
          No tienes permisos para acceder al módulo de <strong>Muebles</strong>.
          Contacta al administrador del sistema para solicitar acceso.
        </p>
      </div>
    );
  }

  useEffect(() => {
    loadMuebles();
  }, []);

  // Resetear página al 1 cuando cambia el término de búsqueda
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const loadMuebles = async () => {
    setLoading(true);
    setLoadingProgress('Cargando registros...');
    
    try {
      let allMuebles: Mueble[] = [];
      let page = 1;
      const limit = 200;
      const MAX_PAGES = 50; // Máximo 10 000 registros por carga
      let hasMore = true;

      while (hasMore && page <= MAX_PAGES) {
        setLoadingProgress(`Cargando página ${page}...`);
        const response = await api.getMuebles({ page, limit });
        
        if (response.success && response.data && response.data.length > 0) {
          allMuebles = [...allMuebles, ...response.data];
          
          // Si recibimos menos registros que el límite, ya no hay más páginas
          if (response.data.length < limit) {
            hasMore = false;
          } else {
            page++;
          }
        } else {
          hasMore = false;
        }
      }

      setMuebles(allMuebles);
      setLoadingProgress('');
      toast.success(`${allMuebles.length} registros cargados correctamente`);
    } catch (error) {
      toast.error('Error al cargar muebles');
      setLoadingProgress('');
    }
    
    setLoading(false);
  };

  const handleSearch = async () => {
    if (!searchTerm.trim()) {
      loadMuebles();
      return;
    }
    setLoading(true);
    const response = await api.getMuebles({ q: searchTerm } as any);
    if (response.success && response.data) {
      setMuebles(response.data);
    }
    setLoading(false);
  };

  const handleCreate = () => {
    setIsModalOpen(true);
    setSelectedMueble(null);
  };

  const handleEdit = (mueble: Mueble) => {
    setIsModalOpen(true);
    setSelectedMueble(mueble);
  };

  const handleDelete = (mueble: Mueble) => {
    setSelectedMueble(mueble);
    if (mueble) {
      api.deleteMueble(mueble._id)
        .then(response => {
          if (response.success) {
            toast.success('Mueble eliminado correctamente');
            loadMuebles();
          } else {
            toast.error('Error al eliminar mueble');
          }
        })
        .catch(error => {
          toast.error('Error al eliminar mueble');
        });
    }
  };

  const handleSubmit = async (formData: Mueble) => {
    if (selectedMueble) {
      const response = await api.updateMueble(selectedMueble._id, formData);
      if (response.success) {
        toast.success('Mueble actualizado correctamente');
        loadMuebles();
        setIsModalOpen(false);
      } else {
        toast.error('Error al actualizar mueble');
      }
    } else {
      const response = await api.createMueble(formData);
      if (response.success) {
        toast.success('Mueble creado correctamente');
        loadMuebles();
        setIsModalOpen(false);
      } else {
        toast.error('Error al crear mueble');
      }
    }
  };

  // Optimización: usar useMemo para el filtrado
  const filteredMuebles = useMemo(() => {
    if (!searchTerm.trim()) {
      return muebles;
    }

    const searchLower = searchTerm.toLowerCase();
    
    return muebles.filter((mueble) => {
      return (
        mueble['NO. DE RESGUARDO']?.toString().toLowerCase().includes(searchLower) ||
        mueble['NO. DE INVENTARIO']?.toString().toLowerCase().includes(searchLower) ||
        mueble['CLAVE ARMONIZADA']?.toLowerCase().includes(searchLower) ||
        mueble['NOMBRE DEL RESGUARDANTE']?.toLowerCase().includes(searchLower) ||
        mueble['UNIDAD ADMINISTRATIVA']?.toLowerCase().includes(searchLower) ||
        mueble['UBICACIÓN ACTUAL']?.toLowerCase().includes(searchLower) ||
        mueble['DESCRIPCIÓN FÍSICA DEL BIEN']?.toLowerCase().includes(searchLower) ||
        mueble['MARCA']?.toLowerCase().includes(searchLower) ||
        mueble['MODELO']?.toLowerCase().includes(searchLower) ||
        mueble['NO. DE SERIE']?.toLowerCase().includes(searchLower) ||
        mueble['FACTURA O DOCUMENTO QUE AMPARA']?.toLowerCase().includes(searchLower) ||
        mueble['FECHA DE ADQUISICIÓN']?.toLowerCase().includes(searchLower) ||
        mueble['VALOR DE ADQUISICIÓN']?.toString().toLowerCase().includes(searchLower) ||
        mueble['CONDICIÓN FÍSICA DEL BIEN']?.toLowerCase().includes(searchLower) ||
        mueble['OBSERVACIONES']?.toLowerCase().includes(searchLower)
      );
    });
  }, [muebles, searchTerm]);

  // Optimización: calcular paginación con useMemo
  const { currentMuebles, totalPages } = useMemo(() => {
    const filtered = filteredMuebles;
    
    // Si hay búsqueda activa, mostrar todos los resultados sin paginación
    if (searchTerm.trim()) {
      return {
        currentMuebles: filtered,
        totalPages: 1
      };
    }
    
    // Con paginación
    return {
      currentMuebles: filtered.slice(
        (currentPage - 1) * ITEMS_PER_PAGE,
        currentPage * ITEMS_PER_PAGE
      ),
      totalPages: Math.ceil(filtered.length / ITEMS_PER_PAGE)
    };
  }, [filteredMuebles, searchTerm, currentPage]);

  if (loading && muebles.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full gap-4">
        <LoadingSpinner size="lg" text={loadingProgress || "Cargando muebles..."} />
        {loadingProgress && (
          <p className="text-sm text-gray-600 font-medium">{loadingProgress}</p>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Muebles</h1>
          <p className="text-gray-500 mt-1">
            Gestión de bienes muebles municipales
          </p>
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
          {perms.canCreateMuebles && (
          <button
            onClick={handleCreate}
            className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-lg hover:from-cyan-600 hover:to-cyan-700 transition-all flex items-center gap-2"
          >
            <Plus className="w-5 h-5" />
            Nuevo Mueble
          </button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
              placeholder="Buscar por clave, resguardante, descripción..."
            />
          </div>
          <button
            onClick={handleSearch}
            className="px-6 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            Buscar
          </button>
        </div>
        {searchTerm.trim() && filteredMuebles.length > 0 && (
          <div className="mt-3 px-3 py-2 bg-cyan-50 border border-cyan-200 rounded-lg">
            <p className="text-sm text-cyan-800">
              <span className="font-semibold">{filteredMuebles.length}</span> resultado{filteredMuebles.length !== 1 ? 's' : ''} encontrado{filteredMuebles.length !== 1 ? 's' : ''} · Mostrando todos los registros (sin paginación)
            </p>
          </div>
        )}
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {muebles.length === 0 && !loading ? (
          <EmptyState
            icon={Armchair}
            title="No hay muebles registrados"
            description="Comienza agregando el primer mueble municipal haciendo clic en el botón 'Nuevo Mueble'"
            actionLabel="Agregar Primer Mueble"
            onAction={handleCreate}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left">
                    <input
                      type="checkbox"
                      checked={
                        currentMuebles.length > 0 &&
                        currentMuebles.every((m) => selectedForLabels.includes(m._id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedForLabels([
                            ...selectedForLabels,
                            ...currentMuebles.filter((m) => !selectedForLabels.includes(m._id)).map((m) => m._id),
                          ]);
                        } else {
                          setSelectedForLabels(
                            selectedForLabels.filter((id) => !currentMuebles.find((m) => m._id === id))
                          );
                        }
                      }}
                      className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                    />
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    No. Resguardo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    No. Inventario
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Clave Armonizada
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Resguardante
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Unidad Administrativa
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Ubicación
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Descripción
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Marca
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Modelo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    No. Serie
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Factura
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Fecha Adquisición
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Valor Adquisición
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Condición Física
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Observaciones
                  </th>
                  <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Imagen
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider whitespace-nowrap">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {currentMuebles.map((mueble, index) => (
                  <motion.tr
                    key={mueble._id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="hover:bg-gray-50"
                  >
                    <td className="px-4 py-4">
                      <input
                        type="checkbox"
                        checked={selectedForLabels.includes(mueble._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedForLabels([...selectedForLabels, mueble._id]);
                          } else {
                            setSelectedForLabels(selectedForLabels.filter((id) => id !== mueble._id));
                          }
                        }}
                        className="w-4 h-4 text-cyan-600 rounded focus:ring-cyan-500"
                      />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble['NO. DE RESGUARDO']}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble['NO. DE INVENTARIO']}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble['CLAVE ARMONIZADA']}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble['NOMBRE DEL RESGUARDANTE']}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble['UNIDAD ADMINISTRATIVA']}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble['UBICACIÓN ACTUAL']}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-900 max-w-xs truncate">
                      {mueble['DESCRIPCIÓN FÍSICA DEL BIEN']}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble.MARCA || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble.MODELO || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble['NO. DE SERIE'] || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble['FACTURA O DOCUMENTO QUE AMPARA'] || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble['FECHA DE ADQUISICIÓN'] || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {mueble['VALOR DE ADQUISICIÓN'] ? `$${mueble['VALOR DE ADQUISICIÓN'].toLocaleString()}` : '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span
                        className={`px-2 py-1 text-xs font-medium rounded-full ${
                          mueble['CONDICIÓN FÍSICA DEL BIEN'] === 'BUENO'
                            ? 'bg-green-100 text-green-800'
                            : mueble['CONDICIÓN FÍSICA DEL BIEN'] === 'REGULAR'
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {mueble['CONDICIÓN FÍSICA DEL BIEN']}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {mueble.OBSERVACIONES || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <ImageIndicator noResguardo={String(mueble['NO. DE RESGUARDO'])} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <div className="flex gap-2">
                        {perms.canEditMuebles && (
                        <button
                          onClick={() => handleEdit(mueble)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Editar"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        )}
                        {perms.canDeleteMuebles && (
                        <button
                          onClick={() => handleDelete(mueble)}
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
            {filteredMuebles.length === 0 && (
              <div className="text-center py-12 text-gray-500">
                No se encontraron muebles
              </div>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      <Pagination
        currentPage={currentPage}
        totalPages={totalPages}
        totalItems={filteredMuebles.length}
        itemsPerPage={ITEMS_PER_PAGE}
        onPageChange={setCurrentPage}
      />

      {/* Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={selectedMueble ? 'Editar Mueble' : 'Nuevo Mueble'}
      >
        <MuebleForm
          mueble={selectedMueble}
          onSubmit={handleSubmit}
          onCancel={() => setIsModalOpen(false)}
        />
      </Modal>

      {/* Label Generator */}
      <LabelGenerator
        isOpen={showLabelGenerator}
        onClose={() => {
          setShowLabelGenerator(false);
          setSelectedForLabels([]);
        }}
        items={muebles.filter((m) => selectedForLabels.includes(m._id))}
        tableName="Muebles"
        availableFields={[
          { key: 'NO. DE RESGUARDO', label: 'No. Resguardo' },
          { key: 'NO. DE INVENTARIO', label: 'No. Inventario' },
          { key: 'CLAVE ARMONIZADA', label: 'Clave Armonizada' },
          { key: 'NOMBRE DEL RESGUARDANTE', label: 'Resguardante' },
          { key: 'UNIDAD ADMINISTRATIVA', label: 'Unidad Administrativa' },
          { key: 'UBICACIÓN ACTUAL', label: 'Ubicación' },
          { key: 'DESCRIPCIÓN FÍSICA DEL BIEN', label: 'Descripción' },
          { key: 'MARCA', label: 'Marca' },
          { key: 'MODELO', label: 'Modelo' },
          { key: 'NO. DE SERIE', label: 'No. Serie' },
          { key: 'FACTURA O DOCUMENTO QUE AMPARA', label: 'Factura' },
          { key: 'FECHA DE ADQUISICIÓN', label: 'Fecha Adquisición' },
          { key: 'VALOR DE ADQUISICIÓN', label: 'Valor Adquisición' },
          { key: 'CONDICIÓN FÍSICA DEL BIEN', label: 'Condición' },
        ]}
      />

      {/* Print Dialog */}
      <InventoryPrintDialog
        open={showPrintDialog}
        onClose={() => {
          setShowPrintDialog(false);
          setSelectedForLabels([]);
        }}
        inventoryType="muebles"
        data={muebles.filter((m) => selectedForLabels.includes(m._id))}
        columns={[
          { key: 'NO. DE RESGUARDO', label: 'No. Resguardo' },
          { key: 'NO. DE INVENTARIO', label: 'No. Inventario' },
          { key: 'CLAVE ARMONIZADA', label: 'Clave Armonizada' },
          { key: 'NOMBRE DEL RESGUARDANTE', label: 'Resguardante' },
          { key: 'UNIDAD ADMINISTRATIVA', label: 'Unidad Administrativa' },
          { key: 'UBICACIÓN ACTUAL', label: 'Ubicación' },
          { key: 'DESCRIPCIÓN FÍSICA DEL BIEN', label: 'Descripción' },
          { key: 'MARCA', label: 'Marca' },
          { key: 'MODELO', label: 'Modelo' },
          { key: 'NO. DE SERIE', label: 'No. Serie' },
          { key: 'CONDICIÓN FÍSICA DEL BIEN', label: 'Condición' },
          // NOTA: Para que aparezcan imágenes en la tabla, necesitas:
          // 1. Agregar un campo en tus objetos muebles con la URL de la imagen
          // 2. Agregar una columna aquí con "IMAGEN", "FOTO" o "IMAGE" en el key
          // Ejemplo:
          // { key: 'IMAGEN', label: 'Imagen' },
          // 
          // Tu objeto mueble debería tener:
          // { ..., IMAGEN: 'https://ejemplo.com/imagen.jpg' }
        ]}
      />
    </div>
  );
}