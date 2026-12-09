import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  createPanelAntennaGroup,
  createSharedHardwareMaterials,
} from '../three/hardwareModels';
import { PortalLayoutConfig } from '../types/telemetry';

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

export const PortalSchematic3DPreview: React.FC<{
  config: PortalLayoutConfig;
  isDark: boolean;
}> = ({ config, isDark }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const refs = useRef<{
    scene: THREE.Scene;
    archGroup: THREE.Group;
    rackProxy: THREE.Group;
    irBeamMesh: THREE.Mesh;
    hemi: THREE.HemisphereLight;
    updateConfig: (cfg: PortalLayoutConfig) => void;
    setTheme: (dark: boolean) => void;
  } | null>(null);

  useEffect(() => {
    refs.current?.setTheme(isDark);
  }, [isDark]);

  useEffect(() => {
    refs.current?.updateConfig(config);
  }, [config]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });

    const w = container.clientWidth || 420;
    const h = container.clientHeight || 360;
    renderer.setSize(w, h);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = isDark ? 0x0f172a : 0xf1f5f9;
    scene.background = new THREE.Color(bgHex);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, w / heightOrDefault(h), 0.1, 40);
    camera.position.set(2.4, 2.0, 4.4);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(0.3, 1.1, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.9);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff5e8, 1.5);
    key.position.set(4, 6, 5);
    scene.add(key);

    const grid = new THREE.GridHelper(8, 16, 0x64748b, 0x334155);
    scene.add(grid);

    const hwMats = createSharedHardwareMaterials(isSoftwareGl);
    const archGroup = new THREE.Group();
    scene.add(archGroup);

    const rackProxy = new THREE.Group();
    const rackFrame = new THREE.Mesh(
      new THREE.BoxGeometry(0.55, 2.0, 1.2),
      new THREE.MeshStandardMaterial({
        color: 0xea580c,
        transparent: true,
        opacity: 0.28,
        roughness: 0.5,
      })
    );
    rackFrame.position.y = 1.0;
    rackProxy.add(rackFrame);
    scene.add(rackProxy);

    const irBeamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 2.0, 8),
      new THREE.MeshBasicMaterial({ color: 0xef4444 })
    );
    irBeamMesh.rotation.z = Math.PI / 2;
    irBeamMesh.position.y = 0.7;
    scene.add(irBeamMesh);

    function heightOrDefault(val: number) {
      return val > 0 ? val : 360;
    }

    const rebuildArch = (cfg: PortalLayoutConfig) => {
      archGroup.traverse((o) => {
        if (o instanceof THREE.Mesh) o.geometry.dispose();
      });
      archGroup.clear();

      const halfW = cfg.widthM / 2;
      const pH = cfg.heightM;

      // Left & right upright posts
      [-halfW, halfW].forEach((px) => {
        const post = new THREE.Mesh(
          new THREE.BoxGeometry(0.1, pH, 0.1),
          hwMats.brushedAluminum
        );
        post.position.set(px, pH / 2, 0);
        archGroup.add(post);

        const base = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.03, 0.26),
          hwMats.darkChassis
        );
        base.position.set(px, 0.015, 0);
        archGroup.add(base);
      });

      // Top crossbeam
      const topBeam = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.widthM + 0.14, 0.11, 0.12),
        hwMats.brushedAluminum
      );
      topBeam.position.set(0, pH + 0.03, 0);
      archGroup.add(topBeam);

      // Antennas (2 or 4)
      if (cfg.enableUhf) {
        const antPositions: Array<[number, number, number]> =
          cfg.antennaCount === 4
            ? [
                [-halfW + 0.08, pH * 0.78, 0.04],
                [halfW - 0.08, pH * 0.78, 0.04],
                [-halfW + 0.08, pH * 0.38, 0.04],
                [halfW - 0.08, pH * 0.38, 0.04],
              ]
            : [
                [-halfW + 0.08, pH * 0.62, 0.04],
                [halfW - 0.08, pH * 0.62, 0.04],
              ];

        antPositions.forEach((pos, idx) => {
          const ant = createPanelAntennaGroup(`A${idx + 1}`, hwMats);
          ant.scale.setScalar(0.8);
          ant.position.set(...pos);
          ant.rotation.y = pos[0] < 0 ? Math.PI / 2 - 0.2 : -Math.PI / 2 + 0.2;
          archGroup.add(ant);
        });
      }

      // Cart proxy inside portal
      const cartDeck = new THREE.Mesh(
        new THREE.BoxGeometry(0.9, 0.08, 1.1),
        hwMats.darkChassis
      );
      cartDeck.position.set(0, 0.16, 0);
      archGroup.add(cartDeck);

      const toteStack = new THREE.Mesh(
        new THREE.BoxGeometry(0.75, 0.52, 0.85),
        hwMats.toteBlue
      );
      toteStack.position.set(0, 0.46, 0);
      archGroup.add(toteStack);

      // Update rack offset & IR beam
      rackProxy.position.set(cfg.rackOffsetM, 0, -0.35);
      irBeamMesh.visible = cfg.enableIr;
      irBeamMesh.scale.set(1, cfg.widthM / 2.0, 1);
    };

    refs.current = {
      scene,
      archGroup,
      rackProxy,
      irBeamMesh,
      hemi,
      updateConfig: rebuildArch,
      setTheme: (dark: boolean) => {
        scene.background = new THREE.Color(dark ? 0x0f172a : 0xf1f5f9);
      },
    };

    rebuildArch(config);

    let frameId = 0;
    let disposed = false;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const rw = entry.contentRect.width;
        const rh = entry.contentRect.height;
        if (rw > 0 && rh > 0) {
          camera.aspect = rw / rh;
          camera.updateProjectionMatrix();
          renderer.setSize(rw, rh);
        }
      }
    });
    resizeObserver.observe(container);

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

    const tick = () => {
      if (disposed) return;
      controls.update();
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.dispose();
      hwMats.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-slate-100 dark:bg-slate-900">
      <div
        ref={mountRef}
        className="w-full h-[320px] cursor-grab active:cursor-grabbing"
        aria-label="Interactive 3D Portal Layout Configuration Preview"
      />
      <div className="px-3 py-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900">
        <span>
          Portal: {config.widthM.toFixed(1)}m × {config.heightM.toFixed(1)}m
        </span>
        <span>Antennas: {config.antennaCount}</span>
        <span>Rack Offset: ~{config.rackOffsetM.toFixed(1)}m</span>
      </div>
    </div>
  );
};
