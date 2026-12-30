// The Plazuela Álvaro Obregón beside the cathedral of Culiacán: the bandstand, the paved square with its steps, beds, trees, benches and lamps, and the paving of Paseo del Ángel, for culiacan.mjs.
// The bandstand's spot, the edges of the square and its walks are from OpenStreetMap (ODbL). The bandstand's proportions were measured in a photo on Wikimedia Commons (CC BY 3.0), and its present stairs and stone base, the planters, steps, lamps and booths follow photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0).
// The general on his horse, the plaques, the lettering and the advertising on the booths are left out. Keep them so.
const { PI, cos, sin, min, max, floor, hypot, abs } = Math;
// Meters along the square's own south side (`a`, to the east) and west side (`b`, to the north), from its southwest corner.
const CORNER = [24.8090536, -107.3945102], TURN = 10.2, KIOSK = [24.8094079, -107.3943943];
const HONEY = ["stone #c6a273", "stone #bd9766", "stone #cdab7e", "stone #b48f60"], STAIR = ["stone #b3a08c", "stone #ab9883", "stone #baa894", "stone #a4917c"], COPING = "stone #a08562", SLATE = "stone #4d5053", NOSE = "stone #a9a59c", SOIL = "dull #8b6d50", CURB = "stone #a3937d", IRON = "metal #25282a", WOOD = "wood #6d412b", PALE = "metal #dfe1dd", BRICK = "stone #b9796a";
const TILE = ["stone #c9baa6", "stone #c2b29d", "stone #cfc1ae"], JOINT = "stone #a59682";
const GREEN = "metal #1f6a55", DEEP = "metal #1b4c40", FASCIA = "paint #9cb8aa", ROOF = "metal #80908b", BELL = "paint #c3cec6";
const LEAF = ["planting #55793a", "planting #4a6d34", "planting #638541", "planting #5c7f45"], CROWN = ["planting #48632f", "planting #3f592b", "planting #526d35", "planting #4b6640"], BARK = "dull #8d8172";
const AVENUE = -8.06, PALIZA = 87.52, NORTH = 73.1, STEP = 4.5, TOP = 38.6, LIFT = 0.22, CELL = 1.35;
const hash = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 7.3) * 43758.5453; return v - floor(v); };

function tools(K) {
  const f = K.turned(CORNER, TURN), xy = (a, b) => f.flat([a, b]);
  // Along the avenue the ground has a crease at b = 41, and the map's own sidewalk cuts across it. `swell` keeps the paving above that.
  /** The square lies level where the map's ground sinks under it, and falls a little toward Avenida Paliza. */
  const level = (a) => (a < STEP - 1e-6 ? -Infinity : TOP - max(0, a - 38) * 0.0153), swell = (a, b) => 0.15 * max(0, min(1, -a / 3.5)) * max(0, min(1, (9 - abs(b - 41)) / 4)), S = (a, b, west = false) => max(K.ground(...xy(a, b)) + LIFT + swell(a, b), west ? -Infinity : level(a));
  /** A point `h` meters above the paving. */
  const P = (a, b, h = 0) => { const [x, y] = xy(a, b); return [x, S(a, b) + h, -y]; }, at = (a, b, h) => { const [x, y] = xy(a, b); return [x, h, -y]; };
  const poly = (t, m, ring, y) => { const q = ring.map(([a, b]) => at(a, b, y(a, b))); let n = 0; for (let i = 0; i < ring.length; i++) { const [p, r] = [ring[i], ring[(i + 1) % ring.length]]; n += p[0] * r[1] - p[1] * r[0]; } if (n < 0) q.reverse(); for (let i = 2; i < q.length; i++) t.tri(m, q[0], q[i - 1], q[i]); };
  /** A wall between two spots, seen from its right side. */
  const wall = (t, m, p, q, lo, hi) => { const y = (k) => (typeof k === "function" ? k : () => k), [l, h] = [y(lo), y(hi)]; t.quad(m, at(...p, l(...p)), at(...q, l(...q)), at(...q, h(...q)), at(...p, h(...p))); };
  const ring = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => { const w = (i / n) * 2 * PI + turn; return [r * cos(w), r * sin(w)]; });
  /** A body turned on a lathe around (a, b), from radii and heights above `foot`. */
  const lathe = (t, m, a, b, foot, list, n = 10, turn = 0, o = {}) => t.skin(m, list.map(([r, h]) => ring(n, r, turn).map(([u, v]) => at(a + u, b + v, foot + h))), o);
  /** A thin rod without ends: three or four sides. */
  const rod = (t, m, p, q, w, n = 3) => { const d = K.sub(q, p), l = hypot(...d) || 1, e = d.map((v) => v / l), c = K.cross(e, abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), cl = hypot(...c), x = c.map((v) => v / cl), y = K.cross(x, e), at3 = (o, i) => { const g = (i / n) * 2 * PI; return o.map((v, j) => v + w * (x[j] * cos(g) + y[j] * sin(g))); }; for (let i = 0; i < n; i++) t.quad(m, at3(p, i + 1), at3(p, i), at3(q, i), at3(q, i + 1)); };
  const path = (t, m, pts, w, n) => { for (let i = 0; i + 1 < pts.length; i++) rod(t, m, pts[i], pts[i + 1], w, n); };
  return { f, xy, S, P, at, poly, wall, ring, lathe, rod, path, level };
}

