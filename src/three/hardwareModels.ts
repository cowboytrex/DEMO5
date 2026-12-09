import * as THREE from 'three';
import {
  createBeaconFaceTexture,
  createBrushedMetalRoughnessTexture,
  createEpcLabelTexture,
} from './proceduralTextures';

export interface InspectableMetadata {
  inspectId: string;
  inspectTitle: string;
  inspectCategory: string;
  inspectSummary: string;
}

function tagInspectable(obj: THREE.Object3D, meta: InspectableMetadata) {
  obj.userData.inspect = meta;
  obj.traverse((child) => {
    child.userData.inspect = meta;
  });
}

function setExplodeOffset(obj: THREE.Object3D, x: number, y: number, z: number) {
  obj.userData.basePos = obj.position.clone();
  obj.userData.explodeOffset = new THREE.Vector3(x, y, z);
}

export interface SharedHardwareMaterials {
  brushedAluminum: THREE.MeshPhysicalMaterial;
  darkChassis: THREE.MeshStandardMaterial;
  toteBlue: THREE.MeshPhysicalMaterial;
  toteRim: THREE.MeshStandardMaterial;
  radomeWhite: THREE.MeshPhysicalMaterial;
  rackSteelBlue: THREE.MeshStandardMaterial;
  rackBeamOrange: THREE.MeshStandardMaterial;
  brassConnector: THREE.MeshStandardMaterial;
  coaxJacket: THREE.MeshStandardMaterial;
  ethernetCable: THREE.MeshStandardMaterial;
  pcbGreen: THREE.MeshStandardMaterial;
  opticalLens: THREE.MeshPhysicalMaterial;
  rubberWheel: THREE.MeshStandardMaterial;
  copperInlay: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createSharedHardwareMaterials(
  isSoftwareGl: boolean
): SharedHardwareMaterials {
  const brushedRough = createBrushedMetalRoughnessTexture();

  const brushedAluminum = new THREE.MeshPhysicalMaterial({
    color: 0xcbd5e1,
    metalness: 0.88,
    roughness: 0.28,
    roughnessMap: brushedRough,
    anisotropy: 0.7,
    clearcoat: 0.15,
  });

  const darkChassis = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    metalness: 0.62,
    roughness: 0.48,
  });

  const toteBlue = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    metalness: 0.04,
    roughness: 0.42,
    clearcoat: 0.22,
    clearcoatRoughness: 0.35,
  });

  const toteRim = new THREE.MeshStandardMaterial({
    color: 0x1e40af,
    metalness: 0.05,
    roughness: 0.52,
  });

  const radomeWhite = new THREE.MeshPhysicalMaterial({
    color: 0xf1f5f9,
    metalness: 0.04,
    roughness: 0.32,
    clearcoat: 0.35,
  });

  const rackSteelBlue = new THREE.MeshStandardMaterial({
    color: 0x2563eb,
    metalness: 0.55,
    roughness: 0.44,
  });

  const rackBeamOrange = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    metalness: 0.35,
    roughness: 0.48,
  });

  const brassConnector = new THREE.MeshStandardMaterial({
    color: 0xd4af37,
    metalness: 0.92,
    roughness: 0.18,
  });

  const coaxJacket = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    metalness: 0.08,
    roughness: 0.58,
  });

  const ethernetCable = new THREE.MeshStandardMaterial({
    color: 0x0284c7,
    metalness: 0.06,
    roughness: 0.55,
  });

  const pcbGreen = new THREE.MeshStandardMaterial({
    color: 0x047857,
    metalness: 0.15,
    roughness: 0.4,
  });

  const opticalLens = new THREE.MeshPhysicalMaterial({
    color: 0x0f172a,
    metalness: 0.1,
    roughness: 0.08,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.65 : 1,
    ior: 1.52,
    clearcoat: 1.0,
  });

  const rubberWheel = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    metalness: 0.05,
    roughness: 0.85,
  });

  const copperInlay = new THREE.MeshStandardMaterial({
    color: 0xb45309,
    metalness: 0.9,
    roughness: 0.22,
  });

  const allMaterials = [
    brushedAluminum,
    darkChassis,
    toteBlue,
    toteRim,
    radomeWhite,
    rackSteelBlue,
    rackBeamOrange,
    brassConnector,
    coaxJacket,
    ethernetCable,
    pcbGreen,
    opticalLens,
    rubberWheel,
    copperInlay,
  ];

  return {
    brushedAluminum,
    darkChassis,
    toteBlue,
    toteRim,
    radomeWhite,
    rackSteelBlue,
    rackBeamOrange,
    brassConnector,
    coaxJacket,
    ethernetCable,
    pcbGreen,
    opticalLens,
    rubberWheel,
    copperInlay,
    dispose: () => {
      brushedRough.dispose();
      allMaterials.forEach((m) => m.dispose());
    },
  };
}

