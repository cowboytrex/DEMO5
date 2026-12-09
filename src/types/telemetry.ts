export type NavigationTab =
  | 'operations'
  | 'events'
  | 'registry'
  | 'analytics'
  | 'configuration';

export type ShowcaseProductId =
  | 'smart-tote'
  | 'portal-arch'
  | 'uhf-reader'
  | 'panel-antenna'
  | 'ble-gateway'
  | 'ir-gate';

export type ToteLocation = 'Cart (Moving)' | 'Steel Rack (Stationary)';

export type MotionState = 'Moving' | 'Stationary';

export type CrossingResult = 'Accepted' | 'Rejected';

export type SimulationSpeed = 'slow' | 'nominal' | 'fast';

export interface PortalLayoutConfig {
  widthM: number;
  heightM: number;
  antennaCount: 2 | 4;
  rackOffsetM: number;
  enableUhf: boolean;
  enableBle: boolean;
  enableIr: boolean;
}

export interface ToteRecord {
  id: string;
  toteNumber: number;
  epc: string;
  bleId: string;
  location: ToteLocation;
  slotLabel: string;
  beaconModel: string;
  firmware: string;
  tempSensorFitted: boolean;
  measuredTempC: number | null;
  batteryPct: number;
  lastRssiDbm: number;
  avgRssiDbm: number;
  readCount: number;
  imuAccelG: number;
  motionState: MotionState;
  pairingVerified: boolean;
  clockOffsetMs: number;
}

export interface FusionEvent {
  id: string;
  timestamp: string;
  epochMs: number;
  toteId: string;
  epc: string;
  bleId: string;
  antennaSeq: string;
  antennasHit: number[];
  rssiDbm: number;
  rssiPeakDbm: number;
  readCount: number;
  motionBle: MotionState;
  imuEnergyG: number;
  irTruth: boolean;
  irDirection: 'Inbound' | 'Outbound' | 'None';
  result: CrossingResult;
  confidence: number;
  inferenceLatencyMs: number;
  e2eLatencyMs: number;
  explanation: string;
  manualOverride?: CrossingResult | null;
  overrideReason?: string;
  tempAnomaly?: boolean;
  gatewayDegraded?: boolean;
}

export interface HardwareSubsystem {
  id: string;
  name: string;
  qty: string;
  specification: string;
  purpose: string;
  status: 'Online' | 'Degraded' | 'Unverified';
  interfaceType: string;
  poeSupported: boolean | 'Unverified';
  ipOrPort?: string;
}

export interface UnresolvedProcurementItem {
  id: string;
  item: string;
  whyItMatters: string;
  actionBeforeBuild: string;
  verified: boolean;
  verifiedNote: string;
}

export interface MvpDemoStep {
  stepNumber: number;
  title: string;
  description: string;
  completed: boolean;
}

export interface TimeSeriesPoint {
  label: string;
  acceptedMoving: number;
  rejectedStray: number;
  rfidHealth: number;
  bleHealth: number;
  irHealth: number;
}

export interface PortalCameraPreset {
  id: 'overview' | 'portal' | 'cart' | 'rack' | 'edge' | 'top';
  label: string;
  position: [number, number, number];
  target: [number, number, number];
}
