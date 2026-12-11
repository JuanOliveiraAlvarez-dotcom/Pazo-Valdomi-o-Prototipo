/*
  Fondo de toda la web: la sala de alambiques de Pazo de Valdomiño en Goián, en 3D.
  Reconstruida a partir de la fotografía de la casa:
  - Muros de mampostería de granito, techo de tablas de madera y suelo de losas de pizarra.
  - Ventanal corrido con marcos de madera y garrafones de vidrio (algunos con funda de mimbre) en el alféizar.
  - Alambiques de cobre a la gallega: caldera con tapa abombada y asas, capitel en forma de cebolla,
    cuello de cisne fino que baja hasta el refrigerante (un cilindro alto de cobre con grifo), todo sobre poyos de piedra.
  - Luz de tarde que entra por la ventana con polvo en suspensión, brasas en la boca del fogón y un poco de vapor.
  - La cámara recorre la sala según el scroll (ver escena3d.js: tomas de cámara).
*/
import * as T from 'three';
import { rng } from './util3d.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
let ANISO = 8;
function canvasTex(w, h, draw, { color = true, repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat);
  t.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace; t.anisotropy = ANISO; return t;
}
const lathe = (pts, n = 60, seg = 64) => new T.LatheGeometry(new T.SplineCurve(pts.map(([r, y]) => new T.Vector2(r, y))).getPoints(n), seg);

/* Piedra: Voronoi repetible (sin costuras). Cada celda es una piedra con su tono; entre ellas, la junta de mortero.
   Devuelve el color y un mapa de relieve (las piedras abombadas, la junta hundida). */
function stoneTextures(size, cells, { tones, mortar, joint = 0.09, stretch = 1, seed = 1, speckle = 0.12, repeat = [1, 1] }) {
  const R = rng(seed), n = cells, pts = new Float32Array(n * n * 2), tone = new Uint8Array(n * n);
  for (let i = 0; i < n * n; i++) { pts[i * 2] = R(); pts[i * 2 + 1] = R(); tone[i] = Math.floor(R() * tones.length); }
  const col = new Uint8ClampedArray(size * size * 4), bump = new Uint8ClampedArray(size * size * 4);
  const rgb = tones.map(h => new T.Color(h)), mor = new T.Color(mortar);
  const noise = rng(seed + 7);
  for (let py = 0; py < size; py++) for (let px = 0; px < size; px++) {
    // deformación periódica (sigue siendo repetible): bordes de piedra irregulares, no polígonos
    const u = px / size, v = py / size, TAU = 6.2831853;
    const wx = 0.08 * Math.sin(TAU * (3 * v + 2 * u)) + 0.05 * Math.sin(TAU * (7 * v - 4 * u) + 1.3) + 0.03 * Math.sin(TAU * (19 * u + 17 * v));
    const wy = 0.07 * Math.sin(TAU * (2 * u - 3 * v) + 0.7) + 0.05 * Math.sin(TAU * (6 * u + 5 * v) + 2.1) + 0.03 * Math.sin(TAU * (17 * v - 13 * u));
    const gx = u * n + wx, gy = v * n + wy, cx = Math.floor(gx), cy = Math.floor(gy);
    let d1 = 9, d2 = 9, id = 0;
    for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
      const ix = cx + ox, iy = cy + oy, wx = (ix + n) % n, wy = (iy + n) % n, k = wy * n + wx;
      const dx = (ix + pts[k * 2] - gx) * stretch, dy = iy + pts[k * 2 + 1] - gy, d = Math.sqrt(dx * dx + dy * dy);
      if (d < d1) { d2 = d1; d1 = d; id = k; } else if (d < d2) d2 = d;
    }
    const e = d2 - d1, o = (py * size + px) * 4;
    const inStone = e > joint ? 1 : 0, round = Math.min(1, Math.max(0, (e - joint) / 0.2));
    const rim = inStone ? Math.min(1, (e - joint) / 0.035) : 1;      // sombra fina donde la piedra entra en la junta
    const sp = 1 - speckle + noise() * speckle * 2;              // grano del granito
    const c = rgb[tone[id]], shade = (0.78 + 0.22 * Math.sqrt(round)) * (0.55 + 0.45 * rim) * sp * (0.88 + 0.24 * ((id * 7919) % 13) / 13);
    if (inStone) { col[o] = c.r * 255 * shade; col[o + 1] = c.g * 255 * shade; col[o + 2] = c.b * 255 * shade; }
    else { const m = 0.85 + noise() * 0.25; col[o] = mor.r * 255 * m; col[o + 1] = mor.g * 255 * m; col[o + 2] = mor.b * 255 * m; }
    col[o + 3] = 255;
    const h = inStone ? 110 + 120 * Math.sqrt(round) + (noise() - 0.5) * 30 : 40 + noise() * 20;
    bump[o] = bump[o + 1] = bump[o + 2] = h; bump[o + 3] = 255;
  }
  const mk = (data, color) => canvasTex(size, size, k => k.putImageData(new ImageData(data, size, size), 0, 0), { color, repeat });
  return { map: mk(col, true), bump: mk(bump, false) };
}

