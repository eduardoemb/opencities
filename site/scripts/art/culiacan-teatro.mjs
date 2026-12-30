// The Teatro Pablo de Villavicencio and its cultural center on the Malecón Viejo of Culiacán, for culiacan.mjs: the hall and stage tower, the office wing with the red roof, the front building with its curved wall, the glass hall on Calle Buelna, and the Ágora with its seats and the square between them.
// Outlines are from OpenStreetMap (ODbL). The rest was measured in two aerial photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) at https://www.sinaloa360.com/orquesta-sinfonica-sinaloa-las-artes-ossla/, with cameras fitted to the outlines, and in FAL56's photo of the Ágora on Wikimedia Commons (CC BY-SA 4.0). The south side shows small in an aerial at https://www.sinaloa360.com/catedral-de-culiacan/.
// No open photo shows the east side, so its walls are plain. Signs, banners, murals and sculptures are left out. Keep them so.
const { PI, cos, sin, sqrt, min, max, abs, hypot, floor, ceil, round: near } = Math;

const CREAM = "paint #d3c0ab", RIB = "paint #cdbaa5", BAND = "paint #dccdb9", PANEL = "paint #d9cfbd", PANEL2 = "paint #d0c6b4", SMOOTH = "paint #dbd4c6", PALE = "paint #dedad1", WHITE = "paint #f0eade", PINK = "paint #e5d8cb";
const RED = "paint #8d2f3c", POLE = "paint #7a2a36", ROOF = "concrete #77747a", MEMBRANE = "concrete #cfcdcc", MINT = "paint #b2d2c3", SCREEN = "paint #cda988";
const GLASS = "glass #4a4038", GLASS2 = "glass #3a3f45", WARMGLASS = "glass #75634b", BRONZE = "metal #57493c", STEEL = "metal #e2e3e1", GRAY = "paint #a39e97", DARK = "dull #35302d", MACHINE = "metal #c3c5c4", LAMP = "lamp #ffd79a", SODIUM = "lamp #ffb95e";
const PAVER = "stone #a98579", PAVER2 = "stone #9c786d", LEDGE = "concrete #d0c9c1", SEAT = "concrete #b8afa6", TILE = "stone #6f625b", CONCRETE = "concrete #bcaea6", CURB = "concrete #c9c0b4", BARK = "dull #85725f", SOIL = "dull #77614b";
const CROWN = ["planting #587638", "planting #64823e", "planting #4f6c33"], PALM = ["planting #6f9148", "planting #5d7f3e"], SHRUB = ["planting #5d7f42", "planting #70904b", "planting #86984f"];

/** Heights of the map's ground differ by 6 m from the river to Calle Buelna, where the photos show a nearly level place. So each building stands on a level of its own. */
const LOBBY = 28, HALL = 44.4, STAGE = 48.7, WING = 42.6, YARD = 43.3, OFFICE = 29.4, FRONT = 28.2, GLASSY = 30.8, AGORA = 28.95, LANDING = 30.6;

// Outlines in meters east and north of the map's center, counterclockwise.
const T0 = [3168.5, 1425], T1 = [3161.3, 1435.6], T2 = [3143.4, 1434.1], T3 = [3135.6, 1418], T5 = [3144.9, 1405.5], T8 = [3167.7, 1406.3], T9 = [3163.6, 1414];
const HALLS = [T0, T1, T2, T3, T5, T8, T9], TOWER = [T5, [3145.1, 1388.6], [3170.3, 1391.9], T8];
const BACK = [T9, T8, [3185.6, 1405.2], [3185.4, 1417.6], [3176.4, 1418.8], [3171.4, 1420.9], T0], SERVICE = [T8, [3170.3, 1391.9], [3185.4, 1390.4], [3185.6, 1405.2]];
const OFFICES = [[3146.8, 1385.9], [3145.5, 1384.4], [3144.8, 1382.2], [3144.4, 1379], [3144.2, 1375.9], [3143.4, 1350.8], [3149.6, 1347.7], [3156.2, 1350.3], [3158.3, 1347.6], [3166.3, 1349.4], [3165.4, 1391.2], [3146.8, 1388.8]];
const ANNEX = [[3166.3, 1350.1], [3174.4, 1351], [3171, 1383.4], [3165.6, 1382.7]], LOW = [[3174.4, 1351], [3193.7, 1353.1], [3190.3, 1385.7], [3171, 1383.4]];
const LOWER = [[3092.6, 1386.5], [3103.6, 1383], [3109.4, 1379.4], [3114.2, 1380.8], [3118.4, 1393.2], [3115.4, 1398.6], [3114.7, 1408.6], [3117.3, 1412.6], [3118.2, 1418.9], [3117.4, 1421.4], [3110.1, 1424.7], [3109.4, 1423.5], [3100.4, 1426.5], [3096.3, 1425], [3094.9, 1426.1], [3095.3, 1428.3], [3090.6, 1430.2], [3086.4, 1427.2], [3088.7, 1415.6], [3089.4, 1401.9], [3091.4, 1399.2]];
const UPPER = [[3092.45, 1386.35], [3103.6, 1382.85], [3105.7, 1386], [3111.5, 1391], [3115.2, 1398.6], [3114.7, 1408.6], [3116.9, 1412.6], [3116.8, 1419.4], [3113, 1421.1], [3111.3, 1420], [3104.3, 1423.3], [3094.8, 1416.9], [3088.55, 1415.6], [3089.25, 1401.8], [3091.25, 1399.1]];
const DRUM = [[3115.8, 1392.1], [3109.4, 1395.4], [3104.6, 1390.6], [3105.6, 1383.8], [3110.8, 1381.8], [3115.6, 1386.6]];
const STREET = [[3100, 1342.7], [3129.3, 1346.6], [3132, 1351.6], [3130.7, 1361.9], [3128.5, 1364.3], [3111, 1362.3], [3111.3, 1364.2], [3108.2, 1368.4], [3096.1, 1366.2], [3095, 1361.4], [3097.7, 1356.5], [3099.1, 1350.5], [3096.9, 1346.2]];
/** The Ágora's stage, which OpenStreetMap has as a square of 10 m. */
const DAIS = [[3117.7, 1398.9], [3126.6, 1395.1], [3130.5, 1404.4], [3121.7, 1408.2]];
/** The curved canopy over the way in: its corners, from the east end over the river side to the hall's own wall. */
const CANOPY = [[3175, 1433.7], [3171.5, 1439], [3138.6, 1435.9], [3137.9, 1423.4]];
const PORTAL = [[3142.6, 1390.4], [3141.1, 1388.2], [3139.7, 1386.1], [3138.7, 1384.4], [3138.2, 1382.6], [3137.9, 1380.2], [3137.7, 1377.8], [3137.6, 1376.2], [3137.6, 1374.4], [3137.9, 1372.4]];
const ARC = [[3090.6, 1430.3], [3091, 1431.6], [3093, 1433.2], [3096, 1434], [3099.6, 1433.6], [3102.9, 1432.4], [3106.3, 1430], [3108.6, 1427.4], [3110.1, 1424.8]];

