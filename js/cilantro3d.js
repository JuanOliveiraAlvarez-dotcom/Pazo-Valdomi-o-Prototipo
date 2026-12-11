/*
  Botella de Licor Cilantro, medida sobre la fotografía del producto.
  Unidad: radio del cuerpo en las aristas = 1. Altura total ≈ 5,26.
  - Cuerpo prismático de 20 caras ligeramente cóncavas, vidrio ámbar.
  - Hombro cónico liso, cuello corto, anillo ancho redondeado, cuello alto y tapón de rosca de aluminio dorado.
  - Etiqueta de papel que rodea casi toda la botella (ver cilantroLabel).
*/
import * as T from 'three';
import { rng, tracked, fitText, capFont, texFrom, liquidMaterial, surfaceUniforms, SURF_GLSL, ADD_LIGHT } from './util3d.js';

export const N = 20;                       // caras del cuerpo
const FA = Math.PI * 2 / N;                // ángulo de cada cara
export const LBL = { y0: 2.31, y1: 3.62, r: 1.012 };
const SANS = '"Jost", system-ui, sans-serif';
const COND = '"Oswald", "Arial Narrow", sans-serif';
const SLAB = '"Rokkitt", "Rockwell", serif';
const HAND = '"Homemade Apple", cursive';
const MONO = '"Cutive Mono", "Courier New", monospace';
const INK = '#2e2b27';

/* ---------- geometría facetada ---------- */
// Radio en el ángulo phi de un prisma de N caras cóncavas (aristas a radio 1, centro de cara al frente)
function facet(phi, concave) {
  const local = phi - Math.round(phi / FA) * FA;
  const flat = Math.cos(FA / 2) / Math.cos(local);
  const t = local / (FA / 2);
  return flat - concave * (1 - t * t);
}
// rings: [y, escala, peso de facetado 0..1]; cierra con un disco en yBottom y opcionalmente arriba
function facetedShell(rings, { concave = 0.016, sub = 8, bottomY = null, topY = null } = {}) {
  const M = N * sub, start = Math.PI + FA / 2;      // costura en una arista trasera
  const pos = [], uv = [], idx = [];
  const ring = (y, s, f) => {
    for (let j = 0; j <= M; j++) {
      const phi = start + j / M * Math.PI * 2;
      const r = s * (f * facet(phi, concave) + (1 - f) * 0.985);
      pos.push(Math.sin(phi) * r, y, Math.cos(phi) * r); uv.push(j / M, y / 5.3);
    }
  };
  rings.forEach(([y, s, f]) => ring(y, s, f));
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = a + M + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const cap = (y, rowStart, flip) => {
    const c = pos.length / 3; pos.push(0, y, 0); uv.push(0.5, y / 5.3);
    for (let j = 0; j < M; j++) flip ? idx.push(c, rowStart + j + 1, rowStart + j) : idx.push(c, rowStart + j, rowStart + j + 1);
  };
  if (bottomY !== null) cap(bottomY, 0, true);
  if (topY !== null) cap(topY, (rings.length - 1) * (M + 1), false);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}
const smoothLathe = (pts, n, seg) => new T.LatheGeometry(
  new T.SplineCurve(pts.map(([r, y]) => new T.Vector2(r, y))).getPoints(n), seg);

/* ---------- etiqueta ---------- */
const chord = 2 * LBL.r * Math.sin(FA / 2);
const FRONT = 11, BACK = 9;
const WRAP_FRONT = 0.6;                     // posición (0..1) del frente en la etiqueta desplegada                 // caras que cubre cada parte de la etiqueta

function paper(k, W, H, rnd) {
  k.fillStyle = '#ebe5d5'; k.fillRect(0, 0, W, H);
  for (let i = 0; i < W * H / 260; i++) {        // fibras
    const x = rnd() * W, y = rnd() * H, l = 3 + rnd() * 14, a = rnd() * Math.PI;
    k.strokeStyle = `rgba(${120 + rnd() * 50},${100 + rnd() * 40},${70 + rnd() * 30},${0.04 + rnd() * 0.07})`;
    k.lineWidth = 0.6 + rnd() * 1.2; k.beginPath(); k.moveTo(x, y); k.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); k.stroke();
  }
  for (let i = 0; i < 10; i++) {                   // manchas de envejecido
    const x = rnd() * W, y = rnd() * H, r = 80 + rnd() * 260;
    const g = k.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(160,120,60,.06)'); g.addColorStop(1, 'rgba(160,120,60,0)');
    k.fillStyle = g; k.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  const e = k.createLinearGradient(0, 0, 0, H);    // bordes algo más oscuros
  e.addColorStop(0, 'rgba(110,85,50,.16)'); e.addColorStop(0.04, 'rgba(110,85,50,0)');
  e.addColorStop(0.96, 'rgba(110,85,50,0)'); e.addColorStop(1, 'rgba(110,85,50,.16)');
  k.fillStyle = e; k.fillRect(0, 0, W, H);
}

