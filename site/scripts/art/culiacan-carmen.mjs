// The Parroquia de Nuestra Señora del Carmen in Culiacán: the church under its great arch with the parish buildings and fences around it, and the corner in front with its steps, trees, poles and lamps, for culiacan.mjs.
// Photos: Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), at https://www.sinaloa360.com/parroquia-de-nuestra-senora-del-carmen/. Cameras were fitted to two of December 2020 at once: one from the street and one from a drone whose file says where it flew, with the cathedral's towers behind it. One of May 2019 shows the same front in daylight, before it was painted purple. OpenStreetMap (ODbL) gives the plot, and Google Open Buildings 2.5D the length and height of the vault and the houses behind it.
// The picture of the Virgin with its planter and altar, the medallions, the bust in the garden, the carving on the stone cross, signs, lettering and advertising are left out. Keep them so.
const { PI, cos, sin, min, max, abs, hypot, floor, sqrt, sign } = Math;
/** The middle of the front in meters from the map's center, the way it looks (clockwise from north), and the sidewalk's height at its foot. */
const MID = [3292.4, 561.7], LOOKS = 126, Z = 40.475, PAVE = 0.225;
const PLUM = "paint #741b53", RIM = "concrete #c9c2c0", SHELL = "concrete #cdbfae", WING = "concrete #c9b8a5", LIT = "flood #e4e1da", LIP = "flood #f1eee8", GAP = "dull #37312d", CROSS = "concrete #c8beaf", WHITE = "paint #d9dade", BEIGE = "paint #d3bfa8", CREAM = "paint #ddd0b6", TRIM = "paint #c3ac96", PINK = "paint #d2b8ab", PANEL = "paint #dfd2b4", ROOF = "concrete #cfcbc3", BLACK = "dull #3b3d42", BRONZE = "metal #5a4a3c", IRON = "metal #33302e", RUST = "metal #85543c", GRID = "metal #b9bcc0", SHEET = "metal #d5d8dc", BLUISH = "metal #aeb7bd", TAUPE = "metal #857a6d", CLAY = "stone #a9674f", GLASS = "glass #4b4f52", AMBER = "lamp #b98631", PALE = "glass #8f8a7d", STONE = "stone #cdb3a4", STONE2 = "stone #c1a596", TILE = ["stone #c97f6e", "stone #c47867", "stone #cf8877"], EDGE = "paint #a03630", BRICKS = ["stone #a2776e", "stone #997066"], YELLOW = "paint #e0ae2c", WALK = ["concrete #aaa59c", "concrete #a6a198", "concrete #aeaaa0", "concrete #a29d94"], CURB = "concrete #b9b4aa", WOOD = "wood #4f3a2c", POLE = "concrete #a8a298", BARK = "dull #8a7c6c", SOIL = "dull #6f5a47";
const LEAF = ["planting #4f7034", "planting #5b7d3b", "planting #466530", "planting #688a45"], DEEP = ["planting #3f5c2c", "planting #4a6833", "planting #557339", "planting #38522a"];
const hash = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 3.1) * 43758.5453; return v - floor(v); };

/** The outline of an arch from its left foot to its right one, as [across, up]. */
const arch = (w, h, q, n, foot = -0.7) => [[-w, foot], ...Array.from({ length: n + 1 }, (_, i) => { const a = (2 * i) / n - 1; return [sign(a) * w * abs(a) ** (2 * q), h * (1 - a * a)]; }), [w, foot]];
const OUTER = [7.2, 17.9, 0.46], INNER = [6.78, 17.46, 0.46], HOOD = [4.05, 14.8, 0.5], MOUTH = [3.72, 14.46, 0.5], BACK = [3.5, 14.25, 0.5];
const wide = ([w, h, q], y) => (y >= h ? 0 : w * (1 - max(0, y) / h) ** q);
/** Where the plum wall, the hood around the entrance, the doors, the slats and the parts behind stand, in meters out from the front. */
const SET = -0.42, OUT = 1.85, DOOR = 0.95, SLAT = 0.42, AISLE = -0.5, ARMS = [-20.6, -33], END = -33.2, APSE = -35.3, HALL = 9.1;

