// The Mercado Garmendia of Culiacán, for culiacan.mjs: the hall of 1910 with a tall arched front at each end, its long sides, its metal roofs, and the low portal of shops around it.
// The outline is from OpenStreetMap (ODbL). Everything else was measured in photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), at https://www.sinaloa360.com/mercado-garmendia-en-culiacan/ and in https://commons.wikimedia.org/wiki/File:Culiacan6.png (public domain).
// Four cameras were fitted together to 18 windows, the corners and the portal's posts; the outline's 78.7 m on Avenida Rubí is the scale.
// No photo shows the east side or the top of the roofs. Their place is from the outline, their heights from Google Open Buildings 2.5D (CC BY 4.0) and the eaves in the photos, and they are left plain.
// Lettering, shop names, advertising and goods with brands are left out: their boards are blank. Keep them so.
const { PI, cos, sin, min, max, abs, hypot, sqrt, floor, round: near } = Math;
// u runs north along the hall's west wall from its southwest corner, v runs east, heights are above the street at the north end as the photos show it.
const L = 59.4, B = 37.6, M = B / 2, OUT = 2.4, SOUTH = 4.8, NORTH = 14.45, PIER = 10.1, BAY = 8.17, MID = 8.52, GAP = 2.19;
const WALL = "paint #f2dd9e", WHITE = "paint #f0ede6", SHADE = "paint #dcd8cf", PORTAL = "paint #e4e2dc", OCHRE = "paint #e4c468", SAND = "paint #e8d699", BLOCKS = "concrete #d3d0c8", HOLE = "dull #5a5148", FRAME = "metal #4a3524", MESH = "metal #55504a", TIN = "metal #a4aaae", AISLE = "concrete #c8c4bb", TILE = "tile #94694f", STEEL = "metal #8f9293", DARK = "metal #34363a", LAMP = "lamp #fff1d2", PAVER = "stone #b89f88", PAVER2 = "stone #ab927c", FLOOR = "concrete #a49c92", CURB = "paint #d8bd62";
const CEILING = "paint #f6e6cc", INNER = "paint #efdfc6", PANES = ["glass #6f7f6a", "glass #8f7758", "glass #5f7787", "glass #6d6a78", "glass #7c8a8b", "glass #57684f", "glass #83745f"], NIGHTGLASS = ["glass #2b4a38", "glass #26425f", "glass #4a332e", "glass #2d3034", "glass #33506a"], BOARDS = ["paint #cf6a58", "paint #7fa6c6", "paint #e6c665", "paint #f0ece2", "paint #8fb89a", "paint #e9d9bd"], GOODS = ["dull #b45a4c", "dull #56708f", "dull #cfa24a", "dull #6d8a5b", "dull #c9c2b4", "dull #8c5f7d"];
const pick = (list, i, j = 0) => list[abs((i * 7 + j * 13 + ((i * j) % 5) * 3) % list.length)];
// Where the posts of the portal stand, in meters from each corner. The ones that no photo shows are spread evenly.
const POSTS = { west: [0.45, 5.7, 10.9, 16.9, 22.1, 27.6, 32.5, 36.4, 41.4, 46.4, 51.3, 56.6, 61.7, 66.5, 72.1, 78.2], north: [0.45, 5.5, 10.9, 16, 20.5, 24.4, 27.9, 31, 34, 36.8, 39.5], south: [0.45, 3.3, 7, 11, 15.4, 20.3, 25.5, 30, 34, 37.5, 41.6] };
// Which stretches of the portal are the taller yellow ones. The one of three bays on Avenida Rubí is the main way in: it is centered on the arch and stands 1.5 m farther out, which is how photos from both corners agree.
const TALL = { west: [[2, 3], [7, 10]], north: [[3, 6]], south: [] };

function tools(K) {
  const SW = [2829.5, 995], c = 0.998, d = 0.0636, O = [SW[0] - d * SOUTH + c * OUT, SW[1] + c * SOUTH + d * OUT], flat = (u, v) => [O[0] - d * u + c * v, O[1] + c * u + d * v];
  // The map's ground falls 3 m along the hall where the photos show less than 1 m. The hall is set between the two, and the portal follows the map's ground.
  const zero = K.ground(...flat(-SOUTH, -OUT)) - 1.15, P = (u, v, h) => { const [x, y] = flat(u, v); return [x, zero + h, -y]; }, land = (u, v) => K.ground(...flat(u, v)) - zero;
  const way = (u, v, h = 0) => [-d * u + c * v, h, -(c * u + d * v)], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  /** Three or four corners in either order, turned to look along `w`. */
  const face = (t, m, w, ...q) => { let n = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])); if (hypot(...n) < 1e-7 && q[3]) n = K.cross(K.sub(q[2], q[0]), K.sub(q[3], q[0])); if (hypot(...n) < 1e-9) return; const r = dot(n, w) >= 0 ? q : [...q].reverse(); if (r.length === 3) t.tri(m, ...r); else t.quad(m, ...r); };
  /** A wall from a to b in plan that looks along n. W(t, o, h) is t meters along it, o meters out and h up. */
  const wall = (a, b, n) => { const l = hypot(b[0] - a[0], b[1] - a[1]), e = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], W = (t, o, h) => P(a[0] + e[0] * t + n[0] * o, a[1] + e[1] * t + n[1] * o, h); return { l, W, out: way(...n), along: way(...e), at: (t, o) => [a[0] + e[0] * t + n[0] * o, a[1] + e[1] * t + n[1] * o] }; };
  const no = (v) => v.map((x) => -x);
  /** A block on a wall. Its back, against the wall, is left out unless asked for. */
  const box = (t, m, w, t0, t1, o0, o1, h0, h1, { back = false, top = m, under = true, ends = true } = {}) => { const q = (a, b, h) => w.W(a, b, h); face(t, m, w.out, q(t0, o1, h0), q(t1, o1, h0), q(t1, o1, h1), q(t0, o1, h1)); if (back) face(t, m, no(w.out), q(t0, o0, h0), q(t1, o0, h0), q(t1, o0, h1), q(t0, o0, h1)); if (ends) for (const [x, k] of [[t0, -1], [t1, 1]]) face(t, m, w.along.map((v) => v * k), q(x, o0, h0), q(x, o1, h0), q(x, o1, h1), q(x, o0, h1)); if (top) face(t, top, [0, 1, 0], q(t0, o0, h1), q(t1, o0, h1), q(t1, o1, h1), q(t0, o1, h1)); if (under) face(t, m, [0, -1, 0], q(t0, o0, h0), q(t1, o0, h0), q(t1, o1, h0), q(t0, o1, h0)); };
  const rect = (t, m, w, t0, t1, h0, h1, o = 0) => { if (t1 - t0 > 1e-4 && h1 - h0 > 1e-4) face(t, m, w.out, w.W(t0, o, h0), w.W(t1, o, h0), w.W(t1, o, h1), w.W(t0, o, h1)); };
  /** The sides of an opening in a wall, seen from inside it. */
  const jambs = (t, m, w, a, b, h0, h1, o, deep) => { for (const [x, k] of [[a, 1], [b, -1]]) face(t, m, w.along.map((v) => v * k), w.W(x, o, h0), w.W(x, o - deep, h0), w.W(x, o - deep, h1), w.W(x, o, h1)); face(t, m, [0, 1, 0], w.W(a, o, h0), w.W(b, o, h0), w.W(b, o - deep, h0), w.W(a, o - deep, h0)); face(t, m, [0, -1, 0], w.W(a, o, h1), w.W(b, o, h1), w.W(b, o - deep, h1), w.W(a, o - deep, h1)); };
  /** A wall with square openings {a, b, h0, h1}, side by side. */
  const pierced = (t, m, w, t0, t1, h0, h1, holes, { o = 0, deep = 0.3, reveal = m } = {}) => { let from = t0; for (const x of [...holes].sort((p, q) => p.a - q.a)) { rect(t, m, w, from, x.a, h0, h1, o); rect(t, m, w, x.a, x.b, h0, x.h0, o); rect(t, m, w, x.a, x.b, x.h1, h1, o); jambs(t, reveal, w, x.a, x.b, x.h0, x.h1, o, deep); from = x.b; } rect(t, m, w, from, t1, h0, h1, o); };
  const arc = (c0, r, spring, n) => Array.from({ length: n + 1 }, (_, i) => { const a = PI - (PI * i) / n; return [c0 + r * cos(a), spring + r * sin(a)]; });
  /** A wall with one round-headed opening. */
  const arched = (t, m, w, t0, t1, h0, h1, c0, r, base, spring, { o = 0, deep = 0.5, reveal = m, n = 24 } = {}) => {
    rect(t, m, w, t0, c0 - r, h0, h1, o); rect(t, m, w, c0 + r, t1, h0, h1, o); rect(t, m, w, c0 - r, c0 + r, h0, base, o); const p = arc(c0, r, spring, n);
    for (let k = 0; k < n; k++) face(t, m, w.out, w.W(p[k][0], o, p[k][1]), w.W(p[k + 1][0], o, p[k + 1][1]), w.W(p[k + 1][0], o, h1), w.W(p[k][0], o, h1));
    const mid = w.W(c0, o - deep / 2, spring), all = [[c0 - r, base], ...p, [c0 + r, base]]; for (let k = 0; k < all.length; k++) { const [x, y] = [all[k], all[(k + 1) % all.length]], q = [w.W(x[0], o, x[1]), w.W(y[0], o, y[1]), w.W(y[0], o - deep, y[1]), w.W(x[0], o - deep, x[1])]; face(t, reveal, K.sub(mid, [0, 1, 2].map((j) => (q[0][j] + q[2][j]) / 2)), ...q); }
  };
  /** A raised ring around an arch, between two radii. */
  const ring = (t, m, w, c0, r0, r1, spring, o0, o1, n = 24, from = 0, to = 1) => { const at = (r, k) => { const a = PI * (1 - (from + ((to - from) * k) / n)); return [c0 + r * cos(a), spring + r * sin(a)]; }, mid = w.W(c0, o1, spring); for (let k = 0; k < n; k++) { const [a, b, x, y] = [at(r0, k), at(r0, k + 1), at(r1, k + 1), at(r1, k)]; face(t, m, w.out, w.W(a[0], o1, a[1]), w.W(b[0], o1, b[1]), w.W(x[0], o1, x[1]), w.W(y[0], o1, y[1])); const top = w.W(y[0], o1, y[1]); face(t, m, K.sub(top, mid), top, w.W(x[0], o1, x[1]), w.W(x[0], o0, x[1]), w.W(y[0], o0, y[1])); const low = w.W(a[0], o1, a[1]); face(t, m, K.sub(mid, low), low, w.W(b[0], o1, b[1]), w.W(b[0], o0, b[1]), w.W(a[0], o0, a[1])); } for (const [k, s] of [[0, -1], [n, 1]]) { const a = at(r0, k), b = at(r1, k), g = PI * (1 - (from + ((to - from) * k) / n)), v = K.sub(w.W(c0 + sin(g) * s, o0, spring - cos(g) * s), w.W(c0, o0, spring)); face(t, m, v, w.W(a[0], o0, a[1]), w.W(a[0], o1, a[1]), w.W(b[0], o1, b[1]), w.W(b[0], o0, b[1])); } };
  /** Moves a profile of [out, up] points along a line in plan, with its corners cut to fit. `side` is 1 when outside lies toward (dv, -du). */
  const sweep = (t, m, path, profile, { side = 1, closed = false, ends = true } = {}) => {
    const n = path.length, seg = (i) => { const a = path[(i + n) % n], b = path[(i + 1) % n], l = hypot(b[0] - a[0], b[1] - a[1]); return [((b[1] - a[1]) / l) * side, (-(b[0] - a[0]) / l) * side]; };
    const miter = path.map((_, i) => { const a = !closed && i === 0 ? seg(0) : seg(i - 1), b = !closed && i === n - 1 ? seg(n - 2) : seg(i), k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; }), at = (i, [o, h]) => P(path[i % n][0] + miter[i % n][0] * o, path[i % n][1] + miter[i % n][1] * o, h);
    for (let i = 0; i < (closed ? n : n - 1); i++) { const s = seg(i); for (let k = 0; k + 1 < profile.length; k++) { const [p, q] = [profile[k], profile[k + 1]]; face(t, m, way(s[0] * (q[1] - p[1]), s[1] * (q[1] - p[1]), -(q[0] - p[0])), at(i, p), at(i + 1, p), at(i + 1, q), at(i, q)); } }
    if (!closed && ends) for (const [i, j] of [[0, 1], [n - 1, n - 2]]) { const v = way(path[i][0] - path[j][0], path[i][1] - path[j][1]); for (let k = 1; k + 1 < profile.length; k++) face(t, m, v, at(i, profile[0]), at(i, profile[k]), at(i, profile[k + 1])); }
  };
  /** Little blocks in a row under a ledge. */
  const teeth = (t, m, w, t0, t1, o0, o1, h0, h1, gap = 0.44) => { const n = near((t1 - t0) / gap), s = (t1 - t0) / n; for (let k = 0; k < n; k++) box(t, m, w, t0 + s * (k + 0.22), t0 + s * (k + 0.78), o0, o1, h0, h1, { top: null }); };
  const lathe = (t, m, u, v, rows, n = 10, base = false) => t.skin(m, rows.map(([r, h]) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI; return P(u + r * cos(a), v + r * sin(a), h); })), { base });
  return { P, flat, land, way, face, wall, box, rect, jambs, pierced, arched, ring, arc, sweep, teeth, lathe, no, zero, sub: K.sub };
}
const ledge = (h, out, tall) => [[0, h - tall], [out * 0.3, h - tall], [out * 0.42, h - tall * 0.62], [out * 0.82, h - tall * 0.5], [out * 0.88, h - tall * 0.22], [out, h - tall * 0.16], [out, h], [0, h + 0.03]];
const BANDS = [[0, 9.2], [0.1, 9.2], [0.1, 9.46], [0.15, 9.48], [0.15, 9.72], [0.2, 9.74], [0.2, 9.9], [0.32, 9.96], [0.32, 10.04], [0, 10.08]];
// Where the wide pilasters of the long sides stand, and the middle of each group of three windows between them.
const EDGES = [0, 9.1, 17.27, 25.44, 33.96, 42.13, 50.3, L], GROUPS = [0, 1, 2, 3, 4, 5].map((i) => (L - 6 * BAY - MID) / 2 + BAY * (i + 0.5) + (i > 2 ? MID : 0));

