// The Museo de Arte de Sinaloa (MASIN) in Culiacán, at the corner of Calle Rafael Buelna and Avenida Ruperto L. Paliza, for culiacan.mjs: both street fronts with their balconies and window grilles, the crowning over the door, the roofs, the covered patio and the two sidewalks.
// The outline is from OpenStreetMap (ODbL). The rest was measured in photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0): the corner and the front at https://www.sinaloa360.com/museo-de-arte-de-sinaloa/, and the roof in an aerial view at https://www.sinaloa360.com/orquesta-sinfonica-sinaloa-las-artes-ossla/, whose camera was worked out from the outline and the streets. "Culiacan5.png" on Wikimedia Commons (public domain, 2006) shows the same moldings in an older paint.
// The coat of arms in the oval over the door, the banners, the lettering on the plaque and the traffic signs are left out. Keep them so.
const { PI, cos, sin, min, max, abs, hypot, round: near } = Math;
/** The outline's corners. Meters run along the front to the west (u) and into the block to the south (v), from the street corner. */
const NE = [24.8108962, -107.3940008], NW = [24.8108197, -107.3945456], SE = [24.8106246, -107.3939545];
// Middles of the openings on each street, from the street corner. The last one at street level is a door on both sides.
const BAYS = [3.9, 8.4, 13.9, 19.9, 26, 31.7, 37.1, 42.4, 47.4, 52.1], SIDE = [3.7, 8.6, 13.2, 17.1, 20.9, 24.7, 28.4], DOOR = 26;
// Heights above the sidewalk at the front door, before the map's own slope.
const SILL = 1.45, SLAB = 6.45, EAVE = 11.86, TOP = 13.6, TERRACE = 12.95, WALK = 2.4;
const YELLOW = "paint #efae50", WHITE = "paint #f7eedd", TRIM = "paint #fcf4e4", STAIN = "paint #dccfb9", SHADE = "paint #e0d7c6", REVEAL = "paint #efe6d6", WOOD = "wood #a5562a", WOOD2 = "wood #8a4420", DOORS = "wood #94552c", DOORS2 = "wood #a96638", PANE = "glass #4a5358", CLOTH = "paint #cfd3d2", IRON = "metal #23211f", PINK = "stone #bd9f97", PINK2 = "stone #a98b84", PLAQUE = "metal #46544f", FIXTURE = "metal #c9cbca", GLOW = "lamp #ffe9b8";
const PARTY = "paint #e8dfcb", ROOF = "concrete #bdb4a6", ROOF2 = "concrete #cbc3b6", SHEET = "metal #b3b1ac", SHEET2 = "metal #d0cfca", RIDGE = "metal #c3c1bb", DARK = "dull #2a2826", UNIT = "metal #bfc0ba", FAN = "dull #3a3b3b", TILE = "stone #a4553e", STONE = "stone #b9a78f", COLUMN = "stone #b98f86", INNER = "paint #e9e8dc", BRICK = "brick #a07468", CURB = "concrete #b9b3a8";

function tools(K) {
  const O = K.xy(NE), W1 = K.xy(NW), S1 = K.xy(SE), L = K.len(O, W1), D = K.len(O, S1), U = [(W1[0] - O[0]) / L, (W1[1] - O[1]) / L], V = [(S1[0] - O[0]) / D, (S1[1] - O[1]) / D];
  const flat = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v], Z = K.ground(...flat(DOOR, -0.5)) + 0.25, P = (u, v, h) => { const [x, y] = flat(u, v); return [x, Z + h, -y]; }, way = (u, v, h = 0) => [U[0] * u + V[0] * v, h, -(U[1] * u + V[1] * v)], G = (u, v) => K.ground(...flat(u, v)) - Z;
  /** A flat piece in either order, turned to look along `d`. */
  const face = (t, m, d, ...q) => { let n = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])); if (hypot(...n) < 1e-9) n = K.cross(K.sub(q[2], q[0]), K.sub(q[3], q[0])); const r = n[0] * d[0] + n[1] * d[1] + n[2] * d[2] >= 0 ? q : [...q].reverse(); if (r.length === 3) t.tri(m, ...r); else t.quad(m, ...r); };
  /** A wall from a to b that looks along `out`. at(x, o, h) is x meters along it, o meters out of it and h up. */
  const wall = (a, b, out) => { const l = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return { l, at: (x, o, h) => P(a[0] + d[0] * x + out[0] * o, a[1] + d[1] * x + out[1] * o, h), uv: (x, o) => [a[0] + d[0] * x + out[0] * o, a[1] + d[1] * x + out[1] * o], out: way(...out), along: way(...d), back: way(-out[0], -out[1]), left: way(-d[0], -d[1]) }; };
  const UP = [0, 1, 0], DOWN = [0, -1, 0];
  const pane = (t, m, w, x0, x1, h0, h1, o = 0) => { if (x1 - x0 > 1e-4 && h1 - h0 > 1e-4) face(t, m, w.out, w.at(x0, o, h0), w.at(x1, o, h0), w.at(x1, o, h1), w.at(x0, o, h1)); };
  /** A block on a wall without its back. `skip` leaves out more: l, r, u (top), d (bottom), f (front). */
  const box = (t, m, w, x0, x1, o0, o1, h0, h1, skip = "", top = m) => {
    const q = (a, b, c) => w.at(a ? x1 : x0, b ? o1 : o0, c ? h1 : h0), put = (k, mm, d, ...c) => { if (!skip.includes(k)) face(t, mm, d, ...c.map((v) => q(...v))); };
    put("f", m, w.out, [0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]); put("l", m, w.left, [0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]); put("r", m, w.along, [1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]); put("u", top, UP, [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]); put("d", m, DOWN, [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]);
  };
  /** A molding along a wall: [out, up] points from the wall around to the wall. Each end is cut straight, or on the slant of a corner. */
  const molding = (t, m, w, x0, x1, profile, { slant0 = 0, slant1 = 0, ends = true, tops } = {}) => {
    for (let k = 0; k + 1 < profile.length; k++) { const [p, q] = [profile[k], profile[k + 1]], dh = q[1] - p[1], dd = q[0] - p[0], d = [w.out[0] * dh, -dd, w.out[2] * dh]; face(t, tops && dd < -0.02 && abs(dh) < 0.12 ? tops : m, d, w.at(x0 - slant0 * p[0], p[0], p[1]), w.at(x1 + slant1 * p[0], p[0], p[1]), w.at(x1 + slant1 * q[0], q[0], q[1]), w.at(x0 - slant0 * q[0], q[0], q[1])); }
    if (ends) for (const [x, d, s] of [[x0, w.left, slant0], [x1, w.along, slant1]]) if (!s) for (let k = 1; k + 1 < profile.length; k++) face(t, m, d, w.at(x, ...profile[0]), w.at(x, ...profile[k]), w.at(x, ...profile[k + 1]));
  };
  /** A block with its own four corners, standing free. */
  const block = (t, m, u0, u1, v0, v1, h0, h1, { top = m, skip = "" } = {}) => { const w = wall([u0, v0], [u1, v0], [0, -1]); box(t, m, w, 0, u1 - u0, 0, 0.0001, h0, h1, "lrud" + (skip.includes("n") ? "f" : "")); const q = (a, b, h) => P(a ? u1 : u0, b ? v1 : v0, h), put = (k, mm, d, ...c) => { if (!skip.includes(k)) face(t, mm, d, ...c); }; put("s", m, way(0, 1), q(0, 1, h0), q(1, 1, h0), q(1, 1, h1), q(0, 1, h1)); put("e", m, way(-1, 0), q(0, 0, h0), q(0, 1, h0), q(0, 1, h1), q(0, 0, h1)); put("w", m, way(1, 0), q(1, 0, h0), q(1, 1, h0), q(1, 1, h1), q(1, 0, h1)); put("u", top, UP, q(0, 0, h1), q(1, 0, h1), q(1, 1, h1), q(0, 1, h1)); if (skip.includes("D")) put("d", m, DOWN, q(0, 0, h0), q(1, 0, h0), q(1, 1, h0), q(0, 1, h0)); };
  /** A thin iron rod: three sides are enough. */
  const rod = (t, m, a, b, r) => { const d = K.sub(b, a), l = hypot(...d), e = d.map((x) => x / l), s0 = abs(e[1]) > 0.9 ? way(1, 0) : UP, s = K.cross(e, s0), sl = hypot(...s), x = s.map((k) => k / sl), y = K.cross(e, x), ring = (p) => [0, 1, 2].map((i) => { const g = (i / 3) * 2 * PI + 0.5; return p.map((k, j) => k + r * (x[j] * cos(g) + y[j] * sin(g))); }), A = ring(a), B = ring(b); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; t.quad(m, A[i], A[j], B[j], B[i]); } };
  const lathe = (t, m, u, v, rows, n = 8) => t.skin(m, rows.map(([r, h]) => { const [x, y] = flat(u, v); return Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * PI; return [x + r * cos(a), Z + h, -(y + r * sin(a))]; }); }), {});
  return { O, L, D, Z, P, G, flat, way, face, wall, pane, box, molding, block, rod, lathe, UP, DOWN };
}