function materials(quality) {
  const r = rng(96), S = quality > 0.7 ? 1024 : 512;
  // cobre: liso, con abolladuras suaves y pátina desigual (como en la foto)
  const hammer = canvasTex(512, 512, (k, w, h) => {
    k.fillStyle = '#808080'; k.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) {
      const x = r() * w, y = r() * h, rad = 10 + r() * 30;
      const g = k.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(60,60,60,.35)'); g.addColorStop(1, 'rgba(128,128,128,0)');
      k.fillStyle = g; k.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }, { color: false, repeat: [4, 2] });
  const patina = canvasTex(512, 512, (k, w, h) => {
    k.fillStyle = '#e0936a'; k.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      const x = r() * w, y = r() * h, rad = 20 + r() * 110, t = r();
      const g = k.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, t < 0.55 ? 'rgba(120,52,26,.32)' : t < 0.9 ? 'rgba(255,200,160,.28)' : 'rgba(80,110,80,.18)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      k.fillStyle = g; k.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 40; i++) { k.strokeStyle = `rgba(110,50,25,${0.08 + r() * 0.1})`; k.lineWidth = 1 + r() * 3; k.beginPath(); const y = r() * h; k.moveTo(0, y); k.lineTo(w, y + (r() - 0.5) * 20); k.stroke(); }
  }, { repeat: [2, 1] });
  const copper = new T.MeshPhysicalMaterial({ color: '#ffffff', map: patina, metalness: 1, roughness: 0.27, bumpMap: hammer, bumpScale: 0.45,
    clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 1.2 });
  const copperDark = new T.MeshStandardMaterial({ color: '#a85a34', metalness: 1, roughness: 0.35, envMapIntensity: 1 });
  const brass = new T.MeshStandardMaterial({ color: '#c9a25a', metalness: 1, roughness: 0.3, envMapIntensity: 1.1 });
  const iron = new T.MeshStandardMaterial({ color: '#1f1c1a', metalness: 0.7, roughness: 0.55 });

  // muros de mampostería de granito (piedras irregulares, juntas claras)
  const granite = stoneTextures(S, 6, { tones: ['#cbbb9c', '#b9ab91', '#d4c6a8', '#a99b82', '#bfb196', '#9d917d', '#cfbe9a', '#8c8170'],
    mortar: '#d9cfb9', joint: 0.07, stretch: 0.8, seed: 11, speckle: 0.18, repeat: [5, 2] });
  const wall = new T.MeshStandardMaterial({ map: granite.map, bumpMap: granite.bump, bumpScale: 3, roughness: 0.92, envMapIntensity: 0.25 });
  // poyos y suelo de losas de pizarra
  const slateT = stoneTextures(quality > 0.7 ? 512 : 256, 4, { tones: ['#545b55', '#4a4f4b', '#616860', '#3f4441', '#5a5a50', '#4d5550', '#66655a'],
    mortar: '#7d7a6e', joint: 0.05, stretch: 0.9, seed: 23, speckle: 0.1, repeat: [1, 1] });
  const slate = new T.MeshStandardMaterial({ map: slateT.map, bumpMap: slateT.bump, bumpScale: 1.4, roughness: 0.7, envMapIntensity: 0.4 });
  const floorMap = slateT.map.clone(), floorBump = slateT.bump.clone();
  [floorMap, floorBump].forEach(t => { t.repeat.set(7, 6); t.needsUpdate = true; });
  const floor = new T.MeshStandardMaterial({ map: floorMap, bumpMap: floorBump, bumpScale: 1, roughness: 0.55, envMapIntensity: 0.5, color: '#7e796f' });
  // tablas de madera del techo y de la puerta
  const planks = (base, dark, n) => canvasTex(512, 512, (k, w, h) => {
    const pw = w / n;
    for (let i = 0; i < n; i++) {
      const v = 0.85 + r() * 0.3; const c = new T.Color(base).multiplyScalar(v);
      k.fillStyle = `#${c.getHexString()}`; k.fillRect(i * pw, 0, pw, h);
      for (let j = 0; j < 26; j++) { k.strokeStyle = `rgba(${dark},${0.08 + r() * 0.16})`; k.lineWidth = 1 + r() * 2; const x = i * pw + r() * pw; k.beginPath(); k.moveTo(x, 0); k.bezierCurveTo(x + (r() - 0.5) * 8, h * 0.3, x + (r() - 0.5) * 8, h * 0.7, x + (r() - 0.5) * 6, h); k.stroke(); }
      k.fillStyle = 'rgba(20,10,5,.55)'; k.fillRect(i * pw, 0, 3, h);
    }
  });
  const ceilingTex = planks('#a6825c', '60,35,18', 8); ceilingTex.repeat.set(6, 3);
  const ceiling = new T.MeshStandardMaterial({ map: ceilingTex, roughness: 0.8, envMapIntensity: 0.3, side: T.DoubleSide });
  const doorWood = new T.MeshStandardMaterial({ map: planks('#8a5a32', '40,20,8', 6), roughness: 0.7, envMapIntensity: 0.3 });
  const frameWood = new T.MeshStandardMaterial({ color: '#5a3a22', roughness: 0.7, envMapIntensity: 0.3 });
  // boca del fogón: brasas (el color se anima en update)
  const flames = canvasTex(256, 256, (k, w, h) => {
    const g = k.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, '#fff1c0'); g.addColorStop(0.2, '#ffb347'); g.addColorStop(0.55, '#d84c16'); g.addColorStop(1, '#2a0904');
    k.fillStyle = g; k.fillRect(0, 0, w, h);
    for (let i = 0; i < 22; i++) {
      const x = r() * w, hh = h * (0.3 + r() * 0.45), ww = 14 + r() * 26;
      const f = k.createLinearGradient(0, h, 0, h - hh); f.addColorStop(0, 'rgba(255,230,160,.85)'); f.addColorStop(1, 'rgba(255,120,40,0)');
      k.fillStyle = f; k.beginPath(); k.moveTo(x - ww, h); k.quadraticCurveTo(x - ww * 0.2, h - hh * 0.6, x, h - hh); k.quadraticCurveTo(x + ww * 0.2, h - hh * 0.6, x + ww, h); k.fill();
    }
  });
  const fire = new T.MeshBasicMaterial({ map: flames, color: '#ffffff' });
  // garrafones: vidrio verdoso y fundas de mimbre
  const demiGlass = new T.MeshPhysicalMaterial({ color: '#7fa58c', roughness: 0.08, transparent: true, opacity: 0.5, envMapIntensity: 1.2, depthWrite: false });
  const demiDark = new T.MeshPhysicalMaterial({ color: '#2c4433', roughness: 0.1, transparent: true, opacity: 0.8, envMapIntensity: 1.1 });
  const wicker = new T.MeshStandardMaterial({ roughness: 0.9, envMapIntensity: 0.2, map: canvasTex(256, 256, (k, w, h) => {
    k.fillStyle = '#6e5232'; k.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 16) {
      const o = (y / 8) % 2 ? 8 : 0, v = 0.8 + r() * 0.4;
      k.fillStyle = `rgb(${150 * v},${115 * v},${70 * v})`; k.fillRect(x + o, y, 13, 6);
    }
  }, { repeat: [4, 2] }) });
  return { copper, copperDark, brass, iron, wall, slate, floor, ceiling, doorWood, frameWood, fire, demiGlass, demiDark, wicker };
}