/** The stone rail on top: a base, a handrail and turned balusters between posts. */
function parapet(s, G, w, a, b, { blind = false } = {}) {
  const { box, lathe, rect } = G; box(s, WALL, w, a, b, -0.34, 0, 11.6, 12.08, { back: true, under: false, ends: false }); box(s, WALL, w, a, b, -0.4, 0.07, 13.02, 13.28, { back: true, ends: false });
  if (blind) { rect(s, WALL, w, a, b, 12.08, 13.02, -0.03); return; }
  const posts = [[a, a + 0.32], [(a + b) / 2 - 0.3, (a + b) / 2 + 0.3], [b - 0.32, b]]; for (const [p, q] of posts) box(s, WALL, w, p, q, -0.34, 0, 12.08, 13.02, { back: true, top: null, under: false });
  for (let k = 0; k < 2; k++) { const p = posts[k][1], q = posts[k + 1][0], n = max(4, near((q - p) / 0.34)); for (let i = 0; i < n; i++) { const [u, v] = w.at(p + ((q - p) * (i + 0.5)) / n, -0.17); lathe(s, WHITE, u, v, [[0.13, 12.08], [0.13, 12.18], [0.07, 12.22], [0.135, 12.42], [0.06, 12.74], [0.1, 12.8], [0.12, 13.02]], 8); } }
}
const post = (s, G, w, a, b) => { G.box(s, WHITE, w, a, b, -0.46, 0.09, 11.6, 13.38, { back: true, under: false }); G.box(s, WHITE, w, a - 0.08, b + 0.08, -0.54, 0.17, 13.38, 13.56, { back: true }); G.box(s, WHITE, w, a - 0.04, b + 0.04, -0.4, 0.14, 11.6, 12.02, { under: false }); };
/** The beam's three steps where they pass over a wide pilaster. */
const beam = (s, G, w, a, b) => { for (const [o, h0, h1] of [[0.2, 9.2, 9.46], [0.25, 9.46, 9.72], [0.3, 9.72, 9.94], [0.42, 9.94, 10.06]]) G.box(s, WHITE, w, a, b, 0, o, h0, h1); };
/** A sunk panel drawn as a thin raised line. */
const panel = (s, G, w, a, b, h0, h1, o) => { for (const [p, q, x, y] of [[a, a + 0.07, h0, h1], [b - 0.07, b, h0, h1], [a, b, h0, h0 + 0.07], [a, b, h1 - 0.07, h1]]) G.box(s, SHADE, w, p, q, o, o + 0.035, x, y); };

/** One tall narrow window with leaded panes behind a wire mesh. */
function slit(s, G, w, c, seed) {
  const a = c - 0.5, b = c + 0.5, h0 = 5.06, h1 = 9.05, o = -0.3, { rect, box } = G; for (let i = 0; i < 2; i++) for (let j = 0; j < 7; j++) rect(s, pick(NIGHTGLASS, i + seed, j + seed * 2), w, a + i * 0.5, a + (i + 1) * 0.5, h0 + (j * (h1 - h0)) / 7, h0 + ((j + 1) * (h1 - h0)) / 7, o);
  for (const x of [a + 0.03, c, b - 0.03]) rect(s, FRAME, w, x - 0.03, x + 0.03, h0, h1, o + 0.03); for (let j = 0; j <= 7; j++) { const h = h0 + (j * (h1 - h0)) / 7; rect(s, FRAME, w, a, b, h - 0.03, h + 0.03, o + 0.035); }
  for (let k = -2; k < 8; k++) for (const e of [0, 1]) { const y0 = h0 + k * 0.5 + 0.25, y1 = y0 + 1, cut = (y) => min(h1, max(h0, y)), X = (y) => { const f = (y - y0) / (y1 - y0); return e ? b - f : a + f; }, p = cut(y0), q = cut(y1); if (q - p < 0.05) continue; s.quad(MESH, ...flip(w, [[X(p), p - 0.016], [X(q), q - 0.016], [X(q), q + 0.016], [X(p), p + 0.016]], o + 0.06)); }
}
/** Four corners on a wall, in the order that looks outward. */
const flip = (w, pts, o) => { const q = pts.map(([x, h]) => w.W(x, o, h)), a = q[1].map((v, i) => v - q[0][i]), b = q[2].map((v, i) => v - q[0][i]); return (a[1] * b[2] - a[2] * b[1]) * w.out[0] + (a[0] * b[1] - a[1] * b[0]) * w.out[2] >= 0 ? q : q.reverse(); };
/** A screen of concrete blocks turned this way and that. */
function blocks(s, G, w, a, b, h0, h1, o) {
  G.rect(s, "dull #6a655e", w, a, b, h0, h1, o); const n = near((b - a) / 0.3), m = near((h1 - h0) / 0.21), x = (b - a) / n, y = (h1 - h0) / m; for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const p = a + x * i, q = h0 + y * j, e = (i + j) % 2; s.quad(BLOCKS, ...flip(w, e ? [[p + x * 0.02, q + y * 0.08], [p + x * 0.8, q + y * 0.08], [p + x * 0.98, q + y * 0.72], [p + x * 0.2, q + y * 0.72]] : [[p + x * 0.2, q + y * 0.08], [p + x * 0.98, q + y * 0.08], [p + x * 0.8, q + y * 0.72], [p + x * 0.02, q + y * 0.72]], o + 0.05)); }
}