// ---------------------------------------------------------------- the bandstand
// Its columns stand 4.6 m from the middle. All the other measures were read in the photo from that.
const COLUMN = 4.6, EDGE = 5.65, WALL = 6.85, SLAB = 5.6, RAIL = 5.1, LOW = 1.2, FLOOR = 1.52, EAVES = 6.55, C8 = cos(PI / 8), RISERS = 8, TREAD = 0.31;
function bandstand(s, l, G, a0, b0) {
  const { at, lathe, rod, path, ring } = G, g = G.S(a0, b0), oct = (r) => ring(8, r, PI / 8), Q = (u, v, h) => at(a0 + u, b0 + v, g + h);
  const eight = (t, m, list, o) => t.skin(m, list.map(([r, h]) => oct(r).map(([u, v]) => Q(u, v, h))), o);
  // Side k of an eight-sided ring runs from corner k to k + 1. Side 3 looks at the avenue and has the stairs.
  const side = (r, k) => { const c = oct(r), p = c[k], q = c[(k + 1) % 8], n = [cos(((k + 1) * PI) / 4), sin(((k + 1) * PI) / 4)]; return { p, q, l: hypot(q[0] - p[0], q[1] - p[1]), n, to: (x, h, out = 0) => Q(p[0] + (q[0] - p[0]) * x + n[0] * out, p[1] + (q[1] - p[1]) * x + n[1] * out, h) }; };
  for (const t of [s, l]) {
    const fine = t === s;
    // The low wall of honey-colored stone, lit from its foot at night, and the floor.
    for (let k = 0; k < 8; k++) { const w = side(WALL, k), n = fine ? 6 : 1; for (let j = 0; j < (fine ? 4 : 1); j++) for (let i = 0; i < n; i++) { const h = LOW / (fine ? 4 : 1), o = fine && j % 2 ? 0.5 : 0, x = (v) => min(1, max(0, v / n)); if (k === 3) continue; t.quad(k === 2 || k === 4 || k === 5 ? "flood #c0a074" : HONEY[(i * 3 + j) % 4], w.to(x(i + o), j ? h * j : -0.6), w.to(x(i + 1 + o), j ? h * j : -0.6), w.to(x(i + 1 + o), h * (j + 1)), w.to(x(i + o), h * (j + 1))); if (o && !i) t.quad(HONEY[j], w.to(0, h * j), w.to(x(o), h * j), w.to(x(o), h * (j + 1)), w.to(0, h * (j + 1))); } }
    for (let k = 0; k < 8; k++) if (k !== 3) { const w = side(WALL + 0.07, k), q = side(SLAB, k), h = LOW + 0.09; t.quad(COPING, w.to(0, LOW), w.to(1, LOW), w.to(1, h), w.to(0, h)); t.quad(COPING, w.to(0, h), w.to(1, h), q.to(1, h), q.to(0, h)); if (fine) t.quad(COPING, w.to(0, LOW, -0.09), w.to(1, LOW, -0.09), w.to(1, LOW), w.to(0, LOW)); }
    for (const e of [0, 1]) { const q = [side(WALL + 0.07, 3).to(e, -0.4), side(SLAB, 3).to(e, -0.4), side(SLAB, 3).to(e, LOW + 0.09), side(WALL + 0.07, 3).to(e, LOW + 0.09)]; t.quad(HONEY[1], ...(e ? q.reverse() : q)); } eight(t, "stone #b7a68d", [[SLAB, LOW + 0.05], [SLAB, FLOOR - 0.12], [SLAB + 0.07, FLOOR - 0.1], [SLAB + 0.07, FLOOR]]);
    // The stairs: dark treads with pale edges, wider toward the foot.
    for (let k = 0; k < RISERS; k++) { const h = FLOOR - ((k + 0.0) * FLOOR) / RISERS, u = -(SLAB * C8 + 0.05 + TREAD * k), w = k < 4 ? min(2.55, 2.3 + 0.2 * k) : 2.3 + 0.2 * k, down = h - FLOOR / RISERS; if (k) { t.quad(SLATE, Q(u, -w, h), Q(u + TREAD + 0.4, -w, h), Q(u + TREAD + 0.4, w, h), Q(u, w, h)); for (const e of [-1, 1]) { const q = [Q(u, e * w, -0.5), Q(u + 1.6 + TREAD, e * w, -0.5), Q(u + 1.6 + TREAD, e * w, h), Q(u, e * w, h)]; t.quad("stone #8a6f55", ...(e < 0 ? q : q.reverse())); } } t.quad(SLATE, Q(u, w, down - (k === RISERS - 1 ? 0.5 : 0)), Q(u, -w, down - (k === RISERS - 1 ? 0.5 : 0)), Q(u, -w, h), Q(u, w, h)); if (fine) s.bar(NOSE, Q(u - 0.01, -w, h - 0.02), Q(u - 0.01, w, h - 0.02), 0.05, 0.05); }
    // The roof with its pale edge, its dark underside, and the bells and the ball on top.
    eight(t, ROOF, [[EDGE - 0.04, EAVES + 0.36], [1.05, 8]], { cap: false }); eight(t, FASCIA, [[EDGE, EAVES], [EDGE, EAVES + 0.4]], { cap: false });
    if (fine) for (let k = 0; k < 8; k++) { const [p, q] = [side(EDGE, k), side(0.7, k)]; s.quad("flood #7f978b", q.to(0, 7.8), q.to(1, 7.8), p.to(1, EAVES), p.to(0, EAVES)); }
    else eight(t, DEEP, [[EDGE, EAVES], [EDGE, EAVES + 0.01]], { base: true, cap: false }); if (fine) { const c = oct(0.72).map(([u, v]) => Q(u, v, 7.8)); c.forEach((p, k) => s.tri("paint #34483f", Q(0, 0, 7.82), c[(k + 1) % 8], p)); }
    const top = [[1.13, 7.75], [0.95, 7.95], [0.74, 8.35], [0.64, 8.75]], neck = [[0.5, 8.98], [0.42, 9.2], [0.33, 9.55], [0.31, 9.75]], ball = [[0.24, 9.72], [0.46, 9.85], [0.53, 10.1], [0.53, 10.25], [0.44, 10.48], [0.25, 10.62]];
    lathe(t, BELL, a0, b0, g, fine ? top : [top[0], top[3]], fine ? 16 : 6); if (fine) { lathe(s, "paint #aebcb2", a0, b0, g, [[0.7, 8.72], [0.8, 8.8], [0.8, 8.92], [0.62, 9]], 8, PI / 8, { base: true }); lathe(s, BELL, a0, b0, g, neck, 14); lathe(s, BELL, a0, b0, g, ball, 14); lathe(s, "metal #6d7a73", a0, b0, g, [[0.34, 10.6], [0.36, 10.7], [0.2, 10.82], [0.13, 11.05], [0.05, 11.4], [0.045, 11.75], [0.11, 11.85], [0.1, 11.98], [0.03, 12.12], [0.015, 12.45]], 9); } else lathe(t, BELL, a0, b0, g, [[0.4, 8.8], [0.5, 10.2], [0.05, 12.4]], 5);
    for (let k = 0; k < 8; k++) if (!fine) { const [u, v] = oct(COLUMN)[k]; l.bar(GREEN, Q(u, v, FLOOR), Q(u, v, EAVES), 0.2); if (k !== 3) { const w = side(RAIL, k); l.quad(GREEN, w.to(0, FLOOR + 0.1), w.to(1, FLOOR + 0.1), w.to(1, FLOOR + 1.05), w.to(0, FLOOR + 1.05)); } }
  }
  // The ribs of the ceiling, and the cresting: scrolls under and over the pale edge, straps across it and spearheads.
  for (let k = 0; k < 8; k++) {
    const w = side(EDGE, k), [u, v] = oct(1)[k], rib = (r) => Q(u * r, v * r, EAVES + (7.8 - EAVES) * ((EDGE - r) / (EDGE - 0.7)) - 0.05); s.bar(DEEP, rib(0.7), rib(EDGE - 0.05), 0.07, 0.1);
    for (const r of [1.9, 3.2, 4.45]) { const c = oct(r), y = EAVES + (7.8 - EAVES) * ((EDGE - r) / (EDGE - 0.7)) - 0.04; s.bar(DEEP, Q(...c[k], y), Q(...c[(k + 1) % 8], y), 0.05, 0.07); }
    const curl = (x, h, r, out, n = 6, from = 0, part = 1) => { const pts = Array.from({ length: n + 1 }, (_, i) => { const g2 = from + (i / n) * 2 * PI * part; return w.to(x + (r * cos(g2)) / w.l, h + r * sin(g2), out); }); path(s, GREEN, pts, 0.014); };
    const many = 17; for (let i = 0; i < many; i++) { const x = (i + 0.5) / many; curl(x, EAVES - 0.06, 0.085, 0.03); if (i % 2 === 0 || i === many - 1) curl(x, EAVES + 0.5, 0.075, 0, 5, 0.4, 0.8); }
    s.bar(GREEN, w.to(0, EAVES + 0.01, 0.02), w.to(1, EAVES + 0.01, 0.02), 0.03); s.bar(GREEN, w.to(0, EAVES + 0.41, 0.01), w.to(1, EAVES + 0.41, 0.01), 0.04);
    for (let i = 0; i < 8; i++) { const x = i / 7.5 + 0.03, tall = i % 2 === 0; rod(s, GREEN, w.to(x, EAVES - 0.02, 0.03), w.to(x, EAVES + (tall ? 0.66 : 0.44), 0.03), 0.02); for (const h of [0.1, 0.3]) for (const e of [-1, 1]) rod(s, GREEN, w.to(x, EAVES + h + 0.05, 0.03), w.to(x + (e * 0.075) / w.l, EAVES + h, 0.03), 0.014); if (tall) { path(s, GREEN, [[0, 0.62], [-0.07, 0.72], [0, 0.86], [0.07, 0.72], [0, 0.62]].map(([o, h]) => w.to(x + o / w.l, EAVES + h, 0.03)), 0.014); } }
  }
  // Eight iron columns: a round foot, rings, six candle arms, and scrolled brackets out to the eaves.
  oct(COLUMN).forEach(([u, v], k) => {
    const A = a0 + u, B = b0 + v, n = [u / COLUMN, v / COLUMN]; lathe(s, GREEN, A, B, g + FLOOR, [[0.21, 0], [0.21, 0.1], [0.15, 0.16], [0.17, 0.3], [0.12, 0.42], [0.105, 0.6], [0.1, 2.72], [0.14, 2.76], [0.14, 2.84], [0.1, 2.9], [0.1, 3.24], [0.16, 3.29], [0.16, 3.37], [0.09, 3.43], [0.08, 3.76], [0.2, 3.82], [0.2, 3.92], [0.09, 3.97], [0.08, 5.1]], 8);
    for (let i = 0; i < 6; i++) { const w = (i / 6) * 2 * PI, d = [cos(w), sin(w)]; path(s, GREEN, [[0.1, 2.8], [0.24, 2.78], [0.31, 2.86], [0.31, 3.04]].map(([r, h]) => Q(u + d[0] * r, v + d[1] * r, FLOOR + h)), 0.02); }
    const X = (o, h) => Q(u + n[0] * o, v + n[1] * o, FLOOR + h); path(s, GREEN, [[0.08, 3.95], [0.2, 4.3], [0.45, 4.62], [0.95, 4.98]].map((q) => X(...q)), 0.03); for (let i = 0; i < 7; i++) { const x = i / 6, o = 0.12 + 0.72 * x ** 1.5, h = 4.1 + 0.82 * x, r = 0.075; path(s, GREEN, Array.from({ length: 6 }, (_, j) => X(o - 0.02 + r * cos(j * 1.25 + 1), h + 0.08 + r * sin(j * 1.25 + 1))), 0.013); }
    // The arch of scrolls between two columns, under a flat beam.
    const w = side(COLUMN, k), arch = (x) => 5.52 + 0.68 * sin(PI * min(1, max(0, x))) ** 0.75; s.bar(DEEP, w.to(0, EAVES - 0.05), w.to(1, EAVES - 0.05), 0.07, 0.09); path(s, GREEN, Array.from({ length: 13 }, (_, i) => w.to(i / 12, arch(i / 12))), 0.018);
    const curl = (x, h, r, m = 6) => path(s, DEEP, Array.from({ length: m + 1 }, (_, i) => w.to(x + (r * cos((i / m) * 2 * PI)) / w.l, h + r * sin((i / m) * 2 * PI))), 0.013); for (let i = 0; i < 15; i++) curl((i + 0.5) / 15, arch((i + 0.5) / 15) + 0.1, 0.085, 5); for (const [x, h, r] of [[0.08, 5.95, 0.14], [0.08, 6.28, 0.13], [0.19, 6.24, 0.13], [0.3, 6.36, 0.1], [0.92, 5.95, 0.14], [0.92, 6.28, 0.13], [0.81, 6.24, 0.13], [0.7, 6.36, 0.1]]) curl(x, h, r);
    // The railing with its hearts and diamonds. On the side of the stairs it leaves 2 m open between two posts.
    const q = side(RAIL, k), parts = k === 3 ? [[0, 0.24], [0.76, 1]] : [[0, 1]]; lathe(s, GREEN, a0 + q.p[0], b0 + q.p[1], g + FLOOR, [[0.035, 0], [0.035, 1.1]], 5);
    for (const [x0, x1] of parts) { const wide = (x1 - x0) * q.l, m = max(2, Math.round(wide / 0.29)); for (const h of [0.09, 0.2, 0.92, 1.05]) s.bar(GREEN, q.to(x0, FLOOR + h), q.to(x1, FLOOR + h), h > 1 ? 0.055 : 0.028, h > 1 ? 0.045 : 0.028); for (let i = 0; i < m; i++) { const x = (j) => x0 + ((x1 - x0) * (i + j)) / m, z = (j, h) => q.to(x(j), FLOOR + h); path(s, GREEN, [z(0, 0.2), z(0.42, 0.4), z(0.42, 0.7), z(0, 0.92)], 0.014); path(s, GREEN, [z(1, 0.2), z(0.58, 0.4), z(0.58, 0.7), z(1, 0.92)], 0.014); path(s, GREEN, [z(0.5, 0.42), z(0.2, 0.6), z(0.35, 0.74), z(0.5, 0.64), z(0.65, 0.74), z(0.8, 0.6), z(0.5, 0.42)], 0.012); } if (k === 3) { const e = x0 ? x0 : x1, [c, d] = [0, 1].map((i) => q.p[i] + (q.q[i] - q.p[i]) * e); lathe(s, GREEN, a0 + c, b0 + d, g + FLOOR, [[0.1, 0], [0.1, 0.1], [0.07, 0.16], [0.07, 1.05], [0.1, 1.1], [0.1, 1.15], [0.03, 1.28]], 8); } }
  });
  // The lamp in the middle, with a ring of globes, and small lights at the foot of the wall.
  rod(s, DEEP, Q(0, 0, 7.8), Q(0, 0, 5.95), 0.03, 4); for (let k = 0; k < 9; k++) { const w = (k / 8) * 2 * PI, r = k < 8 ? (k % 2 ? 0.62 : 0.78) : 0, h = k < 8 ? 6.42 - (k % 2) * 0.14 : 5.82; if (k < 8) path(s, DEEP, [[0, 6.95], [r * 0.6, 6.75], [r, h + 0.15]].map(([o, y]) => Q(o * cos(w), o * sin(w), y)), 0.018); lathe(s, "lamp #fff0cd", a0 + r * cos(w), b0 + r * sin(w), g + h, [[0.05, -0.15], [0.13, -0.09], [0.15, 0], [0.13, 0.09], [0.05, 0.15]], 8, 0, { base: true }); }
  for (const k of [2, 4, 5]) for (const x of [0.25, 0.75]) { const p = side(WALL + 0.35, k), c = [0, 1].map((i) => p.p[i] + (p.q[i] - p.p[i]) * x); lathe(s, "lamp #ffd38c", a0 + c[0], b0 + c[1], G.S(a0 + c[0], b0 + c[1]), [[0.09, 0.01], [0.09, 0.05]], 6); }
  const h = g + FLOOR, line = (u0, v0, h0, u1, v1, h1) => [[a0 + u0, b0 + v0, h0], [a0 + u1, b0 + v1, h1]], foot = SLAB * C8 + 0.05 + TREAD * (RISERS - 1);
  return [[3, line(-foot - 0.3, 0, g, -SLAB * C8, 0, h)], [8.2, line(-SLAB * C8, 0, h, SLAB * C8, 0, h)], [11, line(-WALL * C8, 0, g + LOW, -WALL * C8 + 0.01, 0, g + LOW)]].slice(0, 2);
}