const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); };
const gap = (a, b) => hypot(b[0] - a[0], b[1] - a[1]), between = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function tools(K) {
  const P = (x, y, h) => [x, h, -y];
  /** Four or three corners, turned to look along `d` (x, up, z). */
  const face = (t, m, d, ...q) => { const n = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])), r = n[0] * d[0] + n[1] * d[1] + n[2] * d[2] >= 0 ? q : [...q].reverse(); if (r.length === 3) t.tri(m, ...r); else t.quad(m, ...r); };
  /** Moves the sides of a ring out by `d`, or in when it is negative. With `open`, a line whose right side is out. */
  const offset = (ring, d, open = false) => ring.map((p, i) => {
    const n = ring.length, one = (a, b) => { const l = gap(a, b) || 1; return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; }, a = open && !i ? null : one(ring[(i + n - 1) % n], p), b = open && i === n - 1 ? null : one(p, ring[(i + 1) % n]), u = a ?? b, v = b ?? a, k = max(0.3, 1 + u[0] * v[0] + u[1] * v[1]);
    return [p[0] + ((u[0] + v[0]) * d) / k, p[1] + ((u[1] + v[1]) * d) / k];
  });
  /** A side from a to b, with the outside on its right. W(x, o, h) is x meters along it, o out and h up. */
  const side = (a, b) => { const l = gap(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [d[1], -d[0]]; return { l, d, n, out: [n[0], 0, -n[1]], along: [d[0], 0, -d[1]], W: (x, o, h) => P(a[0] + d[0] * x + n[0] * o, a[1] + d[1] * x + n[1] * o, h) }; };
  const box = (t, m, w, x0, x1, o0, o1, h0, h1) => { const c = [[x0, o0], [x1, o0], [x1, o1], [x0, o1]], ring = (h) => c.map(([x, o]) => w.W(x, o, h)).reverse(); t.skin(m, [ring(h0), ring(h1)], { base: true }); };
  /** A wall with square holes in it, [x0, x1, h0, h1]. Large walls are laid in pieces, so that shade falls evenly. `rib` draws the grooves of its panels. */
  const wall = (t, m, a, b, h0, h1, { holes = [], deep = 0.3, reveal = m, rib = 0, ribs = RIB, part = 5 } = {}) => {
    const w = side(a, b), cuts = (lo, hi, list) => { const c = [lo, hi, ...list.filter((v) => v > lo + 1e-3 && v < hi - 1e-3)].sort((p, q) => p - q).filter((v, i, r) => !i || v - r[i - 1] > 1e-3); return c.flatMap((v, i) => { if (!i) return [v]; const n = max(1, ceil((v - c[i - 1]) / part)); return Array.from({ length: n }, (_, k) => c[i - 1] + ((v - c[i - 1]) * (k + 1)) / n); }); };
    const xs = cuts(0, w.l, holes.flatMap((q) => [q[0], q[1]])), hs = cuts(h0, h1, holes.flatMap((q) => [q[2], q[3]]));
    for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < hs.length; j++) { const x = (xs[i] + xs[i + 1]) / 2, h = (hs[j] + hs[j + 1]) / 2; if (holes.some((q) => x > q[0] && x < q[1] && h > q[2] && h < q[3])) continue; face(t, m, w.out, w.W(xs[i], 0, hs[j]), w.W(xs[i + 1], 0, hs[j]), w.W(xs[i + 1], 0, hs[j + 1]), w.W(xs[i], 0, hs[j + 1])); }
    for (const [x0, x1, y0, y1] of holes) { const q = (x, h) => [w.W(x, 0, h), w.W(x, -deep, h)], back = w.along.map((v) => -v), pairs = [[[x0, y0], [x0, y1], w.along], [[x1, y0], [x1, y1], back], [[x0, y0], [x1, y0], [0, 1, 0]], [[x0, y1], [x1, y1], [0, -1, 0]]]; for (const [c, e, d] of pairs) { const [p, p2] = q(...c), [r, r2] = q(...e); face(t, reveal, d, p, r, r2, p2); } }
    if (rib) for (let x = rib / 2; x < w.l; x += rib) { let from = h0; const stops = holes.filter((q) => x > q[0] - 0.12 && x < q[1] + 0.12).sort((p, q) => p[2] - q[2]); for (const q of [...stops, [0, 0, h1, h1]]) { if (q[2] - from > 0.3) { const [c, e] = [x - 0.06, x + 0.06], y0 = from, y1 = q[2]; face(t, ribs, w.out, w.W(c, 0.03, y0), w.W(e, 0.03, y0), w.W(e, 0.03, y1), w.W(c, 0.03, y1)); face(t, ribs, w.along.map((v) => -v), w.W(c, 0, y0), w.W(c, 0.03, y0), w.W(c, 0.03, y1), w.W(c, 0, y1)); face(t, ribs, w.along, w.W(e, 0, y0), w.W(e, 0.03, y0), w.W(e, 0.03, y1), w.W(e, 0, y1)); } from = q[3]; } }
    return w;
  };
  /** Glass in a hole, set back, with its frame and `nx` by `ny` panes. */
  const panes = (t, w, [x0, x1, h0, h1], { deep = 0.3, glass = GLASS, frame = BRONZE, nx = 1, ny = 1, bar = 0.07 } = {}) => {
    face(t, glass, w.out, w.W(x0, -deep, h0), w.W(x1, -deep, h0), w.W(x1, -deep, h1), w.W(x0, -deep, h1)); const strip = (a, b, c, d) => face(t, frame, w.out, w.W(a, 0.05 - deep, c), w.W(b, 0.05 - deep, c), w.W(b, 0.05 - deep, d), w.W(a, 0.05 - deep, d));
    for (let i = 0; i <= nx; i++) { const x = x0 + bar / 2 + ((x1 - x0 - bar) * i) / nx; strip(x - bar / 2, x + bar / 2, h0, h1); } for (let j = 0; j <= ny; j++) { const h = h0 + bar / 2 + ((h1 - h0 - bar) * j) / ny; strip(x0, x1, h - bar / 2, h + bar / 2); }
  };
  /** A flat roof behind its parapet. */
  const roof = (t, m, ring, h, { up = 0.5, wide = 0.3, cope = m, top = ROOF } = {}) => { const inn = offset(ring, -wide); ring.forEach((p, i) => { const j = (i + 1) % ring.length, w = side(p, ring[j]); face(t, cope, [0, 1, 0], P(...p, h), P(...ring[j], h), P(...inn[j], h), P(...inn[i], h)); face(t, m, w.out.map((v) => -v), P(...inn[i], h - up), P(...inn[j], h - up), P(...inn[j], h), P(...inn[i], h)); }); K.lid(t, top, inn, h - up); };
  const block = (t, m, ring, h0, h1, top = m) => { ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; face(t, m, side(p, q).out, P(...p, h0), P(...q, h0), P(...q, h1), P(...p, h1)); }); K.lid(t, top, ring, h1); };
  /** A small box on a roof or the ground, turned by `deg` from east. */
  const crate = (t, m, x, y, h, wide, deep, tall, deg = 0) => { const a = (deg * PI) / 180, c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => [x + (cos(a) * u * wide - sin(a) * v * deep) / 2, y + (sin(a) * u * wide + cos(a) * v * deep) / 2]); block(t, m, c, h, h + tall); };
  const pole = (t, m, x, y, rows, n = 8) => t.skin(m, rows.map(([r, h]) => K.round(r, h, n, x, -y)), { cap: true });
  const line = (t, m, pts, w = 0.05, h = w) => { for (let i = 0; i + 1 < pts.length; i++) t.bar(m, P(...pts[i]), P(...pts[i + 1]), w, h); };
  /** A railing of tubes with a mesh of thin wires along a line of [x, y, height]. */
  const railing = (t, pts, high = 1, step = 1.6) => { for (const h of [high, high * 0.55, 0.12]) line(t, STEEL, pts.map(([x, y, z]) => [x, y, z + h]), 0.045); for (let i = 0; i + 1 < pts.length; i++) { const l = gap(pts[i], pts[i + 1]), n = max(1, near(l / step)); for (let k = 0; k <= n; k++) { const q = between(pts[i], pts[i + 1], k / n); t.bar(STEEL, P(...q), P(q[0], q[1], q[2] + high), 0.05); } const m = near(l / 0.32); for (let k = 0; k < m; k++) { const q = between(pts[i], pts[i + 1], (k + 0.5) / m); t.bar(STEEL, P(q[0], q[1], q[2] + 0.12), P(q[0], q[1], q[2] + high * 0.55), 0.015); } } };
  return { P, face, offset, side, box, wall, panes, roof, block, crate, pole, line, railing };
}

// ---------------------------------------------------------------- plants
function plants(K, G, s, l) {
  s.normals ??= new Map(); const { P } = G;
  const lit = (m, q, ns) => { const e = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])), d = ns.map((n) => { const c = hypot(...n) || 1; return n.map((v) => v / c); }), o = e[0] * d[0][0] + e[1] * d[0][1] + e[2] * d[0][2] >= 0 ? [0, 1, 2] : [0, 2, 1]; s.tri(m, ...o.map((i) => q[i])); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...o.flatMap((i) => d[i])); };
  const rod = (m, a, b, r0, r1, n = 5) => { const d = K.sub(b, a), c = hypot(...d) || 1, e = d.map((v) => v / c), q = K.cross(e, abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), Q = hypot(...q), u = q.map((v) => v / Q), w = K.cross(u, e), at = (p, r, k) => p.map((v, i) => v + r * (u[i] * cos((k / n) * 2 * PI) + w[i] * sin((k / n) * 2 * PI))); for (let k = 0; k < n; k++) s.quad(m, at(a, r0, k), at(b, r1, k), at(b, r1, k + 1), at(a, r0, k + 1)); };
  /** Loose leaves around a point, denser at the edge, lit by where they are in the clump. */
  const tuft = (m, c, size, n, seed, leaf = 0.34) => { for (let i = 0; i < n; i++) { const w = hash(seed + i, 5) * 6.28, y = 1.65 * hash(seed + i, 6) - 0.65, z = sqrt(max(0.02, 1 - min(1, abs(y)) ** 2)), d = [z * cos(w), y * 0.8, z * sin(w)], r = size * (0.62 + 0.52 * hash(seed + i, 7)), o = c.map((v, k) => v + d[k] * r), a = hash(seed + i, 9) * 6.28, g = leaf * (0.7 + 0.6 * hash(seed + i, 8)), f = [cos(a) * g, 0.5 * g * (hash(i, seed) - 0.5), sin(a) * g], e = [-sin(a) * g * 0.6, g * (0.5 * hash(i, seed + 3) - 0.4), cos(a) * g * 0.6], q = [[f, 1], [e, 1], [f, -1], [e, -1]].map(([v, k]) => o.map((x, j) => x + v[j] * k)), up = [d[0], d[1] + 0.55, d[2]]; lit(m, q.slice(0, 3), [up, up, up]); lit(m, [q[0], q[2], q[3]], [up, up, up]); } };
  return {
    lit, tuft,
    /** A shade tree of the malecón: a short trunk, a few leaning stems, and small clumps of leaves with sky between them. */
    tree([x, y], high, r, seed, far = true) {
      const g = K.ground(x, y), X = (u, v, h) => P(x + u, y + v, g + h), w0 = hash(seed, 1) * 6.28, fork = min(2.2, high * 0.24), thick = 0.1 + high * 0.013; rod(BARK, X(0, 0, -0.1), X(0, 0, fork), thick * 1.5, thick, 7);
      const list = [[0, 0, 0.86, 0.36]]; for (const [m, d, h, q] of r > 3.6 ? [[5, 0.42, 0.78, 0.34], [9, 0.8, 0.62, 0.29], [8, 0.62, 0.4, 0.28]] : [[5, 0.46, 0.74, 0.36], [8, 0.8, 0.55, 0.31]]) for (let k = 0; k < m; k++) { const w = w0 + d * 3 + ((k + 0.5 * hash(seed, k + m)) / m) * 6.28, e = d * (0.88 + 0.24 * hash(seed, k + 20 + m)); list.push([e * cos(w), e * sin(w), h + 0.13 * (hash(seed, k + 30 + m) - 0.5), q * (0.85 + 0.3 * hash(seed, k + 40 + m))]); }
      list.forEach(([u, v, h, q], j) => {
        const c = X(u * r, v * r, h * high), Q = q * r, m = CROWN[(j + floor(seed)) % 3], n = 6; if (j < 6) rod(BARK, X(0, 0, fork * 0.9), X(u * r * 0.85, v * r * 0.85, h * high - Q * 0.3), thick * 0.55, thick * 0.15, 4);
        // A small soft heart, so that the clump isn't see-through, under loose leaves.
        const rows = [[0.5, -0.42], [0.78, 0.02], [0.46, 0.5]].map(([e, y2], i) => Array.from({ length: n }, (_, k) => { const w = ((k + i * 0.5) / n) * 6.28 + j, o = 1 + 0.5 * (hash(seed + k * 3 + i * 17, j) - 0.5); return [e * o * cos(w), y2 * o, e * o * sin(w)]; })), put = (...d) => lit(m, d.map((p) => c.map((v2, i) => v2 + p[i] * Q)), d.map((p) => [p[0] + u * 0.4, p[1] + 0.35, p[2] - v * 0.4]));
        for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; put([0, -0.5, 0], rows[0][k], rows[0][k2]); put([0, 0.72, 0], rows[2][k], rows[2][k2]); for (let i = 0; i < 2; i++) { put(rows[i][k], rows[i][k2], rows[i + 1][k]); put(rows[i][k2], rows[i + 1][k2], rows[i + 1][k]); } }
        tuft(m, c, Q * 1.02, 20 + near(Q * 9), seed * 13 + j * 31, 0.34 + 0.05 * Q);
      });
      if (far) l.skin(CROWN[floor(seed) % 3], [[r * 0.95, 0.5], [r * 0.55, 0.95]].map(([e, h]) => K.round(e, g + high * h, 3, x, -y)));
    },
    /** A fan palm: a thin trunk under a round head of stiff leaves. */
    palm([x, y], high, r, seed) {
      const g = K.ground(x, y), c = P(x, y, g + high - r * 0.5); rod(BARK, P(x, y, g), c, 0.24, 0.15, 7); s.skin("dull #9b8460", [[0.18, high - r * 0.5 - 1.5], [0.42, high - r * 0.5 - 0.5], [0.2, high - r * 0.5]].map(([q, h]) => K.round(q, g + h, 7, x, -y)), { cap: false });
      for (let k = 0; k < 30; k++) { const w = k * 2.4 + seed, el = 1.35 - (2 * k) / 29, m = PALM[k % 2], d = [cos(w) * cos(el), sin(el), sin(w) * cos(el)], e = c.map((v, i) => v + d[i] * r * 0.55), q = [-sin(w), 0, cos(w)]; s.bar("dull #7f8f4c", c, e, 0.04); for (let j = 0; j < 7; j++) { const a = (j - 3) * 0.36, f = [0, 1, 2].map((i) => d[i] * cos(a) + q[i] * sin(a)), tip = e.map((v, i) => v + f[i] * r * 0.55 - (i === 1 ? 0.18 * r * (1 - el / 3) : 0)), n = [0, 1, 2].map((i) => d[i] * sin(a) * -0.09 + q[i] * cos(a) * 0.09); lit(m, [e.map((v, i) => v + n[i]), e.map((v, i) => v - n[i]), tip], [0, 1, 2].map(() => [d[0] * 0.6, d[1] + 0.6, d[2] * 0.6])); } }
      if (high > 6) l.skin(PALM[0], [K.round(r * 0.8, c[1] - 0.4, 4, x, -y), K.round(r * 0.3, c[1] + r * 0.7, 4, x, -y)], { base: true });
    },
    shrub([x, y], r, seed, h = K.ground(x, y)) { tuft(SHRUB[floor(hash(seed, 2) * 3)], P(x, y, h + r * 0.5), r, 16 + near(r * 14), seed, 0.2 + r * 0.08); },
  };
}