function band(m, y, r, tube = 0.05) {
  const t = new T.Mesh(new T.TorusGeometry(r, tube, 8, 72), m); t.rotation.x = Math.PI / 2; t.position.y = y; return t;
}
// asa de lazo (media argolla) en el costado de una pieza
function loopHandle(m, r, y, ang, size = 0.32) {
  const h = new T.Mesh(new T.TorusGeometry(size, 0.045, 8, 24, Math.PI), m);
  h.position.set(Math.sin(ang) * r, y, Math.cos(ang) * r); h.rotation.set(0, ang + Math.PI / 2, Math.PI / 2);
  return h;
}
function stoneBlock(m, w, h, d) {
  const geo = new T.BoxGeometry(w, h, d);
  // UV en metros para que las losas tengan el mismo tamaño en todas las caras
  const uv = geo.attributes.uv, pos = geo.attributes.position, nrm = geo.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    const nx = Math.abs(nrm.getX(i)), ny = Math.abs(nrm.getY(i));
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    if (ny > 0.5) uv.setXY(i, x / 3.2, z / 3.2); else if (nx > 0.5) uv.setXY(i, z / 3.2, y / 3.2); else uv.setXY(i, x / 3.2, y / 3.2);
  }
  const mesh = new T.Mesh(geo, m); mesh.position.y = h / 2; return mesh;
}

