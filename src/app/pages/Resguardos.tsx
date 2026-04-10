import { useEffect, useState } from 'react';
import { api } from '../services/api';
import { toast } from 'sonner';
import { Plus, FileText, ArrowRightLeft, CheckCircle } from 'lucide-react';
import { Modal } from '../components/Modal';
import { LoadingSpinner } from '../components/LoadingSpinner';
import { motion } from 'motion/react';

interface Resguardo {
  id: number;
  id_bien: number;
  id_persona: number;
  fecha_asignacion: string;
  fecha_finalizacion?: string;
  observaciones?: string;
  activo: boolean;
  bien?: string;
  persona?: string;
}

interface Bien {
  id: number;
  numero_inventario: string;
  descripcion: string;
}

interface Persona {
  id: number;
  nombre_completo: string;
}

export default function Resguardos() {
  const [resguardos, setResguardos] = useState<Resguardo[]>([]);
  const [bienes, setBienes] = useState<Bien[]>([]);
  const [personas, setPersonas] = useState<Persona[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [selectedResguardo, setSelectedResguardo] = useState<Resguardo | null>(
    null
  );
  const [showActive, setShowActive] = useState(true);
  const [formData, setFormData] = useState({
    id_bien: 0,
    id_persona: 0,
    observaciones: '',
  });
  const [transferData, setTransferData] = useState({
    id_persona_nueva: 0,
    observaciones: '',
  });

  useEffect(() => {
    loadData();
  }, [showActive]);

  const loadData = async () => {
    setLoading(true);
    const [resguardosRes, bienesRes, personasRes] = await Promise.all([
      api.getResguardos({ activos: showActive }),
      api.getBienes(),
      api.getPersonas(),
    ]);

    if (resguardosRes.success && resguardosRes.data)
      setResguardos(resguardosRes.data);
    if (bienesRes.success && bienesRes.data) setBienes(bienesRes.data);
    if (personasRes.success && personasRes.data) setPersonas(personasRes.data);
    setLoading(false);
  };

  const handleOpenModal = () => {
    setFormData({ id_bien: 0, id_persona: 0, observaciones: '' });
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
  };

  const handleOpenTransferModal = (resguardo: Resguardo) => {
    setSelectedResguardo(resguardo);
    setTransferData({ id_persona_nueva: 0, observaciones: '' });
    setTransferModalOpen(true);
  };

  const handleCloseTransferModal = () => {
    setTransferModalOpen(false);
    setSelectedResguardo(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const response = await api.createResguardo(formData);

    if (response.success) {
      toast.success(response.message || 'Resguardo creado correctamente');
      handleCloseModal();
      loadData();
    } else {
      toast.error(response.message || 'Error al crear resguardo');
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedResguardo) return;

    const response = await api.transferirResguardo({
      id_bien: selectedResguardo.id_bien,
      id_persona_nueva: transferData.id_persona_nueva,
      observaciones: transferData.observaciones,
    });

    if (response.success) {
      toast.success(response.message || 'Resguardo transferido correctamente');
      handleCloseTransferModal();
      loadData();
    } else {
      toast.error(response.message || 'Error al transferir resguardo');
    }
  };

  const handleFinalize = async (id: number) => {
    if (confirm('¿Estás seguro de finalizar este resguardo?')) {
      const response = await api.finalizarResguardo(id);
      if (response.success) {
        toast.success('Resguardo finalizado correctamente');
        loadData();
      } else {
        toast.error(response.message || 'Error al finalizar');
      }
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Resguardos</h1>
          <p className="text-gray-500 mt-1">
            Gestión de asignación de bienes
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowActive(!showActive)}
            className={`px-4 py-2 rounded-lg transition-all ${
              showActive
                ? 'bg-cyan-50 text-cyan-700 border border-cyan-200'
                : 'bg-gray-50 text-gray-700 border border-gray-200'
            }`}
          >
            {showActive ? 'Activos' : 'Todos'}
          </button>
          <button
            onClick={handleOpenModal}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-lg hover:from-cyan-600 hover:to-cyan-700 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Nuevo Resguardo
          </button>
        </div>
      </div>

      {/* Cards */}
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <LoadingSpinner text="Cargando resguardos..." />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {resguardos.map((resguardo, index) => (
            <motion.div
              key={resguardo.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-white rounded-xl shadow-sm p-6 border border-gray-200 hover:shadow-md transition-shadow"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                      resguardo.activo
                        ? 'bg-gradient-to-br from-green-500 to-green-600'
                        : 'bg-gradient-to-br from-gray-400 to-gray-500'
                    }`}
                  >
                    <FileText className="w-6 h-6 text-white" />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {resguardo.bien || 'Bien sin descripción'}
                    </h3>
                    <p className="text-sm text-gray-500">
                      ID: {resguardo.id}
                    </p>
                  </div>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs ${
                    resguardo.activo
                      ? 'bg-green-50 text-green-700'
                      : 'bg-gray-50 text-gray-700'
                  }`}
                >
                  {resguardo.activo ? 'Activo' : 'Finalizado'}
                </span>
              </div>

              <div className="space-y-3 mb-4">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Asignado a:</p>
                  <p className="text-sm font-medium text-gray-900">
                    {resguardo.persona || 'N/A'}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs text-gray-500 mb-1">
                      Fecha de asignación:
                    </p>
                    <p className="text-sm text-gray-900">
                      {new Date(resguardo.fecha_asignacion).toLocaleDateString()}
                    </p>
                  </div>
                  {resguardo.fecha_finalizacion && (
                    <div>
                      <p className="text-xs text-gray-500 mb-1">
                        Fecha de finalización:
                      </p>
                      <p className="text-sm text-gray-900">
                        {new Date(
                          resguardo.fecha_finalizacion
                        ).toLocaleDateString()}
                      </p>
                    </div>
                  )}
                </div>

                {resguardo.observaciones && (
                  <div>
                    <p className="text-xs text-gray-500 mb-1">Observaciones:</p>
                    <p className="text-sm text-gray-700">
                      {resguardo.observaciones}
                    </p>
                  </div>
                )}
              </div>

              {resguardo.activo && (
                <div className="flex gap-2 pt-4 border-t border-gray-200">
                  <button
                    onClick={() => handleOpenTransferModal(resguardo)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-cyan-50 text-cyan-700 rounded-lg hover:bg-cyan-100 transition-colors"
                  >
                    <ArrowRightLeft className="w-4 h-4" />
                    Transferir
                  </button>
                  <button
                    onClick={() => handleFinalize(resguardo.id)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors"
                  >
                    <CheckCircle className="w-4 h-4" />
                    Finalizar
                  </button>
                </div>
              )}
            </motion.div>
          ))}

          {resguardos.length === 0 && (
            <div className="col-span-full text-center py-12 text-gray-400">
              No hay resguardos registrados
            </div>
          )}
        </div>
      )}

      {/* New Resguardo Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        title="Nuevo Resguardo"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Bien
            </label>
            <select
              value={formData.id_bien}
              onChange={(e) =>
                setFormData({ ...formData, id_bien: Number(e.target.value) })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
              required
            >
              <option value={0}>Seleccionar bien</option>
              {bienes.map((bien) => (
                <option key={bien.id} value={bien.id}>
                  {bien.numero_inventario} - {bien.descripcion}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Persona
            </label>
            <select
              value={formData.id_persona}
              onChange={(e) =>
                setFormData({
                  ...formData,
                  id_persona: Number(e.target.value),
                })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
              required
            >
              <option value={0}>Seleccionar persona</option>
              {personas.map((persona) => (
                <option key={persona.id} value={persona.id}>
                  {persona.nombre_completo}
                </option>
              ))}
            </select>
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
              rows={3}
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
              Crear
            </button>
          </div>
        </form>
      </Modal>

      {/* Transfer Modal */}
      <Modal
        isOpen={transferModalOpen}
        onClose={handleCloseTransferModal}
        title="Transferir Resguardo"
      >
        <form onSubmit={handleTransfer} className="space-y-4">
          <div className="bg-cyan-50 border border-cyan-200 rounded-lg p-4 mb-4">
            <p className="text-sm text-cyan-900">
              <span className="font-medium">Bien actual:</span>{' '}
              {selectedResguardo?.bien}
            </p>
            <p className="text-sm text-cyan-900 mt-1">
              <span className="font-medium">Persona actual:</span>{' '}
              {selectedResguardo?.persona}
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nueva Persona
            </label>
            <select
              value={transferData.id_persona_nueva}
              onChange={(e) =>
                setTransferData({
                  ...transferData,
                  id_persona_nueva: Number(e.target.value),
                })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none"
              required
            >
              <option value={0}>Seleccionar persona</option>
              {personas.map((persona) => (
                <option key={persona.id} value={persona.id}>
                  {persona.nombre_completo}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Observaciones de transferencia
            </label>
            <textarea
              value={transferData.observaciones}
              onChange={(e) =>
                setTransferData({
                  ...transferData,
                  observaciones: e.target.value,
                })
              }
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-cyan-500 focus:border-transparent outline-none resize-none"
              rows={3}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={handleCloseTransferModal}
              className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-2 bg-gradient-to-r from-cyan-500 to-cyan-600 text-white rounded-lg hover:from-cyan-600 hover:to-cyan-700 transition-all"
            >
              Transferir
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}