// ---------------------------------------------------------------- the buildings
/** Hall, stage tower, offices, front building and glass hall: everything that people walk around. */
export function buildings(K) {
  const s = K.shape(), light = K.shape(), G = tools(K), { P, face, offset, side, box, wall, panes, roof, block, crate, pole, line } = G;
  theater(); offices(); front(); street(); stageWall();
  return { s, light, at: [3138, 1436] };

  function theater() {
    const foot = 26.6;
    HALLS.forEach((p, i) => { const q = HALLS[(i + 1) % 7]; if (i === 4) return wall(s, CREAM, p, q, HALL - 0.6, HALL); wall(s, CREAM, p, q, foot, HALL, { rib: i < 4 ? 1.5 : 0 }); }); roof(s, CREAM, HALLS, HALL, { cope: BAND }); block(light, CREAM, HALLS, foot, HALL, ROOF);
    TOWER.forEach((p, i) => { const q = TOWER[(i + 1) % 4]; wall(s, CREAM, p, q, i === 0 ? foot : HALL - 6, STAGE, { rib: i === 0 || i === 3 ? 1.5 : 0 }); }); roof(s, CREAM, TOWER, STAGE, { cope: BAND, top: "concrete #7d7a7f" }); block(light, CREAM, TOWER, foot, STAGE, ROOF);
    // The first stretch of the tower's west wall stands a little back, up to its own ledge.
    { const w = side(TOWER[0], TOWER[1]); box(s, CREAM, w, 0, 1.2, -0.2, 0.14, foot, STAGE + 0.18); for (const x of [3.2, 6.4]) box(s, RIB, w, x, x + 0.18, 0, 0.09, 34, STAGE); }
    // The wing behind, with the service yard whose walls are pale green inside.
    BACK.forEach((p, i) => { if (i < 2 || i > 5) return; wall(s, CREAM, p, BACK[(i + 1) % 7], foot, WING); }); roof(s, CREAM, BACK, WING, { cope: WHITE, top: "concrete #827d80", up: 0.6 }); block(light, CREAM, BACK, foot, WING, ROOF);
    SERVICE.forEach((p, i) => { const q = SERVICE[(i + 1) % 4]; if (!i) return; const w = wall(s, CREAM, p, q, foot, i === 1 ? YARD - 4 : YARD); if (i > 1 || i === 1) wall(s, MINT, p, q, i === 1 ? YARD - 4 : YARD - 0.01, YARD); box(s, MINT, w, 0, w.l, -0.25, 0, YARD - 0.02, YARD + 0.06); face(s, MINT, w.out.map((v) => -v), w.W(0, -0.25, YARD - 3), w.W(w.l, -0.25, YARD - 3), w.W(w.l, -0.25, YARD), w.W(0, -0.25, YARD)); }); K.lid(s, ROOF, offset(SERVICE, -0.2), YARD - 3); block(light, CREAM, SERVICE, foot, YARD, ROOF);
    // On the wing's roof: a raised slab, dark skylights along the hall, machines and a frame of white pipes.
    const h = WING - 0.6; block(s, BAND, [[3172, 1417], [3170.4, 1411.6], [3175.6, 1410.3], [3177.6, 1415.8]], h, h + 0.7, CONCRETE); for (let k = 0; k < 4; k++) { const [x, y] = between([3169, 1420.4], [3165.6, 1410.6], k / 3); crate(s, DARK, x + 1.3, y - 0.3, h, 1.5, 0.8, 0.45, 72); }
    for (const [x, y, a, b, c] of [[3183.2, 1409.5, 2.4, 1.8, 1.5], [3179.6, 1407.6, 1.8, 1.5, 1.3], [3176, 1399, 2.6, 1.8, 1.6], [3180.5, 1401.6, 2.2, 1.7, 1.4], [3175.4, 1404, 1.9, 1.6, 1.2], [3181.4, 1396.4, 2.4, 1.8, 1.5]]) { const base = y > 1405.6 ? h : YARD - 3; crate(s, MACHINE, x, y, base, a, b, c, -5); crate(s, DARK, x, y, base + c, a * 0.55, b * 0.6, 0.08, -5); }
    for (const [a, b] of [[[3184, 1411], [3184, 1406.6]], [[3181.4, 1411], [3181.4, 1406.6]]]) line(s, WHITE, [[...a, h], [...a, h + 2.4], [...b, h + 2.4], [...b, h]], 0.12); for (const y of [1411, 1406.6]) line(s, WHITE, [[3184, y, h + 2.4], [3181.4, y, h + 2.4]], 0.12); line(s, WHITE, [[3181.4, 1408.8, h + 1.2], [3172, 1412.2, h + 0.9], [3164.4, 1413.6, HALL + 0.15]], 0.16); line(s, WHITE, [[...T9, HALL + 0.15], [...T0, HALL + 0.15], [...T1, HALL + 0.15]].map(([x, y, z]) => [x - 0.2, y - 0.1, z]), 0.16);
    // On the hall's roof: two fans on a white base, a pipe, and a row of small vents.
    { const r = HALL - 0.5; crate(s, WHITE, 3142.6, 1417.8, r, 3, 1.5, 0.35, 25); for (const [x, y] of [[3141.8, 1417.3], [3143.6, 1418.3]]) { pole(s, MACHINE, x, y, [[0.55, r + 0.35], [0.6, r + 1], [0.35, r + 1.25]], 10); } pole(s, WHITE, 3144.6, 1416.4, [[0.3, r], [0.3, r + 1.4], [0.45, r + 1.45], [0.45, r + 1.7]], 8); for (let k = 0; k < 7; k++) { const [x, y] = between([3157.4, 1413.8], [3147, 1416.2], k / 6); crate(s, WHITE, x, y, r, 0.6, 0.45, 0.3, -12); } crate(s, WHITE, 3160, 1409.4, r, 1.2, 0.9, 0.5); }
    // On the tower: a dish of wire mesh on its mast, and a small hatch.
    { const [x, y, h1] = [3158.6, 1396.4, STAGE - 0.5]; pole(s, STEEL, x, y, [[0.1, h1], [0.08, h1 + 2]], 6); const n = [-0.62, 0.6, -0.5], c = P(x, y, h1 + 2.5), u = [0.63, 0, -0.78], v = K.cross(n, u), ring = (r, d) => Array.from({ length: 16 }, (_, i) => c.map((q, k) => q + r * (u[k] * cos((i / 16) * 2 * PI) + v[k] * sin((i / 16) * 2 * PI)) + n[k] * d)), a = ring(1.7, 0.45), b = ring(0.9, 0.12); for (let i = 0; i < 16; i++) { const j = (i + 1) % 16; for (const d of [1, -1]) { face(s, "metal #a59c98", n.map((q) => q * d), a[i], a[j], b[j], b[i]); face(s, "metal #a59c98", n.map((q) => q * d), b[i], b[j], c); } s.bar(STEEL, a[i], a[j], 0.05); } s.bar(STEEL, c, c.map((q, k) => q + n[k] * 1.3), 0.04); crate(s, WHITE, 3151, 1396.8, h1, 1.4, 1, 0.35, 8); }
    // Behind the way in: glass doors under the canopy, as wide as the two walls there.
    for (const [i, x0, x1] of [[1, 0.6, 17.4], [2, 0.5, 9.4]]) { const w = side(HALLS[i], HALLS[i + 1]), n = near((x1 - x0) / 1.4); box(s, GLASS2, w, x0, x1, 0, 0.09, LOBBY, 30.7); for (let k = 0; k <= n; k++) box(s, BRONZE, w, x0 + ((x1 - x0) * k) / n - 0.04, x0 + ((x1 - x0) * k) / n + 0.04, 0.05, 0.14, LOBBY, 30.7); for (const y of [LOBBY + 0.05, 30.25, 30.65]) box(s, BRONZE, w, x0, x1, 0.05, 0.13, y, y + 0.08); }
    // A steel stair in a cage of white tubes, in the corner between the tower and the offices, on a walled base with one sunken panel.
    const BASE = [[3145.2, 1399.2], [3142.3, 1399], [3142.3, 1390.2], [3146.6, 1388.7]], F0 = 33.9; block(s, CREAM, BASE, 28, F0, SOIL); { const w = side(BASE[1], BASE[2]); for (const [x0, x1, h0, h1] of [[1, 7.8, 31.5, 31.65], [1, 7.8, 33.1, 33.25], [1, 1.15, 31.5, 33.25], [7.65, 7.8, 31.5, 33.25]]) box(s, BAND, w, x0, x1, 0, 0.08, h0, h1); } block(light, CREAM, BASE, 28, F0);
    const cage = (x0, x1, y0, y1, top, every) => { for (const y of [y0, (y0 + y1) / 2, y1]) for (const x of [x0, x1]) line(s, STEEL, [[x, y, F0], [x, y, top]], 0.13); for (const x of [x0, x1]) line(s, STEEL, [[x, y0, top], [x, y1, top]], 0.13); for (const y of [y0, (y0 + y1) / 2, y1]) line(s, STEEL, [[x0, y, top], [x1, y, top]], 0.1); for (let h = F0 + every; h < top - 1; h += every) { line(s, STEEL, [[x0, y0, h], [x0, y1, h]], 0.08); line(s, STEEL, [[x0, y0, h + 1], [x0, y1, h + 1]], 0.05); } }; cage(3142.8, 3145.2, 1388.4, 1392, 46.4, 2.4); cage(3142.7, 3144.6, 1393.4, 1396.8, 43.6, 4.8);
    for (let k = 0; k < 4; k++) { const h = F0 + k * 2.4, [a, b] = k % 2 ? [1391.2, 1389.2] : [1389.2, 1391.2], [x0, x1] = k % 2 ? [3144.1, 3145] : [3143, 3143.9]; for (const x of [x0, x1]) line(s, STEEL, [[x, a, h], [x, b, h + 2.4]], 0.07, 0.2); for (let j = 1; j < 9; j++) { const y = a + ((b - a) * j) / 9; s.bar(STEEL, P(x0, y, h + 0.267 * j), P(x1, y, h + 0.267 * j), 0.26, 0.04); } line(s, STEEL, [[x0, a, h + 1], [x0, b, h + 3.4]], 0.05); crate(s, STEEL, 3144, b + (k % 2 ? -0.4 : 0.4), h + 2.36, 2.2, 0.8, 0.06); }
    for (const [h0, h1] of [[36.3, 41.1], [38.7, 43.4]]) for (const x of [3142.8, 3144.4]) line(s, STEEL, [[x, 1396.6, h0], [x, 1392, h1]], 0.09, 0.16);
    light.quad("metal #cfc8bf", P(3142.8, 1392, 33.9), P(3142.8, 1388.4, 33.9), P(3142.8, 1388.4, 46.4), P(3142.8, 1392, 46.4));
  }

  function offices() {
    const g = OFFICE, top = g + 15.4, foot = 29.6, n = OFFICES.length, W0 = OFFICES[4], slots = [0.6, 3.4, 6.2, 8.9, 11.5].map((x) => [x, x + 1.7, g + 2, g + 13.7]), panesAt = [[3.1, 6.1], [7, 10], [11.4, 14.4]].map(([a, b]) => [17.5, 19.6, g + a, g + b]);
    OFFICES.forEach((p, i) => {
      const q = OFFICES[(i + 1) % n], l = gap(p, q);
      if (i === 4) { const w = wall(s, CREAM, p, q, foot, top, { holes: [...slots, ...panesAt, [14.4, 15.5, g + 1.2, g + 3.6]], deep: 0.45 }); for (const o of slots) panes(s, w, o, { deep: 0.45, nx: 2, ny: 9 }); for (const o of panesAt) panes(s, w, o, { deep: 0.45, nx: 2, ny: 2, bar: 0.12 }); panes(s, w, [14.4, 15.5, g + 1.2, g + 3.6], { deep: 0.45, glass: DARK }); box(s, DARK, w, 15.95, 16.07, 0, 0.1, g + 1, top - 0.2);
        // Piers with a sharp edge between the tall windows, which give the roof its notches.
        for (const x of [0.02, ...slots.map((o) => o[1])]) { const wide = x < 0.1 ? 0.58 : 1, a = (h) => [w.W(x, 0, h), w.W(x + wide, 0, h), w.W(x + wide * 0.75, 0.55, h)], [b, c] = [a(foot), a(top)]; for (const [j, k] of [[0, 2], [2, 1]]) face(s, j ? BAND : CREAM, j ? w.out.map((v, m) => v + w.along[m] * 3) : w.out.map((v, m) => v - w.along[m] * 0.6), b[j], b[k], c[k], c[j]); s.tri(BAND, c[0], c[1], c[2]); s.tri(BAND, c[0], c[2], c[1]); } return; }
      // The south side, as an aerial over the cathedral shows it from 400 m away: plain walls, two columns of windows and balconies set back.
      if (i > 4 && i < 9) { const o = i === 6 ? [[3.6, 5.4]] : i === 8 ? [[0.8, 2.4], [3.2, 7.4]] : [], holes = o.flatMap(([a, b]) => [[3.4, 5.4], [7, 9.4], [11, 13.7]].map(([c, d]) => [min(a, l - 0.6), min(b, l - 0.3), g + c, g + d])), w = wall(s, CREAM, p, q, foot, top, { holes, deep: 0.8 }); for (const c of holes) panes(s, w, c, { deep: 0.8, nx: c[1] - c[0] > 3 ? 4 : 2, ny: 1 }); for (const c of holes) if (c[1] - c[0] > 3) box(s, CREAM, w, c[0], c[1], -0.12, 0, c[2] - 0.05, c[2] + 0.95); return; }
      if (i < 9 || i > 10) wall(s, CREAM, p, q, i === 9 ? top - 4 : foot, top, { rib: i < 4 ? 1.5 : 0 }); else wall(s, CREAM, p, q, top - 5, top);
    });
    roof(s, CREAM, OFFICES, top, { cope: BAND, top: RED, up: 0.35 }); block(light, CREAM, OFFICES, foot, top, RED); { const w = side(W0, OFFICES[5]); for (const [a, b, c, d] of slots) face(light, GLASS, w.out, w.W(a, 0.12, c), w.W(b, 0.12, c), w.W(b, 0.12, d), w.W(a, 0.12, d)); for (const [a, b, c, d] of panesAt) face(light, GLASS, w.out, w.W(a, 0.12, c), w.W(b, 0.12, c), w.W(b, 0.12, d), w.W(a, 0.12, d)); }
    // Machines on the red roof, and the long white beam across it.
    const h = top - 0.35; line(s, WHITE, [[3147.4, 1384.6, h + 0.3], [3151.6, 1351.4, h + 0.3]], 0.22); for (const [x, y, a, b, c, m] of [[3156.6, 1366.4, 3.4, 2.4, 1.9, WHITE], [3158.4, 1373, 2, 1.6, 1.2], [3156.4, 1376.6, 1.8, 1.5, 1.2], [3153, 1371.8, 1.2, 1, 0.9], [3151, 1377.4, 1.4, 1, 1], [3149.4, 1373.6, 1.4, 1, 1], [3148.6, 1370, 1.3, 1, 1], [3149, 1381.6, 2.6, 1.6, 1.4, WHITE], [3147.4, 1364.6, 1.8, 1, 0.8], [3147, 1361, 1.8, 1, 0.8], [3146.8, 1366.8, 1.4, 1, 0.8], [3148.6, 1356.6, 1.6, 1.1, 0.9], [3151.8, 1353.6, 2.2, 1.6, 1.4, WHITE], [3161.4, 1360, 2.2, 1.7, 1.3], [3162.4, 1368, 1.8, 1.5, 1.2], [3160.6, 1382, 2, 1.6, 1.2]]) { crate(s, m ?? MACHINE, x, y, h, a, b, c, 82); crate(s, DARK, x, y, h + c, a * 0.5, b * 0.5, 0.05, 82); }
    line(s, WHITE, [[3158, 1374, h + 0.5], [3153, 1374.4, h + 0.5], [3151, 1383, h + 0.5]], 0.1); block(s, RED, [[3158.2, 1351], [3164.6, 1352], [3163, 1364], [3157, 1363.2]], h, h + 0.5);
    // Two lower blocks behind it, of which only the taller one's top shows in that photo.
    for (const [ring, m, up] of [[ANNEX, "paint #7e2f39", 42.9], [LOW, CREAM, 36.2]]) { ring.forEach((p, i) => wall(s, CREAM, p, ring[(i + 1) % 4], 29, up)); roof(s, CREAM, ring, up, { cope: m }); block(light, CREAM, ring, 29, up, ROOF); }
    // The low wall at the southern foot, with small square openings and four lamps.
    const a = [3142.4, 1361.2], b = [3140.6, 1349.2], w = side(a, b); block(s, CREAM, [a, b, [3141, 1349.1], [3142.8, 1361.1]], 31, 34.2, BAND); for (let k = 0; k < 5; k++) box(s, DARK, w, 1.4 + k * 2.2, 1.9 + k * 2.2, 0, 0.02, 33.2, 33.7); for (const x of [0.8, 3.4, 7.6, 10.4]) box(s, "lamp #fff1d2", w, x, x + 0.28, 0.02, 0.2, 34.25, 34.5);
  }

  function front() {
    const g = FRONT, foot = 26.6, mid = g + 7.2, top = g + 10.2, n = LOWER.length, floor2 = mid - 0.7;
    // Ground floor and first floor. Grooved panels in bands, bronze glass where the front steps back, small windows in the box at the northeast.
    LOWER.forEach((p, i) => {
      const q = LOWER[(i + 1) % n], l = gap(p, q), east = i >= 4 && i <= 7;
      if (i === 11 || i === 12 || i === 13) { const w = wall(s, WARMGLASS, p, q, foot, mid - 0.45), m = max(1, near(l / 1.5)); for (let k = 0; k <= m; k++) box(s, BRONZE, w, (l * k) / m - 0.05, (l * k) / m + 0.05, 0, 0.12, foot, mid - 0.45); for (const h of [g + 0.9, g + 2.9, g + 3.3, g + 4.6]) box(s, BRONZE, w, 0, l, 0, 0.1, h, h + 0.09); wall(s, SMOOTH, p, q, mid - 0.45, mid); return; }
      if (i >= 3 && i <= 5) { // Beside the Ágora: the upper floor hangs over a dark way in, under a band of grooved panels and one long window.
        const e = 29.2, way = i === 3 ? [6.4, l - 0.3, foot, e + 2.7] : [0.3, l - 0.3, foot, e + 2.7], win = [l - 3.9, l - 0.3, e + 4.1, e + 5.5], w = wall(s, PANEL, p, q, foot, mid, { holes: i === 4 ? [way, win] : [way], deep: 0.9, reveal: SMOOTH }); panes(s, w, way, { deep: 0.9, glass: DARK, nx: 3 }); if (i === 4) panes(s, w, win, { deep: 0.5, glass: GLASS2, nx: 3 });
        for (const [h0, h1] of [[e + 2.7, e + 2.98], [e + 5.55, e + 5.7]]) box(s, SMOOTH, w, 0, l, 0, 0.07, h0, h1); for (const [x0, h0, h1] of [[0, e + 3.05, e + 4.05], [0, e + 5.75, mid - 0.02]]) for (let x = x0 + 0.2; x < l; x += 0.32) box(s, PANEL2, w, x, x + 0.13, 0, 0.05, h0, h1); return; }
      const holes = i === 9 ? [1.6, 3.4, 5.4].map((x) => [x, x + 0.5, g + 3.8, g + 4.4]) : i === 8 ? [[0.8, 1.3, g + 3.8, g + 4.4]] : [], w = wall(s, i >= 15 ? CREAM : PANEL, p, q, foot, mid, { holes, deep: 0.25, rib: l > 1.5 ? 0.5 : 0, ribs: i >= 15 ? RIB : PANEL2 }); for (const o of holes) panes(s, w, o, { deep: 0.25, glass: GLASS2, bar: 0.05 });
      if (east || (i >= 8 && i <= 10)) for (const h of [g + 2.75, g + 4.9]) box(s, SMOOTH, w, 0, l, 0, 0.07, h, h + 0.24);
    });
    roof(s, SMOOTH, LOWER, mid, { cope: BAND, top: MEMBRANE, up: 0.7 }); block(light, PANEL, LOWER, foot, mid, MEMBRANE);
    // The top floor: glass toward the river under a deep edge, plain walls elsewhere.
    const m = UPPER.length; UPPER.forEach((p, i) => { const q = UPPER[(i + 1) % m], l = gap(p, q); if (i >= 3 && i <= 10) { const w = wall(s, WARMGLASS, p, q, floor2, top - 0.35), k2 = max(1, near(l / 1.35)); for (let k = 0; k <= k2; k++) box(s, BRONZE, w, (l * k) / k2 - 0.04, (l * k) / k2 + 0.04, 0, 0.1, floor2, top - 0.35); for (const h of [floor2, floor2 + 2]) box(s, BRONZE, w, 0, l, 0, 0.08, h, h + 0.08); const o = offset(UPPER, 0.35), a = o[i], b = o[(i + 1) % m]; wall(s, CREAM, a, b, top - 0.4, top); face(s, SMOOTH, [0, -1, 0], P(...p, top - 0.4), P(...q, top - 0.4), P(...b, top - 0.4), P(...a, top - 0.4)); face(s, BAND, [0, 1, 0], P(...p, top), P(...q, top), P(...b, top), P(...a, top)); face(light, WARMGLASS, w.out, w.W(0, 0.15, floor2), w.W(l, 0.15, floor2), w.W(l, 0.15, top - 0.35), w.W(0, 0.15, top - 0.35)); } else wall(s, CREAM, p, q, i === 0 || i > 11 ? foot : floor2, top, { rib: l > 3 ? 1.2 : 0 }); });
    { const w = side(UPPER[10], UPPER[11]); box(s, "lamp #fff0c8", w, 9.2, 11, 0.02, 0.06, floor2 + 0.1, floor2 + 2.5); }
    roof(s, CREAM, UPPER, top, { cope: BAND, top: MEMBRANE, up: 0.45 }); block(light, CREAM, UPPER, mid, top, MEMBRANE);
    // The stair tower's own low edge, and the six-sided block that rises through the roof.
    const nook = [[3089.1, 1411.2], [3092.4, 1410.4], [3095, 1412.4], [3095, 1416.4], [3088.9, 1415.4]]; roof(s, CREAM, nook, top + 0.35, { cope: BAND, top: MEMBRANE, up: 0.7 }); nook.forEach((p, i) => { const q = nook[(i + 1) % 5]; wall(s, CREAM, p, q, top - 0.45, top + 0.35); });
    const drum = K.ccw(DRUM), high = g + 13.9; drum.forEach((p, i) => wall(s, CREAM, p, drum[(i + 1) % 6], foot, high, { rib: 1.5 })); roof(s, CREAM, drum, high, { cope: BAND, top: MEMBRANE, up: 0.3 }); s.bar(WHITE, P(3107.7, 1393.6, high - 0.12), P(3112.6, 1383.4, high - 0.12), 0.3, 0.36); block(light, CREAM, drum, foot, high, MEMBRANE);
    // Cooling machines and their pipes.
    const h = top - 0.45; for (const [x, y, a, b, c] of [[3101.6, 1406.2, 2.4, 2, 1.5], [3104.4, 1403.8, 2.4, 2, 1.5], [3107.8, 1406.6, 2.2, 1.8, 1.4], [3110, 1403.6, 2, 1.7, 1.3], [3107.4, 1400.8, 2.2, 1.7, 1.3], [3112.4, 1408, 1.4, 1.2, 1.1], [3100.4, 1409.6, 1.6, 1.3, 1.1], [3098.4, 1391.6, 1.1, 1, 1], [3114.2, 1417.6, 1.5, 1.3, 0.9], [3104.6, 1415.8, 0.9, 0.8, 0.8], [3094.2, 1404.4, 1.7, 0.9, 0.8]]) { crate(s, MACHINE, x, y, h + 0.3, a, b, c, 24); crate(s, DARK, x, y, h + 0.3 + c, a * 0.55, b * 0.55, 0.06, 24); for (const e of [-1, 1]) crate(s, STEEL, x + e * a * 0.3, y, h, 0.2, b, 0.3, 24); }
    for (const [x, y, a, b] of [[3099, 1404.4, 5.6, 3.4], [3106, 1408.4, 5, 3.2], [3109.4, 1401.4, 4.4, 3]]) { const c = [[0, 0], [a, 0.4 * a], [a - 0.4 * b, 0.4 * a + b], [-0.4 * b, b]].map(([u, v]) => [x + u * 0.92, y + v * 0.92]); for (let k = 0; k < 4; k++) { const p = c[k], q = c[(k + 1) % 4]; line(s, STEEL, [[...p, h], [...p, h + 2], [...q, h + 2]], 0.08); } } for (const [a, b] of [[[3096, 1412], [3114, 1415]], [[3098, 1399], [3099.6, 1408]], [[3103, 1398], [3113, 1411]]]) line(s, STEEL, [[...a, h + 0.18], [...b, h + 0.18]], 0.1); pole(s, WHITE, 3112.6, 1399.8, [[0.35, h], [0.35, h + 2.2], [0.5, h + 2.3], [0.5, h + 2.6]], 8);
    // The brick wall that bends around a small patio at the front, with a slot and a door through it.
    { const o = 0.28, inn = offset(ARC, o, true), up = 31.6; for (let i = 0; i + 1 < ARC.length; i++) { const p = ARC[i + 1], q = ARC[i], l = gap(p, q), door = i === 2, slot = i === 4 || i === 5; const w = wall(s, SCREEN, p, q, 26.6, up, { holes: door ? [[0.7, 2.4, 26.6, 29.6]] : slot ? [[0, l, 30.2, 30.55]] : [], deep: o, part: 1.1 }); if (door) panes(s, w, [0.7, 2.4, 26.6, 29.6], { deep: o - 0.03, glass: DARK, frame: DARK }); if (slot) face(s, DARK, w.out, w.W(0, 0.03 - o, 30.2), w.W(l, 0.03 - o, 30.2), w.W(l, 0.03 - o, 30.55), w.W(0, 0.03 - o, 30.55)); wall(s, SCREEN, inn[i], inn[i + 1], 27.9, up, { part: 1.1 }); const c = offset(ARC, -0.08, true), d = offset(ARC, o + 0.08, true); face(s, PALE, [0, 1, 0], P(...c[i], up + 0.12), P(...c[i + 1], up + 0.12), P(...d[i + 1], up + 0.12), P(...d[i], up + 0.12)); wall(s, PALE, c[i + 1], c[i], up, up + 0.12); wall(s, PALE, d[i], d[i + 1], up, up + 0.12); if (i % 2 === 0 || i === 7) { const e = ARC[min(i + 2, 8)]; face(light, SCREEN, side(e, ARC[i]).out, P(...ARC[i], 26.6), P(...e, 26.6), P(...e, up), P(...ARC[i], up)); } }
      K.lid(s, PAVER, K.ccw([...ARC, [3109.4, 1423.5], [3100.4, 1426.5], [3096.3, 1425], [3094.9, 1426.1], [3095.3, 1428.3]]), 28.05); const V = plants(K, G, s, light); for (const [x, y, r] of [[3105.8, 1427.6, 0.9], [3103.6, 1429.4, 0.8], [3101, 1431, 0.7], [3098, 1431.8, 0.8]]) V.shrub([x, y], r, x, 28.05); }
    // Plants in pots along the edge of the terrace.
    { const V = plants(K, G, s, light); for (const [x, y] of [[3105.6, 1424.2], [3103.2, 1425], [3101, 1425.6], [3097.6, 1424.6], [3092.8, 1428]]) { pole(s, SCREEN, x, y, [[0.2, floor2], [0.28, floor2 + 0.4]], 7); V.shrub([x, y], 0.45, y, floor2 + 0.4); } }
  }

  /** The hall on the corner of Paliza and Buelna, with lit glass toward the walk. */
  function street() {
    const g = GLASSY, foot = 30, top = g + 11.6, n = STREET.length;
    STREET.forEach((p, i) => {
      const q = STREET[(i + 1) % n], l = gap(p, q);
      if (i === 4) { const up = [0.3, l - 0.2, g + 6.9, g + 10.3], down = [0.3, l - 0.2, g + 0.6, g + 5.9], w = wall(s, PALE, p, q, foot, top, { holes: [up, down], deep: 0.7 }); panes(s, w, up, { deep: 0.7, glass: "glass #a89c78", nx: 9, frame: WHITE }); panes(s, w, down, { deep: 0.7, glass: "glass #8f8361", nx: 7, ny: 2, frame: WHITE }); for (let k = 0; k < 9; k++) { const x = up[0] + 0.35 + ((up[1] - up[0]) * k) / 9; box(s, "lamp #ffdf9e", w, x, x + 1.2, -0.66, -0.6, g + 9.7, g + 10.1); } for (const x of [2, 6.6, 11.4]) box(s, "lamp #ffe2a8", w, x, x + 1.5, -0.66, -0.6, g + 5.2, g + 5.6); face(light, "glass #8d8468", w.out, w.W(0.3, 0.1, g + 0.6), w.W(l, 0.1, g + 0.6), w.W(l, 0.1, g + 10.3), w.W(0.3, 0.1, g + 10.3)); return; }
      if (i === 7) { const o = [0.7, l - 0.7, g + 1, g + 5], w = wall(s, PALE, p, q, foot, top, { holes: [o], deep: 0.4 }); panes(s, w, o, { deep: 0.4, nx: 6, ny: 1, bar: 0.16, frame: WHITE }); box(s, WHITE, w, o[0], o[1], -0.4, -0.3, g + 3.6, g + 3.78); face(light, GLASS, w.out, w.W(0.7, 0.1, g + 1), w.W(l - 0.7, 0.1, g + 1), w.W(l - 0.7, 0.1, g + 5), w.W(0.7, 0.1, g + 5)); return; }
      if (i === 9 || i === 10) { const o = [0.5, l - 0.3, g + 2.6, g + 9.6], w = wall(s, PALE, p, q, foot, top, { holes: [o], deep: 0.4 }); panes(s, w, o, { deep: 0.4, glass: "glass #8a7550", nx: 2, ny: 4 }); if (i > 99) s.bar(BRONZE, w.W(o[0], -0.3, o[2]), w.W(o[1], -0.3, o[3]), 0.09); return; }
      wall(s, PALE, p, q, foot, top);
    });
    roof(s, PALE, STREET, top, { cope: WHITE, top: MEMBRANE }); block(light, PALE, STREET, foot, top, MEMBRANE);
    const h = top - 0.5; for (const [x, y, a, b, c] of [[3114.6, 1357, 2.6, 1.8, 1.4], [3118, 1355.6, 2, 1.6, 1.2], [3103.6, 1353, 2.4, 1.8, 1.4], [3104, 1348.6, 2, 1.8, 1.4], [3109, 1360, 1.6, 1.2, 1]]) { crate(s, MACHINE, x, y, h, a, b, c, 8); crate(s, DARK, x, y, h + c, a * 0.5, b * 0.5, 0.05, 8); } for (const x of [3106.4, 3110]) line(s, WHITE, [[x, 1346, h + 0.25], [x - 1.4, 1359.6, h + 0.25]], 0.25, 0.4);
  }

  /** The white wall behind the Ágora's stage, lower at its south end, and the gray wall that ends the seats toward the river. */
  function stageWall() {
    const a = [3117.1, 1397.5], b = [3122.1, 1409.2], w = side(a, b), base = AGORA - 0.6; for (const [x0, x1, h] of [[0, 1.5, AGORA + 2.4], [1.5, w.l, AGORA + 6.1]]) { box(s, WHITE, w, x0, x1, -0.35, 0, base, h); box(light, WHITE, w, x0, x1, -0.35, 0, base, h); }
    const wing = K.ccw([[3127.4, 1409], [3129.4, 1412.6], [3134.5, 1414.9], [3134.7, 1414.5], [3129.8, 1412.2], [3127.9, 1408.8]]); wing.forEach((p, i) => wall(s, GRAY, p, wing[(i + 1) % 6], 27.6, 32.1, { part: 1.1 })); K.lid(s, PALE, wing, 32.1); block(light, GRAY, wing, 27, 32.1); G.railing(s, [[3127.7, 1409, 32.1], [3129.6, 1412.4, 32.1], [3134.5, 1414.7, 32.1]], 0.95);
  }
}

