/* Utilidades compartidas por las escenas 3D */
import * as T from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
export const easeOut = t => 1 - Math.pow(1 - t, 4);
export function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }

// Texto con espaciado entre letras
export function tracked(ctx, text, x, y, spacing, align = 'center') {
  const chars = [...text];
  const widths = chars.map(c => ctx.measureText(c).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (chars.length - 1);
  let cx = align === 'center' ? x - total / 2 : align === 'right' ? x - total : x;
  chars.forEach((c, i) => { ctx.fillText(c, cx, y); cx += widths[i] + spacing; });
  return total;
}
// Texto estirado o comprimido para ocupar exactamente "width", centrado en cx
export function fitText(ctx, text, cx, y, width, spacing = 0) {
  const chars = [...text];
  const natural = chars.reduce((a, c) => a + ctx.measureText(c).width, 0) + spacing * (chars.length - 1);
  ctx.save(); ctx.translate(cx, y); ctx.scale(width / natural, 1);
  tracked(ctx, text, 0, 0, spacing); ctx.restore();
}
// Tamaño de letra para que las mayúsculas midan "capPx"
export function capFont(ctx, weight, family, capPx, sample = 'H') {
  ctx.font = `${weight} 100px ${family}`;
  const a = ctx.measureText(sample).actualBoundingBoxAscent || 70;
  return `${weight} ${(100 * capPx / a).toFixed(1)}px ${family}`;
}

export function texFrom(canvas, renderer, color = true) {
  const t = new T.CanvasTexture(canvas);
  if (color) t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
export function loadImage(src) {
  return new Promise(res => { const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
}

export function makeRenderer(canvas, { ratio = 1.75, alpha = true } = {}) {
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha, powerPreference: 'high-performance' });
  r.setPixelRatio(Math.min(window.devicePixelRatio || 1, ratio));
  r.outputColorSpace = T.SRGBColorSpace;
  r.toneMapping = T.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  return r;
}

// Estudio fotográfico: la sala de Three.js con tiras de luz para los reflejos verticales del vidrio
export function studio(renderer, warm = '#ffd9a8') {
  const env = new RoomEnvironment();
  const strip = (w, h, color, k, x, y, z) => {
    const mat = new T.MeshBasicMaterial({ color, side: T.DoubleSide }); mat.color.multiplyScalar(k);
    const m = new T.Mesh(new T.PlaneGeometry(w, h), mat);
    m.position.set(x, y, z); m.lookAt(0, y, 0); env.add(m);
  };
  strip(0.9, 14, '#ffffff', 6, -6, 3, 3.5);
  strip(0.5, 14, '#ffffff', 6, -3.5, 3, 6);
  strip(0.8, 14, warm, 6, 6, 3, -2);
  strip(1.6, 5, '#ffffff', 9, 4.5, -1.2, 4.5);   // caja de luz baja: el reflejo blanco de la parte de abajo
  const pm = new T.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.03).texture;
  pm.dispose();
  return tex;
}

export function contactShadow(size, opacity) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const k = c.getContext('2d');
  const g = k.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(.35, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  k.fillStyle = g; k.fillRect(0, 0, 256, 256);
  const m = new T.Mesh(new T.PlaneGeometry(size, size),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, opacity }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.003;
  return m;
}