/** The long side on Avenida Rubí: three groups of three windows, an arch, and three groups more. */
function west(s, G) {
  const { wall, box, rect, pierced, arched, ring } = G, w = wall([0, 0], [L, 0], [0, -1]), C = L / 2;
  GROUPS.forEach((c, i) => {
    const [a, b] = i < 3 ? [EDGES[i], EDGES[i + 1]] : [EDGES[i + 1], EDGES[i + 2]], at = [-1, 0, 1].map((k) => c + k * GAP); pierced(s, WALL, w, a, b, 4.6, 11.05, at.map((x) => ({ a: x - 0.5, b: x + 0.5, h0: 5.06, h1: 9.05 }))); 
    at.forEach((x, k) => { slit(s, G, w, x, i * 3 + k); box(s, WALL, w, x - 0.62, x + 0.62, 0, 0.08, 4.9, 5.04); });
    // Narrow pilasters between the windows, with a foot and a small capital.
    for (const [x, y] of [[c - GAP / 2 - 0.34, 0.68], [c + GAP / 2 - 0.34, 0.68], [c - 1.5 * GAP + 0.02, 0.34], [c + 1.5 * GAP - 0.36, 0.34]]) { box(s, WHITE, w, x, x + y, 0, 0.13, 4.6, 9.05, { top: null, under: false }); box(s, WHITE, w, x - 0.05, x + y + 0.05, 0, 0.19, 4.6, 5.02, { under: false }); box(s, WHITE, w, x - 0.04, x + y + 0.04, 0, 0.17, 8.78, 8.86); box(s, WHITE, w, x - 0.08, x + y + 0.08, 0, 0.23, 9.02, 9.2); }
    parapet(s, G, w, c - BAY / 2 + 0.85, c + BAY / 2 - 0.85);
  });
  // The bay in the middle: an arch with blue-gray glass over a screen of blocks.
  const [a, b] = [EDGES[3], EDGES[4]], R = 2, S = 7.7; arched(s, WALL, w, a, b, 4.6, 11.05, C, R, 4.75, S, { deep: 0.55, reveal: WHITE });  blocks(s, G, w, C - R, C + R, 4.75, 7.45, -0.5); box(s, WHITE, w, C - R, C + R, -0.5, -0.3, 7.42, 7.6);
  panes(s, G, w, C, R, S, 7.6, [-2, -1.33, -0.67, 0, 0.67, 1.33, 2], 0.42, -0.45, ["glass #4d6f86", "glass #6b8596", "glass #3f5a70", "glass #86969c", "glass #56788a"]);
  for (const [r, q, o] of [[2, 2.24, 0.2], [2.24, 2.46, 0.13], [2.46, 2.62, 0.22]]) ring(s, WHITE, w, C, r, q, S, 0, o, 20); for (const e of [-1, 1]) { const m = C + e * 2.31; box(s, WHITE, w, m - 0.31, m + 0.31, 0, 0.16, 4.6, S - 0.3, { top: null, under: false }); box(s, WHITE, w, m - 0.4, m + 0.4, 0, 0.3, S - 0.32, S - 0.02); const x = C + e * 3.02; panel(s, G, w, x - 0.3, x + 0.3, 8.6, 10.5, 0); }
  box(s, WHITE, w, C - 0.24, C + 0.24, 0, 0.42, 9.62, 10.75); box(s, WHITE, w, C - 0.3, C + 0.3, 0, 0.5, 10.3, 10.62);
  // Above it the parapet is closed, with a flat curve on it.
  parapet(s, G, w, a + 0.85, b - 0.85, { blind: true }); { const r = 5.1, up = 1.3, half = Math.asin(3.35 / r) / PI; ring(s, WALL, w, C, r - 0.12, r + 0.1, 11.68 + up - r, 0, 0.13, 18, 0.5 - half, 0.5 + half); }
  for (const [p, q] of [[-0.12, 1.55], [L - 1.55, L + 0.12]]) { box(s, WHITE, w, p, q, 0, 0.12, 4.6, 9.2, { under: false, top: null }); panel(s, G, w, p + 0.38, q - 0.3, 5.2, 8.75, 0.12); beam(s, G, w, p - 0.08, q + 0.02); box(s, WHITE, w, p + 0.06, q, 0, 0.06, 10.06, 10.66, { top: null, under: false }); post(s, G, w, p + 0.03, q + 0.12); }
  for (const x of EDGES.slice(1, -1)) { box(s, WHITE, w, x - 0.9, x + 0.9, 0, 0.12, 4.6, 9.2, { under: false, top: null }); panel(s, G, w, x - 0.6, x + 0.6, 5.2, 8.75, 0.12); beam(s, G, w, x - 0.92, x + 0.92); box(s, WHITE, w, x - 0.86, x + 0.86, 0, 0.06, 10.06, 10.66, { top: null, under: false }); box(s, WHITE, w, x - 0.95, x + 0.95, 0.4, 0.87, 11.36, 11.67); post(s, G, w, x - 0.85, x + 0.85); }
}
/** The east side, which no photo shows: a plain wall and a plain parapet. */
function east(s, G) {
  const { wall, rect, land } = G, w = wall([0, B], [L, B], [0, 1]), n = 6; for (let i = 0; i < n; i++) { const a = (L * i) / n, b = (L * (i + 1)) / n; rect(s, WALL, w, a, b, min(land(a, B), land(b, B)) - 0.3, 11.05); }
  parapet(s, G, w, 1.6, L - 1.6, { blind: true }); post(s, G, w, -0.09, 1.67); post(s, G, w, L - 1.67, L + 0.09);
}
/** Panes of colored glass that fill a round-headed window. `cuts` are the lines between them. */
function panes(s, G, w, c, r, spring, base, cuts, tall, o, colors, bar = FRAME) {
  const top = (x) => spring + sqrt(max(0, r * r - x * x)), rows = near((spring + r - base) / tall), H = (spring + r - base) / rows;
  for (let i = 0; i + 1 < cuts.length; i++) for (let j = 0; j < rows; j++) { const [a, b, h0, h1] = [cuts[i], cuts[i + 1], base + H * j, base + H * (j + 1)], m = pick(colors, i + 2, j + i * 3), n = h1 > min(top(a), top(b)) ? 3 : 1; for (let k = 0; k < n; k++) { const p = a + ((b - a) * k) / n, q = a + ((b - a) * (k + 1)) / n, x = max(h0, min(h1, top(p))), y = max(h0, min(h1, top(q))); if (x - h0 + (y - h0) < 0.02) continue; G.face(s, m, w.out, w.W(c + p, o, h0), w.W(c + q, o, h0), w.W(c + q, o, y), w.W(c + p, o, x)); } }
  for (const x of cuts.slice(1, -1)) G.rect(s, bar, w, c + x - 0.035, c + x + 0.035, base, top(x), o + 0.03); for (let j = 1; j < rows; j++) { const h = base + H * j, k = h <= spring ? r : sqrt(max(0, r * r - (h - spring) ** 2)); G.rect(s, bar, w, c - k, c + k, h - 0.035, h + 0.035, o + 0.035); }
}