// ---------------------------------------------------------------- the open ground
/** The square and its stairs, the canopy, the Ágora's seats and stage, lamps, palms and trees. People walk all over it. */
export function agora(K) {
  const s = K.shape(), light = K.shape(), G = tools(K), V = plants(K, G, s, light), { P, face, offset, side, box, wall, block, crate, pole, line, railing } = G, floors = [], g = (p) => K.ground(...p);
  const SITE = [[3079.6, 1440.4], [3084.6, 1402.4], [3095.2, 1341.6], [3137, 1346.8], [3141, 1348], [3143.4, 1372], [3143.6, 1390], [3143.8, 1405], [3136, 1417], [3142.4, 1434], [3161, 1435.4], [3168, 1425.6], [3176.6, 1420], [3186, 1419], [3186.4, 1390], [3193.4, 1389.6], [3193.6, 1396], [3188.6, 1450.6], [3183, 1451.4], [3150, 1448], [3119, 1445.6], [3095, 1444], [3083, 1443.2]];
  K.pave(s, SITE, PAVER, 0.05); K.pave(light, SITE, PAVER, 0.05);
  // Bands of darker bricks across the square, and the curb along the street.
  for (const [a, b] of [[[3083, 1441], [3134, 1444.6]], [[3111, 1444], [3111, 1426.4]], [[3120.4, 1444.6], [3120.4, 1421]], [[3101.6, 1443.8], [3101.6, 1434.2]], [[3128.6, 1445], [3128.6, 1435.6]], [[3111, 1435.4], [3123, 1436.4]]]) K.pave(s, K.ccw(K.strip(a, b, 0.7)), PAVER2, 0.065);
  for (let i = 15; i < SITE.length; i++) { const a = SITE[i], b = SITE[(i + 1) % SITE.length], n = max(1, near(gap(a, b) / 6)); for (let k = 0; k < n; k++) { const p = between(a, b, k / n), q = between(a, b, (k + 1) / n); s.bar(CURB, P(...p, g(p) + 0.05), P(...q, g(q) + 0.05), 0.3, 0.2); } }
  canopy(); seats(); edge(); portal(); planting(); lamps();
  return { s, light, at: [3083, 1443.4], floors };

  function canopy() {
    const up = 33.3, low = 31.1, [E, A, B, C] = CANOPY;
    // The floor in front of the doors, and six steps down to the square around its corner.
    const edge = [[3158, 1438.9], [3139.2, 1437], [3135.4, 1428.6]], steps = 5, rise = 0.16, tread = 0.72, slab = [[3161.3, 1435.6], [3158, 1438.9], [3139.2, 1437], [3135.4, 1428.6], [3140, 1427], T2];
    K.lid(s, PAVER, K.ccw(slab), LOBBY); K.lid(light, PAVER, K.ccw(slab), LOBBY); const out = (d) => offset([...edge].reverse(), d, true);
    // The line runs with its outside on the right once it is turned around.
    const sign = (() => { const o = out(1)[1]; return gap(o, T2) > gap(edge[1], T2) ? 1 : -1; })();
    for (let k = 0; k < steps; k++) { const a = out(sign * tread * k), b = out(sign * tread * (k + 1)), h = LOBBY - rise * k; for (let i = 0; i < 2; i++) { const mid = between(a[i], a[i + 1], 0.5), m2 = between(b[i], b[i + 1], 0.5), d = [m2[0] - mid[0], 0, -(m2[1] - mid[1])]; face(s, LEDGE, d, P(...a[i], h - rise), P(...a[i + 1], h - rise), P(...a[i + 1], h), P(...a[i], h)); if (k + 1 < steps) face(s, PAVER2, [0, 1, 0], P(...a[i], h - rise), P(...a[i + 1], h - rise), P(...b[i + 1], h - rise), P(...b[i], h - rise)); s.bar(LEDGE, P(...a[i], h - 0.03), P(...a[i + 1], h - 0.03), 0.12, 0.06); } }
    { const a = out(0), b = out(sign * tread * steps); for (let i = 0; i < 2; i++) { const p = between(a[i], a[i + 1], 0.5), q = between(b[i], b[i + 1], 0.5); floors.push({ width: gap(a[i], a[i + 1]) - 0.4, line: [[...q, min(g(q), LOBBY)], [...p, LOBBY]] }); } floors.push({ width: 3, line: [[3137.9, 1428], [3141, 1435.6], [3158, 1437.2]].map((p) => [...p, LOBBY]) }); }
    // A slanted white side at the east end of the steps.
    block(s, PALE, [[3158, 1442.6], [3158.6, 1438.4], [3159.1, 1438.5], [3158.5, 1442.7]], 26.4, 28.25);
    // The red deck behind a deep parapet, which bends around the hall.
    const outer = [E, A, B, C], deck = [E, A, B, C, T2, T1, T0]; for (let i = 0; i < 3; i++) { const p = outer[i], q = outer[i + 1], w = wall(s, CREAM, p, q, low, up); box(s, CREAM, w, 0, w.l, -0.3, 0, up - 0.5, up); face(light, CREAM, w.out, w.W(0, 0, low), w.W(w.l, 0, low), w.W(w.l, 0, up), w.W(0, 0, up)); box(s, RIB, w, 0, w.l, 0, 0.05, low + 0.02, low + 0.16); }
    wall(s, CREAM, [3169, 1425.6], E, low, up); wall(s, CREAM, C, [3139.4, 1425.8], low, up); K.lid(s, RED, K.ccw(deck), up - 0.45); K.lid(light, RED, K.ccw(deck), up - 0.45); { const ring = K.ccw(deck); for (const [m, t] of [["paint #e9dfca", s]]) { const flat = K.shape(); K.lid(flat, m, ring, low); for (const p of flat.sets.values()) for (let i = 0; i < p.length; i += 9) t.tri(m, p.slice(i, i + 3), p.slice(i + 6, i + 9), p.slice(i + 3, i + 6)); } }
    // Flat lamps in its ceiling, and square piers.
    for (let k = 0; k < 8; k++) { const [x, y] = between([3141.6, 1435.1], [3157.6, 1436.8], k / 7); crate(s, "lamp #ffe9a6", x, y, low - 0.05, 1.3, 0.5, 0.05, 5); } for (const [x, y] of [[3139.6, 1431.6], [3138.8, 1427.6]]) crate(s, "lamp #ffe9a6", x, y, low - 0.05, 0.5, 1.2, 0.05, 25); crate(s, CREAM, 3158.6, 1437.9, 26.5, 1.5, 1.1, low - 26.5, 5); crate(light, CREAM, 3158.6, 1437.9, 26.5, 1.5, 1.1, low - 26.5, 5);
    for (const [x, y] of [[3149, 1436.9]]) crate(s, CREAM, x, y, LOBBY, 0.7, 0.7, low - LOBBY, 5);
    // The slanted foot where the canopy ends against the hall.
    const top = P(3138.05, 1423.2, up), a = P(3134, 1427.2, 27.5), b = P(3131.7, 1418.4, 27.7), c = P(3135.6, 1418, 27.7), d = P(3139.3, 1425.6, 27.5); for (const [m, n, ...q] of [[CREAM, [-1, 0.5, 0], a, b, top], [CREAM, [-0.3, 0.4, 1], b, c, top], [CREAM, [0, 0.3, -1], d, a, top]]) { face(s, m, n, ...q); face(light, m, n, ...q); }
    // The machine on the deck, and two pots of light.
    crate(s, WHITE, 3142, 1433.6, up - 0.45, 0.5, 1, 1.1, 60); crate(s, WHITE, 3162.6, 1437.2, up - 0.45, 1.3, 0.5, 0.35, 5);
  }

  /** Rows of seats on three sides of a stage. */
  function seats() {
    const TOP = 32, rise = (32 - 29) / 7, deep = 0.86, SEAT_ROWS = 7, OUT = [[3134.6, 1414.3], [3142.4, 1402.6], [3140.9, 1397.2], [3135.2, 1390], [3127.6, 1388.2]], inward = (k) => offset(OUT, k * deep, true), test = inward(1)[2], sign = gap(test, DAIS[0]) < gap(OUT[2], DAIS[0]) ? 1 : -1, ROW = (k) => offset(OUT, sign * k * deep, true);
    // The walk behind the last row, up to the theater's wall.
    const walk = K.ccw([...OUT.slice(0, 3), [3142.2, 1397], [3142.2, 1399], [3144.9, 1399.3], [3144.9, 1405.5], [3135.7, 1418], [3134.4, 1417.2]]); K.lid(s, PAVER, walk, TOP); K.lid(light, SEAT, walk, TOP); face(s, GRAY, [-1, 0, -0.6], P(3135.7, 1418, 27.4), P(3134.4, 1414.6, 27.4), P(3134.4, 1414.6, TOP), P(3135.7, 1418, TOP)); floors.push({ width: 2, line: [[3136.6, 1414.2, TOP], [3143.4, 1404, TOP]] });
    const gate = [], start = (r, k) => { const q = between(r[0], r[1], 0); return [q, ...r.slice(1)]; };
    for (let k = 0; k < SEAT_ROWS; k++) {
      const h = TOP - rise * k, a = start(ROW(k), k), b = start(ROW(k + 1), k + 1), last = h > LANDING + 0.2 ? 3 : 4;
      for (let i = 0; i < last; i++) {
        const mid = between(a[i], a[i + 1], 0.5), m2 = between(b[i], b[i + 1], 0.5), d = [m2[0] - mid[0], 0, -(m2[1] - mid[1])]; face(s, SEAT, [0, 1, 0], P(...a[i], h - rise), P(...a[i + 1], h - rise), P(...b[i + 1], h - rise), P(...b[i], h - rise));
        // Each step has a pale stone edge that hangs over a dark riser.
        const e = [between(a[i], b[i], 0.0), between(a[i + 1], b[i + 1], 0.0)], f = [between(a[i], b[i], -0.42), between(a[i + 1], b[i + 1], -0.42)]; const low = k === SEAT_ROWS - 1 ? 28.2 : h - rise; face(s, "concrete #918780", d, P(...a[i], low), P(...a[i + 1], low), P(...a[i + 1], h - 0.1), P(...a[i], h - 0.1)); const o = [between(a[i], b[i], 0.05), between(a[i + 1], b[i + 1], 0.05)]; face(s, LEDGE, d, P(...o[0], h - 0.11), P(...o[1], h - 0.11), P(...o[1], h + 0.015), P(...o[0], h + 0.015)); face(s, LEDGE, [0, 1, 0], P(...o[0], h + 0.015), P(...o[1], h + 0.015), P(...f[1], h + 0.015), P(...f[0], h + 0.015)); void e;
      }
      if (last === 3) { const p = a[3], q = b[3], r = a[4], t = b[4], up = h - rise; face(s, SEAT, [0, 1, 0], P(...p, LANDING), P(...r, LANDING), P(...t, LANDING), P(...q, LANDING)); if (up > LANDING) face(s, GRAY, [0.6, 0, 1], P(...p, LANDING - 0.2), P(...q, LANDING - 0.2), P(...q, up), P(...p, up)); }
      { const p = a.at(-1), q = b.at(-1), up = min(LANDING, h - rise); face(s, GRAY, [-1, 0, 0], P(...p, 28.6), P(...q, 28.6), P(...q, up), P(...p, up)); const c = a[0], e = b[0]; face(s, GRAY, [0, 0, -1], P(...c, 28), P(...e, 28), P(...e, h - rise), P(...c, h - rise)); }
    }
    // People climb each side as one slope through the middle of its steps.
    for (let i = 0; i < 4; i++) { const from = i < 3 ? -0.5 : (TOP - LANDING) / rise - 0.5, m = ROW(3), A = ROW(from), B = ROW(6.5), at = (r) => [(r[i][0] + r[i + 1][0]) / 2, (r[i][1] + r[i + 1][1]) / 2]; floors.push({ width: max(2, gap(m[i], m[i + 1]) + 1), line: [[...at(A), i < 3 ? TOP : LANDING], [...at(B), TOP - rise * 7]] }); }
    { const r = ROW(SEAT_ROWS), h = TOP - rise * SEAT_ROWS, o = ROW(0); for (let i = 0; i < 4; i++) { const mid = between(r[i], r[i + 1], 0.5), m2 = between(o[i], o[i + 1], 0.5); void h; void mid; light.quad(SEAT, P(...r[i], h), P(...r[i + 1], h), P(...o[i + 1], i < 3 ? TOP : LANDING), P(...o[i], i < 3 ? TOP : LANDING)); light.quad(SEAT, P(...r[i], h), P(...o[i], i < 3 ? TOP : LANDING), P(...o[i + 1], i < 3 ? TOP : LANDING), P(...r[i + 1], h)); void m2; } } void gate;
    // The landing in front of the curved wall, and a short flight from it down to the stage.
    const L = K.ccw([OUT[3], OUT[2], [3142.2, 1396], [3142.2, 1390], [3141.6, 1388], [3139, 1383.6], [3137.8, 1379], [3137.6, 1373.6], [3132.8, 1373.6], [3130.6, 1383.6], [3125.6, 1385.2], [3123.4, 1387.4], OUT[4]]); K.lid(s, PAVER, L, LANDING); K.lid(light, PAVER, L, LANDING); L.forEach((p, i) => { const q = L[(i + 1) % L.length]; face(s, LEDGE, side(p, q).out, P(...p, 28.6), P(...q, 28.6), P(...q, LANDING), P(...p, LANDING)); });
    floors.push({ width: 5, line: [[3127, 1386.6, LANDING], [3134.6, 1386.8, LANDING]] }, { width: 4, line: [[3138.4, 1391.6, LANDING], [3135, 1384, LANDING], [3135, 1374, LANDING]] });
    { const n = 9, a = [3123.4, 1387.6], b = [3127.4, 1388.4], w = side(a, b), l = w.l, z = 29.2; for (let k = 0; k < n; k++) { const h = LANDING - ((LANDING - z) * (k + 1)) / (n + 1); box(s, k % 2 ? LEDGE : CURB, w, 0, l, -0.3 * (k + 1), -0.3 * k, 28.6, h); } floors.push({ width: l - 0.5, line: [[...[0, 1].map((i) => a[i] + (w.d[i] * l) / 2), LANDING], [...[0, 1].map((i) => a[i] + (w.d[i] * l) / 2 - w.n[i] * 2.8), z]] }); const e = [w.W(0.05, 0, LANDING + 0.9), w.W(0.05, -2.9, z + 0.9)]; for (const d of [0, -0.45]) s.bar(STEEL, e[0].map((v, i) => v + (i === 1 ? d : 0)), e[1].map((v, i) => v + (i === 1 ? d : 0)), 0.045); for (const t of [0, 0.5, 1]) { const q = between(e[0], e[1], t); s.bar(STEEL, [q[0], q[1] - 0.9, q[2]], q, 0.05); } }
    railing(s, [[3125.8, 1385.2, LANDING], [3130.6, 1383.7, LANDING], [3132.7, 1374, LANDING]], 1);
    // The stage: tiles around it, a pale edge, and four steps at its back corner.
    const h = AGORA + 0.95, inner = offset(DAIS, -0.35); DAIS.forEach((p, i) => { const q = DAIS[(i + 1) % 4], w = wall(s, TILE, p, q, 27.9, h - 0.09); box(s, LEDGE, w, 0, w.l, -0.36, 0.06, h - 0.1, h); if (i === 0) for (let k = 0; k < 5; k++) box(s, DARK, w, 0.5 + k * 1.9, 0.58 + k * 1.9, 0, 0.09, 28.2, h - 0.12); }); K.lid(s, CONCRETE, inner, h - 0.01); block(light, TILE, DAIS, 27.9, h, CONCRETE); { const w = side(DAIS[0], DAIS[1]); for (const x of [3.3, 6.4]) s.bar("dull #8f847e", w.W(x, -0.4, h - 0.012), w.W(x, -9.6, h - 0.012), 0.03, 0.02); s.bar("dull #8f847e", w.W(0.4, -5, h - 0.012), w.W(9.4, -5, h - 0.012), 0.03, 0.02); }
    { const w = side(DAIS[0], DAIS[1]); for (let k = 0; k < 4; k++) box(s, LEDGE, w, 0.1, 1.5, 0.32 * k, 0.32 * (k + 1), 28.4, h - 0.2 * (k + 1)); } floors.push({ width: 9.3, line: [[3119.8, 1403.5, h], [3128.4, 1399.8, h]] }, { width: 2, line: [[3118.2, 1398.7, h], [3117.7, 1397.3, 29.2]] });
    // The drain in the floor.
    K.pave(s, K.ccw(K.strip([3127.6, 1399.4], [3131.8, 1397.6], 0.22)), DARK, 0.07);
    // Three red posts at the edge of the seats.
    for (const [x, y, up] of [[3135.7, 1413.6, 36.6], [3139, 1408.4, 37.2], [3141.6, 1400.2, 36.8]]) { crate(s, POLE, x, y, TOP - 0.1, 0.36, 0.36, up - TOP, 35); }
    // Outside stair along the front building.
    { const a = [3118.6, 1417.6], b = [3117.8, 1412.6]; for (let k = 0; k < 11; k++) { const p = between(a, b, k / 11), q = between(a, b, (k + 1) / 11), w = side(q, p); box(s, LEDGE, w, 0, w.l, 0, 1.3, 27.4, 27.9 + 0.26 * (k + 1)); } line(s, STEEL, [[a[0] + 1.35, a[1], 28.9], [b[0] + 1.35, b[1], 31.7]], 0.05); line(s, STEEL, [[a[0] + 1.35, a[1], 28.45], [b[0] + 1.35, b[1], 31.25]], 0.035); for (const t of [0, 0.33, 0.66, 1]) { const p = between(a, b, t); s.bar(STEEL, P(p[0] + 1.35, p[1], 27.9 + 2.8 * t), P(p[0] + 1.35, p[1], 28.9 + 2.8 * t), 0.045); } }
  }

  /** The low wall at the edge of the square over Avenida Paliza. In the photo the street lies some 3 m lower there, which the map's ground doesn't show. */
  function edge() { const line2 = [[3092, 1386], [3089.4, 1380.6], [3091.2, 1369.6], [3094.4, 1365.2]]; for (let i = 0; i < 3; i++) { const p = line2[i], q = line2[i + 1], n = max(1, near(gap(p, q) / 4)); for (let k = 0; k < n; k++) { const a = between(p, q, k / n), b = between(p, q, (k + 1) / n); s.bar(CREAM, P(...a, g(a) + 0.3), P(...b, g(b) + 0.3), 0.3, 1); s.bar(BAND, P(...a, g(a) + 0.84), P(...b, g(b) + 0.84), 0.4, 0.08); } } }

  /** The white curved wall with two wide openings, in front of the way into the offices. */
  function portal() {
    const top = 34.2, head = 33.1, inn = offset(PORTAL, 0.45, true), n = PORTAL.length - 1, solid = (i) => i === 0 || i === 3 || i === 6 || i === n - 1;
    for (let i = 0; i < n; i++) { const p = PORTAL[i], q = PORTAL[i + 1], a = inn[i], b = inn[i + 1], h0 = solid(i) ? 30 : head, m1 = between(p, q, 0.5), m2 = between(a, b, 0.5), d = [m2[0] - m1[0], 0, -(m2[1] - m1[1])], back = d.map((v) => -v); face(s, PINK, back, P(...p, h0), P(...q, h0), P(...q, top), P(...p, top)); face(s, PINK, d, P(...a, h0), P(...b, h0), P(...b, top), P(...a, top)); face(s, WHITE, [0, 1, 0], P(...p, top), P(...q, top), P(...b, top), P(...a, top)); face(light, PINK, back, P(...p, h0), P(...q, h0), P(...q, top), P(...p, top)); face(light, PINK, d, P(...p, h0), P(...q, h0), P(...q, top), P(...p, top)); if (!solid(i)) face(s, PINK, [0, -1, 0], P(...p, head), P(...q, head), P(...b, head), P(...a, head)); for (const [j, c, e] of [[-1, p, a], [1, q, b]]) if (solid(i) && !solid(i + j) && i + j >= 0 && i + j < n) face(s, PINK, [(q[0] - p[0]) * j, 0, -(q[1] - p[1]) * j], P(...c, 30), P(...e, 30), P(...e, head), P(...c, head)); }
    for (const [i, j, e] of [[0, 1, -1], [n, n - 1, 1]]) { const p = PORTAL[i], a = inn[i], q = PORTAL[j]; void e; face(s, PINK, [p[0] - q[0], 0, -(p[1] - q[1])], P(...p, 30), P(...a, 30), P(...a, top), P(...p, top)); }
    // A flat roof joins it to the offices. Its ceiling is lit.
    const deck = K.ccw([...PORTAL, [3144, 1373], [3144.2, 1376], [3144.6, 1382], [3146, 1386]]); K.lid(s, PALE, deck, top - 0.25); K.lid(light, PALE, deck, top - 0.25); const under = K.shape(); K.lid(under, "paint #f0e3c8", deck, head + 0.2); for (const p of under.sets.values()) for (let i = 0; i < p.length; i += 9) s.tri("paint #f0e3c8", p.slice(i, i + 3), p.slice(i + 6, i + 9), p.slice(i + 3, i + 6)); for (const [x, y, d] of [[3142.6, 1385.6, 55], [3141.2, 1382, 70], [3140.6, 1378.4, 85], [3141, 1374.6, 95]]) crate(s, LAMP, x, y, head + 0.12, 1.5, 0.4, 0.07, d);
    const w = side([3144.7, 1382.4], [3144.1, 1373.4]); box(s, GLASS2, w, 0, w.l, 0.02, 0.1, LANDING, head); for (let k = 0; k <= 6; k++) box(s, WHITE, w, (w.l * k) / 6 - 0.04, (w.l * k) / 6 + 0.04, 0.08, 0.16, LANDING, head); K.lid(s, PAVER, K.ccw([...PORTAL, [3144, 1372], [3144.6, 1382], [3146, 1386]]), LANDING + 0.01); floors.push({ width: 4, line: [[3142.6, 1386, LANDING], [3140.8, 1379, LANDING], [3140.9, 1373, LANDING]] });
  }

  function planting() {
    // The bed of palms beside the steps, inside a pale curb.
    const BED = K.ccw([[3122.6, 1430.6], [3125.8, 1434.6], [3130.4, 1434.4], [3131.6, 1428.6], [3134.4, 1427.2], [3131.9, 1418.4], [3127.8, 1417.8], [3124.2, 1424.5]]), curbed = (ring, green, high = 0.4) => { const inner = offset(ring, -0.3); K.pave(s, inner, green, high - 0.1); ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], z = (c) => g(c) + high, w = side(p, q), [a, b] = [inner[i], inner[(i + 1) % ring.length]]; face(s, CURB, w.out, P(...p, g(p) - 0.2), P(...q, g(q) - 0.2), P(...q, z(q)), P(...p, z(p))); face(s, CURB, [0, 1, 0], P(...p, z(p)), P(...q, z(q)), P(...b, z(b)), P(...a, z(a))); }); K.lid(light, green, ring, max(...ring.map(g)) + high - 0.1); };
    curbed(BED, SOIL); for (let k = 0; k < 70; k++) { const x = 3123.4 + 10 * hash(k, 1), y = 1418.6 + 15 * hash(k, 2), inside = offset(BED, -0.7).reduce((is, p, i, r) => { const q = r[(i + 1) % r.length]; return p[1] > y !== q[1] > y && x < ((q[0] - p[0]) * (y - p[1])) / (q[1] - p[1]) + p[0] ? !is : is; }, false); if (inside) V.shrub([x, y], 0.4 + 0.5 * hash(k, 3), k, g([x, y]) + 0.3); }
    V.palm([3130.3, 1430], 8.6, 2.1, 1); for (const [x, y, h] of [[3131.4, 1422.2, 7.2], [3132, 1421.4, 5.9], [3130.8, 1421.4, 4.8]]) V.palm([x, y], h, 1.5, x); V.tree([3127.8, 1420.6], 5, 2.2, 3.4, false);
    // A low round bed at the east end of the canopy, lit from inside.
    const oval = Array.from({ length: 14 }, (_, i) => [3166 + 4.6 * cos((i / 14) * 2 * PI) - 0.2 * sin((i / 14) * 2 * PI), 1437.3 + 2.1 * sin((i / 14) * 2 * PI) - 1.1 * cos((i / 14) * 2 * PI)]); curbed(oval, "planting #83994f", 0.55); for (let k = 0; k < 14; k++) { const a = k * 2.4, r = sqrt(hash(k, 6)); V.shrub([3166 + 3.8 * r * cos(a), 1437.3 + 1.5 * r * sin(a) - 0.9 * r * cos(a)], 0.45 + 0.35 * hash(k, 8), k + 60, 27.6); } for (const x of [3164.4, 3168.6]) pole(s, "lamp #fff0a8", x, 1438.4 - (x - 3164.4) * 0.22, [[0.12, 27.9], [0.12, 28.25]], 6);
    // Trees along Avenida Paliza, in the square, and on the sidewalk by the river. Where trunks are hidden, their spots are a guess.
