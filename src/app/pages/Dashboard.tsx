import { useEffect, useState, useCallback, useRef } from 'react';
import { api } from '../services/api';
import { Package, Car, FileText, Shield, Building2, Radio, Book, TrendingUp, RefreshCw } from 'lucide-react';
import { motion } from 'motion/react';
import { toast } from 'sonner';
import { useAuth } from '../contexts/AuthContext';

// ─── Despertar microservicios ─────────────────────────────────────────────────
async function wakeUpMicroservices() {
  try {
    // Despertar todos los microservicios en paralelo
    await Promise.allSettled([
      fetch('https://patrimonio-gateway.onrender.com/health', { method: 'GET', signal: AbortSignal.timeout(5000) }),
      fetch('https://patrimonio-gateway.onrender.com/auth/ping', { method: 'GET', signal: AbortSignal.timeout(5000) }),
    ]);
    console.log('✅ Microservicios despertados');
  } catch (error) {
    console.log('⚠️ Error al despertar microservicios (no crítico):', error);
  }
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface Stats {
  total?: number;
  colecciones?: {
    bienes_generales_muebles?: number;
    bienes_generales_computo?: number;
    bienes_generales_equipo_balistico?: number;
    bienes_generales_inmuebles?: number;
    bienes_generales_parque_vehicular?: number;
    bienes_control?: number;
    bienes_generales_catalogo?: number;
  };
}

// ─── Color palette ────────────────────────────────────────────────────────────

const PALETTE = [
  '#06b6d4', // cyan
  '#3b82f6', // blue
  '#8b5cf6', // violet
  '#ec4899', // pink
  '#f59e0b', // amber
  '#10b981', // emerald
  '#f97316', // orange
];

// ─── Custom Bar Chart (pure SVG — zero recharts, zero duplicate-key warnings) ─

interface BarItem {
  label: string;
  value: number;
  colorIndex: number;
}

function CustomBarChart({ data }: { data: BarItem[] }) {
  if (!data.length) {
    return (
      <div className="h-[280px] flex items-center justify-center text-gray-400 text-sm">
        Sin datos disponibles
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.value), 1);

  // Layout constants
  const W = 500;
  const H = 260;
  const PL = 44; // padding left (for Y labels)
  const PR = 12;
  const PT = 20;
  const PB = 44; // padding bottom (for X labels)
  const chartW = W - PL - PR;
  const chartH = H - PT - PB;

  // Y-axis ticks (5 evenly spaced)
  const tickCount = 5;
  const tickStep = Math.ceil(maxVal / tickCount);
  const yTicks = Array.from({ length: tickCount + 1 }, (_, i) => i * tickStep);

  // Bar geometry
  const slotW = chartW / data.length;
  const barW = Math.min(slotW * 0.55, 52);

  return (
    <div className="w-full h-[280px]">
      <svg
        width="100%"
        height="100%"
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        aria-label="Gráfica de barras — bienes por tipo"
      >
        {/* ── Y grid lines + tick labels ── */}
        {yTicks.map((tick, ti) => {
          const y = PT + chartH - (tick / maxVal) * chartH;
          return (
            <g key={`ytick-row-${ti}`}>
              <line
                x1={PL}
                y1={y}
                x2={W - PR}
                y2={y}
                stroke="#f0f0f0"
                strokeWidth={1}
              />
              <text
                x={PL - 6}
                y={y + 4}
                textAnchor="end"
                fontSize={10}
                fill="#9ca3af"
              >
                {tick.toLocaleString()}
              </text>
            </g>
          );
        })}

        {/* ── Axis lines ── */}
        {/* Y axis */}
        <line x1={PL} y1={PT} x2={PL} y2={PT + chartH} stroke="#e5e7eb" strokeWidth={1} />
        {/* X axis */}
        <line x1={PL} y1={PT + chartH} x2={W - PR} y2={PT + chartH} stroke="#e5e7eb" strokeWidth={1} />

        {/* ── Bars ── */}
        {data.map((d, bi) => {
          const barH = maxVal > 0 ? (d.value / maxVal) * chartH : 0;
          const x = PL + slotW * bi + (slotW - barW) / 2;
          const y = PT + chartH - barH;
          const color = PALETTE[d.colorIndex % PALETTE.length];

          // Short label (truncate if too long)
          const shortLabel = d.label.length > 9 ? `${d.label.slice(0, 8)}…` : d.label;

          return (
            <g key={`bar-${bi}-${d.label}`}>
              {/* Bar rectangle */}
              <rect
                x={x}
                y={y}
                width={barW}
                height={Math.max(barH, 0)}
                fill={color}
                rx={5}
                ry={5}
              />
              {/* Value label above bar */}
              {d.value > 0 && (
                <text
                  x={x + barW / 2}
                  y={y - 5}
                  textAnchor="middle"
                  fontSize={10}
                  fontWeight="600"
                  fill="#6b7280"
                >
                  {d.value.toLocaleString()}
                </text>
              )}
              {/* X axis label */}
              <text
                x={x + barW / 2}
                y={PT + chartH + 16}
                textAnchor="middle"
                fontSize={10}
                fill="#6b7280"
              >
                {shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ─── Custom Donut Chart (pure SVG) ────────────────────────────────────────────

interface DonutItem {
  id: string;
  label: string;
  value: number;
  colorIndex: number;
}

function CustomDonutChart({ data }: { data: DonutItem[] }) {
  if (!data.length) {
    return (
      <div className="h-[280px] flex items-center justify-center text-gray-400 text-sm">
        Sin datos disponibles
      </div>
    );
  }

  const total = data.reduce((s, d) => s + d.value, 0);
  const CX = 110;
  const CY = 110;
  const OR = 90;  // outer radius
  const IR = 52;  // inner radius

  // Build arc path for each segment
  function arcPath(startAngle: number, endAngle: number): string {
    const sa = startAngle;
    const ea = endAngle;
    const large = ea - sa > Math.PI ? 1 : 0;

    const x1 = CX + OR * Math.cos(sa);
    const y1 = CY + OR * Math.sin(sa);
    const x2 = CX + OR * Math.cos(ea);
    const y2 = CY + OR * Math.sin(ea);
    const xi1 = CX + IR * Math.cos(ea);
    const yi1 = CY + IR * Math.sin(ea);
    const xi2 = CX + IR * Math.cos(sa);
    const yi2 = CY + IR * Math.sin(sa);

    return [
      `M ${x1.toFixed(2)} ${y1.toFixed(2)}`,
      `A ${OR} ${OR} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`,
      `L ${xi1.toFixed(2)} ${yi1.toFixed(2)}`,
      `A ${IR} ${IR} 0 ${large} 0 ${xi2.toFixed(2)} ${yi2.toFixed(2)}`,
      'Z',
    ].join(' ');
  }

  // Compute cumulative angles starting from -π/2 (top)
  let cumAngle = -Math.PI / 2;
  const segments = data.map((d, i) => {
    const angle = total > 0 ? (d.value / total) * 2 * Math.PI : 0;
    const start = cumAngle;
    const end = cumAngle + angle;
    cumAngle = end;
    const pct = total > 0 ? Math.round((d.value / total) * 100) : 0;
    return {
      ...d,
      path: arcPath(start, end),
      color: PALETTE[d.colorIndex % PALETTE.length],
      pct,
    };
  });

  return (
    <div className="flex items-center gap-4 h-[280px] overflow-hidden">
      {/* Donut SVG */}
      <svg
        width={220}
        height={220}
        viewBox={`0 0 220 220`}
        aria-label="Gráfica de dona — distribución de bienes"
        className="flex-shrink-0"
      >
        {segments.map((seg, si) => (
          <path
            key={`donut-seg-${si}-${seg.id}`}
            d={seg.path}
            fill={seg.color}
            stroke="white"
            strokeWidth={2}
          />
        ))}
        {/* Center: total */}
        <text
          x={CX}
          y={CY - 6}
          textAnchor="middle"
          fontSize={22}
          fontWeight="700"
          fill="#111827"
        >
          {total.toLocaleString()}
        </text>
        <text
          x={CX}
          y={CY + 14}
          textAnchor="middle"
          fontSize={11}
          fill="#9ca3af"
        >
          total
        </text>
      </svg>

      {/* Legend */}
      <div className="flex flex-col gap-2.5 flex-1 overflow-y-auto">
        {segments.map((seg, si) => (
          <div key={`legend-${si}-${seg.id}`} className="flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full flex-shrink-0"
              style={{ backgroundColor: seg.color }}
            />
            <span className="text-xs text-gray-600 flex-1 truncate">{seg.label}</span>
            <span className="text-xs font-semibold text-gray-900 flex-shrink-0">
              {seg.value.toLocaleString()}
            </span>
            <span className="text-xs text-gray-400 w-9 text-right flex-shrink-0">
              {seg.pct}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

const STATS_CACHE_KEY = 'pat_dashboard_stats';
const STATS_CACHE_TTL = 5 * 60 * 1000; // 5 minutos

function getCachedStats(): Stats | null {
  try {
    const raw = localStorage.getItem(STATS_CACHE_KEY);
    if (!raw) return null;
    const { data, ts } = JSON.parse(raw) as { data: Stats; ts: number };
    if (Date.now() - ts > STATS_CACHE_TTL) return null;
    return data;
  } catch {
    return null;
  }
}

function setCachedStats(data: Stats) {
  try {
    localStorage.setItem(STATS_CACHE_KEY, JSON.stringify({ data, ts: Date.now() }));
  } catch {}
}

// ─── Skeleton card ────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-200 flex flex-col gap-3 animate-pulse">
      <div className="w-9 h-9 rounded-xl bg-gray-200" />
      <div>
        <div className="h-3 w-14 bg-gray-200 rounded mb-2" />
        <div className="h-7 w-10 bg-gray-200 rounded" />
      </div>
      <div className="h-3 w-20 bg-gray-100 rounded" />
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  // Inicializar desde caché para mostrar datos inmediatamente
  const [stats, setStats] = useState<Stats>(() => getCachedStats() ?? {});
  const [loading, setLoading] = useState(() => !getCachedStats());
  const [refreshing, setRefreshing] = useState(false);

  // Usar ref para hasCachedData dentro del callback → evita cambio de referencia
  const statsRef = useRef<Stats | null>(null);

  const loadStats = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    else setRefreshing(true);

    const response = await api.getGlobalStats();
    if (response.success && response.data) {
      setStats(response.data);
      setCachedStats(response.data);
      statsRef.current = response.data;
    } else if (!statsRef.current) {
      toast.info('Estadísticas no disponibles', {
        description: 'El servidor de bienes puede estar iniciando. Reintenta en unos segundos.',
      });
    }

    if (!silent) setLoading(false);
    else setRefreshing(false);
  }, []); // ← deps vacíos: referencia estable

  useEffect(() => {
    const hasCached = !!getCachedStats();
    statsRef.current = hasCached ? (getCachedStats()) : null;
    // Si hay caché → refresh silencioso (silent=true); si no → loading completo (silent=false)
    loadStats(hasCached);
    
    // Despertar microservicios al cargar el dashboard
    wakeUpMicroservices();
  }, [loadStats]);

  // ── Stat cards ──────────────────────────────────────────────────────────────
  const statCards = [
    {
      id: 'total',
      title: 'Total Bienes',
      value: stats.total ?? 0,
      icon: Package,
      gradient: 'from-cyan-500 to-cyan-600',
    },
    {
      id: 'muebles',
      title: 'Muebles',
      value: stats.colecciones?.bienes_generales_muebles ?? 0,
      icon: Package,
      gradient: 'from-blue-500 to-blue-600',
    },
    {
      id: 'vehiculos',
      title: 'Vehículos',
      value: stats.colecciones?.bienes_generales_parque_vehicular ?? 0,
      icon: Car,
      gradient: 'from-purple-500 to-purple-600',
    },
    {
      id: 'computo',
      title: 'Cómputo',
      value: stats.colecciones?.bienes_generales_computo ?? 0,
      icon: FileText,
      gradient: 'from-pink-500 to-pink-600',
    },
    {
      id: 'balistico',
      title: 'Balístico',
      value: stats.colecciones?.bienes_generales_equipo_balistico ?? 0,
      icon: Shield,
      gradient: 'from-amber-500 to-amber-600',
    },
    {
      id: 'inmuebles',
      title: 'Inmuebles',
      value: stats.colecciones?.bienes_generales_inmuebles ?? 0,
      icon: Building2,
      gradient: 'from-emerald-500 to-emerald-600',
    },
    {
      id: 'control',
      title: 'Control',
      value: stats.colecciones?.bienes_control ?? 0,
      icon: Radio,
      gradient: 'from-rose-500 to-rose-600',
    },
    {
      id: 'catalogo',
      title: 'Catálogo',
      value: stats.colecciones?.bienes_generales_catalogo ?? 0,
      icon: Book,
      gradient: 'from-indigo-500 to-indigo-600',
    },
  ];

  // ── Chart data ──────────────────────────────────────────────────────────────
  const allModules = [
    { id: 'muebles',    label: 'Muebles',   value: stats.colecciones?.bienes_generales_muebles ?? 0,                ci: 0 },
    { id: 'computo',    label: 'Cómputo',   value: stats.colecciones?.bienes_generales_computo ?? 0,                ci: 1 },
    { id: 'balistico',  label: 'Balístico', value: stats.colecciones?.bienes_generales_equipo_balistico ?? 0,       ci: 2 },
    { id: 'inmuebles',  label: 'Inmuebles', value: stats.colecciones?.bienes_generales_inmuebles ?? 0,              ci: 3 },
    { id: 'vehiculos',  label: 'Vehículos', value: stats.colecciones?.bienes_generales_parque_vehicular ?? 0,       ci: 4 },
    { id: 'control',    label: 'Control',   value: stats.colecciones?.bienes_control ?? 0,                          ci: 5 },
    { id: 'catalogo',   label: 'Catálogo',  value: stats.colecciones?.bienes_generales_catalogo ?? 0,              ci: 6 },
  ];

  const barData: BarItem[] = allModules
    .filter((m) => m.value > 0)
    .map((m) => ({ label: m.label, value: m.value, colorIndex: m.ci }));

  const donutData: DonutItem[] = allModules
    .filter((m) => m.value > 0)
    .map((m) => ({ id: m.id, label: m.label, value: m.value, colorIndex: m.ci }));

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-sm text-gray-500 mt-1">
            Bienvenido, {user?.nombre || 'Usuario'}
          </p>
        </div>
        <button
          onClick={() => loadStats(false)}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 transition-colors disabled:opacity-50 shadow-sm"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Actualizar
        </button>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-5">
        {loading
          ? Array.from({ length: 8 }).map((_, i) => <SkeletonCard key={i} />)
          : statCards.map((card, idx) => {
              const Icon = card.icon;
              return (
                <motion.div
                  key={card.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.06 }}
                  className="bg-white rounded-xl shadow-sm p-5 border border-gray-200 flex flex-col gap-3 hover:shadow-md transition-shadow"
                >
                  <div
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${card.gradient} flex items-center justify-center shadow-sm`}
                  >
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500 leading-tight mb-1">{card.title}</p>
                    <p className="text-2xl font-bold text-gray-900">{card.value.toLocaleString()}</p>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-green-600">
                    <TrendingUp className="w-3 h-3" />
                    <span>Actualizado</span>
                  </div>
                </motion.div>
              );
            })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Bar chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="bg-white rounded-xl shadow-sm p-8 border border-gray-200"
        >
          <h3 className="text-base font-semibold text-gray-900 mb-6">Bienes por Tipo</h3>
          {loading ? (
            <div className="h-[280px] bg-gray-100 rounded-xl animate-pulse" />
          ) : (
            <CustomBarChart data={barData} />
          )}
        </motion.div>

        {/* Donut chart */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="bg-white rounded-xl shadow-sm p-8 border border-gray-200"
        >
          <h3 className="text-base font-semibold text-gray-900 mb-6">Distribución de Bienes</h3>
          {loading ? (
            <div className="h-[280px] bg-gray-100 rounded-xl animate-pulse" />
          ) : (
            <CustomDonutChart data={donutData} />
          )}
        </motion.div>
      </div>
    </div>
  );
}