/** A flat arch from the left foot over the top to the right foot. */
const bow = (c, half, spring, rise, n = 8) => { const r = (half * half + rise * rise) / (2 * rise), a = Math.asin(half / r); return Array.from({ length: n + 1 }, (_, i) => { const x = -a + (2 * a * i) / n; return [c + r * sin(x), spring + rise - r * (1 - cos(x))]; }); };
/** Ledges, as [out, up] points: over windows, under balconies and along the walls. */
const CANOPY = (h, o = 0.34, b = 0.05) => [[b, h - 0.36], [b + 0.08, h - 0.36], [b + 0.1, h - 0.24], [o * 0.62, h - 0.17], [o * 0.7, h - 0.1], [o, h - 0.08], [o, h], [b, h + 0.03]];

/** Curled ironwork between two rails: rods with an oval between them, as on the balconies. */
function ironwork(s, G, w, x0, x1, o, h0, h1, step, long) {
  const { rod } = G, n = max(2, near((x1 - x0) / step)), d = (x1 - x0) / n, q = (x, h) => w.at(x, o, h), H = h1 - h0;
  G.box(s, IRON, w, x0 - 0.03, x1 + 0.03, o - 0.035, o + 0.035, h1 - 0.05, h1, "");
  for (const h of [h0 + 0.05, long ? h1 - 0.17 : h0 + H * 0.5]) rod(s, IRON, q(x0, h), q(x1, h), 0.022);
  for (let i = 0; i <= n; i++) rod(s, IRON, q(x0 + d * i, h0), q(x0 + d * i, h1 - 0.04), i % (long ? 5 : n) ? 0.017 : 0.032);
  // Between two rods, a pointed loop above and one below, or on the long rail one small loop at the foot.
  for (let i = 0; i < n; i++) {
    const c = x0 + d * (i + 0.5), loop = (a, b, r) => { const at = [[0, a], [r, a + (b - a) * 0.3], [r, a + (b - a) * 0.7], [0, b]]; for (const e of [-1, 1]) for (let k = 0; k < 3; k++) rod(s, IRON, q(c + e * at[k][0], at[k][1]), q(c + e * at[k + 1][0], at[k + 1][1]), 0.013); };
    if (long) { loop(h0 + 0.06, h0 + 0.36, d * 0.42); rod(s, IRON, q(c, h0 + 0.36), q(c, h1 - 0.17), 0.015); } else { loop(h0 + 0.06, h0 + H * 0.5, d * 0.45); loop(h0 + H * 0.5, h1 - 0.06, d * 0.45); }
  }
}
/** The stone shelf of a balcony, wider toward its top. */
const SHELF = (deep) => [[0.02, SLAB - 0.62], [deep * 0.42, SLAB - 0.62], [deep * 0.5, SLAB - 0.55], [deep * 0.62, SLAB - 0.4], [deep * 0.86, SLAB - 0.22], [deep * 0.9, SLAB - 0.12], [deep, SLAB - 0.1], [deep, SLAB], [0, SLAB]];
function balcony(s, G, w, c, half, deep, long) {
  G.molding(s, WHITE, w, c - half, c + half, SHELF(deep).map(([o, h]) => [o, h]), { tops: STAIN });
  const x0 = c - half + 0.08, x1 = c + half - 0.08, o = deep - 0.08, h0 = SLAB, h1 = SLAB + 1.08; ironwork(s, G, w, x0, x1, o, h0, h1, long ? 0.21 : 0.2, long);
  // The two short ends of the rail.
  for (const x of [x0, x1]) { const e = { ...w, at: (y, k, h) => w.at(x + k, o - y, h), out: w.along, left: w.out, along: w.back }; ironwork(s, G, e, 0, o - 0.04, 0, h0, h1, 0.2, false); }
}
/** Wooden doors with small panes, set back in an opening. */
function leaves(s, G, w, c, half, h0, h1, o, { panel = 0.75, bar = 0.62, top } = {}) {
  const { pane, box } = G; pane(s, PANE, w, c - half, c + half, h0, h1, o);
  for (const e of [-1, 1]) { const a = min(c + e * 0.05, c + e * half), b = max(c + e * 0.05, c + e * half); pane(s, CLOTH, w, a + 0.1, b - 0.1, h0 + panel + 0.1, h1 - 0.12, o + 0.012); box(s, WOOD, w, a, a + 0.09, o, o + 0.06, h0, h1, "ud"); box(s, WOOD, w, b - 0.09, b, o, o + 0.06, h0, h1, "ud"); box(s, WOOD2, w, a + 0.09, b - 0.09, o, o + 0.045, h0, h0 + panel, "lrd"); if (!top) box(s, WOOD, w, a, b, o, o + 0.065, h1 - 0.1, h1, "lru"); pane(s, WOOD, w, (a + b) / 2 - 0.022, (a + b) / 2 + 0.022, h0 + panel, h1, o + 0.03); for (let h = h0 + panel + bar; h < h1 - 0.25; h += bar) pane(s, WOOD, w, a + 0.09, b - 0.09, h - 0.022, h + 0.022, o + 0.032); }
  box(s, WOOD, w, c - 0.05, c + 0.05, o, o + 0.08, h0, h1, "ud"); box(s, WOOD, w, c - half, c + half, o, o + 0.075, h1 - 0.72, h1 - 0.6, "lr");
}
/** The iron grille over a window at the street, standing a little out of the wall. */
function grille(s, G, w, c, half, h0, h1) {
  const { rod } = G, o = 0.24, q = (x, h, k = o) => w.at(c + x, k, h), n = 9;
  for (let i = 0; i <= n; i++) rod(s, IRON, q(-half + (2 * half * i) / n, h0), q(-half + (2 * half * i) / n, h1 + 0.03), 0.018);
  for (const h of [h0 + 0.03, h0 + 0.68, h0 + 0.74, h0 + (h1 - h0) * 0.56, h0 + (h1 - h0) * 0.61, h1 - 0.05]) { rod(s, IRON, q(-half, h), q(half, h), 0.018); }
  for (const x of [-half, half]) for (const h of [h0 + 0.03, h0 + 0.71, h0 + (h1 - h0) * 0.58, h1 - 0.05]) rod(s, IRON, q(x, h, 0.02), q(x, h), 0.02);
  for (let i = 0; i < n; i++) { const a = -half + (2 * half * i) / n, b = a + (2 * half) / n; rod(s, IRON, q(a, h0 + 0.04), q((a + b) / 2, h0 + 0.67), 0.012); rod(s, IRON, q((a + b) / 2, h0 + 0.67), q(b, h0 + 0.04), 0.012); }
}
/** One bay: the window or door at the street, the scrolls and panel over it, and the tall window above. */
function bay(s, G, w, c, { door = false, foot = SILL, single = true, center = false } = {}) {
  const { pane, box, molding, face } = G, F = 0.06, R = 1.04, N = 0.75;
  if (!center) {
    // The white frame with a shallow arch cut through it, and the sides of the opening.
    const spring = 3.72, rise = 0.27, base = door ? foot : SILL + 0.02, arch = bow(c, N, spring, rise), deep = -0.5, head = 4.72;
    pane(s, TRIM, w, c - R, c - N, foot, head, F); pane(s, TRIM, w, c + N, c + R, foot, head, F); for (let k = 0; k + 1 < arch.length; k++) face(s, TRIM, w.out, w.at(arch[k][0], F, arch[k][1]), w.at(arch[k + 1][0], F, arch[k + 1][1]), w.at(arch[k + 1][0], F, head), w.at(arch[k][0], F, head));
    for (const e of [-1, 1]) { face(s, REVEAL, e < 0 ? w.along : w.left, w.at(c + e * N, F, base), w.at(c + e * N, deep, base), w.at(c + e * N, deep, spring), w.at(c + e * N, F, spring)); face(s, TRIM, e < 0 ? w.left : w.along, w.at(c + e * R, 0, foot), w.at(c + e * R, F, foot), w.at(c + e * R, F, head), w.at(c + e * R, 0, head)); }
    for (let k = 0; k + 1 < arch.length; k++) face(s, REVEAL, G.DOWN, w.at(arch[k][0], F, arch[k][1]), w.at(arch[k + 1][0], F, arch[k + 1][1]), w.at(arch[k + 1][0], deep, arch[k + 1][1]), w.at(arch[k][0], deep, arch[k][1]));
    face(s, REVEAL, G.UP, w.at(c - N, F, base), w.at(c + N, F, base), w.at(c + N, deep, base), w.at(c - N, deep, base));
    if (door) { pane(s, DOORS, w, c - N, c + N, base, spring + rise, deep); for (const e of [-1, 1]) for (const [a, b] of [[0.15, 0.9], [1.05, spring - base - 0.75], [spring - base - 0.6, spring - base]]) if (b > a) box(s, DOORS2, w, min(c + e * 0.1, c + e * 0.64), max(c + e * 0.1, c + e * 0.64), deep, deep + 0.04, base + a, base + b); }
    else { leaves(s, G, w, c, N, base, spring + rise, deep, { panel: 0.55, bar: 0.56, top: true }); grille(s, G, w, c, 0.89, base, 4.12); }
    // Joints of the stones around the arch.
    const ink = (x0, h0, x1, h1) => { const l = hypot(x1 - x0, h1 - h0), a = (-(h1 - h0) / l) * 0.014, b = ((x1 - x0) / l) * 0.014; face(s, SHADE, w.out, w.at(c + x0 + a, F + 0.008, h0 + b), w.at(c + x1 + a, F + 0.008, h1 + b), w.at(c + x1 - a, F + 0.008, h1 - b), w.at(c + x0 - a, F + 0.008, h0 - b)); };
    for (const e of [-1, 1]) { ink(e * 0.13, 4, e * 0.2, 4.45); ink(e * 0.2, 4.45, e * 0.36, 4.66); ink(e * 0.45, 3.92, e * 0.62, 4.3); ink(e * 0.62, 4.3, e * 0.98, 4.3); }
    molding(s, TRIM, w, c - 1.33, c + 1.33, CANOPY(5.06), { tops: STAIN });
    // A sunk panel between two scrolls that carry the balcony.
    box(s, WHITE, w, c - R, c + R, 0, 0.07, 5.03, SLAB - 0.4, "ud"); box(s, TRIM, w, c - 0.52, c + 0.52, 0.08, 0.13, 5.2, SLAB - 0.72); pane(s, SHADE, w, c - 0.46, c + 0.46, 5.26, SLAB - 0.78, 0.135);
    for (const e of [-1, 1]) for (const k of [0, 1]) { const x = c + e * 0.68 + e * k * 0.17, m = [[0.05, 5.08], [0.14, 5.08], [0.17, 5.2], [0.15, 5.4], [0.24, 5.62], [0.32, SLAB - 0.68], [0.32, SLAB - 0.6], [0.05, SLAB - 0.6]]; molding(s, TRIM, w, min(x, x + e * 0.14), max(x, x + e * 0.14), m); }
  }
  // The tall window: a white frame, a deep opening and wooden leaves with small panes.
  const base = SLAB, top = 10.05, head = 11.05, deep = -0.55, A = 0.74;
  pane(s, TRIM, w, c - R, c - A, base, head, F); pane(s, TRIM, w, c + A, c + R, base, head, F); pane(s, TRIM, w, c - A, c + A, top, head, F);
  for (const e of [-1, 1]) { face(s, REVEAL, e < 0 ? w.along : w.left, w.at(c + e * A, F, base), w.at(c + e * A, deep, base), w.at(c + e * A, deep, top), w.at(c + e * A, F, top)); face(s, TRIM, e < 0 ? w.left : w.along, w.at(c + e * R, 0, base), w.at(c + e * R, F, base), w.at(c + e * R, F, head), w.at(c + e * R, 0, head)); }
  face(s, REVEAL, G.DOWN, w.at(c - A, F, top), w.at(c + A, F, top), w.at(c + A, deep, top), w.at(c - A, deep, top)); face(s, REVEAL, G.UP, w.at(c - A, F, base), w.at(c + A, F, base), w.at(c + A, deep, base), w.at(c - A, deep, base));
  leaves(s, G, w, c, A, base, top, deep, { bar: 0.7 });
  for (const [h, o] of [[10.42, 0.09], [10.62, 0.11], [10.86, 0.13]]) box(s, TRIM, w, c - 0.72, c + 0.72, F, o, h - 0.1, h, "lr");
  for (const e of [-1, 1]) molding(s, TRIM, w, min(c + e * 0.72, c + e * 1.05), max(c + e * 0.72, c + e * 1.05), [[F, 10.2], [0.12, 10.2], [0.13, 10.34], [0.18, 10.42], [0.2, 10.8], [0.27, 10.9], [0.27, head], [F, head]]);
  molding(s, TRIM, w, c - 1.34, c + 1.34, CANOPY(11.38, 0.38), { tops: STAIN });
  if (single && !center) balcony(s, G, w, c, 1.32, 0.78, false);
}