[[3083.4, 1428, 10, 5.6], [3084.6, 1414.6, 10.4, 6], [3084.8, 1402, 9.4, 5.2], [3087.4, 1381.6, 7.8, 4.5], [3089.4, 1369, 7.6, 4.2], [3091.2, 1357.6, 7, 3.9], [3093.2, 1346.8, 6.6, 3.4], [3096.6, 1440.4, 7.4, 4.2], [3121.4, 1369.6, 8, 4.2], [3114.4, 1366.6, 3, 0.9], [3136.6, 1444.6, 8, 4.6], [3148.4, 1446, 8.2, 4.6], [3161.6, 1446.4, 7.6, 4.2], [3175.4, 1446.4, 7.6, 4]].forEach(([x, y, h, r], i) => { V.tree([x, y], h, r, i * 1.7 + 2); if (i !== 9) K.pave(s, K.round(0.8, 0, 8, x, -y).map(([a, , b]) => [a, -b]), SOIL, 0.075); });
  }

  function lamps() {
    // Three posts with one warm globe each stand in a row 9 m apart, 4.2 m high.
    for (const [x, y] of [[3124.6, 1441.6], [3115.9, 1441.1], [3107.3, 1440.4]]) { const z = g([x, y]); pole(s, DARK, x, y, [[0.2, z], [0.2, z + 0.12], [0.1, z + 0.3], [0.06, z + 0.5], [0.05, z + 3.7], [0.13, z + 3.8]], 8); pole(s, SODIUM, x, y, [[0.1, z + 3.8], [0.23, z + 3.92], [0.26, z + 4.08], [0.2, z + 4.24], [0.08, z + 4.32]], 10); light.bar(SODIUM, P(x, y, z + 3.8), P(x, y, z + 4.25), 0.4); }
    // The bare white flagpole, 10 m high.
    { const [x, y] = [3112.3, 1431.9], z = g([x, y]); crate(s, PALE, x, y, z - 0.1, 0.7, 0.7, 0.5, 20); pole(s, WHITE, x, y, [[0.11, z + 0.4], [0.06, z + 10], [0.12, z + 10.02], [0.12, z + 10.2]], 8);  }
    // The tall lamp with two heads at the street corner.
    { const [x, y] = [3086, 1439.6], z = g([x, y]); pole(s, DARK, x, y, [[0.16, z], [0.09, z + 6.6]], 8); s.bar(DARK, P(x - 0.8, y - 0.3, z + 6.6), P(x + 0.8, y + 0.3, z + 6.6), 0.09); for (const e of [-1, 1]) pole(s, SODIUM, x + e * 0.8, y + e * 0.3, [[0.14, z + 6.55], [0.26, z + 6.75], [0.24, z + 7], [0.1, z + 7.12]], 9); }
  }
}
