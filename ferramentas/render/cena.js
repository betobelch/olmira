// Modelos 3D dos seis produtos da Olmira e das texturas, feitos por código (three.js)
// e renderizados com traçado de raios. Medidas em centímetros.
import * as THREE from 'three';
import { WebGLPathTracer } from 'three-gpu-pathtracer';

const V2 = THREE.Vector2, PI = Math.PI;
const cor = (c) => new THREE.Color(c);

// ---------- materiais ----------
const cobre = () => new THREE.MeshPhysicalMaterial({ color: cor('#d6a48d'), metalness: 1, roughness: 0.17 });
const cobreFosco = () => new THREE.MeshPhysicalMaterial({ color: cor('#cc987f'), metalness: 1, roughness: 0.34 });
const laca = (c, r = 0.32) => new THREE.MeshPhysicalMaterial({ color: cor(c), roughness: r, clearcoat: 0.55, clearcoatRoughness: 0.12 });
const vidro = (c, d, r = 0.02) => new THREE.MeshPhysicalMaterial({ color: '#ffffff', transmission: 1, roughness: r, ior: 1.47, attenuationColor: cor(c), attenuationDistance: d });
const pasta = (c = '#fbf1e8', r = 0.3) => new THREE.MeshPhysicalMaterial({ color: cor(c), roughness: r, clearcoat: 0.45, clearcoatRoughness: 0.18, side: THREE.DoubleSide });

// ---------- formas ----------
// Perfil com cantos arredondados: pontos [raio, altura, arredondamento].
function perfil(pts) {
  const s = [];
  pts.forEach(([x, y, r = 0], i) => {
    const p = new V2(x, y), a = pts[i - 1], b = pts[i + 1];
    if (!r || !a || !b) { s.push(p); return; }
    const da = new V2(a[0], a[1]).sub(p), db = new V2(b[0], b[1]).sub(p);
    const ra = Math.min(r, da.length() * 0.5), rb = Math.min(r, db.length() * 0.5);
    const p0 = p.clone().add(da.setLength(ra)), p1 = p.clone().add(db.setLength(rb));
    for (let k = 0; k <= 12; k++) { const t = k / 12; s.push(new V2((1 - t) ** 2 * p0.x + 2 * t * (1 - t) * p.x + t * t * p1.x, (1 - t) ** 2 * p0.y + 2 * t * (1 - t) * p.y + t * t * p1.y)); }
  });
  // pontos extras perto das quinas, para as faces retas não ganharem sombreado curvo
  const f = [];
  s.forEach((p, i) => { f.push(p); const n = s[i + 1]; if (n && p.distanceTo(n) > 0.3) { f.push(p.clone().lerp(n, 0.03), p.clone().lerp(n, 0.97)); } });
  return f;
}
const torno = (pts, mat, seg = 160) => new THREE.Mesh(new THREE.LatheGeometry(perfil(pts), seg), mat);
const cilindro = (r, y0, y1, a, mat) => torno([[0, y0], [r, y0, a], [r, y1, a], [0, y1]], mat);

