import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  Camera,
  Eye,
  EyeOff,
  Layers,
  Pause,
  Play,
  RotateCcw,
  WifiOff,
  X,
} from 'lucide-react';
import { PORTAL_CAMERA_PRESETS } from '../data/demo5Data';
import {
  createEdgeStationGroup,
  createPortalArchAssembly,
  createRollingCartWithTotes,
  createSharedHardwareMaterials,
  createSteelRackWithTotes,
  InspectableMetadata,
} from '../three/hardwareModels';
import {
  createAisleLaneMarkingTexture,
  createContactShadowTexture,
  createWarehouseFloorTexture,
} from '../three/proceduralTextures';
import { PortalCameraPreset, SimulationSpeed, ToteRecord } from '../types/telemetry';

interface PortalDigitalTwin3DProps {
  totes: ToteRecord[];
  isDark: boolean;
  isPlaying: boolean;
  onTogglePlay: () => void;
  simSpeed: SimulationSpeed;
  onChangeSpeed: (speed: SimulationSpeed) => void;
  gatewayDegraded: boolean;
  onToggleGatewayDegraded: () => void;
  onPortalPassage: (direction: 'Inbound' | 'Outbound') => void;
  onSelectToteEpc: (epc: string) => void;
  onTriggerCartPass: () => void;
  compact?: boolean;
}

interface AnchorPin {
  id: string;
  label: string;
  colorClass: string;
  dotClass: string;
  worldPos: THREE.Vector3;
  followsCart?: boolean;
  meta: InspectableMetadata;
}