function tools(K) {
  const a = (LOOKS * PI) / 180, F = [sin(a), cos(a)], E = [-cos(a), sin(a)], flat = (u, v) => [MID[0] + F[0] * u + E[0] * v, MID[1] + F[1] * u + E[1] * v];
  /** From the front: u out toward the corner, v to the right as you look at it, h above the sidewalk. Q takes meters east and north. */
  const P = (u, v, h) => { const [x, y] = flat(u, v); return [x, Z + h, -y]; }, Q = (x, y, h) => [x, Z + h, -y], way = (u, v, h = 0) => [F[0] * u + E[0] * v, h, -(F[1] * u + E[1] * v)];
  /** Three or four corners in either order, turned to look along `d`. `list` gives each corner its own direction, so a curve looks round. */
  const face = (t, m, d, pts, list) => {
    let n = K.cross(K.sub(pts[1], pts[0]), K.sub(pts[2], pts[0])); if (hypot(...n) < 1e-9 && pts[3]) n = K.cross(K.sub(pts[2], pts[0]), K.sub(pts[3], pts[0])); if (hypot(...n) < 1e-9) return;
    const k = pts.map((_, i) => i); if (n[0] * d[0] + n[1] * d[1] + n[2] * d[2] < 0) k.reverse();
    for (let i = 2; i < k.length; i++) { const o = [k[0], k[i - 1], k[i]]; t.tri(m, ...o.map((j) => pts[j])); if (list && t.normals) { if (!t.normals.has(m)) t.normals.set(m, []); t.normals.get(m).push(...o.flatMap((j) => { const l = hypot(...list[j]) || 1; return list[j].map((c) => c / l); })); } }
  };
  /** An upright wall between two spots on the ground, on the side that `d` points to. */
  const wall = (t, m, A, B, h0, h1, d) => face(t, m, d ?? [-(B[1] - A[1]), 0, -(B[0] - A[0])], [Q(...A, h0), Q(...B, h0), Q(...B, h1), Q(...A, h1)]);
  /** A block over a ring on the ground. */
  const block = (t, m, ring, h0, h1, top = m, base = false) => {
    const r = K.ccw(ring); r.forEach((A, i) => { const B = r[(i + 1) % r.length], l = hypot(B[0] - A[0], B[1] - A[1]); face(t, m, [(B[1] - A[1]) / l, 0, (B[0] - A[0]) / l], [Q(...A, h0), Q(...B, h0), Q(...B, h1), Q(...A, h1)]); });
    for (const [h, d] of base ? [[h1, 1], [h0, -1]] : [[h1, 1]]) for (let i = 2; i < r.length; i++) face(t, top, [0, d, 0], [Q(...r[0], h), Q(...r[i - 1], h), Q(...r[i], h)]);
  };
  const box = (t, m, u0, u1, v0, v1, h0, h1, top = m, base = true) => block(t, m, [flat(u0, v0), flat(u1, v0), flat(u1, v1), flat(u0, v1)], h0, h1, top, base);
  const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  /** The skin between two arches of the same number of points. `side` is 1 for the outside and -1 for the inside. */
  const skin = (t, m, A, u0, B, u1, side, steps = 1) => { const mid = (l, i) => l[min(l.length - 1, max(0, i))], turn = (l, i) => { const [p, q] = [mid(l, i - 1), mid(l, i + 1)], w = way(0, (p[1] - q[1]) * side, 0); return [w[0], (q[0] - p[0]) * side, w[2]]; }; for (let k = 0; k < steps; k++) { const at = (i, f) => P(u0 + (u1 - u0) * f, A[i][0] + (B[i][0] - A[i][0]) * f, A[i][1] + (B[i][1] - A[i][1]) * f); for (let i = 0; i + 1 < A.length; i++) { const [p, q] = [turn(A, i), turn(A, i + 1)].map((n) => { const l = hypot(...n) || 1; return n.map((c) => c / l); }), d = p.map((c, j) => c + q[j]); face(t, m, d, [at(i, k / steps), at(i + 1, k / steps), at(i + 1, (k + 1) / steps), at(i, (k + 1) / steps)], [p, q, q, p]); } } };
  /** The flat ring between two arches in one plane, or a whole flat arch when B is left out. */
  const ring = (t, m, u, A, B, d = 1, steps = 1) => { const at = (i, f) => { const b = B ? B[i] : [0, A[i][1]]; return P(u, A[i][0] + (b[0] - A[i][0]) * f, A[i][1] + (b[1] - A[i][1]) * f); }; for (let k = 0; k < steps; k++) for (let i = 0; i + 1 < A.length; i++) face(t, m, way(d, 0), [at(i, k / steps), at(i + 1, k / steps), at(i + 1, (k + 1) / steps), at(i, (k + 1) / steps)]); };
  const circle = (r, n, turn = 0) => Array.from({ length: n }, (_, i) => { const w = ((i + turn) / n) * 2 * PI; return [r * cos(w), r * sin(w)]; });
  /** A body turned on a lathe around a spot, from radii and heights. */
  const lathe = (t, m, [x, y], list, n = 10, o = { base: true }) => t.skin(m, list.map(([r, h]) => circle(r, n).map(([a, b]) => Q(x + a, y + b, h))), o);
  /** A thin rod without ends. */
  const rod = (t, m, p, q, w, n = 3) => { const d = K.sub(q, p), l = hypot(...d) || 1, e = d.map((v) => v / l), c = K.cross(e, abs(e[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]), cl = hypot(...c), x = c.map((v) => v / cl), y = K.cross(x, e), at = (o, i) => { const g = (i / n) * 2 * PI; return o.map((v, j) => v + w * (x[j] * cos(g) + y[j] * sin(g))); }; for (let i = 0; i < n; i++) t.quad(m, at(p, i + 1), at(p, i), at(q, i), at(q, i + 1)); };
  const path = (t, m, pts, w, n) => { for (let i = 0; i + 1 < pts.length; i++) rod(t, m, pts[i], pts[i + 1], w, n); };
  /** Height of the paving above Z at a spot: the map's own ground with a sidewalk on it, just over the 0.2 m of the one that the site lays along every street. */
  const S = (x, y) => K.ground(x, y) + PAVE - Z;
  return { K, F, E, flat, P, Q, way, face, wall, block, box, rect, skin, ring, circle, lathe, rod, path, S };
}
/** A shape that keeps its own directions for round parts. */
const smooth = (K) => { const s = K.shape(); s.normals = new Map(); return s; };
const lowest = (K, spots) => spots.reduce((a, b) => (K.ground(...b) < K.ground(...a) ? b : a));

// ---------------------------------------------------------------- the church
function front(s, l, G) {
  const { P, way, face, box, skin, ring, rod, lathe, flat } = G;
  for (const [t, n] of [[s, 56], [l, 10]]) {
    const fine = t === s, A = (o) => arch(...o, n), [o, i, h, m, b] = [OUTER, INNER, HOOD, MOUTH, BACK].map(A);
    ring(t, RIM, 0, o, i); skin(t, "concrete #c8c1bf", i, 0, i, SET, -1); ring(t, PLUM, SET, i, h, 1, fine ? 4 : 1); ring(t, "concrete #cac3c1", OUT, h, m);
    skin(t, "concrete #c7c0be", h, SET, h, OUT, 1); skin(t, "flood #dedbd4", m, OUT, b, fine ? 0.3 : SLAT, -1, fine ? 3 : 1); ring(t, fine ? GAP : LIT, fine ? 0.3 : SLAT, b, null);
  }
  // Leaning slats of concrete, each with a dark gap below it, and one row of glass blocks.
  const slat = (h, tall, v0, v1) => { for (const e of [-1, 1]) { const w0 = wide(BACK, h) + 0.04, w1 = wide(BACK, h + tall) + 0.04, a = v0, b = (w) => min(v1, w); if (b(w0) <= a + 0.05) continue; const q = (u, v, y) => P(u, e * v, y), hi = max(a, b(w1)), lo = b(w0), n = lo - a > 1.6 ? 2 : 1;
    for (let k = 0; k < n; k++) { const [f, g] = [k / n, (k + 1) / n], x = (w, r) => a + (w - a) * r; face(s, LIT, way(1, 0, 0.7), [q(0.68, x(lo, f), h + 0.07), q(0.68, x(lo, g), h + 0.07), q(0.45, x(hi, g), h + tall), q(0.45, x(hi, f), h + tall)]); face(s, LIP, way(1, 0), [q(0.68, x(lo, f), h), q(0.68, x(lo, g), h), q(0.68, x(lo, g), h + 0.07), q(0.68, x(lo, f), h + 0.07)]); face(s, LIT, [0, -1, 0], [q(0.68, x(lo, f), h), q(0.68, x(lo, g), h), q(0.3, x(lo, g), h + 0.05), q(0.3, x(lo, f), h + 0.05)]); } } };
  const FOOT = 3.62, PITCH = 0.47;
  for (let k = 0; k < 23; k++) { const h = FOOT + k * PITCH, bar = h < 12.6 ? 0.44 : 0; if (k === 2) { for (const e of [-1, 1]) for (const [a, b] of [[0.52, 1.62], [1.8, 2.92]]) { face(s, "glass #8c948f", way(1, 0), [P(0.46, e * a, h + 0.06), P(0.46, e * b, h + 0.06), P(0.46, e * b, h + 0.4), P(0.46, e * a, h + 0.4)]); for (let j = 0; j <= 6; j++) s.bar(LIT, P(0.47, e * (a + ((b - a) * j) / 6), h + 0.04), P(0.47, e * (a + ((b - a) * j) / 6), h + 0.42), 0.025); for (const y of [0.05, 0.22, 0.41]) s.bar(LIT, P(0.47, e * a, h + y), P(0.47, e * b, h + y), 0.03); } for (const e of [-1, 1]) box(s, LIT, 0.32, 0.6, e * 1.71 - 0.1, e * 1.71 + 0.1, h - 0.02, h + 0.47); } else slat(h, 0.375, bar, 9); }
  // The plain cross before the slats.
  box(s, CROSS, 0.4, 0.86, -0.45, 0.45, 3.5, 12.85); box(s, CROSS, 0.4, 0.88, -1.56, 1.56, 10.42, 11.35); box(l, CROSS, SLAT, 0.86, -0.45, 0.45, 3.5, 12.85); box(l, CROSS, SLAT, 0.88, -1.56, 1.56, 10.42, 11.35);
  // A small floodlight at its foot, on the ledge over the doors.
  box(s, IRON, 0.9, 1.1, -0.17, 0.17, 3.68, 3.98); face(s, "lamp #f4efe0", way(1, 0), [P(1.11, -0.13, 3.72), P(1.11, 0.13, 3.72), P(1.11, 0.13, 3.94), P(1.11, -0.13, 3.94)]);
  const W = wide(BACK, 3.5) + 0.02; box(s, "concrete #b3a08c", 0.3, 1.22, -W, W, 3.44, 3.6); box(l, BRONZE, SLAT, DOOR, -W, W, 0.4, 3.6);
  doors(s, G);
}
/** The iron gates: two tall leaves of square lattice with plates and amber glass in the shape of a cross, a narrow door on each side, and square lights over them. */
function doors(s, G) {
  const { P, way, face, box, rod, circle } = G, LOW = 0.46, HIGH = 3.32, q = (m, v0, v1, h0, h1, u) => face(s, m, way(1, 0), [P(u, v0, h0), P(u, v1, h0), P(u, v1, h1), P(u, v0, h1)]), v = (x, h0, h1, w = 0.035, u = DOOR) => s.bar(BRONZE, P(u, x, h0), P(u, x, h1), w), hz = (x0, x1, h, w = 0.03, u = DOOR) => s.bar(BRONZE, P(u, x0, h), P(u, x1, h), w);
  const W = wide(BACK, 1) - 0.06; q("lamp #8b7c69", -W, W, LOW - 0.1, 3.46, 0.62); box(s, BRONZE, DOOR - 0.1, DOOR + 0.06, -W, W, HIGH, 3.45); box(s, "concrete #8f8175", 0.6, DOOR + 0.12, -W, W, LOW - 0.1, LOW);
  for (const e of [-1, 1]) {
    box(s, BRONZE, DOOR - 0.08, DOOR + 0.07, e * 2.16 - 0.07, e * 2.16 + 0.07, LOW, HIGH); box(s, BRONZE, DOOR - 0.06, DOOR + 0.05, e * 0.05 - 0.035, e * 0.05 + 0.035, LOW, HIGH);
    const a = 0.1, b = 2.08, x = (t) => e * (a + (b - a) * t);
    // Amber glass behind the lattice: a broad upright and a broad arm.
    q(AMBER, min(x(0.36), x(0.64)), max(x(0.36), x(0.64)), 0.75, 3.1, 0.7); for (const [t0, t1] of [[0.12, 0.36], [0.64, 0.9]]) q(AMBER, min(x(t0), x(t1)), max(x(t0), x(t1)), 1.95, 2.5, 0.7);
    for (let k = 0; k <= 12; k++) v(x(k / 12), LOW, HIGH, k % 12 ? 0.022 : 0.05); for (let k = 0; k <= 17; k++) hz(x(0), x(1), LOW + 0.06 + (k * (HIGH - LOW - 0.12)) / 17, k % 17 ? 0.02 : 0.05);
    for (const t of [0.2, 0.68]) box(s, "metal #4c4038", DOOR - 0.02, DOOR + 0.05, min(x(t), x(t + 0.12)), max(x(t), x(t + 0.12)), 0.62, 1.78);
    for (const t of [0.03, 0.97]) for (let k = 0; k < 6; k++) { const c = [x(t), 1.05 + k * 0.36], r = circle(0.1, 8); r.forEach(([p, o], i) => { const [p2, o2] = r[(i + 1) % 8]; s.bar(BRONZE, P(DOOR + 0.03, c[0] + p, c[1] + o), P(DOOR + 0.03, c[0] + p2, c[1] + o2), 0.022); }); }
    for (const t of [0.22, 0.8]) for (const [p, o] of [[-1, -1], [-1, 1]]) { const c = [x(t), 2.82]; s.bar(BRONZE, P(DOOR + 0.02, c[0] - 0.17, c[1] - 0.17 * o), P(DOOR + 0.02, c[0] + 0.17, c[1] + 0.17 * o), 0.024); }
    // The narrow door, with a cross in its lattice, and the square light above it.
    const c0 = 2.26, c1 = wide(BACK, 2.3) - 0.03, y = (t) => e * (c0 + (c1 - c0) * t), mid = 2.42; box(s, BRONZE, DOOR - 0.08, DOOR + 0.06, min(y(0), y(1)), max(y(0), y(1)), mid - 0.07, mid + 0.07); v(y(0.02), LOW, HIGH, 0.06); v(y(0.97), LOW, 2.4, 0.06);
    q(AMBER, min(y(0.38), y(0.62)), max(y(0.38), y(0.62)), 0.6, 2.25, 0.7); q(AMBER, min(y(0.1), y(0.9)), max(y(0.1), y(0.9)), 1.55, 1.78, 0.7); q(AMBER, min(y(0.36), y(0.6)), max(y(0.36), y(0.6)), 2.52, 3.28, 0.7); q(AMBER, min(y(0.1), y(0.86)), max(y(0.1), y(0.86)), 2.78, 3.02, 0.7);
    for (let k = 1; k < 7; k++) v(y(k / 7), LOW, k < 6 ? HIGH : 2.6, 0.02); for (let k = 0; k <= 10; k++) hz(y(0), y(1), LOW + 0.05 + k * 0.185, 0.02); for (let k = 0; k < 5; k++) hz(y(0), y(0.88), 2.52 + k * 0.19, 0.02);
    { const c = [y(0.48), 2.9], r = circle(0.24, 14); r.forEach(([p, o], i) => { const [p2, o2] = r[(i + 1) % 14]; s.bar(BRONZE, P(DOOR + 0.02, c[0] + p, c[1] + o), P(DOOR + 0.02, c[0] + p2, c[1] + o2), 0.03); }); }
  }
}
/** The vault, the low side aisles with flat roofs, the two arms, and the closed end. The end wasn't in any photo. */
function body(s, l, G) {
  const { P, way, face, box, skin, ring, flat, wall, block } = G;
  for (const [t, n] of [[s, 56], [l, 10]]) { const fine = t === s, A = arch(...OUTER, n), h = arch(...HOOD, n); skin(t, SHELL, A, 0, A, END, 1, fine ? 8 : 1); if (fine) { const i = arch(...INNER, n); ring(t, "concrete #cbbeae", END, A, i, -1); skin(t, "concrete #c7baa9", i, END, i, END + 0.4, -1); ring(t, "concrete #cabca9", END + 0.4, i, h, -1, 4); } else ring(t, WING, END, A, null, -1); skin(t, "concrete #ccbead", h, END + (fine ? 0.4 : 0), h, APSE, 1, 1); ring(t, "concrete #c9bba8", APSE, h, null, -1, fine ? 3 : 1); }
  // Each arm has a flat face with rounded shoulders, and its sides lean in a little.
  const half = [[13, -0.7], [12.75, 4.4], [12.35, 8.3], [12.22, 8.95], [11.9, 9.45], [11.3, 9.72], [10.4, 9.8], [5, 9.86]];
  for (const e of [-1, 1]) for (const t of [s, l]) {
    const p = t === s ? half : [half[0], half[1], half[3], half[5], half[7]], [u0, u1] = ARMS, n = t === s ? 4 : 1;
    for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], d = way(0, e * (b[1] - a[1]), a[0] - b[0]); for (let k = 0; k < n; k++) { const [x, y] = [u0 + ((u1 - u0) * k) / n, u0 + ((u1 - u0) * (k + 1)) / n]; face(t, WING, d, [P(x, e * a[0], a[1]), P(y, e * a[0], a[1]), P(y, e * b[0], b[1]), P(x, e * b[0], b[1])]); }
      if (i + 2 < p.length || true) for (const [u, o] of [[u0, 1], [u1, -1]]) face(t, "concrete #cbbba8", way(o, 0), [P(u, e * a[0], a[1]), P(u, e * b[0], b[1]), P(u, e * 3.5, b[1]), P(u, e * 3.5, a[1])]); }
  }
  // Two small windows high on the end of each arm, as from inside.
  for (const e of [-1, 1]) for (const u of [-25.9, -27.9]) { box(s, "dull #4a4742", u - 0.42, u + 0.42, e * 12.55 - 0.12, e * 12.55 + 0.12, 5.6, 6.5); for (const k of [-1, 0, 1]) s.bar(GRID, P(u + k * 0.24, e * 12.7, 5.6), P(u + k * 0.24, e * 12.7, 6.5), 0.03); }
  for (const e of [-1, 1]) {
    const top = e > 0 ? 4.36 : 3.75, roof = top - 0.45, [u0, u1] = [AISLE, ARMS[0]], side = (v, d, h0, h1, m, a = u0, b = u1) => { const n = max(1, Math.round((a - b) / 4)); for (let k = 0; k < n; k++) { const x = a + ((b - a) * k) / n, y = a + ((b - a) * (k + 1)) / n; face(s, m, way(0, d), [P(x, e * v, h0), P(y, e * v, h0), P(y, e * v, h1), P(x, e * v, h1)]); } };
    // The white wall that closes the aisle beside the arch.
    const foot = (h) => wide(OUTER, h) - 0.05; for (let k = 0; k < 6; k++) { const [a, b] = [k, k + 1].map((i) => (i ? (top * i) / 6 : 0)); for (const t of k ? [s] : [s, l]) { const [y0, y1] = t === l ? [-0.7, top] : [k ? a : -0.7, b]; face(t, WHITE, way(1, 0), [P(u0, e * foot(y0), y0), P(u0, e * HALL, y0), P(u0, e * HALL, y1), P(u0, e * foot(y1), y1)]); } }
    if (e < 0) box(s, BEIGE, u0 - 0.7, u0 - 0.12, -HALL - 0.42, -HALL + 0.02, -0.7, top);
    box(s, WHITE, u0 - 0.2, u0 + 0.001, min(e * foot(top), e * HALL), max(e * foot(top), e * HALL), top - 0.02, top + 0.02); box(l, BEIGE, u1, u0 - 0.01, min(e * 5, e * HALL), max(e * 5, e * HALL), -0.7, top - 0.1, ROOF, false);
    // Side wall with wide grilled windows between piers, a ledge on the garden's side, the parapet and the roof behind it.
    side(HALL - 0.35, 1, -0.7, 0.9, BEIGE); side(HALL - 0.35, 1, 2.85, top, BEIGE); side(HALL - 0.5, 1, 0.9, 2.85, GLASS); const bays = 5, L = (u0 - u1) / bays; for (let k = 0; k <= bays; k++) { const c = min(u0 - 0.3, max(u1 + 0.28, u0 - k * L)); box(s, BEIGE, c - 0.28, c + 0.28, min(e * (HALL - 0.55), e * HALL), max(e * (HALL - 0.55), e * HALL), -0.7, top); if (k < bays) for (let j = 1; j < 9; j++) s.bar(GRID, P(u0 - k * L - 0.28 - ((L - 0.56) * j) / 9, e * (HALL - 0.32), 0.9), P(u0 - k * L - 0.28 - ((L - 0.56) * j) / 9, e * (HALL - 0.32), 2.85), 0.03); if (k < bays) for (const h of [0.92, 1.9, 2.83]) s.bar(GRID, P(u0 - k * L - 0.28, e * (HALL - 0.32), h), P(u0 - (k + 1) * L + 0.28, e * (HALL - 0.32), h), 0.04); }
    if (e < 0) box(s, TRIM, u1, u0 - 0.6, -HALL - 0.42, -HALL + 0.02, top - 0.35, top); side(HALL - 0.2, -1, roof, top, WHITE); { const n = 8; for (let k = 0; k < n; k++) { const [x, y] = [k, k + 1].map((i) => u0 + ((u1 - u0) * i) / n); face(s, WHITE, [0, 1, 0], [P(x, e * (HALL - 0.2), top), P(y, e * (HALL - 0.2), top), P(y, e * HALL, top), P(x, e * HALL, top)]); face(s, ROOF, [0, 1, 0], [P(x, e * 5.2, roof), P(y, e * 5.2, roof), P(y, e * (HALL - 0.2), roof), P(x, e * (HALL - 0.2), roof)]); } }
    side(HALL, 1, 2.9, top, BEIGE); side(HALL - 0.35, 1, 2.9, 2.91, BEIGE); for (let k = 0; k < 4; k++) { const x = u0 + ((u1 - u0) * k) / 4, y = u0 + ((u1 - u0) * (k + 1)) / 4; face(s, BEIGE, [0, -1, 0], [P(x, e * (HALL - 0.36), 2.9), P(y, e * (HALL - 0.36), 2.9), P(y, e * HALL, 2.9), P(x, e * HALL, 2.9)]); }
    // Cooling machines on the roof.
    const units = e > 0 ? [[-1.5, 8.25, 0.35, 0.42, 0.75], [-1.7, 7.65, 0.3, 0.38, 0.6], [-3.4, 7.75, 0.45, 0.5, 1.05], [-4.6, 8, 0.6, 0.6, 1.2], [-6.6, 7.9, 0.5, 0.5, 0.85]] : [[-3.2, -8.05, 0.6, 0.6, 1], [-6.4, -7.9, 0.4, 0.4, 0.7]];
    for (const [u, v, a, b, h] of units) { box(s, "metal #a9acae", u - a, u + a, v - b, v + b, roof + 0.12, roof + h); box(s, "metal #6e7275", u - a * 0.7, u + a * 0.7, v - b * 0.7, v + b * 0.7, roof + h, roof + h + 0.04); for (let k = 1; k < 5; k++) s.bar("metal #7d8184", P(u + a + 0.01, v - b * 0.85, roof + 0.12 + ((h - 0.12) * k) / 5), P(u + a + 0.01, v + b * 0.85, roof + 0.12 + ((h - 0.12) * k) / 5), 0.03); }
  }
}

