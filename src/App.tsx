import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  BarChart3,
  Box,
  Check,
  Download,
  Layers,
  Menu,
  Moon,
  Radio,
  RotateCcw,
  Sliders,
  Sun,
  X,
  XCircle,
} from 'lucide-react';
import { PortalDigitalTwin3D } from './components/PortalDigitalTwin3D';
import {
  AnalyticsView,
  ConfigurationView,
  DeviceRegistryView,
  EventsLogView,
} from './components/SecondaryViews';
import { EventsOverTimeChart, RssiSparkline } from './components/TelemetryCharts';
import {
  HARDWARE_SUBSYSTEMS,
  INITIAL_EVENTS,
  INITIAL_TIME_SERIES,
  INITIAL_TOTES,
} from './data/demo5Data';
import {
  FusionEvent,
  HardwareSubsystem,
  NavigationTab,
  PortalLayoutConfig,
  SimulationSpeed,
  TimeSeriesPoint,
  ToteRecord,
} from './types/telemetry';

const NAV_ITEMS: Array<{
  id: NavigationTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}> = [
  { id: 'operations', label: 'Live Operations', icon: Activity },
  { id: 'events', label: 'RFID Events', icon: Radio },
  { id: 'registry', label: 'Device Registry', icon: Layers },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'configuration', label: 'Configuration', icon: Sliders },
];

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('gao_fusiontrack_theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('gao_fusiontrack_theme', isDark ? 'dark' : 'light');
    } catch {
      // ignore storage failure
    }
  }, [isDark]);

  const [activeTab, setActiveTab] = useState<NavigationTab>('operations');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [totes, setTotes] = useState<ToteRecord[]>(INITIAL_TOTES);
  const [events, setEvents] = useState<FusionEvent[]>(INITIAL_EVENTS);
  const [timeSeries, setTimeSeries] = useState<TimeSeriesPoint[]>(INITIAL_TIME_SERIES);
  const [subsystems, setSubsystems] = useState<HardwareSubsystem[]>(HARDWARE_SUBSYSTEMS);

  const [portalConfig, setPortalConfig] = useState<PortalLayoutConfig>({
    widthM: 2.0,
    heightM: 2.4,
    antennaCount: 4,
    rackOffsetM: 2.5,
    enableUhf: true,
    enableBle: true,
    enableIr: true,
  });

  const [isPlaying, setIsPlaying] = useState(true);
  const [simSpeed, setSimSpeed] = useState<SimulationSpeed>('nominal');
  const [gatewayDegraded, setGatewayDegraded] = useState(false);
  const [rfRegion, setRfRegion] = useState<'FCC (902-928 MHz)' | 'ETSI (865-868 MHz)'>(
    'FCC (902-928 MHz)'
  );
  const [selectedEpc, setSelectedEpc] = useState<string>('EPC1234');
  const [dockDoor, setDockDoor] = useState<'Dock Door 01' | 'Dock Door 02'>('Dock Door 01');

  const eventSeqRef = useRef(1000);
  const totesRef = useRef<ToteRecord[]>(totes);
  useEffect(() => {
    totesRef.current = totes;
  }, [totes]);

  useEffect(() => {
    setSubsystems((prev) =>
      prev.map((sub) =>
        sub.id === 'ble-gateways'
          ? {
              ...sub,
              qty: gatewayDegraded ? '1 of 2 Online' : '2',
              status: gatewayDegraded ? 'Degraded' : 'Online',
            }
          : sub
      )
    );
  }, [gatewayDegraded]);

  useEffect(() => {
    if (!isPlaying) return;
    const interval = window.setInterval(() => {
      const rackTotes = totesRef.current.filter(
        (t) => t.location === 'Steel Rack (Stationary)'
      );
      if (rackTotes.length === 0) return;
      const pick = rackTotes[Math.floor(Math.random() * rackTotes.length)];
      const strayRssi = -68 - Math.floor(Math.random() * 8);
      const now = new Date();
      const ts = now.toTimeString().slice(0, 8);
      eventSeqRef.current += 1;

      const newEvt: FusionEvent = {
        id: `EVT-${eventSeqRef.current}`,
        timestamp: ts,
        epochMs: now.getTime(),
        toteId: pick.id,
        epc: pick.epc,
        bleId: pick.bleId,
        antennaSeq: Math.random() > 0.3 ? 'A3' : 'A4',
        antennasHit: [3],
        rssiDbm: strayRssi,
        rssiPeakDbm: strayRssi + 2,
        readCount: 2 + Math.floor(Math.random() * 4),
        motionBle: 'Stationary',
        imuEnergyG: 0.01 + Number((Math.random() * 0.02).toFixed(2)),
        irTruth: false,
        irDirection: 'None',
        result: 'Rejected',
        confidence: gatewayDegraded ? 0.942 : 0.993,
        inferenceLatencyMs: 38 + Math.floor(Math.random() * 10),
        e2eLatencyMs: 64 + Math.floor(Math.random() * 14),
        gatewayDegraded,
        explanation: gatewayDegraded
          ? 'Stray rack read on A3 (-70 dBm); IR sensor clear prevents false crossing.'
          : `Stationary rack tote (~${portalConfig.rackOffsetM.toFixed(1)}m offset); BLE stationary, IR sensor clear.`,
      };

      setEvents((prev) => [newEvt, ...prev].slice(0, 60));
      setTotes((currTotes) =>
        currTotes.map((t) =>
          t.epc === pick.epc ? { ...t, lastRssiDbm: strayRssi, readCount: t.readCount + 1 } : t
        )
      );
    }, 5200);

    return () => window.clearInterval(interval);
  }, [isPlaying, gatewayDegraded, portalConfig.rackOffsetM]);

  const handlePortalPassage = useCallback(
    (direction: 'Inbound' | 'Outbound') => {
      const now = new Date();
      const ts = now.toTimeString().slice(0, 8);
      const movingTotes = totes.filter((t) => t.location === 'Cart (Moving)');
      const seqOptions = ['A1 → A2', 'A2 → A4', 'A1 → A3', 'A1 → A2 → A4'];

      const picked = [
        movingTotes[Math.floor(Math.random() * Math.min(3, movingTotes.length))],
        movingTotes[
          Math.min(movingTotes.length - 1, 3 + Math.floor(Math.random() * 3))
        ],
      ].filter(Boolean);

      const created: FusionEvent[] = picked.map((tote, idx) => {
        const rssi = -40 - Math.floor(Math.random() * 7);
        const infMs = 41 + Math.floor(Math.random() * 12);
        const e2eMs = infMs + 28 + Math.floor(Math.random() * 14);
        const conf = gatewayDegraded
          ? 0.915 + Math.random() * 0.03
          : 0.982 + Math.random() * 0.012;

        eventSeqRef.current += 1;
        return {
          id: `EVT-${eventSeqRef.current}`,
          timestamp: ts,
          epochMs: now.getTime() + idx,
          toteId: tote.id,
          epc: tote.epc,
          bleId: tote.bleId,
          antennaSeq: seqOptions[(tote.toteNumber + idx) % seqOptions.length],
          antennasHit: idx % 2 === 0 ? [1, 2] : [2, 4],
          rssiDbm: rssi,
          rssiPeakDbm: rssi + 3,
          readCount: 14 + Math.floor(Math.random() * 7),
          motionBle: 'Moving',
          imuEnergyG: Number((1.1 + Math.random() * 0.16).toFixed(2)),
          irTruth: portalConfig.enableIr,
          irDirection: portalConfig.enableIr ? direction : 'None',
          result: 'Accepted',
          confidence: Number(conf.toFixed(3)),
          inferenceLatencyMs: infMs,
          e2eLatencyMs: e2eMs,
          gatewayDegraded,
          explanation: gatewayDegraded
            ? `${direction} passage confirmed via antenna sequence + IR sensor (1 BLE gateway offline).`
            : `Genuine ${direction.toLowerCase()} crossing: strong RFID (${rssi} dBm), BLE motion active, IR sensor triggered.`,
        };
      });

      setEvents((prev) => [...created, ...prev].slice(0, 60));

      setTimeSeries((prev) => {
        const last = prev[prev.length - 1];
        const nextLabel = ts.slice(0, 5);
        const updatedPoint: TimeSeriesPoint = {
          label: nextLabel,
          acceptedMoving: Math.min(24, last.acceptedMoving + 1),
          rejectedStray: last.rejectedStray,
          rfidHealth: 100,
          bleHealth: gatewayDegraded ? 84 : 99,
          irHealth: 100,
        };
        if (last.label === nextLabel) {
          return [...prev.slice(0, -1), updatedPoint];
        }
        return [...prev.slice(1), updatedPoint];
      });
    },
    [totes, gatewayDegraded, portalConfig.enableIr]
  );

  const kpis = useMemo(() => {
    const acceptedCount = events.filter(
      (e) => (e.manualOverride ?? e.result) === 'Accepted'
    ).length;
    const rejectedCount = events.filter(
      (e) => (e.manualOverride ?? e.result) === 'Rejected'
    ).length;
    const avgConf =
      events.length > 0
        ? (events.reduce((acc, e) => acc + e.confidence, 0) / events.length) * 100
        : 98.7;
    const avgInfLatency =
      events.length > 0
        ? Math.round(events.reduce((acc, e) => acc + e.inferenceLatencyMs, 0) / events.length)
        : 48;
    const movingToteCount = totes.filter((t) => t.location === 'Cart (Moving)').length;
    const rackToteCount = totes.filter((t) => t.location === 'Steel Rack (Stationary)').length;

    return {
      totalTotes: totes.length,
      movingToteCount,
      rackToteCount,
      acceptedEvents: acceptedCount,
      rejectedEvents: rejectedCount,
      avgConf: avgConf.toFixed(1),
      avgInfLatency,
    };
  }, [events, totes]);

  const selectedTote = useMemo(
    () => totes.find((t) => t.epc === selectedEpc) ?? totes[0],
    [totes, selectedEpc]
  );

  const selectedToteRssiTrend = useMemo(() => {
    const vals = events
      .filter((e) => e.epc === selectedTote.epc)
      .slice(0, 7)
      .reverse()
      .map((e) => e.rssiDbm);
    if (vals.length >= 4) return vals;
    const base = selectedTote.avgRssiDbm;
    return [base - 3, base - 1, base + 2, base, base - 2, selectedTote.lastRssiDbm];
  }, [events, selectedTote]);

  const handleExportCsv = () => {
    const headers = [
      'EventID',
      'Timestamp',
      'EPC',
      'BLE_ID',
      'Antenna_Seq',
      'RSSI_dBm',
      'Read_Count',
      'BLE_Motion',
      'IR_Sensor',
      'Result',
      'Confidence',
      'Inference_ms',
    ];
    const rows = events.map((e) =>
      [
        e.id,
        e.timestamp,
        e.epc,
        e.bleId,
        e.antennaSeq,
        e.rssiDbm,
        e.readCount,
        e.motionBle,
        e.irTruth,
        e.manualOverride ?? e.result,
        e.confidence,
        e.inferenceLatencyMs,
      ].join(',')
    );
    const blob = new Blob([[headers.join(','), ...rows].join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `gao_fusiontrack_events_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetDemo = () => {
    setTotes(INITIAL_TOTES);
    setEvents(INITIAL_EVENTS);
    setTimeSeries(INITIAL_TIME_SERIES);
    setGatewayDegraded(false);
    setSimSpeed('nominal');
    setIsPlaying(true);
    setSelectedEpc('EPC1234');
  };

  const handleOverrideEvent = (
    eventId: string,
    override: 'Accepted' | 'Rejected',
    reason: string
  ) => {
    setEvents((prev) =>
      prev.map((ev) =>
        ev.id === eventId
          ? { ...ev, manualOverride: override, overrideReason: reason }
          : ev
      )
    );
  };

  const handleRegisterTote = (
    epc: string,
    bleId: string,
    location: 'Cart (Moving)' | 'Steel Rack (Stationary)'
  ) => {
    const nextNum = totes.length + 1;
    const newTote: ToteRecord = {
      id: `TOTE-${String(nextNum).padStart(2, '0')}`,
      toteNumber: nextNum,
      epc,
      bleId,
      location,
      slotLabel:
        location === 'Cart (Moving)'
          ? `Cart Deck Custom ${nextNum}`
          : `Rack Bay Custom ${nextNum}`,
      beaconModel: 'GAO-IMU-B3',
      firmware: 'v2.4.1',
      tempSensorFitted: false,
      measuredTempC: null,
      batteryPct: 98,
      lastRssiDbm: location === 'Cart (Moving)' ? -44 : -72,
      avgRssiDbm: location === 'Cart (Moving)' ? -44 : -72,
      readCount: 1,
      imuAccelG: location === 'Cart (Moving)' ? 1.12 : 0.01,
      motionState: location === 'Cart (Moving)' ? 'Moving' : 'Stationary',
      pairingVerified: true,
      clockOffsetMs: 1.4,
    };
    setTotes((prev) => [newTote, ...prev]);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-200">
      {/* Left Sidebar Navigation (Desktop) */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-200 dark:border-slate-800">
          <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
            <Box className="w-4 h-4" />
          </div>
          <span className="font-display font-bold text-base tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            GAO FusionTrack
          </span>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400 space-y-1.5">
          <div className="flex items-center justify-between">
            <span>System Status</span>
            <span
              className={`font-medium ${
                gatewayDegraded
                  ? 'text-amber-600 dark:text-amber-400'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {gatewayDegraded ? 'Degraded (1 GW)' : 'Online'}
            </span>
          </div>
          <div className="flex items-center justify-between font-mono tabular-nums">
            <span>Portal Size</span>
            <span className="text-slate-700 dark:text-slate-300">
              {portalConfig.widthM.toFixed(1)}m × {portalConfig.heightM.toFixed(1)}m
            </span>
          </div>
          <div className="flex items-center justify-between font-mono tabular-nums">
            <span>Active Band</span>
            <span className="text-slate-700 dark:text-slate-300">
              {rfRegion.split(' ')[0]}
            </span>
          </div>
        </div>
      </aside>

      {/* Mobile Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
              <span className="font-display font-bold text-base text-slate-900 dark:text-white">
                GAO FusionTrack
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 truncate">
                <span>Demo 5</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {isPlaying ? 'Live Simulation' : 'Paused'}
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                Hybrid BLE + UHF RFID Dock-Door Telemetry Fusion
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <select
              value={dockDoor}
              onChange={(e) =>
                setDockDoor(e.target.value as 'Dock Door 01' | 'Dock Door 02')
              }
              className="hidden md:block px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              aria-label="Select dock door"
            >
              <option value="Dock Door 01">Dock Door 01</option>
              <option value="Dock Door 02">Dock Door 02</option>
            </select>

            <button
              type="button"
              onClick={handleResetDemo}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset
            </button>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors whitespace-nowrap"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <Sun className="w-3.5 h-3.5 text-amber-400" />
              ) : (
                <Moon className="w-3.5 h-3.5 text-slate-600" />
              )}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-blue-600 text-white hover:bg-blue-700 transition-colors whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Export CSV</span>
            </button>
          </div>
        </header>

        {/* Active View Viewport */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activeTab === 'operations' && (
                <div className="space-y-6">
                  <div>
                    <h2 className="text-xl font-semibold text-slate-900 dark:text-white">
                      System Overview – Demo 5
                    </h2>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      Interactive 3D portal view with live UHF RFID, BLE motion, antenna zones, and IR optical sensors.
                    </p>
                  </div>

                  {/* Top 4 KPI Cards */}
                  <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Total Totes
                      </p>
                      <div className="mt-1.5 flex items-baseline justify-between">
                        <span className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                          {kpis.totalTotes}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {kpis.movingToteCount} Cart · {kpis.rackToteCount} Rack
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Accepted Crossings (Moving)
                      </p>
                      <div className="mt-1.5 flex items-baseline justify-between">
                        <span className="text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400">
                          {kpis.acceptedEvents}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          IR Verified
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Rejected (Stray Reads)
                      </p>
                      <div className="mt-1.5 flex items-baseline justify-between">
                        <span className="text-2xl font-bold font-mono tabular-nums text-rose-600 dark:text-rose-400">
                          {kpis.rejectedEvents}
                        </span>
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          Static Rack Filtered
                        </span>
                      </div>
                    </div>

                    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        AI Confidence (Target: 99.8%)
                      </p>
                      <div className="mt-1.5 flex items-baseline justify-between">
                        <span className="text-2xl font-bold font-mono tabular-nums text-blue-600 dark:text-blue-400">
                          {kpis.avgConf}%
                        </span>
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {kpis.avgInfLatency} ms inf.
                        </span>
                      </div>
                    </div>
                  </section>

                  {/* Center Hero: Interactive 3D Portal with RFID / BLE / Antenna / IR Sensor Labels */}
                  <PortalDigitalTwin3D
                    totes={totes}
                    isDark={isDark}
                    isPlaying={isPlaying}
                    onTogglePlay={() => setIsPlaying((p) => !p)}
                    simSpeed={simSpeed}
                    onChangeSpeed={setSimSpeed}
                    gatewayDegraded={gatewayDegraded}
                    onToggleGatewayDegraded={() => setGatewayDegraded((g) => !g)}
                    onPortalPassage={handlePortalPassage}
                    onSelectToteEpc={(epc) => setSelectedEpc(epc)}
                    onTriggerCartPass={() => handlePortalPassage('Inbound')}
                  />

                  {/* Bottom Split: Recent Events + Crossing Trend + Selected Tote */}
                  <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          Recent Events
                        </h3>
                        <button
                          type="button"
                          onClick={() => setActiveTab('events')}
                          className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
                        >
                          View All
                        </button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {events.slice(0, 5).map((ev) => {
                              const eff = ev.manualOverride ?? ev.result;
                              const isSel = ev.epc === selectedTote.epc;
                              return (
                                <tr
                                  key={ev.id}
                                  onClick={() => setSelectedEpc(ev.epc)}
                                  className={`cursor-pointer transition-colors ${
                                    isSel
                                      ? 'bg-blue-50/70 dark:bg-blue-950/35'
                                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                                  }`}
                                >
                                  <td className="py-2.5 pr-2 font-mono tabular-nums text-slate-500 dark:text-slate-400">
                                    {ev.timestamp}
                                  </td>
                                  <td className="py-2.5 px-2 font-mono font-semibold text-slate-900 dark:text-white">
                                    {ev.epc}
                                  </td>
                                  <td className="py-2.5 px-2 font-mono text-slate-500 dark:text-slate-400">
                                    {ev.antennaSeq}
                                  </td>
                                  <td className="py-2.5 pl-2 text-right font-medium">
                                    <span
                                      className={`inline-flex items-center gap-1 ${
                                        eff === 'Accepted'
                                          ? 'text-emerald-600 dark:text-emerald-400'
                                          : 'text-rose-600 dark:text-rose-400'
                                      }`}
                                    >
                                      {eff === 'Accepted' ? (
                                        <Check className="w-3.5 h-3.5" />
                                      ) : (
                                        <XCircle className="w-3.5 h-3.5" />
                                      )}
                                      {eff}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                          Crossing Trend (Last 30 min)
                        </h3>
                        <div className="flex items-center gap-2.5 text-[11px]">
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

                    <div className="lg:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 flex flex-col justify-between">
                      <div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          Selected Tote
                        </p>
                        <div className="flex items-baseline justify-between mt-0.5">
                          <h3 className="text-base font-bold font-mono text-slate-900 dark:text-white">
                            {selectedTote.epc}
                          </h3>
                          <span className="text-xs font-mono text-blue-600 dark:text-blue-400">
                            {selectedTote.bleId}
                          </span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 mt-3 text-xs">
                          <div>
                            <span className="text-slate-500 dark:text-slate-400">RSSI</span>
                            <p className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white">
                              {selectedTote.avgRssiDbm} dBm
                            </p>
                          </div>
                          <div>
                            <span className="text-slate-500 dark:text-slate-400">Motion</span>
                            <p className="font-mono font-semibold text-slate-900 dark:text-white">
                              {selectedTote.motionState}
                            </p>
                          </div>
                        </div>
                      </div>
                      <div className="mt-3">
                        <RssiSparkline
                          values={selectedToteRssiTrend}
                          isMoving={selectedTote.motionState === 'Moving'}
                        />
                      </div>
                    </div>
                  </section>
                </div>
              )}

              {activeTab === 'events' && (
                <EventsLogView
                  events={events}
                  selectedEpc={selectedEpc}
                  onSelectToteEpc={setSelectedEpc}
                  onOverrideEvent={handleOverrideEvent}
                  onExportCsv={handleExportCsv}
                  onRefreshStream={() => handlePortalPassage('Inbound')}
                />
              )}

              {activeTab === 'registry' && (
                <DeviceRegistryView
                  totes={totes}
                  subsystems={subsystems}
                  onRegisterTote={handleRegisterTote}
                />
              )}

              {activeTab === 'analytics' && (
                <AnalyticsView
                  events={events}
                  timeSeries={timeSeries}
                  gatewayDegraded={gatewayDegraded}
                  onExportCsv={handleExportCsv}
                />
              )}

              {activeTab === 'configuration' && (
                <ConfigurationView
                  isDark={isDark}
                  onToggleDark={() => setIsDark((d) => !d)}
                  portalConfig={portalConfig}
                  onUpdatePortalConfig={setPortalConfig}
                  simSpeed={simSpeed}
                  onChangeSpeed={setSimSpeed}
                  gatewayDegraded={gatewayDegraded}
                  onToggleGatewayDegraded={() => setGatewayDegraded((g) => !g)}
                  rfRegion={rfRegion}
                  onChangeRfRegion={setRfRegion}
                  onResetDemo={handleResetDemo}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