/**
 * 1. Dual-Tagged Smart Tote (Composite 8-part assembly, explodable)
 */
export function createSmartToteGroup(
  epc: string,
  bleId: string,
  mats: SharedHardwareMaterials,
  maxAnisotropy: number,
  options?: { scale?: number; detailed?: boolean }
): THREE.Group {
  const group = new THREE.Group();
  const s = options?.scale ?? 1;
  group.scale.setScalar(s);

  // Primary silhouette: tapered tote tub body (0.56 x 0.30 x 0.38 m)
  const bodyGeo = new THREE.BoxGeometry(0.54, 0.27, 0.36);
  const body = new THREE.Mesh(bodyGeo, mats.toteBlue);
  body.position.set(0, 0.145, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  setExplodeOffset(body, 0, -0.05, 0);
  group.add(body);

  // Base skid pad
  const baseGeo = new THREE.BoxGeometry(0.51, 0.02, 0.33);
  const basePad = new THREE.Mesh(baseGeo, mats.toteRim);
  basePad.position.set(0, 0.01, 0);
  basePad.castShadow = true;
  basePad.receiveShadow = true;
  setExplodeOffset(basePad, 0, -0.18, 0);
  group.add(basePad);

  // Flared top rim frame
  const rimGeo = new THREE.BoxGeometry(0.58, 0.032, 0.40);
  const rim = new THREE.Mesh(rimGeo, mats.toteRim);
  rim.position.set(0, 0.285, 0);
  rim.castShadow = true;
  setExplodeOffset(rim, 0, 0.22, 0);
  group.add(rim);

  // Structural vertical side ribs (Instanced or clean 4 ribs)
  const ribGeo = new THREE.BoxGeometry(0.02, 0.22, 0.372);
  [-0.18, -0.06, 0.06, 0.18].forEach((rx) => {
    const rib = new THREE.Mesh(ribGeo, mats.toteRim);
    rib.position.set(rx, 0.145, 0);
    setExplodeOffset(rib, rx * 0.2, -0.04, 0);
    group.add(rib);
  });

  // Recessed side handle grips
  const handleGeo = new THREE.BoxGeometry(0.025, 0.04, 0.14);
  [-0.275, 0.275].forEach((hx) => {
    const handle = new THREE.Mesh(handleGeo, mats.darkChassis);
    handle.position.set(hx, 0.24, 0);
    setExplodeOffset(handle, hx > 0 ? 0.16 : -0.16, 0.06, 0);
    group.add(handle);
  });

  // Passive UHF EPC Gen2 Label (front face, explodable forward +Z)
  const epcTex = createEpcLabelTexture(epc, bleId, maxAnisotropy);
  const labelMat = new THREE.MeshStandardMaterial({
    map: epcTex,
    roughness: 0.45,
    metalness: 0.02,
  });
  const epcGroup = new THREE.Group();
  epcGroup.position.set(-0.08, 0.15, 0.186);

  const epcBacking = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.11, 0.006),
    labelMat
  );
  epcGroup.add(epcBacking);

  // Visible copper dipole antenna inlay behind label (revealed when exploded)
  const inlay = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.035, 0.004),
    mats.copperInlay
  );
  inlay.position.set(0, 0, -0.005);
  epcGroup.add(inlay);

  setExplodeOffset(epcGroup, -0.05, 0.08, 0.32);
  group.add(epcGroup);

  // BLE Beacon with 3-Axis IMU (front-right mount, explodable into housing + PCB + battery)
  const bleTex = createBeaconFaceTexture(bleId, maxAnisotropy);
  const bleFaceMat = new THREE.MeshStandardMaterial({
    map: bleTex,
    roughness: 0.35,
    metalness: 0.1,
  });

  const beaconHousing = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.11, 0.028),
    [
      mats.darkChassis,
      mats.darkChassis,
      mats.darkChassis,
      mats.darkChassis,
      bleFaceMat,
      mats.darkChassis,
    ]
  );
  beaconHousing.position.set(0.14, 0.15, 0.198);
  beaconHousing.castShadow = true;
  setExplodeOffset(beaconHousing, 0.16, 0.06, 0.36);
  group.add(beaconHousing);

  // Internal 3-axis IMU PCB & coin-cell (visible in exploded view!)
  const pcbMesh = new THREE.Mesh(
    new THREE.BoxGeometry(0.086, 0.086, 0.008),
    mats.pcbGreen
  );
  pcbMesh.position.set(0.14, 0.15, 0.19);
  setExplodeOffset(pcbMesh, 0.16, 0.06, 0.24);
  group.add(pcbMesh);

  const batteryMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.025, 0.01, 20),
    mats.brushedAluminum
  );
  batteryMesh.rotation.x = Math.PI / 2;
  batteryMesh.position.set(0.14, 0.15, 0.186);
  setExplodeOffset(batteryMesh, 0.16, 0.06, 0.15);
  group.add(batteryMesh);

  tagInspectable(group, {
    inspectId: epc,
    inspectTitle: `Dual-Tagged Tote · ${epc}`,
    inspectCategory: 'Passive UHF + BLE IMU Tote',
    inspectSummary: `Paired 1:1 with ${bleId}. Passive EPC Gen2 tag on front face + 3-axis IMU BLE beacon.`,
  });

  return group;
}