/** One street front. `list` holds its openings, `ground(x)` the sidewalk along it. */
function front(s, G, w, list, { ground, main = false }) {
  const { pane, box, molding, face } = G, l = w.l, R = 1.04, last = list.length - 1, gone = main ? 4 : -1;
  // The yellow wall, in pieces between the white frames, so that its shade stays soft.
  const cuts = [0, ...list.flatMap((c) => [c - R, c + R]), l], rows = [[SILL, 5.75], [6.75, 9.32], [9.6, EAVE]];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const [a, b] = [cuts[i], cuts[i + 1]], open = i % 2 === 1, k = (i - 1) / 2; if (open) { pane(s, YELLOW, w, a, b, 11.05, EAVE); continue; }
    const many = max(1, near((b - a) / 1.6)); for (let j = 0; j < many; j++) for (const [h0, h1] of rows) { const wide = 1.72 - R, low = h0 === SILL, x0 = a + ((b - a) * j) / many + (low && !j && k - 0.5 === gone ? wide : 0), x1 = a + ((b - a) * (j + 1)) / many - (low && j === many - 1 && k + 0.5 === gone ? wide : 0), mid = (h0 + h1) / 2; pane(s, YELLOW, w, x0, x1, h0, mid); pane(s, YELLOW, w, x0, x1, mid, h1); }
    // White bands: one at the height of the upper floor, one across the tall windows.
    box(s, WHITE, w, a, b, 0, 0.08, 5.75, 6.75, "d", STAIN); molding(s, TRIM, w, a, b, [[0.06, 5.72], [0.14, 5.76], [0.17, 5.9], [0.08, 5.94]]); molding(s, TRIM, w, a, b, [[0, 9.3], [0.06, 9.3], [0.1, 9.38], [0.1, 9.56], [0, 9.6]]);
  }
  // The sill line, the yellow strip under it and the white base, down to the sidewalk. The base ends at each door.
  const doors = [...(main ? [[DOOR - 1.72, DOOR + 1.72]] : []), [list[last] - R, list[last] + R]], spans = []; let from = 0; for (const [a, b] of doors) { spans.push([from, a]); from = b; } spans.push([from, l]);
  for (const [a, b] of spans) { const n = max(1, near((b - a) / 2.4)); for (let j = 0; j < n; j++) { const x0 = a + ((b - a) * j) / n, x1 = a + ((b - a) * (j + 1)) / n, g = min(ground(x0), ground(x1)) - 0.4; pane(s, YELLOW, w, x0, x1, 0.86, SILL - 0.1); if (g < 0.86) box(s, TRIM, w, x0, x1, 0, 0.09, g, 0.86, "lrd"); } molding(s, TRIM, w, a, b, [[0, SILL - 0.2], [0.08, SILL - 0.18], [0.14, SILL - 0.08], [0.14, SILL], [0, SILL + 0.03]]); }
  list.forEach((c, i) => { if (main && i === 4) return bay(s, G, w, c, { center: true }); bay(s, G, w, c, { single: !(main && (i === 3 || i === 5)), ...(i === last && { door: true, foot: ground(c) + 0.12 }) }); });
  // The eave: a plain white band with two steps, then the ledge, stained along its top. The parapet stands behind it.
  const bend = { slant0: 1, ends: true }; box(s, WHITE, w, 0, l, 0, 0.07, EAVE, 12.02, "lru"); molding(s, TRIM, w, 0, l, [[0.02, EAVE], [0.1, EAVE], [0.12, 11.95], [0.12, 12.12], [0.2, 12.16], [0.24, 12.26], [0.44, 12.32], [0.52, 12.36], [0.6, 12.5]], bend); molding(s, STAIN, w, 0, l, [[0.6, 12.5], [0.6, 12.62], [0, 12.7]], bend);
  const many = near(l / 4); for (let j = 0; j < many; j++) pane(s, YELLOW, w, (l * j) / many, (l * (j + 1)) / many, 12.68, TOP - 0.18, -0.02); molding(s, TRIM, w, 0, l, [[-0.03, TOP - 0.2], [0.05, TOP - 0.2], [0.09, TOP - 0.06], [0.09, TOP], [-0.3, TOP]], { slant0: 1 });
  // Long light fittings on the ledge, which wash the parapet after dark.
  for (let i = 0; i < near(l / 2.62); i++) { const x = 1.4 + i * 2.62; if (x > l - 1 || (main && abs(x + 0.7 - DOOR) < 2.6)) continue; box(s, FIXTURE, w, x, x + 1.35, 0.4, 0.56, 12.7, 12.78, ""); pane(s, GLOW, w, x + 0.04, x + 1.31, 12.56, 12.68, 0.612); face(s, GLOW, w.back, w.at(x, 0.39, 12.7), w.at(x + 1.35, 0.39, 12.7), w.at(x + 1.35, 0.39, 12.79), w.at(x, 0.39, 12.79)); }
  // Pillars at both ends. The one at the street corner is wide and stands on a heavier foot.
  for (const [a, b, o] of [[0, 0.72, 0.12], [l - 0.5, l, 0.1]]) { const g = min(ground(a), ground(b)) - 0.4, wide = a ? 0.08 : 0.16; box(s, TRIM, w, max(a - (a ? wide : 0), 0) - (a ? 0 : o + 0.1), min(b + (a ? 0 : wide), l), 0, o + 0.1, g, 1.5, "d" + (a ? "" : "l")); molding(s, TRIM, w, a ? a - wide : 0, a ? l : b + wide, [[o + 0.1, 1.5], [o + 0.02, 1.62], [o, 1.62]], { slant0: a ? 0 : 1, ends: false }); box(s, WHITE, w, a ? a : -o, b, 0, o, 1.5, EAVE, "ud" + (a ? "" : "l")); for (const [h0, h1, k] of [[5.72, 6.8, 0.05], [11.1, 11.22, 0.05], [11.5, 11.68, 0.06], [11.68, EAVE, 0.12]]) box(s, TRIM, w, a ? a - 0.03 : -o - k, a ? b : b + 0.03, 0, o + k, h0, h1, a ? "" : "l"); }
  return main;
}