// Fotografía antigua de una mata de hierbas, en sepia (panel izquierdo de la etiqueta)
function engraving(k, x0, x1, H, rnd) {
  const w = x1 - x0;
  k.save(); k.beginPath();
  k.moveTo(x1, 0); k.lineTo(x0 + 18, 0);
  for (let y = 0; y <= H; y += 24) k.lineTo(x0 + rnd() * 26, y);   // borde rasgado
  k.lineTo(x1, H); k.closePath(); k.clip();
  const g = k.createLinearGradient(x0, 0, x1, H);
  g.addColorStop(0, '#efe9dc'); g.addColorStop(0.35, '#b8ab94'); g.addColorStop(1, '#6e6150');
  k.fillStyle = g; k.fillRect(x0, 0, w, H);
  const blob = (cx, cy, sx, sy, n, dark) => {
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, d = Math.pow(rnd(), 0.7);
      const x = cx + Math.cos(a) * sx * d, y = cy + Math.sin(a) * sy * d;
      k.fillStyle = `rgba(${26 + rnd() * 20},${22 + rnd() * 14},${16 + rnd() * 10},${Math.min(1, (0.12 + rnd() * 0.4) * dark)})`;
      k.beginPath(); k.ellipse(x, y, 3 + rnd() * 16, 2 + rnd() * 11, rnd() * 3, 0, Math.PI * 2); k.fill();
    }
  };
  blob(x0 + w * 0.75, H * 0.1, w * 0.3, H * 0.1, 900, 1.5);
  blob(x0 + w * 0.6, H * 0.4, w * 0.42, H * 0.22, 3000, 1.4);
  blob(x0 + w * 0.72, H * 0.62, w * 0.32, H * 0.14, 1400, 1.2);
  blob(x0 + w * 0.5, H * 0.9, w * 0.55, H * 0.1, 900, 1);
  for (let i = 0; i < 260; i++) {   // luces del grano de la foto
    k.fillStyle = `rgba(240,232,215,${rnd() * 0.5})`; k.fillRect(x0 + rnd() * w, rnd() * H, 2 + rnd() * 5, 2 + rnd() * 5);
  }
  k.strokeStyle = 'rgba(40,33,25,.55)';            // troncos
  [[0.22, 0.95, 0.5], [0.3, 0.98, 0.62], [0.1, 1, 0.35]].forEach(([fx, fy, top]) => {
    k.lineWidth = 3 + rnd() * 5; k.beginPath(); k.moveTo(x0 + w * fx, H * fy);
    for (let y = fy; y > top; y -= 0.05) k.lineTo(x0 + w * fx + (rnd() - 0.5) * 10, H * y);
    k.stroke();
  });
  const v = k.createRadialGradient(x0 + w / 2, H / 2, H * 0.2, x0 + w / 2, H / 2, H * 0.75);
  v.addColorStop(0, 'rgba(60,45,30,0)'); v.addColorStop(1, 'rgba(60,45,30,.35)');
  k.fillStyle = v; k.fillRect(x0, 0, w, H);
  k.restore();
}

function stampDraw(k, cx, cy, R, logo) {
  const red = '#c4523f';
  k.save(); k.globalAlpha = 0.82; k.globalCompositeOperation = 'multiply';
  k.strokeStyle = red; k.fillStyle = red;
  k.lineWidth = R * 0.03; k.beginPath(); k.arc(cx, cy, R, 0, Math.PI * 2); k.stroke();
  k.lineWidth = R * 0.012; k.beginPath(); k.arc(cx, cy, R * 0.94, 0, Math.PI * 2); k.stroke();
  k.beginPath(); k.arc(cx, cy, R * 0.66, 0, Math.PI * 2); k.stroke();
  k.font = `600 ${Math.round(R * 0.17)}px ${SANS}`; k.textBaseline = 'middle';
  const ring = 'PAZO DE VALDOMIÑO · GOIÁN · ';
  [...ring].forEach((ch, i) => {
    const a = -Math.PI * 0.75 + i / ring.length * Math.PI * 2;
    k.save(); k.translate(cx + Math.cos(a) * R * 0.8, cy + Math.sin(a) * R * 0.8); k.rotate(a + Math.PI / 2);
    k.fillText(ch, -k.measureText(ch).width / 2, 0); k.restore();
  });
  if (logo) {   // solo la flor del logotipo, teñida de rojo
    const s = 512, o = document.createElement('canvas'); o.width = o.height = s;
    const ok = o.getContext('2d');
    const sh = logo.height * 0.7;                       // parte superior: la flor
    ok.drawImage(logo, 0, 0, logo.width, sh, (s - s * logo.width / sh) / 2, 0, s * logo.width / sh, s);
    ok.globalCompositeOperation = 'source-in'; ok.fillStyle = red; ok.fillRect(0, 0, s, s);
    const d = R * 1.12; k.drawImage(o, cx - d / 2, cy - d / 2, d, d);
  }
  k.restore();
}

function wear(k, W, H, rnd, amount) {   // tinta gastada de imprenta
  k.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < W * H / amount; i++) { k.fillStyle = `rgba(0,0,0,${0.15 + rnd() * 0.45})`; k.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 3, 1 + rnd() * 2); }
  k.globalCompositeOperation = 'source-over';
}

// Tramo de la etiqueta cubierto por la fotografía real desenrollada (img/etiqueta-cilantro.webp, ver INFORME)
const PHOTO = { s0: -1.5, s1: 1.3 };