/**
 * 2. UHF 4-Port Fixed RFID Reader (Composite 9-part industrial chassis)
 */
export function createUhfReaderGroup(mats: SharedHardwareMaterials): THREE.Group {
  const group = new THREE.Group();

  // Main brushed aluminum heatsink base
  const chassisBase = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.075, 0.28),
    mats.brushedAluminum
  );
  chassisBase.position.set(0, 0.038, 0);
  chassisBase.castShadow = true;
  chassisBase.receiveShadow = true;
  setExplodeOffset(chassisBase, 0, -0.08, 0);
  group.add(chassisBase);

  // Top dark powder-coated cover shell
  const topCover = new THREE.Mesh(
    new THREE.BoxGeometry(0.39, 0.045, 0.25),
    mats.darkChassis
  );
  topCover.position.set(0, 0.095, 0);
  topCover.castShadow = true;
  setExplodeOffset(topCover, 0, 0.18, 0);
  group.add(topCover);

  // Extruded heatsink fins along top
  const finGeo = new THREE.BoxGeometry(0.36, 0.015, 0.012);
  for (let i = -3; i <= 3; i++) {
    const fin = new THREE.Mesh(finGeo, mats.brushedAluminum);
    fin.position.set(0, 0.122, i * 0.03);
    setExplodeOffset(fin, 0, 0.26, i * 0.01);
    group.add(fin);
  }

  // Side mounting flanges with bolt holes
  const flangeGeo = new THREE.BoxGeometry(0.035, 0.012, 0.24);
  [-0.225, 0.225].forEach((fx) => {
    const flange = new THREE.Mesh(flangeGeo, mats.brushedAluminum);
    flange.position.set(fx, 0.008, 0);
    setExplodeOffset(flange, fx > 0 ? 0.12 : -0.12, -0.05, 0);
    group.add(flange);
  });

  // 4× Brass RP-TNC RF Antenna Ports (Ports 1–4)
  const portGroup = new THREE.Group();
  const barrelGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.036, 16);
  barrelGeo.rotateX(Math.PI / 2);
  const hexNutGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.01, 6);
  hexNutGeo.rotateX(Math.PI / 2);

  [-0.13, -0.045, 0.045, 0.13].forEach((px) => {
    const barrel = new THREE.Mesh(barrelGeo, mats.brassConnector);
    barrel.position.set(px, 0.06, 0.155);
    portGroup.add(barrel);

    const nut = new THREE.Mesh(hexNutGeo, mats.brushedAluminum);
    nut.position.set(px, 0.06, 0.142);
    portGroup.add(nut);
  });
  setExplodeOffset(portGroup, 0, 0, 0.18);
  group.add(portGroup);

  // RJ45 Ethernet / PoE port + Status LEDs on left side
  const rj45 = new THREE.Mesh(
    new THREE.BoxGeometry(0.025, 0.028, 0.036),
    mats.brushedAluminum
  );
  rj45.position.set(-0.205, 0.06, -0.05);
  setExplodeOffset(rj45, -0.15, 0, 0);
  group.add(rj45);

  // Internal RF PCB revealed during exploded view
  const internalPcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.012, 0.21),
    mats.pcbGreen
  );
  internalPcb.position.set(0, 0.068, 0);
  setExplodeOffset(internalPcb, 0, 0.06, 0);
  group.add(internalPcb);

  // Static LED indicators (Power + 4 Antenna Port LEDs)
  const ledMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x16a34a,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  for (let i = 0; i < 4; i++) {
    const led = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.008), ledMat);
    led.position.set(-0.13 + i * 0.086, 0.09, 0.128);
    setExplodeOffset(led, 0, 0.18, 0.06);
    group.add(led);
  }

  tagInspectable(group, {
    inspectId: 'uhf-reader',
    inspectTitle: 'UHF 4-Port Fixed RFID Reader',
    inspectCategory: 'RF Acquisition Hardware',
    inspectSummary: 'EPC Gen2 reader with 4 RP-TNC antenna ports, Ethernet API/SDK feed, RSSI & timestamp per read.',
  });

  return group;
}