/** The front door in its pink stone frame, the double pillars beside it, the long balcony, and the crowning on the roof with an empty oval. */
function entrance(s, G, w) {
  const { pane, box, molding, face } = G, c = DOOR, g = -0.25, H = 4.78, N = 1.17;
  for (const [a, b] of [[c - 1.72, c - N], [c + N, c + 1.72]]) { box(s, PINK, w, a, b, 0, 0.13, g - 0.3, H + 0.02, "d"); box(s, PINK2, w, a - 0.03, b + 0.03, 0, 0.17, g - 0.3, 0.35, "d"); } box(s, PINK, w, c - 1.72, c + 1.72, 0, 0.15, H, 5.36); box(s, PINK2, w, c - 0.27, c + 0.27, 0.1, 0.24, H - 0.03, 5.5); box(s, PINK2, w, c - 1.62, c + 1.62, 0.15, 0.17, 5.24, 5.3);
  for (const e of [-1, 1]) face(s, PINK2, e < 0 ? w.along : w.left, w.at(c + e * N, 0.13, g), w.at(c + e * N, -0.62, g), w.at(c + e * N, -0.62, H), w.at(c + e * N, 0.13, H)); face(s, PINK2, G.DOWN, w.at(c - N, 0.13, H), w.at(c + N, 0.13, H), w.at(c + N, -0.62, H), w.at(c - N, -0.62, H)); face(s, PINK2, G.UP, w.at(c - N, 0.13, 0), w.at(c + N, 0.13, 0), w.at(c + N, -0.62, 0), w.at(c - N, -0.62, 0));
  box(s, PINK2, w, c - 1.75, c + 1.75, 0.1, 0.5, g - 0.3, 0, "d");
  // Two tall leaves in rows of raised panels. The left one has a small door in it.
  pane(s, DOORS, w, c - N, c + N, 0, H, -0.6); s.bar("dull #2a1710", w.at(c, -0.59, 0), w.at(c, -0.59, H), 0.035);
  for (const e of [-1, 1]) for (const [a, b] of [[0.18, 0.78], [0.92, 2.5], [2.66, 3.3], [3.46, 4.62]]) for (const [x0, x1] of [[0.09, 0.55], [0.63, 1.08]]) { const p = min(c + e * x0, c + e * x1), q = max(c + e * x0, c + e * x1); box(s, DOORS2, w, p, q, -0.6, -0.545, a, b); box(s, DOORS, w, p + 0.1, q - 0.1, -0.545, -0.52, a + 0.1, b - 0.1); } for (const h of [0.85, 2.58, 3.38]) box(s, DOORS, w, c - N, c + N, -0.6, -0.53, h - 0.05, h + 0.05, "lr"); for (const e of [-1, 1]) s.bar("metal #8d7a4c", w.at(c + e * 0.07, -0.5, 1.35), w.at(c + e * 0.07, -0.5, 1.6), 0.04);
  // Yellow wall over the frame.
  pane(s, YELLOW, w, c - 1.72, c + 1.72, 5.3, 5.8);
  // Pairs of flat pillars through both floors, with grooved heads.
  for (const e of [-1, 1]) for (const k of [0, 1]) {
    const m = c + e * (2.16 + k * 0.72), a = m - 0.3, b = m + 0.3, O = 0.17; for (const [h0, h1] of [[1.7, 5.9], [6.6, EAVE]]) { box(s, WHITE, w, a, b, 0, O, h0, h1, "ud"); const t = h1 - (h1 > 8 ? 0 : 0.12); for (const [d0, d1] of [[1.62, 1.54], [1.44, 1.34]]) box(s, TRIM, w, a - 0.03, b + 0.03, 0, O + 0.05, t - d0, t - d1); molding(s, TRIM, w, a - 0.02, b + 0.02, [[O - 0.02, t - 1.2], [O + 0.04, t - 1.2], [O + 0.08, t - 0.6], [O + 0.22, t - 0.32], [O + 0.24, t], [O - 0.02, t]]); for (const x of [-0.13, 0, 0.13]) box(s, SHADE, w, m + x - 0.022, m + x + 0.022, O + 0.05, O + 0.1, t - 1.12, t - 0.55, "ud"); }
    box(s, TRIM, w, a, b, -0.05, 0.12, 12.68, TOP + 0.02); box(s, STAIN, w, a - 0.05, b + 0.05, -0.08, 0.17, TOP + 0.02, TOP + 0.12);
  }
  for (const e of [-1, 1]) { const a = c + e * 1.8, b = c + e * 3.26, g1 = g - 0.4; box(s, TRIM, w, min(a, b), max(a, b), 0, 0.3, g1, 1.5, "d"); molding(s, TRIM, w, min(a, b), max(a, b), [[0.3, 1.5], [0.24, 1.6], [0.22, 1.75], [0.1, 1.75]]); }
  // The long balcony passes in front of three windows, on a stepped shelf.
  const a = BAYS[3] - 1.4, b = BAYS[5] + 1.4; balcony(s, G, w, (a + b) / 2, (b - a) / 2, 0.86, true); box(s, WHITE, w, a + 0.35, b - 0.35, 0, 0.24, SLAB - 0.92, SLAB - 0.6); box(s, SHADE, w, a + 0.3, b - 0.3, 0.2, 0.28, SLAB - 0.72, SLAB - 0.66, "lr");
  // The plaque beside the door, without its words.
  box(s, PLAQUE, w, c - 4.75, c - 3.4, 0, 0.06, 2.4, 4.2); box(s, "metal #5d6b62", w, c - 4.66, c - 3.49, 0.06, 0.075, 2.49, 4.11);

  // The crowning: a thick body with hollow sides and curled ends, around an oval that stays empty.
  const M = 14.6, RX = 1.1, RY = 1.37, B = 12.68, half = []; half.push([1.78, B], [1.78, 13.62], [2.28, 13.62]); for (let i = 0; i <= 6; i++) { const x = PI * (-0.4 + (i / 6) * 1.25); half.push([2.22 + 0.16 * cos(x), 13.8 + 0.16 * sin(x)]); } half.push([1.98, 13.72], [1.8, 13.82], [1.66, 14.06], [1.6, 14.4], [1.6, 14.62], [1.48, 14.66]); for (let i = 0; i <= 5; i++) { const x = PI * (-0.35 + (i / 5) * 1.15); half.push([1.36 + 0.15 * cos(x), 14.84 + 0.15 * sin(x)]); } half.push([1.14, 14.9]); for (let i = 1; i <= 7; i++) { const x = 0.21 + (i / 7) * (PI / 2 - 0.21); half.push([RX * cos(x), M + RY * sin(x)]); }
  for (const e of [-1, 1]) for (let k = 0; k + 1 < half.length; k++) { const [p, q] = [half[k], half[k + 1]], at = (r, o) => w.at(c + e * r[0], o, r[1]), dx = q[0] - p[0], dh = q[1] - p[1], d = [w.along[0] * e * dh, -dx, w.along[2] * e * dh]; face(s, WHITE, d, at(p, 0.1), at(q, 0.1), at(q, -0.75), at(p, -0.75)); const m = (r) => [0, r[1]]; for (const [o, dir, mat] of [[0.1, w.out, TRIM], [-0.75, w.back, SHADE]]) if (abs(dh) > 1e-4) face(s, mat, dir, at(p, o), at(q, o), at(m(q), o), at(m(p), o)); }
  const n = 24, E = (k, i, o) => { const x = (i / n) * 2 * PI; return w.at(c + (RX + k) * cos(x), o, M + (RY + k) * sin(x)); }; for (let i = 0; i < n; i++) { face(s, YELLOW, w.out, w.at(c, 0.115, M), E(-0.27, i, 0.115), E(-0.27, i + 1, 0.115)); for (const [k0, k1, o] of [[-0.27, -0.2, 0.17], [-0.2, -0.02, 0.24]]) face(s, TRIM, w.out, E(k0, i, o), E(k0, i + 1, o), E(k1, i + 1, o), E(k1, i, o)); const x = ((i + 0.5) / n) * 2 * PI, d = w.along.map((v, j) => v * cos(x) + (j === 1 ? sin(x) : 0)); face(s, TRIM, d, E(-0.02, i, 0.24), E(-0.02, i + 1, 0.24), E(-0.02, i + 1, 0.05), E(-0.02, i, 0.05)); face(s, SHADE, d.map((v) => -v), E(-0.27, i, 0.17), E(-0.27, i + 1, 0.17), E(-0.27, i + 1, 0.115), E(-0.27, i, 0.115)); }
  for (const e of [-1, 1]) for (const [h, x0, x1] of [[12.98, 0.35, 1.68], [13.28, 0.75, 1.68], [13.54, 0.98, 1.66], [13.8, 1.1, 1.62], [14.05, 1.18, 1.52]]) box(s, SHADE, w, min(c + e * x0, c + e * x1), max(c + e * x0, c + e * x1), 0.1, 0.13, h - 0.025, h + 0.025); box(s, GLOW, w, c - 1.5, c + 1.5, 0.42, 0.5, 12.7, 12.76); for (const e of [-1, 1]) box(s, GLOW, w, c + e * 2.5 - 0.6, c + e * 2.5 + 0.6, 0.42, 0.5, 12.7, 12.76);
}