// Rótulo impresso: textura com transparência numa faixa curva encostada no frasco.
function rotulo(r, y, larg, alt, desenha, { plano = false, z = 0 } = {}) {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 2048;
  const g = c.getContext('2d'); g.setTransform(2048 / larg, 0, 0, 2048 / alt, 0, 0);
  desenha(g, larg, alt);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.flipY = true;
  const mat = new THREE.MeshPhysicalMaterial({ map, transparent: true, roughness: 0.45, side: THREE.DoubleSide });
  let geo;
  if (plano) geo = new THREE.PlaneGeometry(larg, alt, 200, 200);
  else { const ang = larg / r; geo = new THREE.CylinderGeometry(r + 0.012, r + 0.012, alt, 200, 200, true, -ang / 2, ang); }
  // só ficam as células com tinta: área vazia sobre vidro apareceria como um retângulo
  const m = new THREE.Mesh(recortar(geo, g), mat); m.position.set(0, y, plano ? z : 0); return m;
}
function recortar(geo, g) {
  const px = g.getImageData(0, 0, 2048, 2048).data, uv = geo.attributes.uv, ix = geo.index.array, novo = [];
  const tinta = (u, v) => { const X = Math.round(u * 2047), Y = Math.round((1 - v) * 2047); for (let y = Y - 9; y <= Y + 9; y += 3) for (let x = X - 9; x <= X + 9; x += 3) if (px[(Math.max(0, Math.min(2047, y)) * 2048 + Math.max(0, Math.min(2047, x))) * 4 + 3] > 8) return true; return false; };
  for (let i = 0; i < ix.length; i += 3) { const u = (uv.getX(ix[i]) + uv.getX(ix[i + 1]) + uv.getX(ix[i + 2])) / 3, v = (uv.getY(ix[i]) + uv.getY(ix[i + 1]) + uv.getY(ix[i + 2])) / 3; if (tinta(u, v)) novo.push(ix[i], ix[i + 1], ix[i + 2]); }
  geo.setIndex(novo); return geo;
}
const TINTA = '#5a4036';
function texto(g, t, x, y, tam, { fonte = 'Jost', peso = 400, esp = 0, cor: c = TINTA } = {}) {
  g.font = `${peso} ${tam}px ${fonte}`; g.fillStyle = c; g.textAlign = 'left'; g.textBaseline = 'middle';
  const ls = [...t], w = ls.reduce((s, l) => s + g.measureText(l).width + esp, -esp);
  let px = x - w / 2; for (const l of ls) { g.fillText(l, px, y); px += g.measureText(l).width + esp; }
}
const impresso = (nome, tipo, vol, k = 1) => (g, w, h) => {
  texto(g, 'OLMIRA', w / 2, h * 0.2, 0.82 * k, { fonte: 'Cormorant', peso: 500, esp: 0.1 * k });
  g.fillStyle = '#b9785a'; g.fillRect(w / 2 - 0.02 * k, h * 0.38, 0.04 * k, h * 0.16);
  texto(g, nome.toUpperCase(), w / 2, h * 0.66, 0.3 * k, { esp: 0.13 * k });
  texto(g, tipo, w / 2, h * 0.79, 0.22 * k, { esp: 0.02 * k });
  texto(g, vol, w / 2, h * 0.92, 0.19 * k, { fonte: 'DMMono', esp: 0.03 * k });
};