export function cilantroLabel(renderer, logo, photo) {
  const W = 4096, FW = FRONT * chord, U = W / FW, LH = LBL.y1 - LBL.y0, H = Math.round(LH * U);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const k = c.getContext('2d');
  const rnd = rng(1877);
  const X = s => W / 2 + s * U, Y = f => f * H;
  const hl = (f, a, b, w) => { k.lineWidth = w; k.beginPath(); k.moveTo(X(a), Y(f)); k.lineTo(X(b), Y(f)); k.stroke(); };
  const vl = (s, a, b, w) => { k.lineWidth = w; k.beginPath(); k.moveTo(X(s), Y(a)); k.lineTo(X(s), Y(b)); k.stroke(); };
  const L = -0.9, R = 0.9, END = FW / 2 + 0.05;           // bloque principal y final de la parte frontal

  // la tinta se dibuja primero sobre transparente y el papel se pone debajo al final
  engraving(k, X(-1.5), X(L), H, rnd);
  // fondo ondulado (guilloché) de la fila inferior
  k.strokeStyle = 'rgba(70,64,56,.28)'; k.lineWidth = 1.6;
  for (let y = Y(0.785); y < Y(0.98); y += 11) {
    k.beginPath();
    for (let x = X(L); x <= X(END); x += 8) k.lineTo(x, y + Math.sin(x / 34) * 3.5 + Math.sin(x / 9 + y) * 0.6);
    k.stroke();
  }
  // filetes
  k.strokeStyle = INK;
  hl(0.012, L, END, 3); hl(0.345, L, R, 4); hl(0.468, L, END, 7); hl(0.657, L, END, 4); hl(0.77, L, END, 4); hl(0.985, L, END, 3);
  vl(L, 0.012, 0.985, 5);
  vl(R, 0.012, 0.468, 4); vl(R, 0.657, 0.77, 4);
  vl(1.24, 0.012, 0.468, 3); vl(1.24, 0.657, 0.77, 3);
  [-0.6066, -0.1278, -0.0414, 0.3834].forEach(s => vl(s, 0.77, 0.985, 4));

  k.fillStyle = INK; k.textBaseline = 'alphabetic'; k.textAlign = 'left';
  // CILANTRO
  k.font = capFont(k, 800, SLAB, 0.245 * H, 'C');
  fitText(k, 'CILANTRO', X(-0.007), Y(0.30), (0.82 + 0.834) * U, H * 0.006);
  // LICOR DE HERBAS
  k.font = capFont(k, 600, SANS, 0.057 * H);
  fitText(k, 'LICOR DE HERBAS', X(-0.002), Y(0.435), (0.786 + 0.79) * U, H * 0.03);
  // texto manuscrito en gallego
  k.fillStyle = '#2b2a30';
  k.font = `400 ${Math.round(0.046 * H)}px ${HAND}`;
  fitText(k, 'A combinación das sementes de cilantro con outras herbas confírenlle', X((-0.8 + 1.62) / 2), Y(0.548), 2.42 * U);
  fitText(k, 'un sabor particular que o fan diferente a outros licores de herbas.', X((-0.8 + 1.5) / 2), Y(0.623), 2.3 * U);
  // ELABORACIÓN TRADICIONAL
  k.fillStyle = INK;
  k.font = capFont(k, 600, SANS, 0.047 * H);
  fitText(k, 'ELABORACIÓN TRADICIONAL', X(-0.01), Y(0.737), 1.6 * U, H * 0.018);
  k.font = capFont(k, 600, SANS, 0.017 * H);
  tracked(k, 'MACERACIÓN', X(0.94), Y(0.705), 4, 'left');
  tracked(k, 'ORUXO GALEGO', X(0.94), Y(0.742), 4, 'left');
  // fila inferior
  k.textAlign = 'center';
  k.font = capFont(k, 600, COND, 0.075 * H, '7');
  k.fillText('70cl', X(-0.753), Y(0.925), 0.25 * U);
  k.fillText('33%Vol', X(-0.367), Y(0.925), 0.42 * U);
  k.font = capFont(k, 600, COND, 0.095 * H, '1');
  k.fillText('1877', X(0.171), Y(0.93), 0.36 * U);
  k.save(); k.translate(X(-0.075), Y(0.878)); k.rotate(-Math.PI / 2);
  k.font = capFont(k, 600, SANS, 0.022 * H); fitText(k, 'DENDE', 0, 0, 0.17 * H, 3); k.restore();
  k.fillStyle = '#b4483a'; k.strokeStyle = '#b4483a'; k.lineWidth = 3;
  k.font = capFont(k, 400, MONO, 0.07 * H, '0');
  k.fillText('04823', X(0.64), Y(0.89), 0.34 * U); k.strokeText('04823', X(0.64), Y(0.89), 0.34 * U);
  k.fillStyle = INK;
  k.font = capFont(k, 600, SANS, 0.02 * H);
  k.textAlign = 'left'; tracked(k, 'BOTELLA Nº', X(0.64), Y(0.957), 3);
  tracked(k, 'MESTRE DESTILADOR', X(0.95), Y(0.957), 3, 'left');
  // firma
  k.save(); k.strokeStyle = 'rgba(55,66,104,.75)'; k.lineWidth = 3.2; k.lineCap = 'round';
  k.beginPath(); k.moveTo(X(0.7), Y(0.975));
  k.bezierCurveTo(X(0.9), Y(0.93), X(0.98), Y(0.86), X(1.02), Y(0.88));
  k.bezierCurveTo(X(1.06), Y(0.9), X(1.0), Y(0.95), X(1.08), Y(0.9));
  k.bezierCurveTo(X(1.16), Y(0.85), X(1.2), Y(0.83), X(1.36), Y(0.79));
  k.stroke(); k.restore();
  // panel ORIXE · GOIÁN y texto vertical
  k.save(); k.translate(X(0.965), Y(0.455)); k.rotate(-Math.PI / 2);
  k.font = capFont(k, 600, SANS, 0.016 * H); tracked(k, 'ORIXE', 0, 0, 5, 'left'); k.restore();
  vl(1.0, 0.33, 0.468, 2);
  k.save(); k.translate(X(1.115), Y(0.43)); k.rotate(-Math.PI / 2);
  k.font = capFont(k, 600, SANS, 0.075 * U, 'G'); fitText(k, 'GOIÁN', 0.18 * H, 0, 0.36 * H, 10); k.restore();
  k.font = capFont(k, 600, SANS, 0.014 * H);
  ['LICOR DE HERBAS · 70 cl · 33 % vol', 'PAZO DE VALDOMIÑO S.A.', 'GOIÁN · TOMIÑO · PONTEVEDRA'].forEach((t, i) => {
    k.save(); k.translate(X(1.3 + i * 0.06), Y(0.44)); k.rotate(-Math.PI / 2); tracked(k, t, 0, 0, 3, 'left'); k.restore();
  });

  wear(k, W, H, rnd, 300);
  stampDraw(k, X(-0.775), Y(0.58), 0.277 * U, logo);
  // con la foto real de la etiqueta, la recreación dibujada solo queda en los extremos que la foto no ve
  if (photo) k.clearRect(X(PHOTO.s0), 0, X(PHOTO.s1) - X(PHOTO.s0), H);
  // papel debajo de todo
  k.globalCompositeOperation = 'destination-over';
  const pc = document.createElement('canvas'); pc.width = W; pc.height = H; paper(pc.getContext('2d'), W, H, rng(7));
  k.drawImage(pc, 0, 0);
  k.globalCompositeOperation = 'source-over';
  if (photo) { k.imageSmoothingQuality = 'high'; k.drawImage(photo, X(PHOTO.s0), 0, X(PHOTO.s1) - X(PHOTO.s0), H); }
  return texFrom(c, renderer);
}

