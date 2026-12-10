/*
  Fondo de la portada: sala de destilación con alambiques de cobre.
  Alambiques clásicos (horno de ladrillo, caldera, capitel de cebolla, cuello de cisne y serpentín),
  una columna con mirillas, suelo de baldosa de barro y pared de ladrillo, con la luz cálida del fuego
  y de las lámparas. Se dibuja en su propio canvas, desenfocado por CSS como si fuera la profundidad de campo.
*/
import * as T from 'three';
import { rng } from './util3d.js';

const V = (x, y, z) => new T.Vector3(x, y, z);
function canvasTex(w, h, draw, { color = true, repeat = [1, 1] } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...repeat);
  t.colorSpace = color ? T.SRGBColorSpace : T.NoColorSpace; return t;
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
  const floor = new T.MeshStandardMaterial({ map: tiles, roughness: 0.42, metalness: 0, envMapIntensity: 0.6 });
  const fire = new T.MeshBasicMaterial({ color: '#ff7a2a' });
  const glow = new T.MeshBasicMaterial({ color: '#ffb05a' });
  return { copper, copperDark, brass, iron, brickMat, wall, floor, fire, glow };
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

export function buildDistillery(renderer) {
  const env = warmEnv(renderer);
  const scene = new T.Scene();
  scene.background = new T.Color('#0b0806');
  scene.fog = new T.Fog('#0b0806', 22, 72);
  scene.environment = env;
  const m = materials();
  const fires = [], lamps = [];

  const floor = new T.Mesh(new T.PlaneGeometry(160, 120), m.floor); floor.rotation.x = -Math.PI / 2; floor.position.z = -20; scene.add(floor);
  const wall = new T.Mesh(new T.PlaneGeometry(160, 40), m.wall); wall.position.set(0, 20, -40); scene.add(wall);

  const place = (obj, x, z, ry, s = 1) => { obj.position.set(x, 0, z); obj.rotation.y = ry; obj.scale.setScalar(s); scene.add(obj); return obj; };
  place(alembic(m, fires), -9.5, -16, 0.5);
  place(alembic(m, fires), 4.5, -23, -0.55);
  place(alembic(m, fires), -24, -30, 0.75);
  place(column(m), 16, -27, -0.3);
  place(column(m), 20.5, -31, -0.2);
  // barricas apoyadas en la pared
  const barrelMat = new T.MeshStandardMaterial({ color: '#4a2c19', roughness: 0.8 });
  const barrel = [[1.0, 0], [1.15, 0.8], [1.2, 1.4], [1.15, 2.0], [1.0, 2.8]];
  for (let i = 0; i < 6; i++) {
    const b = new T.Group(); b.position.set(-6 + i * 2.6, 0, -36 + (i % 2) * 0.6);
    b.add(new T.Mesh(lathe(barrel, 20, 24), barrelMat));
    [0.3, 0.75, 2.05, 2.5].forEach(y => b.add(band(m.iron, y, rAt(barrel, y) + 0.02, 0.035)));
    scene.add(b);
  }
  [[-9.5, 14, -14], [4.5, 14.5, -21], [15, 15, -25], [-22, 15, -28]].forEach(([x, y, z]) => scene.add(lamp(m, x, y, z, lamps, scene)));

  scene.add(new T.HemisphereLight('#ffd2a0', '#1a0d06', 0.35));
  const key = new T.DirectionalLight('#ffd9b0', 0.8); key.position.set(-10, 20, 10); scene.add(key);

  const base = fires.map(f => f.intensity);
  return {
    scene,
    update(t) {   // el fuego parpadea
      fires.forEach((f, i) => {
        const fl = 0.75 + 0.18 * Math.sin(t * 7.1 + i * 2) + 0.1 * Math.sin(t * 13.3 + i) + 0.06 * Math.sin(t * 23 + i * 5);
        f.intensity = base[i] * fl;
      });
      m.fire.color.setRGB(1, 0.42 + 0.08 * Math.sin(t * 9), 0.12);
    }
  };
}
