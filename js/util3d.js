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

/* ---------- líquido ----------
   Sombreado propio para un líquido dentro de vidrio, sin coste de refracción real:
   - el centro (camino largo a través del líquido, iluminado por detrás) brilla con el color "core";
   - los bordes se oscurecen hacia "edge" y tienen un filo de luz de contra ("rim");
   - franjas de cáusticas que se mueven despacio y un leve degradado vertical. */
export function liquidMaterial({ core, edge, rim, alphaCore = 0.9, alphaEdge = 0.97, y0 = 0, y1 = 1, caustic = 0.22, lift = 0.35 } = {}) {
  return new T.ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false,
    uniforms: {
      uCore: { value: new T.Color(core) }, uEdge: { value: new T.Color(edge) }, uRim: { value: new T.Color(rim) },
      uAlphaCore: { value: alphaCore }, uAlphaEdge: { value: alphaEdge },
      uY0: { value: y0 }, uY1: { value: y1 }, uTime: { value: 0 }, uCaustic: { value: caustic }, uLift: { value: lift },
      uLight: { value: new T.Vector3(-0.6, 0.5, 0.6).normalize() }
    },
    vertexShader: /* glsl */`
      varying vec3 vN; varying vec3 vW; varying float vY; varying vec3 vL;
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.0);
        vW = w.xyz; vY = position.y; vL = position;
        vN = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uCore, uEdge, uRim, uLight; uniform float uAlphaCore, uAlphaEdge, uY0, uY1, uTime, uCaustic, uLift;
      varying vec3 vN; varying vec3 vW; varying float vY; varying vec3 vL;
      void main() {
        vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
        float ndv = clamp(abs(dot(N, V)), 0.0, 1.0);
        float core = smoothstep(0.05, 0.95, ndv);
        core = core * core * (1.6 - 0.6 * core);
        float h = clamp((vY - uY0) / max(uY1 - uY0, 1e-3), 0.0, 1.0);
        vec3 col = mix(uEdge, uCore, core);
        col *= mix(1.0 - uLift, 1.0 + uLift * 0.6, h);                 // más luz arriba
        float side = dot(N, uLight) * 0.5 + 0.5;
        col *= mix(0.82, 1.12, side);
        // cáusticas: franjas finas que ondulan con el tiempo, en coordenadas del objeto
        float a = atan(vL.x, vL.z);
        float c1 = sin(a * 7.0 + vY * 2.4 + uTime * 0.55 + sin(vY * 5.0 - uTime * 0.7) * 1.3);
        float c2 = sin(a * 11.0 - vY * 3.1 - uTime * 0.4 + sin(a * 3.0 + uTime * 0.3) * 1.1);
        float caus = pow(max(c1 * c2, 0.0), 3.0);
        col += uCore * caus * uCaustic * (0.4 + core);
        // filo de luz de contra en los bordes
        float rim = pow(1.0 - ndv, 3.0);
        col += uRim * rim;
        float alpha = mix(uAlphaEdge, uAlphaCore, core) + rim * 0.25;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  });
}

/* Burbujas que suben despacio dentro de un líquido (cilindro de radio r entre y0 e y1) */
export function bubbles(count, { r = 0.5, y0 = 0.2, y1 = 1, size = 0.012, seed = 5 } = {}) {
  const geo = new T.SphereGeometry(1, 10, 8);
  const mat = new T.MeshPhysicalMaterial({ color: '#000000', roughness: 0.02, clearcoat: 1, envMapIntensity: 2.5,
    transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 1 });
  const mesh = new T.InstancedMesh(geo, mat, count); mesh.renderOrder = 2;
  const R = rng(seed), list = [], m = new T.Matrix4(), q = new T.Quaternion(), sc = new T.Vector3(), p = new T.Vector3();
  for (let i = 0; i < count; i++) {
    const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * r;
    list.push({ a, rr, y: y0 + R() * (y1 - y0), v: 0.04 + R() * 0.08, s: size * (0.5 + R()), w: R() * 6 });
  }
  return {
    mesh,
    update(dt, t) {
      list.forEach((b, i) => {
        b.y += b.v * dt; if (b.y > y1) { b.y = y0; }
        const fade = Math.min(1, (b.y - y0) / 0.08, (y1 - b.y) / 0.05);
        p.set(Math.cos(b.a) * b.rr + Math.sin(t * 1.7 + b.w) * 0.01, b.y, Math.sin(b.a) * b.rr);
        sc.setScalar(b.s * Math.max(fade, 0.001)); m.compose(p, q, sc); mesh.setMatrixAt(i, m);
      });
      mesh.instanceMatrix.needsUpdate = true;
    }
  };
}

/* Brillo de color que el líquido proyecta en el suelo (cáustica difusa) */
export function causticGlow(size) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const k = c.getContext('2d'); const g = k.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  k.fillStyle = g; k.fillRect(0, 0, 256, 256);
  const mat = new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false, blending: T.AdditiveBlending, color: '#000000' });
  const m = new T.Mesh(new T.PlaneGeometry(size, size * 0.6), mat);
  m.rotation.x = -Math.PI / 2; m.position.y = 0.004; m.renderOrder = 0;
  return m;
}