// ---------------------------------------------------------------- the roof and the patio under it
/** Section of the big sheet roof: from its eave behind the front up to the ridge and down again. */
const PITCH = [[6.9, 14.85], [23, 16.75], [29.2, 15.7]], R0 = 7.9, R1 = 49.6, sheet = (v) => (v < 23 ? PITCH[0][1] + ((v - 6.9) / 16.1) * 1.9 : 16.75 - ((v - 23) / 6.2) * 1.05);
// The patio itself. Its size is estimated: nine arches on each long side.
const PATIO = { u0: 9.6, u1: 47.4, v0: 11.2, v1: 20.4, arches: 9, ends: 2 };
function roofs(s, G) {
  const { P, L, D, face, block, box, wall, way, UP, DOWN, pane, lathe } = G, { u0, u1, v0, v1 } = PATIO;
  // The flat roof around the patio, and the backs of the parapets.
  const floor = (a, b, c, d, m = ROOF) => { const n = max(1, near((b - a) / 6)), k = max(1, near((d - c) / 6)); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const x = [a + ((b - a) * i) / n, a + ((b - a) * (i + 1)) / n], y = [c + ((d - c) * j) / k, c + ((d - c) * (j + 1)) / k]; face(s, m, UP, P(x[0], y[0], TERRACE), P(x[1], y[0], TERRACE), P(x[1], y[1], TERRACE), P(x[0], y[1], TERRACE)); } };
  floor(0, L, 0, v0); floor(0, u0, v0, v1); floor(u1, L, v0, v1); floor(0, L, v1, D);
  const back = (a, b, d, h = TOP) => face(s, STAIN, d, P(...a, TERRACE), P(...b, TERRACE), P(...b, h), P(...a, h)); back([0, 0.3], [L, 0.3], way(0, 1)); back([0.3, 0], [0.3, D], way(1, 0));
  for (const [a, b, d, e] of [[[L, 0], [L, D], [1, 0], [-0.3, 0]], [[L, D], [0, D], [0, 1], [0, -0.3]]]) { const w = wall(a, b, d), g = min(G.G(...a), G.G(...b)) - 0.5, n = near(w.l / 6); for (let i = 0; i < n; i++) for (const [h0, h1] of [[g, 4.5], [4.5, 9], [9, TOP]]) pane(s, PARTY, w, (w.l * i) / n, (w.l * (i + 1)) / n, h0, h1); box(s, STAIN, w, 0, w.l, -0.3, 0.04, TOP - 0.1, TOP + 0.02, "lr"); void e; back([a[0] + e[0], a[1] + e[1]], [b[0] + e[0], b[1] + e[1]], w.back); }

  // The patio: two floors of round arches on stone columns, a gallery behind them, and a stone floor.
  const F2 = 6.3, FLOOR = 0.12; for (let i = 0; i < 6; i++) face(s, i % 2 ? STONE : "stone #ad9b84", UP, P(u0 + ((u1 - u0) * i) / 6, v0, FLOOR), P(u0 + ((u1 - u0) * (i + 1)) / 6, v0, FLOOR), P(u0 + ((u1 - u0) * (i + 1)) / 6, v1, FLOOR), P(u0 + ((u1 - u0) * i) / 6, v1, FLOOR));
  for (const [a, b, d, many] of [[[u0, v0], [u1, v0], [0, 1], 9], [[u0, v1], [u1, v1], [0, -1], 9], [[u0, v0], [u0, v1], [1, 0], 2], [[u1, v0], [u1, v1], [-1, 0], 2]]) {
    const w = wall(a, b, d), step = w.l / many, r = step / 2 - 0.2;
    for (const [base, spring, top] of [[FLOOR, 3.45, F2 - 0.1], [F2, 9.75, TERRACE]]) {
      const lift = base === FLOOR ? 1.55 : 1.9;
      for (let i = 0; i < many; i++) { const c = (i + 0.5) * step, A = Array.from({ length: 9 }, (_, k) => { const x = PI - (PI * k) / 8; return [c + r * cos(x), spring + lift * sin(x)]; }); for (let k = 0; k < 8; k++) { const [p, q] = [A[k], A[k + 1]]; face(s, INNER, w.out, w.at(p[0], 0, p[1]), w.at(q[0], 0, q[1]), w.at(q[0], 0, top), w.at(p[0], 0, top)); face(s, INNER, [c - (p[0] + q[0]) / 2, 0, 0].reduce((t, x) => t.map((v, j) => v + w.along[j] * x), [0, spring - (p[1] + q[1]) / 2, 0]), w.at(p[0], 0, p[1]), w.at(q[0], 0, q[1]), w.at(q[0], -0.45, q[1]), w.at(p[0], -0.45, p[1])); } pane(s, INNER, w, c - step / 2, c - r, spring, top); pane(s, INNER, w, c + r, c + step / 2, spring, top); if (base > 1) { for (const h of [base + 0.95, base + 0.12]) s.bar(IRON, w.at(c - r, -0.2, h), w.at(c + r, -0.2, h), 0.05); for (let k = 1; k < 12; k++) G.rod(s, IRON, w.at(c - r + (2 * r * k) / 12, -0.2, base), w.at(c - r + (2 * r * k) / 12, -0.2, base + 0.95), 0.015); } }
      for (let i = 0; i <= many; i++) { const [u, v] = w.uv(i * step, -0.22); if ((many === 2 && (i === 0 || i === 2))) continue; lathe(s, COLUMN, u, v, [[0.34, base], [0.34, base + 0.42], [0.24, base + 0.5], [0.21, spring - 0.45], [0.32, spring - 0.32], [0.3, spring]], 6); }
      const X = many === 9 ? 3.4 : 0; pane(s, INNER, w, -X, w.l + X, base, top, -3.4); for (let i = 0; i < many; i++) pane(s, DOORS2, w, (i + 0.5) * step - 0.5, (i + 0.5) * step + 0.5, base, base + 2.9, -3.38); for (const [m, d, h] of [[TILE, UP, base + 0.01], [INNER, DOWN, top - 0.02]]) face(s, m, d, w.at(-X, 0, h), w.at(w.l + X, 0, h), w.at(w.l + X, -3.4, h), w.at(-X, -3.4, h));
    }
    box(s, INNER, w, 0, w.l, 0, 0.12, F2 - 0.4, F2 - 0.05, "lr");
  }

  // The sheet roof over the patio, open under its front edge, with a raised part in the middle that lets air out.
  const lift = 0.6, V0 = 12, V1 = 20.4, U0 = 20.6, U1 = 38, pitch = 1.02, n = near((R1 - R0) / pitch);
  const strip = (a, b, c, d, m, up = 0) => { const at = (u, v) => P(u, v, sheet(v) + up), cutsV = [c, ...(c < 23 && d > 23 ? [23] : []), d]; for (let k = 0; k + 1 < cutsV.length; k++) face(s, m, UP, at(a, cutsV[k]), at(b, cutsV[k]), at(b, cutsV[k + 1]), at(a, cutsV[k + 1])); };
  /** One sheet with a raised rib along its side. */
  const ribbed = (a, m, b, c, d, up = 0) => { strip(a, m, c, d, SHEET, up); strip(m + 0.06, b - 0.06, c, d, SHEET2, up + 0.09); for (const [x, y, e] of [[m, m + 0.06, -1], [b, b - 0.06, 1]]) { const cutsV = [c, ...(c < 23 && d > 23 ? [23] : []), d]; for (let k = 0; k + 1 < cutsV.length; k++) face(s, SHEET, way(e, 0, 0.4), P(x, cutsV[k], sheet(cutsV[k]) + up), P(x, cutsV[k + 1], sheet(cutsV[k + 1]) + up), P(y, cutsV[k + 1], sheet(cutsV[k + 1]) + up + 0.09), P(y, cutsV[k], sheet(cutsV[k]) + up + 0.09)); } };
  for (let i = 0; i < n; i++) { const a = R0 + ((R1 - R0) * i) / n, b = a + (R1 - R0) / n, m = a + (b - a) * 0.56, mid = (a + b) / 2, under = mid > U0 && mid < U1; for (const [c, d] of under ? [[6.9, V0 + 0.4], [V1 - 0.4, 29.2]] : [[6.9, 29.2]]) ribbed(a, m, b, c, d); if (under) ribbed(a, m, b, V0, V1, lift); }
  const edge = (a, b, m, w = 0.12, h = 0.2) => s.bar(m, P(...a), P(...b), w, h), at = (u, v, k = 0) => [u, v, sheet(v) + k];
  edge(at(R0, 6.9), at(R1, 6.9), RIDGE); edge(at(U0, V0, lift), at(U1, V0, lift), RIDGE); edge(at(U0, V1, lift), at(U1, V1, lift), RIDGE); for (const u of [U0, U1]) edge(at(u, V0, lift), at(u, V1, lift), RIDGE); s.bar(RIDGE, P(R0, 23, 16.82), P(U0, 23, 16.82), 0.4, 0.06); s.bar(RIDGE, P(R0, 23, 16.82), P(R1, 23, 16.82), 0.4, 0.06);
  // Under the sheets it is dark. Posts carry the front edge and the raised part.
  face(s, "dull #5b564e", DOWN, P(R0, 6.9, sheet(6.9) - 0.05), P(R1, 6.9, sheet(6.9) - 0.05), P(R1, 23, 16.7), P(R0, 23, 16.7)); face(s, DARK, way(0, -1), P(U0, V0 + 0.4, sheet(V0)), P(U1, V0 + 0.4, sheet(V0)), P(U1, V0 + 0.4, sheet(V0) + lift), P(U0, V0 + 0.4, sheet(V0) + lift)); for (const [u, d] of [[U0 + 0.3, -1], [U1 - 0.3, 1]]) face(s, DARK, way(d, 0), P(u, V0, sheet(V0)), P(u, V1, sheet(V1)), P(u, V1, sheet(V1) + lift), P(u, V0, sheet(V0) + lift)); face(s, DARK, way(0, 1), P(U0, V1 - 0.3, sheet(V1)), P(U1, V1 - 0.3, sheet(V1)), P(U1, V1 - 0.3, sheet(V1) + lift), P(U0, V1 - 0.3, sheet(V1) + lift));
  for (let i = 0; i <= 10; i++) { const u = R0 + 0.3 + ((R1 - R0 - 0.6) * i) / 10; s.bar("metal #8f8d88", P(u, 7.2, TERRACE), P(u, 7.2, sheet(7.2) - 0.05), 0.12); s.bar("metal #8f8d88", P(u, v1 + 0.3, TERRACE), P(u, v1 + 0.3, sheet(v1) - 0.05), 0.12); }
  // The back edge rests on a low wall.
  face(s, WHITE, way(0, 1), P(R0, 29.1, TERRACE), P(R1, 29.1, TERRACE), P(R1, 29.1, 15.68), P(R0, 29.1, 15.68));

  // White walls that hide the ends of the sheet roof. The one toward Paliza has a higher step, and three openings that look north.
  for (const [a, b, c, d, h] of [[2.1, 7.7, 10.4, 21.9, 16.35], [2.1, 7.7, 21.9, 25.4, 17.3], [2.1, 7.7, 25.4, 30, 16.45], [49.8, 53.6, 10.2, 27.5, 15.9]]) { block(s, WHITE, a, b, c, d, TERRACE, h, { top: ROOF2 }); block(s, STAIN, a - 0.07, b + 0.07, c - 0.07, d + 0.07, h - 0.16, h + 0.02, { top: ROOF2, skip: "D" }); }
  { const w = wall([2.1, 10.4], [7.7, 10.4], [0, -1]); for (const x of [1.1, 2.35, 3.6]) { box(s, STAIN, w, x - 0.08, x + 0.88, 0, 0.05, 14.2, 15.6); pane(s, DARK, w, x, x + 0.8, 14.28, 15.52, 0.055); } const e = wall([49.8, 10.2], [53.6, 10.2], [0, -1]); pane(s, DARK, e, 0.4, 3.3, 13.7, 15.2, 0.02); for (const h of [14, 14.4, 14.8]) pane(s, "metal #8d8b85", e, 0.4, 3.3, h - 0.05, h + 0.05, 0.04); }
  // What stands on the flat roof: a pier with an air conditioner on it, more machines, a low wall and a skylight with a sloping top.
  block(s, WHITE, 2.1, 4.3, 7.6, 10.4, TERRACE, 15.5, { top: ROOF2 }); block(s, DARK, 2.3, 3.9, 7.9, 9.6, 15.5, 16.15, { top: FAN }); block(s, UNIT, 5.1, 7.4, 5.2, 7, TERRACE, 14.1); lathe(s, FAN, 6.2, 6.1, [[0.6, 14.1], [0.6, 14.17]], 10);
  for (const [u, v, a, b, h] of [[41.2, 4.8, 1.3, 0.9, 0.9], [43, 4.9, 1.2, 0.9, 0.9], [45, 4.9, 1.3, 0.9, 0.85], [15.8, 5.2, 1.1, 0.8, 0.8]]) { block(s, UNIT, u, u + a, v, v + b, TERRACE + 0.1, TERRACE + 0.1 + h); face(s, FAN, way(0, -1), P(u + 0.12, v - 0.01, TERRACE + 0.22), P(u + a * 0.66, v - 0.01, TERRACE + 0.22), P(u + a * 0.66, v - 0.01, TERRACE + h), P(u + 0.12, v - 0.01, TERRACE + h)); }
  block(s, WHITE, 28.6, 45, 3.5, 3.75, TERRACE, 13.45, { top: STAIN }); { const q = [[19.4, 3], [22.4, 3], [22.4, 6.4], [19.4, 6.4]], h = (v) => 13.35 + (v - 3) * 0.2, T = q.map(([u, v]) => P(u, v, h(v))), B = q.map(([u, v]) => P(u, v, TERRACE)); face(s, SHEET2, UP, ...T); for (const [i, j, d] of [[0, 1, way(0, -1)], [1, 2, way(1, 0)], [2, 3, way(0, 1)], [3, 0, way(-1, 0)]]) face(s, STAIN, d, B[i], B[j], T[j], T[i]); }
  s.bar("metal #9d9a93", P(9, 5.6, 13.05), P(41, 5.6, 13.05), 0.12);
}

