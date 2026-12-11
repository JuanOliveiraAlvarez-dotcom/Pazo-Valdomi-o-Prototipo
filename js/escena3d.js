/*
  Escenas 3D de la web (Three.js r160, módulos ES).
  1. Portada: botella de Licor Cilantro (js/cilantro3d.js) delante de una sala de alambiques de cobre
     (js/destileria3d.js). La botella se gira arrastrando, tiene puntos de interés y al pulsarla suelta semillas.
  2. "Cada botella lleva su número": botella blanca de Pazo de Valdomiño que gira con el scroll
     y cambia de etiqueta (AGR 3 → LCR 7 → LCR 31) y de líquido.
*/
import * as THREE from 'three';
import { clamp, smooth, easeOut, rng, tracked, texFrom, loadImage, makeRenderer, studio, productStudio, contactShadow, liquidMaterial, bubbles, causticGlow, ADD_LIGHT } from './util3d.js';
import { buildCilantro } from './cilantro3d.js';
import { buildDistillery } from './destileria3d.js';

const T = THREE;
const root = document.documentElement;
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const SERIF = '"Cormorant Garamond", "Times New Roman", serif';

function ready(ok) {
  root.classList.add(ok ? 'has-webgl' : 'no-webgl');
  window.__pv3dReady = true;
  window.dispatchEvent(new Event('pv:3d-ready'));
}

/* Semillas de cilantro que flotan alrededor de la botella */
function buildSeeds(count) {
  const geo = new T.IcosahedronGeometry(0.034, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {   // estrías de la semilla
    const v = new T.Vector3().fromBufferAttribute(pos, i);
    const a = Math.atan2(v.z, v.x);
    v.multiplyScalar(1 + 0.08 * Math.sin(a * 10));
    pos.setXYZ(i, v.x, v.y * 0.92, v.z);
  }
  geo.computeVertexNormals();
  const mat = new T.MeshStandardMaterial({ color: '#8a6438', roughness: 0.95, flatShading: true, envMapIntensity: 0.5 });
  const mesh = new T.InstancedMesh(geo, mat, count);
  const r = rng(42);
  const seeds = [];
  for (let i = 0; i < count; i++) {
    const ang = r() * Math.PI * 2, rad = 1.6 + r() * 2.2;
    seeds.push({
      home: new T.Vector3(Math.cos(ang) * rad, 0.4 + r() * 5.2, Math.sin(ang) * rad - 0.4),
      p: new T.Vector3(0, 2.5, 0), v: new T.Vector3(), phase: r() * 10, spin: new T.Euler(r() * 6, r() * 6, r() * 6),
      size: 0.7 + r() * 0.6
    });
  }
  return { mesh, seeds };
}

/* =========================================================
   2. BOTELLA BLANCA (gama Pazo de Valdomiño)
   ========================================================= */
const WB = [
  { code: 'AGR', num: '3', codeColor: '#34488f', liquid: '#e9f2ef', opacity: 0.18, glow: 0.06,
    liq: { core: '#cfdcd8', edge: '#56625f', rim: '#8e9a97', alphaCore: 0.14, alphaEdge: 0.5, caustic: 0.9, floor: '#3a4442', bub: 1 },
    lines: [['PAZO DE', 'brand'], ['VALDOMIÑO', 'brandBig'], ['ORUJO DE GALICIA', 'small'], ['Indicación Geográfica', 'italic']], vol: '70cl  40%vol' },
  { code: 'LCR', num: '7', codeColor: '#8b3a2c', liquid: '#78a804', opacity: 0.93, glow: 0.3,
    liq: { core: '#d9f26a', edge: '#3f5a04', rim: '#a9cf2a', alphaCore: 0.86, alphaEdge: 0.97, caustic: 0.35, floor: '#5d7a0c', bub: 0.8 },
    lines: [['LICOR DE', 'small'], ['HIERBAS DE GALICIA', 'small'], ['Indicación Geográfica', 'italic'], ['PAZO DE', 'brand'], ['VALDOMIÑO', 'brandBig']], vol: '70cl  30%vol' },
  { code: 'LCR', num: '31', codeColor: '#b3322a', liquid: '#060100', opacity: 0.995, glow: 0,
    liq: { core: '#170602', edge: '#010000', rim: '#4d1b0a', alphaCore: 0.985, alphaEdge: 0.997, caustic: 0.7, floor: '#2c0e05', bub: 0.25 },
    lines: [['PAZO DE', 'brand'], ['VALDOMIÑO', 'brandBig'], ['LICOR', 'smallRed'], ['CAFÉ DE GALICIA', 'small'], ['Indicación Geográfica', 'italic']], vol: '70cl  30%vol' }
];
// perfil medido sobre las fotografías oficiales (radio, altura): cuerpo casi recto que se estrecha un poco, hombro corto
const WB_CTRL = [[0.56, 0], [0.6, 0.05], [0.615, 0.2], [0.62, 0.5], [0.622, 0.87], [0.6166, 1.084], [0.601, 1.449], [0.5953, 1.596],
  [0.583, 1.888], [0.5618, 2.18], [0.5496, 2.473], [0.5405, 2.765], [0.531, 2.838], [0.507, 2.911], [0.461, 2.984], [0.391, 3.057],
  [0.309, 3.13], [0.255, 3.2], [0.25, 3.3], [0.25, 3.9]];
const wbCurve = new T.SplineCurve(WB_CTRL.map(([r, y]) => new T.Vector2(r, y))).getSpacedPoints(400);
const wbR = y => { for (let i = 1; i < wbCurve.length; i++) if (wbCurve[i].y >= y) { const a = wbCurve[i - 1], b = wbCurve[i]; return a.x + (b.x - a.x) * (y - a.y) / ((b.y - a.y) || 1); } return 0.26; };
const wbProfile = (y0, y1, n, s = 1) => { const p = []; for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n; p.push(new T.Vector2(wbR(y) * s, y)); } return p; };
const SL0 = 1.133, SL1 = 3.30, CAP0 = 3.20, CAP1 = 3.98, CAPR = 0.2725, CAPR0 = 0.256;