// ---------------------------------------------------------------- the parish buildings, garden and fences
function grille(s, G, A, B, h0, h1, m, gap) { const n = max(1, Math.round(hypot(B[0] - A[0], B[1] - A[1]) / gap)); for (let k = 0; k <= n; k++) { const p = [A[0] + ((B[0] - A[0]) * k) / n, A[1] + ((B[1] - A[1]) * k) / n]; G.rod(s, m, G.Q(...p, h0), G.Q(...p, h1), 0.02, 3); } }
/** A window in a wall that runs east or north: a frame, dark glass and bars. */
function pane(s, G, [x, y], [dx, dy], wideness, h0, h1, slats = false) {
  const n = [dy, -dx], w = wideness / 2, X = (a, o, h) => G.Q(x + dx * a + n[0] * o, y + dy * a + n[1] * o, h), d = [n[0], 0, -n[1]], f = (m, a, b, c, e, o) => G.face(s, m, d, [X(a, o, c), X(b, o, c), X(b, o, e), X(a, o, e)]);
  f(slats ? "glass #7d8685" : GLASS, -w, w, h0, h1, 0.015); for (const h of [h0, h1]) s.bar(TRIM, X(-w - 0.05, 0.04, h), X(w + 0.05, 0.04, h), 0.1, 0.1); for (const a of slats ? [-w, 0, w] : [-w, w]) s.bar(TRIM, X(a, 0.04, h0), X(a, 0.04, h1), 0.08);
  if (slats) for (let k = 1; k < 7; k++) s.bar("metal #c4c9c6", X(-w, 0.05, h0 + ((h1 - h0) * k) / 7), X(w, 0.05, h0 + ((h1 - h0) * k) / 7), 0.05, 0.03); else for (const h of [0.35, 0.68]) s.bar(IRON, X(-w, 0.03, h0 + (h1 - h0) * h), X(w, 0.03, h0 + (h1 - h0) * h), 0.03);
}
function houses(s, l, G) {
  const { Q, face, wall, block, rect, lathe, rod, circle, flat, P, way } = G;
  // The house with the small bell arch, over the black roof. Its front rises a little in the middle.
  { const [x0, x1, y0, y1, H] = [3262.5, 3279.3, 590.7, 597.7, 10.35], n = 8, up = (t) => H + 0.42 * sin(PI * t), A = (t, h, x = x1) => Q(x, y0 + (y1 - y0) * t, h);
    for (const t of [s, l]) block(t, CREAM, rect(x0, x1 - 0.01, y0, y1), -0.7, H, ROOF); for (let k = 0; k < n; k++) { const [a, b] = [k / n, (k + 1) / n]; face(s, CREAM, [1, 0, 0], [A(a, H - 0.3), A(b, H - 0.3), A(b, up(b)), A(a, up(a))]); face(s, CREAM, [-1, 0, 0], [A(a, H, x1 - 0.25), A(b, H, x1 - 0.25), A(b, up(b), x1 - 0.25), A(a, up(a), x1 - 0.25)]); face(s, CREAM, [0, 1, 0], [A(a, up(a)), A(b, up(b)), A(b, up(b), x1 - 0.25), A(a, up(a), x1 - 0.25)]); } face(s, CREAM, [1, 0, 0], [A(0, -0.7), A(1, -0.7), A(1, H - 0.3), A(0, H - 0.3)]);
    // Columns of fired clay on the roof, two of them joined by a bar with a slender cross.
    for (const [t, tall] of [[0.05, 1.05], [0.36, 1.35], [0.58, 1.35], [0.93, 1.05]]) { const p = [x1 - 0.14, y0 + (y1 - y0) * t], h = up(t) - 0.05; lathe(s, CLAY, p, [[0.24, h], [0.24, h + 0.12], [0.15, h + 0.18], [0.17, h + tall * 0.5], [0.14, h + tall - 0.24], [0.24, h + tall - 0.1], [0.24, h + tall]], 9); }
    { const h = up(0.45) + 1.35; l.bar(CLAY, A(0.36, h - 0.6, x1 - 0.14), A(0.58, h - 0.6, x1 - 0.14), 0.3, 1.4); s.bar(CLAY, A(0.3, h, x1 - 0.14), A(0.64, h, x1 - 0.14), 0.2, 0.16); s.bar(IRON, A(0.47, h, x1 - 0.14), A(0.47, h + 1.15, x1 - 0.14), 0.05); s.bar(IRON, A(0.43, h + 0.8, x1 - 0.14), A(0.51, h + 0.8, x1 - 0.14), 0.05); lathe(s, "metal #6b5a3c", [x1 - 0.14, y0 + (y1 - y0) * 0.47], [[0.2, h - 0.62], [0.17, h - 0.45], [0.1, h - 0.28], [0.03, h - 0.2]], 9); }
    // An oval window over two barred ones, and one on each floor of the south side.
    { const o = circle(1, 18).map(([a, b]) => [a * 0.47, b * 0.56]), c = [594.05, 8.52], X = ([a, b], f, d) => Q(x1 + d, c[0] + a * f, c[1] + b * f); o.forEach((p, i) => { const q = o[(i + 1) % 18]; face(s, GLASS, [1, 0, 0], [X([0, 0], 1, 0.02), X(p, 1, 0.02), X(q, 1, 0.02)]); s.bar(TRIM, X(p, 1.06, 0.05), X(q, 1.06, 0.05), 0.09); }); s.bar(TRIM, X([0, -0.56], 1, 0.04), X([0, 0.56], 1, 0.04), 0.04); s.bar(TRIM, X([-0.47, 0], 1, 0.04), X([0.47, 0], 1, 0.04), 0.04); }
    for (const y of [592.7, 595.45]) pane(s, G, [x1, y], [0, 1], 1.15, 5.22, 6.25); for (const [x, h] of [[3277.6, 8.05], [3277.4, 5]]) pane(s, G, [x, y0], [1, 0], 0.75, h, h + 0.95); for (const [x, h] of [[3272, 7.6], [3268, 7.6], [3272, 4.2], [3268, 4.2]]) pane(s, G, [x, y0], [1, 0], 1.1, h, h + 1); for (const x of [3266, 3270, 3274]) for (const h of [2, 5, 8]) pane(s, G, [x, y1], [-1, 0], 1.1, h, h + 1.1); }
  // The low house on the garden, with a broad ledge and slatted windows.
  { const r = rect(3250, 3270.3, 555.2, 566.2); for (const t of [s, l]) block(t, BEIGE, r, -0.7, 2.85, ROOF); block(s, TRIM, rect(3249.8, 3270.95, 554.7, 566.2), 2.85, 3.3, ROOF, true); for (const [a, b] of [[rect(3250, 3270.4, 555, 555.2), 0], [rect(3270.2, 3270.4, 555, 563), 0]]) block(s, WHITE, a, 3.3, 3.52); for (const y of [557.2, 560.6]) pane(s, G, [3270.3, y], [0, 1], 2, 1.05, 2.2, true); block(s, "wood #6e4a35", rect(3270.28, 3270.36, 558.6, 559.5), 0.05, 2.15); for (const x of [3254, 3258.5, 3266]) pane(s, G, [x, 555.2], [1, 0], 1.6, 1.05, 2.2, true); s.bar("concrete #8f9396", Q(3262, 556, 3.75), Q(3262, 561.5, 3.75), 0.3, 0.45); }
  // Taller parts behind it, with an outside stair between them.
  { const a = rect(3249.6, 3257.3, 570, 581.5), b = rect(3249.6, 3261.8, 583, 598.5); for (const t of [s, l]) { block(t, BEIGE, a, -0.7, 6.5, ROOF); block(t, CREAM, b, -0.7, 8.5, ROOF); } for (const [r, h] of [[a, 6.5], [b, 8.5]]) { const [[x0, y0], , [x1, y1]] = r; for (const w of [rect(x0, x1, y0, y0 + 0.18), rect(x0, x1, y1 - 0.18, y1), rect(x0, x0 + 0.18, y0, y1), rect(x1 - 0.18, x1, y0, y1)]) block(s, CREAM, w, h, h + 0.5); }
    for (const x of [3252, 3255]) { pane(s, G, [x, 570], [1, 0], 1.2, 4.2, 5.4); } for (const x of [3252, 3255.5, 3259]) for (const h of [1.2, 4.9]) { pane(s, G, [x, 583], [1, 0], 1.2, h, h + 1.2); pane(s, G, [x, 598.5], [-1, 0], 1.2, h, h + 1.2); } for (const y of [585.5, 589, 592.5, 596]) for (const h of [1.2, 4.9]) pane(s, G, [3249.6, y], [0, -1], 1.2, h, h + 1.2);
    block(s, "paint #b9563f", rect(3250.5, 3257.3, 566.2, 570), -0.7, 3.9, "stone #b98a78"); for (const [p, q] of [[[3257.2, 566.3], [3257.2, 570]], [[3250.6, 566.3], [3257.2, 566.3]]]) { s.bar(GRID, Q(...p, 4.8), Q(...q, 4.8), 0.05); grille(s, G, p, q, 3.9, 4.8, GRID, 0.35); } for (let k = 0; k < 13; k++) block(s, "concrete #c3b7a6", rect(3250.7 + k * 0.3, 3251 + k * 0.3, 568.8, 570), 3.9, 3.9 + (k + 1) * 0.2); for (const [x, y, h] of [[3253, 576, 6.5], [3256, 590, 8.5], [3252, 593, 8.5]]) { lathe(s, "dull #2c2d2f", [x, y], [[0.55, h], [0.58, h + 0.9], [0.42, h + 1.1], [0.2, h + 1.2]], 12); block(s, "metal #a9acae", rect(x - 0.4, x + 0.5, y + 1.6, y + 2.3), h, h + 0.8); } }
  // The hall under the black roof beside the church, and the shed of rusty frames along the avenue.
  { const hall = [[3284.6, 580.2], [3292.6, 574.6], [3291.2, 590.7], [3279.3, 590.7], [3282, 584.4]]; for (const t of [s, l]) block(t, BEIGE, hall, -0.7, 3.85, BLACK); hall.forEach((p, i) => { const q = hall[(i + 1) % hall.length]; if (i !== 2) s.bar("dull #4a4c51", Q(...p, 3.92), Q(...q, 3.92), 0.2, 0.16); });
    const A = (y) => 3297.75 - (y - 573) * 0.1, B = (y) => 3292.7 - (y - 574.6) * 0.087, y0 = 573.3, y1 = 587.6; for (let k = 0; k < 8; k++) { const [a, b] = [y0 + ((y1 - y0) * k) / 8, y0 + ((y1 - y0) * (k + 1)) / 8]; if (k !== 6) face(s, k % 3 === 1 ? "metal #9da8b0" : BLUISH, [0, 1, 0], [Q(B(a), a, 3.4), Q(A(a), a, 3.4), Q(A(b), b, 3.4), Q(B(b), b, 3.4)]); face(s, "dull #55514c", [0, -1, 0], [Q(B(a), a, 3.38), Q(A(a), a, 3.38), Q(A(b), b, 3.38), Q(B(b), b, 3.38)]); s.bar(RUST, Q(B(a), a, 3.7), Q(A(a), a, 3.7), 0.07, 0.1); s.bar(RUST, Q(B(a), a, 3.68), Q(A(b), b, 3.68), 0.05); s.bar(RUST, Q(A(a), a, 3.68), Q(B(b), b, 3.68), 0.05); } for (const f of [0, 0.25, 0.5, 0.75, 1]) { const X = (y) => B(y) + (A(y) - B(y)) * f; s.bar(RUST, Q(X(y0), y0, 3.72), Q(X(y1), y1, 3.72), 0.07, 0.09); } face(l, BLUISH, [0, 1, 0], [Q(B(y0), y0, 3.5), Q(A(y0), y0, 3.5), Q(A(y1), y1, 3.5), Q(B(y1), y1, 3.5)]);
    // The white band of folded sheet along its edges.
    const band = (p, q, h0, h1) => { const n = 5, d = [q[1] - p[1], -(q[0] - p[0])], L = hypot(...d), o = [d[0] / L, d[1] / L]; for (let k = 0; k < n; k++) { const [a, b] = [h0 + ((h1 - h0) * k) / n, h0 + ((h1 - h0) * (k + 1)) / n], X = (r, h, e) => Q(r[0] + o[0] * e, r[1] + o[1] * e, h), m = (a + b) / 2; face(s, SHEET, [o[0], 0.4, -o[1]], [X(p, a, 0.06), X(q, a, 0.06), X(q, m, 0), X(p, m, 0)]); face(s, "metal #c5c9ce", [o[0], -0.4, -o[1]], [X(p, m, 0), X(q, m, 0), X(q, b, 0.06), X(p, b, 0.06)]); } face(s, "metal #9b9fa3", [-o[0], 0, o[1]], [Q(...p, h0), Q(...q, h0), Q(...q, h1), Q(...p, h1)]); face(l, SHEET, [o[0], 0, -o[1]], [Q(...p, h0), Q(...q, h0), Q(...q, h1), Q(...p, h1)]); }; band([A(y0) + 0.5, y0], [A(y1) + 0.5, y1], 3.05, 3.7); band([B(y0) + 1, y0], [A(y0) + 0.5, y0], 3.05, 3.7);
    s.bar(RUST, P(-1.2, 9.1, 4.6), Q(3300.9, 567.3, 4.72), 0.12, 0.24); }
  fences(s, l, G);
  // The mast for a dish on four white legs.
  { const c = [3293.4, 589.4], H = 7.2, at = (i, h) => { const r = 1.55 * (1 - (h - 0) / 9.2), [a, b] = [[1, 1], [-1, 1], [-1, -1], [1, -1]][i % 4]; return Q(c[0] + a * r, c[1] + b * r, h); }, W = "metal #dddcd8", rows = [0, 1.6, 3.2, 4.6, 5.8, H]; for (let i = 0; i < 4; i++) { s.bar(W, at(i, 0), at(i, H), 0.09); rod(l, W, at(i, 0), at(i, H), 0.09, 3); rows.forEach((h, k) => { if (k) s.bar(W, at(i, h), at(i + 1, h), 0.06); if (k + 1 < rows.length) s.bar(W, at(i + (k % 2), h), at(i + 1 - (k % 2), rows[k + 1]), 0.045); }); } const n = 14, d = [0.62, 0.5, -0.6], o = Q(c[0], c[1], H + 0.75), a = K_unit(G.K.cross(d, [0, 1, 0])), b = K_unit(G.K.cross(a, d)), rim = (r, z, i) => { const w = (i / n) * 2 * PI; return o.map((v, j) => v + a[j] * r * cos(w) + b[j] * r * sin(w) + d[j] * z); }; for (let i = 0; i < n; i++) for (const e of [1, -1]) { face(s, W, d.map((v) => v * e), [rim(0.95, 0.28, i), rim(0.95, 0.28, i + 1), rim(0.5, 0.06, i + 1), rim(0.5, 0.06, i)]); face(s, W, d.map((v) => v * e), [rim(0.5, 0.06, i), rim(0.5, 0.06, i + 1), o]); } s.bar(W, Q(...c, H), o, 0.12); s.bar(IRON, o, o.map((v, j) => v + d[j] * 0.9), 0.04); }
}
const K_unit = (v) => { const l = hypot(...v) || 1; return v.map((c) => c / l); };
function fences(s, l, G) {
  const { Q, face, wall, block, rect, rod, path } = G;
  /** A block along a line on the ground: from `a` to `b` meters along it, and `o0` to `o1` out to its right. */
  const line = (A, B) => { const L = hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], n = [d[1], -d[0]], at = (a, o) => [A[0] + d[0] * a + n[0] * o, A[1] + d[1] * a + n[1] * o]; return { L, at, out: [n[0], 0, -n[1]], box: (t, m, a, b, o0, o1, h0, h1, top) => block(t, m, [at(a, o0), at(b, o0), at(b, o1), at(a, o1)], h0, h1, top ?? m, h0 > 0.2) }; };
  // Avenida Andrade: a low wall of pink piers and cream panels, dark mesh above it, and sheets of metal cut in peaks.
  { const w = line([3298.15, 572.15], [3296.6, 587.5]), n = 6, b = w.L / n; w.box(s, PINK, 0, w.L, -0.2, 0, -0.8, 0.32); w.box(s, PANEL, 0, w.L, -0.2, -0.07, 0.32, 1.32); w.box(s, PINK, 0, w.L, -0.22, 0.03, 1.32, 1.52); w.box(l, PINK, 0, w.L, -0.2, 0, -0.8, 1.5); { const [p, q] = [w.at(0, -0.12), w.at(w.L, -0.12)]; face(l, "metal #4b4640", w.out, [Q(...p, 1.5), Q(...q, 1.5), Q(...q, 3.05), Q(...p, 3.05)]); }
    for (let k = 0; k <= n; k++) { w.box(s, PINK, max(0, k * b - 0.16), min(w.L, k * b + 0.16), -0.2, 0.05, 0.32, 1.36); s.bar(TAUPE, Q(...w.at(k * b, -0.1), 1.5), Q(...w.at(k * b, -0.1), 3.4), 0.1); }
    for (let k = 0; k < n; k++) { const X = (f, h, o) => Q(...w.at((k + f) * b, o), h), m = 11; for (const e of [1, -1]) face(s, "dull #3a3835", w.out.map((v) => v * e), [X(0, 1.5, -0.16), X(1, 1.5, -0.16), X(1, 3.1, -0.16), X(0, 3.1, -0.16)]); const top = (f) => 1.72 + 0.72 * (1 - abs(2 * f - 1)); for (let j = 0; j < m; j++) { const [f, g] = [j / m, (j + 1) / m], z = -0.08 + (j % 2 ? 0.05 : 0); face(s, j % 2 ? "metal #8b8072" : TAUPE, w.out, [X(f, 1.5, z), X(g, 1.5, z), X(g, top(g), z), X(f, top(f), z)]); } for (let j = 1; j < 9; j++) rod(s, "metal #5d554c", X(j / 9, 1.5, -0.12), X(j / 9, 3.1, -0.12), 0.012, 3); }
    const e = line([3296.6, 587.5], [3296, 590.8]); for (const [a, c] of [[0, 0.55], [1.25, 1.7], [2.5, 3.3]]) e.box(s, PINK, a, c, -0.45, 0.12, -0.8, 3.3); e.box(s, BEIGE, 0, 3.3, -0.4, 0, -0.8, 3.1); e.box(s, PINK, 0, 3.3, -0.5, 0.16, 3.1, 3.35); e.box(l, BEIGE, 0, 3.3, -0.45, 0.1, -0.8, 3.3);
    const r = line([3296, 590.8], [3294.6, 602.6]); r.box(s, BEIGE, 0, r.L, -0.25, 0, -0.8, 2.7); r.box(s, TRIM, 0, r.L, -0.3, 0.05, 2.7, 2.85); r.box(s, "metal #6e6a64", 5.2, 8.6, -0.05, 0.03, 0, 2.3); for (let k = 1; k < 9; k++) r.box(s, "metal #5f5b56", 5.2 + k * 0.38, 5.24 + k * 0.38, 0.03, 0.05, 0, 2.3); r.box(l, BEIGE, 0, r.L, -0.25, 0, -0.8, 2.8);
    // The side gate, between the church's white wall and this fence.
    const g = line([3297.5, 569.6], [3298.1, 572.15]); g.box(s, "metal #6f5341", 0.15, g.L - 0.1, -0.35, -0.3, 0.1, 0.2); for (let k = 0; k <= 9; k++) for (const o of [-0.33]) rod(s, "metal #6f5341", Q(...g.at(0.15 + (k * (g.L - 0.25)) / 9, o), 0.1), Q(...g.at(0.15 + (k * (g.L - 0.25)) / 9, o), 2.35), 0.022, 4); for (const h of [0.15, 0.9, 1.6, 2.35]) s.bar("metal #6f5341", Q(...g.at(0.1, -0.33), h), Q(...g.at(g.L - 0.05, -0.33), h), 0.05); for (let k = 0; k < 6; k++) for (const o of [0, 1]) rod(s, "metal #7a5d49", Q(...g.at(0.15 + ((k + o) * (g.L - 0.25)) / 6, -0.33), 1.62), Q(...g.at(0.15 + ((k + 1 - o) * (g.L - 0.25)) / 6, -0.33), 2.33), 0.014, 3); g.box(s, "paint #d0b083", 0, g.L, -2.4, -2.3, -0.7, 3.2); }
  // Calle Francisco Villa: a low wall with piers and pale bars that bend over the top, a gate, and a closed wall with a white door.
  { const w = line([3264.2, 553.7], [3286.9, 554.35]), bays = 12, b = w.L / bays, gate = (k) => k === 6 || k === 2; w.box(s, PINK, 0, w.L, -0.22, 0, -0.8, 0.12); w.box(l, PINK, 0, w.L, -0.22, 0, -0.8, 1.1);
    for (let k = 0; k <= bays; k++) { w.box(s, PINK, max(0, k * b - 0.17), min(w.L, k * b + 0.17), -0.28, 0.05, -0.8, 1.82); w.box(s, "paint #dcc6ba", max(0, k * b - 0.2), min(w.L, k * b + 0.2), -0.31, 0.08, 1.82, 1.9); }
    for (let k = 0; k < bays; k++) { const [a, c] = [k * b + 0.17, (k + 1) * b - 0.17], open = gate(k), foot = open ? 0.1 : 0.78, m = open ? "metal #c9ccc8" : "metal #d3d6d2"; if (!open) { w.box(s, PINK, a, c, -0.18, -0.03, 0.1, 0.7); w.box(s, "paint #dcc6ba", a, c, -0.22, 0.01, 0.7, 0.78); } const n = 7; for (let j = 0; j <= n; j++) { const x = a + 0.05 + ((c - a - 0.1) * j) / n, q = (o, h) => Q(...w.at(x, o), h); if (open) rod(s, m, q(-0.1, foot), q(-0.1, 1.9), 0.018, 4); else path(s, m, [q(-0.1, foot), q(-0.1, 2.05), q(-0.02, 2.22), q(0.12, 2.27)], 0.018, 4); } for (const h of open ? [0.12, 1, 1.9] : [1.0, 1.85]) s.bar(m, Q(...w.at(a, -0.1), h), Q(...w.at(c, -0.1), h), 0.035); }
    const r = line([3249.8, 553.2], [3264.2, 553.7]); r.box(s, BEIGE, 0, r.L, -0.25, 0, -0.8, 2.55); r.box(s, TRIM, 0, r.L, -0.3, 0.05, 2.55, 2.68); r.box(l, BEIGE, 0, r.L, -0.25, 0, -0.8, 2.6); r.box(s, "metal #e3e4e2", 9.3, 12.1, -0.05, 0.05, 0.05, 2.25); for (const x of [10, 10.7, 11.4]) r.box(s, "metal #8b8f90", x - 0.02, x + 0.02, 0.05, 0.08, 0.3, 2); r.box(s, "metal #8b8f90", 10.55, 10.85, 0.05, 0.09, 1.25, 1.35); }
}
/** The garden behind the fence on Calle Villa: grass, a path, bushes and a small tree. */
function garden(s, l, G) {
  const { K, Q, flat, block, lathe, S } = G, lawn = [[3270.4, 554.1], [3286.3, 554.8], flat(-1.4, -9.55), flat(-20.4, -9.55), [3270.4, 562.6]]; for (const t of [s, l]) K.pave(t, lawn, "lawn #6f8b4b", 0.06);
  K.pave(s, [[3270.4, 555.2], [3278.6, 554.5], [3280, 554.6], [3279.6, 556], [3271.6, 556.4], [3271.6, 562], [3270.4, 562]], "stone #c0ab98", 0.13);
  const spots = [[3273.6, 558.6, 0.8, 1.4], [3275.2, 557.6, 0.9, 1.7], [3277, 557.2, 0.95, 2.1], [3273, 560.4, 0.7, 1.2], [3279.4, 556.9, 0.8, 1.6], [3281.6, 556.2, 0.7, 1.9], [3283.6, 555.6, 0.6, 1.5]]; spots.forEach(([x, y, r, h], i) => bush(s, l, G, [x, y], S(x, y) - 0.05, r, h, i + 11));
  // The rose bed around the plain base where the bust stands.
  const c = [3271.9, 557.6]; block(s, "stone #b9a48f", [[c[0] - 0.32, c[1] - 0.32], [c[0] + 0.32, c[1] - 0.32], [c[0] + 0.32, c[1] + 0.32], [c[0] - 0.32, c[1] + 0.32]], 0, 1.75);
}