/**
 * 3. Circularly Polarized UHF Panel Antenna (8–9 dBiC, Composite 5-part assembly)
 */
export function createPanelAntennaGroup(
  label: string,
  mats: SharedHardwareMaterials
): THREE.Group {
  const group = new THREE.Group();

  // Aluminum rear reflector backplate
  const backplate = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.28, 0.018),
    mats.brushedAluminum
  );
  backplate.position.set(0, 0.18, -0.015);
  backplate.castShadow = true;
  setExplodeOffset(backplate, 0, 0, -0.15);
  group.add(backplate);

  // Internal Copper Patch Array (visible on explode!)
  const patchArray = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.22, 0.006),
    mats.copperInlay
  );
  patchArray.position.set(0, 0.18, 0.002);
  setExplodeOffset(patchArray, 0, 0, 0.02);
  group.add(patchArray);

  // White polymer radome cover
  const radome = new THREE.Mesh(
    new THREE.BoxGeometry(0.275, 0.275, 0.032),
    mats.radomeWhite
  );
  radome.position.set(0, 0.18, 0.022);
  radome.castShadow = true;
  setExplodeOffset(radome, 0, 0, 0.22);
  group.add(radome);

  // Articulating U-Bracket mount (bottom-center grounded)
  const bracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.14, 0.08),
    mats.darkChassis
  );
  bracket.position.set(0, 0.07, -0.07);
  setExplodeOffset(bracket, 0, -0.08, -0.22);
  group.add(bracket);

  // Brass N-Female Coax Connector on rear
  const coaxPort = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.04, 16),
    mats.brassConnector
  );
  coaxPort.rotation.x = Math.PI / 2;
  coaxPort.position.set(0, 0.12, -0.04);
  setExplodeOffset(coaxPort, 0, 0, -0.2);
  group.add(coaxPort);

  tagInspectable(group, {
    inspectId: `antenna-${label.toLowerCase()}`,
    inspectTitle: `UHF Panel Antenna ${label}`,
    inspectCategory: 'Circularly Polarized (8–9 dBiC)',
    inspectSummary: `Creates spatial RF zone ${label} around the 2.0m × 2.4m dock-door portal for antenna-sequence classification.`,
  });

  return group;
}

/**
 * 4. GAO BLE Gateway (Composite 6-part assembly)
 */
export function createBleGatewayGroup(mats: SharedHardwareMaterials): THREE.Group {
  const group = new THREE.Group();

  // Main matte aluminum/slate enclosure
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.045, 0.15),
    mats.darkChassis
  );
  body.position.set(0, 0.025, 0);
  body.castShadow = true;
  setExplodeOffset(body, 0, -0.04, 0);
  group.add(body);

  // Brushed top bezel plate
  const topBezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.20, 0.012, 0.13),
    mats.brushedAluminum
  );
  topBezel.position.set(0, 0.052, 0);
  setExplodeOffset(topBezel, 0, 0.16, 0);
  group.add(topBezel);

  // Internal BLE SoC PCB
  const pcb = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.008, 0.11),
    mats.pcbGreen
  );
  pcb.position.set(0, 0.036, 0);
  setExplodeOffset(pcb, 0, 0.07, 0);
  group.add(pcb);

  // Dual articulated 2.4 GHz Dipole Omni Antennas
  const dipoleGeo = new THREE.CylinderGeometry(0.008, 0.011, 0.18, 12);
  [-0.075, 0.075].forEach((ax) => {
    const ant = new THREE.Mesh(dipoleGeo, mats.rubberWheel);
    ant.position.set(ax, 0.125, -0.065);
    ant.castShadow = true;
    setExplodeOffset(ant, ax > 0 ? 0.08 : -0.08, 0.14, -0.05);
    group.add(ant);

    const baseSwivel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.012, 0.02, 12),
      mats.brassConnector
    );
    baseSwivel.position.set(ax, 0.035, -0.065);
    group.add(baseSwivel);
  });

  // Ethernet PoE jack
  const eth = new THREE.Mesh(
    new THREE.BoxGeometry(0.024, 0.022, 0.02),
    mats.brushedAluminum
  );
  eth.position.set(0, 0.025, 0.078);
  group.add(eth);

  tagInspectable(group, {
    inspectId: 'ble-gateway',
    inspectTitle: 'GAO BLE Telemetry Gateway',
    inspectCategory: '2.4 GHz BLE Collector',
    inspectSummary: 'Simultaneously captures 15 BLE IMU beacon advertisements, timestamps & forwards RSSI/motion over Ethernet.',
  });

  return group;
}