// ---------------------------------------------------------------- planting and furniture
/** A big shade tree with a grey trunk of several stems and heavy clumps of leaves in layers. Its leaves carry their own directions, so a clump looks round and soft. */
function laurel(s, l, G, a, b, high, r, seed) {
  const g = G.S(a, b), tone = floor(hash(seed, 1) * CROWN.length), fork = high * 0.17 + 0.5, stems = 4 + floor(hash(seed, 3) * 3), w0 = hash(seed, 4) * 6.28, thick = 0.15 + high * 0.02, X = (u, v, h) => G.at(a + u, b + v, g + h);
  G.lathe(s, BARK, a, b, g, [[thick * 1.8, -0.1], [thick * 1.2, 0.35], [thick, fork * 0.7], [thick * 1.1, fork + 0.15]], 8, w0); l.bar(BARK, X(0, 0, 0), X(0, 0, high * 0.55), thick * 1.6);
  const clumps = [[0, 0, high * 0.8, r * 0.52]]; for (const [m, d, h, q, o] of [[5, 0.42, 0.71, 0.46, 0.4], [8, 0.7, 0.54, 0.4, 0]]) for (let k = 0; k < m; k++) { const w = w0 + o + ((k + 0.5 * hash(seed, k + m)) / m) * 2 * PI, e = r * d * (0.88 + 0.26 * hash(seed, k + 20 + m)); clumps.push([e * cos(w), e * sin(w), high * (h + 0.13 * (hash(seed, k + 30 + m) - 0.5)), r * q * (0.85 + 0.35 * hash(seed, k + 40 + m))]); }
  for (let k = 0; k < stems; k++) { const c = clumps[6 + floor((k / stems) * 8)], mid = [c[0] * 0.38, c[1] * 0.38, fork + (c[2] - fork) * 0.5]; G.rod(s, BARK, X(c[0] * 0.03, c[1] * 0.03, fork * 0.6), X(...mid), thick * 0.55, 6); G.rod(s, BARK, X(...mid), X(c[0] * 0.8, c[1] * 0.8, c[2]), thick * 0.32, 4); }
  const put = (m, q) => { const dir = q.map((p) => p.n), at3 = q.map((p) => X(...p.p)), e = cross3(at3), out = dir.reduce((n, d) => n + d[0] * e[0] + d[1] * e[1] + d[2] * e[2], 0), o = out >= 0 ? [0, 1, 2] : [0, 2, 1]; s.tri(m, ...o.map((i) => at3[i])); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...o.flatMap((i) => dir[i])); };
  const heading = (u, v, h) => { const p = X(u, v, h), o = X(0, 0, 0); return [p[0] - o[0], h, p[2] - o[2]]; };
  clumps.forEach(([u, v, h, q], j) => {
    const n = 8, m = CROWN[(tone + (j % 3 === 1 ? 1 : 0)) % CROWN.length], rows = [[0.5, -0.55], [0.95, -0.25], [1, 0.12], [0.74, 0.55], [0.36, 0.8]], c = heading(u, v, h);
    // Light falls on a leaf by where it is in its clump, and a little by where the clump is in the tree.
    const make = (x, y, z) => { const e = heading(x, y, z), d = [e[0] - c[0], (z - h) * 1.5, e[2] - c[2]], D = hypot(...d) || 1, f = [e[0], z - high * 0.45, e[2]], F = hypot(...f) || 1, w = d.map((k, i) => (k / D) * 0.72 + (f[i] / F) * 0.4), W = hypot(...w) || 1; return { p: [x, y, z], n: w.map((k) => k / W) }; };
    const grid = rows.map(([e, y], i) => Array.from({ length: n }, (_, k) => { const w = ((k + i * 0.5) / n) * 2 * PI, o = 1 + 0.62 * (hash(seed + k * 3 + i * 17, j) - 0.5); return make(u + q * e * o * cos(w), v + q * e * o * sin(w), h + q * y * o); })), foot = make(u, v, h - q * 0.5), top = make(u, v, h + q * 0.9);
    for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; put(m, [foot, grid[0][k], grid[0][k2]]); put(m, [top, grid[4][k], grid[4][k2]]); for (let i = 0; i < 4; i++) { put(m, [grid[i][k], grid[i][k2], grid[i + 1][k]]); put(m, [grid[i][k2], grid[i + 1][k2], grid[i + 1][k]]); } }
    // Loose sprays break up the outline.
    for (let i = 0; i < 58; i++) {
      const w = hash(seed + i, j + 50) * 6.28, up = hash(seed + i, j + 60) * 1.45 - 0.5, z = Math.sqrt(1 - min(1, abs(up)) ** 2), e = q * (0.9 + 0.32 * hash(seed + i, j + 70)), o = [u + e * z * cos(w), v + e * z * sin(w), h + e * up * 0.86], y = 0.16 + 0.2 * hash(seed + i, j + 80), turn = hash(seed + i, j + 90) * 6.28, k = 0.26 + 0.3 * hash(seed + i, j + 110), d = [cos(turn), sin(turn), 0.7 * (hash(seed + i, j + 100) - 0.5)], f = [-sin(turn), cos(turn), 0.9 * (hash(seed + i, j + 120) - 0.4)], c4 = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([x, x2]) => make(...o.map((g2, n2) => g2 + d[n2] * k * x + f[n2] * y * x2)));
      put(m, [c4[0], c4[1], c4[2]]); put(m, [c4[0], c4[2], c4[3]]);
    }
  });
  l.skin(CROWN[tone], [[0.6, 0.45], [1, 0.62], [0.55, 0.92]].map(([e, h]) => G.ring(5, r * e, w0).map(([u, v]) => X(u, v, high * h))), { base: true });
}
const cross3 = ([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };
/** A young tree in a square of dark paving, as along the curb. */
function young(s, l, G, a, b, high = 3.6) {
  G.poly(s, "stone #55504a", [[a - 0.6, b - 0.6], [a + 0.6, b - 0.6], [a + 0.6, b + 0.6], [a - 0.6, b + 0.6]], (u, v) => G.S(u, v) + 0.012); G.rod(s, BARK, G.P(a, b), G.P(a + 0.08, b, high * 0.62), 0.045, 5); for (let k = 0; k < 6; k++) {
    const w = k * 2.4 + a + b, r = 0.45 + 0.4 * hash(k, b), h0 = high * (0.42 + 0.04 * k), tip = [a + 0.08 + cos(w) * r, b + sin(w) * r], mid = [a + 0.08 + cos(w) * r * 0.45, b + sin(w) * r * 0.45], h2 = high * (0.8 + 0.2 * hash(k, b + 1)); G.path(s, BARK, [G.P(a + 0.07, b, h0), G.P(...mid, (h0 + h2) / 2 - 0.1), G.P(...tip, h2)], 0.016);
    for (let q = 0; q < 5; q++) { const e = K_near(tip, q, k + b), y = h2 - 0.5 * hash(q, k + b); s.quad("planting #6c8f48", G.P(e[0] - 0.12, e[1], y), G.P(e[0], e[1] - 0.08, y - 0.03), G.P(e[0] + 0.12, e[1], y + 0.02), G.P(e[0], e[1] + 0.08, y + 0.03)); }
  }
}
const K_near = ([a, b], q, seed) => [a + 0.5 * (hash(q, seed + 3) - 0.5), b + 0.5 * (hash(q, seed + 4) - 0.5)];
/** A slim palm of the beds. */
function palm(s, G, a, b, high, seed) {
  const top = G.P(a + 0.2, b, high); G.rod(s, "dull #8b7f6d", G.P(a, b), top, 0.09, 6); for (let i = 0; i < 13; i++) { const w = (i / 13) * 6.28 + seed, L = 2 + hash(seed, i) * 0.7, up = 0.9 - (i % 3) * 0.5, X = (t, e = 0) => G.P(a + 0.2 + cos(w) * L * t - sin(w) * e, b + sin(w) * L * t + cos(w) * e, high + up * t * 1.5 - 1.7 * t * t); for (let k = 0; k < 5; k++) { const [t, r] = [k / 5, (k + 1) / 5], e = 0.34 * sin(PI * min(1, t + 0.25)), e2 = 0.34 * sin(PI * min(1, r + 0.18)), m = i % 2 ? "planting #5f8a3b" : "planting #6f9846"; s.quad(m, X(t), X(r), X(r, e2), X(t, e)); s.quad(m, X(t), X(t, -e), X(r, -e2), X(r)); } }
}
/** A low cycad. */
function cycad(s, G, a, b) { G.lathe(s, "dull #6b5640", a, b, G.S(a, b), [[0.2, 0], [0.24, 0.4], [0.1, 0.6]], 7); for (let i = 0; i < 16; i++) { const w = (i / 16) * 6.28 + a, L = i % 2 ? 1.25 : 0.95, y = i % 2 ? 0.35 : 0.75, X = (t, e = 0) => G.P(a + cos(w) * L * t - sin(w) * e, b + sin(w) * L * t + cos(w) * e, 0.55 + y * sin(t * 2.4) - 0.25 * t * t); for (let k = 0; k < 3; k++) { const [t, r] = [k / 3, (k + 1) / 3]; s.quad("planting #4b6f37", X(t, -0.12), X(r, -0.12 + k * 0.03), X(r, 0.12 - k * 0.03), X(t, 0.12)); } } }
/** A bench of wooden slats on iron legs. `turn` is where it looks, in degrees from east to north. */
function bench(s, G, a, b, turn) {
  const w = (turn * PI) / 180, X = (u, v, h) => G.P(a + cos(w) * v - sin(w) * u, b + sin(w) * v + cos(w) * u, h); for (const v of [-0.18, 0, 0.18]) s.bar(WOOD, X(-0.95, v, 0.45), X(0.95, v, 0.45), 0.15, 0.04); for (const h of [0.62, 0.8]) s.bar(WOOD, X(-0.95, -0.27 - (h - 0.6) * 0.2, h), X(0.95, -0.27 - (h - 0.6) * 0.2, h), 0.035, 0.14);
  for (const u of [-0.75, 0.75]) { s.bar(IRON, X(u, 0.2, 0), X(u, 0.2, 0.43), 0.05); s.bar(IRON, X(u, -0.22, 0), X(u, -0.32, 0.88), 0.05); s.bar(IRON, X(u, -0.24, 0.41), X(u, 0.22, 0.41), 0.05, 0.03); }
}
/** The white round lamp post of the square, whose top glows. */
function post(s, l, G, a, b, high = 4.3) { const g = G.S(a, b); G.lathe(s, PALE, a, b, g, [[0.17, 0], [0.17, 0.06], [0.085, 0.07], [0.085, high - 0.85]], 10); G.lathe(s, "lamp #ffc983", a, b, g, [[0.08, high - 0.85], [0.08, high - 0.06]], 10); G.lathe(s, PALE, a, b, g, [[0.095, high - 0.06], [0.095, high]], 10, 0, { base: true }); l.bar(PALE, G.P(a, b, 0), G.P(a, b, high - 0.8), 0.15); l.bar("lamp #ffc983", G.P(a, b, high - 0.8), G.P(a, b, high), 0.2); }
/** A white drum on a frame, for litter. */
function bin(s, G, a, b) { G.lathe(s, PALE, a, b, G.S(a, b), [[0.2, 0.3], [0.21, 0.92]], 10, 0, { base: true }); G.lathe(s, IRON, a, b, G.S(a, b), [[0.19, 0.925], [0.19, 0.93]], 10); for (const e of [-0.26, 0.26]) s.bar(PALE, G.P(a, b + e, 0), G.P(a, b + e, 1), 0.04); s.bar(PALE, G.P(a, b - 0.26, 0.97), G.P(a, b + 0.26, 0.97), 0.03); }
/** A shoeshine or snack stand: a steel box with a counter under a small red roof. Its panels are blank. */
function stand(s, l, G, a, b, turn) {
  const w = (turn * PI) / 180, X = (u, v, h) => G.P(a + cos(w) * v - sin(w) * u, b + sin(w) * v + cos(w) * u, h), box = (t, m, u0, v0, u1, v1, h0, h1) => t.skin(m, [h0, h1].map((h) => [[u0, v0], [u0, v1], [u1, v1], [u1, v0]].map(([u, v]) => X(u, v, h)).reverse()), { base: h0 > 0.05 });
  for (const t of [s, l]) { box(t, "metal #a9adac", -0.65, -0.4, 0.65, 0.4, 0, 0.95); t.quad("paint #b5262b", ...[[-0.95, -0.75, 2.2], [-0.95, 0.85, 2.05], [0.95, 0.85, 2.05], [0.95, -0.75, 2.2]].map((q) => X(...q)).reverse()); }
  box(s, "metal #c5c8c6", -0.72, -0.46, 0.72, 0.5, 0.95, 1); box(s, "paint #b5262b", -0.95, 0.83, 0.95, 0.87, 1.88, 2.06); box(s, "paint #a52227", -0.95, -0.77, 0.95, -0.73, 2, 2.21); for (const u of [-0.95, 0.95]) { const q = [X(u, -0.75, 2.02), X(u, 0.85, 1.88), X(u, 0.85, 2.05), X(u, -0.75, 2.2)]; s.quad("paint #b5262b", ...(u > 0 ? q.reverse() : q)); } s.quad("dull #7e2a2c", ...[[-0.93, -0.73, 2.16], [-0.93, 0.83, 2.02], [0.93, 0.83, 2.02], [0.93, -0.73, 2.16]].map((q) => X(...q))); for (const u of [-0.62, 0.62]) for (const v of [-0.38, 0.38]) s.bar(PALE, X(u, v, 0.95), X(u, v, 2.08), 0.04); box(s, "paint #c4bfb4", -0.62, -0.4, 0.62, -0.37, 1.05, 1.9);
}

// ---------------------------------------------------------------- the square
/** Walks between the beds: two diagonals that meet in the middle, and one along each side, from the map's paths. */
const MIDDLE = [35.8, 27.6], ACROSS = [[[18.5, -1], MIDDLE], [MIDDLE, [61.5, 8]], [[61.5, 8], [75, -0.6]], [MIDDLE, [61.3, 47.2]], [[61.3, 47.2], [75, 57.6]]];
/** Blocks of planting before the walks are cut out of them, as [a0, b0, a1, b1]. */
const BLOCKS = [[5.2, 0.2, 24, 18.5], [18, 0.2, 73, 6], [18, 9.8, 59.4, 45], [63.3, 0.2, 73, 56.2], [31.5, 49.2, 73, 56.2]];
function beds(K, G) {
  const half = 2.3, out = [];
  for (const [i, [a0, b0, a1, b1]] of BLOCKS.entries()) {
    let parts = [[[a0, b0], [a1, b0], [a1, b1], [a0, b1]]];
    const slice = (fn) => { parts = parts.flatMap((r) => [K.cut(r, fn), K.cut(r, (p) => -fn(p) - 2 * half)]).filter((r) => r.length > 2); };
    for (const [n, [p, q]] of ACROSS.entries()) { if (![[0], [0, 2], [], [2, 4], [4]][i].includes(n)) continue; const l = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; slice(([a, b]) => (a - p[0]) * -d[1] + (b - p[1]) * d[0] - half); }
    // The inner block is what lies between the walks that leave the middle. Its corners there stay open, and so does the floor around the bandstand.
    if (i === 2) parts = [[[18.5, -1], [61.5, 8]], [[61.5, 8], [61.3, 47.2]], [[61.3, 47.2], [33, 50]]].map(([p, q]) => {
      const to = ([u, v]) => { const l = hypot(u - MIDDLE[0], v - MIDDLE[1]); return [(u - MIDDLE[0]) / l, (v - MIDDLE[1]) / l]; }, [d, e] = [to(p), to(q)], m = to([MIDDLE[0] + d[0] + e[0], MIDDLE[1] + d[1] + e[1]]);
      return [([a, b]) => (b - MIDDLE[1]) * d[0] - (a - MIDDLE[0]) * d[1] - half, ([a, b]) => (a - MIDDLE[0]) * e[1] - (b - MIDDLE[1]) * e[0] - (q[0] === 33 ? 0 : half), ([a, b]) => (a - MIDDLE[0]) * m[0] + (b - MIDDLE[1]) * m[1] - 6.4].reduce((r, fn) => (r.length ? K.cut(r, fn) : r), parts[0]);
    });
    for (const r of parts) if (r.length > 2 && abs(K.area(r)) > 14) out.push(K.ccw(r));
  }
  return out;
}
const inside = ([a, b], r) => r.every((p, i) => { const q = r[(i + 1) % r.length]; return (q[0] - p[0]) * (b - p[1]) - (q[1] - p[1]) * (a - p[0]) > -1e-6; });

export function plazuela(K) {
  const s = K.shape(), l = K.shape(), G = tools(K); s.normals = new Map(); const { S, P, at, poly, wall, lathe } = G, [a0, b0] = (() => { const [x, y] = K.xy(KIOSK), [cx, cy] = G.xy(0, 0), w = (TURN * PI) / 180, d = [x - cx, y - cy]; return [d[0] * cos(w) + d[1] * sin(w), d[1] * cos(w) - d[0] * sin(w)]; })();
  // The edge toward the cathedral meets its forecourt and its paved squares. It is given in the cathedral's own directions.
  const church = K.turned([24.8087879, -107.3944394], 8), own = (u, v) => { const [x, y] = church.flat([u, v]), [cx, cy] = G.xy(0, 0), w = (TURN * PI) / 180, d = [x - cx, y - cy]; return [d[0] * cos(w) + d[1] * sin(w), d[1] * cos(w) - d[0] * sin(w)]; };
  const wallEdge = [own(-12.9, 10.4), own(38, 10.4)], squareEdge = [own(38, 13), own(90, 13)], south = (a) => { const [p, q] = a < squareEdge[0][0] ? wallEdge : squareEdge; return p[1] + ((q[1] - p[1]) * (a - p[0])) / (q[0] - p[0]); };
  const planter = [own(-12.72, 0), own(-12.72, 18.78)], west = (b) => (b < planter[1][1] ? planter[1][0] : AVENUE), green = beds(K, G);
  // ---- paving: square slabs with thin joints, and a row of red ones along the curb
  const cell = (t, i, j, size, fine) => {
    const a = STEP + i * size, b = STEP + j * size; let r = [[a, b], [a + size, b], [a + size, b + size], [a, b + size]];
    if (a + size < planter[0][0] || a > PALIZA || b > NORTH || b + size < -22) return; const mid = [a + size / 2, b + size / 2], w = west(mid[1]);
    const whole = r.every(([x, y]) => x >= w && x <= PALIZA && y <= NORTH && y >= south(x) && y >= south(min(PALIZA, x + size)) && y >= south(x - size)); if (!whole) { for (const fn of [([x]) => x - w, ([x]) => PALIZA - x, ([, y]) => NORTH - y]) r = K.cut(r, fn); const e = a + size / 2 < squareEdge[0][0] ? wallEdge : squareEdge; r = K.cut(r, ([x, y]) => (y - e[0][1]) - ((e[1][1] - e[0][1]) * (x - e[0][0])) / (e[1][0] - e[0][0])); if (r.length < 3) return; }
    const low = a < STEP - 1e-6, y = (u, v) => S(u, v, low); if (fine && green.some((q) => r.every((p) => inside(p, q)))) return;
    const m = mid[0] < AVENUE + 1.3 && fine ? BRICK : TILE[floor(hash(i, j) * 3)]; if (!whole || !fine) return poly(t, m, r, y);
    const g = 0.035; poly(t, m, [[a + g, b + g], [a + size, b + g], [a + size, b + size], [a + g, b + size]], y); poly(t, JOINT, [[a, b], [a + size, b], [a + size, b + g], [a, b + g]], y); poly(t, JOINT, [[a, b + g], [a + g, b + g], [a + g, b + size], [a, b + size]], y);
  };
  for (let i = -12; i < 62; i++) for (let j = -21; j < 52; j++) cell(s, i, j, CELL, true); for (let i = -2; i < 10; i++) for (let j = -4; j < 9; j++) cell(l, i, j, CELL * 7, false);
  // Its outer edges reach down to the street.
  const down = (u, v) => K.ground(...G.xy(u, v)) - 0.3, edge = (p, q, low) => { const n = Math.ceil(hypot(q[0] - p[0], q[1] - p[1]) / 4); for (let i = 0; i < n; i++) { const [c, d] = [i, i + 1].map((k) => K.lerp(p, q, k / n)); wall(s, CURB, c, d, down, (u, v) => S(u, v, low)); if (i === 0) wall(l, CURB, p, q, down, (u, v) => S(u, v, low)); } };
  edge([AVENUE, NORTH], [AVENUE, planter[1][1]], true); edge(planter[1], [AVENUE, planter[1][1]].reverse().reverse(), true); edge([squareEdge[0][0], south(41)], [PALIZA, south(PALIZA)]); edge([PALIZA, south(PALIZA)], [PALIZA, NORTH]); edge([PALIZA, NORTH], [AVENUE, NORTH]);
  // ---- the steps up from the avenue. The sidewalk climbs past them, so they run out at both ends.
  for (let k = 0; k < 6; k++) { const h = TOP - 0.16 * k, a = STEP - 0.38 * k; for (let i = 0; i < 26; i++) { const b = 15 + i * 1.45 + (k % 2) * 0.5, c = b + 1.45, m = STAIR[floor(hash(i, k) * 4)], street = min(S(a, b, true), S(a, c, true), S(a - 0.4, b, true)); if (h < street + 0.02) continue; const base = h - 0.17; s.quad(m, at(a, c, base), at(a, b, base), at(a, b, h), at(a, c, h)); if (k) s.quad(STAIR[2], at(a, b, h), at(a + 0.38, b, h), at(a + 0.38, c, h), at(a, c, h)); s.bar(NOSE, at(a, b, h - 0.02), at(a, c, h - 0.02), 0.05, 0.05); } }
  wall(l, STAIR[0], [STEP, 52], [STEP, 15], (u, v) => S(u, v, true) - 0.1, TOP);
  // ---- beds of bare earth and low plants, with a curb
  green.forEach((r, n) => {
    const fine = K.inset(r, 0.24), y = (u, v) => S(u, v) + 0.07, box = [0, 1].map((i) => [min(...fine.map((p) => p[i])), max(...fine.map((p) => p[i]))]); poly(l, SOIL, r, (u, v) => S(u, v) + 0.1); const Z = 3.4; for (let i = floor(box[0][0] / Z); i * Z < box[0][1]; i++) for (let j = floor(box[1][0] / Z); j * Z < box[1][1]; j++) { let q = fine; for (const fn of [([a]) => a - i * Z, ([a]) => (i + 1) * Z - a, ([, b]) => b - j * Z, ([, b]) => (j + 1) * Z - b]) q = q.length ? K.cut(q, fn) : q; if (q.length > 2) poly(s, hash(i, j + n) < 0.25 ? "dull #7f6248" : SOIL, q, y); }
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], L = hypot(q[0] - p[0], q[1] - p[1]), m = max(1, Math.round(L / 3)); for (let k = 0; k < m; k++) { const [c, d] = [k, k + 1].map((e) => K.lerp(p, q, e / m)); s.bar(CURB, P(...c, 0.06), P(...d, 0.06), 0.26, 0.28); } });
    // Shrubs near the edge, in loose groups, and a cycad or two.
    const c = r.reduce((t, p) => [t[0] + p[0] / r.length, t[1] + p[1] / r.length], [0, 0]); for (let k = 0; k < 46; k++) { const i = floor(hash(k, n + 3) * r.length), p = K.lerp(K.lerp(r[i], r[(i + 1) % r.length], hash(k, n + 5)), c, 0.1 + 0.25 * hash(k, n + 7)); if (hash(floor(p[0] / 4), floor(p[1] / 4) + n) < 0.45 || !inside(p, fine) || (n === 0 && p[1] < 14)) continue; const q = 0.35 + 0.3 * hash(k, n + 9); lathe(s, LEAF[k % 4], ...p, S(...p), [[q * 0.7, 0.05], [q, q * 0.6], [q * 0.7, q * 1.25], [q * 0.2, q * 1.5]], 7, k); } if (n % 2 === 1) for (const t of [0.3, 0.62]) cycad(s, G, ...K.lerp(r[0], c, t));
  });
  // Low iron fences where the photo from the avenue shows them.
  const fence = (list) => { for (let i = 0; i + 1 < list.length; i++) { const [p, q] = [list[i], list[i + 1]], n = Math.round(hypot(q[0] - p[0], q[1] - p[1]) / 0.3); s.bar(IRON, P(...p, 0.62), P(...q, 0.62), 0.03); s.bar(IRON, P(...p, 0.26), P(...q, 0.26), 0.02); for (let k = 0; k <= n; k++) G.rod(s, IRON, P(...K.lerp(p, q, k / n), 0.05), P(...K.lerp(p, q, k / n), k % 6 ? 0.62 : 0.74), k % 6 ? 0.012 : 0.025); } }; fence([[14.6, 0.45], [5.5, 0.45], [5.5, 13]]);
  // Round planters of honey stone with a dark rim to sit on, a clipped hedge and a tree.
  const round = [[9.6, 52.2, 2.6], [20.5, 56, 2.3], [8.6, 23.4, 2.5], [31.5, 60.5, 2.2], [45, 64.4, 2], [58, 64.8, 2], [71, 64, 2.1]]; for (const [a, b, r] of round) { const g = S(a, b); for (let j = 0; j < 2; j++) for (let k = 0; k < 18; k++) { const [w, v] = [k, k + 1].map((e) => ((e + j * 0.5) / 18) * 2 * PI), c = (e, h) => at(a + r * cos(e), b + r * sin(e), g + h); s.quad(HONEY[floor(hash(k, j + a) * 4)], c(w, j ? 0.22 : -0.5), c(v, j ? 0.22 : -0.5), c(v, j ? 0.46 : 0.22), c(w, j ? 0.46 : 0.22)); } lathe(s, COPING, a, b, g, [[r - 0.42, 0.46], [r + 0.06, 0.46], [r + 0.06, 0.56], [r - 0.42, 0.56]], 24, 0, { cap: false }); lathe(l, HONEY[0], a, b, g, [[r, 0], [r, 0.55]], 8); lathe(s, SOIL, a, b, g, [[r - 0.4, 0.4], [r - 0.4, 0.42]], 18); for (let k = 0; k < 14; k++) { const [w, v] = [k, k + 1].map((e) => (e / 14) * 2 * PI), q = r - 0.78; s.bar(LEAF[k % 2], at(a + q * cos(w), b + q * sin(w), g + 0.7), at(a + q * cos(v), b + q * sin(v), g + 0.7), 0.5, 0.62); } }
  // The red bed at the northwest corner, and the one along the cathedral's fence and its north wall.
  const low = (r, m, tall, fill) => { const c = K.ccw(r), f = K.inset(c, 0.12); c.forEach((p, i) => { const q = c[(i + 1) % c.length], h = max(S(...p), S(...q)); for (const t of [s, l]) t.bar(m, at(...p, h + tall / 2 - 0.2), at(...q, h + tall / 2 - 0.2), 0.26, tall + 0.4); }); for (const t of [s, l]) poly(t, fill, f, (u, v) => S(u, v) + (tall < 0.5 ? 0.08 : 0.3)); };
  low([[5, 59.5], [13.5, 61], [13.5, 65.5], [1.5, 65.5], [1.5, 59.5]], "paint #b0634d", 0.5, "planting #5d7f3f"); for (let k = 0; k < 9; k++) lathe(s, LEAF[k % 4], 2.6 + k * 1.2, 64.2 - (k % 3) * 1.1, S(8, 62) + 0.2, [[0.4, 0], [0.62, 0.35], [0.45, 0.75], [0.1, 0.95]], 7, k);
  const strip = [[3, south(3) + 0.3], [39, south(39) + 0.3], [39, south(39) + 2.7], [3, south(3) + 2.7]], bank = [[46, south(46) + 0.4], [79, south(79) + 0.4], [79, south(79) + 4.4], [46, south(46) + 4.4]]; low(strip, CURB, 0.3, SOIL); low(bank, CURB, 0.35, SOIL); for (let k = 0; k < 30; k++) { const a = 4.2 + k * 1.16, q = 0.5 + 0.2 * hash(k, 31); lathe(s, LEAF[k % 4], a, south(a) + 1.1 + 0.8 * hash(k, 33), S(a, south(a) + 1.4), [[q * 0.8, 0.1], [q, q * 0.8], [q * 0.7, q * 1.5], [q * 0.2, q * 1.8]], 7, k); }
  // The tall stone block in the middle, without its statue.
  { const g = S(...MIDDLE), sq = (t, m, r, h0, h1, r1 = r) => t.skin(m, [[r, h0], [r1, h1]].map(([e, h]) => [[-e, -e], [e, -e], [e, e], [-e, e]].map(([u, v]) => at(MIDDLE[0] + u, MIDDLE[1] + v, g + h)))); for (const t of [s, l]) { sq(t, "stone #b08a68", 1.7, -0.2, 0.2); sq(t, "stone #b98f6c", 1.25, 0.2, 0.55); sq(t, "paint #cf9774", 0.85, 0.55, 3.1, 0.78); sq(t, "paint #d6a27f", 0.92, 3.1, 3.3); } }
  // The plain yellow wall that curves across the southeast corner.
  { const c = [63.5, 1.2], r = 5.2, n = 14; for (const [t, m] of [[s, n], [l, 4]]) for (let k = 0; k < m; k++) { const [w, v] = [k, k + 1].map((e) => ((38 + (92 * e) / m) * PI) / 180), X = (e, q, h) => at(c[0] + q * cos(e), c[1] + q * sin(e), S(63.5, 5) + h); t.quad("paint #c9c53a", X(w, r, 0), X(v, r, 0), X(v, r, 2.9), X(w, r, 2.9)); t.quad("paint #c2be36", X(v, r - 0.18, 0), X(w, r - 0.18, 0), X(w, r - 0.18, 2.9), X(v, r - 0.18, 2.9)); t.quad("paint #d2cf58", X(w, r - 0.18, 2.9), X(w, r, 2.9), X(v, r, 2.9), X(v, r - 0.18, 2.9)); if (!k) t.quad("paint #c2be36", X(w, r - 0.18, 0), X(w, r, 0), X(w, r, 2.9), X(w, r - 0.18, 2.9)); if (k === m - 1) t.quad("paint #c2be36", X(v, r, 0), X(v, r - 0.18, 0), X(v, r - 0.18, 2.9), X(v, r, 2.9)); } }
  // ---- the bandstand
  const steps = bandstand(s, l, G, a0, b0);
  // ---- trees
  const big = [[8.8, 5, 11.5, 5.4], [8.2, 13.4, 12.4, 5.8], [16.8, 8.6, 10.6, 4.9], [16.5, 16, 9.8, 4.2], [28, 3.2, 11, 5], [38.5, 3, 11.8, 5.4], [49, 3.4, 10.8, 4.9], [35, 13.6, 11.4, 5.2], [45, 13, 12.2, 5.6], [54, 11.6, 10.2, 4.6], [44, 21.4, 9.8, 4.4], [55.8, 20.5, 12.4, 5.7], [57.2, 31, 11.6, 5.3], [50, 27.5, 10.4, 4.7], [57, 40.2, 10.4, 4.7], [33.2, 40.6, 11.2, 5], [42, 42.4, 12, 5.5], [50.6, 43.6, 9.4, 4.2], [68, 12, 11.8, 5.4], [68.6, 21, 12.6, 5.8], [67.8, 30.5, 11, 5], [68.4, 39.8, 11.8, 5.4], [68, 48.5, 10.2, 4.6], [36, 53, 11, 5], [46, 52.6, 11.8, 5.3], [56.4, 53, 10.6, 4.8], [50.5, south(50.5) + 2.4, 9.6, 4], [58, south(58) + 2.6, 11.2, 4.6], [66, south(66) + 2.4, 10.4, 4.2], [74, south(74) + 2.6, 9.4, 3.8], [9.6, 52.2, 14.2, 6.6], [20.5, 56, 10.2, 4.7], [8.6, 23.4, 9.2, 4.2], [31.5, 60.5, 9.8, 4.6], [45, 64.4, 9.2, 4.4], [58, 64.8, 10, 4.8], [71, 64, 10.4, 4.9]];
  big.forEach(([a, b, h, r], i) => laurel(s, l, G, a, b, h, r, i * 13 + 5));
  for (const [i, [a, b, h]] of [[12.6, 9.4, 4.2], [12.2, 15.6, 3.6], [22, 4.6, 4.6], [33, 4.8, 3.9], [44, 4.6, 5], [40.6, 14.4, 4.4], [50.4, 13.8, 3.8], [55, 26, 4.8], [53.4, 35.6, 4], [38.6, 38.4, 4.4], [70.6, 6, 4.2], [70.8, 26, 4.6], [70.4, 44, 4], [8.4, 63, 4.4], [11.6, 63.6, 3.2]].entries()) palm(s, G, a, b, h, i);
  for (const b of [-6, 9, 24.5, 39, 54, 68]) young(s, l, G, AVENUE + 1.5, b, 3.2 + hash(b) * 1); for (const b of [-9, 6, 22, 38, 55]) young(s, l, G, 80.6, b, 3.4 + hash(b, 2) * 1.2);
  // ---- furniture
  for (const b of [2.5, 33, 62]) { const g = S(AVENUE + 1, b); lathe(s, PALE, AVENUE + 1, b, g, [[0.2, 0], [0.2, 0.05], [0.1, 0.06], [0.07, 9]], 9); l.bar(PALE, P(AVENUE + 1, b), P(AVENUE + 1, b, 9), 0.17); }
  for (const [a, b, w] of [[7.5, -0.7, 270], [11.5, -0.7, 270], [27, -0.7, 270], [34, -0.7, 270], [43, -0.7, 270], [52, -0.7, 270], [28, 6.9, 90], [38, 6.9, 90], [48, 6.9, 90], [36, 9, 270], [46, 9, 270], [29.4, 38, 180], [29.4, 43, 180], [40, 46, 90], [48, 46, 90], [41, 48.3, 270], [52, 48.3, 270], [62.4, 14, 180], [62.4, 22, 180], [62.4, 31, 180], [62.4, 39, 180], [60.3, 18, 0], [60.3, 27, 0], [60.3, 36, 0], [73.9, 9, 0], [73.9, 15, 0], [73.9, 22, 0], [73.9, 34, 0], [73.9, 41, 0], [73.9, 50, 0], [18, 66.6, 90], [24, 66.6, 90], [30, 66.6, 90]]) bench(s, G, a, b, w);
  for (const [a, b] of [[15.6, -2.2], [31, -2.2], [47, -2.2], [62, -2.2], [21, 11.2], [27.6, 26.6], [36, 35.2], [43.4, 28.4], [49.6, 20], [50, 36.4], [61.4, 27.6], [61.4, 10.6], [56, 47.6], [38, 47.6], [27, 48], [14, 45.6], [3.4, 56.5], [10, 30], [75.4, 2], [75.4, 19], [75.4, 37], [75.4, 56], [24, 64], [38.5, 63], [52, 61], [65, 62.4], [78, 66], [30, south(30) + 6], [56, south(56) + 7]]) post(s, l, G, a, b);
  for (const [a, b] of [[2.6, 14], [2.4, -2.6], [29.6, 34], [58, -2.4], [74.4, 28], [25.5, 47.5]]) bin(s, G, a, b);
  for (const [a, b, w] of [[13, -3.4, 270], [20.4, -2.8, 250], [75.2, 5, 0], [75.2, 12.4, 0], [75.2, 25.4, 0], [75.2, 30.6, 0], [75.2, 45.4, 0], [55, south(55) + 5.4, 90], [68.5, south(68.5) + 5.6, 90]]) stand(s, l, G, a, b, w);
  // Black posts with a light in the top keep cars off along Avenida Paliza.
  for (let b = -18.6; b < 71; b += 2.4) { const a = PALIZA - 1.2, g = S(a, b); lathe(s, IRON, a, b, g, [[0.1, 0], [0.1, 0.72]], 8); lathe(s, "lamp #ffe2b0", a, b, g, [[0.075, 0.7], [0.075, 0.9]], 6); for (let k = 0; k < 4; k++) { const w = (k / 4) * 2 * PI + 0.4; s.bar(IRON, at(a + 0.09 * cos(w), b + 0.09 * sin(w), g + 0.7), at(a + 0.09 * cos(w), b + 0.09 * sin(w), g + 0.9), 0.03); } lathe(s, IRON, a, b, g, [[0.105, 0.9], [0.105, 1]], 8, 0, { base: true }); }
  const along = paseo(K, s);
  // ---- where people walk: strips over the whole square, then the stairs and the floor of the bandstand
  const floors = []; const spot = (a, b, h) => [...G.xy(a, b), h];
  for (let b = south(80) + 1.6; b < NORTH - 1; b += 4) { const c = max(b, -19), from = c < planter[1][1] ? planter[1][0] + 0.2 : AVENUE + 0.2, xs = [from, 0, STEP - 1.6, STEP]; for (let a = 10; a < PALIZA - 1; a += 7) xs.push(a); xs.push(PALIZA - 0.2); const line = xs.filter((a) => c > south(a) + 0.8); if (line.length > 1) floors.push({ width: 2.4, line: line.map((a) => spot(a, c, S(a, c))) }); }
  for (const [width, line] of steps) floors.push({ width, line: line.map((q) => spot(...q)) }); floors.push(...along);
  return { s, light: l, at: K.xy(KIOSK), floors };
}

