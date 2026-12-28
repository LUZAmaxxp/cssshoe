/* eslint-disable */
import * as THREE from 'three';
/* Units: 1 = 10 cm. +x toe, +y up, +z lateral. The upper is drafted on a last S(t,g):
   t 0 heel..1 toe, g -1 medial feather..0 ridge..+1 lateral feather. */
const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k, smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
const L = 1.5;
export const xOf = t => -L * Math.cos(PI * clamp(t)), tOf = x => Math.acos(clamp(-x / L, -1, 1)) / PI;
function K(...p) { // monotone cubic
  const n = p.length, d = [], m = [];
  for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]);
  m[0] = d[0]; m[n - 1] = d[n - 2];
  for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
  return x => {
    if (x <= p[0][0]) return p[0][1]; if (x >= p[n - 1][0]) return p[n - 1][1];
    let i = 0; while (x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], s = (x - p[i][0]) / h, s2 = s * s, s3 = s2 * s;
    return (2 * s3 - 3 * s2 + 1) * p[i][1] + (s3 - 2 * s2 + s) * h * m[i] + (3 * s2 - 2 * s3) * p[i + 1][1] + (s3 - s2) * h * m[i + 1];
  };
}
const DERBY = {
  yb: K([-1.5, .335], [-.85, .322], [-.4, .23], [0, .125], [.4, .078], [.72, .075], [1.1, .115], [1.5, .20]),
  top: K([-1.5, 1.35], [-.9, 1.41], [-.4, 1.27], [-.1, 1.10], [.2, .91], [.5, .735], [.8, .60], [1.1, .515], [1.35, .475], [1.5, .455]),
  gc: K([-1.5, .575], [-1.1, .655], [-.72, .70], [-.4, .63], [-.18, .42], [-.04, .22], [.1, .135], [.44, .095]),
};
const MOC = {
  yb: K([-1.5, .27], [-.85, .26], [-.4, .19], [0, .105], [.4, .066], [.72, .062], [1.1, .10], [1.5, .175]),
  top: K([-1.5, 1.33], [-.9, 1.40], [-.4, 1.27], [-.1, 1.06], [.2, .85], [.5, .68], [.8, .555], [1.1, .475], [1.35, .435], [1.5, .41]),
  gc: K([-1.5, .60], [-1.1, .69], [-.72, .735], [-.35, .71], [-.12, .60], [.03, .43], [.11, .25], [.15, .10], [.165, 0]),
};
const wL = K([-1.5, .30], [-1.15, .325], [-.5, .32], [0, .405], [.5, .505], [.8, .49], [1.15, .40], [1.5, .30]);
const wM = K([-1.5, .30], [-1.15, .315], [-.5, .25], [0, .30], [.5, .435], [.8, .445], [1.15, .39], [1.5, .31]);
const zc = K([-1.5, 0], [.3, .01], [.9, -.03], [1.5, -.12]);
const heelC = x => { const u = clamp((-L + .36 - x) / .36); return Math.sqrt(Math.max(0, 1 - u * u)); };
const toeC = x => { const u = clamp((x - (L - .58)) / .58); return Math.pow(Math.max(0, 1 - Math.pow(u, 2.35)), .5); };