// ---------- produtos ----------
function creme({ parte = 'fechado' } = {}) {
  const g = new THREE.Group();
  if (parte !== 'tampa') {
    g.add(torno([[0, 0], [3.55, 0, 0.55], [3.55, 4.3, 0.28], [2.95, 4.3, 0.1], [2.95, 0.85, 0.4], [0, 0.85]], vidro('#f3c6b0', 3.4, 0.04)));
    g.add(torno([[0, 0.8], [3.0, 0.8, 0.42], [3.0, 4.24, 0.02], [2.78, 4.24, 0.02], [2.78, 3.1], [0, 3.1]], laca('#fbeee5', 0.5)));
    g.add(torno([[2.55, 4.25], [2.92, 4.25, 0.04], [2.92, 5.0, 0.08], [2.68, 5.0, 0.08], [2.68, 4.0], [2.55, 4.0]], laca('#f9ebe1', 0.35)));
    g.add(rotulo(3.55, 2.55, 5.2, 2.9, impresso('Véspera', 'creme facial', '50 ml', 0.95)));
    // creme com redemoinho no centro
    const n = 150, m = 260, pos = [], idx = [];
    for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
      const t = i / n, a = (j / m) * 2 * PI, r = t * 2.69;
      const onda = Math.sin(a * 1 - r * 4.6) * 0.5 + 0.5;
      const y = 4.35 + Math.exp(-r * r * 2.2) * 0.95 + (onda ** 1.7) * 0.55 * Math.exp(-((r - 1.15) ** 2) / 0.75) * Math.min(1, r * 2.2) + 0.018 * Math.sin(r * 34 + a * 1.1) * Math.min(1, r) - 0.16 * t ** 6;
      pos.push(r * Math.cos(a), y, r * Math.sin(a));
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const k = (j + 1) % m, L = m + 1, a = i * L + j, b = a + L, c = i * L + k, d = c + L; idx.push(a, c, b, c, d, b); } // a última coluna usa os pontos da primeira: sem emenda
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2));
    if (parte !== 'fechado') g.add(new THREE.Mesh(geo, pasta()));
  }
  if (parte !== 'pote') {
    const t = new THREE.Group();
    t.add(torno([[0, 1.75], [3.0, 1.75, 0.1], [3.0, 0, 0.05], [3.6, 0, 0.1], [3.6, 2.15, 0.22], [0, 2.15]], cobre()));
    t.add(cilindro(2.98, 1.55, 1.72, 0.05, laca('#f7ebe2', 0.4)));
    const mono = rotulo(1, 0, 3.4, 3.4, (g2, w, h) => { g2.strokeStyle = '#8a5a43'; g2.lineWidth = 0.035; g2.beginPath(); g2.arc(w / 2, h / 2, 1.25, 0, 2 * PI); g2.stroke(); texto(g2, 'O', w / 2, h / 2 + 0.08, 1.7, { fonte: 'Cormorant', peso: 500, cor: '#8a5a43' }); }, { plano: true });
    mono.rotation.x = -PI / 2; mono.position.set(0, 2.162, 0); t.add(mono);
    if (parte === 'fechado') t.position.y = 4.32;
    g.add(t);
  }
  return g;
}
function serum() {
  const g = new THREE.Group();
  g.add(torno([[0, 0], [1.75, 0, 0.45], [1.75, 6.3, 0.75], [0.8, 6.75, 0.25], [0.8, 7.2, 0.05], [0, 7.2]], vidro('#f6c3a6', 3.2)));
  g.add(cilindro(0.13, 1.1, 7, 0.08, laca('#f5cfb9', 0.3)));
  g.add(torno([[0, 7.0], [1.0, 7.0, 0.08], [1.0, 8.5, 0.12], [0.62, 8.5, 0.05], [0, 8.5]], cobre()));
  g.add(torno([[0, 8.45], [0.58, 8.45, 0.05], [0.6, 9.6, 0.4], [0.42, 10.5, 0.42], [0, 10.55]], laca('#f3dccd', 0.5)));
  g.add(rotulo(1.75, 3.2, 3.1, 3.6, impresso('Aurora', 'sérum facial', '30 ml', 0.68)));
  return g;
}
function limpador() {
  const g = new THREE.Group();
  g.add(torno([[0, 0], [2.25, 0, 0.35], [2.25, 11.4, 0.5], [1.1, 11.75, 0.2], [0, 11.75]], laca('#f1dccf', 0.38)));
  g.add(cilindro(1.2, 11.7, 12.9, 0.1, cobre()));
  g.add(cilindro(0.38, 12.8, 13.9, 0.05, cobreFosco()));
  g.add(cilindro(0.95, 13.8, 14.5, 0.16, cobre()));
  const curva = new THREE.CatmullRomCurve3([[0, 14.15, 0], [1.2, 14.18, 0.35], [2.2, 14.1, 0.65], [2.55, 13.75, 0.75]].map((p) => new THREE.Vector3(...p)));
  g.add(new THREE.Mesh(new THREE.TubeGeometry(curva, 60, 0.27, 28), cobre()));
  g.add(rotulo(2.25, 5.6, 4, 5.4, impresso('Alba', 'gel de limpeza', '150 ml', 0.88)));
  return g;
}
function tonico() {
  const g = new THREE.Group();
  g.add(torno([[0, 0], [2.1, 0, 0.5], [2.1, 11.6, 1.5], [0.85, 12.7, 0.4], [0.85, 13.2, 0.05], [0, 13.2]], vidro('#f7cfba', 4.2, 0.22)));
  g.add(cilindro(1.0, 13.0, 13.35, 0.06, cobreFosco()));
  const e = new THREE.Mesh(new THREE.SphereGeometry(1.35, 96, 64), cobre()); e.position.y = 14.5; g.add(e);
  g.add(rotulo(2.1, 5.6, 3.7, 5, impresso('Orvalho', 'tônico facial', '200 ml', 0.8)));
  return g;
}
function protetor() {
  // bisnaga: seção que passa de círculo (tampa) a linha (selagem)
  const g = new THREE.Group(), n = 120, m = 160, pos = [], uv = [], idx = [], alt = 11.2;
  for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) {
    const t = i / n, a = (j / m) * 2 * PI, s = t * t * (3 - 2 * t);
    const topo = Math.min(1, i / 5), arr = Math.sqrt(1 - (1 - topo) ** 2) * 0.12 + 0.88;
    pos.push((1.95 + 0.75 * s) * arr * Math.cos(a), 2.6 + t * alt, (1.95 * (1 - s) + 0.05) * arr * Math.sin(a)); uv.push(j / m, t);
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const mat = laca('#f8e9de', 0.34); mat.side = THREE.DoubleSide; g.add(new THREE.Mesh(geo, mat));
  const sel = new THREE.Mesh(new THREE.BoxGeometry(5.42, 0.75, 0.12), mat); sel.position.y = 2.6 + alt + 0.3; g.add(sel);
  g.add(cilindro(1.9, 0, 2.55, 0.2, cobre()));
  // o rótulo acompanha a frente da bisnaga
  const r = rotulo(1, 0, 3.4, 5.2, impresso('Zênite', 'protetor diário', '40 ml', 0.8), { plano: true });
  const pg = new THREE.PlaneGeometry(3.4, 5.2, 80, 60), p = pg.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + 8.3, x = p.getX(i), t = (y - 2.6) / alt, s = t * t * (3 - 2 * t), rx = 1.95 + 0.75 * s, rz = 1.95 * (1 - s) + 0.05; p.setXYZ(i, x, y, rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2)) + 0.02); }
  pg.computeVertexNormals(); r.geometry = pg; r.position.set(0, 0, 0); g.add(r);
  return g;
}
function caixaArred(l, a, p, r, mat, y = 0) {
  const s = new THREE.Shape(), x = l / 2 - r, z = p / 2 - r;
  s.absarc(x, z, r, 0, PI / 2); s.absarc(-x, z, r, PI / 2, PI); s.absarc(-x, -z, r, PI, 1.5 * PI); s.absarc(x, -z, r, 1.5 * PI, 2 * PI);
  const b = Math.min(0.22, r * 0.6);
  const geo = new THREE.ExtrudeGeometry(s, { depth: a - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 8, curveSegments: 24 });
  geo.rotateX(-PI / 2); geo.translate(0, y + b, 0); return new THREE.Mesh(geo, mat);
}
function oleo() {
  const g = new THREE.Group();
  g.add(caixaArred(5.4, 8.6, 3, 0.75, vidro('#f3c3a0', 9)));
  g.add(caixaArred(4.7, 6.9, 2.3, 0.5, vidro('#dd8a4c', 4.5), 0.6));
  g.add(cilindro(0.95, 8.55, 9.1, 0.06, cobreFosco()));
  g.add(cilindro(1.25, 9.1, 11.3, 0.14, cobre()));
  const claro = (gg, w, h) => { gg.fillStyle = '#fbf2ea'; gg.fillRect(0, 0, w, h); impresso('Ocaso', 'óleo corporal', '100 ml', 0.72)(gg, w, h); };
  g.add(rotulo(1, 4, 3.3, 4.3, claro, { plano: true, z: 1.52 }));
  return g;
}
const PRODUTOS = { vespera: [creme, 6.5], aurora: [serum, 10.6], alba: [limpador, 14.5], orvalho: [tonico, 15.9], zenite: [protetor, 14.5], ocaso: [oleo, 11.3] };