// Parte trasera de la etiqueta (se ve por transparencia y al girar la botella)
function backLabel(renderer) {
  const FW = BACK * chord, W = 2048, U = W / FW, H = Math.round((LBL.y1 - LBL.y0) * U);
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const k = c.getContext('2d'); const rnd = rng(36750);
  paper(k, W, H, rnd);
  k.strokeStyle = INK; k.fillStyle = INK;
  const hl = (f, a, b, w) => { k.lineWidth = w; k.beginPath(); k.moveTo(a * U, f * H); k.lineTo(b * U, f * H); k.stroke(); };
  hl(0.012, 0, 0.55, 2); hl(0.468, 0, 0.55, 5); hl(0.657, 0, 0.55, 3); hl(0.77, 0, 0.55, 3); hl(0.985, 0, 0.55, 2);
  k.strokeStyle = 'rgba(70,64,56,.25)'; k.lineWidth = 1.2;
  for (let y = 0.785 * H; y < 0.98 * H; y += 8) { k.beginPath(); for (let x = 0; x < 0.55 * U; x += 6) k.lineTo(x, y + Math.sin(x / 26) * 2.6); k.stroke(); }
  k.fillStyle = INK; k.textAlign = 'left';
  const x0 = 0.62 * U, x1 = (FW / 2 - 0.22) * U;
  k.font = capFont(k, 800, SLAB, 0.07 * H, 'C'); k.fillText('CILANTRO', x0, 0.16 * H);
  k.font = capFont(k, 600, SANS, 0.024 * H); tracked(k, 'LICOR DE HERBAS · RECEITA DE 1877', x0, 0.24 * H, 3, 'left');
  k.font = `italic 400 ${Math.round(0.045 * H)}px "Cormorant Garamond", serif`;
  const text = 'Licor elaborado en Goián macerando en augardente de oruxo herbas aromáticas e medicinais: cilantro, canela, anís e outras. Receita introducida en 1877 por D. Manuel Ozores e transmitida desde entón de xeración en xeración. Consérvese na neveira.';
  let line = '', y = 0.34 * H;
  text.split(' ').forEach(w => {
    if (k.measureText(line + w).width > x1 - x0) { k.fillText(line.trim(), x0, y); line = ''; y += 0.062 * H; }
    line += w + ' ';
  });
  k.fillText(line.trim(), x0, y);
  k.font = capFont(k, 600, SANS, 0.018 * H);
  tracked(k, 'ELABORADO E EMBOTELLADO POR PAZO DE VALDOMIÑO S.A.', x0, 0.86 * H, 2, 'left');
  tracked(k, 'RÚA CENTINELA 1 · 36750 GOIÁN · TOMIÑO · PONTEVEDRA', x0, 0.91 * H, 2, 'left');
  // mitad derecha (el otro extremo de la etiqueta): datos de consumo, código de barras y pictogramas
  {
    const xa = W / 2 + chord * U * 0.4 + 0.14 * U, xb = W - 0.12 * U, cw = xb - xa;
    k.strokeStyle = INK; k.lineWidth = 3; k.strokeRect(xa, 0.07 * H, cw, 0.86 * H);
    k.lineWidth = 1.5; k.strokeRect(xa + 10, 0.07 * H + 10, cw - 20, 0.86 * H - 20);
    k.fillStyle = INK; k.textAlign = 'left';
    k.font = capFont(k, 700, SANS, 0.03 * H);
    tracked(k, 'LICOR DE HERBAS', xa + 0.06 * U, 0.17 * H, 4, 'left');
    k.font = capFont(k, 600, SANS, 0.018 * H);
    tracked(k, 'PRODUCTO DE GALICIA · ESPAÑA', xa + 0.06 * U, 0.215 * H, 3, 'left');
    k.strokeStyle = 'rgba(46,43,39,.6)'; k.lineWidth = 1.2;
    k.beginPath(); k.moveTo(xa + 0.06 * U, 0.25 * H); k.lineTo(xb - 0.06 * U, 0.25 * H); k.stroke();
    k.font = `italic 400 ${Math.round(0.04 * H)}px "Cormorant Garamond", serif`;
    ['Serve frío, só ou con xeo.', 'Consérvese nun lugar fresco', 'e protexido da luz.'].forEach((t, i) => k.fillText(t, xa + 0.06 * U, (0.32 + i * 0.055) * H));
    // código de barras decorativo
    const bx = xa + 0.06 * U, by = 0.52 * H, bw = Math.min(cw * 0.55, 0.9 * U), bh = 0.24 * H;
    k.fillStyle = '#f3efe6'; k.fillRect(bx - 8, by - 8, bw + 16, bh + 16);
    k.fillStyle = '#1d1b18'; let x = bx;
    while (x < bx + bw) { const w = [2, 3, 5, 7][Math.floor(rnd() * 4)]; if (rnd() > 0.45) k.fillRect(x, by, w, bh * (x < bx + 8 || x > bx + bw - 12 ? 1.06 : 1)); x += w + [2, 3, 4][Math.floor(rnd() * 3)]; }
    // pictogramas: no beber embarazada y punto de reciclaje
    const icon = (cx, cy, r, draw) => { k.save(); k.translate(cx, cy); k.strokeStyle = INK; k.fillStyle = INK; k.lineWidth = r * 0.12; draw(r); k.restore(); };
    const ix = bx + bw + 0.16 * U, iy = by + bh * 0.3, ir = 0.06 * H;
    icon(ix, iy, ir, r => {
      k.beginPath(); k.arc(0, 0, r, 0, Math.PI * 2); k.stroke();
      k.beginPath(); k.arc(0.05 * r, -0.52 * r, 0.16 * r, 0, Math.PI * 2); k.fill();
      k.beginPath(); k.moveTo(-0.05 * r, -0.3 * r); k.quadraticCurveTo(0.5 * r, 0.05 * r, 0.05 * r, 0.35 * r); k.lineTo(0.05 * r, 0.75 * r); k.lineTo(-0.2 * r, 0.75 * r); k.lineTo(-0.2 * r, -0.2 * r); k.closePath(); k.fill();
      k.beginPath(); k.moveTo(-0.72 * r, -0.72 * r); k.lineTo(0.72 * r, 0.72 * r); k.stroke();
    });
    icon(ix, iy + ir * 2.8, ir, r => {
      k.beginPath(); k.arc(0, 0, r, 0, Math.PI * 2); k.stroke();
      k.lineWidth = r * 0.22;
      k.beginPath(); k.arc(0, 0, r * 0.52, Math.PI * 0.6, Math.PI * 1.9); k.stroke();
      k.beginPath(); k.arc(0, 0, r * 0.52, Math.PI * 1.6, Math.PI * 2.9, false); k.stroke();
    });
    k.font = capFont(k, 600, COND, 0.05 * H, '7'); k.fillStyle = INK;
    k.fillText('70 cl', bx, 0.88 * H);
    k.font = capFont(k, 600, SANS, 0.016 * H);
    tracked(k, 'LOTE L-1877', bx + 0.42 * U, 0.875 * H, 3, 'left');
  }
  wear(k, W, H, rnd, 500);
  // hueco donde se juntan los extremos de la etiqueta
  const gap = chord * U * 0.8;
  k.clearRect(W / 2 - gap / 2, 0, gap, H);
  return texFrom(c, renderer);
}