// smooth value noise: hand-lasted leather is never perfectly fair
const H3 = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return (s - Math.floor(s)) * 2 - 1; };
function vnoise(x, y, z) { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = v => v * v * v * (v * (v * 6 - 15) + 10), u = f(x - X), v = f(y - Y), w = f(z - Z), L = lerp; const c = (i, j) => L(H3(X, Y + i, Z + j), H3(X + 1, Y + i, Z + j), u); return L(L(c(0, 0), c(1, 0), v), L(c(0, 1), c(1, 1), v), w); }
function makeLast(P) {
  const S = (t, g, o = new THREE.Vector3()) => {
    if (t < 0) { t = -t; g = -g; }
    const x = xOf(t), b = P.yb(x), tc = toeC(x), H = (P.top(x) - b) * Math.pow(tc, .46);
    const W = (g >= 0 ? wL(x) : wM(x)) * heelC(x) * tc, a = g * PI / 2, s = Math.sin(a), c = Math.max(0, Math.cos(a));
    const p = lerp(1.0, .82, smooth(.5, 1.2, x)), h = H * Math.pow(c, p);
    const z = zc(x) + W * s * (1 - .07 * Math.pow(Math.abs(s), 14));
    const B = 1 - smooth(-1.5, -.85, x), k = h / .6;
    o.set(x + B * (.085 * k * k - .055 * k), b + h, z);
    // push along a rough outward direction, fading at the feather edge and the tips
    const q = (.0044 * vnoise(x * 3.1 + 4, h * 3.6, z * 3.3) + .0006 * vnoise(x * 8.2, h * 8.7 + 9, z * 8.2)) * smooth(1, .86, Math.abs(s)) * Math.min(1, tc * 2.2) * heelC(x);
    const l = Math.hypot(h * .8, z) || 1; o.y += q * h * .8 / l; o.z += q * z / l; return o;
  };
  const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), D = new THREE.Vector3();
  const N = (t, g, o = new THREE.Vector3()) => {
    const sgn = t < 0 ? -1 : 1; let T = Math.abs(t), G = g * sgn; T = clamp(T, .006, .994); G = clamp(G, -.995, .995);
    const e = .0025; S(T + e, G, A); S(T - e, G, B); S(T, G + e, C); S(T, G - e, D);
    o.crossVectors(C.sub(D), A.sub(B)).normalize(); 
    if (T < .03 && t !== 0) { /* keep */ } if (t === 0) { o.z = 0; o.normalize(); }
    return o;
  };
  // texture coordinates, 1 = 10 cm, so grain has the same size on every panel
  const NT = 200, NG = 40, len = {}, gir = {}; for (const s of [1, -1]) { const L = len[s] = [0], q = new THREE.Vector3(), p = new THREE.Vector3(); S(0, s * .72, p); for (let i = 1; i <= NT; i++) { S(i / NT, s * .72, q); L[i] = L[i - 1] + Math.hypot(q.x - p.x, q.z - p.z); p.copy(q); }
    gir[s] = []; for (let i = 0; i <= NT; i++) { const c = [0]; S(i / NT, s, p); for (let j = 1; j <= NG; j++) { S(i / NT, s * (1 - j / NG), q); c[j] = c[j - 1] + q.distanceTo(p); p.copy(q); } gir[s].push(c); } }
  const apex = S(tOf(.72), 0);
  const uv = (mode, t, g) => { if (t < 0) { t = -t; g = -g; }
    if (mode === 'dome') { const p = S(t, g), dx = p.x - apex.x, dz = p.z - apex.z, dy = Math.max(0, apex.y - p.y) * smooth(-.2, .5, dx + Math.abs(dz) * 1.2), h = Math.hypot(dx, dz) || 1e-6, r = Math.pow(Math.pow(h, 1.4) + Math.pow(dy, 1.4), 1 / 1.4); return [dx / h * r, dz / h * r]; }
    if (mode === 'top') { const p = S(t, g); return [p.x * 1.2, p.z]; }
    const s = g >= 0 ? 1 : -1, a = clamp(t) * NT, i = Math.min(NT - 1, Math.floor(a)), b = clamp(1 - Math.abs(g)) * NG, j = Math.min(NG - 1, Math.floor(b)), L = len[s], c = gir[s]; return [s * lerp(L[i], L[i + 1], a - i), lerp(lerp(c[i][j], c[i][j + 1], b - j), lerp(c[i + 1][j], c[i + 1][j + 1], b - j), a - i)]; };
  return { S, N, P, uv };
}
function weld(geo) { // average normals of coincident vertices
  const p = geo.attributes.position, n = geo.attributes.normal, m = new Map();
  for (let i = 0; i < p.count; i++) { const k = Math.round(p.getX(i) * 4e3) + ',' + Math.round(p.getY(i) * 4e3) + ',' + Math.round(p.getZ(i) * 4e3); (m.get(k) || m.set(k, []).get(k)).push(i); }
  for (const l of m.values()) if (l.length > 1) { let x = 0, y = 0, z = 0; for (const i of l) { x += n.getX(i); y += n.getY(i); z += n.getZ(i); } const q = Math.hypot(x, y, z) || 1; for (const i of l) n.setXYZ(i, x / q, y / q, z / q); }
}
function grid(nu, nv, f, { flip = false, doWeld = true } = {}) {
  const pos = [], uv = [], col = [], idx = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const r = f(i, j); pos.push(r.p.x, r.p.y, r.p.z); uv.push(r.u, r.v); const c = r.c ?? 1; col.push(c, c, c); }
  const w = nv + 1;
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, b = a + w; flip ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx); g.computeVertexNormals(); if (doWeld) weld(g); return g;
}
const PK = (d, at, w = .0045) => at.reduce((q, x) => q - .0030 * Math.exp(-((d - x) * (d - x)) / (w * w)), 0); // thread pulls the leather in
const burnish = (x, g, off) => 1 - .42 * smooth(.95, 1.5, x) - .30 * (1 - smooth(-1.5, -1.15, x)) - .30 * smooth(.80, 1, Math.abs(g));
/* a cut piece of leather laid on the last, with rolled edges */
function panel(last, map, na, nb, off, e = {}, extra, mode = 'side') {
  const seq = (n, lo, hi) => { const r = []; if (lo) r.push([0, -.4], [0, .55], [.0, .9]); for (let i = 0; i <= n; i++) r.push([i / n, 1]); if (hi) r.push([1, .9], [1, .55], [1, -.4]); return r; };
  const A = seq(na, e.a0, e.a1), B = seq(nb, e.b0, e.b1), v = new THREE.Vector3(), n = new THREE.Vector3(), eps = .004;
  const shrink = (k, o) => o === .9 ? 0 : 0;
  const m0 = map(.5, .3), m1 = map(.5, .32), m2 = map(.52, .3);
  last.S(m0[0], m0[1], v); const pa = last.S(m2[0], m2[1]).sub(v), pb = last.S(m1[0], m1[1]).sub(v);
  last.N(m0[0], m0[1], n); const flip = pa.cross(pb).dot(n) < 0;
  return grid(A.length - 1, B.length - 1, (i, j) => {
    const [a, oa] = A[i], [b, ob] = B[j], [t, g] = map(a, b), o = Math.min(oa, ob);
    const p = last.S(t, g), nn = last.N(t, g); let q = off * o; if (extra) q += extra(a, b, t, g) * (o > 0 ? 1 : 0);
    p.addScaledVector(nn, q); const x = xOf(Math.abs(t));
    const w = last.uv(mode, t, g); return { p, u: w[0], v: w[1], c: burnish(x, g) * (o < 1 ? .72 : 1) };
  }, { flip });
}
function tubeOn(pts, r, seg, rad = 8, closed = false, mod) {
  const c = new THREE.CatmullRomCurve3(pts, closed, 'centripetal'); const g = new THREE.TubeGeometry(c, seg, r, rad, closed);
  if (mod) { const p = g.attributes.position, ce = new THREE.Vector3(), v = new THREE.Vector3(); for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, ce); for (let j = 0; j <= rad; j++) { const k = i * (rad + 1) + j; v.fromBufferAttribute(p, k).sub(ce).multiplyScalar(mod(i / seg)).add(ce); p.setXYZ(k, v.x, v.y, v.z); } } g.computeVertexNormals(); weld(g); }
  { const q = g.attributes.uv, L = c.getLength(); for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * L, q.getY(i) * 2 * PI * r); } const n = g.attributes.position.count; g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g;
}
const stitchGeo = new THREE.CapsuleGeometry(.0043, .0172, 4, 8); stitchGeo.rotateZ(PI / 2);
class Stitches {
  constructor() { this.m = []; }
  path(f, len = .0265, gap = .0075, lift = .0014) { // f(s) -> {p,n}
    const N = 500, P = [], D = [0]; for (let i = 0; i <= N; i++) { P.push(f(i / N)); if (i) D[i] = D[i - 1] + P[i].p.distanceTo(P[i - 1].p); }
    const at = d => { let i = 1; while (i < N && D[i] < d) i++; const k = (d - D[i - 1]) / (D[i] - D[i - 1] || 1); return { p: P[i - 1].p.clone().lerp(P[i].p, k), n: P[i].n }; };
    const T = D[N], n = Math.max(1, Math.round(T / (len + gap))), step = T / n;
    for (let i = 0; i < n; i++) this.add(at(i * step + gap / 2).p, at((i + 1) * step - gap / 2).p, at((i + .5) * step).n, lift, step - gap);
    return this;
  }
  add(a, b, n, lift = .0014, len) {
    const x = b.clone().sub(a), l = x.length(); if (l < 1e-4) return; x.divideScalar(l); const z = x.clone().cross(n).normalize(), y = z.clone().cross(x);
    const M = new THREE.Matrix4().makeBasis(x, y, z); M.scale(new THREE.Vector3(l / .0258, 1, 1)); M.setPosition(a.clone().add(b).multiplyScalar(.5).addScaledVector(n, lift)); this.m.push(M);
  }
  mesh(mat) { const I = new THREE.InstancedMesh(stitchGeo, mat, this.m.length); this.m.forEach((M, i) => I.setMatrixAt(i, M)); I.castShadow = false; I.receiveShadow = true; I.computeBoundingSphere(); return I; }
}
/* outline of the feather edge as a loop, for welt, sole and heel */
function outline(last, n = 150) {
  const pts = []; const W = (t, g) => { const p = last.S(t, g); return p; };
  const zz = (t, s) => { const x = xOf(t); return new THREE.Vector2(x, zc(x) + s * (s > 0 ? wL(x) : wM(x)) * heelC(x) * toeC(x)); };
  for (let i = 0; i <= n; i++) pts.push(zz(i / n, 1)); for (let i = n; i >= 0; i--) pts.push(zz(i / n, -1));
  const M = pts.length, nor = pts.map((p, i) => { let a = i, b = i; do a = (a + M - 1) % M; while (pts[a].distanceTo(p) < 1e-5); do b = (b + 1) % M; while (pts[b].distanceTo(p) < 1e-5); const d = pts[b].clone().sub(pts[a]).normalize(); return new THREE.Vector2(-d.y, d.x); });
  // orient outward
  const mid = Math.floor(n / 2); if (nor[mid].y < 0) nor.forEach(v => v.negate());
  const len = [0]; for (let i = 1; i <= M; i++) len[i] = len[i - 1] + pts[i % M].distanceTo(pts[i - 1]);
  return { pts, nor, n, len };
}
function ringSolid(ol, rows, yf, { cap = true, uvS = 1 } = {}) {
  const M = ol.pts.length, g = grid(rows.length - 1, M, (i, j) => { const k = j % M, [e, dy, c] = rows[i], p = ol.pts[k], n = ol.nor[k]; const X = p.x + n.x * e, Z = p.y + n.y * e; return { p: new THREE.Vector3(X, yf(p.x) + dy, Z), u: ol.len[k] + (j === M ? ol.len[M] : 0), v: (dy + e) * uvS, c: c ?? 1 }; }, {});
  if (!cap) return g;
  const idx = Array.from(g.index.array), w = M + 1; const strip = (row, up) => { for (let i = 0; i < ol.n; i++) { const a = row * w + i, b = a + 1, c = row * w + (M - 1 - i), d = c - 1; up ? idx.push(a, b, c, b, d, c) : idx.push(a, c, b, b, c, d); } };
  strip(0, true); strip(rows.length - 1, false); g.setIndex(idx); g.computeVertexNormals(); weld(g); return g;
}

