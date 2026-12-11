/*
  Fondo de toda la web: nave de destilación con alambiques de cobre, en 3D.
  - Alambiques clásicos (horno de ladrillo con fuego, caldera, capitel de cebolla, cuello de cisne y serpentín)
    y columnas de rectificación con mirillas iluminadas.
  - Nave de ladrillo con ventanales en arco, haces de luz con polvo en suspensión, vigas de madera,
    tuberías de cobre, barricas en durmientes, vapor saliendo de los serpentines y suelo de barro encerado.
  - La cámara recorre la nave según el scroll (ver escena3d.js: tomas de cámara).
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
const rAt = (pts, y) => { for (let i = 1; i < pts.length; i++) if (pts[i][1] >= y) { const [r0, y0] = pts[i - 1], [r1, y1] = pts[i]; return r0 + (r1 - r0) * (y - y0) / (y1 - y0 || 1); } return pts[pts.length - 1][0]; };

function materials() {
  const r = rng(96);
  // cobre martillado: relieve de pequeñas abolladuras
  const hammer = canvasTex(512, 512, (k, w, h) => {
    k.fillStyle = '#808080'; k.fillRect(0, 0, w, h);
    for (let i = 0; i < 900; i++) {
      const x = r() * w, y = r() * h, rad = 6 + r() * 16;
      const g = k.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, 'rgba(40,40,40,.55)'); g.addColorStop(0.7, 'rgba(128,128,128,.0)'); g.addColorStop(0.9, 'rgba(200,200,200,.25)'); g.addColorStop(1, 'rgba(128,128,128,0)');
      k.fillStyle = g; k.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }, { color: false, repeat: [6, 3] });
  // pátina: el cobre no es uniforme
  const patina = canvasTex(512, 512, (k, w, h) => {
    k.fillStyle = '#d58a5a'; k.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      const x = r() * w, y = r() * h, rad = 20 + r() * 90, dark = r() < 0.6;
      const g = k.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, dark ? 'rgba(120,55,28,.35)' : 'rgba(250,190,140,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      k.fillStyle = g; k.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }, { repeat: [2, 1] });
  const copper = new T.MeshPhysicalMaterial({ color: '#ffffff', map: patina, metalness: 1, roughness: 0.3, bumpMap: hammer, bumpScale: 1.2,
    clearcoat: 0.3, clearcoatRoughness: 0.35, envMapIntensity: 1.15 });
  const copperDark = new T.MeshStandardMaterial({ color: '#9a5230', metalness: 1, roughness: 0.38, envMapIntensity: 1 });
  const brass = new T.MeshStandardMaterial({ color: '#c9a25a', metalness: 1, roughness: 0.3, envMapIntensity: 1.1 });
  const iron = new T.MeshStandardMaterial({ color: '#26221f', metalness: 0.7, roughness: 0.55 });
  const brick = canvasTex(1024, 512, (k, w, h) => {
    k.fillStyle = '#2a1b14'; k.fillRect(0, 0, w, h);
    const rows = 16, bh = h / rows, bw = w / 8;
    for (let y = 0; y < rows; y++) for (let x = -1; x < 9; x++) {
      const ox = (y % 2) * bw / 2, v = r();
      k.fillStyle = `rgb(${120 + v * 50},${58 + v * 22},${38 + v * 14})`;
      k.fillRect(x * bw + ox + 3, y * bh + 3, bw - 6, bh - 6);
      for (let i = 0; i < 30; i++) { k.fillStyle = `rgba(0,0,0,${r() * 0.18})`; k.fillRect(x * bw + ox + r() * bw, y * bh + r() * bh, 4, 3); }
    }
  }, { repeat: [3, 1] });
  const brickMat = new T.MeshStandardMaterial({ map: brick, roughness: 0.9, envMapIntensity: 0.3 });
  const wallTex = brick.clone(); wallTex.repeat.set(14, 6); wallTex.needsUpdate = true;
  const wall = new T.MeshStandardMaterial({ map: wallTex, roughness: 0.95, color: '#8a6a5a', envMapIntensity: 0.2 });
  const tiles = canvasTex(512, 512, (k, w, h) => {
    k.fillStyle = '#3a2116'; k.fillRect(0, 0, w, h);
    const n = 4, s = w / n;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const v = r(); k.fillStyle = `rgb(${150 + v * 35},${74 + v * 18},${44 + v * 10})`;
      k.fillRect(x * s + 4, y * s + 4, s - 8, s - 8);
      for (let i = 0; i < 60; i++) { k.fillStyle = `rgba(60,25,10,${r() * 0.15})`; k.fillRect(x * s + r() * s, y * s + r() * s, 6, 6); }
    }
  }, { repeat: [40, 30] });
  const floor = new T.MeshStandardMaterial({ map: tiles, roughness: 0.3, metalness: 0, envMapIntensity: 0.9, color: '#a88a7a' });
  // boca del horno: brasas y llamas (el color se anima en update)
  const flames = canvasTex(256, 256, (k, w, h) => {
    const g = k.createLinearGradient(0, h, 0, 0);
    g.addColorStop(0, '#fff1c0'); g.addColorStop(0.18, '#ffb347'); g.addColorStop(0.5, '#e2551a'); g.addColorStop(0.85, '#5a1404'); g.addColorStop(1, '#1a0602');
    k.fillStyle = g; k.fillRect(0, 0, w, h);
    for (let i = 0; i < 26; i++) {           // lenguas de fuego
      const x = r() * w, hh = h * (0.35 + r() * 0.45), ww = 14 + r() * 26;
      const f = k.createLinearGradient(0, h, 0, h - hh); f.addColorStop(0, 'rgba(255,230,160,.85)'); f.addColorStop(1, 'rgba(255,120,40,0)');
      k.fillStyle = f; k.beginPath(); k.moveTo(x - ww, h); k.quadraticCurveTo(x - ww * 0.2, h - hh * 0.6, x, h - hh); k.quadraticCurveTo(x + ww * 0.2, h - hh * 0.6, x + ww, h); k.fill();
    }
    for (let i = 0; i < 120; i++) { k.fillStyle = `rgba(255,${180 + r() * 70},${90 + r() * 60},${0.5 + r() * 0.5})`; k.fillRect(r() * w, h - r() * h * 0.22, 3, 3); }
  });
  const fire = new T.MeshBasicMaterial({ map: flames, color: '#ffffff' });
  const glow = new T.MeshBasicMaterial({ color: '#ffb05a' });
  const wood = new T.MeshStandardMaterial({ map: canvasTex(256, 64, (k, w, h) => {
    k.fillStyle = '#3a2416'; k.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) { k.strokeStyle = `rgba(${r() < 0.5 ? '20,10,5' : '90,60,38'},${0.25 + r() * 0.3})`; k.lineWidth = 1 + r() * 2; const y = r() * h; k.beginPath(); k.moveTo(0, y); k.bezierCurveTo(w * 0.3, y + r() * 6 - 3, w * 0.6, y + r() * 6 - 3, w, y); k.stroke(); }
  }, { repeat: [4, 1] }), roughness: 0.75, envMapIntensity: 0.3 });
  const stone = new T.MeshStandardMaterial({ color: '#6e5a4c', roughness: 0.9, envMapIntensity: 0.25 });
  return { copper, copperDark, brass, iron, brickMat, wall, floor, fire, glow, wood, stone };
}

function band(m, y, r, tube = 0.05) {
  const t = new T.Mesh(new T.TorusGeometry(r, tube, 8, 96), m); t.rotation.x = Math.PI / 2; t.position.y = y; return t;
}
function rivets(m, y, r, n) {
  const im = new T.InstancedMesh(new T.SphereGeometry(0.045, 8, 6), m, n), o = new T.Object3D();
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; o.position.set(Math.sin(a) * r, y, Math.cos(a) * r); o.updateMatrix(); im.setMatrixAt(i, o.matrix); }
  return im;
}
function wheel(m, r) {
  const g = new T.Group();
  g.add(new T.Mesh(new T.TorusGeometry(r, r * 0.12, 8, 40), m));
  for (let i = 0; i < 4; i++) { const s = new T.Mesh(new T.CylinderGeometry(r * 0.06, r * 0.06, r * 2, 6), m); s.rotation.z = i * Math.PI / 4; g.add(s); }
  return g;
}

// Alambique clásico de cobre
function alembic(m, lights) {
  const g = new T.Group();
  const furnace = new T.Mesh(new T.CylinderGeometry(2.5, 2.7, 2.4, 40), m.brickMat); furnace.position.y = 1.2; g.add(furnace);
  const rim = new T.Mesh(new T.CylinderGeometry(2.78, 2.78, 0.16, 40), m.iron); rim.position.y = 2.46; g.add(rim);
  // boca del horno con fuego
  const arch = new T.Shape(); arch.moveTo(-0.55, 0); arch.lineTo(-0.55, 0.45); arch.absarc(0, 0.45, 0.55, Math.PI, 0, true); arch.lineTo(0.55, 0);
  const frame = new T.Mesh(new T.ShapeGeometry(arch), m.iron); frame.scale.setScalar(1.25); frame.position.set(0, 0.22, 2.66); g.add(frame);
  const door = new T.Mesh(new T.ShapeGeometry(arch), m.fire); door.position.set(0, 0.3, 2.68); g.add(door);
  const fl = new T.PointLight('#ff7a2a', 40, 9, 2); fl.position.set(0, 0.9, 3.3); g.add(fl); lights.push(fl);
  // caldera
  const pot = [[0.0, 2.5], [2.2, 2.52], [2.5, 2.8], [2.62, 3.3], [2.55, 3.9], [2.2, 4.5], [1.5, 4.95], [1.02, 5.17], [0.95, 5.3]];
  g.add(new T.Mesh(lathe(pot, 70, 72), m.copper));
  [[2.82, 36], [3.9, 36]].forEach(([y, n]) => { const r = rAt(pot, y); g.add(band(m.copperDark, y, r + 0.02, 0.045)); g.add(rivets(m.brass, y + 0.1, r + 0.03, n)); });
  // capitel de cebolla
  const helm = [[0.95, 5.3], [1.25, 5.38], [1.7, 5.75], [1.9, 6.3], [1.75, 6.95], [1.3, 7.45], [0.7, 7.8], [0.38, 7.95], [0.34, 8.15]];
  g.add(new T.Mesh(lathe(helm, 70, 72), m.copper));
  g.add(band(m.copperDark, 5.32, 1.0, 0.07)); g.add(rivets(m.brass, 5.42, 1.12, 24));
  g.add(band(m.copperDark, 6.3, 1.92, 0.04));
  // cuello de cisne hacia el condensador
  const path = new T.CatmullRomCurve3([V(0, 8.1, 0), V(0, 8.55, 0), V(0.55, 8.98, 0), V(1.8, 9.08, 0), V(3.4, 8.45, 0), V(4.8, 7.45, 0), V(5.6, 6.95, 0), V(5.9, 6.62, 0)]);
  g.add(new T.Mesh(new T.TubeGeometry(path, 90, 0.24, 16), m.copper));
  // condensador (pipa del serpentín)
  const condP = [[0, 0], [1.35, 0], [1.42, 0.1], [1.42, 5.55], [1.32, 5.95], [0.9, 6.28], [0.42, 6.45], [0.3, 6.6]];
  const cond = new T.Mesh(lathe(condP, 60, 64), m.copper); cond.position.x = 5.9; g.add(cond);
  [0.7, 2.2, 3.7, 5.2].forEach(y => { const b = band(m.copperDark, y, 1.44, 0.055); b.position.x = 5.9; g.add(b); });
  // salida del destilado y cubo
  const spout = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(5.9 - 1.0, 0.9, 1.0), V(5.9 - 1.6, 0.85, 1.5), V(5.9 - 1.9, 0.6, 1.7)]), 20, 0.07, 8), m.copperDark);
  g.add(spout);
  const bucket = new T.Mesh(lathe([[0, 0], [0.38, 0], [0.42, 0.5], [0.44, 0.52]], 20, 32), m.copper); bucket.position.set(5.9 - 1.95, 0, 1.75); g.add(bucket);
  // volante de la válvula y termómetro
  const w = wheel(m.brass, 0.32); w.position.set(0, 3.5, 2.75); g.add(w);
  const stem = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.3, 8), m.brass); stem.rotation.x = Math.PI / 2; stem.position.set(0, 3.5, 2.6); g.add(stem);
  const gauge = new T.Mesh(new T.CylinderGeometry(0.28, 0.28, 0.1, 32), m.brass); gauge.rotation.x = Math.PI / 2; gauge.position.set(-1.25, 6.7, 1.45); gauge.lookAt(-2.5, 6.7, 3); g.add(gauge);
  return g;
}

// Columna de rectificación con mirillas iluminadas
function column(m) {
  const g = new T.Group();
  const base = new T.Mesh(new T.BoxGeometry(2.6, 1.2, 2.6), m.brickMat); base.position.y = 0.6; g.add(base);
  const p = [[0, 1.2], [0.95, 1.2], [0.95, 9.4], [0.8, 9.9], [0.45, 10.2], [0.2, 10.4]];
  const col = new T.Mesh(lathe(p, 50, 48), m.copper); g.add(col);
  for (let i = 0; i < 6; i++) {
    const y = 2.1 + i * 1.3;
    g.add(band(m.copperDark, y - 0.55, 0.97, 0.05));
    const ring = new T.Mesh(new T.TorusGeometry(0.24, 0.05, 8, 24), m.brass); ring.position.set(0, y, 0.97); g.add(ring);
    const glass = new T.Mesh(new T.CircleGeometry(0.22, 24), m.glow); glass.position.set(0, y, 0.965); g.add(glass);
  }
  const pipe = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(0, 10.3, 0), V(0, 11.2, 0), V(1.2, 11.6, 0), V(2.4, 11.6, 0)]), 30, 0.14, 10), m.copper); g.add(pipe);
  return g;
}

function lamp(m, x, y, z, lights, scene) {
  const g = new T.Group(); g.position.set(x, y, z);
  const shade = new T.Mesh(lathe([[0.08, 0.45], [0.25, 0.4], [0.55, 0.05], [0.72, -0.25]], 20, 32), new T.MeshStandardMaterial({ color: '#1d2a22', metalness: 0.6, roughness: 0.4, side: T.DoubleSide }));
  g.add(shade);
  const bulb = new T.Mesh(new T.SphereGeometry(0.16, 16, 12), new T.MeshBasicMaterial({ color: '#ffe2b0' })); bulb.position.y = -0.05; g.add(bulb);
  const cord = new T.Mesh(new T.CylinderGeometry(0.015, 0.015, 20, 4), m.iron); cord.position.y = 10.4; g.add(cord);
  const spot = new T.SpotLight('#ffc27a', 700, 40, 0.62, 0.7, 2); spot.position.set(x, y - 0.1, z);
  spot.target.position.set(x, 0, z + 1); scene.add(spot, spot.target); lights.push(spot);
  return g;
}

// Entorno de reflejos: sala oscura con lámparas, una ventana y el resplandor de los hornos
function warmEnv(renderer) {
  const s = new T.Scene();
  const room = new T.Mesh(new T.BoxGeometry(40, 16, 40), new T.MeshBasicMaterial({ color: '#2b1a10', side: T.BackSide }));
  room.position.y = 6; s.add(room);
  const panel = (w, h, col, k, x, y, z) => {
    const mat = new T.MeshBasicMaterial({ color: col, side: T.DoubleSide }); mat.color.multiplyScalar(k);
    const p = new T.Mesh(new T.PlaneGeometry(w, h), mat); p.position.set(x, y, z); p.lookAt(0, 3, 0); s.add(p);
  };
  panel(4, 1.2, '#ffd7a0', 7, -7, 12, -5);
  panel(4, 1.2, '#ffd7a0', 7, 7, 12, 3);
  panel(2, 9, '#fff0dc', 4, -16, 6, 8);
  panel(7, 2, '#ff8434', 5, 0, 1, -14);
  panel(8, 4, '#ffe6c8', 2.5, 10, 7, 14);
  const pm = new T.PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.02).texture; pm.dispose();
  return tex;
}

/* ---------- ventanal en arco que deja pasar la luz ---------- */
function windowTex() {
  return canvasTex(256, 512, (k, w, h) => {
    k.fillStyle = '#000'; k.fillRect(0, 0, w, h);
    const arch = () => { k.beginPath(); k.moveTo(8, h); k.lineTo(8, w / 2); k.arc(w / 2, w / 2, w / 2 - 8, Math.PI, 0); k.lineTo(w - 8, h); k.closePath(); };
    const g = k.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#fff4dc'); g.addColorStop(0.55, '#ffd9a0'); g.addColorStop(1, '#e89a58');
    arch(); k.fillStyle = g; k.fill();
    k.strokeStyle = '#140c07'; k.lineWidth = 9;           // parteluces
    for (let x = w / 3; x < w - 10; x += w / 3) { k.beginPath(); k.moveTo(x, 16); k.lineTo(x, h); k.stroke(); }
    for (let y = w / 2 + 40; y < h; y += 62) { k.beginPath(); k.moveTo(0, y); k.lineTo(w, y); k.stroke(); }
    k.lineWidth = 14; arch(); k.stroke();
  });
}
/* haz de luz volumétrico: cono abierto, aditivo, que se desvanece a lo largo y en los bordes */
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
        float along = smoothstep(0.0, 0.12, vUv.y) * pow(vUv.y, 0.7);          // nace en la ventana (v=1) y se apaga abajo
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
  scene.background = new T.Color('#0d0906');
  scene.fog = new T.Fog('#120c08', 34, 100);
  scene.environment = env;
  ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const m = materials();
  const fires = [], lamps = [], R = rng(1996);

  /* nave: suelo, muro del fondo con ventanales, muros laterales con pilastras, vigas */
  const floor = new T.Mesh(new T.PlaneGeometry(160, 120), m.floor); floor.rotation.x = -Math.PI / 2; floor.position.z = -20; scene.add(floor);
  const wall = new T.Mesh(new T.PlaneGeometry(100, 26), m.wall); wall.position.set(0, 13, -40); scene.add(wall);
  const sideTex = m.wall.map.clone(); sideTex.repeat.set(12, 4); sideTex.needsUpdate = true;
  const sideMat = m.wall.clone(); sideMat.map = sideTex;
  [-40, 40].forEach(x => { const w = new T.Mesh(new T.PlaneGeometry(90, 26), sideMat); w.position.set(x, 13, -5); w.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2; scene.add(w); });
  const winMat = new T.MeshBasicMaterial({ map: windowTex(), transparent: true, blending: T.AdditiveBlending, depthWrite: false, fog: false });
  const shaftMat = shaftMaterial('#ffc985', quality > 0.7 ? 0.2 : 0.16);
  const winX = [-27, -9, 9, 27];
  winX.forEach(x => {
    const win = new T.Mesh(new T.PlaneGeometry(5.2, 10.4), winMat); win.position.set(x, 12.6, -39.85); scene.add(win);
    const sill = new T.Mesh(new T.BoxGeometry(6.2, 0.4, 0.9), m.stone); sill.position.set(x, 7.2, -39.6); scene.add(sill);
    // haz de luz desde el ventanal hacia el suelo de la nave
    const from = V(x, 13.5, -39.5), to = V(x * 0.8 + 3, 0, -19), dir = to.clone().sub(from), L = dir.length();
    const cone = new T.Mesh(new T.CylinderGeometry(2.3, 5.2, L, 24, 1, true), shaftMat);
    cone.position.copy(from).addScaledVector(dir, 0.5);
    cone.quaternion.setFromUnitVectors(V(0, 1, 0), dir.clone().normalize().negate());
    cone.renderOrder = 10; scene.add(cone);
  });
  // pilastras del muro del fondo
  [-36, -18, 0, 18, 36].forEach(x => { const p = new T.Mesh(new T.BoxGeometry(1.6, 26, 1.2), m.brickMat); p.position.set(x, 13, -39.4); scene.add(p); });
  // vigas de madera y cerchas
  for (let z = -38; z <= 14; z += 8) {
    const beam = new T.Mesh(new T.BoxGeometry(80, 0.9, 0.7), m.wood); beam.position.set(0, 21, z); scene.add(beam);
  }
  [-20, 0, 20].forEach(x => { const b = new T.Mesh(new T.BoxGeometry(0.7, 0.7, 60), m.wood); b.position.set(x, 20.2, -10); scene.add(b); });

  const place = (obj, x, z, ry, s = 1) => { obj.position.set(x, 0, z); obj.rotation.y = ry; obj.scale.setScalar(s); scene.add(obj); return obj; };
  const stills = [
    place(alembic(m, fires), -9.5, -16, 0.5),
    place(alembic(m, fires), 4.5, -23, -0.55),
    place(alembic(m, fires), -24, -30, 0.75),
    place(alembic(m, fires), 13, -7, -0.95, 1.12)
  ];
  place(column(m), 16, -27, -0.3);
  place(column(m), 20.5, -31, -0.2);
  place(column(m), 25, -24, -0.45);

  // tubería de cobre por el techo que une los alambiques con las columnas
  const pipeline = new T.CatmullRomCurve3([V(-30, 15.5, -33), V(-12, 15.8, -20), V(4, 16, -24), V(16, 15.6, -28), V(26, 15.2, -25), V(34, 15, -14)]);
  scene.add(new T.Mesh(new T.TubeGeometry(pipeline, 160, 0.22, 12), m.copperDark));
  [-24, -9.5, 4.5].forEach((x, i) => {
    const z = [-30, -16, -23][i];
    scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([V(x + 5.5, 6.8, z + 0.6), V(x + 5.6, 11, z + 0.2), V(x + 4.5, 15.6, z - 1.5)]), 30, 0.12, 8), m.copperDark));
  });

  // barricas en durmientes a lo largo del muro izquierdo y en pie junto al fondo
  const barrelMat = new T.MeshStandardMaterial({ color: '#4a2c19', roughness: 0.72, envMapIntensity: 0.5 });
  const barrel = [[1.0, 0], [1.15, 0.8], [1.2, 1.4], [1.15, 2.0], [1.0, 2.8]];
  // todas las barricas en dos mallas instanciadas (cuerpo y aros): dos llamadas de dibujo en lugar de ciento veinte
  const casks = [];
  for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++)
    casks.push({ p: V(-32.1 - row * 0.1, 1.25 + row * 2.3, -34 + i * 2.55 + row * 1.27), lying: true });
  for (let i = 0; i < 6; i++) casks.push({ p: V(-6 + i * 2.6, 0, -36 + (i % 2) * 0.6), lying: false });
  const hoopY = [0.3, 0.75, 2.05, 2.5];
  const bodyIM = new T.InstancedMesh(lathe(barrel, 20, 24), barrelMat, casks.length);
  const hoopIM = new T.InstancedMesh(new T.TorusGeometry(1, 0.035 / 1.1, 6, 40), m.iron, casks.length * hoopY.length);
  const o = new T.Object3D(), h = new T.Object3D();
  casks.forEach((c, i) => {
    o.position.copy(c.p); o.rotation.set(0, 0, c.lying ? Math.PI / 2 : 0); o.scale.setScalar(1); o.updateMatrix(); bodyIM.setMatrixAt(i, o.matrix);
    hoopY.forEach((y, j) => {
      const r = rAt(barrel, y) + 0.02;
      h.position.set(0, y, 0); h.rotation.set(Math.PI / 2, 0, 0); h.scale.set(r, r, 1.1); h.updateMatrix();
      hoopIM.setMatrixAt(i * hoopY.length + j, o.matrix.clone().multiply(h.matrix));
    });
  });
  scene.add(bodyIM, hoopIM);
  for (let i = 0; i < 2; i++) { const rack = new T.Mesh(new T.BoxGeometry(0.4, 0.3, 24), m.wood); rack.position.set(-32.1 + i * 2.6 - 1.3, 0.15, -23); scene.add(rack); }

  [[-9.5, 14, -14], [4.5, 14.5, -21], [15, 15, -25], [-22, 15, -28]].forEach(([x, y, z]) => scene.add(lamp(m, x, y, z, lamps, scene)));
  scene.add(new T.HemisphereLight('#ffd2a0', '#1a0d06', 0.35));
  const key = new T.DirectionalLight('#ffd9b0', 0.7); key.position.set(-10, 20, 10); scene.add(key);
  const windowLight = new T.DirectionalLight('#ffcf96', 1.6); windowLight.position.set(4, 18, -45); windowLight.target.position.set(0, 0, -10); scene.add(windowLight, windowLight.target);

  /* polvo en suspensión dentro de los haces de luz */
  const DUST = Math.round(700 * quality);
  const dpos = new Float32Array(DUST * 3), dseed = new Float32Array(DUST);
  for (let i = 0; i < DUST; i++) {
    const x = winX[i % 4], t = R();
    dpos[i * 3] = x * (1 - t * 0.2) + 3 * t + (R() - 0.5) * (4 + 6 * t);
    dpos[i * 3 + 1] = 13.5 * (1 - t) + (R() - 0.5) * 3;
    dpos[i * 3 + 2] = -39 + 20 * t + (R() - 0.5) * 3;
    dseed[i] = R() * 100;
  }
  const dustGeo = new T.BufferGeometry(); dustGeo.setAttribute('position', new T.BufferAttribute(dpos, 3));
  const dustBase = dpos.slice();
  const dust = new T.Points(dustGeo, new T.PointsMaterial({ size: 0.09, map: softSprite('rgba(255,236,200,1)', 'rgba(255,220,170,0)'),
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#ffe2b8', opacity: 0.9 }));
  scene.add(dust);

  /* vapor que sale por arriba de los serpentines */
  const steamTex = softSprite('rgba(235,225,215,.55)', 'rgba(235,225,215,0)');
  const puffs = [];
  scene.updateMatrixWorld(true);
  stills.forEach((st, si) => {
    const top = V(5.9, 6.7, 0).applyMatrix4(st.matrixWorld);
    for (let i = 0; i < Math.round(7 * quality); i++) {
      const sp = new T.Sprite(new T.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0, color: '#f2e6da' }));
      sp.userData = { origin: top, life: R(), speed: 0.08 + R() * 0.05, drift: (R() - 0.5) * 1.2 };
      scene.add(sp); puffs.push(sp);
    }
  });

  const base = fires.map(f => f.intensity);
  return {
    scene,
    update(t, dt = 1 / 30) {
      fires.forEach((f, i) => {   // el fuego parpadea
        const fl = 0.75 + 0.18 * Math.sin(t * 7.1 + i * 2) + 0.1 * Math.sin(t * 13.3 + i) + 0.06 * Math.sin(t * 23 + i * 5);
        f.intensity = base[i] * fl;
      });
      const fv = 0.85 + 0.15 * Math.sin(t * 9) * Math.sin(t * 5.3);
      m.fire.color.setRGB(fv * 1.15, fv, fv * 0.9);
      m.fire.map.offset.x = Math.sin(t * 0.7) * 0.05;
      shaftMat.uniforms.uTime.value = t;
      // polvo: deriva lenta y ondulante
      for (let i = 0; i < DUST; i++) {
        const s = dseed[i];
        dpos[i * 3] = dustBase[i * 3] + Math.sin(t * 0.13 + s) * 0.6;
        dpos[i * 3 + 1] = dustBase[i * 3 + 1] + Math.sin(t * 0.09 + s * 1.7) * 0.5;
        dpos[i * 3 + 2] = dustBase[i * 3 + 2] + Math.cos(t * 0.11 + s) * 0.6;
      }
      dustGeo.attributes.position.needsUpdate = true;
      // vapor: sube, se ensancha y se desvanece
      puffs.forEach(p => {
        const u = p.userData; u.life += dt * u.speed; if (u.life > 1) u.life -= 1;
        const l = u.life;
        p.position.set(u.origin.x + u.drift * l + Math.sin(t * 0.5 + l * 6) * 0.2, u.origin.y + l * 5.5, u.origin.z + u.drift * 0.4 * l);
        p.scale.setScalar(0.8 + l * 3.4);
        p.material.opacity = Math.sin(Math.PI * l) * 0.32;
      });
    }
  };
}