// ---------------------------------------------------------------- plants
/** Leaves on a round body: each one is a small leaning diamond that takes its light from where it sits. */
function leaves(s, G, c, rx, ry, count, size, tones, seed, low = -0.75, solid = 0.8) {
  const { face } = G, n = 9, rows = [-0.9, -0.55, -0.1, 0.35, 0.72, 0.95], inside = tones[0], X = (d, k) => [c[0] + d[0] * rx * k, c[1] + d[1] * ry * k, c[2] + d[2] * rx * k];
  // A darker, uneven body inside keeps the middle from being see-through.
  const grid = rows.map((y, i) => Array.from({ length: n }, (_, j) => { const w = ((j + i * 0.5) / n) * 2 * PI, r = sqrt(max(0.02, 1 - y * y)); return [cos(w) * r, max(low, y), sin(w) * r]; })), k = (i, j) => solid * (0.86 + 0.24 * hash(i * 5 + j, seed));
  for (let i = 0; i + 1 < rows.length; i++) for (let j = 0; j < n; j++) { const a = [[i, j], [i, (j + 1) % n], [i + 1, (j + 1) % n], [i + 1, j]], d = a.map(([p, q]) => grid[p][q]); face(s, inside, d.reduce((t, v) => t.map((x, q) => x + v[q]), [0, 0.001, 0]), a.map(([p, q]) => X(grid[p][q], k(p, q))), d); } for (const [i, y] of [[0, -1], [rows.length - 1, 1]]) for (let j = 0; j < n; j++) face(s, inside, [0, y, 0], [X([0, y < 0 ? low : 1, 0], solid), X(grid[i][j], k(i, j)), X(grid[i][(j + 1) % n], k(i, (j + 1) % n))], [[0, y, 0], grid[i][j], grid[i][(j + 1) % n]]);
  for (let i = 0; i < count; i++) {
    const y = low + (0.98 - low) * ((i + 0.5) / count), w = i * 2.39996 + seed, r = sqrt(max(0, 1 - y * y)), d = [cos(w) * r, y, sin(w) * r], e = 0.8 + 0.27 * hash(i, seed + 1), p = X(d, e), z = size * (0.7 + 0.6 * hash(i, seed + 2)), v2 = K_unit([hash(i, seed + 4) - 0.5, hash(i, seed + 5) - 0.5, hash(i, seed + 7) - 0.5]), a = K_unit([d[1] * v2[2] - d[2] * v2[1] + 0.35 * v2[0], d[2] * v2[0] - d[0] * v2[2] + 0.35 * v2[1], d[0] * v2[1] - d[1] * v2[0] + 0.35 * v2[2]]), b = [d[1] * a[2] - d[2] * a[1], d[2] * a[0] - d[0] * a[2], d[0] * a[1] - d[1] * a[0]], q = [[1, 0], [0, 0.6], [-1, 0], [0, -0.6]].map(([g, h]) => p.map((v, j) => v + z * (a[j] * g + b[j] * h))), m = [d[0], d[1] * 1.1 + 0.25, d[2]], n4 = K_unit(m);
    face(s, tones[floor(hash(i, seed + 6) * tones.length)], n4, q, [n4, n4, n4, n4]);
  }
}
function bush(s, l, G, [x, y], h0, r, high, seed) { leaves(s, G, G.Q(x, y, h0 + high * 0.52), r, high * 0.55, 90, 0.16, LEAF, seed, -0.95, 0.82); if (high > 1.8) G.lathe(l, LEAF[0], [x, y], [[r * 0.8, h0], [r, h0 + high * 0.6], [r * 0.4, h0 + high]], 4); }
/** A street tree: a short trunk that forks, and one crown for each entry [u, v, h, across, up]. */
function tree(s, l, G, [x, y], crowns, trunk, fork, seed, tones = LEAF, size = 0.2) {
  const h0 = G.S(x, y), X = (a, b, h) => G.Q(x + a, y + b, h0 + h); G.lathe(s, BARK, [x, y], [[trunk * 1.7, h0 - 0.1], [trunk * 1.15, h0 + 0.3], [trunk, h0 + fork * 0.6], [trunk * 1.15, h0 + fork]], 8); G.rod(l, BARK, X(0, 0, 0), X(0, 0, fork + 0.8), trunk * 1.2, 3);
  crowns.forEach(([a, b, h, r, up], i) => { G.path(s, BARK, [X(0, 0, fork - 0.15), X(a * 0.45, b * 0.45, fork + (h - fork) * 0.45), X(a * 0.9, b * 0.9, h - up * 0.2)], trunk * 0.55, 5); leaves(s, G, X(a, b, h), r, up, Math.round(210 * (r * up) ** 0.7 + 70), size, tones, seed + i * 7, -0.62); if (i < 2) G.lathe(l, tones[i % 2], [x + a * 1.2, y + b * 1.2], [[r * 0.95, h0 + h - up * 0.55], [r * 0.7, h0 + h + up * 0.8]], 5); });
}
/** The tall fan palm that rises through the shed's roof, with a skirt of dry leaves under its crown. */
function palm(s, l, G, [x, y], high) {
  const { Q, face, rod } = G, o = Q(x, y, high), D = "dull #9a8465"; G.lathe(s, "dull #8f8272", [x, y], [[0.3, -0.5], [0.24, 1], [0.2, 6], [0.17, high - 0.6], [0.24, high]], 9); rod(l, "dull #8f8272", Q(x, y, 0), o, 0.22, 3);
  const fan = (m, w, up, L, wideness, droop, j) => { const d = [cos(w), 0, sin(w)], e = [-sin(w), 0, cos(w)], hub = o.map((v, i) => v + d[i] * L * 0.42 * cos(up) + (i === 1 ? L * 0.42 * sin(up) : 0)); rod(s, m === D ? "dull #8d7a5e" : "planting #7c8f4c", o, hub, 0.03, 3); const n = 7; for (let k = 0; k < n; k++) { const f = ((k + 0.5) / n - 0.5) * wideness, tip = (g, r) => hub.map((v, i) => v + (d[i] * cos(g) * cos(up) + e[i] * sin(g) + (i === 1 ? cos(g) * sin(up) : 0)) * r - (i === 1 ? droop * r * r : 0)), t = tip(f, L * 0.6 * (1 - 0.16 * abs(f))), a = tip(f - 0.17, L * 0.3), b = tip(f + 0.17, L * 0.3), g = [d[0] * 0.4, 0.8, d[2] * 0.4]; face(s, m, g, [hub, a, t, b], [g, g, g, g]); } };
  for (let i = 0; i < 36; i++) { const up = 1.25 - (i / 36) * 1.95; fan(["planting #5f7f3d", "planting #6b8b46", "planting #54733a"][i % 3], i * 2.39996, up, 2.7 + 0.3 * hash(i, 5), 2.7, 0.1, i); } for (let i = 0; i < 34; i++) fan(D, i * 2.39996 + 0.5, -0.7 - 0.75 * hash(i, 8), 2 + 0.7 * hash(i, 9), 1.6, 0.05, i);
  l.skin("planting #5f7f3d", [[1.3, -0.9], [2.1, 0.3], [0.8, 1.6]].map(([r, h]) => G.circle(r, 6).map(([a, b]) => Q(x + a, y + b, high + h))), { base: true });
}