// ---------- luz de estúdio ----------
function estudio({ forte = 1, lateral = false } = {}) {
  const w = 1024, h = 512, d = new Float32Array(w * h * 4);
  const caixa = (u, v, cu, cv, lu, lv, s) => { const x = Math.min(Math.abs(u - cu), 1 - Math.abs(u - cu)); const f = (k, l) => 1 / (1 + Math.exp((Math.abs(k) - l) / s)); return f(x, lu) * f(v - cv, lv); };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = x / w, v = y / h; // v: 0 = chão, 1 = teto
    let l = 0;
    // atrás do produto fica a cor da página, para o vidro se integrar a ela
    const tras = caixa(u, v, 0.25, 0.5, 0.2, 0.8, 0.05), base = 0.4 + 0.3 * v;
    const m = lateral ? 0.5 : 1, br = m * (base * 1.02 * (1 - tras) + 0.92 * tras), bg = m * (base * 0.97 * (1 - tras) + 0.83 * tras), bb = m * (base * 0.92 * (1 - tras) + 0.77 * tras);
    l += 7.5 * forte * caixa(u, v, 0.5, 0.74, 0.085, 0.13, 0.012);       // softbox principal
    l += (lateral ? 0.6 : 3.2) * caixa(u, v, 0.99, 0.6, 0.03, 0.27, 0.01); // faixa de recorte
    l += 1.6 * caixa(u, v, 0.72, 0.9, 0.2, 0.06, 0.03);
    const k = 1 - 0.8 * caixa(u, v, 0.62, 0.52, 0.03, 0.22, 0.01);        // bandeira escura, dá contraste ao metal
    const i = (y * w + x) * 4; d[i] = (l * 1.03 + br) * k; d[i + 1] = (l * 0.985 + bg) * k; d[i + 2] = (l * 0.94 + bb) * k; d[i + 3] = 1;
  }
  const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType);
  t.mapping = THREE.EquirectangularReflectionMapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
}