/** Sidewalks of brick on both streets. */
function walks(s, G, K) {
  const { L, D, flat } = G, lay = (ring, m, h) => K.pave(s, ring.map(([u, v]) => flat(u, v)), m, h), C = -WALK, o = -0.02;
  lay([[C, C], [L, C], [L, o], [C, o]], BRICK, 0.14); lay([[C, o], [o, o], [o, D], [C, D]], BRICK, 0.14);
  // A flush stone edge, because the map lays its own paving from here to its curb.
  lay([[C - 0.2, C - 0.2], [L, C - 0.2], [L, C], [C, C]], CURB, 0.14); lay([[C - 0.2, C - 0.2], [C, C], [C, D], [C - 0.2, D]], CURB, 0.14);
}

/** The simple shape for far away. */
function far(l, G, w, e) {
  const { P, L, D, face, wall, pane, block, way, UP } = G, base = min(G.G(0, 0), G.G(L, 0), G.G(L, D)) - 0.6;
  for (const f of [w, e, wall([L, 0], [L, D], [1, 0]), wall([L, D], [0, D], [0, 1])]) { const street = f === w || f === e; pane(l, street ? YELLOW : PARTY, f, 0, f.l, base, TOP); if (street) { pane(l, WHITE, f, 0, f.l, base, 0.9, 0.08); pane(l, WHITE, f, 0, f.l, 5.8, 6.75, 0.1); G.molding(l, WHITE, f, 0, f.l, [[0, EAVE], [0.6, 12.4], [0.6, 12.62], [0, 12.7]], { slant0: 1 }); } }
  for (const [f, list] of [[w, BAYS], [e, SIDE]]) list.forEach((c, i) => { pane(l, WHITE, f, c - 1.1, c + 1.1, SLAB, 11.35, 0.14); pane(l, WOOD, f, c - 0.72, c + 0.72, SLAB + 1, 10.05, 0.2); pane(l, IRON, f, c - 1.3, c + 1.3, SLAB, SLAB + 1, 0.7); if (f === w && i === 4) { pane(l, DOORS, f, c - 1.17, c + 1.17, -0.3, 4.78, 0.2); return; } pane(l, WHITE, f, c - 1.1, c + 1.1, SILL, 5.8, 0.14); pane(l, WOOD2, f, c - 0.72, c + 0.72, SILL, 3.9, 0.2); });
  for (const e2 of [-1, 1]) pane(l, WHITE, w, DOOR + e2 * 2.5 - 0.68, DOOR + e2 * 2.5 + 0.68, base, 12, 0.16); pane(l, WHITE, w, 0, 0.72, base, 12, 0.15); pane(l, WHITE, e, 0, 0.72, base, 12, 0.15); pane(l, IRON, w, BAYS[3], BAYS[5], SLAB, SLAB + 1, 0.8);
  { const ring = [[-1.8, 12.7], [1.8, 12.7], [1.8, 13.7], [1.5, 14.6], [0.9, 15.5], [0, 15.95], [-0.9, 15.5], [-1.5, 14.6], [-1.8, 13.7]]; for (const [o, d] of [[0.1, w.out], [-0.75, w.back]]) for (let i = 1; i + 1 < ring.length; i++) face(l, WHITE, d, ...[ring[0], ring[i], ring[i + 1]].map(([x, h]) => w.at(DOOR + x, o, h))); for (let i = 2; i + 1 < ring.length; i++) { const [p, q] = [ring[i], ring[i + 1]], m = (p[0] + q[0]) / 2; face(l, WHITE, w.along.map((v, j) => v * m + (j === 1 ? 1 : 0)), w.at(DOOR + p[0], 0.1, p[1]), w.at(DOOR + q[0], 0.1, q[1]), w.at(DOOR + q[0], -0.75, q[1]), w.at(DOOR + p[0], -0.75, p[1])); } }
  face(l, ROOF, UP, P(0, 0, TOP - 0.1), P(L, 0, TOP - 0.1), P(L, D, TOP - 0.1), P(0, D, TOP - 0.1)); const at = (u, v, k = 0) => P(u, v, sheet(v) + k); face(l, SHEET, UP, at(R0, 6.9), at(R1, 6.9), at(R1, 23), at(R0, 23)); face(l, SHEET, UP, at(R0, 23), at(R1, 23), at(R1, 29.2), at(R0, 29.2)); face(l, SHEET2, UP, at(20.6, 12, 0.6), at(38, 12, 0.6), at(38, 20.4, 0.6), at(20.6, 20.4, 0.6)); face(l, "metal #6f6d69", way(0, -1), P(R0, 6.9, TOP - 0.1), P(R1, 6.9, TOP - 0.1), at(R1, 6.9), at(R0, 6.9)); face(l, WHITE, way(0, 1), P(R0, 29.2, TOP - 0.1), P(R1, 29.2, TOP - 0.1), at(R1, 29.2), at(R0, 29.2));
  for (const [a, b, c, d, h] of [[2.1, 7.7, 10.4, 21.9, 16.35], [2.1, 7.7, 21.9, 25.4, 17.3], [2.1, 7.7, 25.4, 30, 16.45], [49.8, 53.6, 10.2, 27.5, 15.9]]) block(l, WHITE, a, b, c, d, TOP - 0.1, h, { top: ROOF2 });
}