/**
 * 5. IR Optical Gate Sensor Unit (Composite 5-part assembly)
 */
export function createIrGateGroup(
  label: string,
  mats: SharedHardwareMaterials
): THREE.Group {
  const group = new THREE.Group();

  // L-shaped steel mounting bracket
  const bracket = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.014, 0.09),
    mats.brushedAluminum
  );
  bracket.position.set(0, 0.007, 0);
  setExplodeOffset(bracket, 0, -0.1, 0);
  group.add(bracket);

  // Anodized sensor housing
  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.065, 0.14, 0.065),
    mats.darkChassis
  );
  housing.position.set(0, 0.085, 0);
  housing.castShadow = true;
  setExplodeOffset(housing, 0, 0.04, 0);
  group.add(housing);

  // Optical collimating lens (front)
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.018, 20),
    mats.opticalLens
  );
  lens.rotation.x = Math.PI / 2;
  lens.position.set(0, 0.095, 0.032);
  setExplodeOffset(lens, 0, 0.04, 0.16);
  group.add(lens);

  // Crimson IR emitter bezel ring
  const emitterRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.02, 0.003, 10, 24),
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.9,
    })
  );
  emitterRing.position.set(0, 0.095, 0.036);
  setExplodeOffset(emitterRing, 0, 0.04, 0.22);
  group.add(emitterRing);

  // Cable gland at bottom
  const gland = new THREE.Mesh(
    new THREE.CylinderGeometry(0.01, 0.012, 0.03, 12),
    mats.rubberWheel
  );
  gland.position.set(0, 0.015, -0.02);
  group.add(gland);

  tagInspectable(group, {
    inspectId: `ir-gate-${label.toLowerCase()}`,
    inspectTitle: `IR Optical Gate ${label}`,
    inspectCategory: 'Independent Passage Truth',
    inspectSummary: 'Provides independent optical break-beam passage & direction ground truth for model validation.',
  });

  return group;
}

/**
 * 6. Full Modular Dock-Door Portal Arch (2.0 m W x 2.4 m H) + 4 Antennas + Reader + Coax + 2 IR Gates
 */