/* Alambique gallego (caldera + capitel de cebolla + cuello de cisne) sobre su poyo de piedra.
   El cuello baja hacia la izquierda hasta el refrigerante, que va aparte (ver condenser). */
function alembic(m, fires, { reach = 5.2, drop = 1.3, plinth = 1.3 } = {}) {
  const g = new T.Group();
  const P = plinth;
  g.add(stoneBlock(m.slate, 5.4, P, 5.0));
  // boca del fogón con su puerta de hierro entreabierta
  const mouth = new T.Mesh(new T.PlaneGeometry(1.1, 0.75), m.fire); mouth.position.set(0.9, 0.5, 2.535); g.add(mouth);
  const frame = new T.Mesh(new T.BoxGeometry(1.32, 0.95, 0.08), m.iron); frame.position.set(0.9, 0.5, 2.48); g.add(frame);
  const door = new T.Mesh(new T.BoxGeometry(0.62, 0.8, 0.05), m.iron); door.position.set(1.85, 0.5, 2.75); door.rotation.y = -1.1; g.add(door);
  const fl = new T.PointLight('#ff7a2a', 14, 6, 2); fl.position.set(0.9, 0.6, 3.3); g.add(fl); fires.push(fl);
  // caldera: cuerpo cilíndrico y reborde de la tapa
  const pot = [[0.0, P], [2.0, P], [2.12, P + 0.12], [2.16, P + 0.5], [2.16, P + 2.0], [2.2, P + 2.12]];
  g.add(new T.Mesh(lathe(pot, 40, 72), m.copper));
  g.add(band(m.copperDark, P + 2.18, 2.32, 0.1));
  g.add(band(m.copperDark, P + 0.55, 2.18, 0.04));
  // tapa abombada con dos asas
  const lid = [[2.3, P + 2.2], [2.2, P + 2.42], [1.85, P + 2.82], [1.35, P + 3.12], [0.98, P + 3.26], [0.92, P + 3.32]];
  g.add(new T.Mesh(lathe(lid, 40, 72), m.copper));
  [Math.PI / 2, -Math.PI / 2].forEach(a => g.add(loopHandle(m.brass, 1.95, P + 2.78, a, 0.3)));
  // cuello corto con su abrazadera
  const neck = new T.Mesh(new T.CylinderGeometry(0.92, 0.95, 0.55, 48, 1, true), m.copper); neck.position.y = P + 3.58; g.add(neck);
  g.add(band(m.copperDark, P + 3.4, 0.97, 0.06)); g.add(band(m.copperDark, P + 3.82, 0.97, 0.06));
  // capitel en forma de cebolla, con asa lateral
  const helm = [[0.95, P + 3.85], [1.22, P + 3.98], [1.42, P + 4.35], [1.48, P + 4.85], [1.34, P + 5.35], [1.02, P + 5.78], [0.6, P + 6.12], [0.3, P + 6.36], [0.17, P + 6.5]];
  g.add(new T.Mesh(lathe(helm, 60, 72), m.copper));
  g.add(loopHandle(m.brass, 1.42, P + 5.05, Math.PI * 0.9, 0.28));
  // cuello de cisne: sube, hace la curva y baja en diagonal hasta el refrigerante (a la izquierda)
  const top = P + 6.45;
  const path = new T.CatmullRomCurve3([V(0, top, 0), V(0, top + 0.6, 0), V(-0.25, top + 1.25, 0), V(-0.9, top + 1.55, 0), V(-1.7, top + 1.35, 0),
    V(-reach * 0.6, top - drop * 0.35, 0), V(-reach, top - drop, 0)]);
  g.add(new T.Mesh(new T.TubeGeometry(path, 90, 0.11, 12), m.copper));
  return g;
}
// Refrigerante: depósito alto de cobre con tapa, bandas, grifo de salida y tubo de agua
function condenser(m, { h = 5.6, r = 1.05, plinth = 0.9 } = {}) {
  const g = new T.Group(), P = plinth;
  g.add(stoneBlock(m.slate, 2.9, P, 2.9));
  const body = [[0, P], [r - 0.05, P], [r, P + 0.08], [r, P + h - 0.1], [r + 0.04, P + h - 0.04], [r + 0.04, P + h], [0, P + h + 0.02]];
  g.add(new T.Mesh(lathe(body, 30, 56), m.copper));
  [P + 0.35, P + h * 0.55, P + h - 0.3].forEach(y => g.add(band(m.copperDark, y, r + 0.02, 0.035)));
  // grifo de salida y caño
  const tap = new T.Mesh(new T.CylinderGeometry(0.06, 0.06, 0.6, 10), m.brass); tap.rotation.x = Math.PI / 2; tap.position.set(-0.3, P + 0.6, r + 0.25); g.add(tap);
  const spout = new T.Mesh(new T.ConeGeometry(0.12, 0.35, 12), m.copperDark); spout.position.set(-0.3, P + 0.4, r + 0.5); spout.rotation.x = Math.PI; g.add(spout);
  // tubo de agua que baja por el costado
  const pipe = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(r * 0.7, P + h - 0.6, r * 0.7), V(r + 0.25, P + h - 0.8, r * 0.5), V(r + 0.3, P * 0.5, r * 0.4), V(r + 0.3, 0.05, r * 0.4)]), 30, 0.045, 8), m.copperDark);
  g.add(pipe);
  return g;
}
// Garrafón de vidrio (con o sin funda de mimbre)
function demijohn(m, s, wickered, dark) {
  const g = new T.Group();
  const prof = [[0, 0], [0.55, 0.02], [0.72, 0.25], [0.75, 0.55], [0.6, 0.95], [0.28, 1.2], [0.16, 1.35], [0.17, 1.55], [0.2, 1.58]];
  const glass = new T.Mesh(lathe(prof, 30, 24), dark ? m.demiDark : m.demiGlass); g.add(glass);
  if (wickered) g.add(new T.Mesh(lathe([[0, 0], [0.6, 0.01], [0.77, 0.25], [0.79, 0.55], [0.72, 0.8]], 16, 24), m.wicker));
  g.scale.setScalar(s); return g;
}