/** One end of the hall: a tall arched front between two pairs of columns, and a lower wing on each side with a small framed window. */
function front(s, G, north) {
  const { P, wall, box, rect, arched, ring, face, sweep, teeth, lathe, land } = G, U = north ? L : 0, n = north ? 1 : -1, w = wall([U, 0], [U, B], [n, 0]), out = north ? 1.54 : 0.94, mid = out - 0.55, R = 4.7, S = 11.8, foot = (v) => land(U + n * 1.5, v) - 0.3;
  // The two wings.
  for (const e of [-1, 1]) {
    const X = (k) => M + e * k, span = (p, q) => [min(X(p), X(q)), max(X(p), X(q))], [a, b] = span(PIER, M), c = X(M - 5.1);
    G.pierced(s, WALL, w, a, b, 4.2, 11.05, [{ a: c - 1.4, b: c + 1.4, h0: 4.7, h1: 7.1 }], { deep: 0.35 }); rect(s, WHITE, w, a, b, foot(c), 4.2); blocks(s, G, w, c - 1.4, c + 1.4, 4.7, 7.1, -0.3);
    // The frame of the small window, with a blank panel and a curved gable over it.
    for (const k of [-1, 1]) { box(s, WHITE, w, c + k * 1.68 - 0.28, c + k * 1.68 + 0.28, 0, 0.14, 4.2, 8.05, { under: false }); box(s, WHITE, w, c + k * 1.75 - 0.2, c + k * 1.75 + 0.2, 0.1, 0.36, 7.25, 8.15); } box(s, WHITE, w, c - 1.4, c + 1.4, 0, 0.12, 7.1, 8.1); panel(s, G, w, c - 1.2, c + 1.2, 7.3, 7.92, 0.12);
    box(s, WHITE, w, c - 2.05, c + 2.05, 0, 0.4, 8.1, 8.24); teeth(s, WHITE, w, c - 2.05, c + 2.05, 0, 0.42, 8.24, 8.36, 0.3); box(s, WHITE, w, c - 2.35, c + 2.35, 0, 0.62, 8.36, 8.6); { const r = 2.95, h = 9.72, half = Math.asin(2.3 / r) / PI; ring(s, WHITE, w, c, r - 0.34, r, h - r, 0, 0.6, 18, 0.5 - half, 0.5 + half); ring(s, WHITE, w, c, r - 0.46, r - 0.34, h - r, 0, 0.34, 18, 0.5 - half, 0.5 + half); }
    { const [p, q] = span(M, M - 1.55); box(s, WHITE, w, p, q, 0, 0.12, 4.2, 9.2, { under: false, top: null }); panel(s, G, w, p + 0.3, q - 0.25, 5.2, 8.75, 0.12); beam(s, G, w, p, q); box(s, WHITE, w, p, q, 0, 0.06, 10.06, 10.66, { top: null, under: false }); const [x, y] = span(PIER, PIER + 0.4); box(s, WHITE, w, x, y, 0, 0.14, 4.2, 9.2, { under: false, top: null }); }
    { const [p, q] = span(PIER, M - 1.62); parapet(s, G, w, p, q); } { const [p, q] = span(M - 1.62, M + 0.09); post(s, G, w, p, q); }
  }
  // The wall with the great arch, and its gable.
  const low = north ? 2 : 4.2; arched(s, WALL, w, M - 6.3, M + 6.3, 8.85, 16.6, M, R, 9.6, S, { o: mid, deep: 0.6, reveal: WHITE, n: 32 }); const top = (k) => 19.55 - 0.375 * abs(k); face(s, WALL, w.out, w.W(M - 6.3, mid, 16.6), w.W(M + 6.3, mid, 16.6), w.W(M + 6.3, mid, top(6.3)), w.W(M, mid, top(0))); face(s, WALL, w.out, w.W(M - 6.3, mid, 16.6), w.W(M, mid, top(0)), w.W(M - 6.3, mid, top(6.3)));
  const deep = mid - 0.5, lines = [-4.7, -4.35, -4, -3.13, -2.25, -1.38, -0.46, 0.46, 1.38, 2.25, 3.13, 4, 4.35, 4.7]; panes(s, G, w, M, R, S, 9.55, lines, 0.77, deep, north ? PANES : ["glass #66758c", "glass #6f7f86", "glass #58705f", "glass #7b7f8c", "glass #4f5f7a"]); for (const k of [-4, -1.38, 1.38, 4]) box(s, WHITE, w, M + k - 0.13, M + k + 0.13, deep, deep + 0.2, 9.55, S + sqrt(R * R - k * k), { under: false });
  for (const [r, q, o] of [[4.7, 4.95, 0.22], [4.95, 5.2, 0.3], [5.2, 5.42, 0.4], [5.42, 5.56, 0.28]]) ring(s, WHITE, w, M, r, q, S, mid, mid + o, 32);
  for (const e of [-1, 1]) { const c = M + e * 5.2; box(s, WALL, w, c - 0.46, c + 0.46, mid, mid + 0.2, 9.5, 10.95, { under: false, top: null }); box(s, WHITE, w, c - 0.54, c + 0.54, mid, mid + 0.3, 9.6, 10.05); for (const [x, o, a, b] of [[0.55, 0.3, 10.86, 11.05], [0.66, 0.46, 11.05, 11.3], [0.82, 0.62, 11.3, 11.6], [0.88, 0.7, 11.6, 11.76]]) box(s, WHITE, w, c - x, c + x, mid - (e ? 0.4 : 0), mid + o, a, b); }
  // The scroll that hangs from the point of the gable onto the arch.
  { const c = M, F = (o, h) => [o, h], line = [F(0.95, 18.25), F(1.02, 17.9), F(0.86, 17.45), F(0.62, 17), F(0.6, 16.6), F(0.72, 16.35)]; for (let i = 0; i + 1 < line.length; i++) for (const [x, k] of [[0, 1], [-1, 0], [1, 0]]) { const [p, q] = [line[i], line[i + 1]]; if (k) face(s, WHITE, w.out, w.W(c - 0.33, mid + p[0], p[1]), w.W(c + 0.33, mid + p[0], p[1]), w.W(c + 0.33, mid + q[0], q[1]), w.W(c - 0.33, mid + q[0], q[1])); else face(s, WHITE, w.along.map((v) => v * x), w.W(c + x * 0.33, mid, p[1]), w.W(c + x * 0.33, mid + p[0], p[1]), w.W(c + x * 0.33, mid + q[0], q[1]), w.W(c + x * 0.33, mid, q[1])); } for (const [h, o, r] of [[17.95, 0.75, 0.36], [16.5, 0.52, 0.27]]) roll(s, G, w, c - 0.42, c + 0.42, mid + o, h, r); }
  // Its sill on small brackets, a row of short strips, and dark columns in front of a screen of blocks.
  box(s, WHITE, w, M - 5.9, M + 5.9, mid - 0.6, mid + 0.75, 9.38, 9.58); box(s, WHITE, w, M - 5.8, M + 5.8, mid, mid + 0.55, 9.2, 9.38); teeth(s, WHITE, w, M - 5.7, M + 5.7, mid, mid + 0.46, 8.98, 9.2, 0.62); rect(s, WALL, w, M - 6.3, M + 6.3, 7.55, 8.98, mid + 0.04); for (let k = -6; k <= 6; k++) box(s, WHITE, w, M + k * 0.86 - 0.14, M + k * 0.86 + 0.14, mid, mid + 0.16, 7.75, 8.98, { top: null }); box(s, WHITE, w, M - 5.9, M + 5.9, mid, mid + 0.22, 7.55, 7.75);
  blocks(s, G, w, M - 5, M + 5, max(low, 4.2), 7.55, mid - 0.7); rect(s, SHADE, w, M - 5, M + 5, foot(M), max(low, 4.2), mid - 0.7); for (const e of [-1, 1]) { const [a, b] = e < 0 ? [M - 6.3, M - 5] : [M + 5, M + 6.3]; rect(s, WALL, w, a, b, foot(M), 7.55, mid); face(s, WALL, w.along.map((v) => v * -e), w.W(M + e * 5, mid, foot(M)), w.W(M + e * 5, mid - 0.7, foot(M)), w.W(M + e * 5, mid - 0.7, 7.55), w.W(M + e * 5, mid, 7.55)); } face(s, SHADE, [0, -1, 0], w.W(M - 5, mid, 7.55), w.W(M + 5, mid, 7.55), w.W(M + 5, mid - 0.7, 7.55), w.W(M - 5, mid - 0.7, 7.55));
  for (const k of [-4.25, -1.42, 1.42, 4.25]) { const [u, v] = w.at(M + k, mid - 0.32), C = "stone #7d7a74", b = land(u, v); lathe(s, C, u, v, [[0.46, b], [0.46, b + 0.3], [0.38, b + 0.4], [0.33, 7], [0.36, 7.04], [0.36, 7.12], [0.33, 7.14], [0.46, 7.3]], 12); box(s, C, w, M + k - 0.5, M + k + 0.5, mid - 0.8, mid + 0.16, 7.3, 7.55); }
  // The piers on both sides, with round columns before them in the north and flat ones in the south.
  for (const e of [-1, 1]) {
    const span = (p, q) => [min(M + e * p, M + e * q), max(M + e * p, M + e * q)], [a, b] = span(6.3, PIER), reach = north ? 3.05 : out + 0.3, [p, q] = north ? span(6.35, 9.75) : span(6.5, 10), base = foot((a + b) / 2);
    box(s, WALL, w, a, b, -0.75, out, base, 17.84, { back: true, under: false, top: null });
    if (north) for (const k of [7.05, 9.13]) {
      const [u, v] = w.at(M + e * k, 2.44), g = land(u, v) - 0.2, h = max(g + 0.9, 1.35); box(s, WHITE, w, M + e * k - 0.68, M + e * k + 0.68, 1.76, 3.12, g, h, { back: true, under: false }); lathe(s, WHITE, u, v, [[0.66, h], [0.68, h + 0.14], [0.6, h + 0.24], [0.62, h + 0.36], [0.55, h + 0.46], [0.56, h + 4], [0.53, 10], [0.48, 13.7], [0.53, 13.74], [0.53, 13.82], [0.48, 13.86], [0.5, 14.1], [0.62, 14.3]], 20);
      // The capital: four curled corners under a thin plate.
      box(s, WHITE, w, M + e * k - 0.62, M + e * k + 0.62, 1.82, 3.06, 14.42, 14.61, { back: true }); for (const x of [-1, 1]) for (const y of [-1, 1]) { const c = w.at(M + e * k + x * 0.5, 2.44 + y * 0.5); lathe(s, WHITE, ...c, [[0.05, 14.02], [0.17, 14.1], [0.2, 14.24], [0.16, 14.4], [0.05, 14.46]], 8); } for (const y of [-1, 1]) roll(s, G, w, M + e * k - 0.1, M + e * k + 0.1, 2.44 + y * 0.56, 14.28, 0.12);
    } else for (const k of [7.3, 9.4]) { const c = M + e * k; box(s, WHITE, w, c - 0.58, c + 0.58, out, out + 0.2, base, 14, { top: null, under: false }); box(s, WHITE, w, c - 0.68, c + 0.68, out, out + 0.3, base, 5.6, { under: false }); box(s, WHITE, w, c - 0.62, c + 0.62, out, out + 0.25, 13.95, 14.08); box(s, WHITE, w, c - 0.6, c + 0.6, out, out + 0.23, 14.08, 14.35); box(s, WHITE, w, c - 0.7, c + 0.7, out, out + 0.36, 14.35, 14.61); }
    // Beam, frieze, cornice and the block on top. They follow the step between pier and columns.
    const [ia, ib, oa, ob] = [a, b, p, q], path = [w.at(ia, -0.75), w.at(ia, out), w.at(oa, out), w.at(oa, reach), w.at(ob, reach), w.at(ob, out), w.at(ib, out), w.at(ib, -0.75)], sd = north ? 1 : -1, clean = path.filter((x, i) => !i || hypot(x[0] - path[i - 1][0], x[1] - path[i - 1][1]) > 0.02), trim = (m, prof) => sweep(s, m, clean, prof, { side: sd });
    if (north) box(s, WHITE, w, p, q, out, reach, 14.61, 14.62, { top: null }); trim(WHITE, [[0, 14.61], [0.02, 14.61], [0.02, 14.86], [0.07, 14.88], [0.07, 15.12], [0.12, 15.14], [0.12, 15.28], [0.26, 15.36], [0.26, 15.46], [0, 15.5]]); box(s, WALL, w, p, q, out, reach, 14.62, 17.2, { top: null, under: false }); trim(WHITE, [[0, 16.42], [0.1, 16.42], [0.1, 16.62], [0, 16.62]]);
    trim(WHITE, ledge(17.84, 0.95, 0.98)); for (let i = 0; i + 1 < clean.length; i++) { const [x, y] = [clean[i], clean[i + 1]], l = hypot(y[0] - x[0], y[1] - x[1]); if (l < 0.5) continue; const o = [((y[1] - x[1]) / l) * sd, (-(y[0] - x[0]) / l) * sd]; teeth(s, WHITE, wall(x, y, o), 0, l, 0, 0.24, 16.64, 16.92, 0.38); }
    face(s, SHADE, [0, 1, 0], w.W(p, out, 17.85), w.W(q, out, 17.85), w.W(q, reach, 17.85), w.W(p, reach, 17.85)); face(s, SHADE, [0, 1, 0], w.W(a, -0.75, 17.85), w.W(b, -0.75, 17.85), w.W(b, out, 17.85), w.W(a, out, 17.85));
    // The block on top, with a thin ledge around it and a small roof of tiles behind.
    const T = north ? 18.9 : 19.4, block = (x, y, u0, u1, h0, h1, o) => box(s, WALL, w, x - o, y + o, u0, u1 + o, h0, h1, { back: true, under: o > 0 }); for (const [x, y, u0, u1] of [[a, b, -0.7, out + 0.06], [p, q, out, reach + 0.06]]) { block(x, y, u0, u1, 17.85, T - 0.42, 0); block(x, y, u0, u1, T - 0.42, T - 0.3, 0.09); block(x, y, u0, u1, T - 0.3, T, 0); }
    const r0 = -0.7, r1 = out - 0.45, rm = (r0 + r1) / 2, [x0, x1] = [a + 0.3, b - 0.3]; for (const [x, k] of [[x0, -1], [x1, 1]]) face(s, WALL, w.along.map((z) => z * k), w.W(x, r0, T), w.W(x, r1, T), w.W(x, rm, T + 0.42)); for (const [x, k] of [[r0 - 0.12, -1], [r1 + 0.12, 1]]) face(s, TILE, [w.out[0] * k, 1, w.out[2] * k], w.W(x0 - 0.1, x, T - 0.04), w.W(x1 + 0.1, x, T - 0.04), w.W(x1 + 0.1, rm, T + 0.5), w.W(x0 - 0.1, rm, T + 0.5));
  }
  // The cornice that climbs from pier to pier over the arch.
  const half = [[6.3, 17.84], [5.85, 17.86], [5.4, 17.95], [5, 18.1], [4.6, 18.3]], tip = 18.3 + 4.6 * 0.375, line = [...half.map(([k, h]) => [-k, h]), [0, tip], ...[...half].reverse()], prof = [[0, -1.42], [0.1, -1.42], [0.1, -1.2], [0.24, -1.18], [0.24, -0.92], [0.42, -0.88], [0.8, -0.48], [0.86, -0.18], [1, -0.14], [1, 0], [0, 0.02]];
  { const nrm = line.map((_, i) => { const sg = (j) => { const [x, y] = [line[j], line[j + 1]], l = hypot(y[0] - x[0], y[1] - x[1]); return [-(y[1] - x[1]) / l, (y[0] - x[0]) / l]; }, a = i ? sg(i - 1) : sg(0), b = i < line.length - 1 ? sg(i) : a, k = 1 + a[0] * b[0] + a[1] * b[1]; return [(a[0] + b[0]) / k, (a[1] + b[1]) / k]; }), at = (i, [o, d]) => w.W(M + line[i][0] + nrm[i][0] * d, mid + o, line[i][1] + nrm[i][1] * d);
    for (let i = 0; i + 1 < line.length; i++) for (let j = 0; j + 1 < prof.length; j++) { const [x, y] = [prof[j], prof[j + 1]], o = y[1] - x[1], d = -(y[0] - x[0]), q = [at(i, x), at(i + 1, x), at(i + 1, y), at(i, y)], v = [0, 1, 2].map((k) => w.out[k] * o + (k === 1 ? 1 : 0) * d * nrm[i][1] + w.along[k] * d * nrm[i][0]); face(s, WHITE, v, ...q); }
    for (const e of [-1, 1]) { const n0 = 26; for (let k = 0; k < n0; k++) { const x = 0.15 + (k * 5.9) / n0, h = x < 4.6 ? tip - 0.375 * x : 18.3 - (x - 4.6) * 0.3, c = M + e * x; box(s, WHITE, w, c - 0.07, c + 0.07, mid + 0.2, mid + 0.4, h - 1.2, h - 0.97, { top: null }); } } }
  // Behind it, a strip of tiles and the wall that closes the great roof.
  const back = mid - 0.75, peak = tip + 1.2, K = (k) => peak - 0.385 * abs(k); for (const e of [-1, 1]) { face(s, TILE, [0, 1, 0], w.W(M, mid + 0.6, tip), w.W(M + e * 5, mid + 0.6, 18.12), w.W(M + e * 5, back, 18.92), w.W(M, back, tip + 0.8)); for (const [o, z] of [[back, 1], [back - 0.3, -1]]) face(s, WALL, w.out.map((v) => v * z), w.W(M, o, 13), w.W(M + e * 9.7, o, 13), w.W(M + e * 9.7, o, K(9.7)), w.W(M, o, peak)); face(s, WALL, [w.along[0] * e, 1, w.along[2] * e], w.W(M, back, peak), w.W(M + e * 9.7, back, K(9.7)), w.W(M + e * 9.7, back - 0.3, K(9.7)), w.W(M, back - 0.3, peak)); }
  if (north) clock(s, G, w, deep + 0.22);
}
/** A round bar along a wall. */
function roll(s, G, w, a, b, o, h, r, n = 12) { const E = (x, i) => w.W(x, o + r * cos((i / n) * 2 * PI), h + r * sin((i / n) * 2 * PI)), m = w.W((a + b) / 2, o, h); for (let i = 0; i < n; i++) { const q = [E(a, i), E(b, i), E(b, i + 1), E(a, i + 1)]; G.face(s, WHITE, G.sub(q[0].map((v, j) => (v + q[2][j]) / 2), m), ...q); for (const [x, k] of [[a, -1], [b, 1]]) G.face(s, WHITE, w.along.map((v) => v * k), w.W(x, o, h), E(x, i), E(x, i + 1)); } }
/** The clock in the north window: a round white dial on a square plate. Its hands stand still. */
function clock(s, G, w, o) {
  const c = M, h = 13.85, { box, face, ring } = G, D = 1.36; box(s, "paint #e8d9a6", w, c - D, c + D, o - 0.1, o + 0.12, h - D, h + D); for (const [p, q, x, y] of [[-D, D, -D, -D + 0.13], [-D, D, D - 0.13, D], [-D, -D + 0.13, -D, D], [D - 0.13, D, -D, D]]) box(s, "paint #d8c58a", w, c + p, c + q, o + 0.12, o + 0.2, h + x, h + y);
  for (const e of [-1, 1]) for (const f of [-1, 1]) ring(s, "paint #d8c58a", w, c + e * 1.02, 0.1, 0.17, h + f * 1.02, o + 0.12, o + 0.17, 10, 0, 1); const R = 0.84, n = 32, at = (r, a, d) => w.W(c + r * sin(a), o + d, h + r * cos(a)); for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI, b = ((i + 1) / n) * 2 * PI; face(s, "lamp #f6f3ea", w.out, w.W(c, o + 0.16, h), at(R, a, 0.16), at(R, b, 0.16)); face(s, "paint #f3ead0", w.out, at(R, a, 0.2), at(R, b, 0.2), at(1, b, 0.2), at(1, a, 0.2)); }
  for (let i = 0; i < 12; i++) { const a = (i / 6) * PI; s.bar(DARK, at(0.62, a, 0.19), at(0.78, a, 0.19), i % 3 ? 0.04 : 0.07, 0.03); } for (const [a, r, t] of [[PI * 1.32, 0.46, 0.09], [PI * 0.12, 0.66, 0.06]]) s.bar(DARK, at(-0.1, a, 0.21), at(r, a, 0.21), t, 0.03);
}