function whiteLabel(s, renderer) {
  const TW = 2048, TH = 1024, PXV = TH / (SL1 - SL0), F = 0.76, SC = F / 0.6;
  const c = document.createElement('canvas'); c.width = TW; c.height = TH;
  const k = c.getContext('2d');
  const gr = k.createLinearGradient(0, 0, 0, TH); gr.addColorStop(0, '#f5f2ec'); gr.addColorStop(1, '#ece7de');
  k.fillStyle = gr; k.fillRect(0, 0, TW, TH);
  const at = (y, fn) => { const pxH = TW / (2 * Math.PI * wbR(y)); k.save(); k.translate(TW / 2, (SL1 - y) * PXV); k.scale(F * pxH / PXV, F); fn(k); k.restore(); };
  at(2.1, q => {
    q.fillStyle = s.codeColor; q.font = `400 34px ${SERIF}`;
    const cw = q.measureText(s.code).width + 8 * (s.code.length - 1);
    q.font = `400 92px ${SERIF}`; const nw = q.measureText(s.num).width; const tot = cw + 14 + nw;
    q.font = `400 34px ${SERIF}`; tracked(q, s.code, -tot / 2 + cw / 2, 0, 8);
    q.font = `400 92px ${SERIF}`; q.fillText(s.num, -tot / 2 + cw + 14, 6);
  });
  let y = 1.88;
  const step = { brand: 0.088, brandBig: 0.1, small: 0.06, smallRed: 0.06, italic: 0.058 };
  s.lines.forEach(([text, kind], i) => {
    if (i > 0 && (kind === 'brand' || (kind === 'small' && s.lines[i - 1][1] === 'brandBig'))) y -= 0.035 * SC;
    at(y, q => {
      q.fillStyle = kind === 'smallRed' ? s.codeColor : '#24211d';
      if (kind === 'brand') { q.font = `500 30px ${SERIF}`; tracked(q, text, 0, 0, 9); }
      else if (kind === 'brandBig') { q.font = `500 52px ${SERIF}`; tracked(q, text, 0, 0, 12); }
      else if (kind === 'italic') { q.font = `italic 400 22px ${SERIF}`; tracked(q, text, 0, 0, 2); }
      else { q.font = `500 22px ${SERIF}`; tracked(q, text, 0, 0, 6); }
    });
    y -= step[kind] * SC;
  });
  at(0.92, q => { q.font = `italic 400 18px ${SERIF}`; q.fillStyle = '#4a4640'; q.fillText(s.vol, 70, 0); });
  return texFrom(c, renderer);
}