export function createPortalArchAssembly(mats: SharedHardwareMaterials): {
  group: THREE.Group;
  irBeams: THREE.Mesh[];
  rfCones: THREE.Mesh[];
} {
  const group = new THREE.Group();
  const irBeams: THREE.Mesh[] = [];
  const rfCones: THREE.Mesh[] = [];

  // Portal dimensions: 2.0m wide (Z-axis span = ±1.0m), 2.4m high
  const halfW = 1.0;
  const height = 2.4;

  // Base anchor plates (2)
  const plateGeo = new THREE.BoxGeometry(0.28, 0.022, 0.28);
  [-halfW, halfW].forEach((zPos) => {
    const plate = new THREE.Mesh(plateGeo, mats.darkChassis);
    plate.position.set(0, 0.011, zPos);
    plate.receiveShadow = true;
    group.add(plate);

    // Upright extruded aluminum column
    const upright = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, height, 0.11),
      mats.brushedAluminum
    );
    upright.position.set(0, height / 2, zPos);
    upright.castShadow = true;
    upright.receiveShadow = true;
    setExplodeOffset(upright, 0, 0, zPos > 0 ? 0.18 : -0.18);
    group.add(upright);
  });

  // Top header crossbeam (2.15m total span)
  const header = new THREE.Mesh(
    new THREE.BoxGeometry(0.13, 0.12, 2.18),
    mats.brushedAluminum
  );
  header.position.set(0, height + 0.04, 0);
  header.castShadow = true;
  setExplodeOffset(header, 0, 0.28, 0);
  group.add(header);

  // Corner gusset brackets
  const gussetGeo = new THREE.BoxGeometry(0.14, 0.16, 0.16);
  [-0.9, 0.9].forEach((gz) => {
    const g = new THREE.Mesh(gussetGeo, mats.darkChassis);
    g.position.set(0, height - 0.06, gz);
    setExplodeOffset(g, 0, 0.16, gz > 0 ? 0.12 : -0.12);
    group.add(g);
  });

  // 4× Circularly Polarized UHF Panel Antennas (A1–A4)
  const antennaConfigs: Array<{
    label: string;
    pos: [number, number, number];
    rotY: number;
    rotX: number;
  }> = [
    { label: 'A1', pos: [0.08, 1.95, -0.92], rotY: 0.32, rotX: 0.15 },
    { label: 'A2', pos: [0.08, 1.95, 0.92], rotY: Math.PI - 0.32, rotX: -0.15 },
    { label: 'A3', pos: [0.08, 0.95, -0.92], rotY: 0.25, rotX: 0 },
    { label: 'A4', pos: [0.08, 0.95, 0.92], rotY: Math.PI - 0.25, rotX: 0 },
  ];

  const rfConeGeo = new THREE.ConeGeometry(0.65, 1.45, 24, 1, true);
  rfConeGeo.translate(0, -0.725, 0);
  rfConeGeo.rotateX(-Math.PI / 2);

  antennaConfigs.forEach((cfg) => {
    const ant = createPanelAntennaGroup(cfg.label, mats);
    ant.position.set(...cfg.pos);
    ant.rotation.set(cfg.rotX, cfg.rotY, 0);
    ant.scale.setScalar(0.88);
    setExplodeOffset(ant, 0.22, cfg.pos[1] > 1.4 ? 0.14 : -0.05, cfg.pos[2] > 0 ? 0.22 : -0.22);
    group.add(ant);

    // Subtle translucent RF observation cone
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.06,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cone = new THREE.Mesh(rfConeGeo, coneMat);
    cone.position.set(cfg.pos[0], cfg.pos[1] + 0.12, cfg.pos[2]);
    cone.rotation.set(cfg.rotX, cfg.rotY, 0);
    cone.userData.antennaLabel = cfg.label;
    rfCones.push(cone);
    group.add(cone);
  });

  // 4-Port UHF RFID Reader mounted on left upright
  const reader = createUhfReaderGroup(mats);
  reader.position.set(-0.14, 1.45, -1.0);
  reader.rotation.set(0, -Math.PI / 2, Math.PI / 2);
  reader.scale.setScalar(0.95);
  setExplodeOffset(reader, -0.28, 0, -0.18);
  group.add(reader);

  // Coaxial cable runs (TubeGeometry) from Reader to A1..A4
  const coaxRoutes: Array<[number, number, number][]> = [
    [[-0.14, 1.56, -1.0], [-0.08, 1.85, -1.0], [0.02, 2.02, -0.94]],
    [[-0.14, 1.52, -1.0], [-0.08, 2.38, -0.95], [-0.04, 2.38, 0.92], [0.02, 2.02, 0.92]],
    [[-0.14, 1.4, -1.0], [-0.08, 1.05, -0.98], [0.02, 1.02, -0.94]],
    [[-0.14, 1.36, -1.0], [-0.08, 2.42, -0.9], [-0.04, 2.42, 0.96], [0.02, 1.02, 0.94]],
  ];
  coaxRoutes.forEach((pts) => {
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
    const coaxMesh = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 24, 0.011, 8, false),
      mats.coaxJacket
    );
    group.add(coaxMesh);
  });

  // 2× IR Optical Gate Sensors (at X = -0.22 and +0.22 for direction detection)
  [-0.22, 0.22].forEach((ix, idx) => {
    const irLeft = createIrGateGroup(`IR-${idx + 1}A`, mats);
    irLeft.position.set(ix, 0.65, -0.93);
    irLeft.scale.setScalar(0.85);
    group.add(irLeft);

    const irRight = createIrGateGroup(`IR-${idx + 1}B`, mats);
    irRight.position.set(ix, 0.65, 0.93);
    irRight.rotation.y = Math.PI;
    irRight.scale.setScalar(0.85);
    group.add(irRight);

    // Optical beam cylinder spanning across the 2.0m doorway
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.005, 0.005, 1.82, 8),
      beamMat
    );
    beam.rotation.x = Math.PI / 2;
    beam.position.set(ix, 0.73, 0);
    irBeams.push(beam);
    group.add(beam);
  });

  tagInspectable(group, {
    inspectId: 'portal-arch',
    inspectTitle: 'Modular Dock-Door Portal Arch',
    inspectCategory: '2.0 m (W) × 2.4 m (H) Assembly',
    inspectSummary: 'Anchored portal housing 4 circularly polarized UHF panel antennas (A1–A4), 4-port reader, coax runs, and 2 IR optical gates.',
  });

  return { group, irBeams, rfCones };
}