/* ---------- PBR maps ----------
   Authored at real scale. size = how much leather one tile covers (1 = 10 cm).
   *_tone is stored at half brightness, so the base colour is doubled to match. */
const MAPS = { calf: .40, suede: .30, lace: .06, edge: .60, lining: .50 }, SLOTS = ['normal', 'rough', 'tone'];
let path = n => `/shoe3d/pbr/${n}.webp`; const cache = {}, waiting = new Set();
/** Where the maps live, and what to run when they arrive. */
export function setTextures(fn, ready) { if (fn) path = fn; if (ready) { waiting.add(ready); return () => waiting.delete(ready); } }
function maps(set) {
  if (cache[set]) return cache[set]; const o = cache[set] = { ok: false }; let left = SLOTS.length;
  for (const k of SLOTS) { o[k] = new THREE.TextureLoader().load(path(`${set}_${k}`), () => { if (--left === 0) { o.ok = true; waiting.forEach(f => f()); } }, undefined, () => { o.failed = true; }); const t = o[k]; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; const q = 1 / MAPS[set]; t.repeat.set(q, set === 'lace' ? 12.74 : q); }
  return o;
}
function dress(mat, hex, set, p) { // p: rough, coat, coatRough, sheen, bump, plain
  const m = set && typeof Image !== 'undefined' ? maps(set) : { ok: false }; const on = m.ok;
  mat.color.set(hex); mat.map = on && !p.plain ? m.tone : null; if (mat.map) mat.color.multiplyScalar(2);
  mat.normalMap = on ? m.normal : null; mat.normalScale.set(p.bump, p.bump); mat.roughnessMap = on && !p.plain ? m.rough : null; mat.roughness = mat.roughnessMap ? 1 : p.rough;
  mat.clearcoat = p.coat || 0; mat.clearcoatRoughness = p.coatRough || 0; mat.clearcoatNormalMap = on && p.coat && set === 'calf' ? m.normal : null; if (mat.clearcoatNormalMap) mat.clearcoatNormalScale.set(p.bump * .35, p.bump * .35);
  mat.sheen = p.sheen || 0; mat.sheenRoughness = .35; mat.sheenColor.set(hex); mat.needsUpdate = true;
}
const FINISH = { calf: ['calf', { rough: .42, coat: .62, coatRough: .14, bump: .5 }], patent: ['calf', { rough: .30, coat: 1, coatRough: .035, bump: .10, plain: true }], suede: ['suede', { rough: .92, sheen: .5, bump: .75 }] };
export function leather(mat, hex, finish) { const [set, p] = FINISH[finish] || FINISH.calf; mat.vertexColors = true; dress(mat, hex, set, p); }
const phys = o => new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, ...o });