/** Beams, dentils and cornice around the hall between the two tall fronts, and what stands on the roof. */
function crown(s, G) {
  const { sweep, teeth, wall, face, P, box } = G, ends = [[0, M - PIER], [0, 0], [EDGES[3], 0]], other = [[EDGES[4], 0], [L, 0], [L, M - PIER]], back = [[0, M + PIER], [0, B], [L, B], [L, M + PIER]], whole = [[0, M - PIER], [0, 0], [L, 0], [L, M - PIER]];
  for (const [p, d] of [[ends, 1], [other, 1], [back, -1]]) sweep(s, WHITE, p, BANDS, { side: d }); for (const [p, d] of [[whole, 1], [back, -1]]) { sweep(s, WHITE, p, [[0, 10.62], [0.12, 10.62], [0.12, 10.74], [0, 10.76]], { side: d }); sweep(s, WHITE, p, ledge(11.66, 0.8, 0.7), { side: d }); for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], l = hypot(b[0] - a[0], b[1] - a[1]); if (d < 0 && i === 1) continue; teeth(s, WHITE, wall(a, b, [((b[1] - a[1]) / l) * d, (-(b[0] - a[0]) / l) * d]), 0, l, 0, 0.26, 10.76, 11, 0.37); } }
  // The roofs: a high one along the middle and a low one on each side. The photos show the high one's west eave.
  const H = (v) => 19.5 - 0.3 * abs(v - M), n = 12;
  for (let i = 0; i < n; i++) for (const e of [-1, 1]) { const u = (k, o) => (k === 0 ? o : k === n ? L - o : (L * k) / n), q = (k, v) => P(u(k, -0.1), M + e * v, H(M + v)), y = (k, v) => P(u(k, 0.3), M + e * v, 13.22 - (v - 9.4) * 0.1); face(s, TIN, [0, 1, 0], q(i, 0), q(i + 1, 0), q(i + 1, 10.3), q(i, 10.3)); face(s, AISLE, [0, 1, 0], y(i, 9.4), y(i + 1, 9.4), y(i + 1, M - 0.35), y(i, M - 0.35)); }
  // Between them, on the west, small gray panes in a dark frame. The east, which no photo shows, is closed.
  const c = wall([0, M - 9.4], [L, M - 9.4], [0, -1]), top = H(M + 9.4), N = 72; G.rect(s, STEEL, wall([0, M + 9.4], [L, M + 9.4], [0, 1]), 0.3, L - 0.3, 13.1, top); for (let i = 0; i < N; i++) { const a = 0.3 + ((L - 0.6) * i) / N, b = 0.3 + ((L - 0.6) * (i + 1)) / N; G.rect(s, i % 3 ? "glass #6d7678" : "glass #5d6668", c, a, b, 13.1, top); G.rect(s, DARK, c, a - 0.025, a + 0.025, 13.2, top, 0.03); } for (let h = 13.9; h < top - 0.2; h += 0.68) G.rect(s, DARK, c, 0.3, L - 0.3, h - 0.025, h + 0.025, 0.035);
  for (const e of [-1, 1]) { const v = M + e * 10.3; s.bar(STEEL, P(0.3, v, H(v) - 0.06), P(L - 0.3, v, H(v) - 0.06), 0.14, 0.2); face(s, STEEL, [0, -1, 0], P(0.3, v, H(v) - 0.1), P(L - 0.3, v, H(v) - 0.1), P(L - 0.3, M + e * 9.4, top - 0.12), P(0.3, M + e * 9.4, top - 0.12)); }
  // The thin mast behind the parapet at the north.
  s.bar(STEEL, P(50, 4, 12.9), P(50, 4, 17), 0.07); s.bar(STEEL, P(50, 4, 17), P(50, 4, 20.1), 0.035);
}