// ---------- texturas ----------
const ruido = (() => { const r = (n) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); }; const n1 = (x) => { const i = Math.floor(x), f = x - i, u = f * f * (3 - 2 * f); return r(i) * (1 - u) + r(i + 1) * u; }; return n1; })();
function relevo(altura, tam, mat, n = 620) {
  const g = new THREE.PlaneGeometry(tam * 1.5, tam, Math.round(n * 1.5), n); g.rotateX(-PI / 2);
  const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, altura(p.getX(i), p.getZ(i))); g.computeVertexNormals(); return new THREE.Mesh(g, mat);
}
const pincelada = (amp, curva, larg, cerdas) => (x, z) => {
  const c = curva * Math.sin(x * 0.32 + 0.6), v = (z - c) / larg, a = Math.abs(v);
  const fim = Math.min(1, Math.max(0, (4.1 + 1.1 * ruido(v * 5 + 9) - Math.abs(x)) / 0.9));
  if (a > 1.25 || fim <= 0) return -0.4;
  const borda = Math.exp(-((a - 0.95) ** 2) / 0.012) * 0.5, corpo = Math.max(0, 1 - a ** 6);
  const fios = (ruido(v * cerdas + 3) - 0.5) * 0.35 + (ruido(v * cerdas * 2.7 + 40) - 0.5) * 0.14;
  const onda = 0.12 * Math.sin(x * 1.7 + v * 2.2);
  const h = amp * (corpo * (0.62 + fios + onda) + borda) * Math.sqrt(fim);
  return a > 1 ? h - (a - 1) * 2.2 : h;
};
const gota = (x, z, r, alt, mat) => { const g = new THREE.SphereGeometry(r, 72, 48); g.scale(1, alt, 1); const m = new THREE.Mesh(g, mat); m.position.set(x, r * alt * 0.35, z); return m; };
function gotas(mat, sem, qtd, rmin, rmax, alt) {
  const g = new THREE.Group(), l = []; let s = sem; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let t = 0; t < 6000 && l.length < qtd; t++) { const r = rmin + (rmax - rmin) * rnd() ** 3, x = (rnd() - 0.5) * 14, z = (rnd() - 0.5) * 9.4; if (l.every(([a, b, c]) => Math.hypot(a - x, b - z) > (r + c) * 1.12)) l.push([x, z, r]); }
  l.forEach(([x, z, r]) => g.add(gota(x, z, r, alt, mat))); return g;
}
const chao = (c, r = 0.6) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshPhysicalMaterial({ color: cor(c), roughness: r })); m.rotation.x = -PI / 2; return m; };
const TEXTURAS = {
  vespera: (s) => { s.add(chao('#e6cec1'), relevo(pincelada(1.25, 0.7, 2.2, 8), 11, pasta('#fdf3ea', 0.26))); },
  aurora: (s) => { s.add(chao('#efd9cd', 0.35), gotas(vidro('#f3a57c', 2.2), 77, 26, 0.18, 1.7, 0.5)); },
  alba: (s) => { s.add(chao('#efdacd', 0.5), relevo((x, z) => { const r = Math.hypot(x * 0.8, z), a = Math.atan2(z, x * 0.8), e = Math.sin(r * 3.1 - a) * 0.5 + 0.5; return r > 4.1 + 0.35 * Math.sin(a * 3) ? -0.4 : (0.6 + 0.5 * (e ** 1.4 - 0.5) * Math.min(1, r * 1.4)) * Math.sqrt(Math.max(0, 1 - (r / (4.15 + 0.35 * Math.sin(a * 3))) ** 4)); }, 11, pasta('#f6ddce', 0.08))); },
  orvalho: (s) => { s.add(chao('#ecd2c4', 0.3), gotas(vidro('#fff1e8', 12), 1234, 150, 0.07, 0.75, 0.55)); },
  zenite: (s) => { s.add(chao('#e3c7b8'), relevo((x, z) => { let h = -0.4; for (let k = -2; k <= 2; k++) { const c = k * 1.7 + 0.5 * Math.sin(x * 0.5 + k * 0.7), v = (z - c) / 0.6, l = 5.0 - 0.35 * Math.abs(k); const f = Math.abs(x) < l ? 1 : 1 - ((Math.abs(x) - l) / 0.6) ** 2; const q = f - v * v; if (q > 0) h = Math.max(h, 0.62 * Math.sqrt(q)); } return h; }, 11, pasta('#fff6ee', 0.16))); },
  ocaso: (s) => { const m = vidro('#d5762f', 1.5); s.add(chao('#f0dccf', 0.4), gota(-1.3, 0.2, 3, 0.2, m), gota(3.4, -1.6, 1.25, 0.32, m), gota(3.1, 2.2, 0.7, 0.4, m), gota(-5.3, -2.3, 0.8, 0.38, m), gota(-5.1, 2.7, 0.42, 0.45, m), gota(5.4, 1.1, 0.35, 0.45, m), gota(1.9, -3.5, 0.33, 0.45, m)); },
};