/* ---------- the shoe ---------- */
export const DEFAULT = { model: 'derby', toe: 'cap', vamp: ['#100f0f', 'calf'], cap: ['#100f0f', 'calf'], quarter: ['#100f0f', 'calf'], apron: ['#100f0f', 'calf'], strap: ['#100f0f', 'calf'], thread: '#1d1a16', lace: '#12100e', lining: '#b98d5e', edge: '#15110d', initials: '', foil: '#c9a876' };
export class Shoe extends THREE.Group {
  constructor(cfg) { super(); this.mats = {}; for (const k of ['vamp', 'cap', 'quarter', 'apron', 'strap']) this.mats[k] = phys({}); this.mats.thread = phys({ roughness: .75 }); this.mats.lace = phys({ roughness: .8 }); this.mats.aglet = phys({ color: '#0b0a0a', roughness: .22, clearcoat: .6 }); this.mats.lining = phys({ roughness: .62, vertexColors: true }); this.mats.edge = phys({ roughness: .42, clearcoat: .25, clearcoatRoughness: .3, vertexColors: true }); this.mats.rubber = phys({ color: '#0f0e0d', roughness: .8 }); this.mats.sole = phys({ color: '#9a6a3f', roughness: .6 }); this.mats.cork = phys({ color: '#b88a58', roughness: .95 }); this.mats.hole = phys({ color: '#080706', roughness: .7 }); this.mats.foil = phys({ transparent: true, metalness: .35, roughness: .4, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); this.cfg = {}; this.set(cfg || DEFAULT); }
  set(c) { const o = this.cfg, n = { ...DEFAULT, ...o, ...c }; const rebuild = o.model !== n.model || o.toe !== n.toe; this.cfg = n; const M = this.mats; if (rebuild) this.build();
    for (const k of ['vamp', 'cap', 'quarter', 'apron', 'strap']) leather(M[k], n[k][0], n[k][1]); dress(M.thread, n.thread, null, { rough: .62, bump: 0 }); dress(M.lace, n.lace, 'lace', { rough: .55, bump: 1 }); dress(M.lining, n.lining === '#b98d5e' ? '#b8976e' : n.lining, 'lining', { rough: .62, bump: .6 }); dress(M.edge, n.edge, 'edge', { rough: .40, coat: .35, coatRough: .22, bump: .22 });
    const nat = new THREE.Color(n.edge).getHSL({}).l > .2; M.sole.color.set(nat ? '#a87848' : '#6d4a2e'); if (o.initials !== n.initials || o.foil !== n.foil || rebuild) this.initials(); }
  put(group, geo, mat, part) { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; m.userData.part = part; group.add(m); return m; }
  build() {
    this.traverse(q => { if (q.geometry && q.geometry !== stitchGeo) q.geometry.dispose(); }); this.ini = null; this.clear(); const derby = this.cfg.model === 'derby', P = derby ? DERBY : MOC, last = this.last = makeLast(P), M = this.mats, { S, N } = last;
    const G = this.parts = {}; for (const k of ['laces', 'cap', 'quarter', 'vamp', 'lining', 'insole', 'welt', 'sole', 'heel']) this.add(G[k] = new THREE.Group());
    const at = (t, g, off = 0) => ({ p: S(t, g).addScaledVector(N(t, g), off), n: N(t, g) }); const st = {}; const stitch = k => st[k] ||= new Stitches();
    if (derby) {
      const gc = t => P.gc(xOf(t)), xf = K([.09, .385], [.112, .428], [.15, .448], [.25, .425], [.45, .27], [.7, .05], [1, -.06]), tf = g => tOf(xf(Math.abs(g)));
      // vamp and tongue
      const v0 = tOf(-.16), cx = g => .93 - .05 * g * g, tc = g => tOf(cx(g));
      this.put(G.vamp, panel(last, (a, b) => [lerp(v0, 1, a), lerp(-1, 1, b)], 170, 120, .002, {}, null, 'dome'), M.vamp, 'vamp');
      const t0 = tOf(-.235), t1 = tOf(.45); this.put(G.vamp, panel(last, (a, b) => { const g = lerp(-1, 1, b); return [lerp(t0 + .012 * g * g * g * g, t1, a), g * lerp(.255, .22, a)]; }, 40, 24, .006, { a0: 1, b0: 1, b1: 1 }, (a) => .012 * a + .010 * Math.pow(1 - a, 3), 'top'), M.vamp, 'vamp');
      for (const s of [1, -1]) {
        const q = (a, b) => { const g1 = lerp(.095, 1, b), t = a * tf(g1); return [t, s * lerp(gc(t), 1, b)]; };
        this.put(G.quarter, panel(last, q, 190, 70, .021, { a1: 1, b0: 1 }, (a, b, t, g) => PK(xf(Math.abs(g)) - xOf(t), [.028, .06], .011) + PK(Math.abs(g) - gc(t), [.055], .012)), M.quarter, 'quarter');
        const row = (d, f0 = .16, f1 = .985) => stitch('quarter').path(k => { const g = lerp(f0, f1, k); return at(tOf(xf(g) - d), s * g, .021); });
        row(.028); row(.06); stitch('quarter').path(k => { const x = lerp(-1.44, .36, k), t = tOf(x); return at(t, s * (P.gc(x) + .055), .021); });
        stitch('quarter').path(k => { const x = lerp(-.12, .39, k), t = tOf(x); return at(t, s * (P.gc(x) + .20), .021); });
        const rim = []; for (let i = 0; i <= 90; i++) { const x = lerp(-1.5, .385, i / 90), t = tOf(x); rim.push(S(t, s * P.gc(x)).addScaledVector(N(t, s * P.gc(x)), .009)); } this.put(G.quarter, tubeOn(rim, .0135, 200, 8), M.quarter, 'quarter');
        for (let i = 0; i < 5; i++) { const x = -.10 + i * .112, t = tOf(x), e = at(t, s * (P.gc(x) + .115), .0225); const h = new THREE.Mesh(new THREE.CircleGeometry(.017, 18), M.hole); h.position.copy(e.p); h.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), e.n); G.quarter.add(h); }
      }
      const bs = .052; this.put(G.quarter, panel(last, (a, b) => { const t = lerp(-bs, bs, a) * lerp(.85, 1.5, b * b); return [t, lerp(P.gc(xOf(Math.abs(t))) + .002, 1, b)]; }, 24, 40, .034, { a0: 1, a1: 1, b0: 1 }), M.quarter, 'quarter');
      // laces
      const cross = [];
      for (let i = 0; i < 5; i++) { const x = -.10 + i * .112, t = tOf(x), ge = P.gc(x) + .115, pts = []; for (let k = 0; k <= 14; k++) { const g = lerp(-ge, ge, k / 14), e = Math.abs(g / ge); pts.push(S(t, g).addScaledVector(N(t, g), .016 + .024 * (1 - Math.pow(e, 8)))); } for (const d of [-.011, .011]) { const q = pts.map(p => p.clone().add(new THREE.Vector3(d, -d * .7, 0))); this.put(G.laces, tubeOn(q, .0125, 48, 10), M.lace, 'lace'); } }
      const kx = -.115, kt = tOf(kx), O = S(kt, 0).addScaledVector(N(kt, 0), .062), T = new THREE.Vector3(.72, -.55, 0).normalize(), U = N(kt, 0), Z = new THREE.Vector3(0, 0, 1);
      const w = (a, b, c) => O.clone().addScaledVector(T, a).addScaledVector(U, b).addScaledVector(Z, c);
      const knot = new THREE.Mesh(new THREE.SphereGeometry(.036, 20, 14), M.lace); knot.scale.set(1, .75, 1.25); knot.position.copy(O); knot.castShadow = true; knot.userData.part = 'lace'; G.laces.add(knot);
      const on = (x, g, h) => { const t = tOf(x); return S(t, g).addScaledVector(N(t, g), h); };
      for (const s of [1, -1]) { this.put(G.laces, tubeOn([O.clone(), on(-.13, .13 * s, .075), on(-.10, .30 * s, .062), on(-.03, .435 * s, .045), on(.045, .47 * s, .04), on(.075, .40 * s, .048), on(.04, .24 * s, .07), on(-.06, .09 * s, .075), O.clone()], .0125, 120, 10), M.lace, 'lace'); const tail = [O.clone(), on(-.05, .10 * s, .085), on(.05, .22 * s, .072), on(.17, .33 * s, .045), on(.27, .43 * s, .038)]; this.put(G.laces, tubeOn(tail, .0115, 60, 10), M.lace, 'lace'); { const a = tail[4], d = a.clone().sub(tail[3]).normalize(); this.put(G.laces, tubeOn([a.clone().addScaledVector(d, -.09), a.clone().addScaledVector(d, .008)], .0128, 8, 12), M.aglet, 'lace'); } }
      if (this.cfg.toe !== 'plain') { this.put(G.cap, panel(last, (a, b) => { const g = lerp(-1, 1, b); return [lerp(tc(g), 1, a), g]; }, 120, 110, .018, { a0: 1 }, (a, b, t, g) => PK(xOf(t) - cx(g), [.028, .058], .011), 'dome'), M.cap, 'cap'); for (const d of [.028, .058]) stitch('cap').path(k => { const g = lerp(-.985, .985, k); return at(tOf(cx(g) + d), g, .018); }); }
      this.lin(last, G, t => gc(t), tOf(.44), M);
    } else {
      const tth = tOf(.165), gc = t => { const x = xOf(t); return x >= .165 ? 0 : P.gc(x); };
      const ga = K([.0, .43], [.3, .46], [.6, .475], [.85, .455], [1.0, .39], [1.1, .28], [1.155, .15], [1.175, .0]);
      for (const s of [1, -1]) this.put(G.vamp, panel(last, (a, b) => { const t = a < .5 ? tth * (1 - Math.pow(1 - a * 2, 1.7)) : lerp(tth, 1, a * 2 - 1); return [t, s * lerp(gc(t), 1, b)]; }, 200, 60, .004, {}), M.vamp, 'vamp');
      const loop = []; for (let i = 0; i <= 120; i++) { const u = lerp(-1, 1, i / 120), x = lerp(-1.5, .165, 1 - Math.pow(Math.abs(u), 2)), t = tOf(x), g = Math.sign(u) * P.gc(x); loop.push(S(t, g).addScaledVector(N(t, g || .0001), .004)); }
      this.put(G.vamp, tubeOn(loop, .0185, 260, 10), M.strap, 'strap');
      // apron: the plug, then the gathered hand seam around it
      const xa = 1.172, aP = (a, b) => { const x = lerp(.15, xa, 1 - Math.pow(1 - a, 1.6)); return [tOf(x), lerp(-1, 1, b) * ga(x)]; }; this.put(G.cap, panel(last, aP, 100, 60, .012, {}, null, 'dome'), M.apron, 'apron');
      const seam = k => { const u = lerp(-1, 1, k), x = lerp(.06, xa + .003, 1 - Math.pow(Math.abs(u), 2.3)), g = Math.sign(u) * ga(x); return [tOf(x), g]; }, sp = []; for (let i = 0; i <= 160; i++) { const [t, g] = seam(i / 160); sp.push(S(t, g).addScaledVector(N(t, g), .014)); }
      this.put(G.cap, tubeOn(sp, .0215, 900, 10, false, k => 1 + .16 * Math.sin(k * 2 * PI * 74)), M.apron, 'apron');
      const c = new THREE.CatmullRomCurve3(sp, false, 'centripetal'); for (let i = 1; i < 74; i++) { const k = i / 74 - .25 / 74, p = c.getPointAt(k), d = c.getTangentAt(k), [t, g] = [0, 0]; const up = new THREE.Vector3(.0, 1, 0).addScaledVector(d, -d.y).normalize(), side = d.clone().cross(up).normalize(); const n = up.clone(); const a = p.clone().addScaledVector(side, -.026).addScaledVector(n, .012), b = p.clone().addScaledVector(side, .026).addScaledVector(n, .012); stitch('cap').add(a, b, n, .006); }
      if (this.cfg.toe !== 'plain') { // penny strap
        const x0 = g => .235 + .10 * g * g, x1 = g => .455 + .02 * g * g - .05 * smooth(.6, 1, Math.abs(g)); const sO = (a, b, t, g) => .02 * (1 - smooth(.55, .9, Math.abs(g)));
        this.put(G.quarter, panel(last, (a, b) => { const g = lerp(-.985, .985, b); return [tOf(lerp(x0(g), x1(g), a)), g]; }, 24, 90, .030, { a0: 1, a1: 1 }, (a, b, t, g) => sO(a, b, t, g) + PK(a, [.11, .89], .03), 'top'), M.strap, 'strap');
        for (const f of [.11, .89]) stitch('quarter').path(k => { const g = lerp(-.97, .97, k), t = tOf(lerp(x0(g), x1(g), f)); return at(t, g, .030 + sO(0, 0, 0, g)); });
        const slot = (u, r) => { const a = u * 2 * PI, gg = Math.cos(a) * .155 * r, w = (.030 + .018 * Math.pow(Math.abs(Math.cos(a)), 6)) * r; return at(tOf(.345 + Math.sin(a) * w * 1.0), gg, .0525); };
        const sg = grid(4, 48, (i, j) => { const e = slot(j / 48, i / 4 + .001); return { p: e.p.addScaledVector(e.n, .001), u: 0, v: 0 }; }); const sm = this.put(G.quarter, sg, M.hole, 'strap'); sm.castShadow = false; const lp = []; for (let j = 0; j < 40; j++) lp.push(slot(j / 40, 1.04).p); this.put(G.quarter, tubeOn(lp, .0065, 120, 6, true), M.strap, 'strap');
      }
      stitch('vamp').path(k => { const u = lerp(-1, 1, k), x = lerp(-1.44, .10, 1 - Math.pow(Math.abs(u), 2)), g = Math.sign(u || 1) * (P.gc(x) + .075); return at(tOf(x), g, .004); });
      const bs = .045; this.put(G.vamp, panel(last, (a, b) => { const t = lerp(-bs, bs, a) * lerp(.9, 1.6, b); return [t, lerp(P.gc(xOf(Math.abs(t))) + .004, 1, b)]; }, 24, 40, .016, { a0: 1, a1: 1 }), M.vamp, 'vamp');
      this.lin(last, G, gc, tOf(.5), M);
    }
    for (const k in st) { const m = st[k].mesh(M.thread); m.userData.part = 'thread'; G[k].add(m); }
    // bottom
    const ol = outline(last), yf = P.yb, e = derby ? .066 : .030, th = derby ? .062 : .05;
    if (derby) { this.put(G.welt, ringSolid(ol, [[-.10, .004], [e - .010, .006], [e, .0], [e + .001, -.012], [e - .004, -.020], [-.1, -.022]], yf), M.edge, 'edge'); const w = new Stitches(), Q = ol.pts.length; w.path(k => { const f = lerp(12, Q - 13, k), i = Math.floor(f), r = f - i, p = ol.pts[i].clone().lerp(ol.pts[Math.min(Q - 1, i + 1)], r), n = ol.nor[i]; return { p: new THREE.Vector3(p.x + n.x * (e - .027), yf(p.x) + .006, p.y + n.y * (e - .027)), n: new THREE.Vector3(0, 1, 0) }; }, .031, .008); const m = w.mesh(M.thread); m.userData.part = 'thread'; G.welt.add(m); }
    const y0 = derby ? -.021 : .004; const s1 = ringSolid(ol, [[-.02, y0], [e - .012, y0], [e - .002, y0 - .008], [e, y0 - th * .5], [e - .006, y0 - th + .008], [e - .02, y0 - th], [-.05, y0 - th]], yf); this.put(G.sole, s1, M.edge, 'edge');
    const un = ringSolid(ol, [[e - .03, y0 - th - .0015], [e - .031, y0 - th - .002]], yf); this.put(G.sole, un, M.sole, 'edge');
    // heel: stacked lifts
    const hb = -.78, H = []; for (let i = 0; i < ol.pts.length; i++) { const p = ol.pts[i]; if (p.x < hb) H.push(p.clone().addScaledVector(ol.nor[i], e - .004)); }
    const iS = H.findIndex((p, i) => i > 0 && p.distanceTo(H[i - 1]) > .2); const loop = [...H.slice(iS), ...H.slice(0, iS)]; const a0 = loop[loop.length - 1], b0 = loop[0]; for (let i = 1; i < 14; i++) { const k = i / 14; loop.push(new THREE.Vector2(lerp(a0.x, b0.x, k) - .045 * Math.sin(k * PI), lerp(a0.y, b0.y, k))); }
    const cx = -1.14, lifts = derby ? 4 : 3, rows = []; for (let i = 0; i < lifts; i++) { const k0 = i / lifts, k1 = (i + 1) / lifts; rows.push([k0, .994, i], [k0 + .012, 1, i], [k1 - .012, 1, i], [k1, .994, i]); }
    const base = x => yf(x) + y0 - th; const hg = grid(rows.length - 1, loop.length, (i, j) => { const p = loop[j % loop.length], [k, sc] = rows[i], tp = lerp(1, .955, k) * sc; return { p: new THREE.Vector3(cx + (p.x - cx) * tp, lerp(base(p.x), 0.001, k), p.y * tp), u: j * .026, v: k * .32, c: sc < 1 ? .45 : 1 }; }, {}); this.put(G.heel, hg, M.edge, 'edge');
    const sh = new THREE.Shape(loop.map(p => new THREE.Vector2(cx + (p.x - cx) * .953, p.y * .953))), fg = new THREE.ShapeGeometry(sh); fg.rotateX(PI / 2); this.put(G.heel, fg, M.rubber, 'edge'); const tg = new THREE.ShapeGeometry(new THREE.Shape(loop.map(p => p.clone()))); tg.rotateX(PI / 2); { const q = tg.attributes.position; for (let i = 0; i < q.count; i++) q.setY(i, base(q.getX(i)) - .001); tg.computeVertexNormals(); } this.put(G.heel, tg, M.edge, 'edge');
    this.edgeH = ol; const mirrorless = 1; this.dots = { laces: S(tOf(.1), 0), cap: S(tOf(1.15), .2), quarter: S(tOf(-.7), .85), insole: new THREE.Vector3(-.4, .3, .28), welt: new THREE.Vector3(.7, .08, .55), sole: new THREE.Vector3(.2, .05, .45), heel: new THREE.Vector3(-1.1, .15, .36) };
  }
  lin(last, G, gc, tEnd, M) {
    const { S, N, P } = last; for (const s of [1, -1]) { const g = grid(90, 40, (i, j) => { const t = tEnd * i / 90, g0 = gc(t), gg = s * lerp(g0, 1, j / 40); const p = S(t, gg).addScaledVector(N(t, gg), -.016 * Math.min(1, j / 2)); const w = last.uv('side', t, gg); return { p, u: w[0], v: w[1], c: lerp(1, .55, j / 40) }; }); this.put(G.lining, g, M.lining, 'lining'); }
    const ins = grid(80, 20, (i, j) => { const t = lerp(.004, .996, i / 80), x = xOf(t), k = lerp(-1, 1, j / 20), w = (k > 0 ? wL(x) : wM(x)) * heelC(x) * toeC(x) * .87; return { p: new THREE.Vector3(x, P.yb(x) + .02 + .03 * Math.pow(Math.abs(k), 4), zc(x) + k * w), u: x, v: k * w, c: lerp(1, .5, smooth(-.4, .3, x)) }; }, { flip: true }); this.put(G.insole, ins, M.lining, 'lining').receiveShadow = false;
  }
  initials() {
    if (this.ini) { this.ini.geometry.dispose(); this.ini.removeFromParent(); this.ini = null; } const s = (this.cfg.initials || '').slice(0, 3); if (!s) return;
    const c = document.createElement('canvas'); c.width = 384; c.height = 192; const x = c.getContext('2d'); x.font = '400 128px "Playfair Display", Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; try { x.letterSpacing = '10px'; } catch (e) { } x.fillText(s, 197, 104);
    const t = new THREE.CanvasTexture(c); t.anisotropy = 8; this.mats.foil.map = t; this.mats.foil.color.set(this.cfg.foil); this.mats.foil.needsUpdate = true;
    const { S, N } = this.last, off = this.cfg.model === 'derby' ? .023 : .006, x0 = -1.16, x1 = -.72; const g = grid(24, 12, (i, j) => { const xx = lerp(x0, x1, i / 24), tt = tOf(xx), gg = lerp(.955, .80, j / 12); return { p: S(tt, gg).addScaledVector(N(tt, gg), off), u: i / 24, v: j / 12 }; });
    this.ini = new THREE.Mesh(g, this.mats.foil); this.ini.userData.part = 'initials'; this.parts.quarter.add(this.ini); if (this.cfg.model !== 'derby') this.parts.vamp.add(this.ini);
  }
  flash(part, k) { const m = { vamp: 'vamp', cap: 'cap', quarter: 'quarter', apron: 'apron', strap: 'strap', thread: 'thread', lace: 'lace', lining: 'lining', edge: 'edge' }[part]; for (const n in this.mats) if (this.mats[n].emissive) { this.mats[n].emissive.set('#c9a876'); this.mats[n].emissiveIntensity = n === m ? k : 0; } }
  explode(k) {
    const y = { laces: 1.12, cap: .62, quarter: .62, vamp: .62, lining: .62, insole: .30, welt: .10, sole: -.12, heel: -.34 }, x = { cap: .34, laces: .02 };
    for (const n in this.parts) { this.parts[n].position.set((x[n] || 0) * k, (y[n] || 0) * k, 0); }
  }
}

const all = (c, f = 'calf') => ({ vamp: [c, f], cap: [c, f], quarter: [c, f], apron: [c, f], strap: [c, f] });
export const PRESETS = {
  essential: { ...DEFAULT },
  cognac: { ...DEFAULT, ...all('#7a4420'), cap: ['#4f2912', 'calf'], thread: '#d8bf93', lace: '#3a2114', edge: '#a87848' },
  oxblood: { ...DEFAULT, ...all('#5a1f27'), model: 'moccasin', thread: '#2a0f13', edge: '#2a1710' },
  tobacco: { ...DEFAULT, ...all('#8a6240', 'suede'), model: 'moccasin', strap: ['#3f2415', 'calf'], thread: '#e2cfa8', edge: '#a87848', lining: '#c9a77c' },
  spectator: { ...DEFAULT, ...all('#e6dcc8'), cap: ['#15110f', 'patent'], quarter: ['#15110f', 'patent'], thread: '#c9a876', lace: '#15110f' },
  midnight: { ...DEFAULT, ...all('#1a2233', 'patent'), toe: 'plain', thread: '#1a2233', lace: '#11151f' },
};