/** Levels of the portal, bay by bay. Neighbors within a hand's breadth share one level, so the band on top runs straight as in the photos, and steps where the ground falls. */
function levels(G) {
  const top = L + NORTH, { wall, land } = G, sides = { west: { w: wall([top, -OUT], [-SOUTH, -OUT], [0, -1]), deep: 2.25 }, north: { w: wall([top, -OUT], [top + 3.48, 37.4], [0.9962, -0.0871]), deep: 3 }, south: { w: wall([-SOUTH, -OUT], [-SOUTH, 39.7], [-1, 0]), deep: 3 } };
  for (const [name, o] of Object.entries(sides)) {
    o.name = name; o.posts = POSTS[name].map((x) => (x > 77 ? o.w.l - 0.45 : x)); o.bays = o.posts.slice(1).map((b, i) => { const a = o.posts[i], g = [a, (a + b) / 2, b].flatMap((t) => [land(...o.w.at(t, 0)), land(...o.w.at(t, -o.deep))]), h = max(0, min(1, (0.6 - max(...g)) / 2.4)); return { a, b, low: min(...g), g: max(...g), lo: max(...g) + 2.4 + 0.6 * h, tall: TALL[name].some(([p, q]) => i >= p && i < q), out: name === "west" && i >= 7 && i < 10 ? 1.5 : 0, deep: 1.25 + 0.6 * h }; });
    for (let i = 1, from = 0; i <= o.bays.length; i++) if (i === o.bays.length || abs(o.bays[i].lo - o.bays[from].lo) > 0.28) { const v = max(...o.bays.slice(from, i).map((x) => x.lo)); for (let k = from; k < i; k++) o.bays[k].lo = v; from = i; }
  }
  // The bays that meet at a corner share their level.
  const pair = (x, y) => { const v = max(x.lo, y.lo), d = max(x.deep, y.deep); for (const o of [x, y]) { o.lo = v; o.deep = d; } }; pair(sides.west.bays[0], sides.north.bays[0]); pair(sides.west.bays.at(-1), sides.south.bays[0]); for (const o of Object.values(sides)) for (const x of o.bays) x.hi = x.lo + x.deep; return sides;
}
/** What fills a bay of the inner line of shops: a shutter, a counter with stools, shelves of goods, or a dark way in. */
function shop(s, G, w, a, b, o, g, low, lo, kind, seed) {
  const { box, rect, jambs, lathe, land } = G, h1 = min(g + 2.3, lo - 0.35), pier = 0.34, side = a < 3.1 ? 0.3 : pier; box(s, PORTAL, w, a - side, a + pier, o - 0.02, o + 0.3, g + 1.22, lo + 0.03, { top: null, under: false }); box(s, OCHRE, w, a - side, a + pier, o - 0.02, o + 0.3, low - 0.3, g + 1.22, { top: null, under: false }); const p = a + pier, q = b - pier; if (q - p < 0.6) return rect(s, PORTAL, w, a, b, low - 0.3, lo, o);
  rect(s, SHADE, w, p, q, h1, lo + 0.04, o); box(s, pick(BOARDS, seed, 3), w, p + 0.15, q - 0.15, o, o + 0.09, h1 + 0.02, min(lo - 0.04, h1 + 0.5)); rect(s, FLOOR, w, p, q, low - 0.3, g + 0.02, o);
  if (kind === "shutter") { const n = q - p > 3.4 ? 2 : 1; for (let k = 0; k < n; k++) { const x = p + ((q - p) * k) / n + 0.06, y = p + ((q - p) * (k + 1)) / n - 0.06; rect(s, "metal #a8a7a3", w, x, y, g, h1, o + 0.02); for (let j = 1; j < 16; j++) { const h = g + ((h1 - g) * j) / 16; rect(s, "metal #85847f", w, x, y, h - 0.018, h + 0.018, o + 0.035); } box(s, "metal #8d8c88", w, x, y, o, o + 0.1, h1 - 0.18, h1); box(s, SHADE, w, x - 0.08, x + 0.02, o, o + 0.08, g, h1); } return; }
  const back = kind === "way" ? (w.out[0] < -0.9 || o === -2.25 ? 2.6 : 1.7) : 1.1; jambs(s, INNER, w, p, q, g, h1, o, back); rect(s, kind === "way" ? "dull #6b6156" : HOLE, w, p, q, g, h1, o - back); if (kind === "way") { box(s, LAMP, w, (p + q) / 2 - 0.6, (p + q) / 2 + 0.6, o - 1.5, o - 1.38, h1 - 0.1, h1 - 0.03); return; }
  box(s, LAMP, w, p + 0.5, q - 0.5, o - 0.55, o - 0.45, h1 - 0.1, h1 - 0.03);
  if (kind === "food") { box(s, "paint #e9e6df", w, p, q, o - 0.4, o, g, g + 1, { ends: false }); box(s, STEEL, w, p, q, o - 0.45, o + 0.12, g + 1, g + 1.06, { ends: false }); box(s, STEEL, w, p + 0.2, p + 1.2, o - 1.05, o - 0.6, g + 1.06, g + 1.6); box(s, pick(GOODS, seed, 1), w, q - 0.9, q - 0.3, o - 1.05, o - 0.75, g + 1.06, g + 1.5); const n = max(2, floor((q - p) / 0.85)); for (let k = 0; k < n; k++) { const t = p + ((q - p) * (k + 0.5)) / n, [u, v] = w.at(t, o + 0.45), f = land(u, v); lathe(s, DARK, u, v, [[0.13, f], [0.03, f + 0.04], [0.03, f + 0.66]], 6); lathe(s, "wood #7a5136", u, v, [[0.17, f + 0.66], [0.17, f + 0.71]], 10); } return; }
  for (let j = 0; j < 4; j++) { const h = g + 0.15 + j * 0.5; box(s, "wood #8b7458", w, p, q, o - 1.05, o - 0.55 + (j ? 0 : 0.3), h - 0.04, h, { ends: false }); const n = floor((q - p) / 0.42); for (let k = 0; k < n; k++) { if ((k * 5 + j * 3 + seed) % 7 === 0) continue; const t = p + 0.1 + ((q - p - 0.2) * k) / n, z = 0.14 + ((k * 7 + j * 5 + seed) % 6) * 0.05; box(s, pick(GOODS, k + seed, j * 2), w, t, t + 0.26 + ((k + j) % 3) * 0.06, o - 0.95, o - 0.6 + (j ? 0 : 0.25), h, h + z, { under: false }); } }
}
const KINDS = { west: ["goods", "goods", "way", "food", "goods", "shutter", "shutter", "way", "way", "way", "shutter", "goods", "shutter", "food", "food"], north: ["food", "food", "shutter", "food", "way", "shutter", "shutter", "goods", "shutter", "goods"], south: ["shutter", "goods", "goods", "goods", "way", "goods", "shutter", "food", "shutter", "shutter"] };

