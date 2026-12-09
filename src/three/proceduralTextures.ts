import * as THREE from 'three';

export function createWarehouseFloorTexture(
  isDark: boolean,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;

  // Base concrete surface
  ctx.fillStyle = isDark ? '#141b26' : '#dfe5ed';
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle concrete aggregate noise
  for (let i = 0; i < 6000; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 19341.123) % 1;
    const px = Math.abs(x) * 1024;
    const py = Math.abs(y) * 1024;
    ctx.fillStyle =
      i % 2 === 0
        ? isDark
          ? 'rgba(255,255,255,0.025)'
          : 'rgba(15,23,42,0.03)'
        : isDark
        ? 'rgba(0,0,0,0.12)'
        : 'rgba(255,255,255,0.18)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Expansion joint grid lines (subtle engineering slab grid)
  ctx.strokeStyle = isDark ? 'rgba(148, 163, 184, 0.10)' : 'rgba(71, 85, 105, 0.14)';
  ctx.lineWidth = 2;
  const step = 128;
  for (let p = 0; p <= 1024; p += step) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, 1024);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, p);
    ctx.lineTo(1024, p);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(4, 4);
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createAisleLaneMarkingTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, 1024, 512);

  // Safety yellow dock-door lane stripes
  ctx.fillStyle = '#eab308';
  ctx.fillRect(40, 56, 944, 18);
  ctx.fillRect(40, 438, 944, 18);

  // Center portal crossing threshold chevron
  ctx.fillStyle = 'rgba(234, 179, 8, 0.22)';
  ctx.fillRect(360, 74, 180, 364);

  // Dashed rack offset measurement line (~2.5 m)
  ctx.strokeStyle = 'rgba(59, 130, 246, 0.65)';
  ctx.lineWidth = 4;
  ctx.setLineDash([16, 12]);
  ctx.beginPath();
  ctx.moveTo(450, 256);
  ctx.lineTo(790, 256);
  ctx.stroke();
  ctx.setLineDash([]);

  // Dimension callout text
  ctx.fillStyle = '#60a5fa';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText('~2.5 m RACK OFFSET', 620, 238);

  ctx.fillStyle = '#eab308';
  ctx.font = '600 20px "JetBrains Mono", monospace';
  ctx.fillText('PORTAL ZONE (2.0m x 2.4m)', 450, 44);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createEpcLabelTexture(
  epc: string,
  bleId: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  // White thermal-transfer RFID label stock
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 240);

  // Header band
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(20, 20, 472, 46);

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('EPC GEN2 · UHF PASSIVE', 34, 51);

  // Simulated barcode bars
  ctx.fillStyle = '#0f172a';
  let bx = 30;
  for (let i = 0; i < 42; i++) {
    const w = (i % 3 === 0 ? 7 : i % 2 === 0 ? 4 : 2);
    if (i % 2 === 0) {
      ctx.fillRect(bx, 84, w, 72);
    }
    bx += w + 5;
  }

  // EPC & BLE pairing ID text
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 36px "JetBrains Mono", monospace';
  ctx.fillText(epc, 28, 204);

  ctx.fillStyle = '#2563eb';
  ctx.font = '600 22px "JetBrains Mono", monospace';
  ctx.fillText(`PAIR: ${bleId}`, 260, 204);

  // Small copper inlay icon
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 3;
  ctx.strokeRect(410, 92, 68, 56);
  ctx.beginPath();
  ctx.moveTo(422, 120);
  ctx.lineTo(466, 120);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createBeaconFaceTexture(
  bleId: string,
  maxAnisotropy: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 6;
  ctx.strokeRect(14, 14, 228, 228);

  // BLE radial wave symbol
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 5;
  for (let r = 18; r <= 42; r += 12) {
    ctx.beginPath();
    ctx.arc(128, 95, r, -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.stroke();
  }

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 26px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(bleId, 128, 165);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '600 18px "Public Sans", sans-serif';
  ctx.fillText('3-AXIS IMU BEACON', 128, 206);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAnisotropy;
  return texture;
}

export function createBrushedMetalRoughnessTexture(): THREE.DataTexture {
  const width = 256;
  const height = 256;
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    const streak = Math.floor(110 + Math.sin(y * 0.85) * 28 + ((y * 37) % 25));
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      const fine = ((x * 13 + y * 7) % 18) - 9;
      const val = Math.max(40, Math.min(220, streak + fine));
      data[idx] = val;
      data[idx + 1] = val;
      data[idx + 2] = val;
      data[idx + 3] = 255;
    }
  }
  const texture = new THREE.DataTexture(data, width, height, THREE.RGBAFormat);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 12, 128, 128, 124);
  grad.addColorStop(0, 'rgba(2, 6, 23, 0.55)');
  grad.addColorStop(0.55, 'rgba(2, 6, 23, 0.22)');
  grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}