/** Paseo del Ángel, the street for walking behind the cathedral. */
const PASEO = [[24.8094041, -107.3917591], [24.8093317, -107.3917458], [24.8091983, -107.3925951], [24.8090396, -107.3936043], [24.8091328, -107.3936215], [24.8092801, -107.3926102]];
function paseo(K, s) {
  // The map draws its own road and sidewalks here, so the middle lies just above that road and the sides just above those sidewalks. Returns where people walk.
  const { pave, lerp, len, strip } = K, r = PASEO.map(K.xy), PALE = "stone #bfae98", DARK = "stone #8f7f6c", LANE = 3, LOW = 0.1, HIGH = 0.23, floors = [];
  const mid = [lerp(r[3], r[4], 0.5), lerp(r[2], r[5], 0.5), lerp(r[1], r[0], 0.39)], sides = [[r[4], r[5], r[0]], [r[3], r[2], r[1]]].map((out) => ({ out, edge: out.map((p, i) => lerp(mid[i], p, LANE / len(mid[i], p))) }));
  const curb = (p, q) => { const n = max(1, Math.round(len(p, q) / 8)), at = (t) => { const c = lerp(p, q, t); return [c[0], K.ground(...c) + HIGH - 0.125, -c[1]]; }; for (let k = 0; k < n; k++) s.bar("stone #ab9b86", at(k / n), at((k + 1) / n), 0.14, 0.26); };
  for (let i = 0; i < 2; i++) {
    pave(s, [sides[0].edge[i], sides[1].edge[i], sides[1].edge[i + 1], sides[0].edge[i + 1]], PALE, LOW); for (const { out, edge } of sides) { pave(s, [edge[i], edge[i + 1], out[i + 1], out[i]], PALE, HIGH); curb(edge[i], edge[i + 1]); }
    const [a, b] = [mid[i], mid[i + 1]], l = len(a, b), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]]; for (let k = 4; k < l; k += 8) { const c = [a[0] + d[0] * k, a[1] + d[1] * k], at = (v) => [c[0] + n[0] * v, c[1] + n[1] * v]; for (const [v, w, h] of [[-LANE + 0.07, LANE - 0.07, LOW], [LANE + 0.07, 4.4, HIGH], [-4.4, -LANE - 0.07, HIGH]]) pave(s, strip(at(v), at(w), 0.6), DARK, h + 0.02); }
  }
  for (const { out, edge } of sides) { curb(edge[0], out[0]); curb(edge[2], out[2]); const line = []; for (let i = 0; i < 2; i++) for (let k = 0; k < 10; k++) line.push(lerp(lerp(edge[i], out[i], 0.5), lerp(edge[i + 1], out[i + 1], 0.5), k / 10)); line.push(lerp(edge[2], out[2], 0.5)); floors.push({ width: 2.1, line: line.slice(0, out === sides[0].out ? 21 : 15).map((p) => [...p, K.ground(...p) + HIGH]) }); }
  floors.push({ width: 5.8, line: Array.from({ length: 21 }, (_, k) => (k < 10 ? lerp(mid[0], mid[1], k / 10) : lerp(mid[1], mid[2], (k - 10) / 10))).map((p) => [...p, K.ground(...p) + LOW]) });
  for (const [a, b] of [[r[3], r[4]], [r[1], r[0]]]) for (let k = 0; k < 7; k++) { const p = lerp(a, b, (k + 0.5) / 7), g = K.ground(...p) + (abs(k - 3) < 2 ? LOW : HIGH); s.skin("metal #2d3032", [K.round(0.11, g, 8, p[0], -p[1]), K.round(0.11, g + 0.85, 8, p[0], -p[1]), K.round(0.05, g + 0.95, 8, p[0], -p[1])]); }
  return floors;
}