/** The church and everything that is closed to the street. */
export function church(K) {
  const s = smooth(K), l = K.shape(), G = tools(K); front(s, l, G); body(s, l, G); houses(s, l, G); garden(s, l, G);
  palm(s, l, G, [3291.3, 583.8], 14.2); tree(s, l, G, [3286.6, 592.6], [[0, 0, 7.5, 3.3, 2.7], [2.8, -1, 6.2, 2.7, 2.2], [-2.7, 0.8, 6.4, 2.7, 2.2], [0.6, 2.8, 6.2, 2.6, 2.1], [1.4, -2.2, 5.8, 2.4, 1.9]], 0.32, 3, 40, DEEP, 0.34);
  return { s, light: l, at: lowest(K, [[3250, 554], [3262, 554], [3297, 573], [3294.8, 602], [3250, 598], [3292.4, 561.7], [3286, 555]]) };
}

// ---------------------------------------------------------------- the corner in front
/** Along the edge of both streets on the map. The photos show the curb yellow around the corner. */
const KERB = [[3249.8, 548.33], [3262, 549.16], [3273, 549.91], [3288, 550.94], [3295, 551.42], [3300.7, 551.8], [3305.5, 551.5], [3306.5, 551.65], [3306.55, 552.6], [3304.95, 559.7], [3304.52, 562.9], [3303.57, 570], [3302.76, 576], [3301.42, 586], [3299.19, 602.6]];
const INSIDE = [[3295, 602.6], [3296.4, 590], [3297.9, 572.4], [3297.3, 570], [3292, 562.3], [3286.8, 554.6], [3264, 553.9], [3249.8, 553.4]];
function corner_(s, l, G) {
  const { K, P, Q, flat, way, face, box, block, lathe, rod, path, S, rect } = G, ring = [...KERB, ...INSIDE];
  K.pave(l, ring, WALK[0], PAVE); K.pave(s, ring, "concrete #857f75", PAVE - 0.012);
  // Slabs as wide as in the photo, in the front's own direction, each a little different.
  const step = 2.7; for (let i = -14; i < 8; i++) for (let j = -20; j < 18; j++) { let r = ring; const c = [flat(i * step, j * step), flat((i + 1) * step, j * step), flat((i + 1) * step, (j + 1) * step), flat(i * step, (j + 1) * step)], q = K.ccw(c); q.forEach((p, k) => { const n = q[(k + 1) % 4]; if (r.length) r = K.cut(r, (v) => (n[0] - p[0]) * (v[1] - p[1]) - (n[1] - p[1]) * (v[0] - p[0]) - 0.035); }); if (r.length > 2 && abs(K.area(r)) > 0.02) K.pave(s, r.filter((p, k, a) => hypot(p[0] - a[(k + 1) % a.length][0], p[1] - a[(k + 1) % a.length][1]) > 1e-4), WALK[floor(hash(i, j) * 4)], PAVE); }
  // The curb, yellow around the corner.
  for (let i = 0; i + 1 < KERB.length; i++) { const [a, b] = [KERB[i], KERB[i + 1]], n = max(1, Math.round(hypot(b[0] - a[0], b[1] - a[1]) / 4)); for (let k = 0; k < n; k++) { const [p, q] = [K.lerp(a, b, k / n), K.lerp(a, b, (k + 1) / n)], m = i >= 3 && i < 10 ? YELLOW : CURB; s.bar(m, Q(...p, S(...p) - 0.1), Q(...q, S(...q) - 0.12), 0.2, 0.26);  } }
  for (const [i, j] of [[0, 3], [3, 5], [5, 7], [7, 9], [9, 11], [11, 14]]) l.bar(i > 4 && i < 10 ? YELLOW : CURB, Q(...KERB[i], S(...KERB[i]) - 0.1), Q(...KERB[j], S(...KERB[j]) - 0.12), 0.2, 0.26);
  steps(s, l, G);
  // Two blue bays and a white one, painted on the ground without their signs.
  for (const [x, y, m] of [[3292.6, 552.05, "paint #2f6fae"], [3295, 552.2, "paint #e4e4e0"], [3297.3, 552.35, "paint #2f6fae"]]) K.pave(s, [[x - 0.75, y - 0.55], [x + 0.75, y - 0.5], [x + 0.75, y + 0.45], [x - 0.75, y + 0.4]], m, PAVE + 0.012);
  // The raised edge along the avenue's own sidewalk.
  { const a = [3300, 563.4], b = [3298.3, 569.2]; s.bar(CURB, Q(...a, S(...a) + 0.04), Q(...b, S(...b) + 0.1), 0.16, 0.18); }
  stoneCross(s, l, G); furniture(s, l, G);
  const pit = ([x, y], r = 0.55) => { K.pave(s, rect(x - r, x + r, y - r, y + r), SOIL, PAVE + 0.012); }; for (const p of [[3301.3, 565.5], [3300.9, 571.2], [3300.4, 574.6], [3299.8, 578.5]]) pit(p);
  tree(s, l, G, [3301.25, 565.5], [[0.15, 0.25, 3.15, 1.6, 1.3], [-0.6, 1.35, 3.35, 1.2, 1], [0.55, -0.95, 3.1, 1.3, 1.12]], 0.14, 1.6, 3);
  tree(s, l, G, flat(1.2, -6.05), [[0, 0, 3.9, 1.65, 1.42], [0.85, 0.5, 3.7, 1.35, 1.15], [-0.85, -0.45, 3.75, 1.35, 1.2]], 0.2, 2.05, 21);
  tree(s, l, G, [3272.4, 552.75], [[0, 0, 4.4, 2, 1.35], [1.5, 0.3, 4, 1.7, 1.25], [-1.8, -0.1, 4.25, 1.9, 1.3], [0.2, 1.3, 4.1, 1.5, 1.15]], 0.2, 1.7, 33);
  tree(s, l, G, [3252.4, 551.9], [[0, 0, 7.2, 2.7, 2.1], [2.5, 0.2, 5.7, 2.3, 1.9], [-2.4, 0.3, 6, 2.4, 2], [0.2, 1.8, 6.2, 2.1, 1.7], [0.3, -1.5, 5.6, 2, 1.6]], 0.28, 2.4, 47, DEEP, 0.28);
}
function steps(s, l, G) {
  const { K, P, flat, way, face, box, block } = G, tile = (u0, u1, v0, v1, h) => { const n = max(1, Math.round((v1 - v0) / 0.62)), m = max(1, Math.round((u1 - u0) / 0.62)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const V = (k) => v0 + ((v1 - v0) * k) / n, U = (k) => u0 + ((u1 - u0) * k) / m; face(s, TILE[floor(hash(i + u0 * 3, j + v0) * 3)], [0, 1, 0], [P(U(j), V(i), h), P(U(j + 1), V(i), h), P(U(j + 1), V(i + 1), h), P(U(j), V(i + 1), h)]); } };
  /** One low terrace with a red edge. Its right corner toward the street is cut round. */
  const deck = (u0, u1, v0, v1, h, round = 0.35) => { const c = [flat(u0, v0), flat(u1, v0), flat(u1, v1 - round), flat(u1 - round * 0.3, v1 - round * 0.3), flat(u1 - round, v1), flat(u0, v1)]; for (const t of h > 0.2 && h < 0.4 ? [s] : [s, l]) block(t, t === l ? TILE[0] : EDGE, t === l ? [c[0], c[1], c[3], c[5]] : c, t === l ? h - 0.17 : -0.6, h); tile(u0, u1 - 0.28, v0, v1 - 0.28, h + 0.006); };
  deck(SET, 4.72, -2.06, 5.46, 0.16); deck(SET, 3.45, -2.02, 4.1, 0.31); deck(SET, 2.25, -3.7, 4.08, 0.46, 0.1);
  // A ramp for wheels at the left, and the yellow rail beside the steps.
  { const [a, b, c, d] = [P(2.25, -4, 0.46), P(2.25, -2.06, 0.46), P(5.3, -2.06, 0.02), P(5.3, -4, 0.02)], low = (p) => [p[0], p[1] - 0.6, p[2]]; face(s, WALK[2], [0, 1, 0], [a, b, c, d]); face(s, WALK[1], way(0, 1), [b, c, low(c), low(b)]); face(s, WALK[1], way(0, -1), [a, d, low(d), low(a)]); face(s, WALK[1], way(1, 0), [c, d, low(d), low(c)]); }
  { const v = -2.12, r = [[4.75, 0.05], [4.75, 0.86], [2.2, 1.36], [2.2, 0.5]].map(([u, h]) => P(u, v, h)); G.path(s, YELLOW, r, 0.04, 6); G.rod(s, YELLOW, P(3.45, v, 0.28), P(3.45, v, 1.12), 0.035, 6); }
  // The brick terrace under the tree, also with a red edge.
  { const c = [flat(SET, -8.95), flat(0.15, -8.95), flat(1.95, -7.2), flat(1.75, -4), flat(SET, -4)]; for (const t of [s, l]) block(t, EDGE, c, -0.6, 0.15, BRICKS[0]); for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { let r = [flat(SET + j * 0.6, -8.9 + i * 0.6), flat(SET + (j + 1) * 0.6, -8.9 + i * 0.6), flat(SET + (j + 1) * 0.6, -8.3 + i * 0.6), flat(SET + j * 0.6, -8.3 + i * 0.6)]; const q = K.inset(c, 0.16); q.forEach((p, k) => { const n = q[(k + 1) % q.length]; if (r.length) r = K.cut(r, (w) => (n[0] - p[0]) * (w[1] - p[1]) - (n[1] - p[1]) * (w[0] - p[0])); }); for (let k = 2; k < r.length; k++) face(s, BRICKS[(i + j) % 2], [0, 1, 0], [r[0], r[k - 1], r[k]].map((w) => G.Q(...w, 0.156))); } const t = [1.2, -6.05]; face(s, SOIL, [0, 1, 0], [[-0.55, -0.6], [0.45, -0.6], [0.45, 0.6], [-0.55, 0.6]].map(([a, b]) => P(t[0] + a, t[1] + b, 0.165))); }
}
/** The old stone cross beside the arch, on its foot. The carving on it is left out. */
function stoneCross(s, l, G) {
  const { P, box, lathe, flat } = G, [u, v] = [0.85, 6.5], c = flat(u, v), sq = (t, m, r, h0, h1) => box(t, m, u - r, u + r, v - r, v + r, h0, h1);
  sq(s, STONE2, 0.62, -0.5, 0.14); sq(s, STONE, 0.5, 0.14, 0.72); sq(s, STONE2, 0.55, 0.72, 0.8); lathe(s, STONE, c, [[0.4, 0.8], [0.52, 0.9], [0.5, 1], [0.34, 1.06], [0.3, 1.16], [0.42, 1.24], [0.4, 1.32], [0.22, 1.38]], 14); s.bar(STONE, P(u, v, 1.34), P(u, v, 3.05), 0.27, 0.27); s.bar(STONE, P(u, v - 0.72, 2.42), P(u, v + 0.72, 2.42), 0.25, 0.27); for (const e of [-1, 1]) box(s, STONE2, u - 0.17, u + 0.17, v + e * 0.63 - 0.09, v + e * 0.63 + 0.09, 2.24, 2.6); box(s, STONE2, u - 0.18, u + 0.18, v - 0.18, v + 0.18, 2.9, 3.04);
  box(l, STONE, u - 0.5, u + 0.5, v - 0.5, v + 0.5, -0.3, 1.2); l.bar(STONE, P(u, v, 1.2), P(u, v, 3.05), 0.27); l.bar(STONE, P(u, v - 0.72, 2.42), P(u, v + 0.72, 2.42), 0.27);
}
function furniture(s, l, G) {
  const { Q, S, rod, path, lathe, box, block, rect, face, K } = G, post = (t, m, [x, y], r, h, n = 8) => lathe(t, m, [x, y], [[r, S(x, y) - 0.1], [r * 0.85, S(x, y) + h]], n), up = ([x, y], h) => Q(x, y, S(x, y) + h);
  // Yellow posts around the corner.
  for (const p of [[3298.5, 553.4], [3300.4, 553.5], [3301.6, 553.5], [3302.7, 553.75], [3303.4, 555.3], [3303.75, 556.7], [3303.4, 558.4]]) { const h = S(...p); block(s, YELLOW, rect(p[0] - 0.07, p[0] + 0.07, p[1] - 0.07, p[1] + 0.07), h - 0.1, h + 0.92); }
  // The traffic light: a post with a lattice arm over Calle Villa, three lamps at its end and three on the post.
  { const c = [3298.8, 554.7], e = [3298.5, 551.05], h = S(...c), Y = "paint #c99a2c", R = "metal #8f4a36", at = (t, y) => Q(c[0] + (e[0] - c[0]) * t, c[1] + (e[1] - c[1]) * t, h + y); lathe(s, Y, c, [[0.32, h - 0.1], [0.32, h + 0.16], [0.17, h + 0.2], [0.13, h + 0.6], [0.11, h + 3.4]], 8); lathe(s, R, c, [[0.11, h + 3.4], [0.1, h + 5.5]], 8); post(l, Y, c, 0.15, 5.5, 4); l.bar(R, at(0, 5.05), at(1, 4.95), 0.18, 0.3);
    s.bar(R, at(0, 5.3), at(1, 5.12), 0.06); s.bar(R, at(0, 4.85), at(1, 4.78), 0.06); for (let k = 0; k <= 6; k++) s.bar(k % 2 ? "metal #b9b5ae" : R, at(k / 6, 4.85 - 0.07 * (k / 6)), at(k / 6, 5.3 - 0.18 * (k / 6)), 0.045);
    const head = (o, d, a) => { const n = K_unit(d), w = K_unit(a); for (let k = 0; k < 3; k++) { const q = o.map((v, j) => v + w[j] * (k - 1) * 0.32), x = K_unit(K.cross([0, 1, 0], n)), b = (i, f, r = 0.13) => { const g = (i / 10) * 2 * PI; return q.map((v, j) => v + x[j] * r * cos(g) + (j === 1 ? r * sin(g) : 0) + n[j] * f); }; for (let i = 0; i < 10; i++) { face(s, ["lamp #b3261c", "lamp #8d6a1c", "lamp #1f9a58"][k], n, [q.map((v, j) => v + n[j] * 0.1), b(i, 0.1), b(i + 1, 0.1)]); if (i < 6 || i === 9) { const m = b(i, 0.2).map((v, j) => v - q[j] - n[j] * 0.2); face(s, IRON, m, [b(i, 0.1, 0.14), b(i + 1, 0.1, 0.14), b(i + 1, 0.32, 0.14), b(i, 0.32, 0.14)]); } } } s.bar(IRON, o.map((v, j) => v - w[j] * 0.5), o.map((v, j) => v + w[j] * 0.5), 0.34, 0.16); };
    // Both heads look down Calle Villa toward the traffic that comes from the east.
    head(at(1, 4.95).map((v, j) => v + [0.12, 0, 0][j]), [1, 0, 0], [0, 0, 1]); head([c[0] + 0.16, Z + h + 3.05, -c[1] + 0.26], [0.7, 0, 0.7], [0, -1, 0]); }
  // Road signs, blank.
  for (const [p, w, tall, turn] of [[[3300.8, 553.9], 0.5, 2.35, 1], [[3303.35, 557.7], 0.5, 2.3, 0.6], [[3279, 552.6], 0.45, 2.3, 1.2]]) { post(s, "metal #8d9091", p, 0.03, tall, 6); const h = S(...p) + tall - 0.62, d = [cos(turn), -sin(turn)], X = (a, y, o) => Q(p[0] + d[1] * a * -1 + d[0] * o, p[1] + d[0] * a + d[1] * o, y); for (const [o, e, m] of [[0.045, 1, "paint #ecece8"], [0.035, -1, "metal #9a9d9e"]]) face(s, m, [d[0] * e, 0, -d[1] * e], [X(-w / 2, h, o), X(w / 2, h, o), X(w / 2, h + 0.62, o), X(-w / 2, h + 0.62, o)]); }
  // The street lamp leans over the avenue. Beside it stand a square concrete post, a wooden pole and a concrete one with wires.
  { const p = [3302.2, 565.1], arm = [[0, 0, 0], [0.02, 0, 3.9], [0.15, 0.03, 4.9], [0.6, 0.1, 5.8], [1.35, 0.25, 6.5], [2.3, 0.45, 6.88]].map(([a, b, h]) => Q(p[0] + a, p[1] + b, S(...p) + h)); lathe(s, IRON, p, [[0.2, S(...p) - 0.1], [0.2, S(...p) + 0.12], [0.08, S(...p) + 0.16], [0.08, S(...p) + 2.4]], 8); path(s, "metal #8d8c87", arm, 0.055, 6); path(l, "metal #8d8c87", [arm[0], arm[2], arm[5]], 0.08, 3); const e = arm[5]; s.bar("metal #9b9b97", [e[0] - 0.1, e[1] + 0.04, e[2]], [e[0] + 0.6, e[1] + 0.08, e[2] - 0.08], 0.26, 0.14); for (const t of [s, l]) t.bar("lamp #ffe7b4", [e[0] + 0.08, e[1] - 0.05, e[2]], [e[0] + 0.5, e[1] - 0.03, e[2] - 0.06], 0.2, 0.07); }
  { const p = [3301, 567.2], h = S(...p); block(s, POLE, rect(p[0] - 0.13, p[0] + 0.13, p[1] - 0.13, p[1] + 0.13), h - 0.1, h + 4.95); }
  { const w = [3301.35, 568.8], c = [3300.3, 573.8], q = [3266.4, 551.7]; post(s, WOOD, w, 0.13, 6.05); post(s, POLE, c, 0.16, 6.95, 10); post(l, POLE, c, 0.16, 6.95, 4); post(s, POLE, q, 0.17, 7.4, 10); post(l, POLE, q, 0.17, 7.4, 4); s.bar(IRON, up([3301.05, 573.8], 6.6), up([3299.55, 573.8], 6.6), 0.08); block(s, IRON, rect(3301.42, 3301.62, 568.65, 568.95), 0.95, 1.5);
    const wire = (a, b, sag) => { let last = a; for (let k = 1; k <= 8; k++) { const t = k / 8, p = a.map((v, i) => v + (b[i] - v) * t - (i === 1 ? sag * 4 * t * (1 - t) : 0)); s.bar("dull #2b2b2b", last, p, 0.02); last = p; } }; for (const o of [-0.4, 0.4]) wire(up([3300.3 + o, 573.8], 6.62), up([3298.2 + o, 602], 6.6), 0.35); wire(up(w, 5.9), up(c, 6.4), 0.1); wire(up(q, 7.2), up([3298.8, 554.7], 5.45), 0.6); wire(up(q, 7), up([3250, 551], 7), 0.25); }
  // A telephone box, a waste bin and a dark post, all blank.
  { const p = [3302.55, 563.6], h = S(...p); block(s, "metal #8b9094", rect(p[0] - 0.12, p[0] + 0.12, p[1] - 0.12, p[1] + 0.12), h - 0.1, h + 0.95); block(s, "paint #dfe3e6", rect(p[0] - 0.3, p[0] + 0.3, p[1] - 0.36, p[1] + 0.36), h + 0.95, h + 1.95, "paint #dfe3e6", true); block(s, "paint #3f72a6", rect(p[0] + 0.29, p[0] + 0.32, p[1] - 0.3, p[1] + 0.3), h + 1.05, h + 1.75); block(l, "paint #dfe3e6", rect(p[0] - 0.25, p[0] + 0.25, p[1] - 0.3, p[1] + 0.3), h, h + 1.95); }
  { const p = [3303, 561.6], h = S(...p); block(s, "metal #2f3133", rect(p[0] - 0.09, p[0] + 0.09, p[1] - 0.16, p[1] + 0.16), h - 0.1, h + 1.75); }
  { const p = [3303.05, 560.3], h = S(...p); lathe(s, "metal #c6c9c8", p, [[0.25, h + 0.32], [0.27, h + 0.85]], 12, { base: true, cap: false }); lathe(s, IRON, p, [[0.27, h + 0.8], [0.24, h + 0.95]], 12); for (const e of [-1, 1]) s.bar("metal #9da1a0", Q(p[0], p[1] + e * 0.27, h - 0.05), Q(p[0], p[1] + e * 0.27, h + 0.6), 0.04); }
}
export function corner(K) {
  const s = smooth(K), l = K.shape(), G = tools(K), { flat, S } = G; corner_(s, l, G);
  // Where people walk: the sidewalks, then each terrace of the steps. `line` runs along u or v.
  const spot = (u, v, h) => [...flat(u, v), Z + h], walk = (pts) => pts.flatMap((p, i) => { const q = pts[i + 1]; if (!q) return [[...p, Z + S(...p)]]; const n = max(1, Math.round(hypot(q[0] - p[0], q[1] - p[1]) / 6)); return Array.from({ length: n }, (_, k) => { const r = K.lerp(p, q, k / n); return [...r, Z + S(...r)]; }); });
  const floors = [{ width: 2.6, line: walk([[3250, 552], [3286.5, 553.5]]) }, { width: 4.6, line: walk([[3300.6, 562.5], [3299.6, 572], [3297.2, 602.4]]) }, ...[2.4, 4.6, 6.8, 9].map((u) => ({ width: 2.3, line: walk([flat(u, u > 8 ? -5.6 : -7.4), flat(u, u > 8 ? 4 : 7.4)]) })), { width: 2, line: [spot(3.72, -2.06, 0.16), spot(3.72, 5.4, 0.16)] }, { width: 2, line: [spot(4, 4.46, 0.16), spot(SET, 4.46, 0.16)] }, { width: 2, line: [spot(2.45, -2.02, 0.31), spot(2.45, 4.08, 0.31)] }, { width: 2, line: [spot(1.25, -3.7, 0.46), spot(1.25, 4.05, 0.46)] }, { width: 2, line: [spot(5.3, -3.03, 0.03), spot(2.2, -3.03, 0.46)] }, { width: 2, line: [spot(0.65, -8.6, 0.15), spot(0.65, -4, 0.15)] }];
  return { s, light: l, at: lowest(K, [...KERB, ...INSIDE]), floors };
}