const ANCHOR_PINS: AnchorPin[] = [
  {
    id: 'lbl-rfid-reader',
    label: 'RFID Reader',
    colorClass: 'border-blue-500/70 text-blue-700 dark:text-blue-300',
    dotClass: 'bg-blue-600',
    worldPos: new THREE.Vector3(-1.08, 1.52, -1.04),
    meta: {
      inspectId: 'uhf-reader',
      inspectTitle: 'UHF 4-Port Fixed RFID Reader',
      inspectCategory: 'RFID Reader Hardware',
      inspectSummary:
        'Reads passive UHF EPC Gen2 tags across all 4 portal antennas (A1–A4) and captures RSSI and read counts.',
    },
  },
  {
    id: 'lbl-ant-a1',
    label: 'Antenna A1',
    colorClass: 'border-sky-500/70 text-sky-700 dark:text-sky-300',
    dotClass: 'bg-sky-500',
    worldPos: new THREE.Vector3(-0.82, 2.15, -0.94),
    meta: {
      inspectId: 'antenna-a1',
      inspectTitle: 'UHF Panel Antenna A1',
      inspectCategory: 'Circularly Polarized Antenna',
      inspectSummary:
        'Upper-left 8–9 dBiC portal antenna creating RF observation zone A1 for crossing sequence tracking.',
    },
  },
  {
    id: 'lbl-ant-a2',
    label: 'Antenna A2',
    colorClass: 'border-sky-500/70 text-sky-700 dark:text-sky-300',
    dotClass: 'bg-sky-500',
    worldPos: new THREE.Vector3(-0.82, 2.15, 0.94),
    meta: {
      inspectId: 'antenna-a2',
      inspectTitle: 'UHF Panel Antenna A2',
      inspectCategory: 'Circularly Polarized Antenna',
      inspectSummary:
        'Upper-right 8–9 dBiC portal antenna creating RF observation zone A2.',
    },
  },
  {
    id: 'lbl-ant-a3',
    label: 'Antenna A3',
    colorClass: 'border-sky-500/70 text-sky-700 dark:text-sky-300',
    dotClass: 'bg-sky-500',
    worldPos: new THREE.Vector3(-0.82, 1.15, -0.94),
    meta: {
      inspectId: 'antenna-a3',
      inspectTitle: 'UHF Panel Antenna A3',
      inspectCategory: 'Circularly Polarized Antenna',
      inspectSummary:
        'Lower-left 8–9 dBiC portal antenna covering lower cart tote tiers.',
    },
  },
  {
    id: 'lbl-ant-a4',
    label: 'Antenna A4',
    colorClass: 'border-sky-500/70 text-sky-700 dark:text-sky-300',
    dotClass: 'bg-sky-500',
    worldPos: new THREE.Vector3(-0.82, 1.15, 0.94),
    meta: {
      inspectId: 'antenna-a4',
      inspectTitle: 'UHF Panel Antenna A4',
      inspectCategory: 'Circularly Polarized Antenna',
      inspectSummary:
        'Lower-right 8–9 dBiC portal antenna covering lower cart tote tiers.',
    },
  },
  {
    id: 'lbl-ir-sensor',
    label: 'IR Sensor',
    colorClass: 'border-rose-500/70 text-rose-700 dark:text-rose-300',
    dotClass: 'bg-rose-500',
    worldPos: new THREE.Vector3(-0.68, 0.78, 0.0),
    meta: {
      inspectId: 'ir-gates',
      inspectTitle: '2 × IR Optical Gate Sensors',
      inspectCategory: 'Independent Passage Sensor',
      inspectSummary:
        'Dual break-beam IR optical sensors detect actual physical cart passage and travel direction independently of RF.',
    },
  },
  {
    id: 'lbl-ble-gateway',
    label: 'BLE Record',
    colorClass: 'border-emerald-500/70 text-emerald-700 dark:text-emerald-300',
    dotClass: 'bg-emerald-500',
    worldPos: new THREE.Vector3(1.68, 1.65, 1.58),
    meta: {
      inspectId: 'ble-gateway',
      inspectTitle: 'GAO BLE Telemetry Gateway',
      inspectCategory: 'BLE Motion Recorder',
      inspectSummary:
        'Receives live BLE advertisements and 3-axis IMU motion data from all 15 tote beacons.',
    },
  },
  {
    id: 'lbl-ble-rfid-totes',
    label: 'RFID + BLE',
    colorClass: 'border-indigo-500/70 text-indigo-700 dark:text-indigo-300',
    dotClass: 'bg-indigo-500',
    worldPos: new THREE.Vector3(0, 0.96, 0),
    followsCart: true,
    meta: {
      inspectId: 'EPC1234',
      inspectTitle: 'Dual-Tagged Cart Totes (6)',
      inspectCategory: 'RFID Tag + BLE Beacon',
      inspectSummary:
        'Each tote carries one passive UHF EPC Gen2 tag paired with one BLE 3-axis motion beacon.',
    },
  },
  {
    id: 'lbl-static-rack',
    label: 'Steel Rack',
    colorClass: 'border-amber-500/70 text-amber-700 dark:text-amber-300',
    dotClass: 'bg-amber-500',
    worldPos: new THREE.Vector3(1.9, 2.28, -1.55),
    meta: {
      inspectId: 'EPC1240',
      inspectTitle: 'Stationary Steel Rack (9 Totes)',
      inspectCategory: 'Stray Read Reference Zone',
      inspectSummary:
        'Holds 9 stationary dual-tagged totes ~2.5 m from the portal so the fusion engine proves stray RF rejection.',
    },
  },
];

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _projVec = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const PortalDigitalTwin3D: React.FC<PortalDigitalTwin3DProps> = ({
  totes,
  isDark,
  isPlaying,
  onTogglePlay,
  simSpeed,
  onChangeSpeed,
  gatewayDegraded,
  onToggleGatewayDegraded,
  onPortalPassage,
  onSelectToteEpc,
  onTriggerCartPass,
  compact = false,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const labelRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [activePreset, setActivePreset] = useState<PortalCameraPreset['id']>('overview');
  const [explodeFactor, setExplodeFactor] = useState(0);
  const [showLabels, setShowLabels] = useState(true);
  const [inspected, setInspected] = useState<InspectableMetadata | null>(null);
  const [webglError, setWebglError] = useState(false);

  const stateRef = useRef({
    isDark,
    isPlaying,
    simSpeed,
    gatewayDegraded,
    showLabels: true,
    explodeTarget: 0,
    explodeCurrent: 0,
    cameraTargetPos: null as THREE.Vector3 | null,
    cameraTargetLook: null as THREE.Vector3 | null,
    cartX: -2.4,
    cartDir: 1 as 1 | -1,
    wasInsidePortal: false,
  });

  useEffect(() => {
    stateRef.current.isDark = isDark;
  }, [isDark]);

  useEffect(() => {
    stateRef.current.isPlaying = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    stateRef.current.simSpeed = simSpeed;
  }, [simSpeed]);

  useEffect(() => {
    stateRef.current.gatewayDegraded = gatewayDegraded;
  }, [gatewayDegraded]);

  useEffect(() => {
    stateRef.current.explodeTarget = explodeFactor;
  }, [explodeFactor]);

  useEffect(() => {
    stateRef.current.showLabels = showLabels;
  }, [showLabels]);

  const callbacksRef = useRef({ onPortalPassage, onSelectToteEpc });
  useEffect(() => {
    callbacksRef.current = { onPortalPassage, onSelectToteEpc };
  }, [onPortalPassage, onSelectToteEpc]);

  const sceneThemeRefs = useRef<{
    scene: THREE.Scene;
    floorMat: THREE.MeshStandardMaterial;
    hemi: THREE.HemisphereLight;
    lightFloorTex: THREE.CanvasTexture;
    darkFloorTex: THREE.CanvasTexture;
  } | null>(null);

  useEffect(() => {
    const refs = sceneThemeRefs.current;
    if (!refs) return;
    const bgHex = isDark ? 0x0b1220 : 0xeef2f7;
    refs.scene.background = new THREE.Color(bgHex);
    refs.scene.fog = new THREE.FogExp2(bgHex, 0.032);
    refs.floorMat.map = isDark ? refs.darkFloorTex : refs.lightFloorTex;
    refs.floorMat.needsUpdate = true;
    refs.hemi.color.setHex(isDark ? 0x93c5fd : 0xf8fafc);
    refs.hemi.groundColor.setHex(isDark ? 0x0f172a : 0xcbd5e1);
    refs.hemi.intensity = isDark ? 0.65 : 0.85;
  }, [isDark]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    let canvasW = container.clientWidth || 960;
    let canvasH = container.clientHeight || 480;
    renderer.setSize(canvasW, canvasH);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    const initialBg = stateRef.current.isDark ? 0x0b1220 : 0xeef2f7;
    scene.background = new THREE.Color(initialBg);
    scene.fog = new THREE.FogExp2(initialBg, 0.032);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, canvasW / canvasH, 0.1, 60);
    camera.position.set(5.4, 3.6, 6.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(0.3, 1.15, 0);
    controls.minDistance = 2.0;
    controls.maxDistance = 14.0;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;

    controls.addEventListener('start', () => {
      stateRef.current.cameraTargetPos = null;
      stateRef.current.cameraTargetLook = null;
    });

    const hemi = new THREE.HemisphereLight(
      stateRef.current.isDark ? 0x93c5fd : 0xf8fafc,
      stateRef.current.isDark ? 0x0f172a : 0xcbd5e1,
      stateRef.current.isDark ? 0.65 : 0.85
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 1.55);
    keyLight.position.set(5.5, 8.5, 6.0);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 24;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-5.0, 4.5, -5.0);
    scene.add(rimLight);

    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      const softbox = new THREE.RectAreaLight(0xffffff, 2.2, 4.0, 1.5);
      softbox.position.set(0, 4.2, 2.2);
      softbox.lookAt(0, 0.8, 0);
      scene.add(softbox);
    }

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const lightFloorTex = createWarehouseFloorTexture(false, maxAniso);
    const darkFloorTex = createWarehouseFloorTexture(true, maxAniso);
    const floorMat = new THREE.MeshStandardMaterial({
      map: stateRef.current.isDark ? darkFloorTex : lightFloorTex,
      roughness: 0.78,
      metalness: 0.08,
    });

    sceneThemeRefs.current = {
      scene,
      floorMat,
      hemi,
      lightFloorTex,
      darkFloorTex,
    };

    const floor = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);

    const laneTex = createAisleLaneMarkingTexture(maxAniso);
    const laneMat = new THREE.MeshBasicMaterial({
      map: laneTex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const lanePlane = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 4.2), laneMat);
    lanePlane.rotation.x = -Math.PI / 2;
    lanePlane.position.set(0.3, 0.012, 0);
    scene.add(lanePlane);

    const hwMats = createSharedHardwareMaterials(isSoftwareGl);

    // 1. Modular Portal Arch
    const portal = createPortalArchAssembly(hwMats);
    portal.group.position.set(-0.9, 0, 0);
    scene.add(portal.group);

    // 2. Rolling Cart + 6 Totes
    const cartTotesData = totes
      .filter((t) => t.location === 'Cart (Moving)')
      .map((t) => ({ epc: t.epc, bleId: t.bleId }));
    const cartAssembly = createRollingCartWithTotes(cartTotesData, hwMats, maxAniso);
    cartAssembly.group.position.set(stateRef.current.cartX, 0, 0);
    scene.add(cartAssembly.group);

    const shadowTex = createContactShadowTexture();
    const cartShadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    });
    const cartShadow = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.3), cartShadowMat);
    cartShadow.rotation.x = -Math.PI / 2;
    cartShadow.position.set(stateRef.current.cartX, 0.018, 0);
    scene.add(cartShadow);

    // 3. Steel Storage Rack (~2.5 m offset)
    const rackTotesData = totes
      .filter((t) => t.location === 'Steel Rack (Stationary)')
      .map((t) => ({ epc: t.epc, bleId: t.bleId }));
    const rackAssembly = createSteelRackWithTotes(rackTotesData, hwMats, maxAniso);
    rackAssembly.group.position.set(1.9, 0, -1.55);
    rackAssembly.group.rotation.y = -0.06;
    scene.add(rackAssembly.group);

    // 4. Edge Station (Edge PC + PoE Switch + BLE Gateway)
    const edgeStation = createEdgeStationGroup(hwMats);
    edgeStation.position.set(1.25, 0, 1.78);
    edgeStation.rotation.y = -0.35;
    scene.add(edgeStation);

    // Animated RF & BLE Waves
    const pulseRingGeo = new THREE.RingGeometry(0.18, 0.22, 32);
    pulseRingGeo.rotateX(-Math.PI / 2);
    const rfPulseMat = new THREE.MeshBasicMaterial({
      color: 0x3b82f6,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const rfPulseMesh = new THREE.Mesh(pulseRingGeo, rfPulseMat);
    rfPulseMesh.position.set(-0.9, 0.03, 0);
    scene.add(rfPulseMesh);

    const blePulseMat = new THREE.MeshBasicMaterial({
      color: 0x10b981,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const blePulseMesh = new THREE.Mesh(pulseRingGeo, blePulseMat);
    blePulseMesh.position.set(0, 0.25, 0);
    scene.add(blePulseMesh);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerUp = (e: PointerEvent) => {
      const dist = Math.hypot(
        e.clientX - pointerDownPos.x,
        e.clientY - pointerDownPos.y
      );
      if (dist > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const hit of hits) {
        const meta = hit.object.userData?.inspect as InspectableMetadata | undefined;
        if (meta) {
          setInspected(meta);
          if (meta.inspectId.startsWith('EPC')) {
            callbacksRef.current.onSelectToteEpc(meta.inspectId);
          }
          break;
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          canvasW = w;
          canvasH = h;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const updateProjectedLabels = () => {
      const visible = stateRef.current.showLabels;
      for (const pin of ANCHOR_PINS) {
        const el = labelRefs.current[pin.id];
        if (!el) continue;
        if (!visible) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }
        _projVec.copy(pin.worldPos);
        if (pin.followsCart) {
          _projVec.x = stateRef.current.cartX;
        }
        _projVec.project(camera);

        if (_projVec.z > 1 || _projVec.z < -1) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        const sx = ((_projVec.x + 1) / 2) * canvasW;
        const sy = ((-_projVec.y + 1) / 2) * canvasH;

        // Keep labels inside visible canvas bounds away from top/bottom toolbars
        if (sx < 30 || sx > canvasW - 30 || sy < 52 || sy > canvasH - 46) {
          el.style.opacity = '0';
          el.style.pointerEvents = 'none';
          continue;
        }

        el.style.opacity = '1';
        el.style.pointerEvents = 'auto';
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    };

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.1);
      const elapsed = clock.getElapsedTime();
      const st = stateRef.current;

      if (st.cameraTargetPos && st.cameraTargetLook) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          st.cameraTargetPos.x,
          5.5,
          delta
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          st.cameraTargetPos.y,
          5.5,
          delta
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          st.cameraTargetPos.z,
          5.5,
          delta
        );
        controls.target.x = THREE.MathUtils.damp(
          controls.target.x,
          st.cameraTargetLook.x,
          5.5,
          delta
        );
        controls.target.y = THREE.MathUtils.damp(
          controls.target.y,
          st.cameraTargetLook.y,
          5.5,
          delta
        );
        controls.target.z = THREE.MathUtils.damp(
          controls.target.z,
          st.cameraTargetLook.z,
          5.5,
          delta
        );

        _vec3A.copy(camera.position).sub(st.cameraTargetPos);
        _vec3B.copy(controls.target).sub(st.cameraTargetLook);
        if (_vec3A.length() < 0.02 && _vec3B.length() < 0.02) {
          st.cameraTargetPos = null;
          st.cameraTargetLook = null;
        }
      }

      st.explodeCurrent = THREE.MathUtils.damp(
        st.explodeCurrent,
        st.explodeTarget,
        6.5,
        delta
      );
      if (Math.abs(st.explodeCurrent - st.explodeTarget) > 0.001 || st.explodeCurrent > 0.001) {
        portal.group.traverse((obj) => {
          if (obj.userData.basePos && obj.userData.explodeOffset) {
            obj.position
              .copy(obj.userData.basePos)
              .addScaledVector(obj.userData.explodeOffset, st.explodeCurrent);
          }
        });
      }

      if (st.isPlaying) {
        const speedMult =
          st.simSpeed === 'fast' ? 1.85 : st.simSpeed === 'slow' ? 0.55 : 1.05;
        st.cartX += st.cartDir * speedMult * delta;

        if (st.cartX >= 0.75) {
          st.cartX = 0.75;
          st.cartDir = -1;
        } else if (st.cartX <= -2.65) {
          st.cartX = -2.65;
          st.cartDir = 1;
        }

        cartAssembly.group.position.x = st.cartX;
        cartShadow.position.x = st.cartX;

        const distFromPortal = Math.abs(st.cartX - -0.9);
        const insidePortal = distFromPortal < 0.52;

        if (insidePortal && !st.wasInsidePortal) {
          callbacksRef.current.onPortalPassage(
            st.cartDir === 1 ? 'Inbound' : 'Outbound'
          );
        }
        st.wasInsidePortal = insidePortal;

        portal.rfCones.forEach((cone, idx) => {
          const mat = cone.material as THREE.MeshBasicMaterial;
          const baseOp = insidePortal ? 0.16 : 0.045;
          mat.opacity =
            baseOp +
            Math.sin(elapsed * (insidePortal ? 8 : 2) + idx) *
              (insidePortal ? 0.06 : 0.015);
          mat.color.setHex(insidePortal ? 0x2563eb : 0x3b82f6);
        });

        portal.irBeams.forEach((beam, idx) => {
          const mat = beam.material as THREE.MeshBasicMaterial;
          const beamX = idx === 0 ? -1.12 : -0.68;
          const broken = Math.abs(st.cartX - beamX) < 0.65;
          mat.opacity = broken ? 0.95 : 0.35;
          mat.color.setHex(broken ? 0x22c55e : 0xef4444);
        });

        const rfPhase = (elapsed * 1.4) % 1;
        rfPulseMesh.scale.setScalar(1 + rfPhase * 6.5);
        rfPulseMat.opacity = (1 - rfPhase) * (insidePortal ? 0.38 : 0.12);

        const blePhase = (elapsed * 1.8) % 1;
        blePulseMesh.position.set(st.cartX, 0.25, 0);
        blePulseMesh.scale.setScalar(1 + blePhase * 4.5);
        blePulseMat.color.setHex(st.gatewayDegraded ? 0xf59e0b : 0x10b981);
        blePulseMat.opacity = (1 - blePhase) * (st.gatewayDegraded ? 0.22 : 0.32);
      }

      controls.update();
      updateProjectedLabels();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      updateProjectedLabels();
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      hwMats.dispose();
      lightFloorTex.dispose();
      darkFloorTex.dispose();
      laneTex.dispose();
      shadowTex.dispose();
      envTex.dispose();
      floorMat.dispose();
      laneMat.dispose();
      cartShadowMat.dispose();
      rfPulseMat.dispose();
      blePulseMat.dispose();
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
        }
      });
      renderer.dispose();
    };
  }, []);

  const handleSelectPreset = (preset: PortalCameraPreset) => {
    setActivePreset(preset.id);
    stateRef.current.cameraTargetPos = new THREE.Vector3(...preset.position);
    stateRef.current.cameraTargetLook = new THREE.Vector3(...preset.target);
  };

  const handleForceCartPass = () => {
    stateRef.current.cartX = -2.4;
    stateRef.current.cartDir = 1;
    stateRef.current.wasInsidePortal = false;
    onTriggerCartPass();
  };

  if (webglError) {
    return (
      <div className="relative flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 p-8 text-center min-h-[380px]">
        <img
          src="/assets/aistudio/GAO_FusionTrack_Demo_5_Dashboard_b720338a.png"
          alt="GAO FusionTrack Demo 5 Dock-Door Architecture"
          className="max-h-64 rounded-lg object-contain mb-4 opacity-90"
        />
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
          3D WebGL viewport unavailable in this browser context. Displaying architectural reference.
        </p>
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-950">
      {/* Dedicated WebGL Canvas Container */}
      <div
        ref={mountRef}
        className={`w-full ${compact ? 'h-[390px] lg:h-[440px]' : 'h-[470px] lg:h-[520px]'} cursor-grab active:cursor-grabbing`}
        aria-label="Interactive 3D Dock-Door RFID, BLE, Antenna, and IR Sensor View"
      />

      {/* Projected 3D Spatial Hardware Labels (RFID, BLE, BLE Record Gateway, Antennas A1-A4, IR Sensor) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {ANCHOR_PINS.map((pin) => (
          <button
            key={pin.id}
            ref={(el) => {
              labelRefs.current[pin.id] = el;
            }}
            type="button"
            onClick={() => {
              setInspected(pin.meta);
              if (pin.meta.inspectId.startsWith('EPC')) {
                onSelectToteEpc(pin.meta.inspectId);
              }
            }}
            className={`absolute top-0 left-0 px-2 py-1 rounded-md border bg-white/95 dark:bg-slate-900/95 shadow-sm text-left transition-opacity duration-150 hover:scale-105 ${pin.colorClass}`}
            style={{ opacity: 0 }}
          >
            <div className="flex items-center gap-1.5 text-[11px] font-semibold leading-tight whitespace-nowrap">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${pin.dotClass}`} />
              <span>{pin.label}</span>
            </div>
          </button>
        ))}
      </div>

      {/* Top Camera Preset Bar & Simulation Controls */}
      <div className="pointer-events-auto absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200/90 dark:border-slate-700/90 bg-white/95 dark:bg-slate-900/95 p-1 shadow-sm">
          <span className="inline-flex items-center gap-1.5 px-2 py-1 text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0">
            <Camera className="w-3.5 h-3.5" />
            View
          </span>
          {PORTAL_CAMERA_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelectPreset(preset)}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                activePreset === preset.id
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 rounded-lg border border-slate-200/90 dark:border-slate-700/90 bg-white/95 dark:bg-slate-900/95 p-1 shadow-sm">
          <button
            type="button"
            onClick={onTogglePlay}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : 'Play'}
          </button>

          <button
            type="button"
            onClick={handleForceCartPass}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Pass Cart
          </button>

          <button
            type="button"
            onClick={() => setShowLabels((v) => !v)}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              showLabels
                ? 'bg-blue-600 text-white'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            {showLabels ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            3D Labels
          </button>

          <button
            type="button"
            onClick={() => setExplodeFactor((v) => (v > 0.5 ? 0 : 1))}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              explodeFactor > 0.5
                ? 'bg-blue-600 text-white'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Explode
          </button>

          <button
            type="button"
            onClick={onToggleGatewayDegraded}
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              gatewayDegraded
                ? 'bg-amber-600 text-white'
                : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
          >
            <WifiOff className="w-3.5 h-3.5" />
            {gatewayDegraded ? 'GW-2 Offline' : 'Dropout Test'}
          </button>
        </div>
      </div>

      {/* Bottom Legend & Speed Controls */}
      <div className="pointer-events-auto absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 rounded-lg border border-slate-200/90 dark:border-slate-700/90 bg-white/95 dark:bg-slate-900/95 px-3 py-1.5 text-xs text-slate-600 dark:text-slate-300 shadow-sm">
          <span>Drag to rotate · Click any 3D label or component</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-blue-600 dark:text-blue-400">RFID (A1–A4)</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-emerald-600 dark:text-emerald-400">BLE Record</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono text-rose-600 dark:text-rose-400">IR Sensor</span>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200/90 dark:border-slate-700/90 bg-white/95 dark:bg-slate-900/95 p-1 shadow-sm">
          <span className="px-2 text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Cart Speed
          </span>
          {(['slow', 'nominal', 'fast'] as SimulationSpeed[]).map((spd) => (
            <button
              key={spd}
              type="button"
              onClick={() => onChangeSpeed(spd)}
              className={`px-2 py-1 text-xs font-medium rounded capitalize transition-colors whitespace-nowrap ${
                simSpeed === spd
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {spd}
            </button>
          ))}
        </div>
      </div>

      {/* Inspected Object Callout Card */}
      {inspected && (
        <div className="pointer-events-auto absolute bottom-14 left-3 max-w-sm rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-lg">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs text-blue-600 dark:text-blue-400 font-medium">
                {inspected.inspectCategory}
              </p>
              <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-0.5">
                {inspected.inspectTitle}
              </h4>
            </div>
            <button
              type="button"
              onClick={() => setInspected(null)}
              className="p-1 rounded text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              aria-label="Close hardware inspection card"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
            {inspected.inspectSummary}
          </p>
        </div>
      )}
    </div>
  );
};