// ---------- cenas ----------
const fundoInfinito = (c) => {
  const pts = [[0, 60], [0, -14]].map(([y, z]) => [z, y]); const sh = [];
  for (let k = 0; k <= 40; k++) { const a = (k / 40) * PI / 2; sh.push([-14 - 14 * Math.sin(a), 14 - 14 * Math.cos(a)]); }
  const linha = [[60, 0], ...sh, [-28, 70]], pos = [], idx = [];
  linha.forEach(([z, y]) => pos.push(-90, y, z, 90, y, z)); for (let i = 0; i < linha.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(linha.length * 4), 2)); g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ color: cor(c), roughness: 0.85, side: THREE.DoubleSide }));
};
const pedestal = (r, h, c = '#ead6ca') => torno([[0, 0], [r, 0, 0.05], [r, h, 0.12], [0, h]], new THREE.MeshPhysicalMaterial({ color: cor(c), roughness: 0.75 }));

export const NOMES = [...Object.keys(PRODUTOS).flatMap((p) => [`${p}-frasco`, `${p}-cena`, `${p}-textura`]), 'hero-pote', 'hero-tampa', 'linha'];
function montar(nome) {
  const s = new THREE.Scene(); let w = 1200, h = 1500, cam, transparente = false;
  const camera = (fov, pos, alvo) => { cam = new THREE.PerspectiveCamera(fov, w / h, 0.1, 400); cam.position.set(...pos); cam.lookAt(...alvo); };
  const [id, tipo] = nome.split('-');
  if (nome === 'linha') {
    w = 2000; h = 1250; s.add(fundoInfinito('#eddcd2'));
    const lugar = [['alba', -9.6, -1.5, 0], ['orvalho', -5.1, -3.2, 1.6], ['aurora', -1.9, 1.6, 0], ['vespera', 3.5, 1.2, 1.2], ['zenite', 6.9, -3.4, 0], ['ocaso', 10.6, -0.6, 0]];
    for (const [p, x, z, y] of lugar) { const g = PRODUTOS[p][0](); g.position.set(x, y, z); g.rotation.y = -x * 0.022; s.add(g); if (y) { const b = pedestal(p === 'vespera' ? 4.3 : 3, y); b.position.set(x, 0, z); s.add(b); } }
    camera(18.6, [0, 10.5, 62], [0.6, 8.3, 0]); s.environment = estudio();
  } else if (tipo === 'textura') {
    w = 1500; h = 1200; TEXTURAS[id](s); camera(24, [0, 19, 7.5], [0, 0, 0.1]); s.environment = estudio({ forte: 0.5, lateral: true });
    const sol = new THREE.DirectionalLight('#fff1e6', 2.1); sol.position.set(-9, 4.6, -5); s.add(sol, sol.target); // luz rasante, para o relevo aparecer
  } else if (tipo === 'cena') {
    s.add(fundoInfinito('#eddbd0')); const [f, alt] = PRODUTOS[id], g = id === 'vespera' ? creme({ parte: 'pote' }) : f(); const baixo = alt < 12;
    const b = pedestal(baixo ? 5 : 4, baixo ? 3.2 : 1.6); s.add(b); g.position.y = baixo ? 3.2 : 1.6; g.rotation.y = 0.12; s.add(g);
    if (id === 'vespera') { const t = creme({ parte: 'tampa' }); t.position.set(4.9, 3.62, 5.6); t.rotation.set(PI / 2, 0.2, 0, 'YXZ'); /* em pé, encostada no pedestal */ s.add(t); }
    const topo = g.position.y + alt; camera(20, [-7, topo * 0.72 + 4, Math.max(id === 'vespera' ? 57 : 50, topo * 3.1)], [id === 'vespera' ? 2.0 : 0, topo * 0.5, 0]); s.environment = estudio();
  } else {
    transparente = true; s.environment = estudio();
    if (id === 'hero') {
      w = 1600; h = 1600; const g = new THREE.Group();
      if (tipo !== 'tampa') { const p = creme({ parte: 'pote' }); g.add(p); }
      if (tipo !== 'pote') { const t = creme({ parte: 'tampa' }); t.position.set(1.1, 7.0, -0.4); t.rotation.set(0.42, 0, -0.42); g.add(t); }
      g.position.y = -4.6; const e = new THREE.Group(); e.add(g); e.rotation.set(0.3, -0.12, 0.13); s.add(e);
      camera(20.5, [0.4, 11, 37], [0.4, 0.2, 0]);
    } else { const [f, alt] = PRODUTOS[id]; const g = f(); g.position.y = -alt / 2; g.rotation.y = id === 'alba' ? -0.05 : 0; s.add(g); camera(2 * Math.atan(Math.max(alt * 1.12, 10.5) / 2 / 66) * 180 / PI, [0, 5, 66], [0, 0, 0]); }
  }
  s.background = transparente ? cor('#f0d9cc') : s.environment;
  return { s, w, h, cam, transparente };
}