/** The low portal of shops around the hall. People walk under it. */
function portal(s, G) {
  const sides = levels(G), { box, face, rect, land, P } = G, slabs = [];
  for (const { name, w, deep, posts, bays } of Object.values(sides)) {
    const last = bays.length - 1;
    bays.forEach((x, i) => {
      const y = x.tall, m = y ? SAND : PORTAL, up = y ? 0.62 : 0, a = i ? x.a : 0, b = i === last ? w.l : x.b, f = x.out + (y ? 0.1 : 0); box(s, m, w, a, b, -0.4, f, x.lo, x.hi + up, { back: true, ends: i === last || y || bays[i + 1]?.hi !== x.hi || (i > 0 && bays[i - 1].hi !== x.hi) });
      if (y) box(s, WHITE, w, a + 0.35, b - 0.35, x.out - 0.3, x.out - 0.06, x.lo - 0.34, x.lo, { back: true, top: null }); else rect(s, "paint #cfccc5", w, b - 0.42, b - 0.4, x.lo, x.hi, 0.006);
      // The ceiling, in pieces so that no corner's shade spreads over all of it, and a tube of light in every second bay.
      const n = 3; for (let k = 0; k < n; k++) for (const [o0, o1] of [[-0.4, -deep / 2], [-deep / 2, -deep]]) { const p = a + ((b - a) * k) / n, q = a + ((b - a) * (k + 1)) / n; face(s, CEILING, [0, -1, 0], w.W(p, o0, x.lo + 0.03), w.W(q, o0, x.lo + 0.03), w.W(q, o1, x.lo + 0.03), w.W(p, o1, x.lo + 0.03)); } if (i % 2) box(s, LAMP, w, (x.a + x.b) / 2 - 0.7, (x.a + x.b) / 2 + 0.7, -deep / 2 - 0.06, -deep / 2 + 0.06, x.lo - 0.07, x.lo + 0.03);
      if (i && bays[i - 1].lo !== x.lo) { const [p, q] = [min(x.lo, bays[i - 1].lo), max(x.lo, bays[i - 1].lo)], z = x.lo > bays[i - 1].lo ? 1 : -1; face(s, SHADE, w.along.map((v) => v * z), w.W(a, -0.4, p), w.W(a, -deep, p), w.W(a, -deep, q + 0.03), w.W(a, -0.4, q + 0.03)); }
      const c0 = i === 0 && name === "west" ? 3 : i === 0 ? 2.25 : x.a, c1 = i === last && name === "west" ? w.l - 3 : i === last ? w.l : x.b; shop(s, G, w, c0, c1, -deep, x.g, x.low, x.lo, KINDS[name][i], i * 3 + name.length);
      if (name === "west") { const u0 = max(0, w.at(b, 0)[0]), u1 = min(L, w.at(a, 0)[0]); if (u1 > u0) rect(s, WHITE, G.wall([0, 0], [L, 0], [0, -1]), u0, u1, x.lo + 0.1, 4.6); }
      // The roof over this bay, as far as the hall's wall.
      const r = x.hi - 0.42, F = (t) => w.at(t, -0.4), hall = (t) => { const [u, v] = F(t); return name === "west" ? [min(max(u, 0), L), 0] : [name === "north" ? L : 0, v]; }; if (name !== "west" || (x.a > NORTH - 4 && x.a < w.l - 6)) { const p = [F(max(a, name === "west" ? NORTH - 0.6 : 0.4)), F(b), hall(b), hall(max(a, name === "west" ? NORTH - 0.6 : 0.4))]; face(s, "concrete #cfcbc2", [0, 1, 0], ...p.map(([u, v]) => P(u, v, r))); slabs.push([name, i, r, p]); }
    });
    posts.forEach((t, i) => { const y = [bays[i - 1], bays[i]].some((x) => x?.tall), end = i === 0 || i === posts.length - 1, r = end ? 0.46 : 0.36, h = max(...[bays[i - 1], bays[i]].filter(Boolean).map((x) => x.lo)), g = land(...w.at(t, -0.3)), z = min(land(...w.at(t - r, 0)), land(...w.at(t + r, 0)), land(...w.at(t, -0.7))) - 0.25, z1 = max(bays[i - 1]?.out ?? 0, bays[i]?.out ?? 0), o0 = z1 + (end ? -0.92 : -0.74); if (name !== "west" && i === 0) return; if (name === "south" && i === 0) return; box(s, y ? SAND : OCHRE, w, t - r, t + r, o0, z1 + 0.012, z, g + 1.22, { back: true, top: null, under: false }); box(s, y ? SAND : PORTAL, w, t - r, t + r, o0, z1, g + 1.22, h + 0.02, { back: true, top: null, under: false }); });
    // The far end of the row, beyond the last post.
    if (name !== "west") { const x = bays[last], e = w.at(w.l, -deep), g = land(...e) - 0.4, k = name === "north" ? L : 0; face(s, PORTAL, w.along, P(...e, g), P(k, e[1], g), P(k, e[1], x.hi - 0.42), P(...e, x.hi - 0.42)); if (e[1] > B) face(s, PORTAL, G.way(1, 0), P(k, B, g), P(k, e[1], g), P(k, e[1], x.hi - 0.42), P(k, B, x.hi - 0.42)); }
  }
  // Where one roof is higher than the next, a low wall closes the step.
  for (let i = 1; i < slabs.length; i++) { const [n0, , r0, p0] = slabs[i - 1], [n1, , r1, p1] = slabs[i]; if (n0 !== n1 || r0 === r1) continue; const z = r1 > r0 ? -1 : 1, [a, b] = [p1[0], p1[3]], d = [p1[1][0] - p1[0][0], p1[1][1] - p1[0][1]]; void p0; face(s, SHADE, G.way(d[0] * z, d[1] * z), P(...a, min(r0, r1)), P(...b, min(r0, r1)), P(...b, max(r0, r1)), P(...a, max(r0, r1))); }
  return sides;
}