/**
 * 7. Rolling Cart with 6 Dual-Tagged Moving Totes
 */
export function createRollingCartWithTotes(
  totes: Array<{ epc: string; bleId: string }>,
  mats: SharedHardwareMaterials,
  maxAnisotropy: number
): { group: THREE.Group; toteGroups: THREE.Group[] } {
  const group = new THREE.Group();
  const toteGroups: THREE.Group[] = [];

  // Cart base deck (1.28m x 0.05m x 0.88m) at height 0.18m
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(1.28, 0.045, 0.88),
    mats.darkChassis
  );
  deck.position.set(0, 0.18, 0);
  deck.castShadow = true;
  deck.receiveShadow = true;
  group.add(deck);

  // Perimeter safety bumper rail
  const deckTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.24, 0.01, 0.84),
    mats.brushedAluminum
  );
  deckTop.position.set(0, 0.205, 0);
  group.add(deckTop);

  // 4 swivel casters
  const wheelGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.035, 18);
  wheelGeo.rotateX(Math.PI / 2);
  const forkGeo = new THREE.BoxGeometry(0.05, 0.09, 0.045);
  [
    [-0.52, -0.34],
    [0.52, -0.34],
    [-0.52, 0.34],
    [0.52, 0.34],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, mats.rubberWheel);
    wheel.position.set(wx, 0.065, wz);
    wheel.castShadow = true;
    group.add(wheel);

    const fork = new THREE.Mesh(forkGeo, mats.brushedAluminum);
    fork.position.set(wx, 0.125, wz);
    group.add(fork);
  });

  // Tubular push handle at rear (-X)
  const handleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.6, 0.2, -0.36),
    new THREE.Vector3(-0.6, 0.98, -0.36),
    new THREE.Vector3(-0.6, 1.02, 0),
    new THREE.Vector3(-0.6, 0.98, 0.36),
    new THREE.Vector3(-0.6, 0.2, 0.36),
  ]);
  const handle = new THREE.Mesh(
    new THREE.TubeGeometry(handleCurve, 28, 0.018, 10, false),
    mats.brushedAluminum
  );
  handle.castShadow = true;
  group.add(handle);

  // 6 Dual-Tagged Totes arranged 2 columns x 3 tiers
  const slots: Array<[number, number, number]> = [
    [-0.28, 0.21, -0.21],
    [0.28, 0.21, -0.21],
    [-0.28, 0.21, 0.21],
    [0.28, 0.21, 0.21],
    [-0.28, 0.51, 0],
    [0.28, 0.51, 0],
  ];

  totes.slice(0, 6).forEach((t, i) => {
    const [tx, ty, tz] = slots[i];
    const tote = createSmartToteGroup(t.epc, t.bleId, mats, maxAnisotropy, {
      scale: 0.92,
    });
    tote.position.set(tx, ty, tz);
    toteGroups.push(tote);
    group.add(tote);
  });

  return { group, toteGroups };
}

/**
 * 8. Heavy-Duty Steel Storage Rack (~2.5m offset) holding 9 Stationary Dual-Tagged Totes
 */