async function tracar(m, amostras, escala, soMascara) {
  const { s, w, h, cam, transparente } = m;
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: false });
  r.setPixelRatio(1); r.setSize(Math.round(w * escala), Math.round(h * escala)); r.setClearColor(0, soMascara ? 0 : 1);
  r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = transparente ? 1.02 : 0.98;
  if (soMascara) { s.background = null; s.overrideMaterial = null; s.traverse((o) => { if (o.isMesh) o.material = new THREE.MeshPhysicalMaterial({ color: '#fff', side: THREE.DoubleSide }); }); }
  const pt = new WebGLPathTracer(r); pt.bounces = soMascara ? 1 : 8; pt.transmissiveBounces = 8; pt.filterGlossyFactor = 0.5; pt.multipleImportanceSampling = true; pt.textureSize.set(2048, 2048); pt.tiles.set(2, 2); pt.renderDelay = 0; pt.fadeDuration = 0; pt.minSamples = 1; pt.dynamicLowRes = false;
  s.updateMatrixWorld(true); pt.setScene(s, cam);
  while (pt.samples < amostras) { pt.renderSample(); await new Promise((k) => setTimeout(k, 0)); }
  const url = r.domElement.toDataURL('image/png'); r.dispose(); r.forceContextLoss(); return url;
}
export async function renderizar(nome, amostras = 300, escala = 1) {
  const m = montar(nome), imagem = await tracar(m, amostras, escala, false);
  return { imagem, mascara: m.transparente ? await tracar(m, 24, escala, true) : null };
}