/* ---------- tapón de rosca ---------- */
function capGeometryAndBump(renderer) {
  const pts = [new T.Vector2(0.316, 4.785), new T.Vector2(0.37, 4.788)];
  const y0 = 4.792, y1 = 5.232, n = 140;
  const kind = [];
  for (let i = 0; i <= n; i++) {
    const y = y0 + (y1 - y0) * i / n;
    let r = 0.372, kd = 0;
    if (y < 4.83) r = 0.376 + 0.004 * Math.sin((y - y0) / 0.038 * Math.PI);                 // cordón del precinto
    else if (y < 4.845) r = 0.366;                                                           // línea de corte
    else if (y < 5.11) { const t = (y - 4.845) / (5.11 - 4.845) * 11; r = 0.366 + 0.006 * Math.pow(Math.abs(Math.sin(t * Math.PI)), 0.5); }  // estrías finas
    else if (y < 5.122) r = 0.367;
    else { r = 0.374; kd = 1; }                                                             // banda moleteada
    pts.push(new T.Vector2(r, y)); kind.push(kd);
  }
  for (let i = 1; i <= 8; i++) { const a = i / 8 * Math.PI / 2; pts.push(new T.Vector2(0.354 + Math.cos(a) * 0.02, 5.232 + Math.sin(a) * 0.02)); kind.push(0); }
  pts.push(new T.Vector2(0, 5.254)); kind.push(0);
  const geo = new T.LatheGeometry(pts, 160);
  // relieve: estrías verticales finas solo en la banda superior
  const H = pts.length, Wc = 2048, c = document.createElement('canvas'); c.width = Wc; c.height = H;
  const k = c.getContext('2d'); k.fillStyle = '#808080'; k.fillRect(0, 0, Wc, H);
  const ridges = 180;
  kind.forEach((kd, i) => {
    if (!kd) return;
    const row = H - 1 - (i + 2);
    for (let x = 0; x < Wc; x++) { const v = 128 + 110 * Math.sin(x / Wc * ridges * Math.PI * 2); k.fillStyle = `rgb(${v},${v},${v})`; k.fillRect(x, row, 1, 1); }
  });
  const bump = new T.CanvasTexture(c); bump.colorSpace = T.NoColorSpace;
  return { geo, bump };
}