export function createSteelRackWithTotes(
  totes: Array<{ epc: string; bleId: string }>,
  mats: SharedHardwareMaterials,
  maxAnisotropy: number
): { group: THREE.Group; toteGroups: THREE.Group[] } {
  const group = new THREE.Group();
  const toteGroups: THREE.Group[] = [];

  const rackWidth = 2.2;
  const rackDepth = 0.72;
  const rackHeight = 2.25;

  // 4 Vertical Steel Uprights
  const uprightGeo = new THREE.BoxGeometry(0.075, rackHeight, 0.075);
  [
    [-rackWidth / 2, -rackDepth / 2],
    [rackWidth / 2, -rackDepth / 2],
    [-rackWidth / 2, rackDepth / 2],
    [rackWidth / 2, rackDepth / 2],
  ].forEach(([ux, uz]) => {
    const upright = new THREE.Mesh(uprightGeo, mats.rackSteelBlue);
    upright.position.set(ux, rackHeight / 2, uz);
    upright.castShadow = true;
    upright.receiveShadow = true;
    group.add(upright);
  });

  // 3 Shelf Tiers (Orange horizontal beams + wire deck plate)
  const shelfHeights = [0.28, 1.0, 1.72];
  const beamGeo = new THREE.BoxGeometry(rackWidth + 0.04, 0.075, 0.045);
  const deckGeo = new THREE.BoxGeometry(rackWidth - 0.06, 0.018, rackDepth - 0.04);

  shelfHeights.forEach((sy) => {
    const frontBeam = new THREE.Mesh(beamGeo, mats.rackBeamOrange);
    frontBeam.position.set(0, sy, rackDepth / 2);
    frontBeam.castShadow = true;
    group.add(frontBeam);

    const backBeam = new THREE.Mesh(beamGeo, mats.rackBeamOrange);
    backBeam.position.set(0, sy, -rackDepth / 2);
    backBeam.castShadow = true;
    group.add(backBeam);

    const shelfDeck = new THREE.Mesh(deckGeo, mats.brushedAluminum);
    shelfDeck.position.set(0, sy + 0.032, 0);
    shelfDeck.receiveShadow = true;
    group.add(shelfDeck);
  });

  // 9 Stationary Totes (3 per tier)
  const colX = [-0.68, 0, 0.68];
  totes.slice(0, 9).forEach((t, i) => {
    const tierIdx = Math.floor(i / 3);
    const colIdx = i % 3;
    const tote = createSmartToteGroup(t.epc, t.bleId, mats, maxAnisotropy, {
      scale: 0.9,
    });
    tote.position.set(colX[colIdx], shelfHeights[tierIdx] + 0.042, 0);
    toteGroups.push(tote);
    group.add(tote);
  });

  return { group, toteGroups };
}

/**
 * 9. Operator Edge PC, PoE Switch & BLE Gateway Station
 */
export function createEdgeStationGroup(mats: SharedHardwareMaterials): THREE.Group {
  const group = new THREE.Group();

  // Industrial workstation table
  const tableTop = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 0.045, 0.68),
    mats.brushedAluminum
  );
  tableTop.position.set(0, 0.78, 0);
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  group.add(tableTop);

  // 4 Table Legs
  const legGeo = new THREE.BoxGeometry(0.05, 0.76, 0.05);
  [
    [-0.52, -0.28],
    [0.52, -0.28],
    [-0.52, 0.28],
    [0.52, 0.28],
  ].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(legGeo, mats.darkChassis);
    leg.position.set(lx, 0.38, lz);
    leg.castShadow = true;
    group.add(leg);
  });

  // PoE Ethernet Switch
  const poeSwitch = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.045, 0.18),
    mats.darkChassis
  );
  poeSwitch.position.set(-0.28, 0.825, 0.05);
  poeSwitch.castShadow = true;
  group.add(poeSwitch);
  tagInspectable(poeSwitch, {
    inspectId: 'poe-switch',
    inspectTitle: 'Isolated Network PoE Switch',
    inspectCategory: 'Isolated Ethernet Transport',
    inspectSummary: 'Connects fixed RFID reader, BLE gateways, and Edge PC over an isolated VLAN test network.',
  });

  // Edge PC (AI Fusion & Inference)
  const edgePc = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.16, 0.24),
    mats.darkChassis
  );
  edgePc.position.set(0.22, 0.88, 0.04);
  edgePc.castShadow = true;
  group.add(edgePc);
  tagInspectable(edgePc, {
    inspectId: 'edge-pc',
    inspectTitle: 'Edge PC · Fusion & Classifier',
    inspectCategory: 'Local Inference Node',
    inspectSummary: 'Runs clock sync, MQTT broker/logging, and gradient-boosted UHF+BLE+IR fusion classifier.',
  });

  // GAO BLE Gateway mounted on right post
  const post = new THREE.Mesh(
    new THREE.BoxGeometry(0.05, 0.9, 0.05),
    mats.brushedAluminum
  );
  post.position.set(0.48, 1.25, -0.26);
  group.add(post);

  const gateway = createBleGatewayGroup(mats);
  gateway.position.set(0.48, 1.55, -0.2);
  gateway.rotation.x = Math.PI / 2;
  group.add(gateway);

  // Patch lead between PoE Switch and Edge PC
  const patchCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.14, 0.83, 0.12),
    new THREE.Vector3(-0.02, 0.81, 0.2),
    new THREE.Vector3(0.11, 0.84, 0.14),
  ]);
  const patchMesh = new THREE.Mesh(
    new THREE.TubeGeometry(patchCurve, 16, 0.008, 6, false),
    mats.ethernetCable
  );
  group.add(patchMesh);

  return group;
}