function bulb(x, y, z, lights, scene) {
  const g = new T.Group(); g.position.set(x, y, z);
  const glass = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), new T.MeshBasicMaterial({ color: '#ffe2b0' })); g.add(glass);
  const cord = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 6, 4), new T.MeshBasicMaterial({ color: '#111' })); cord.position.y = 3.1; g.add(cord);
  const p = new T.PointLight('#ffc27a', 22, 14, 1.6); p.position.set(x, y - 0.2, z); scene.add(p); lights.push(p);
  return g;
}

// Entorno de reflejos: sala cálida con la ventana como gran fuente de luz
function warmEnv(renderer) {
  const s = new T.Scene();
  const room = new T.Mesh(new T.BoxGeometry(40, 16, 40), new T.MeshBasicMaterial({ color: '#3a2a1c', side: T.BackSide }));
  room.position.y = 6; s.add(room);
  const panel = (w, h, col, k, x, y, z) => {
    const mat = new T.MeshBasicMaterial({ color: col, side: T.DoubleSide }); mat.color.multiplyScalar(k);
    const p = new T.Mesh(new T.PlaneGeometry(w, h), mat); p.position.set(x, y, z); p.lookAt(0, 3, 0); s.add(p);
  };
  panel(14, 3.5, '#ffe2bc', 5, 0, 10, -18);    // ventanal del fondo
  panel(6, 3, '#ffd7a0', 3, 18, 9, -4);        // ventana lateral
  panel(3, 1, '#ff8434', 4, 0, 1, 12);         // brasas
  panel(10, 5, '#ffe6c8', 1.6, -10, 7, 16);
  const pm = new T.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.02).texture; pm.dispose();
  return tex;
}