/** On the portal's roof, only what the photos show: the end of a round metal roof by the hall's north corner, and floodlights. */
function above(s, G, sides) {
  const { P, face, box, wall } = G, level = (v) => { const b = sides.north.bays.find((x) => v + OUT < x.b) ?? sides.north.bays.at(-1); return b.hi - 0.42; };
  const vault = (a, b, r, h, m) => { const l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n = [-d[1], d[0]], k = 10, E = (p, i) => { const t = PI * (i / k); return P(p[0] + n[0] * r * cos(t), p[1] + n[1] * r * cos(t), h + r * 0.62 * sin(t)); }; for (let i = 0; i < k; i++) { const q = [E(a, i), E(b, i), E(b, i + 1), E(a, i + 1)], mid = P((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, h - 0.5); face(s, m, G.sub(q[0].map((v, j) => (v + q[2][j]) / 2), mid), ...q); for (const [p, z] of [[a, -1], [b, 1]]) face(s, DARK, G.way(d[0] * z, d[1] * z), P(...p, h), E(p, i), E(p, i + 1)); } };
  vault([L + 1.6, -0.6], [L + 1.6, 3.9], 1.35, level(3) + 0.05, "metal #b9bab6");
  // Floodlights on the band at the north corner and by the south front. They light the hall after dark.
  for (const [q, list] of [["north", [0.8, 3.4, 11.5]], ["west", [1.2, 5.6, 77.6]], ["south", [2.2, 8.6, 10.8]]]) for (const t of list) { const { w, bays } = sides[q], x = bays.find((y) => t < y.b) ?? bays.at(-1); box(s, DARK, w, t - 0.2, t + 0.2, -0.36, -0.06, x.hi, x.hi + 0.3, { under: false }); const [u, v] = w.at(t, -0.37), z = wall([u, v], w.at(t + 0.1, -0.37), [0, 0].map((_, i) => w.at(0, -1)[i] - w.at(0, 0)[i])); G.rect(s, LAMP, z, -0.16, 0.16, x.hi + 0.05, x.hi + 0.27, 0.005); }
}

/** The sidewalk, with its curb, concrete drums, lamps and plain awnings. */
function street(s, G, sides, K) {
  const { flat, land, lathe, P, face } = G, top = L + NORTH, tread = (m, h, ...q) => K.pave(s, K.ccw(q.map(([u, v]) => flat(u, v))), m, h);
  // The map paves the sidewalk, also under the portal. Only the wider corner in the southwest is drawn here, in brick with darker squares.
  tread(PAVER, 0.2, [-SOUTH - 8.6, -1.6], [-SOUTH - 6, -3.95], [-SOUTH - 0.1, -3.95], [-SOUTH - 0.1, 12], [-SOUTH - 5, 9]); for (const [u, v, x, y] of [[-9.6, 2, 3, 2.2], [-7.3, -2.4, 1.8, 1.4], [-7.2, 5.6, 1.6, 2.6]]) tread(PAVER2, 0.215, [u, v], [u + x, v], [u + x, v + y], [u, v + y]);
  const curb = (line, m = CURB) => { for (let i = 0; i + 1 < line.length; i++) { const [a, b] = [line[i], line[i + 1]], n = max(1, near(hypot(b[0] - a[0], b[1] - a[1]) / 3)); for (let k = 0; k < n; k++) { const p = K.lerp(a, b, k / n), q = K.lerp(a, b, (k + 1) / n); s.bar(m, P(...p, land(...p) + 0.1), P(...q, land(...q) + 0.1), 0.24, 0.24); } } };
  curb([[-SOUTH - 0.1, -3.95], [-SOUTH - 6, -3.95], [-SOUTH - 8.6, -1.6], [-SOUTH - 5, 9], [-SOUTH - 0.1, 12]]);
  for (const [u, v] of [[72.8, -3.4], [69.8, -3.4], [66.2, -3.4], [top + 1.1, 0.4], [top + 1.3, 4], [-11, 0.6]]) { const g = land(u, v); lathe(s, "concrete #cfccc4", u, v, [[0.3, g], [0.32, g + 0.62], [0.36, g + 0.64], [0.36, g + 0.76], [0.3, g + 0.8]], 14); }
  for (const [u, v, x, y] of [[62.6, -3.55, 0, -1], [-9.9, -2.1, -0.75, -0.66]]) { const g = land(u, v), at = (o, h) => P(u + x * o, v + y * o, g + h); s.skin("concrete #a39d93", [[0.36, 0], [0.3, 0.42]].map(([r, h]) => K.round(r, G.zero + g + h, 4, flat(u, v)[0], -flat(u, v)[1]))); s.bar("paint #e2e1dc", at(0, 0.4), at(0, 5), 0.13); const line = [[0, 5], [0.12, 5.35], [0.45, 5.62], [0.95, 5.75]]; for (let i = 0; i < 3; i++) s.bar("paint #e2e1dc", at(...line[i]), at(...line[i + 1]), 0.09); s.bar("paint #d6d5d0", at(0.9, 5.76), at(1.6, 5.78), 0.24, 0.1); s.bar("lamp #ffe9c4", at(1, 5.69), at(1.55, 5.71), 0.18, 0.04); }
  // Cloth awnings without words.
  for (const [q, i, m, out] of [["west", 5, "paint #3f6c9c", 1.1], ["west", 3, "paint #a94a3d", 1.2], ["south", 3, "paint #a5643f", 1.3], ["south", 4, "paint #b98a4e", 1.3], ["south", 5, "paint #a5643f", 1.3], ["north", 7, "paint #5a7f63", 1]]) { const { w, bays } = sides[q], x = bays[i], n = 6, a = x.a + 0.4, b = x.b - 0.4; for (let k = 0; k < n; k++) { const p = a + ((b - a) * k) / n, r = a + ((b - a) * (k + 1)) / n, c = [w.W(p, 0.02, x.lo + 0.3), w.W(r, 0.02, x.lo + 0.3), w.W(r, out, x.lo - 0.12), w.W(p, out, x.lo - 0.12)], d = c.map(([e, f, g]) => [e, f - 0.03, g]); face(s, m, [0, 1, 0], ...c); face(s, m, [0, -1, 0], ...d); face(s, m, w.out, c[3], c[2], w.W(r, out, x.lo - 0.28), w.W(p, out, x.lo - 0.28)); face(s, m, G.no(w.out), w.W(p, out - 0.02, x.lo - 0.12), w.W(r, out - 0.02, x.lo - 0.12), w.W(r, out - 0.02, x.lo - 0.28), w.W(p, out - 0.02, x.lo - 0.28)); } for (const t of [a, b]) s.bar(STEEL, w.W(t, 0, x.lo + 0.05), w.W(t, out, x.lo - 0.14), 0.03); }
}

/** The plain shape for far away: walls, bands, fronts, roofs and the ring of shops. */
function far(t, G, sides) {
  const { P, wall, box, rect, face, land, arc } = G, w = wall([0, 0], [L, 0], [0, -1]), e = wall([0, B], [L, B], [0, 1]), base = -3, H = (k) => 19.5 - 0.3 * abs(k);
  for (const x of [w, e]) { rect(t, WALL, x, 0, L, 10, 13.4, 0); rect(t, x === w ? WHITE : WALL, x, 0, L, base, 10, 0); box(t, WHITE, x, -0.6, L + 0.6, 0, 0.7, 11, 11.66, { ends: false }); }
  for (const c of GROUPS) for (const k of [-1, 0, 1]) rect(t, HOLE, w, c + k * GAP - 0.5, c + k * GAP + 0.5, 5.06, 9.05, 0.04); { const p = arc(L / 2, 2, 7.7, 6), q = [[L / 2 - 2, 4.8], ...p, [L / 2 + 2, 4.8]]; for (let i = 1; i + 1 < q.length; i++) face(t, "glass #5c7485", w.out, w.W(q[0][0], 0.04, q[0][1]), w.W(q[i][0], 0.04, q[i][1]), w.W(q[i + 1][0], 0.04, q[i + 1][1])); }
  for (const [U, n] of [[0, -1], [L, 1]]) {
    const f = wall([U, 0], [U, B], [n, 0]), o = n > 0 ? 1.2 : 0.7; for (const [a, b] of [[0, M - PIER], [M + PIER, B]]) { rect(t, WALL, f, a, b, base, 13.4, 0); box(t, WHITE, f, a, b, 0, 0.7, 11, 11.66, { ends: false, under: false }); }
    const top = [[-6.3, 17.8], [0, 20.1], [6.3, 17.8]]; rect(t, WALL, f, M - 6.3, M + 6.3, base, 17.8, o); face(t, WALL, f.out, ...top.map(([k, h]) => f.W(M + k, o, h))); const p = arc(M, 5.4, 11.8, 10), g = arc(M, 4.6, 11.8, 10); for (const [q, m, d, h] of [[p, WHITE, 0.05, 9.2], [g, "glass #6b7274", 0.12, 9.6]]) { const z = [[q[0][0], h], ...q, [q.at(-1)[0], h]]; for (let i = 1; i + 1 < z.length; i++) face(t, m, f.out, f.W(z[0][0], o + d, z[0][1]), f.W(z[i][0], o + d, z[i][1]), f.W(z[i + 1][0], o + d, z[i + 1][1])); }
    for (const k of [-1, 1]) { const a = M + k * 8.2; box(t, n > 0 ? WHITE : WALL, f, a - 1.9, a + 1.9, -0.7, o + 1.2, base, 16.8, { back: true, under: false, top: null }); box(t, WHITE, f, a - 2.6, a + 2.6, -0.8, o + 1.9, 16.8, 17.84, { back: true }); box(t, WALL, f, a - 1.8, a + 1.8, -0.6, o + 1, 17.84, 18.7, { back: true, under: false }); }
    for (const k of [-1, 1]) face(t, WHITE, [0, 1, 0], f.W(M, o + 0.6, 20.15), f.W(M + k * 6.3, o + 0.6, 17.85), f.W(M + k * 6.3, -0.4, 17.85), f.W(M, -0.4, 20.15)); face(t, WALL, G.no(f.out), f.W(M - 6.3, -0.4, 13), f.W(M + 6.3, -0.4, 13), f.W(M + 6.3, -0.4, 17.85), f.W(M, -0.4, 20.4), f.W(M - 6.3, -0.4, 17.85)); face(t, WALL, G.no(f.out), f.W(M - 6.3, -0.4, 17.85), f.W(M + 6.3, -0.4, 17.85), f.W(M, -0.4, 20.4));
  }
  for (const k of [-1, 1]) { face(t, TIN, [0, 1, 0], P(0.5, M, H(0)), P(L - 0.5, M, H(0)), P(L - 0.5, M + k * 10.3, H(10.3)), P(0.5, M + k * 10.3, H(10.3))); face(t, AISLE, [0, 1, 0], P(0, M + k * 9.4, 13.2), P(L, M + k * 9.4, 13.2), P(L, M + k * (M - 0.1), 12.4), P(0, M + k * (M - 0.1), 12.4)); const x = wall([0, M + k * 9.4], [L, M + k * 9.4], [0, k]); rect(t, k < 0 ? "glass #6d7678" : STEEL, x, 0.5, L - 0.5, 13.2, H(9.4), 0); }
  for (const { name, w: f, deep, bays } of Object.values(sides)) { let i = 0; while (i < bays.length) { let j = i; while (j + 1 < bays.length && bays[j + 1].hi === bays[i].hi && bays[j + 1].tall === bays[i].tall) j++; const a = i ? bays[i].a : 0, b = j === bays.length - 1 ? f.l : bays[j].b, x = bays[i], low = min(...bays.slice(i, j + 1).map((y) => y.low)); rect(t, x.tall ? SAND : PORTAL, f, a, b, x.lo, x.hi + (x.tall ? 0.6 : 0), x.out); rect(t, "dull #8d8377", f, a, b, low - 0.3, x.lo, -deep); const k = name === "west" ? 0 : name === "north" ? L : 0, back = (s) => { const [u, v] = f.at(s, 0); return name === "west" ? [min(max(u, 0), L), k] : [k, v]; }; if (name !== "west" || a > NORTH - 5) face(t, "concrete #cfcbc2", [0, 1, 0], ...[max(0, a - 0.8), min(f.l, b + 0.8)].flatMap((t, i) => (i ? [back(t), f.at(t, 0)] : [f.at(t, 0), back(t)])).map(([u, v]) => P(u, v, x.hi - 0.3))); i = j + 1; } }
  void land;
}

/** The whole market. */
export function market(K) {
  const s = K.shape(), light = K.shape(), G = tools(K); west(s, G); east(s, G); front(s, G, true); front(s, G, false); crown(s, G); const sides = portal(s, G); above(s, G, sides); street(s, G, sides, K); far(light, G, sides);
  // The model's own spot is its lowest corner.
  let at, low = 1e9; for (let u = -13; u <= 80; u += 1) for (const v of [-3.9, -2, 0, 8, 20, 37]) { const p = G.flat(u, v), g = K.ground(...p); if (g < low) { low = g; at = p; } }
  return { s, light, at };
}
