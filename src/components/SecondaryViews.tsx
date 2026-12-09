import React, { useMemo, useState } from 'react';
import {
  Activity,
  Box,
  Check,
  CheckCircle2,
  Download,
  Edit3,
  Plus,
  Radio,
  RefreshCw,
  Search,
  Server,
  Thermometer,
  Wifi,
  X,
  XCircle,
} from 'lucide-react';
import {
  FusionEvent,
  HardwareSubsystem,
  PortalLayoutConfig,
  SimulationSpeed,
  TimeSeriesPoint,
  ToteRecord,
} from '../types/telemetry';
import { PortalSchematic3DPreview } from './PortalSchematic3DPreview';
import {
  AntennaSequenceDiagram,
  EventDistributionDonut,
  EventsOverTimeChart,
  LatencyPercentileBars,
  MetricRingGauge,
  RssiSparkline,
  SensorDropoutImpactChart,
} from './TelemetryCharts';

/* -------------------------------------------------------------------------- */
/* 1. RFID Event Monitor                                                      */
/* -------------------------------------------------------------------------- */
export const EventsLogView: React.FC<{
  events: FusionEvent[];
  selectedEpc: string;
  onSelectToteEpc: (epc: string) => void;
  onOverrideEvent: (
    eventId: string,
    override: 'Accepted' | 'Rejected',
    reason: string
  ) => void;
  onExportCsv: () => void;
  onRefreshStream: () => void;
}> = ({
  events,
  selectedEpc,
  onSelectToteEpc,
  onOverrideEvent,
  onExportCsv,
  onRefreshStream,
}) => {
  const [search, setSearch] = useState('');
  const [timeRange, setTimeRange] = useState<'1h' | '24h' | 'all'>('1h');
  const [typeFilter, setTypeFilter] = useState<'All' | 'Moving' | 'Stationary'>('All');
  const [resultFilter, setResultFilter] = useState<'All' | 'Accepted' | 'Rejected'>('All');
  const [editingEvent, setEditingEvent] = useState<FusionEvent | null>(null);
  const [overrideChoice, setOverrideChoice] = useState<'Accepted' | 'Rejected'>('Rejected');
  const [overrideReason, setOverrideReason] = useState('');

  const filtered = useMemo(() => {
    return events.filter((ev) => {
      const effectiveResult = ev.manualOverride ?? ev.result;
      if (resultFilter !== 'All' && effectiveResult !== resultFilter) return false;
      if (typeFilter !== 'All' && ev.motionBle !== typeFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          ev.epc.toLowerCase().includes(q) ||
          ev.bleId.toLowerCase().includes(q) ||
          ev.antennaSeq.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [events, resultFilter, typeFilter, search]);

  const activeEvent = useMemo(() => {
    return (
      filtered.find((e) => e.epc === selectedEpc) ??
      filtered[0] ??
      events[0]
    );
  }, [filtered, events, selectedEpc]);

  const rssiTrend = useMemo(() => {
    const matching = events
      .filter((e) => e.epc === (activeEvent?.epc ?? selectedEpc))
      .slice(0, 7)
      .reverse()
      .map((e) => e.rssiDbm);
    if (matching.length >= 4) return matching;
    const base = activeEvent?.rssiDbm ?? -44;
    return [base - 8, base - 4, base + 2, base, base - 3, base];
  }, [events, activeEvent, selectedEpc]);

  const handleSaveOverride = () => {
    if (!editingEvent) return;
    onOverrideEvent(
      editingEvent.id,
      overrideChoice,
      overrideReason.trim() || 'Operator verification'
    );
    setEditingEvent(null);
    setOverrideReason('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            RFID Event Monitor
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Track UHF RFID tag reads paired with BLE motion and IR optical sensors.
          </p>
        </div>

        <button
          type="button"
          onClick={onExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Filter Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex flex-wrap items-end gap-3">
        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Time Range
          </label>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value as '1h' | '24h' | 'all')}
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
          >
            <option value="1h">Last 1 Hour</option>
            <option value="24h">Last 24 Hours</option>
            <option value="all">Full Session</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Motion Type
          </label>
          <select
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as 'All' | 'Moving' | 'Stationary')
            }
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
          >
            <option value="All">All Totes</option>
            <option value="Moving">Moving (Cart)</option>
            <option value="Stationary">Stationary (Rack)</option>
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Result
          </label>
          <select
            value={resultFilter}
            onChange={(e) =>
              setResultFilter(e.target.value as 'All' | 'Accepted' | 'Rejected')
            }
            className="px-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100"
          >
            <option value="All">All</option>
            <option value="Accepted">Accepted</option>
            <option value="Rejected">Rejected</option>
          </select>
        </div>

        <div className="relative flex-1 min-w-[180px]">
          <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
            Search Tote
          </label>
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search EPC1234, BLE ID..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onRefreshStream}
          className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Simulate Pass
        </button>
      </div>

      {/* Main Event Table */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60">
                <th className="py-3 px-4">Time</th>
                <th className="py-3 px-4">EPC (Tote)</th>
                <th className="py-3 px-4">Antenna Seq.</th>
                <th className="py-3 px-4 text-right">RSSI (dBm)</th>
                <th className="py-3 px-4 text-right">Read Ct.</th>
                <th className="py-3 px-4">Motion (BLE)</th>
                <th className="py-3 px-4">IR Sensor</th>
                <th className="py-3 px-4">Result</th>
                <th className="py-3 px-4 text-right">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
              {filtered.slice(0, 12).map((ev) => {
                const effective = ev.manualOverride ?? ev.result;
                const isSelected = activeEvent?.id === ev.id;
                return (
                  <tr
                    key={ev.id}
                    onClick={() => onSelectToteEpc(ev.epc)}
                    className={`cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-blue-950/35'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {ev.timestamp}
                    </td>
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {ev.epc}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                      {ev.antennaSeq}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {ev.rssiDbm}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {ev.readCount}
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-200 whitespace-nowrap">
                      {ev.motionBle}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      {ev.irTruth ? (
                        <Check className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <XCircle className="w-4 h-4 text-rose-500 dark:text-rose-400" />
                      )}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <span
                        className={`font-semibold ${
                          effective === 'Accepted'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-rose-700 dark:text-rose-400'
                        }`}
                      >
                        {effective}
                      </span>
                      {ev.manualOverride && (
                        <span className="ml-1.5 text-[11px] text-amber-600 dark:text-amber-400">
                          (Edited)
                        </span>
                      )}
                    </td>
                    <td
                      className="py-3 px-4 text-right whitespace-nowrap"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEvent(ev);
                          setOverrideChoice(
                            effective === 'Accepted' ? 'Rejected' : 'Accepted'
                          );
                          setOverrideReason(ev.overrideReason ?? '');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <Edit3 className="w-3 h-3" />
                        Override
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No events match your current filters.
            </div>
          )}
        </div>
      </div>

      {/* RSSI Trend + Antenna Sequence */}
      {activeEvent && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                RSSI Signal Trend ({activeEvent.epc})
              </h3>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                Peak {activeEvent.rssiPeakDbm} dBm
              </span>
            </div>
            <RssiSparkline
              values={rssiTrend}
              isMoving={activeEvent.motionBle === 'Moving'}
            />
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Antenna Sequence
              </h3>
              <span className="text-xs font-mono text-blue-600 dark:text-blue-400">
                {activeEvent.antennaSeq}
              </span>
            </div>
            <AntennaSequenceDiagram antennasHit={activeEvent.antennasHit} />
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {activeEvent.overrideReason ?? activeEvent.explanation}
            </p>
          </div>
        </div>
      )}

      {/* Override Modal */}
      {editingEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Adjust Crossing Result · {editingEvent.epc}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Detected as {editingEvent.result} ({(editingEvent.confidence * 100).toFixed(1)}% confidence).
            </p>
            <div className="mt-4 space-y-3">
              <div className="flex items-center gap-2">
                {(['Accepted', 'Rejected'] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setOverrideChoice(opt)}
                    className={`flex-1 py-2 text-xs font-medium rounded-lg border ${
                      overrideChoice === opt
                        ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                        : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    Mark {opt}
                  </button>
                ))}
              </div>
              <input
                type="text"
                value={overrideReason}
                onChange={(e) => setOverrideReason(e.target.value)}
                placeholder="Optional note..."
                className="w-full px-3 py-2 text-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
              />
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingEvent(null)}
                className="px-4 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveOverride}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Save Change
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Device Registry & Hardware Status (Clean & User-Friendly)               */
/* -------------------------------------------------------------------------- */
export const DeviceRegistryView: React.FC<{
  totes: ToteRecord[];
  subsystems: HardwareSubsystem[];
  onRegisterTote: (
    epc: string,
    bleId: string,
    location: 'Cart (Moving)' | 'Steel Rack (Stationary)'
  ) => void;
}> = ({ totes, subsystems, onRegisterTote }) => {
  const [subTab, setSubTab] = useState<'totes' | 'hardware'>('totes');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [newEpc, setNewEpc] = useState('EPC1249');
  const [newBle, setNewBle] = useState('BLE-4E21');
  const [newLoc, setNewLoc] = useState<'Cart (Moving)' | 'Steel Rack (Stationary)'>(
    'Cart (Moving)'
  );
  const [selectedHwId, setSelectedHwId] = useState<string | null>(null);

  const filteredTotes = useMemo(() => {
    if (!search.trim()) return totes;
    const q = search.toLowerCase();
    return totes.filter(
      (t) =>
        t.id.toLowerCase().includes(q) ||
        t.epc.toLowerCase().includes(q) ||
        t.bleId.toLowerCase().includes(q) ||
        t.location.toLowerCase().includes(q)
    );
  }, [totes, search]);

  const pageSize = 5;
  const totalPages = Math.max(1, Math.ceil(filteredTotes.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedTotes = filteredTotes.slice((safePage - 1) * pageSize, safePage * pageSize);

  const hardwareCards = [
    {
      id: 'uhf-reader',
      title: 'UHF RFID Reader',
      detail: '1 Unit · 4 RF Ports',
      status: 'Online',
      summary: 'Captures passive UHF tag reads across portal antennas A1–A4.',
      icon: Radio,
    },
    {
      id: 'uhf-antennas',
      title: 'UHF Antennas',
      detail: '4 Panels (A1–A4)',
      status: 'Online',
      summary: 'Circularly polarized antennas creating 4 distinct portal read zones.',
      icon: Wifi,
    },
    {
      id: 'ble-gateways',
      title: 'BLE Gateways',
      detail: subsystems.find((s) => s.id === 'ble-gateways')?.qty ?? '2 Units',
      status: subsystems.find((s) => s.id === 'ble-gateways')?.status ?? 'Online',
      summary: 'Receives live BLE beacon motion data and RSSI from all 15 totes.',
      icon: Activity,
    },
    {
      id: 'ir-gates',
      title: 'IR Optical Sensors',
      detail: '2 Gates (Direction)',
      status: 'Online',
      summary: 'Independent optical break-beam sensors confirming true cart passage.',
      icon: Box,
    },
    {
      id: 'edge-pc',
      title: 'Fusion Edge Unit',
      detail: '1 Unit (Active)',
      status: 'Online',
      summary: 'Combines RFID, BLE motion, and IR sensor streams in real time.',
      icon: Server,
    },
  ];

  const activeHw = hardwareCards.find((c) => c.id === selectedHwId);

  const handleSubmitRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEpc.trim() || !newBle.trim()) return;
    onRegisterTote(newEpc.trim().toUpperCase(), newBle.trim().toUpperCase(), newLoc);
    setShowRegisterModal(false);
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Device Registry & Status
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            View all paired RFID + BLE totes and check connected portal sensors.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowRegisterModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
        >
          <Plus className="w-4 h-4" />
          Add Tote
        </button>
      </div>

      {/* Sub-tabs & Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg w-fit">
          {(
            [
              { id: 'totes', label: 'Tote Registry' },
              { id: 'hardware', label: 'Connected Hardware' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSubTab(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                subTab === tab.id
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {subTab === 'totes' && (
          <div className="relative w-64 max-w-full">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Filter by EPC, BLE ID, or zone..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
            />
          </div>
        )}
      </div>

      {subTab === 'totes' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60">
                  <th className="py-3 px-4">Tote ID</th>
                  <th className="py-3 px-4">RFID (EPC)</th>
                  <th className="py-3 px-4">BLE Beacon ID</th>
                  <th className="py-3 px-4 text-right">Battery</th>
                  <th className="py-3 px-4">Zone & Placement</th>
                  <th className="py-3 px-4">Temp Sensor</th>
                  <th className="py-3 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {pagedTotes.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-3 px-4 font-mono font-semibold text-slate-900 dark:text-slate-100">
                      {t.id}
                    </td>
                    <td className="py-3 px-4 font-mono text-blue-600 dark:text-blue-400">
                      {t.epc}
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300">
                      {t.bleId}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200">
                      {t.batteryPct}%
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800 dark:text-slate-200">
                        {t.location === 'Cart (Moving)' ? 'Dock Door Cart' : 'Steel Rack'}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {t.slotLabel}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono tabular-nums">
                      {t.tempSensorFitted ? (
                        <span className="inline-flex items-center gap-1 text-slate-800 dark:text-slate-200">
                          <Thermometer className="w-3.5 h-3.5 text-emerald-600" />
                          {t.measuredTempC?.toFixed(1)}°C
                        </span>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-emerald-600 dark:text-emerald-400">
                      Online
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Showing {filteredTotes.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredTotes.length)} of {filteredTotes.length} totes
            </span>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPage(p)}
                  className={`w-7 h-7 rounded-md font-mono tabular-nums text-xs font-medium transition-colors ${
                    safePage === p
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {subTab === 'hardware' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/60">
                <th className="py-3 px-4">Hardware Device</th>
                <th className="py-3 px-4">Role in Pipeline</th>
                <th className="py-3 px-4 text-right">Qty</th>
                <th className="py-3 px-4 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {subsystems.map((sub) => (
                <tr key={sub.id}>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                    {sub.name}
                  </td>
                  <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                    {sub.purpose}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums">{sub.qty}</td>
                  <td className="py-3 px-4 text-right font-medium">
                    <span
                      className={
                        sub.status === 'Online'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-amber-600 dark:text-amber-400'
                      }
                    >
                      {sub.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Hardware Devices Summary Cards */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Hardware Devices Summary
          </h3>
          {activeHw && (
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {activeHw.summary}
            </span>
          )}
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {hardwareCards.map((card) => {
            const Icon = card.icon;
            const isSel = selectedHwId === card.id;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => setSelectedHwId(isSel ? null : card.id)}
                className={`text-left rounded-lg border p-3.5 transition-colors ${
                  isSel
                    ? 'border-blue-600 bg-blue-50/60 dark:bg-blue-950/40'
                    : 'border-slate-200 dark:border-slate-800 hover:border-blue-400'
                }`}
              >
                <Icon className="w-5 h-5 text-blue-600 dark:text-blue-400 mb-2" />
                <p className="text-xs font-semibold text-slate-900 dark:text-white">
                  {card.title}
                </p>
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5">
                  {card.detail}
                </p>
                <p
                  className={`text-[11px] font-medium mt-2 ${
                    card.status === 'Online'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {card.status}
                </p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Add Tote Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <form
            onSubmit={handleSubmitRegister}
            className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Add Paired Tote
              </h3>
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs">
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  RFID Tag (EPC)
                </label>
                <input
                  type="text"
                  value={newEpc}
                  onChange={(e) => setNewEpc(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  required
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  BLE Beacon ID
                </label>
                <input
                  type="text"
                  value={newBle}
                  onChange={(e) => setNewBle(e.target.value)}
                  className="w-full px-3 py-2 font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  required
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Placement Zone
                </label>
                <select
                  value={newLoc}
                  onChange={(e) =>
                    setNewLoc(e.target.value as 'Cart (Moving)' | 'Steel Rack (Stationary)')
                  }
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="Cart (Moving)">Dock Door Cart (Moving)</option>
                  <option value="Steel Rack (Stationary)">Steel Rack (Stationary)</option>
                </select>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowRegisterModal(false)}
                className="px-4 py-2 text-xs font-medium rounded-lg text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Add Tote
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Visually Upgraded Analytics Page                                        */
/* -------------------------------------------------------------------------- */
export const AnalyticsView: React.FC<{
  events: FusionEvent[];
  timeSeries: TimeSeriesPoint[];
  gatewayDegraded: boolean;
  onExportCsv: () => void;
}> = ({ events, timeSeries, gatewayDegraded, onExportCsv }) => {
  const [session, setSession] = useState<'run3' | 'run2' | 'run1'>('run3');

  const stats = useMemo(() => {
    const accepted = events.filter(
      (e) => (e.manualOverride ?? e.result) === 'Accepted'
    ).length;
    const rejected = events.filter(
      (e) => (e.manualOverride ?? e.result) === 'Rejected'
    ).length;
    const sortedInf = [...events]
      .map((e) => e.inferenceLatencyMs)
      .sort((a, b) => a - b);
    const sortedE2e = [...events]
      .map((e) => e.e2eLatencyMs)
      .sort((a, b) => a - b);
    const pick = (arr: number[], q: number) =>
      arr[Math.min(arr.length - 1, Math.floor(arr.length * q))] ?? 48;

    return {
      accepted,
      rejected,
      infP50: pick(sortedInf, 0.5),
      infP95: pick(sortedInf, 0.95),
      infP99: pick(sortedInf, 0.99),
      e2eP50: pick(sortedE2e, 0.5),
      e2eP95: pick(sortedE2e, 0.95),
      e2eP99: pick(sortedE2e, 0.99),
    };
  }, [events]);

  const precisionVal = session === 'run1' ? 96.4 : session === 'run2' ? 98.5 : 99.2;
  const recallVal = session === 'run1' ? 94.8 : session === 'run2' ? 96.9 : 97.9;

  const latestEvent = events[0];
  const latestAccepted =
    (latestEvent?.manualOverride ?? latestEvent?.result) === 'Accepted';

  const evidenceBars = useMemo(() => {
    if (!latestEvent) {
      return { rfid: 82, ble: 94, seq: 90, ir: 100 };
    }
    return {
      rfid: latestAccepted ? 88 : 34,
      ble:
        latestEvent.motionBle === 'Moving'
          ? gatewayDegraded
            ? 74
            : 94
          : 12,
      seq: latestEvent.antennasHit.length > 1 ? 91 : 28,
      ir: latestEvent.irTruth ? 100 : 8,
    };
  }, [latestEvent, latestAccepted, gatewayDegraded]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Analytics & Performance
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Visual breakdown of crossing accuracy, latency distribution, sensor health, and fusion evidence.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <select
            value={session}
            onChange={(e) => setSession(e.target.value as 'run3' | 'run2' | 'run1')}
            className="px-3 py-2 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100"
          >
            <option value="run3">Demo 5 – Run 3 (Live)</option>
            <option value="run2">Demo 5 – Run 2 (Baseline)</option>
            <option value="run1">Demo 5 – Run 1 (Calibration)</option>
          </select>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </div>

      {/* Top 4 Visual Metric Cards with Ring Gauges */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Crossing Precision
            </p>
            <p className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 mt-1">
              {precisionVal}%
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">True passages accepted</p>
          </div>
          <MetricRingGauge valuePct={precisionVal} color="#16a34a" />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">Crossing Recall</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400 mt-1">
              {recallVal}%
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">IR ground truth match</p>
          </div>
          <MetricRingGauge valuePct={recallVal} color="#2563eb" />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Avg. Inference Latency
            </p>
            <p className="text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 mt-1">
              {stats.infP50} ms
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Target: &lt; 100 ms</p>
          </div>
          <MetricRingGauge valuePct={Math.max(0, 100 - stats.infP50)} color="#d97706" />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-slate-500 dark:text-slate-400">False Positives</p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white mt-1">
              0.3 / hr
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">Stationary rack reads</p>
          </div>
          <MetricRingGauge valuePct={97} color="#6366f1" />
        </div>
      </div>

      {/* Interactive Time-Series Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Events Over Time
              </h3>
              <p className="text-[11px] text-slate-400">Hover points for details</p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                Accepted
              </span>
              <span className="text-rose-600 dark:text-rose-400 font-medium">
                Rejected
              </span>
            </div>
          </div>
          <EventsOverTimeChart data={timeSeries} />
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Sensor Reliability & Dropout Impact
              </h3>
              <p className="text-[11px] text-slate-400">Hover points for channel health</p>
            </div>
            <div className="flex items-center gap-3 text-xs font-mono">
              <span className="text-blue-600 dark:text-blue-400">RFID</span>
              <span className="text-amber-600 dark:text-amber-400">BLE</span>
              <span className="text-violet-600 dark:text-violet-400">IR</span>
            </div>
          </div>
          <SensorDropoutImpactChart data={timeSeries} />
        </div>
      </div>

      {/* Latency Percentiles + Event Distribution Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Latency Distribution (P50 / P95 / P99)
            </h3>
            <span className="text-xs font-mono text-amber-600 dark:text-amber-400">
              100 ms Target Marker
            </span>
          </div>
          <LatencyPercentileBars
            infP50={stats.infP50}
            infP95={stats.infP95}
            infP99={stats.infP99}
            e2eP50={stats.e2eP50}
            e2eP95={stats.e2eP95}
            e2eP99={stats.e2eP99}
          />
        </div>

        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Session Event Breakdown
          </h3>
          <div className="my-auto">
            <EventDistributionDonut
              accepted={stats.accepted}
              rejected={stats.rejected}
            />
          </div>
        </div>
      </div>

      {/* Latest Event Fusion Evidence */}
      {latestEvent && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Latest Event Decision Breakdown ({latestEvent.epc})
            </h3>
            <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {latestEvent.timestamp} · {latestEvent.inferenceLatencyMs} ms
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-4 flex items-center gap-3.5">
              {latestAccepted ? (
                <CheckCircle2 className="w-10 h-10 text-emerald-600 dark:text-emerald-400 shrink-0" />
              ) : (
                <XCircle className="w-10 h-10 text-rose-600 dark:text-rose-400 shrink-0" />
              )}
              <div>
                <p className="text-base font-semibold text-slate-900 dark:text-white">
                  {latestAccepted ? 'Crossing Confirmed' : 'Stray Read Rejected'}
                </p>
                <p className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                  Confidence: {(latestEvent.confidence * 100).toFixed(1)}%
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {latestEvent.explanation}
                </p>
              </div>
            </div>

            <div className="lg:col-span-8 space-y-3">
              {[
                { label: 'UHF RFID Signal', pct: evidenceBars.rfid },
                { label: 'BLE Motion (IMU)', pct: evidenceBars.ble },
                { label: 'Antenna Sequence', pct: evidenceBars.seq },
                { label: 'IR Sensor Gate', pct: evidenceBars.ir },
              ].map((bar) => (
                <div key={bar.label} className="grid grid-cols-12 items-center gap-3 text-xs">
                  <span className="col-span-4 text-slate-600 dark:text-slate-300">
                    {bar.label}
                  </span>
                  <div className="col-span-6 h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        latestAccepted ? 'bg-blue-600' : 'bg-rose-500'
                      }`}
                      style={{ width: `${bar.pct}%` }}
                    />
                  </div>
                  <span className="col-span-2 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                    {bar.pct}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. User-Friendly Configuration View (No Backend Plumbing Clutter)          */
/* -------------------------------------------------------------------------- */
export const ConfigurationView: React.FC<{
  isDark: boolean;
  onToggleDark: () => void;
  portalConfig: PortalLayoutConfig;
  onUpdatePortalConfig: (cfg: PortalLayoutConfig) => void;
  simSpeed: SimulationSpeed;
  onChangeSpeed: (s: SimulationSpeed) => void;
  gatewayDegraded: boolean;
  onToggleGatewayDegraded: () => void;
  rfRegion: 'FCC (902-928 MHz)' | 'ETSI (865-868 MHz)';
  onChangeRfRegion: (r: 'FCC (902-928 MHz)' | 'ETSI (865-868 MHz)') => void;
  onResetDemo: () => void;
}> = ({
  isDark,
  onToggleDark,
  portalConfig,
  onUpdatePortalConfig,
  simSpeed,
  onChangeSpeed,
  gatewayDegraded,
  onToggleGatewayDegraded,
  rfRegion,
  onChangeRfRegion,
  onResetDemo,
}) => {
  const [subTab, setSubTab] = useState<'portal' | 'preferences'>('portal');
  const [draftConfig, setDraftConfig] = useState<PortalLayoutConfig>(portalConfig);
  const [savedNotice, setSavedNotice] = useState(false);

  const handleSavePortal = () => {
    onUpdatePortalConfig(draftConfig);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleResetPortal = () => {
    const def: PortalLayoutConfig = {
      widthM: 2.0,
      heightM: 2.4,
      antennaCount: 4,
      rackOffsetM: 2.5,
      enableUhf: true,
      enableBle: true,
      enableIr: true,
    };
    setDraftConfig(def);
    onUpdatePortalConfig(def);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Portal & Display Configuration
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Adjust portal dimensions, active sensors, simulation speed, and display preferences.
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDemo}
          className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
        >
          Reset Demo Data
        </button>
      </div>

      <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg w-fit">
        <button
          type="button"
          onClick={() => setSubTab('portal')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
            subTab === 'portal'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Portal & Sensors
        </button>
        <button
          type="button"
          onClick={() => setSubTab('preferences')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors ${
            subTab === 'preferences'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-300'
          }`}
        >
          Simulation & Theme
        </button>
      </div>

      {subTab === 'portal' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              3D Portal Layout Preview
            </h3>
            <PortalSchematic3DPreview config={draftConfig} isDark={isDark} />
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Portal Size
              </h4>
              <div className="grid grid-cols-2 gap-3">
                <label className="block text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Width (m)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="1.4"
                    max="3.2"
                    value={draftConfig.widthM}
                    onChange={(e) =>
                      setDraftConfig((c) => ({
                        ...c,
                        widthM: Number(e.target.value) || 2.0,
                      }))
                    }
                    className="mt-1 w-full px-3 py-1.5 font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </label>
                <label className="block text-xs">
                  <span className="text-slate-500 dark:text-slate-400">Height (m)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="1.8"
                    max="3.2"
                    value={draftConfig.heightM}
                    onChange={(e) =>
                      setDraftConfig((c) => ({
                        ...c,
                        heightM: Number(e.target.value) || 2.4,
                      }))
                    }
                    className="mt-1 w-full px-3 py-1.5 font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </label>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <label className="block">
                <span className="text-slate-500 dark:text-slate-400">
                  UHF Antennas
                </span>
                <select
                  value={draftConfig.antennaCount}
                  onChange={(e) =>
                    setDraftConfig((c) => ({
                      ...c,
                      antennaCount: Number(e.target.value) as 2 | 4,
                    }))
                  }
                  className="mt-1 w-full px-3 py-1.5 font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value={4}>4 Antennas (A1–A4)</option>
                  <option value={2}>2 Antennas (A1–A2)</option>
                </select>
              </label>

              <label className="block">
                <span className="text-slate-500 dark:text-slate-400">
                  Steel Rack Offset (m)
                </span>
                <input
                  type="number"
                  step="0.1"
                  min="1.5"
                  max="5.0"
                  value={draftConfig.rackOffsetM}
                  onChange={(e) =>
                    setDraftConfig((c) => ({
                      ...c,
                      rackOffsetM: Number(e.target.value) || 2.5,
                    }))
                  }
                  className="mt-1 w-full px-3 py-1.5 font-mono rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                />
              </label>
            </div>

            <div>
              <h4 className="text-xs font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Active Sensors
              </h4>
              <div className="space-y-2 text-xs">
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.enableUhf}
                    onChange={(e) =>
                      setDraftConfig((c) => ({ ...c, enableUhf: e.target.checked }))
                    }
                    className="rounded accent-blue-600"
                  />
                  <span>UHF RFID Reader & Antennas</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.enableBle}
                    onChange={(e) =>
                      setDraftConfig((c) => ({ ...c, enableBle: e.target.checked }))
                    }
                    className="rounded accent-blue-600"
                  />
                  <span>BLE Motion Beacons & Gateway</span>
                </label>
                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draftConfig.enableIr}
                    onChange={(e) =>
                      setDraftConfig((c) => ({ ...c, enableIr: e.target.checked }))
                    }
                    className="rounded accent-blue-600"
                  />
                  <span>IR Optical Gate Sensors (2)</span>
                </label>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              {savedNotice && (
                <span className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                  Saved
                </span>
              )}
              <button
                type="button"
                onClick={handleResetPortal}
                className="px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={handleSavePortal}
                className="px-4 py-2 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700"
              >
                Apply Layout
              </button>
            </div>
          </div>
        </div>
      )}

      {subTab === 'preferences' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Cart Movement Speed
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Adjust how quickly the rolling cart passes through the 3D dock-door portal.
            </p>
            <div className="flex items-center gap-2">
              {(['slow', 'nominal', 'fast'] as SimulationSpeed[]).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => onChangeSpeed(spd)}
                  className={`px-3.5 py-2 text-xs font-medium rounded-lg border capitalize transition-colors ${
                    simSpeed === spd
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {spd}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Interface Theme
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch between crisp Light Mode and Dark Mode across the dashboard and 3D scene.
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => isDark && onToggleDark()}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                  !isDark
                    ? 'border-blue-600 bg-blue-50 text-blue-700'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Light Mode
              </button>
              <button
                type="button"
                onClick={() => !isDark && onToggleDark()}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                  isDark
                    ? 'border-blue-600 bg-blue-950/40 text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                Dark Mode
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Gateway Dropout Simulation
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Test how the fusion pipeline handles a disconnected BLE gateway while keeping false reads rejected.
            </p>
            <button
              type="button"
              onClick={onToggleGatewayDegraded}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors ${
                gatewayDegraded
                  ? 'border-amber-600 bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              {gatewayDegraded ? 'BLE Gateway 2: Offline' : 'Simulate Gateway Dropout'}
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Regional UHF Frequency
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Select the operating RFID frequency band for your facility.
            </p>
            <div className="flex items-center gap-2">
              {(['FCC (902-928 MHz)', 'ETSI (865-868 MHz)'] as const).map((reg) => (
                <button
                  key={reg}
                  type="button"
                  onClick={() => onChangeRfRegion(reg)}
                  className={`px-3 py-2 text-xs font-mono rounded-lg border transition-colors ${
                    rfRegion === reg
                      ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {reg}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