/* ---------- ventanal de marcos de madera ---------- */
function windowTex(panes = 3) {
  return canvasTex(768, 256, (k, w, h) => {
    const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff6e2'); g.addColorStop(0.6, '#ffe0b0'); g.addColorStop(1, '#f2b77a');
    k.fillStyle = g; k.fillRect(0, 0, w, h);
    // tejados y muros de enfrente, muy desvaídos por la luz
    k.fillStyle = 'rgba(190,150,110,.22)'; k.beginPath(); k.moveTo(w * 0.55, h * 0.62); k.lineTo(w * 0.75, h * 0.38); k.lineTo(w, h * 0.5); k.lineTo(w, h); k.lineTo(w * 0.55, h); k.fill();
    k.strokeStyle = '#3b2414'; k.lineWidth = 16; k.strokeRect(8, 8, w - 16, h - 16);
    k.lineWidth = 12; for (let i = 1; i < panes; i++) { k.beginPath(); k.moveTo(i * w / panes, 0); k.lineTo(i * w / panes, h); k.stroke(); }
  });
}
/* haz de luz volumétrico: prisma abierto, aditivo, que se desvanece a lo largo y en los bordes */
function shaftMaterial(color, strength) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false,
    uniforms: { uColor: { value: new T.Color(color) }, uStrength: { value: strength }, uTime: { value: 0 } },
    vertexShader: `varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uStrength; uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main() {
        vec3 V = normalize(cameraPosition - vW);
        float edge = pow(abs(dot(normalize(vN), V)), 1.6);
        float along = smoothstep(0.0, 0.15, vUv.y) * pow(vUv.y, 0.8);
        float flick = 0.85 + 0.15 * sin(vUv.x * 40.0 + uTime * 0.6) * sin(vUv.x * 17.0 - uTime * 0.4);
        gl_FragColor = vec4(uColor * uStrength * edge * along * flick, 1.0);
      }`
  });
}
function softSprite(inner, outer) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d');
  const g = k.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, inner); g.addColorStop(1, outer);
  k.fillStyle = g; k.fillRect(0, 0, 64, 64); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}