// photos: fundas y tapón desenrollados de las fotos oficiales (img/funda-*.webp, img/tapon-pv.webp); si faltan, se dibujan
function buildWhite(renderer, photos = {}) {
  const g = new T.Group();
  const labels = WB.map((s, i) => photos.sleeves?.[i] ? texFrom(photos.sleeves[i], renderer) : whiteLabel(s, renderer));
  // funda satinada (como la real): poco barniz y brillo suave
  const sleeveMat = new T.MeshPhysicalMaterial({ map: labels[0], roughness: 0.52, clearcoat: 0.3, clearcoatRoughness: 0.32,
    sheen: 0.55, sheenRoughness: 0.5, sheenColor: '#ffffff', envMapIntensity: 0.85 });
  g.add(new T.Mesh(new T.LatheGeometry(wbProfile(SL0, SL1, 160), 128, -Math.PI, Math.PI * 2), sleeveMat));

  const cc = document.createElement('canvas'); const CH = 420, CW = Math.round(CH / (CAP1 - CAP0) * 2 * Math.PI * CAPR);
  cc.width = CW; cc.height = CH; const ck = cc.getContext('2d');
  ck.fillStyle = '#f3efe7'; ck.fillRect(0, 0, CW, CH); ck.translate(CW / 2, CH / 2); ck.rotate(-Math.PI / 2);
  ck.fillStyle = '#2a2622'; ck.textBaseline = 'middle';
  ck.font = `500 15px ${SERIF}`; tracked(ck, 'PAZO DE', 0, -12, 4); ck.font = `500 19px ${SERIF}`; tracked(ck, 'VALDOMIÑO', 0, 10, 5);
  const capPts = []; for (let i = 0; i <= 24; i++) capPts.push(new T.Vector2(CAPR0 + (CAPR - CAPR0) * i / 24, CAP0 + (CAP1 - 0.05 - CAP0) * i / 24));
  for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; capPts.push(new T.Vector2(CAPR - 0.05 + Math.cos(a) * 0.05, CAP1 - 0.05 + Math.sin(a) * 0.05)); }
  capPts.push(new T.Vector2(0, CAP1));
  const capGeo = new T.LatheGeometry(capPts, 128, -Math.PI, Math.PI * 2);
  { const pos = capGeo.attributes.position, uv = capGeo.attributes.uv;   // v proporcional a la altura
    for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) - CAP0) / (CAP1 - CAP0)); }
  g.add(new T.Mesh(capGeo,
    new T.MeshPhysicalMaterial({ map: texFrom(photos.cap || cc, renderer), roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.2, envMapIntensity: 0.8 })));
  const ring = new T.Mesh(new T.TorusGeometry(CAPR0 - 0.003, 0.005, 8, 128), new T.MeshStandardMaterial({ color: '#bdb6aa', roughness: 0.6 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = CAP0 + 0.004; g.add(ring);

  // vidrio: capa clara muy tenue + capa aditiva que solo suma reflejos; base de vidrio gruesa
  const BASE = 0.14;
  const shellGeo = new T.LatheGeometry([new T.Vector2(0, 0.0), ...wbProfile(0.0, SL0 + 0.02, 48)], 128);
  const tint = new T.MeshPhysicalMaterial({ color: '#e6efec', roughness: 0.04, transparent: true, opacity: 0.07,
    envMapIntensity: 1.2, depthWrite: false });
  const shine = () => new T.MeshPhysicalMaterial({ color: '#000000', roughness: 0.02, clearcoat: 1, clearcoatRoughness: 0.02,
    envMapIntensity: 3, transparent: true, ...ADD_LIGHT, depthWrite: false });
  const glass = new T.Mesh(shellGeo, tint); glass.renderOrder = 3; g.add(glass);
  const glassShine = new T.Mesh(shellGeo, shine()); glassShine.renderOrder = 5; g.add(glassShine);
  // base maciza con fondo hundido (picada): se ve como un bloque de vidrio con un filo de luz
  const baseGeo = new T.LatheGeometry([new T.Vector2(0, 0.06), new T.Vector2(0.3, 0.05), new T.Vector2(0.48, 0.02), new T.Vector2(0.56, 0.004),
    ...wbProfile(0.004, BASE, 8, 0.985), new T.Vector2(0.5, BASE + 0.004), new T.Vector2(0.25, BASE + 0.012), new T.Vector2(0, BASE + 0.014)], 128);
  const baseMat = new T.MeshPhysicalMaterial({ color: '#cfdcd8', roughness: 0.05, transparent: true, opacity: 0.12, clearcoat: 1,
    envMapIntensity: 1.6, depthWrite: false });
  const base = new T.Mesh(baseGeo, baseMat); base.renderOrder = 2; g.add(base);
  const baseShine = new T.Mesh(baseGeo, shine()); baseShine.renderOrder = 6; g.add(baseShine);

  // líquido con sombreado propio (centro luminoso, bordes profundos, cáusticas en movimiento)
  const liqMat = liquidMaterial({ ...WB[0].liq, y0: BASE, y1: SL0 });
  const liquid = new T.Mesh(new T.LatheGeometry([new T.Vector2(0, BASE + 0.016), new T.Vector2(0.45, BASE + 0.016),
    ...wbProfile(BASE + 0.03, SL0 + 0.01, 40, 0.94)], 128), liqMat);
  liquid.renderOrder = 1; g.add(liquid);
  const bub = bubbles(26, { r: 0.46, y0: BASE + 0.04, y1: SL0 - 0.02, size: 0.011 });
  g.add(bub.mesh); bub.update(0, 0);
  const glow = causticGlow(2.6); glow.position.set(0.35, 0.004, -0.55);   // va en la escena, no gira con la botella

  let idx = 0; const cA = new T.Color(), cB = new T.Color();
  const U = liqMat.uniforms;
  const mixCol = (key, a, b, t, out) => out.copy(cA.set(WB[a].liq[key])).lerp(cB.set(WB[b].liq[key]), t);
  return {
    group: g, floorGlow: glow,
    setLabel(i) { if (i !== idx) { idx = i; sleeveMat.map = labels[i]; sleeveMat.needsUpdate = true; } },
    setLiquid(a, b, t) {
      const A = WB[a].liq, B = WB[b].liq, L = (x, y) => x + (y - x) * t;
      mixCol('core', a, b, t, U.uCore.value); mixCol('edge', a, b, t, U.uEdge.value); mixCol('rim', a, b, t, U.uRim.value);
      U.uAlphaCore.value = L(A.alphaCore, B.alphaCore); U.uAlphaEdge.value = L(A.alphaEdge, B.alphaEdge);
      U.uCaustic.value = L(A.caustic, B.caustic);
      mixCol('floor', a, b, t, glow.material.color);
      bub.mesh.material.opacity = L(A.bub, B.bub);
    },
    update(dt, time) { U.uTime.value = time; bub.update(dt, time); }
  };
}

/* =========================================================
   Montaje
   ========================================================= */
function stageFor(canvas, { fov, dist, lookY, camY, layout }) {
  const renderer = makeRenderer(canvas);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(fov, 1, 0.1, 200);
  const st = { renderer, scene, camera, canvas, w: 1, h: 1 };
  st.resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return;
    st.w = w; st.h = h;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.position.set(0, camY, dist * Math.max(1, 0.62 / camera.aspect));
    camera.lookAt(0, lookY, 0); camera.updateProjectionMatrix();
    if (layout) layout(st);
  };
  return st;
}

async function init() {
  const heroCanvas = document.getElementById('bottle-hero');
  const bgCanvas = document.getElementById('distillery');
  const scrollCanvas = document.getElementById('bottle-scroll');
  let hero, wstage, bg;
  const rig = new T.Group();          // botella, sombra y semillas: se colocan a la derecha en pantallas anchas
  const HERO = { fov: 24, dist: 19, lookY: 2.6, camY: 3.4 };
  try {
    if (document.fonts) await Promise.race([
      Promise.all(['800 100px "Rokkitt"', '600 40px "Jost"', '400 40px "Homemade Apple"', '400 40px "Cutive Mono"', '600 80px "Oswald"',
        '500 52px "Cormorant Garamond"', 'italic 400 22px "Cormorant Garamond"', '500 40px "Jost"'].map(f => document.fonts.load(f))),
      new Promise(r => setTimeout(r, 3000))
    ]);
    hero = stageFor(heroCanvas, { ...HERO, layout: st => {
      const wide = st.w / st.h > 1.05;
      const halfW = st.camera.position.z * Math.tan(T.MathUtils.degToRad(HERO.fov / 2)) * st.camera.aspect;
      rig.position.x = wide ? (0.7 * 2 - 1) * halfW : 0;
    } });
    wstage = stageFor(scrollCanvas, { fov: 26, dist: 10, lookY: 2.0, camY: 2.2 });
    bg = { renderer: makeRenderer(bgCanvas, { alpha: false }) };
    // resolución del fondo: nítida (la del dispositivo, hasta 2×) y se ajusta sola si el equipo no llega a 40 fps
    bg.maxRatio = Math.min(window.devicePixelRatio || 1, innerWidth < 860 ? 1.75 : 2);
    bg.ratio = bg.maxRatio;
    bg.renderer.setPixelRatio(bg.ratio);
  } catch (e) { console.warn('3D no disponible', e); ready(false); return; }

  /* ---------- fondo de toda la web: nave de alambiques ----------
     La cámara recorre la nave según el scroll. Cada toma está anclada a una sección; entre anclas se interpola
     con suavidad, y solo se dibuja cuando alguna sección "ventana" (data-window) está en pantalla. */
  const dist = buildDistillery(bg.renderer, { quality: innerWidth < 860 ? 0.6 : 1 });
  bg.scene = dist.scene;
  bg.camera = new T.PerspectiveCamera(30, 1, 0.1, 200);
  // tomas de la sala de alambiques (coordenadas de destileria3d.js)
  const SHOT = {
    hero:   { p: [0, 4.6, 9],       t: [-1, 5.2, -20] },   // vista general: refrigerantes, alambiques y ventanal
    b1:     { p: [-2, 5, -5],       t: [-7, 4.5, -17] },   // alambique pequeño y su refrigerante
    b2:     { p: [2.5, 4.5, -6],    t: [6.5, 4.6, -17] },  // alambique grande
    fire:   { p: [10, 3.2, -6.5],   t: [7, 1.4, -14] },    // boca del fogón
    neck:   { p: [-1, 9, -7],       t: [-4, 7.5, -17] },   // cuellos de cisne
    cols1:  { p: [12, 7, 2],        t: [-4, 5, -19] },     // la sala en diagonal, desde la ventana lateral
    cols2:  { p: [4, 4.5, 0],       t: [15.5, 4, -6] },    // tercer alambique junto al muro
    cask:   { p: [-8, 3.5, 0],      t: [-17, 2.5, -10] }   // rincón de la puerta con garrafones
  };
  const anchors = [];
  const el = id => document.getElementById(id);
  const addA = (node, f, shot) => node && anchors.push({ node, f, shot: SHOT[shot] });
  addA(el('inicio'), 0.5, 'hero');
  addA(el('botellas'), 0.15, 'b1'); addA(el('botellas'), 0.85, 'b2');
  addA(el('nave'), 0.2, 'fire'); addA(el('nave'), 0.85, 'neck');
  addA(el('destileria'), 0.15, 'cols1'); addA(el('destileria'), 0.7, 'cols2');
  addA(document.querySelector('.footer'), 0.5, 'cask');
  const camP = new T.Vector3(...SHOT.hero.p), camT = new T.Vector3(...SHOT.hero.t), wantP = new T.Vector3(), wantT = new T.Vector3();
  const tmpA = new T.Vector3(), tmpB = new T.Vector3();
  let anchorY = [];
  const measureAnchors = () => { anchorY = anchors.map(a => { const r = a.node.getBoundingClientRect(); return r.top + scrollY + r.height * a.f; }); };
  function shotForScroll() {
    const y = scrollY + innerHeight / 2;
    let i = 0; while (i < anchorY.length - 1 && y > anchorY[i + 1]) i++;
    const a = anchors[i], b = anchors[Math.min(i + 1, anchors.length - 1)];
    const t = b === a ? 0 : smooth(anchorY[i], anchorY[i + 1], y);
    wantP.copy(tmpA.fromArray(a.shot.p)).lerp(tmpB.fromArray(b.shot.p), t);
    wantT.copy(tmpA.fromArray(a.shot.t)).lerp(tmpB.fromArray(b.shot.t), t);
  }
  bg.resize = () => {
    const w = bgCanvas.clientWidth, h = bgCanvas.clientHeight; if (!w || !h) return;
    bg.renderer.setSize(w, h, false); bg.camera.aspect = w / h;
    bg.camera.fov = w / h < 1 ? 54 : 32;
    bg.camera.updateProjectionMatrix();
    measureAnchors();
  };
  const windows = [...document.querySelectorAll('[data-window]')];

  /* ---------- portada: Cilantro ---------- */
  hero.scene.environment = productStudio(hero.renderer, '#ffb878');
  const [logo, wrap] = await Promise.all([loadImage('img/logo-c.svg'), loadImage('img/etiqueta-cilantro-2.webp')]);
  const photo = wrap ? null : await loadImage('img/etiqueta-cilantro.webp');
  const cil = buildCilantro(hero.renderer, logo, photo, wrap);
  const pivot = new T.Group(); pivot.add(cil.group); rig.add(pivot);
  rig.add(contactShadow(3.6, 0.8));
  hero.scene.add(rig);
  hero.scene.add(new T.AmbientLight('#ffffff', 0.12));
  const key = new T.DirectionalLight('#fff1de', 2.3); key.position.set(-5, 8, 6); hero.scene.add(key);
  const rim = new T.DirectionalLight('#ffb060', 3.4); rim.position.set(5, 6, -6); hero.scene.add(rim);
  const fill = new T.DirectionalLight('#ff9a50', 0.9); fill.position.set(-6, 1, -4); hero.scene.add(fill);
  const { mesh: seedMesh, seeds } = buildSeeds(reduce ? 0 : (innerWidth < 860 ? 40 : 64));
  rig.add(seedMesh);

  /* ---------- scroll: botella blanca ---------- */
  wstage.scene.environment = studio(wstage.renderer);
  const [s1, s2, s3, capImg] = await Promise.all(['funda-agr3', 'funda-lcr7', 'funda-lcr31', 'tapon-pv'].map(n => loadImage(`img/${n}.webp`)));
  const white = buildWhite(wstage.renderer, { sleeves: [s1, s2, s3], cap: capImg });
  wstage.scene.add(white.group, white.floorGlow);
  wstage.scene.add(contactShadow(2.4, 0.55));
  wstage.scene.add(new T.AmbientLight('#ffffff', 0.1));
  const k2 = new T.DirectionalLight('#fff6ea', 2.4); k2.position.set(-5, 6, 4); wstage.scene.add(k2);
  const r2 = new T.DirectionalLight('#ffd7a8', 2.2); r2.position.set(5, 5, -5); wstage.scene.add(r2);

  [hero, wstage].forEach(s => { s.resize(); new ResizeObserver(s.resize).observe(s.canvas); });
  bg.resize(); new ResizeObserver(bg.resize).observe(bgCanvas);
  new ResizeObserver(measureAnchors).observe(document.body);
  ready(true);

  /* ---------- interacción en la portada ---------- */
  const hint = document.getElementById('hero-hint');
  let rotY = 0, velY = 0, tiltX = 0, dragging = false, lastX = 0, lastY = 0, moved = 0, lastInteract = -10, hop = 0;
  heroCanvas.addEventListener('pointerdown', e => {
    dragging = true; moved = 0; lastX = e.clientX; lastY = e.clientY;
    heroCanvas.setPointerCapture(e.pointerId); root.classList.add('is-grabbing');
  });
  heroCanvas.addEventListener('pointermove', e => {
    if (!dragging) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY; lastX = e.clientX; lastY = e.clientY;
    moved += Math.abs(dx) + Math.abs(dy);
    velY = dx * 0.012; rotY += velY; tiltX = clamp(tiltX + dy * 0.003, -0.25, 0.25);
    lastInteract = clock;
    if (moved > 12 && hint) hint.classList.add('is-gone');
  });
  const release = () => {
    if (!dragging) return; dragging = false; root.classList.remove('is-grabbing');
    if (moved < 8) burst();
  };
  heroCanvas.addEventListener('pointerup', release);
  heroCanvas.addEventListener('pointercancel', release);
  heroCanvas.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') { velY = -0.12; lastInteract = clock; }
    if (e.key === 'ArrowRight') { velY = 0.12; lastInteract = clock; }
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); burst(); }
  });
  function burst() {
    hop = 1; lastInteract = clock; cil.stir();
    if (hint) hint.classList.add('is-gone');
    seeds.forEach(s => {
      const d = s.p.clone().sub(new T.Vector3(0, 2.6, 0)).normalize();
      s.v.copy(d.multiplyScalar(3 + Math.random() * 4)).add(new T.Vector3(0, 2 + Math.random() * 2, 0));
    });
  }

  // puntos de interés que siguen a la botella
  const hotspots = [...document.querySelectorAll('.hotspot')].map(el => ({
    el, ang: +el.dataset.ang, y: +el.dataset.y, r: +(el.dataset.r || 1.03)
  }));
  let hoverHot = false;
  const anyOpen = () => hotspots.some(h => h.el.classList.contains('is-open'));
  hotspots.forEach(h => {
    const btn = h.el.querySelector('button');
    h.el.addEventListener('pointerenter', () => { hoverHot = true; });
    h.el.addEventListener('pointerleave', () => { hoverHot = false; });
    btn.addEventListener('click', ev => {
      ev.stopPropagation();
      const open = !h.el.classList.contains('is-open');
      hotspots.forEach(o => { o.el.classList.remove('is-open'); o.el.querySelector('button').setAttribute('aria-expanded', 'false'); });
      h.el.classList.toggle('is-open', open); btn.setAttribute('aria-expanded', open);
      if (open) { lastInteract = clock; velY = 0; }
    });
  });
  document.addEventListener('click', e => { if (!e.target.closest('.hotspot')) hotspots.forEach(o => o.el.classList.remove('is-open')); });

  /* ---------- entrada tras la animación inicial ---------- */
  let clock = 0, last = performance.now(), lastBg = -1, firstBg = true;
  let entrance = reduce ? 1 : 0, entranceStart = null;
  const startEntrance = () => { if (entranceStart === null) entranceStart = clock; };
  if (window.__introDone || reduce) startEntrance(); else window.addEventListener('pv:intro-done', startEntrance);
  seeds.forEach(s => s.p.set(0, 2.5, 0));

  /* ---------- scroll ---------- */
  const stage = document.getElementById('scrolly');
  const bigNum = document.getElementById('scrolly-num');
  const dots = [...document.querySelectorAll('.scrolly__dots li')];
  const steps = [...document.querySelectorAll('.step')];
  const NUMS = ['3', '7', '31'];
  let shown = -1;

  const visible = new Map();
  const vis = new IntersectionObserver(es => es.forEach(e => visible.set(e.target, e.isIntersecting)));
  vis.observe(heroCanvas); vis.observe(scrollCanvas); windows.forEach(w => vis.observe(w));
  let mx = 0, my = 0, smx = 0, smy = 0;
  window.addEventListener('pointermove', e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  const m4 = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), v3 = new T.Vector3(), nrm = new T.Vector3(), camDir = new T.Vector3();
  const centre = new T.Vector3(0, 2.5, 0);

  // control de calidad: mide el ritmo real de la página y baja o sube la resolución del fondo
  let perfT = 0, perfN = 0, perfCalm = 0;
  function tunePerf(rawDt, bgOn) {
    if (!bgOn || document.hidden || rawDt > 0.25) return;
    perfT += rawDt; perfN++;
    if (perfT < 1.2) return;
    const avg = perfT / perfN; perfT = 0; perfN = 0;
    let r = bg.ratio;
    if (avg > 0.026) { r = Math.max(0.6, r * 0.82); perfCalm = 0; }
    else if (avg < 0.019 && ++perfCalm >= 4) { r = Math.min(bg.maxRatio, r * 1.12); perfCalm = 0; }
    if (Math.abs(r - bg.ratio) > 0.01) { bg.ratio = r; bg.renderer.setPixelRatio(r); bg.resize(); }
  }

  function frame(now) {
    const raw = (now - last) / 1000;
    const dt = Math.min(raw, 0.05); last = now; clock += dt;
    smx += (mx - smx) * 0.05; smy += (my - smy) * 0.05;

    // fondo: a 30 imágenes por segundo, solo si se ve por alguna sección ventana
    const bgOn = windows.some(w => visible.get(w));
    tunePerf(raw, bgOn);
    if (bgOn && (clock - lastBg > 1 / 30 || firstBg)) {
      const bdt = firstBg ? 1 : clock - lastBg; lastBg = clock;
      shotForScroll();
      const k = firstBg || reduce ? 1 : 1 - Math.exp(-bdt * 3.2);
      firstBg = false;
      camP.lerp(wantP, k); camT.lerp(wantT, k);
      if (!reduce) dist.update(clock, bdt);
      bg.camera.position.set(camP.x + (reduce ? 0 : smx * 0.7), camP.y - (reduce ? 0 : smy * 0.3), camP.z);
      bg.camera.lookAt(camT.x + (reduce ? 0 : smx * 0.25), camT.y, camT.z);
      bg.renderer.render(bg.scene, bg.camera);
    }

    if (visible.get(heroCanvas)) {
      // entrada: la botella sube girando desde abajo
      if (entranceStart !== null && entrance < 1) entrance = clamp((clock - entranceStart) / 2.2, 0, 1);
      const e = easeOut(entrance);
      if (!dragging) {
        velY *= (hoverHot || anyOpen()) ? 0.8 : 0.94;
        const idle = clock - lastInteract > 3 && !hoverHot && !anyOpen();
        rotY += velY;
        if (idle) {   // en reposo vuelve suavemente al frente y se balancea
          const target = Math.round(rotY / (2 * Math.PI)) * 2 * Math.PI + (reduce ? 0.1 : Math.sin(clock * 0.3) * 0.45);
          rotY += (target - rotY) * Math.min(1, dt * 1.2);
        }
        tiltX *= 0.95;
      }
      hop = Math.max(0, hop - dt * 1.6);
      pivot.rotation.y = rotY + (1 - e) * Math.PI * 3 + smx * 0.15;
      pivot.rotation.x = tiltX + smy * 0.04;
      pivot.position.y = -6 * (1 - e) + (reduce ? 0 : Math.sin(clock * 1.1) * 0.04) + Math.sin(hop * Math.PI) * 0.35;
      pivot.scale.setScalar(0.85 + 0.15 * e);
      if (!reduce) cil.update(clock, { rx: pivot.rotation.x, ry: pivot.rotation.y, spin: dragging ? velY : velY * 0.6, hop });

      // semillas
      for (let i = 0; i < seeds.length; i++) {
        const s = seeds[i];
        const home = v3.copy(s.home);
        home.y += Math.sin(clock * 0.5 + s.phase) * 0.25;
        const a = clock * 0.06 + s.phase * 0.1;
        const ca = Math.cos(a), sa = Math.sin(a);
        const hx = home.x * ca - home.z * sa, hz = home.x * sa + home.z * ca;
        home.x = hx; home.z = hz;
        if (e < 1) home.lerp(centre, 1 - e);
        s.v.x += (home.x - s.p.x) * 2.2 * dt; s.v.y += (home.y - s.p.y) * 2.2 * dt; s.v.z += (home.z - s.p.z) * 2.2 * dt;
        s.v.multiplyScalar(1 - 2.4 * dt);
        s.p.addScaledVector(s.v, dt);
        s.spin.x += dt * 0.6; s.spin.y += dt * 0.4;
        q.setFromEuler(s.spin); sc.setScalar(s.size * (0.2 + 0.8 * e));
        m4.compose(s.p, q, sc); seedMesh.setMatrixAt(i, m4);
      }
      seedMesh.instanceMatrix.needsUpdate = true;
      hero.renderer.render(hero.scene, hero.camera);

      // posición de los puntos de interés
      hero.camera.getWorldDirection(camDir);
      hotspots.forEach(h => {
        v3.set(Math.sin(h.ang) * h.r, h.y, Math.cos(h.ang) * h.r);
        nrm.set(Math.sin(h.ang), 0, Math.cos(h.ang));
        cil.group.localToWorld(v3); nrm.applyQuaternion(pivot.quaternion);
        const facing = -nrm.dot(camDir);
        v3.project(hero.camera);
        h.el.style.transform = `translate(${(v3.x * 0.5 + 0.5) * hero.w}px, ${(-v3.y * 0.5 + 0.5) * hero.h}px)`;
        const show = facing > 0.35 && e > 0.98;
        h.el.classList.toggle('is-visible', show);
        if (!show) h.el.classList.remove('is-open');
      });
    }

    if (visible.get(scrollCanvas)) {
      const r = stage.getBoundingClientRect();
      const p = clamp(-r.top / (r.height - innerHeight), 0, 1);
      const s = clamp(p * 3 - 0.5, -0.5, 2.5), k = clamp(Math.round(s), 0, 2), d = s - k;
      const theta = 2 * Math.PI * k + Math.PI * Math.sign(d) * Math.pow(Math.abs(d) * 2, 2.6);
      white.group.rotation.y = theta + smx * 0.25;
      white.group.rotation.x = smy * 0.04;
      white.group.position.y = reduce ? 0 : Math.sin(clock * 0.9) * 0.04;
      if (!reduce) white.update(dt, clock);
      white.setLabel(k);
      if (d > 0 && k < 2) white.setLiquid(k, k + 1, smooth(0.25, 0.5, d));
      else if (d < 0 && k > 0) white.setLiquid(k - 1, k, smooth(-0.5, -0.25, d));
      else white.setLiquid(k, k, 0);
      if (k !== shown) {
        shown = k;
        bigNum.classList.remove('is-swap'); void bigNum.offsetWidth; bigNum.classList.add('is-swap');
        bigNum.textContent = NUMS[k];
        dots.forEach((el, i) => el.classList.toggle('is-on', i === k));
        steps.forEach((el, i) => el.classList.toggle('is-active', i === k));
      }
      wstage.renderer.render(wstage.scene, wstage.camera);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

init().catch(e => { console.warn(e); if (!window.__pv3dReady) ready(false); });