/* ---------- montaje ---------- */
export function buildCilantro(renderer, logo, photo, wrap) {
  const g = new T.Group();
  // vidrio ámbar: cuerpo, arista redondeada y hombro cónico
  const shellRings = [
    [0.0, 0.9, 1], [0.012, 0.95, 1], [0.035, 0.985, 1], [0.08, 1, 1], [1.0, 1, 1], [2.0, 1, 1], [3.0, 1, 1], [3.84, 1, 1],
    [3.88, 0.995, 0.95], [3.915, 0.978, 0.8], [3.945, 0.95, 0.55], [3.975, 0.905, 0.3], [4.01, 0.84, 0.12],
    [4.07, 0.72, 0], [4.13, 0.58, 0], [4.18, 0.45, 0], [4.205, 0.38, 0], [4.225, 0.35, 0], [4.25, 0.336, 0]
  ];
  // El vidrio son dos capas: un cuerpo ámbar oscuro semitransparente y una capa aditiva que solo suma
  // los reflejos (así los brillos quedan limpios y el vidrio no se vuelve lechoso)
  const shellGeo = facetedShell(shellRings, { bottomY: 0.03 });
  // vidrio verdoso casi incoloro: el ámbar lo pone el licor
  const tint = new T.MeshPhysicalMaterial({ color: '#1b2e22', roughness: 0.08, transparent: true, opacity: 0.36,
    envMapIntensity: 0.25, depthWrite: false });
  const shine = () => new T.MeshPhysicalMaterial({ color: '#000000', roughness: 0.025, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02,
    envMapIntensity: 0.8, transparent: true, ...ADD_LIGHT, depthWrite: false });
  const glass = new T.Mesh(shellGeo, tint); glass.renderOrder = 3; g.add(glass);
  const glassShine = new T.Mesh(shellGeo, shine()); glassShine.renderOrder = 5; g.add(glassShine);

  // LICOR: un volumen que se ve por dentro.
  //  - pared trasera (caras interiores) encendida por la luz de contra, vista a través de la delantera, más fina;
  //  - superficie libre con menisco, que se inclina, hace remolino y ondula al mover la botella;
  //  - cámara de aire en el hombro: por encima del nivel solo queda vidrio.
  const LB = 0.24;
  const LEVEL = 3.86;                         // nivel en reposo, donde el cuerpo empieza a cerrar hacia el hombro
  const LT = 4.12;
  const liqRings = [[LB, 0.93, 1], [LB + 0.04, 0.958, 1], [2.0, 0.958, 1], [3.84, 0.958, 1], [3.88, 0.95, 0.95], [3.915, 0.935, 0.8],
    [3.945, 0.908, 0.55], [3.975, 0.866, 0.3], [4.01, 0.8, 0.12], [4.07, 0.684, 0], [LT, 0.565, 0]];
  const surf = surfaceUniforms(LEVEL);
  const liqGeo = facetedShell(liqRings, { concave: 0.012, bottomY: LB });
  const liqBack = liquidMaterial({ core: '#ab3e17', edge: '#3a0f04', rim: '#000000', alphaCore: 0.97, alphaEdge: 0.97,
    y0: LB, y1: LEVEL, caustic: 0.55, lift: 0.45, facets: N, facetVar: 0.75, topGlow: 0.9, hi: '#ff9a4a', surface: surf, side: T.BackSide });
  const liqMat = liquidMaterial({ core: '#6a220b', edge: '#140401', rim: '#9a4a1c', alphaCore: 0.5, alphaEdge: 0.96,
    y0: LB, y1: LEVEL, caustic: 0.25, lift: 0.3, facets: N, facetVar: 0.8, topGlow: 1.1, hi: '#e0783a', surface: surf });
  const back = new T.Mesh(liqGeo, liqBack); back.renderOrder = 0.8; g.add(back);
  const liquid = new T.Mesh(liqGeo, liqMat); liquid.renderOrder = 1; g.add(liquid);

  // superficie: disco facetado (anillos radiales); el vértice se coloca en la altura de la superficie
  // y su radio se ajusta al perfil del vidrio a esa altura
  const surfGeo = (() => {
    const R = 14, M = N * 8, pos = [], idx = [];
    pos.push(0, 0, 0);
    for (let i = 1; i <= R; i++) for (let j = 0; j <= M; j++) pos.push(i / R, 0, j / M * Math.PI * 2);
    for (let j = 0; j < M; j++) idx.push(0, 1 + j, 2 + j);
    for (let i = 1; i < R; i++) for (let j = 0; j < M; j++) {
      const a = 1 + (i - 1) * (M + 1) + j, b = a + M + 1;
      idx.push(a, b, a + 1, a + 1, b, b + 1);
    }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gg.setIndex(idx);
    gg.boundingSphere = new T.Sphere(new T.Vector3(0, LEVEL, 0), 1.2);
    return gg;
  })();
  const surfMat = new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide,
    uniforms: { ...surf, uDeep: { value: new T.Color('#5a1c08') }, uGlow: { value: new T.Color('#ff9446') }, uSky: { value: new T.Color('#ffe2bf') } },
    vertexShader: /* glsl */`
      ${SURF_GLSL}
      uniform float uTime;
      varying vec3 vW; varying float vU; varying vec3 vUp;
      const float FA = ${(FA).toFixed(8)};
      float facetR(float phi) {
        float l = phi - floor(phi / FA + 0.5) * FA;
        float t = l / (FA * 0.5);
        return cos(FA * 0.5) / cos(l) - 0.012 * (1.0 - t * t);
      }
      // perfil del líquido (escala y peso del facetado) según la altura, como liqRings
      vec2 prof(float y) {
        if (y < 3.84) return vec2(0.958, 1.0);
        if (y < 3.88) return mix(vec2(0.958, 1.0), vec2(0.95, 0.95), (y - 3.84) / 0.04);
        if (y < 3.915) return mix(vec2(0.95, 0.95), vec2(0.935, 0.8), (y - 3.88) / 0.035);
        if (y < 3.945) return mix(vec2(0.935, 0.8), vec2(0.908, 0.55), (y - 3.915) / 0.03);
        if (y < 3.975) return mix(vec2(0.908, 0.55), vec2(0.866, 0.3), (y - 3.945) / 0.03);
        if (y < 4.01) return mix(vec2(0.866, 0.3), vec2(0.8, 0.12), (y - 3.975) / 0.035);
        return mix(vec2(0.8, 0.12), vec2(0.684, 0.0), clamp((y - 4.01) / 0.06, 0.0, 1.0));
      }
      void main() {
        float u = position.x, phi = position.z + ${(Math.PI + FA / 2).toFixed(8)};
        vec2 dir = vec2(sin(phi), cos(phi));
        float rf = facetR(phi);
        vec2 p0 = dir * u * 0.958 * rf;
        float y = surfH(p0, uTime);
        y = surfH(dir * u * prof(y).x * rf, uTime);
        vec2 pr = prof(y);
        float r = pr.x * (pr.y * rf + (1.0 - pr.y) * 0.985) * u * 0.996;
        vec3 p = vec3(dir.x * r, y, dir.y * r);
        vU = u; vUp = normalize(mat3(modelMatrix) * vec3(0.0, 1.0, 0.0));
        vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uDeep, uGlow, uSky;
      varying vec3 vW; varying float vU; varying vec3 vUp;
      void main() {
        vec3 N = normalize(cross(dFdx(vW), dFdy(vW)));
        vec3 V = normalize(cameraPosition - vW);
        if (dot(N, V) < 0.0) N = -N;
        float ndv = clamp(dot(N, V), 0.0, 1.0);
        float fres = 0.04 + 0.96 * pow(1.0 - ndv, 5.0);
        // ¿la cámara mira la superficie desde abajo (a través del licor)? entonces es un espejo: reflexión total
        vec3 up = normalize(vUp);
        float below = 1.0 - step(0.0, dot(cameraPosition - vW, up));
        vec3 fromAbove = mix(uDeep, uSky, fres * 0.9);
        vec3 fromBelow = mix(uGlow * 1.25, uSky, 0.25);
        vec3 col = mix(fromAbove, fromBelow, below);
        float men = smoothstep(0.86, 1.0, vU);                 // menisco: el licor sube por el vidrio y brilla
        col += uSky * men * 0.55;
        float a = mix(mix(0.72, 0.95, fres), 0.9, below) + men * 0.1;
        gl_FragColor = vec4(col, clamp(a, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
  const surface = new T.Mesh(surfGeo, surfMat); surface.renderOrder = 0.9; surface.frustumCulled = false; g.add(surface);

  // burbujas: aparecen al agitar o tocar la botella y suben hasta la superficie
  const BUB = 70, bubR = rng(11), bubs = [];
  const bubMesh = new T.InstancedMesh(new T.SphereGeometry(1, 10, 8), new T.MeshPhysicalMaterial({ color: '#000000', roughness: 0.02,
    clearcoat: 1, envMapIntensity: 2.2, transparent: true, ...ADD_LIGHT, depthWrite: false }), BUB);
  bubMesh.renderOrder = 0.95; bubMesh.frustumCulled = false; g.add(bubMesh);
  for (let i = 0; i < BUB; i++) bubs.push({ a: bubR() * Math.PI * 2, r: Math.sqrt(bubR()) * 0.82, y: 0, v: 0, s: 0, life: 0, w: bubR() * 6 });
  const bm = new T.Matrix4(), bq = new T.Quaternion(), bs = new T.Vector3(), bp = new T.Vector3();
  const zero = new T.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < BUB; i++) bubMesh.setMatrixAt(i, zero);
  let fizz = 0;
  const spawn = n => {
    for (const b of bubs) {
      if (n <= 0) break; if (b.life > 0) continue;
      b.a = bubR() * Math.PI * 2; b.r = Math.sqrt(bubR()) * 0.8; b.y = LB + 0.1 + bubR() * 0.9;
      b.v = 0.35 + bubR() * 0.6; b.s = 0.008 + bubR() * 0.02; b.life = 1; n--;
    }
  };

  // vaivén del licor: muelle amortiguado hacia la inclinación que mantiene la superficie horizontal
  const sl = { x: 0, z: 0, vx: 0, vz: 0, vortex: 0, amp: 0, lastSpin: 0 };
  function slosh(t, dt, { rx = 0, ry = 0, spin = 0, hop = 0 } = {}) {
    dt = Math.min(dt, 1 / 20);
    const k = Math.tan(rx);                                     // la superficie sigue horizontal aunque la botella se incline
    const tx = -k * Math.sin(ry), tz = k * Math.cos(ry);
    const w = 7.5, z = 0.11;
    sl.vx += ((tx - sl.x) * w * w - 2 * z * w * sl.vx) * dt; sl.vz += ((tz - sl.z) * w * w - 2 * z * w * sl.vz) * dt;
    sl.x += sl.vx * dt; sl.z += sl.vz * dt;
    const m = Math.hypot(sl.x, sl.z), lim = 0.14;
    const cx = m > lim ? sl.x * lim / m : sl.x, cz = m > lim ? sl.z * lim / m : sl.z;
    // al girar, el licor se arrastra poco a poco y forma un remolino; al parar, se deshace
    const want = Math.min(0.07, spin * spin * 1.6);
    sl.vortex += (want - sl.vortex) * Math.min(1, dt * (want > sl.vortex ? 1.4 : 0.7));
    const kick = Math.abs(spin - sl.lastSpin) / Math.max(dt, 1e-3); sl.lastSpin = spin;
    sl.amp = Math.min(0.022, sl.amp * Math.exp(-dt * 1.6) + kick * 0.00012 + hop * dt * 0.05);
    if (kick > 3) fizz = Math.min(1, fizz + 0.1);
    surf.uSurfA.value.set(LEVEL, cx, cz, -sl.vortex);
    surf.uSurfB.value.x = sl.amp;
  }

  function stepBubbles(dt) {
    fizz = Math.max(0, fizz - dt * 0.35);
    if (fizz > 0) spawn(Math.ceil(fizz * 60 * dt + (Math.random() < fizz ? 1 : 0)));
    for (let i = 0; i < BUB; i++) {
      const b = bubs[i];
      if (b.life <= 0) { bubMesh.setMatrixAt(i, zero); continue; }
      b.y += b.v * dt; b.a += dt * 0.4;
      const top = LEVEL - 0.04 + surf.uSurfA.value.y * Math.sin(b.a) * b.r;
      if (b.y > top) { b.life = 0; bubMesh.setMatrixAt(i, zero); continue; }
      const fade = Math.min(1, (top - b.y) / 0.08);
      bp.set(Math.sin(b.a) * b.r + Math.sin(b.y * 9 + b.w) * 0.015, b.y, Math.cos(b.a) * b.r);
      bs.setScalar(b.s * fade); bm.compose(bp, bq, bs); bubMesh.setMatrixAt(i, bm);
    }
    bubMesh.instanceMatrix.needsUpdate = true;
  }

  // fondo de vidrio grueso y verdoso; las caras refractan el picado del fondo en forma de corona
  const baseGeo = (() => {
    const M = N * 8, pos = [], idx = [], start = Math.PI + FA / 2;
    const rows = [[0.035, 0.965], [LB - 0.02, 0.965]];
    for (let j = 0; j <= M; j++) {
      const phi = start + j / M * Math.PI * 2, r = facet(phi, 0.012) * 0.965;
      const loc = (phi - Math.round(phi / FA) * FA) / (FA / 2);
      const crown = LB - 0.02 - 0.07 * (1 - Math.abs(loc));             // picos en las aristas, valles en el centro de cada cara
      pos.push(Math.sin(phi) * r, 0.035, Math.cos(phi) * r, Math.sin(phi) * r, crown, Math.cos(phi) * r);
    }
    for (let j = 0; j < M; j++) { const a = j * 2, b = a + 2; idx.push(a, b, a + 1, a + 1, b, b + 1); }
    const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); gg.setIndex(idx); gg.computeVertexNormals();
    return gg;
  })();
  const baseMat = new T.MeshPhysicalMaterial({ color: '#4b5a3a', roughness: 0.15, transparent: true, opacity: 0.55,
    envMapIntensity: 0.9, depthWrite: false, side: T.DoubleSide });
  const base = new T.Mesh(baseGeo, baseMat); base.renderOrder = 2; g.add(base);

  // cuello, anillo y cuello alto (vidrio ámbar vacío)
  const neckMat = new T.MeshPhysicalMaterial({ color: '#6f9a86', emissive: '#14241c', roughness: 0.05, transparent: true, opacity: 0.42,
    envMapIntensity: 0.9, depthWrite: false });
  const neckGeo = smoothLathe([
    [0.336, 4.25], [0.328, 4.3], [0.326, 4.4], [0.33, 4.48], [0.37, 4.505], [0.43, 4.525], [0.472, 4.555], [0.487, 4.59],
    [0.482, 4.63], [0.458, 4.658], [0.405, 4.673], [0.345, 4.68], [0.322, 4.7], [0.318, 4.75], [0.318, 4.8]
  ], 90, 96);
  const neck = new T.Mesh(neckGeo, neckMat); neck.renderOrder = 4; g.add(neck);
  const neckShine = new T.Mesh(neckGeo, shine()); neckShine.renderOrder = 6; g.add(neckShine);

  // tapón
  const { geo: capGeo, bump } = capGeometryAndBump(renderer);
  g.add(new T.Mesh(capGeo, new T.MeshPhysicalMaterial({
    color: '#c27446', metalness: 1, roughness: 0.36, bumpMap: bump, bumpScale: 1.1, clearcoat: 0.25, clearcoatRoughness: 0.3, envMapIntensity: 1.15
  })));

  // etiqueta: parte frontal (11 caras) y trasera (9 caras), siguiendo las caras del vidrio
  const lblH = LBL.y1 - LBL.y0;
  const paperBump = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const k = c.getContext('2d'); const r = rng(3);
    for (let i = 0; i < 9000; i++) { const v = 100 + r() * 60; k.fillStyle = `rgb(${v},${v},${v})`; k.fillRect(r() * 256, r() * 256, 2, 2); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(14, 5); t.colorSpace = T.NoColorSpace; return t;
  })();
  const lblMat = map => new T.MeshStandardMaterial({ map, roughness: 0.86, metalness: 0, bumpMap: paperBump, bumpScale: 0.4, envMapIntensity: 0.7, alphaTest: 0.5 });
  if (wrap) {
    // etiqueta actual («Elaboración artesanal»), desplegada: rodea toda la botella y el centro de la palabra CILANTRO
    // (u = 0,6 en la imagen) queda al frente; las aristas del cilindro coinciden con las del vidrio
    const tex = texFrom(wrap, renderer); tex.wrapS = T.RepeatWrapping;
    const half = N / 2 + 0.5;
    tex.offset.x = WRAP_FRONT - half / N;
    const m = new T.Mesh(new T.CylinderGeometry(LBL.r, LBL.r, lblH, N, 1, true, -half * FA, N * FA), lblMat(tex));
    m.position.y = (LBL.y0 + LBL.y1) / 2; m.renderOrder = 2; g.add(m);
  } else {
    const front = new T.Mesh(new T.CylinderGeometry(LBL.r, LBL.r, lblH, FRONT, 1, true, -FRONT / 2 * FA, FRONT * FA), lblMat(cilantroLabel(renderer, logo, photo)));
    const back = new T.Mesh(new T.CylinderGeometry(LBL.r, LBL.r, lblH, BACK, 1, true, FRONT / 2 * FA, BACK * FA), lblMat(backLabel(renderer)));
    [front, back].forEach(m => { m.position.y = (LBL.y0 + LBL.y1) / 2; m.renderOrder = 2; g.add(m); });
  }

  let lastT = null;
  return {
    group: g,
    // t: reloj; motion: rotación de la botella (rx, ry), velocidad de giro y salto, para mover el licor
    update(t, motion) {
      const dt = lastT === null ? 0 : t - lastT; lastT = t;
      surf.uTime.value = t;
      slosh(t, dt, motion); stepBubbles(dt);
    },
    stir(n = 1) { fizz = Math.min(1, fizz + 0.6 * n); sl.amp = Math.min(0.022, sl.amp + 0.012 * n); sl.vz += 0.5 * n; }
  };
}