export function buildDistillery(renderer, { quality = 1 } = {}) {
  const env = warmEnv(renderer);
  const scene = new T.Scene();
  scene.background = new T.Color('#120d09');
  scene.fog = new T.Fog('#16100b', 30, 80);
  scene.environment = env;
  ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const m = materials(quality);
  const fires = [], lamps = [], R = rng(1996);
  const BACK = -22, LEFT = -20, RIGHT = 22;

  /* sala: suelo de pizarra, muros de granito, techo de tablas inclinado */
  const floor = new T.Mesh(new T.PlaneGeometry(60, 50), m.floor); floor.rotation.x = -Math.PI / 2; floor.position.z = -2; scene.add(floor);
  const wallMesh = (w, h, x, y, z, ry, rep) => {
    const mat = m.wall.clone(); mat.map = m.wall.map.clone(); mat.bumpMap = m.wall.bumpMap.clone();
    [mat.map, mat.bumpMap].forEach(t => { t.repeat.set(rep[0], rep[1]); t.needsUpdate = true; });
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat); mesh.position.set(x, y, z); mesh.rotation.y = ry; scene.add(mesh); return mesh;
  };
  // muro del fondo con el hueco del ventanal (x -9..9, y 8.2..11.6)
  const WX0 = -9, WX1 = 9, WY0 = 8.2, WY1 = 11.6, H = 16;
  wallMesh(WX0 - LEFT, H, (LEFT + WX0) / 2, H / 2, BACK, 0, [(WX0 - LEFT) / 8, H / 8]);
  wallMesh(RIGHT - WX1, H, (RIGHT + WX1) / 2, H / 2, BACK, 0, [(RIGHT - WX1) / 8, H / 8]);
  wallMesh(WX1 - WX0, WY0, 0, WY0 / 2, BACK, 0, [(WX1 - WX0) / 8, WY0 / 8]);
  wallMesh(WX1 - WX0, H - WY1, 0, (H + WY1) / 2, BACK, 0, [(WX1 - WX0) / 8, (H - WY1) / 8]);
  wallMesh(44, H, LEFT, H / 2, 0, Math.PI / 2, [5.5, 2]);
  wallMesh(44, H, RIGHT, H / 2, 0, -Math.PI / 2, [5.5, 2]);
  // ventanal: cristales luminosos, marco y alféizar de granito
  const winMat = new T.MeshBasicMaterial({ map: windowTex(3), fog: false, toneMapped: false });
  winMat.color.setScalar(1.15);
  const win = new T.Mesh(new T.PlaneGeometry(WX1 - WX0, WY1 - WY0), winMat); win.position.set(0, (WY0 + WY1) / 2, BACK - 0.35); scene.add(win);
  [[WX1 - WX0 + 0.4, 0.35, 0, WY1 + 0.1], [0.35, WY1 - WY0, WX0 - 0.1, (WY0 + WY1) / 2], [0.35, WY1 - WY0, WX1 + 0.1, (WY0 + WY1) / 2]].forEach(([w, h, x, y]) => {
    const b = new T.Mesh(new T.BoxGeometry(w, h, 0.7), m.frameWood); b.position.set(x, y, BACK - 0.1); scene.add(b);
  });
  const sill = new T.Mesh(new T.BoxGeometry(WX1 - WX0 + 1.2, 0.4, 1.6), m.slate); sill.position.set(0, WY0 - 0.2, BACK + 0.5); scene.add(sill);
  // ventana pequeña en el muro derecho
  const win2 = new T.Mesh(new T.PlaneGeometry(6, 3), new T.MeshBasicMaterial({ map: windowTex(2), fog: false, toneMapped: false }));
  win2.position.set(RIGHT - 0.05, 9.4, -6); win2.rotation.y = -Math.PI / 2; scene.add(win2);
  // puerta de tablas en el muro izquierdo
  const door = new T.Mesh(new T.BoxGeometry(0.2, 6.4, 3.2), m.doorWood); door.position.set(LEFT + 0.1, 3.2, -11); scene.add(door);
  const lintel = new T.Mesh(new T.BoxGeometry(0.6, 0.6, 4.2), m.slate); lintel.position.set(LEFT + 0.2, 6.7, -11); scene.add(lintel);
  // techo de tablas, inclinado (más alto hacia el frente), con vigas
  const ceil = new T.Mesh(new T.PlaneGeometry(RIGHT - LEFT, 46), m.ceiling);
  ceil.position.set((LEFT + RIGHT) / 2, 15, 0); ceil.rotation.x = Math.PI / 2 - 0.09; scene.add(ceil);
  for (let x = LEFT + 6; x < RIGHT; x += 7) { const b = new T.Mesh(new T.BoxGeometry(0.6, 0.7, 46), m.frameWood); b.position.set(x, 14.6, 0); b.rotation.x = -0.09; scene.add(b); }
  // haz de luz desde el ventanal hacia el suelo
  const shaftMat = shaftMaterial('#ffd29a', quality > 0.7 ? 0.17 : 0.14);
  [-6, 0, 6].forEach(x => {
    const from = V(x, 10, BACK + 0.3), to = V(x * 1.1 + 2.5, 0, -5), dir = to.clone().sub(from), L = dir.length();
    const cone = new T.Mesh(new T.CylinderGeometry(2.6, 4.6, L, 4, 1, true), shaftMat);
    cone.position.copy(from).addScaledVector(dir, 0.5);
    cone.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize().negate());
    cone.rotateY(Math.PI / 4); cone.renderOrder = 10; scene.add(cone);
  });

  /* alambiques y refrigerantes, como en la foto: refrigerante · alambique · refrigerante · alambique grande */
  const place = (obj, x, z, ry = 0, s = 1) => { obj.position.set(x, 0, z); obj.rotation.y = ry; obj.scale.setScalar(s); scene.add(obj); return obj; };
  const stills = [
    place(alembic(m, fires, { reach: 5.3, drop: 0.9, plinth: 1.2 }), -7, -17.5, 0, 0.88),
    place(alembic(m, fires, { reach: 5.6, drop: 1.0, plinth: 1.5 }), 6.5, -16.8, 0, 1.08)
  ];
  const conds = [
    place(condenser(m, { h: 5.4, plinth: 0.8 }), -12, -18.3),
    place(condenser(m, { h: 6.0, r: 1.2, plinth: 1.2 }), 0.3, -18)
  ];
  // un tercer alambique junto al muro derecho, mirando a la sala
  stills.push(place(alembic(m, fires, { reach: 5.2, drop: 1.0, plinth: 1.3 }), 15.5, -4.5, -Math.PI / 2, 0.95));
  conds.push(place(condenser(m, { h: 5.2, plinth: 0.9 }), 16.5, -10.2, -Math.PI / 2));

  // garrafones en el alféizar y en el suelo
  [[-7.2, 1.0, true], [-5.1, 0.85, true], [-3.0, 0.95, false], [-0.6, 1.05, true], [1.7, 0.9, true], [3.9, 1.0, false, true], [6.2, 0.95, true]].forEach(([x, s, w, d]) => {
    const dj = demijohn(m, s, w, d); dj.position.set(x, WY0, BACK + 0.6); dj.rotation.y = R() * 6; scene.add(dj);
  });
  [[-16.5, -15, 1.5, false, true], [-14.8, -13.6, 1.3, true], [-17, -7, 1.4, true], [-15.6, -5.6, 1.2, false]].forEach(([x, z, s, w, d]) => {
    const dj = demijohn(m, s, w, d); dj.position.set(x, 0, z); dj.rotation.y = R() * 6; scene.add(dj);
  });
  // cubos y jarras de cobre
  const bucket = (x, z, s) => { const b = new T.Mesh(lathe([[0, 0], [0.5, 0], [0.56, 0.7], [0.6, 0.74]], 16, 32), m.copper); b.position.set(x, 0, z); b.scale.setScalar(s); scene.add(b); };
  bucket(-12.4, -15.6, 1); bucket(0.0, -15.2, 1.1); bucket(-2.6, -13.8, 0.8);

  [[-6, 11.5, -9], [7, 11.8, -8]].forEach(([x, y, z]) => scene.add(bulb(x, y, z, lamps, scene)));
  scene.add(new T.HemisphereLight('#ffe2c0', '#2a1d14', 0.55));
  const key = new T.DirectionalLight('#ffd9b0', 0.5); key.position.set(-10, 14, 12); scene.add(key);
  const windowLight = new T.DirectionalLight('#ffd6a0', 1.9); windowLight.position.set(3, 13, -30); windowLight.target.position.set(1, 0, -6); scene.add(windowLight, windowLight.target);
  const sideLight = new T.DirectionalLight('#ffcf96', 0.7); sideLight.position.set(30, 10, -6); scene.add(sideLight);

  /* polvo en suspensión dentro de la luz del ventanal */
  const DUST = Math.round(600 * quality);
  const dpos = new Float32Array(DUST * 3), dseed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    const t = R(), x0 = (R() - 0.5) * 16;
    dpos[i * 3] = x0 * (1 + 0.1 * t) + 2.5 * t + (R() - 0.5) * 3;
    dpos[i * 3 + 1] = 10 * (1 - t) + (R() - 0.5) * 2;
    dpos[i * 3 + 2] = BACK + 0.5 + (BACK + 0.5 + 5) * -t + (R() - 0.5) * 2;
    dseed[i] = R() * 100;
  }
  const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute('position', new T.BufferAttribute(dpos, 3));
  const dustBase = dpos.slice();
  const dust = new T.Points(dustGeo, new T.PointsMaterial({ size: 0.07, map: softSprite('rgba(255,236,200,1)', 'rgba(255,220,170,0)'),
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#ffe2b8', opacity: 0.85 }));
  scene.add(dust);

  /* un poco de vapor sobre los refrigerantes (el agua de enfriar sale caliente) */
  const steamTex = softSprite('rgba(235,225,215,.5)', 'rgba(235,225,215,0)');
  const puffs = [];
  scene.updateMatrixWorld(true);
  conds.forEach(c => {
    const box = new T.Box3().setFromObject(c), top = V((box.min.x + box.max.x) / 2, box.max.y, (box.min.z + box.max.z) / 2);
    for (let i = 0; i < Math.round(5 * quality); i++) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0, color: '#f2e6da' }));
      sp.userData = { origin: top, life: R(), speed: 0.07 + R() * 0.05, drift: (R() - 0.5) * 1.0 };
      scene.add(sp); puffs.push(sp);
    }
  });

  const base = fires.map(f => f.intensity);
  return {
    scene,
    update(t, dt = 1 / 30) {
      fires.forEach((f, i) => {   // las brasas laten
        const fl = 0.75 + 0.18 * Math.sin(t * 7.1 + i * 2) + 0.1 * Math.sin(t * 13.3 + i) + 0.06 * Math.sin(t * 23 + i * 5);
        f.intensity = base[i] * fl;
      });
      const fv = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3);
      m.fire.color.setRGB(fv * 1.15, fv, fv * 0.9);
      m.fire.map.offset.x = Math.sin(t * 0.7) * 0.05;
      shaftMat.uniforms.uTime.value = t;
      for (let i = 0; i < DUST; i++) {
        const s = dseed[i];
        dpos[i * 3] = dustBase[i * 3] + Math.sin(t * 0.13 + s) * 0.5;
        dpos[i * 3 + 1] = dustBase[i * 3 + 1] + Math.sin(t * 0.09 + s * 1.7) * 0.4;
        dpos[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(t * 0.11 + s) * 0.5;
      }
      dustGeo.attributes.position.needsUpdate = true;
      puffs.forEach(p => {
        const u = p.userData; u.life += dt * u.speed; if (u.life > 1) u.life -= 1;
        const l = u.life;
        p.position.set(u.origin.x + u.drift * l + Math.sin(t * 0.5 + l * 6) * 0.2, u.origin.y + l * 4, u.origin.z + u.drift * 0.4 * l);
        p.scale.setScalar(0.6 + l * 2.6);
        p.material.opacity = Math.sin(Math.PI * l) * 0.22;
      });
    }
  };
}