export function masin(K) {
  const s = K.shape(), light = K.shape(), G = tools(K), { L, D } = G, north = G.wall([0, 0], [L, 0], [0, -1]), east = G.wall([0, 0], [0, D], [-1, 0]);
  front(s, G, north, BAYS, { ground: (x) => G.G(x, -0.6), main: true }); front(s, G, east, SIDE, { ground: (x) => G.G(-0.6, x) }); entrance(s, G, north);
  { // The block on the parapet at the street corner.
    G.block(s, TRIM, -0.13, 0.72, -0.13, 0.72, 12.66, TOP + 0.06); G.block(s, STAIN, -0.2, 0.79, -0.2, 0.79, TOP + 0.06, TOP + 0.2, { skip: "D" }); G.box(s, TRIM, north, L - 0.5, L, -0.1, 0.12, 12.66, TOP + 0.1); G.box(s, TRIM, east, D - 0.5, D, -0.1, 0.12, 12.66, TOP + 0.1); }
  roofs(s, G); walks(s, G, K); far(light, G, north, east);
  // The map presses flat whatever is lower than the model's own spot, so that is the lowest corner of the sidewalk.
  const spots = [[-WALK, -WALK], [L, -WALK], [L, 0], [L, D], [-WALK, D]].map(([u, v]) => G.flat(u, v)).sort((a, b) => K.ground(...a) - K.ground(...b));
  return { s, light, at: spots[0] };
}
