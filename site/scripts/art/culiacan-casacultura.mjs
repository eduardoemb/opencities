// The Casa de la Cultura of the Universidad Autónoma de Sinaloa in Culiacán, at the corner of Avenida Teófilo Noris and Calle Ángel Flores, for culiacan.mjs: the low white house with its seven arches, window grilles, roofs and patio, and the sidewalk with its fenced garden.
// The corner, the street sides and the wings are from OpenStreetMap (ODbL). The rest was measured in photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) at https://www.sinaloa360.com/casa-la-cultura-uas/: one from the air over the corner, whose camera was worked out from that corner, the two streets and the wheelbases of five parked cars, and others from the rooms, which show the patio through its glass doors.
// The lettering on the front, posters, notice boards, paintings, altars, and the sculpture in the patio are left out. Keep them so.
const { PI, cos, sin, min, max, abs, hypot, floor, round: near } = Math;
/** The street corner, the north end of the front on the map, and the west end of the side on Ángel Flores. */
const SE = [24.8087564, -107.402105], NE = [24.8090502, -107.4021505], SW = [24.808663, -107.4025097];
// Meters run north along the front (u) and west into the block (v). Heights are above the sidewalk at the entrance.
const L = 27.9, FLOOR = 0.78, SPRING = 3.05, LOW = 5.1, HIGH = 5.5, ROOF = 5.55, TOP = 6.55, DEEP = 0.45, BACK = 3.85;
/** Middles and half widths of the seven openings, from south to north. The wide one is the entrance. */
const ARCHES = [[6.26, 1.03, 1.17], [8.68, 1.03, 1.17], [11.1, 1.03, 1.17], [14.11, 1.62, 1.35], [17.12, 1.03, 1.17], [19.54, 1.03, 1.17], [21.96, 1.03, 1.17]], ENTRY = 14.11, A0 = 5.05, A1 = 23.17;
const PATIO = [9.8, 22, 17.4, 33.5], DEPTH = 43.6, YARD = 0.55;
const WHITE = "paint #f3f0e8", TRIM = "paint #fbf9f2", CREAM = "paint #efe9dc", SHADE = "paint #e3e0d8", STAIN = "stone #655b53", PINK = "stone #c9a08c", PINK2 = "stone #b98d79", RIB = "stone #8f806c", RIB2 = "stone #6f6252", RED = "stone #a2483c", RED2 = "stone #7a322b", WOOD = "wood #5b2a20", WOOD2 = "wood #7a3b27", DOOR = "wood #8d4b2b", DARK = "dull #2b2523", IRON = "metal #2a2b30", TILE = "paint #2f3a4c", TILE2 = "paint #e6e2d2", PANE = "glass #56646b", PALE = "paint #dfe4e4";
const SLAB = "concrete #b3b3b0", SLAB2 = "concrete #a3a4a2", ASPHALT = "asphalt #64666a", CURB = "concrete #b7b1a4", WALKWAY = "concrete #b0aaa0", SOIL = "dull #a98f69", PAVER = "stone #a9a6a0", FENCE = "metal #f1f1ec", UNIT = "metal #cfcfc8", GRATE = "dull #5b5a57", DUCT = "metal #dcdad2", GLOW = "lamp #ffe2ae", BARK = "dull #8a7a66", LAWN = "lawn #6d8a48";

function tools(K) {
  const O = K.xy(SE), N1 = K.xy(NE), S1 = K.xy(SW), l = K.len(O, N1), U = [(N1[0] - O[0]) / l, (N1[1] - O[1]) / l], V = [-U[1], U[0]];
  const flat = (u, v) => [O[0] + U[0] * u + V[0] * v, O[1] + U[1] * u + V[1] * v], Z = K.ground(...flat(ENTRY, -1)), P = (u, v, h) => { const [x, y] = flat(u, v); return [x, Z + h, -y]; }, way = (u, v, h = 0) => [U[0] * u + V[0] * v, h, -(U[1] * u + V[1] * v)], G = (u, v) => K.ground(...flat(u, v)) - Z;
  const uv = ([x, y]) => [(x - O[0]) * U[0] + (y - O[1]) * U[1], (x - O[0]) * V[0] + (y - O[1]) * V[1]], corner = uv(S1), side = hypot(...corner), UP = [0, 1, 0], DOWN = [0, -1, 0];
  /** A flat piece in either order, turned to look along `d`. */
  const face = (t, m, d, ...q) => { let n = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])); if (hypot(...n) < 1e-9) n = K.cross(K.sub(q[2], q[0]), K.sub(q.at(-1), q[0])); const r = n[0] * d[0] + n[1] * d[1] + n[2] * d[2] >= 0 ? q : [...q].reverse(); if (r.length === 3) t.tri(m, ...r); else t.quad(m, ...r); };
  /** A wall from a to b that looks along `out`. at(x, o, h) is x meters along it, o meters out of it and h up. */
  const wall = (a, b, out) => { const n = hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / n, (b[1] - a[1]) / n], uvOf = (x, o) => [a[0] + d[0] * x + out[0] * o, a[1] + d[1] * x + out[1] * o]; return { l: n, uv: uvOf, at: (x, o, h) => P(...uvOf(x, o), h), g: (x, o = 0.3) => G(...uvOf(x, o)), out: way(...out), along: way(...d), back: way(-out[0], -out[1]), left: way(-d[0], -d[1]) }; };
  /** A piece of wall. Large ones are cut into smaller ones, because shade is kept only at corners. */
  const pane = (t, m, w, x0, x1, h0, h1, o = 0, d = w.out, most = 2.6) => { if (x1 - x0 < 1e-4 || h1 - h0 < 1e-4) return; const n = max(1, Math.ceil((x1 - x0) / most)), k = max(1, Math.ceil((h1 - h0) / most)); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const [a, b] = [i, i + 1].map((q) => x0 + ((x1 - x0) * q) / n), [c, e] = [j, j + 1].map((q) => h0 + ((h1 - h0) * q) / k); face(t, m, d, w.at(a, o, c), w.at(b, o, c), w.at(b, o, e), w.at(a, o, e)); } };
  /** A block on a wall without its back. `skip` leaves out more: l, r, u (top), d (bottom), f (front). */
  const box = (t, m, w, x0, x1, o0, o1, h0, h1, skip = "", top = m) => {
    const q = (a, b, c) => w.at(a ? x1 : x0, b ? o1 : o0, c ? h1 : h0), put = (k, mm, d, ...c) => { if (!skip.includes(k)) face(t, mm, d, ...c.map((v) => q(...v))); };
    if (!skip.includes("f")) pane(t, m, w, x0, x1, h0, h1, o1); put("l", m, w.left, [0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]); put("r", m, w.along, [1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]); put("u", top, UP, [0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]); put("d", m, DOWN, [0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]);
  };
  /** A molding along a wall: [out, up, material] points from the wall around to the wall. Each end is cut straight, or on the slant of a corner. */
  const molding = (t, m, w, x0, x1, profile, { slant0 = 0, slant1 = 0 } = {}) => {
    for (let k = 0; k + 1 < profile.length; k++) { const [p, q] = [profile[k], profile[k + 1]], dh = q[1] - p[1], dd = q[0] - p[0], d = [w.out[0] * dh, -dd, w.out[2] * dh]; face(t, q[2] ?? m, d, w.at(x0 - slant0 * p[0], p[0], p[1]), w.at(x1 + slant1 * p[0], p[0], p[1]), w.at(x1 + slant1 * q[0], q[0], q[1]), w.at(x0 - slant0 * q[0], q[0], q[1])); }
    for (const [x, d, s] of [[x0, w.left, slant0], [x1, w.along, slant1]]) if (!s) for (let k = 1; k + 1 < profile.length; k++) face(t, m, d, w.at(x, ...profile[0].slice(0, 2)), w.at(x, ...profile[k].slice(0, 2)), w.at(x, ...profile[k + 1].slice(0, 2)));
  };
  /** A free block with its sides along u and v. */
  const block = (t, m, u0, u1, v0, v1, h0, h1, { top = m, base = false } = {}) => { const q = (a, b, h) => P(a ? u1 : u0, b ? v1 : v0, h); face(t, m, way(0, -1), q(0, 0, h0), q(1, 0, h0), q(1, 0, h1), q(0, 0, h1)); face(t, m, way(0, 1), q(0, 1, h0), q(1, 1, h0), q(1, 1, h1), q(0, 1, h1)); face(t, m, way(-1, 0), q(0, 0, h0), q(0, 1, h0), q(0, 1, h1), q(0, 0, h1)); face(t, m, way(1, 0), q(1, 0, h0), q(1, 1, h0), q(1, 1, h1), q(1, 0, h1)); face(t, top, UP, q(0, 0, h1), q(1, 0, h1), q(1, 1, h1), q(0, 1, h1)); if (base) face(t, m, DOWN, q(0, 0, h0), q(1, 0, h0), q(1, 1, h0), q(0, 1, h0)); };
  /** A level floor with four corners, in small pieces. */
  const deck = (t, m, q, h, size = 3.2, d = UP) => { const mid = (i, j) => { const a = q[0].map((v, k) => v + (q[1][k] - v) * i), b = q[3].map((v, k) => v + (q[2][k] - v) * i); return P(...a.map((v, k) => v + (b[k] - v) * j), h); }, n = max(1, near(K.len(q[0], q[1]) / size)), k = max(1, near(K.len(q[0], q[3]) / size)); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) face(t, m, d, mid(i / n, j / k), mid((i + 1) / n, j / k), mid((i + 1) / n, (j + 1) / k), mid(i / n, (j + 1) / k)); };
  /** A thin rod: three sides are enough. */
  const rod = (t, m, a, b, r, n = 3, r2 = r) => { const d = K.sub(b, a), len = hypot(...d) || 1, e = d.map((x) => x / len), s = K.cross(e, abs(e[1]) > 0.9 ? [1, 0, 0] : UP), sl = hypot(...s), x = s.map((k) => k / sl), y = K.cross(e, x), ring = (p, q) => Array.from({ length: n }, (_, i) => { const g = (i / n) * 2 * PI + 0.5; return p.map((k, j) => k + q * (x[j] * cos(g) + y[j] * sin(g))); }), A = ring(a, r), B = ring(b, r2); for (let i = 0; i < n; i++) { const j = (i + 1) % n; t.quad(m, A[i], A[j], B[j], B[i]); } };
  const lathe = (t, m, u, v, rows, n = 8, o) => t.skin(m, rows.map(([r, h]) => { const [x, y] = flat(u, v); return Array.from({ length: n }, (_, i) => { const a = ((i + 0.5) / n) * 2 * PI; return [x + r * cos(a), Z + h, -(y + r * sin(a))]; }); }), o);
  return { O, Z, P, G, flat, way, face, wall, pane, box, molding, block, deck, rod, lathe, uv, UP, DOWN, corner, side, pave: (t, m, ring, h) => K.pave(t, ring.map((p) => flat(...p)), m, h) };
}
/** An opening's round top, from the left foot over to the right foot. */
const bow = (c, half, rise, n = 12, spring = SPRING, more = 0) => Array.from({ length: n + 1 }, (_, i) => { const a = PI - (PI * i) / n; return [c + (half + more) * cos(a), spring + (rise + more) * sin(a)]; });
const hash = (a, b = 0) => { const x = sin(a * 127.1 + b * 311.7) * 43758.5453; return x - floor(x); };
/** The cornice, with roof tiles stained dark along its top. */
const CORNICE = (h) => [[0.02, h - 0.12], [0.08, h - 0.1], [0.08, h], [0.16, h + 0.06], [0.2, h + 0.18], [0.3, h + 0.24], [0.36, h + 0.36], [0.36, h + 0.42], [0.2, h + 0.49, STAIN], [0.02, h + 0.56]];
const HOOD = (h, o) => [[0.05, h - 0.3], [0.12, h - 0.28], [0.16, h - 0.17], [o - 0.05, h - 0.13], [o, h - 0.1], [o, h], [0.02, h + 0.1, STAIN]];

/** A wall with openings through it: [from, to, sill, top], in order. */
function holed(t, m, G, w, x0, x1, h0, h1, holes, most = 1.3) { const pane = (a, b, c, d) => G.pane(t, m, w, a, b, c, d, 0, w.out, most); let x = x0; for (const [a, b, c, d] of holes) { pane(x, a, h0, h1); if (c > h0) pane(a, b, h0, c); pane(a, b, d, h1); x = b; } pane(x, x1, h0, h1); }
/** The sides, top and sill of an opening. */
function reveal(s, m, G, w, a, b, c, d, deep, o = 0) { for (const [x, k] of [[a, w.along], [b, w.left]]) G.face(s, m, k, w.at(x, o, c), w.at(x, -deep, c), w.at(x, -deep, d), w.at(x, o, d)); G.face(s, m, G.DOWN, w.at(a, o, d), w.at(b, o, d), w.at(b, -deep, d), w.at(a, -deep, d)); G.face(s, m, G.UP, w.at(a, o, c), w.at(b, o, c), w.at(b, -deep, c), w.at(a, -deep, c)); }
/** Two tall wooden leaves with raised panels. */
function leaves(s, G, w, a, b, h0, h1, o, m = WOOD, m2 = WOOD2) { G.pane(s, m, w, a, b, h0, h1, o); const mid = (a + b) / 2; for (const [x0, x1] of [[a + 0.07, mid - 0.05], [mid + 0.05, b - 0.07]]) { const n = max(2, near((h1 - h0) / 0.62)), d = (h1 - h0 - 0.08) / n; for (let k = 0; k < n; k++) G.box(s, m2, w, x0, x1, o, o + 0.035, h0 + 0.08 + d * k, h0 + d * (k + 1), "d"); } G.box(s, DARK, w, mid - 0.012, mid + 0.012, o, o + 0.01, h0, h1, "lrud"); }

const way0 = (w, p, q) => { const [a, b] = [q[1] - p[1], q[0] - p[0]]; return [w.out[0] * b - w.along[0] * a, 0, w.out[2] * b - w.along[2] * a]; };
/** The front windows on Noris: glazed tiles around them, a hood, and a curved stone sill. */
function fancy(s, G, w, c) {
  const { pane, box, molding, face, rod } = G, H = 0.55, T = 0.23, R = H + T, h0 = FLOOR + 0.02, h1 = 3.5, F = 0.09;
  reveal(s, WHITE, G, w, c - H, c + H, h0, h1, 0.42, F); leaves(s, G, w, c - H, c + H, h0, h1, -0.42);
  for (const e of [-1, 1]) box(s, TRIM, w, c + (e < 0 ? -R - 0.07 : R), c + (e < 0 ? -R : R + 0.07), 0, F + 0.02, h0, h1 + T, "d");
  // The frame, with its square tiles in two tones.
  for (const [a, b, p, q] of [[c - R, c - H, h0, h1 + T], [c + H, c + R, h0, h1 + T], [c - H, c + H, h1, h1 + T]]) box(s, TILE2, w, a, b, 0, F, p, q, "d");
  const tile = (x, h) => { box(s, TILE, w, x - 0.072, x + 0.072, F, F + 0.006, h - 0.082, h + 0.082, "lrud"); pane(s, TILE2, w, x - 0.032, x + 0.032, h - 0.036, h + 0.036, F + 0.01); };
  for (const e of [-1, 1]) for (let k = 0; k < 14; k++) tile(c + e * (H + T / 2), h0 + 0.13 + k * 0.213); for (let k = -2; k <= 2; k++) tile(c + k * 0.21, h1 + T / 2);
  molding(s, TRIM, w, c - R - 0.06, c + R + 0.06, HOOD(4.02, 0.5));
  // The iron grille: slim rods with three pale crossbars.
  for (let k = 0; k <= 7; k++) { const x = c - H + 0.04 + ((2 * H - 0.08) * k) / 7; rod(s, IRON, w.at(x, 0.05, h0), w.at(x, 0.05, h1), 0.011); } for (const h of [h0 + 0.62, h0 + 1.32, h0 + 2.02]) rod(s, FENCE, w.at(c - H, 0.06, h), w.at(c + H, 0.06, h), 0.02);
  // The curved sill on its bracket.
  const n = 10, curve = (r, o) => Array.from({ length: n + 1 }, (_, i) => { const x = -1 + (2 * i) / n; return [c + x * r, o * (1 - 0.72 * x ** 4) * (abs(x) === 1 ? 0.45 : 1)]; });
  const rows = [[0.55, 0.12, 0.3], [0.78, 0.3, 0.5], [0.92, 0.46, 0.6], [0.96, 0.5, 0.64], [0.96, 0.5, 0.8]].map(([r, o, h]) => [curve(r, o), h]);
  for (let k = 0; k + 1 < rows.length; k++) for (let i = 0; i < n; i++) { const [[p, a], [q, b]] = [rows[k], rows[k + 1]], d = [w.out[0], k < 3 ? -0.9 : 0, w.out[2]]; face(s, k > 1 ? PINK : PINK2, d, w.at(...p[i], a), w.at(...p[i + 1], a), w.at(...q[i + 1], b), w.at(...q[i], b)); }
  const [top] = rows.at(-1); for (let i = 0; i < n; i++) face(s, PINK, G.UP, w.at(top[i][0], 0, 0.8), w.at(...top[i], 0.8), w.at(...top[i + 1], 0.8), w.at(top[i + 1][0], 0, 0.8)); for (const [i, d] of [[0, w.left], [n, w.along]]) face(s, PINK, d, w.at(top[i][0], 0, 0.5), w.at(...top[i], 0.62), w.at(...top[i], 0.8), w.at(top[i][0], 0, 0.8));
// A low row of the same tiles stands along the sill's edge.
  const edge = curve(0.92, 0.45); for (let i = 0; i < n; i++) { const [p, q] = [edge[i], edge[i + 1]], at = (k, h, o = 0) => w.at(p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k + o, h), up = way0(w, p, q); face(s, TILE2, up, at(0, 0.8), at(1, 0.8), at(1, 0.96), at(0, 0.96)); face(s, TILE2, up.map((v) => -v), at(0, 0.8, -0.04), at(1, 0.8, -0.04), at(1, 0.96, -0.04), at(0, 0.96, -0.04)); face(s, TILE2, G.UP, at(0, 0.96), at(1, 0.96), at(1, 0.96, -0.04), at(0, 0.96, -0.04)); face(s, TILE, up, at(0.2, 0.825, 0.006), at(0.8, 0.825, 0.006), at(0.8, 0.935, 0.006), at(0.2, 0.935, 0.006)); }
}
/** The tall windows on Ángel Flores, each in an iron cage with a crest of scrolls. */
function caged(s, G, w, c, half = 0.72, h0 = 0.72, h1 = 3.38) {
  const { rod, box, molding } = G, o = 0.24, R = half + 0.12, q = (x, h, k = o) => w.at(c + x, k, h);
  reveal(s, WHITE, G, w, c - half, c + half, h0, h1, 0.34); leaves(s, G, w, c - half, c + half, h0, h1, -0.34, "wood #6a4038", "wood #855349"); for (const [a, b, p, r] of [[-R - 0.1, -half, h0, 3.72], [half, R + 0.1, h0, 3.72], [-half, half, h1, 3.72]]) box(s, TRIM, w, c + a, c + b, 0, 0.05, p, r, "d");
  molding(s, TRIM, w, c - R - 0.18, c + R + 0.18, HOOD(4.02, 0.4)); box(s, TRIM, w, c - R - 0.12, c + R + 0.12, 0, 0.16, h0 - 0.22, h0 - 0.08, "", STAIN);
  for (let i = 0; i <= 9; i++) rod(s, IRON, q(-R + (2 * R * i) / 9, h0 - 0.04), q(-R + (2 * R * i) / 9, h1 - 0.02), 0.012); for (const h of [h0 - 0.04, h0 + 0.27, h0 + 0.85, h0 + 1.45, h0 + 2.05, h1 - 0.02]) { rod(s, IRON, q(-R, h), q(R, h), 0.019); for (const e of [-R, R]) rod(s, IRON, q(e, h, 0.02), q(e, h), 0.016); }
  // Small loops at the foot, and the crest.
  for (let i = 0; i < 9; i++) { const a = -R + (2 * R * i) / 9, b = a + (2 * R) / 9, m = (a + b) / 2; rod(s, IRON, q(a, h0 - 0.02), q(m, h0 + 0.25), 0.01); rod(s, IRON, q(m, h0 + 0.25), q(b, h0 - 0.02), 0.01); }
  for (const e of [-1, 1]) { const p = [[0.05, 0], [0.05, 0.2], [0.13, 0.3], [0.25, 0.27], [0.29, 0.16], [0.22, 0.1], [0.42, 0.03], [0.47, 0.17], [0.57, 0.2], [0.62, 0.1], [0.72, 0]]; for (let k = 0; k + 1 < p.length; k++) rod(s, IRON, q(e * p[k][0], h1 + p[k][1]), q(e * p[k + 1][0], h1 + p[k + 1][1]), 0.012); rod(s, IRON, q(e * R, h1), q(e * R, h1 + 0.2), 0.016); }
}

/** One belly-shaped iron rail between two columns. */
function belly(s, G, a, b) {
  const { rod } = G, h = FLOOR, w = G.wall([0, 0], [L, 0], [0, -1]), rows = [[0.02, 0.06], [-0.03, 0.16], [0.12, 0.34], [0.13, 0.5], [0.02, 0.72], [0, 0.86]], n = 19, at = (x, k) => { const e = min(x - a, b - x), r = min(1, e / 0.26), f = Math.sqrt(1 - (1 - r) ** 2); return w.at(x, -0.1 + (rows[k][0] + 0.1) * f, h + rows[k][1]); };
  for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; for (let k = 0; k + 1 < rows.length; k++) rod(s, IRON, at(x, k), at(x, k + 1), 0.017); }
  for (const k of [0, 2, 3, 4, 5]) for (let i = 0; i < 12; i++) rod(s, IRON, at(a + ((b - a) * i) / 12, k), at(a + ((b - a) * (i + 1)) / 12, k), k === 5 ? 0.03 : 0.018);
  // A row of crossed rods between the upper two bars, and one at the foot.
  for (let i = 0; i < n; i++) { const x = a + ((b - a) * i) / n, y = a + ((b - a) * (i + 1)) / n; rod(s, IRON, at(x, 4), at(y, 5), 0.011); rod(s, IRON, at(y, 4), at(x, 5), 0.011); rod(s, IRON, at(x, 2), at(y, 3), 0.013); rod(s, IRON, at(y, 2), at(x, 3), 0.013); }
}

/** The arcade: seven round arches on slim columns of pink stone, its red floor, the doors behind, and the steps in the wide arch. */
function arcade(s, G) {
  const { pane, box, face, wall, deck, lathe, block, UP, DOWN } = G, f = wall([0, 0], [L, 0], [0, -1]), i = wall([0, DEEP], [L, DEEP], [0, 1]), b = wall([0, BACK], [L, BACK], [0, -1]), CEIL = 4.95;
  for (const [c, half, rise] of ARCHES) {
    const p = bow(c, half, rise);
    for (let k = 0; k + 1 < p.length; k++) {
      const [x0, y0] = p[k], [x1, y1] = p[k + 1]; face(s, WHITE, f.out, f.at(x0, 0, y0), f.at(x1, 0, y1), f.at(x1, 0, LOW), f.at(x0, 0, LOW)); face(s, WHITE, i.out, i.at(x0, 0, y0), i.at(x1, 0, y1), i.at(x1, 0, CEIL), i.at(x0, 0, CEIL));
      face(s, TRIM, [f.along[0] * (c - (x0 + x1) / 2), SPRING - 0.6 - (y0 + y1) / 2, f.along[2] * (c - (x0 + x1) / 2)], f.at(x0, 0, y0), f.at(x1, 0, y1), i.at(x1, 0, y1), i.at(x0, 0, y0));
    }
    // Two raised bands follow each arch.
    for (const [r0, r1, o] of [[0.02, 0.13, 0.035], [0.21, 0.3, 0.07]]) { const q0 = bow(c, half, rise, 12, SPRING, r0), q1 = bow(c, half, rise, 12, SPRING, r1); for (let k = 0; k < 12; k++) { if (r1 > 0.2 && (abs(q1[k][0] - c) > half + 0.17 || abs(q1[k + 1][0] - c) > half + 0.17)) continue; face(s, TRIM, f.out, f.at(q0[k][0], o, q0[k][1]), f.at(q0[k + 1][0], o, q0[k + 1][1]), f.at(q1[k + 1][0], o, q1[k + 1][1]), f.at(q1[k][0], o, q1[k][1])); face(s, TRIM, UP, f.at(q1[k][0], 0, q1[k][1]), f.at(q1[k + 1][0], 0, q1[k + 1][1]), f.at(q1[k + 1][0], o, q1[k + 1][1]), f.at(q1[k][0], o, q1[k][1])); face(s, SHADE, DOWN, f.at(q0[k][0], 0, q0[k][1]), f.at(q0[k + 1][0], 0, q0[k + 1][1]), f.at(q0[k + 1][0], o, q0[k + 1][1]), f.at(q0[k][0], o, q0[k][1])); } }
  }
  // The bits of wall over each column, and the columns.
  const feet = ARCHES.slice(1).map(([c, half], k) => [ARCHES[k][0] + ARCHES[k][1], c - half]);
  for (const [a, e] of [[A0, ARCHES[0][0] - ARCHES[0][1]], ...feet, [ARCHES[6][0] + ARCHES[6][1], A1]]) { pane(s, WHITE, f, a, e, SPRING, LOW); pane(s, WHITE, i, a, e, SPRING, CEIL, 0, i.out); }
  for (const [a, e] of feet) {
    const u = (a + e) / 2, v = DEEP / 2; block(s, PINK, u - 0.2, u + 0.2, v - 0.2, v + 0.2, FLOOR, FLOOR + 0.3); block(s, PINK2, u - 0.17, u + 0.17, v - 0.17, v + 0.17, FLOOR + 0.3, FLOOR + 0.36);
    lathe(s, PINK, u, v, [[0.165, FLOOR + 0.36], [0.165, FLOOR + 0.42], [0.135, FLOOR + 0.47], [0.13, FLOOR + 1.2], [0.115, SPRING - 0.32], [0.14, SPRING - 0.3], [0.14, SPRING - 0.25], [0.12, SPRING - 0.23], [0.17, SPRING - 0.12], [0.19, SPRING - 0.1]], 12); block(s, PINK, u - 0.21, u + 0.21, v - 0.24, v + 0.24, SPRING - 0.1, SPRING, { base: true });
  }
  // The end walls, the back wall with its doors, the ceiling and the floor.
  for (const [u, d] of [[A0, 1], [A1, -1]]) { const e = wall([u, DEEP * 0], [u, BACK], [d, 0]); pane(s, CREAM, e, 0, BACK, FLOOR + 0.2, CEIL); box(s, RED2, e, 0.02, BACK, 0, 0.03, FLOOR, FLOOR + 0.2, "d"); box(s, PINK, f, d > 0 ? u : u - 0.09, d > 0 ? u + 0.09 : u, -DEEP, 0.03, FLOOR, FLOOR + 0.42, "d"); }
  const doors = [[8.7, 11.75, FLOOR + 0.72, 3.45], [ENTRY - 0.98, ENTRY + 0.98, FLOOR, 3.72], [16.95, 18.45, FLOOR, 3.5], [20.35, 21.85, FLOOR, 3.5]];
  holed(s, CREAM, G, b, A0, A1, FLOOR, CEIL, doors, 0.7); for (const [a, e, c, d] of doors) reveal(s, WHITE, G, b, a, e, c, d, 0.35); { let x = A0; for (const [a, e] of [[ENTRY - 1.22, ENTRY + 1.22], [16.85, 18.55], [20.25, 21.95], [A1, A1]]) { box(s, RED2, b, x, a, 0, 0.03, FLOOR, FLOOR + 0.2, "d"); x = e; } }
  // A wide window with dark shutters, the main door in its frame of tiles, a glass door, and one more of dark wood.
  leaves(s, G, b, 8.7, 10.2, FLOOR + 0.72, 3.45, -0.3); leaves(s, G, b, 10.25, 11.75, FLOOR + 0.72, 3.45, -0.3); box(s, WOOD2, b, 10.16, 10.29, -0.32, -0.24, FLOOR + 0.72, 3.45, "ud"); box(s, TRIM, b, 8.62, 11.83, 0, 0.1, FLOOR + 0.62, FLOOR + 0.72);
  leaves(s, G, b, ENTRY - 0.98, ENTRY + 0.98, FLOOR, 3.2, -0.32, DOOR, "wood #a05a35"); box(s, DOOR, b, ENTRY - 0.98, ENTRY + 0.98, -0.32, -0.25, 3.2, 3.72, "lru"); for (const [a, e, c, d] of [[-1.22, -0.98, FLOOR, 3.96], [0.98, 1.22, FLOOR, 3.96], [-0.98, 0.98, 3.72, 3.96]]) box(s, TILE2, b, ENTRY + a, ENTRY + e, 0, 0.05, c, d, "d");
  const tile = (x, h) => { pane(s, TILE, b, x - 0.075, x + 0.075, h - 0.085, h + 0.085, 0.056); pane(s, TILE2, b, x - 0.034, x + 0.034, h - 0.038, h + 0.038, 0.06); }; for (const e of [-1, 1]) for (let k = 0; k < 15; k++) tile(ENTRY + e * 1.1, FLOOR + 0.14 + k * 0.208); for (let k = -4; k <= 4; k++) tile(ENTRY + k * 0.215, 3.84);
  pane(s, PANE, b, 16.95, 18.45, FLOOR, 3.5, -0.3); for (const x of [17, 17.7, 18.4]) box(s, PALE, b, x - 0.05, x + 0.05, -0.3, -0.24, FLOOR, 3.5, "ud"); for (const h of [FLOOR + 0.05, FLOOR + 0.8, FLOOR + 1.45, FLOOR + 2.1, 3.45]) box(s, PALE, b, 16.95, 18.45, -0.3, -0.25, h - 0.035, h + 0.035, "lr"); leaves(s, G, b, 20.35, 21.85, FLOOR, 3.5, -0.3);
  deck(s, "paint #e9e4da", [[A0, DEEP], [A1, DEEP], [A1, BACK], [A0, BACK]], CEIL, 2, DOWN);
  const n = 11; for (let k = 0; k < n; k++) { const x0 = A0 + ((A1 - A0) * k) / n, x1 = A0 + ((A1 - A0) * (k + 1)) / n; for (const [v0, v1] of [[0.9, 1.9], [1.9, 2.9], [2.9, BACK]]) deck(s, RED, [[x0, v0], [x1, v0], [x1, v1], [x0, v1]], FLOOR, 9); }
  // The floor's front edge, open where the steps rise.
  const s0 = ENTRY - 1.5, s1 = ENTRY + 1.5; for (const [a, e] of [[A0, s0], [s1, A1]]) deck(s, RED, [[a, 0.02], [e, 0.02], [e, 0.9], [a, 0.9]], FLOOR, 1.8); deck(s, RED, [[A0, 0.86], [s0, 0.86], [s0, 0.94], [A0, 0.94]], FLOOR - 0.006, 9); deck(s, RED, [[s1, 0.86], [A1, 0.86], [A1, 0.94], [s1, 0.94]], FLOOR - 0.006, 9);
  for (const [x, d] of [[s0, 1], [s1, -1]]) { const c = wall([x, -0.06], [x, 0.9], [d, 0]); pane(s, PINK2, c, 0, 0.96, -0.4, FLOOR); }
  for (let k = 0; k < 4; k++) { const h = (FLOOR * (k + 1)) / 4, v = -0.06 + k * 0.32, w = wall([s0, v], [s1, v], [0, -1]); if (k < 3) face(s, PINK2, UP, w.at(0, 0, h), w.at(3, 0, h), w.at(3, -0.32, h), w.at(0, -0.32, h)); pane(s, RIB, w, 0, 3, k ? h - FLOOR / 4 : -0.4, h); box(s, PINK, w, 0, 3, 0, 0.035, h - 0.05, h, "lr"); }
  for (const [k, [c, half]] of ARCHES.entries()) if (k !== 3) belly(s, G, c - half - 0.03, c + half + 0.03);
}

/** The ribbed stone base with its pink cap, following the sidewalk. */
function base(s, G, w, spans, { white = false } = {}) {
  const { box, pane, molding } = G;
  for (const [a, b] of spans) {
    const n = max(1, near((b - a) / 2.4)); for (let j = 0; j < n; j++) { const x0 = a + ((b - a) * j) / n, x1 = a + ((b - a) * (j + 1)) / n, g = min(w.g(x0), w.g(x1)) - 0.3; pane(s, white ? WHITE : RIB, w, x0, x1, g, 0.62, 0.05); if (white) continue; box(s, RIB2, w, x0, x1, 0.05, 0.12, g, min(w.g(x0), w.g(x1)) + 0.09, "lrd"); for (let x = x0 + 0.12; x < x1 - 0.05; x += 0.24) box(s, RIB2, w, x - 0.02, x + 0.02, 0.05, 0.056, max(w.g(x), g) + 0.09, 0.61, "lrud"); }
    if (!white) molding(s, PINK, w, a, b, [[0.05, 0.6], [0.1, 0.62], [0.12, 0.68], [0.12, 0.74], [0.08, FLOOR], [-0.05, FLOOR]]);
  }
}
/** The parapet over a street front: a plain band behind the cornice, with a stained coping. */
function parapet(s, G, w, x0, x1, h, { slant0 = 0, slant1 = 0, posts = false } = {}) {
  G.pane(s, WHITE, w, x0, x1, h, TOP - 0.1, 0.02); G.molding(s, TRIM, w, x0, x1, [[0.02, TOP - 0.1], [0.07, TOP - 0.08], [0.07, TOP], [-0.3, TOP, "concrete #b9b1a3"]], { slant0, slant1 }); G.pane(s, SHADE, w, x0 + 0.3, x1 - 0.3, ROOF, TOP, -0.3, w.back);
  if (posts) for (let x = x0 + 3; x < x1 - 1; x += 4.1) G.box(s, TRIM, { ...w, out: w.back, at: (a, o, k) => w.at(a, -o, k) }, x - 0.17, x + 0.17, 0.3, 0.46, ROOF, TOP - 0.1);
}

function walls(s, G) {
  const { pane, box, molding, wall, corner, side, rod } = G, f = wall([0, 0], [L, 0], [0, -1]), x = wall([0, 0], corner, [-corner[1] / side, corner[0] / side]), n = wall([L, 0], [L, DEPTH], [1, 0]);
  // The front: two plain ends with a window each, and the lower cornice over the arches.
  for (const [a, b, c] of [[0, A0, 2.55], [A1, L, 25.45]]) { holed(s, WHITE, G, f, a, b, 0.62, HIGH, [[c - 0.55, c + 0.55, FLOOR + 0.02, 3.5]]); fancy(s, G, f, c); } pane(s, WHITE, f, A0, A1, LOW, LOW + 0.5); arcade(s, G);
  base(s, G, f, [[0.62, ENTRY - 1.5], [ENTRY + 1.5, L - 0.62]]); for (const [a, b] of [[0, 0.62], [L - 0.62, L]]) { box(s, TRIM, f, a, b, 0, 0.12, f.g(a) - 0.4, 0.7, "d"); box(s, PINK, f, a - 0.02, b + 0.02, 0, 0.14, 0.62, 0.72); box(s, WHITE, f, a, b, 0, 0.07, 0.72, HIGH, "ud"); box(s, TRIM, f, a, b, 0, 0.13, 1.15, 1.23); } for (const a of [A0 - 0.16, A1 - 0.02]) box(s, WHITE, f, a, a + 0.18, 0, 0.035, FLOOR, HIGH, "ud");
  const CUT = [5.2, 22.7]; molding(s, TRIM, f, 0, CUT[0], CORNICE(HIGH), { slant0: 1 }); molding(s, TRIM, f, ...CUT, CORNICE(LOW)); molding(s, TRIM, f, CUT[1], L, CORNICE(HIGH), { slant1: 1 }); parapet(s, G, f, 0, L, HIGH + 0.4, { slant0: 1, slant1: 1 }); pane(s, WHITE, f, CUT[0], CUT[1], LOW + 0.5, HIGH + 0.42, 0.02);
  // Ángel Flores: tall windows, one high opening, and the farther ones that the trees half hide. The last is a door.
  const WIN = [3, 10, 16.7, 22.4, 28.4, 32.4, 36.2], high = [11.75, 13.65, 2.05, 2.95], END = 40.3, holes = [...WIN.map((c) => [c - 0.72, c + 0.72, 0.72, 3.38]), high, [END - 0.7, END + 0.7, x.g(END) + 0.1, 3.1]].sort((a, b) => a[0] - b[0]);
  { const many = 14, low = min(...Array.from({ length: many + 1 }, (_, k) => x.g((side * k) / many))) - 0.4; holed(s, WHITE, G, x, 0, side, low, HIGH, holes); } for (const c of WIN) caged(s, G, x, c); reveal(s, WHITE, G, x, ...high, 0.3); pane(s, DARK, x, ...high, -0.3); for (let k = 0; k < 4; k++) box(s, PALE, x, high[0], high[1], -0.28, -0.2, high[2] + 0.08 + k * 0.23, high[2] + 0.14 + k * 0.23, "lr"); molding(s, TRIM, x, 11.4, 14, HOOD(3.95, 0.36));
  { const h = x.g(END) + 0.1; reveal(s, WHITE, G, x, END - 0.7, END + 0.7, h, 3.1, 0.35); leaves(s, G, x, END - 0.7, END + 0.7, h, 3.1, -0.35); molding(s, TRIM, x, END - 1.1, END + 1.1, HOOD(3.95, 0.36)); }
  box(s, WHITE, x, 0, 0.5, 0, 0.05, x.g(0) - 0.4, HIGH, "ud"); molding(s, TRIM, x, 0, side, CORNICE(HIGH), { slant0: 1 }); parapet(s, G, x, 0, side, HIGH + 0.4, { slant0: 1 });
  for (const c of [6.5, 25.6]) rod(s, "paint #dbe6ea", x.at(c, 0.06, x.g(c)), x.at(c, 0.06, 4.6), 0.05, 5);
  // The north and west sides, which no photo shows, are left plain.
  pane(s, WHITE, n, 0, DEPTH, -1.8, HIGH, 0, n.out, 3.4); molding(s, TRIM, n, 0, DEPTH, CORNICE(HIGH), { slant0: 1 }); parapet(s, G, n, 0, DEPTH, HIGH + 0.4, { slant0: 1, posts: true });
  { const d = [L - corner[0], DEPTH - corner[1]], l = hypot(...d), o = [-d[1] / l, d[0] / l], q = wall(corner, [L, DEPTH], o); pane(s, WHITE, q, 0, l, -1.8, TOP, 0, q.out, 3.4); pane(s, SHADE, q, 0.3, l - 0.3, ROOF, TOP, -0.25, q.back, 3.4); molding(s, TRIM, q, 0, l, [[0, TOP], [-0.25, TOP]]); }
}

/** The patio behind the hall: arches with wooden louvers over glass, paving, a curved lawn with palms, and an iron stair. */
function patio(s, G) {
  const { pane, box, face, wall, deck, molding, rod, P, UP } = G, [U0, U1, V0, V1] = PATIO, TOPP = ROOF + 0.3;
  deck(s, PAVER, [[U0 - 0.3, V0 - 0.3], [U1 + 0.3, V0 - 0.3], [U1 + 0.3, V1 + 0.3], [U0 - 0.3, V1 + 0.3]], YARD, 1.6); for (const u of [U0 - 0.3, U1]) for (const v of [V0 - 0.3, V1]) G.block(s, "concrete #cbb9a8", u, u + 0.3, v, v + 0.3, ROOF, TOPP); for (let k = 1; k < 20; k++) { const v = V0 + (k * (V1 - V0)) / 20; face(s, "stone #8f8c87", UP, P(U0, v - 0.012, YARD + 0.012), P(U1, v - 0.012, YARD + 0.012), P(U1, v + 0.012, YARD + 0.012), P(U0, v + 0.012, YARD + 0.012)); }
  const sides = [[wall([U0, V0], [U1, V0], [0, 1]), 5, true], [wall([U0, V0], [U0, V1], [1, 0]), 6, false], [wall([U1, V0], [U1, V1], [-1, 0]), 6, false], [wall([U0, V1], [U1, V1], [0, -1]), 4, false]];
  for (const [w, n, hall] of sides) {
    const step = w.l / n, half = min(1.05, step / 2 - 0.2);
    for (let k = 0; k < n; k++) {
      const c = step * (k + 0.5), p = bow(c, half, half, 10); pane(s, WHITE, w, step * k, c - half, YARD, TOPP); pane(s, WHITE, w, c + half, step * (k + 1), YARD, TOPP);
      for (let i = 0; i < 10; i++) { const [a, b] = [p[i], p[i + 1]]; face(s, WHITE, w.out, w.at(a[0], 0, a[1]), w.at(b[0], 0, b[1]), w.at(b[0], 0, TOPP), w.at(a[0], 0, TOPP)); face(s, TRIM, [w.along[0] * (c - (a[0] + b[0]) / 2), SPRING - a[1] - 0.4, w.along[2] * (c - (a[0] + b[0]) / 2)], w.at(a[0], 0, a[1]), w.at(b[0], 0, b[1]), w.at(b[0], -0.3, b[1]), w.at(a[0], -0.3, a[1])); face(s, hall ? "wood #6b3324" : DARK, w.out, w.at(c, -0.3, SPRING), w.at(a[0], -0.3, a[1]), w.at(b[0], -0.3, b[1])); }
      for (const [x, d] of [[c - half, w.along], [c + half, w.left]]) face(s, TRIM, d, w.at(x, 0, YARD), w.at(x, -0.3, YARD), w.at(x, -0.3, SPRING), w.at(x, 0, SPRING));
      if (hall) { pane(s, PANE, w, c - half, c + half, YARD, SPRING, -0.28); box(s, WOOD2, w, c - half, c + half, -0.28, -0.16, SPRING - 0.18, SPRING + 0.06, "lr"); for (let i = 1; i < 5; i++) { const h = i * 0.2, r = Math.sqrt(max(0, half * half - h * h)) - 0.03; box(s, WOOD2, w, c - r, c + r, -0.29, -0.2, SPRING + h - 0.03, SPRING + h + 0.05, "lr"); } for (const x of [c - half, c, c + half]) box(s, WOOD2, w, x - 0.045, x + 0.045, -0.28, -0.2, YARD, SPRING, "ud"); } else { pane(s, k % 2 ? "glass #5d686b" : WOOD, w, c - half, c + half, YARD, SPRING, -0.29); box(s, SHADE, w, c - half, c + half, -0.29, -0.23, SPRING - 0.08, SPRING + 0.04, "lr"); }
    }
    molding(s, TRIM, w, 0, w.l, [[0, TOPP - 0.35], [0.12, TOPP - 0.28], [0.14, TOPP - 0.06], [0.14, TOPP], [-0.3, TOPP, "concrete #cbb9a8"]]); pane(s, SHADE, w, -0.3, w.l + 0.3, ROOF, TOPP, -0.3, w.back);
  }
  // The curved lawn in its white curb.
  const c = [U0 + 3.1, V0 + 7.2], ring = (r) => Array.from({ length: 22 }, (_, i) => { const a = (i / 22) * 2 * PI; return [c[0] + (r + 0.35 * cos(2 * a)) * 0.8 * cos(a), c[1] + (r + 0.35 * cos(2 * a)) * 1.55 * sin(a)]; }), a = ring(3), b = ring(2.78);
  a.forEach((p, i) => { const q = a[(i + 1) % 22], e = b[i], g = b[(i + 1) % 22], o = G.way((p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1]); face(s, TRIM, o, P(...p, YARD), P(...q, YARD), P(...q, YARD + 0.22), P(...p, YARD + 0.22)); face(s, TRIM, UP, P(...p, YARD + 0.22), P(...q, YARD + 0.22), P(...g, YARD + 0.22), P(...e, YARD + 0.22)); face(s, LAWN, UP, P(...c, YARD + 0.24), P(...e, YARD + 0.18), P(...g, YARD + 0.18)); });
  // A low white fence with round hoops, and the iron stair to the roof.
  { const f = wall([U0 + 6.2, V1 - 4.6], [U1 - 0.6, V1 - 4.6], [0, -1]); box(s, TRIM, f, 0, f.l, -0.15, 0, YARD, YARD + 0.42, ""); pane(s, TRIM, f, 0, f.l, YARD, YARD + 0.42, -0.15, f.back); for (let x = 0.4; x < f.l; x += 0.8) { const p = bow(x, 0.34, 0.34, 6, YARD + 0.5); for (let k = 0; k < 6; k++) rod(s, FENCE, f.at(p[k][0], -0.07, p[k][1]), f.at(p[k + 1][0], -0.07, p[k + 1][1]), 0.02); for (const e of [-0.34, 0.34]) rod(s, FENCE, f.at(x + e, -0.07, YARD + 0.4), f.at(x + e, -0.07, YARD + 0.5), 0.02); } }
  { const n = 26, u = (k) => U1 - 1.2 - (k * 9) / n, h = (k) => YARD + ((TOPP - YARD) * k) / n, v0 = V1 - 1.35, v1 = V1 - 0.25; for (let k = 1; k <= n; k++) face(s, IRON, UP, P(u(k - 1), v0, h(k)), P(u(k) - 0.03, v0, h(k)), P(u(k) - 0.03, v1, h(k)), P(u(k - 1), v1, h(k))); for (const v of [v0, v1]) { s.bar(IRON, P(u(0), v, h(0)), P(u(n), v, h(n)), 0.05, 0.24); for (const e of [0.55, 1]) rod(s, IRON, P(u(0), v, h(0) + e), P(u(n), v, h(n) + e), 0.022); for (let k = 0; k <= n; k += 3) rod(s, IRON, P(u(k), v, h(k)), P(u(k), v, h(k) + 1), 0.018); } for (const k of [9, 18]) s.bar(IRON, P(u(k), v0, YARD), P(u(k), v0, h(k)), 0.1); }
}

/** The flat roofs, with their drains, pipes, machines, vents and the old dish. */
function roofs(s, G) {
  const { deck, block, rod, P, corner, face, UP } = G, [U0, U1, V0, V1] = PATIO, m = DEPTH, at = (v) => (corner[0] * v) / corner[1];
  // Each stretch has its own tone, as the patched roofs do.
  const parts = [[[0.02, V0 - 0.3], SLAB, 0, V0 - 0.3], [[0, 0], SLAB2, V0 - 0.3, V1 + 0.3], [[0, 0], SLAB, V1 + 0.3, m]];
  for (const [, tone, a, b] of parts) deck(s, tone, [[at(a) + 0.3, max(a, 0.3)], [U0 - 0.3, max(a, 0.3)], [U0 - 0.3, b], [at(b) + 0.3, b]], ROOF); deck(s, SLAB, [[U0 - 0.3, 0.3], [U1 + 0.3, 0.3], [U1 + 0.3, V0 - 0.3], [U0 - 0.3, V0 - 0.3]], ROOF); deck(s, SLAB2, [[U1 + 0.3, 0.3], [L - 0.3, 0.3], [L - 0.3, m], [U1 + 0.3, m]], ROOF); deck(s, SLAB2, [[U0 - 0.3, V1 + 0.3], [U1 + 0.3, V1 + 0.3], [U1 + 0.3, m], [U0 - 0.3, m]], ROOF);
  // Rain has left dark patches on the roofs, and strips of newer sealing lie across them.
  for (const [k, [u, v, a, b]] of [[3, 4, 1.6, 2.4], [7.4, 9.6, 1.3, 2.2], [14.5, 4.4, 3, 0.9], [19.4, 12.6, 1.9, 1.5], [12.4, 13.4, 2.6, 1.3], [3.8, 16.4, 2, 1.3], [5.4, 23.6, 1.5, 2.8], [2, 29.6, 1.2, 1.7], [25, 15, 1.3, 3.2], [25.2, 31, 1.2, 2.6], [15.6, 38.4, 3.6, 1.7], [2.4, 38, 1.8, 1.9], [24.6, 5, 1.4, 2]].entries()) for (const [q, m, h] of [[1, "concrete #94928d", 0.008], [0.6, "concrete #85837e", 0.014]]) { const p = Array.from({ length: 11 }, (_, i) => { const w = (i / 11) * 2 * PI, e = q * (0.7 + 0.5 * hash(k + 3, i)); return P(u + a * e * cos(w), v + b * e * sin(w), ROOF + h); }); for (let i = 1; i < 10; i++) face(s, m, UP, p[0], p[i], p[i + 1]); }
  for (const [a, b, c, d] of [[0.3, 21, 10.9, 11.15], [10, 10.3, 0.4, 17], [17.8, 18.05, 0.4, 17], [0.2, 9.4, 26, 26.25]]) deck(s, "concrete #c6c6c2", [[a, c], [b, c], [b, d], [a, d]], ROOF + 0.02, 4);
  const R = ROOF, pipe = (a, b, h = 0.12, r = 0.05, c = PALE) => rod(s, c, P(...a, R + h), P(...b, R + h), r, 5), unit = (u, v, w = 0.95, d = 0.42, h = 0.78) => { block(s, UNIT, u - w / 2, u + w / 2, v - d / 2, v + d / 2, R + 0.12, R + 0.12 + h, { base: true }); for (const e of [-0.3, 0.3]) block(s, GRATE, u + e - 0.05, u + e + 0.05, v - 0.2, v + 0.2, R, R + 0.12); const f = G.wall([u - w / 2, v - d / 2], [u + w / 2, v - d / 2], [0, -1]), c = w * 0.36, a = R + 0.12 + h / 2; for (let i = 0; i < 12; i++) { const [p, q] = [i, i + 1].map((k) => (k / 12) * 2 * PI); face(s, GRATE, f.out, f.at(c, 0.006, a), f.at(c + 0.3 * cos(p), 0.006, a + 0.3 * sin(p)), f.at(c + 0.3 * cos(q), 0.006, a + 0.3 * sin(q))); } for (let k = 0; k < 6; k++) G.pane(s, GRATE, f, w * 0.74, w - 0.05, R + 0.2 + k * 0.11, R + 0.26 + k * 0.11, 0.006); const g = G.wall([u + w / 2, v - d / 2], [u + w / 2, v + d / 2], [1, 0]); for (let k = 0; k < 5; k++) G.pane(s, GRATE, g, 0.05, d - 0.05, R + 0.2 + k * 0.13, R + 0.26 + k * 0.13, 0.006); };
  // The two long lines of pipe over the front, on small dark brackets.
  for (const [v, a, b] of [[2.75, 4.2, 23.5], [5.75, 6, 21], [7.2, 9.6, 20.4]]) { pipe([a, v], [b, v], 0.24, 0.055); for (let u = a + 0.6; u < b; u += 2.45) { block(s, GRATE, u - 0.05, u + 0.05, v - 0.09, v + 0.09, R, R + 0.3); } }
  pipe([21.4, 2.75], [21.4, 8.6]); pipe([6, 5.75], [6, 12.4]); pipe([1.2, 13.4], [1.2, 30], 0.18); pipe([8.6, 14], [8.6, 33], 0.14);
  for (const [u, v] of [[1.65, 8.6], [3.2, 8.4], [5.4, 5.6], [0.95, 19.6], [20.6, 9.3], [19.9, 9.9], [22.2, 14.3], [3.6, 27.4], [24.6, 21], [25.2, 27], [4.4, 36.5], [24.4, 36]]) unit(u, v);
  // The box under the dish, the bent white duct, the tall white panel, two vents with caps, and the small house of the stair.
  block(s, UNIT, 21.5, 22.8, 5.5, 7.1, R, R + 0.75); block(s, DUCT, 0.6, 1.5, 11.2, 13.3, R + 0.1, R + 0.85, { base: true }); block(s, DUCT, 1.5, 2.6, 11.2, 12.1, R + 0.1, R + 0.85, { base: true }); block(s, "paint #e4e6e6", 2.3, 2.6, 19.4, 21.8, R, R + 1.55); block(s, UNIT, 2.6, 4, 19.5, 21.7, R, R + 0.6);
  for (const [u, v] of [[1.2, 24.6], [-0.9, 31.6]]) { block(s, SHADE, u - 0.42, u + 0.42, v - 0.42, v + 0.42, R, R + 0.95); block(s, STAIN, u - 0.55, u + 0.55, v - 0.55, v + 0.55, R + 0.95, R + 1.07, { base: true }); } block(s, WHITE, 3.2, 5, 32.4, 34.4, R, R + 1.7, { top: SLAB }); block(s, TRIM, 7.7, 8.4, 14.2, 14.9, R, R + 1.05);
  // Low curbs between the older roofs, small boxes, vent pipes and thin masts.
  for (const [a, b, c, d, h] of [[0.3, 9.4, 14.6, 14.85, 0.4], [6.9, 7.15, 0.4, 14.6, 0.28], [0.4, 9.4, 30.2, 30.45, 0.45], [22.4, 27.5, 17.6, 17.85, 0.4], [18.6, 22, 8, 8.2, 0.25]]) block(s, TRIM, a, b, c, d, R, R + h, { top: "concrete #bdb8ae" });
  for (const [u, v, a, b, h] of [[4.6, 11.8, 0.7, 0.9, 0.45], [8.2, 7.8, 0.5, 0.5, 0.5], [2.4, 16.2, 0.8, 0.6, 0.55], [6.6, 18.6, 0.6, 1.1, 0.4], [4.8, 21.8, 0.5, 0.5, 0.8], [11.2, 11.2, 0.9, 0.7, 0.35], [15.8, 14.6, 0.7, 0.7, 0.5], [24.8, 11.6, 0.8, 0.8, 0.45], [6.4, 35.6, 0.9, 1.2, 0.7]]) block(s, h > 0.45 ? UNIT : DUCT, u, u + a, v, v + b, R, R + h);
  for (const [u, v, h] of [[3.2, 13.6, 0.6], [7.7, 11.4, 0.7], [5.6, 16.9, 0.5], [0.9, 28, 0.7], [13.2, 9.2, 0.5], [19.2, 15.4, 0.6], [25.6, 8.4, 0.6]]) { rod(s, PALE, P(u, v, R), P(u, v, R + h), 0.05, 6); block(s, GRATE, u - 0.08, u + 0.08, v - 0.08, v + 0.08, R + h, R + h + 0.05, { base: true }); } for (const [u, v, h] of [[2.9, 23.4, 3.2], [5.2, 33, 3.6], [23.6, 12.6, 2.6]]) { rod(s, UNIT, P(u, v, R), P(u, v, R + h), 0.025, 4); for (const e of [0.2, 0.5]) rod(s, UNIT, P(u, v - 0.4, R + h - e), P(u, v + 0.4, R + h - e), 0.012); }
  // The old mesh dish: a frame of ribs and rings, tipped to the south.
  const o = [22.7, 5.2, R + 1.5], tip = 0.62, X = (r, a) => { const x = r * cos(a), y = r * sin(a), z = (r * r) * 0.2; return P(o[0] + y * cos(tip) - z * sin(tip), o[1] + x, o[2] + y * sin(tip) + z * cos(tip)); }; for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; for (const [p, q] of [[0, 0.55], [0.55, 1.15]]) rod(s, GRATE, X(p, a), X(q, a), 0.018); for (const r of [0.4, 0.8, 1.15]) rod(s, GRATE, X(r, a), X(r, a + PI / 6), r > 1 ? 0.025 : 0.012); } rod(s, GRATE, P(o[0], o[1], R), P(...o), 0.05, 5); for (const a of [0.5, 2.6, 4.7]) rod(s, GRATE, X(1, a), P(o[0] - 0.45, o[1], o[2] + 0.85), 0.012);
}

/** A royal palm: a pale ringed trunk, a green shaft, and feathered leaves that bend down. */
function royal(s, G, u, v, g, high, r, seed, { leaf = 15, foot = false, thick = 0.21, lift = 0.62, drop = 0.72, fine = 13, tones = ["planting #6d9140", "planting #55782f"] } = {}) {
  const { P, rod, lathe } = G, rows = [[thick * 1.5, g - 0.1], [thick * 1.3, g + 0.5], [thick * 0.95, g + high * 0.35], [thick * 1.12, g + high * 0.62], [thick * 0.72, g + high]];
  lathe(s, "dull #b9b3a8", u, v, rows, 9); if (foot) lathe(s, TRIM, u, v, [[thick * 1.55, g - 0.1], [thick * 1.36, g + 0.5], [thick * 1.27, g + 1.15]], 9); for (let k = 1; k < 9; k++) { const h = g + high * (0.16 + k * 0.09), q = thick * 1.06; lathe(s, "dull #9e978b", u, v, [[q, h], [q, h + 0.03]], 9); } lathe(s, "planting #7d9a55", u, v, [[thick * 0.8, g + high], [thick * 0.85, g + high + 0.35], [thick * 0.35, g + high + 1.05]], 8);
  for (let i = 0; i < leaf; i++) {
    const a = (i / leaf) * 2 * PI * 2.4 + seed, up = 1.25 - ((i * 0.618) % 1) * 1.5, len = r * (0.9 + 0.2 * hash(i, seed)), X = (t, e = 0, d = 0) => { const q = len * t * (1 - 0.16 * t * max(0, up)), h = up * len * t * lift - len * drop * t * t; return P(u + cos(a) * q - sin(a) * e, v + sin(a) * q + cos(a) * e, g + high + 0.9 + h - d); }, m = tones[i % 3 ? 0 : 1];
    for (let k = 0; k < 4; k++) rod(s, "planting #8aa05a", X(k / 4), X((k + 1) / 4), 0.028 - k * 0.006);
    for (let k = 0; k < fine; k++) { const t = 0.12 + (k / fine) * 0.88, w = len * 0.27 * sin(PI * min(1, 0.2 + t * 0.8)) + 0.12, b = fine > 13 ? 0.034 : 0.055 + 0.018 * len; for (const e of [-1, 1]) { const q = [X(t), X(min(1.02, t + b)), X(min(1.08, t + b + 0.09), e * w, w * (fine > 13 ? 0.6 : 0.42) + (fine > 13 ? 0.3 : 0.08) * hash(k, i))]; s.tri(m, q[0], q[1], q[2]); s.tri(m, q[0], q[2], q[1]); } }
  }
}
/** A low feathery palm, as in the garden beds. */
function tuft(s, G, u, v, g, trunk, r, seed, leaf = 16) { const { P, rod, lathe } = G; if (trunk > 0.2) lathe(s, "dull #5d4d3d", u, v, [[0.15, g - 0.1], [0.13, g + trunk], [0.05, g + trunk + 0.2]], 7); for (let i = 0; i < leaf; i++) { const a = i * 2.4 + seed, up = 1.5 - ((i * 0.618) % 1) * 1.5, X = (t, e = 0) => P(u + cos(a) * r * t - sin(a) * e, v + sin(a) * r * t + cos(a) * e, g + trunk + up * r * t * 0.8 - r * 0.75 * t * t - abs(e) * 0.5); for (let k = 0; k < 3; k++) rod(s, "planting #7f9650", X(k / 3), X((k + 1) / 3), 0.012); for (let k = 0; k < 10; k++) { const t = 0.14 + k * 0.086, w = r * 0.24 * sin(PI * min(1, 0.25 + t * 0.75)) + 0.05; for (const e of [-1, 1]) { const q = [X(t), X(t + 0.075), X(t + 0.14, e * w)], m = i % 3 ? "planting #86a24c" : "planting #6c8b3b"; s.tri(m, ...q); s.tri(m, q[0], q[2], q[1]); } } } }
/** A street tree: a forked trunk and many small sprays of leaves in clusters, with gaps between them. */
function tree(s, G, u, v, g, high, r, seed, colors, sprays = 34, size = 0.34) {
  const { P, rod } = G, fork = high * 0.36, clumps = []; rod(s, BARK, P(u, v, g - 0.1), P(u + 0.06, v, g + fork), 0.05 + high * 0.02, 7, 0.04 + high * 0.013);
  for (const [n, d, h, q] of [[1, 0, 0.84, 0.46], [5, 0.45, 0.72, 0.44], [8, 0.72, 0.52, 0.38]]) for (let k = 0; k < n; k++) { const a = ((k + 0.5 * hash(seed, k + n)) / n) * 2 * PI + n, e = r * d * (0.85 + 0.3 * hash(seed, k + 9 + n)); clumps.push([e * cos(a), e * sin(a), high * (h + 0.1 * (hash(seed, k + 20 + n) - 0.5)), r * q]); }
  for (const [i, c] of clumps.entries()) if (i % 2 === 0) { const m = [c[0] * 0.45, c[1] * 0.45, fork + (c[2] - fork) * 0.55]; rod(s, BARK, P(u + 0.06, v, g + fork * 0.9), P(u + m[0], v + m[1], g + m[2]), 0.02 + high * 0.008, 5); rod(s, BARK, P(u + m[0], v + m[1], g + m[2]), P(u + c[0], v + c[1], g + c[2]), 0.012 + high * 0.004, 4); }
  const heart = P(u, v, g + high * 0.5), put = (m, q, dir) => { const e = K3(q), o = dir[0].reduce((n, x, i) => n + x * e[i], 0) >= 0 ? [0, 1, 2] : [0, 2, 1]; s.tri(m, ...o.map((i) => q[i])); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...o.flatMap((i) => dir[i])); };
  clumps.forEach(([a, b, h, q], j) => { const mid = P(u + a, v + b, g + h); for (let i = 0; i < sprays; i++) {
    const w = hash(seed + i, j) * 2 * PI, y = hash(seed + i, j + 30) * 1.75 - 0.75, z = Math.sqrt(max(0, 1 - y * y)), e = q * (0.55 + 0.55 * hash(seed + i, j + 60)), o = P(u + a + e * z * cos(w), v + b + e * z * sin(w), g + h + e * y * 0.85), t = hash(seed + i, j + 90) * 2 * PI, k = size * (0.7 + 0.7 * hash(seed + i, j + 120)), d1 = [cos(t), 0.5 * (hash(i, j + 5) - 0.5), sin(t)], d2 = [-sin(t) * 0.6, 0.5 * (hash(i, j + 6) - 0.4), cos(t) * 0.6];
    const at = [[1, 0], [0.1, 0.8], [-1, 0.1], [-0.1, -0.8]].map(([x, x2]) => o.map((c, n) => c + d1[n] * k * x + d2[n] * k * x2)), dir = at.map((p) => { const f = p.map((c, n) => (c - mid[n]) / q * 0.8 + ((c - heart[n]) / high) * 0.9 + (n === 1 ? 0.35 : 0)), l = hypot(...f) || 1; return f.map((c) => c / l); }), m = colors[(i + j) % colors.length]; put(m, [at[0], at[1], at[2]], [dir[0], dir[1], dir[2]]); put(m, [at[0], at[2], at[3]], [dir[0], dir[2], dir[3]]);
  } });
}
const K3 = ([a, b, c]) => { const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]]; };

/** The sidewalks: the fenced bed with its palms, lamps, poles, trees, and the corner. */
function street(s, G) {
  const { pave, rod, lathe, block, wall, P, G: up, corner, side } = G, x = wall([0, 0], corner, [-corner[1] / side, corner[0] / side]), on = (c, o) => x.uv(c, o);
  // Paving in stretches with joints between them. The curb runs around the corner.
  const E = -4.25, S = 2.15, turn = [[-0.4, E], [-1.6, E + 0.5], [-2.35, E + 1.5]], end = 33.6; pave(s, WALKWAY, [[0, 0], [0, E], [end, E], [end, 0]], 0.05); pave(s, WALKWAY, [[0, 0], on(0, S), ...[...turn].reverse(), [0, E]], 0.05); for (let k = 0; k < 7; k++) pave(s, k % 2 ? "concrete #a7a197" : WALKWAY, [on((side * k) / 7, 0), on((side * (k + 1)) / 7, 0), on((side * (k + 1)) / 7, S), on((side * k) / 7, S)], 0.05);
  const line = [[end, E], [0, E], ...turn, on(0, S), on(side, S)]; line.slice(1).forEach((b, i) => { const a = line[i], n = max(1, near(hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let k = 0; k < n; k++) { const [p, q] = [k / n, (k + 1) / n].map((t) => a.map((v, j) => v + (b[j] - v) * t)); s.bar(i > 0 && i < 4 ? "paint #d9b45a" : CURB, P(...p, up(...p) + 0.03), P(...q, up(...q) + 0.03), 0.2, 0.16); } });
  // The roadways as far as their middle and a bit beyond, with the lines of the parking lane and the middle of Ángel Flores.
  const road = (m, a, b, c, d, h, n, at) => { for (let k = 0; k < n; k++) { const [p, q] = [k / n, (k + 1) / n].map((t) => a + (b - a) * t); pave(s, m, [at(p, c), at(q, c), at(q, d), at(p, d)], h); } }, noris = (u, o) => [u, -o], flores = (c, o) => on(c, o);
  road(ASPHALT, 0, 34.6, 4.2, 14.6, 0.03, 6, noris); road(ASPHALT, 1.6, side + 3, S + 0.1, 14.8, 0.03, 7, flores); pave(s, ASPHALT, [noris(0, 14.6), noris(0, 0.1), on(1.6, 0.1), on(1.6, 14.8), on(-14.6, 14.8)], 0.03);
  // Both streets go on without a drawn roadway, so the asphalt turns into the color of the map's own street little by little.
  for (const [k, m] of ["asphalt #6a6968", "asphalt #716e6b", "asphalt #78736e", "asphalt #7f7871"].entries()) { road(m, side + 3 + k * 2.5, side + 5.5 + k * 2.5, S + 0.1, 14.8, 0.03, 1, flores); road(m, 34.6 + k * 2.5, 37.1 + k * 2.5, 4.2, 14.6, 0.03, 1, noris); }
  for (const [c, m, h] of [[S + 2.4, "paint #d8d8d2", 0.05], [9.4, "paint #cfa23a", 0.05]]) road(m, 4, side + 3, c, c + 0.1, h, 7, flores); for (let c = 9.5; c < side; c += 5.6) pave(s, "paint #d8d8d2", [on(c, S + 0.3), on(c + 0.1, S + 0.3), on(c + 0.1, S + 2.4), on(c, S + 2.4)], 0.05);
  const seam = (p, q) => pave(s, "concrete #a59e91", [[p[0] - 0.012, p[1]], [q[0] - 0.012, q[1]], [q[0] + 0.012, q[1]], [p[0] + 0.012, p[1]]], 0.056); for (let u = 1.5; u < end; u += 2.4) seam([u, -0.15], [u, u < 13 ? -2.2 : E + 0.1]);
  // The bed behind its low white fence.
  const [a, b, c, d] = [1.05, 12.75, -4, -2.25]; pave(s, SOIL, [[a, c], [b, c], [b, d], [a, d]], 0.24); pave(s, "planting #8f9a55", [[a + 0.3, c + 0.25], [a + 2.2, c + 0.2], [a + 2.6, d - 0.3], [a + 0.5, d - 0.25]], 0.26); pave(s, "planting #8f9a55", [[6, c + 0.2], [8.4, c + 0.3], [8.1, d - 0.4], [6.4, d - 0.3]], 0.26);
  for (const [p, q] of [[[a, c], [b, c]], [[b, c], [b, d]], [[b, d], [a, d]], [[a, d], [a, c]]]) { const l = hypot(q[0] - p[0], q[1] - p[1]), n = near(l / 0.17), at = (t, h) => { const [m, k] = p.map((v, i) => v + (q[i] - v) * t); return P(m, k, up(m, k) + h + 0.14); }, posts = max(1, near(l / 2)); for (let k = 0; k < n; k++) rod(s, FENCE, at(k / n, 0.08), at(k / n, 0.5), 0.011); for (let k = 0; k < posts; k++) { rod(s, FENCE, at(k / posts, 0), at(k / posts, 0.55), 0.03, 4); for (const h of [0.12, 0.44]) rod(s, FENCE, at(k / posts, h), at((k + 1) / posts, h), 0.015); s.bar(CURB, at(k / posts, 0), at((k + 1) / posts, 0), 0.14, 0.26); } }
  royal(s, G, 4.13, -3.4, up(4.13, -3.4), 7.4, 3.5, 0.4, { foot: true, thick: 0.19, leaf: 22, lift: 1.05, drop: 0.86, fine: 21, tones: ["planting #8f9f4c", "planting #6f8a3a"] }); tuft(s, G, 9, -2.95, up(9, -2.95), 0.15, 0.95, 1.3); tuft(s, G, 11.05, -3.05, up(11, -3), 1.55, 1.35, 2.1, 18);
  // The two old-style lamps, with small floodlights that look at the house.
  for (const [u, v] of [[12.2, -2.95], [18.1, -3.35]]) { const g = up(u, v); lathe(s, IRON, u, v, [[0.2, g], [0.2, g + 0.3], [0.1, g + 0.42], [0.09, g + 0.9], [0.055, g + 1], [0.05, g + 3.2], [0.1, g + 3.26], [0.05, g + 3.32], [0.12, g + 3.42]], 8); lathe(s, GLOW, u, v, [[0.13, g + 3.42], [0.21, g + 3.88]], 6); lathe(s, "metal #cfd3d2", u, v, [[0.25, g + 3.88], [0.22, g + 3.94], [0.08, g + 4.1], [0.03, g + 4.24]], 6); for (let k = 0; k < 6; k++) { const w = ((k + 0.5) / 6) * 2 * PI, q = (r, h) => { const p = P(u, v, h); return [p[0] + r * cos(w), p[1], p[2] - r * sin(w)]; }; rod(s, IRON, q(0.135, g + 3.42), q(0.215, g + 3.88), 0.012); } for (const [e, h] of [[-0.16, 2.95], [0.16, 2.8], [0.02, 2.7]]) block(s, FENCE, u + e - 0.08, u + e + 0.08, v + 0.03, v + 0.2, g + h, g + h + 0.13, { base: true }); }
  // The concrete pole and the slim signal post with blank plates, the kiosk of two blank panels, and a manhole.
  { const g = up(0.8, -4.05); lathe(s, "concrete #cfccc4", 0.8, -4.05, [[0.17, g - 0.1], [0.1, g + 9.2]], 8); lathe(s, "metal #2d3036", -1.3, -2.3, [[0.17, up(-1.3, -2.3)], [0.15, up(-1.3, -2.3) + 0.95], [0.06, up(-1.3, -2.3) + 1], [0.05, up(-1.3, -2.3) + 4]], 7); const h = up(-1.3, -2.3); s.bar("metal #2d3036", P(-1.3, -2.3, h + 3.95), P(-1.75, -1.9, h + 3.9), 0.2, 0.07); block(s, "metal #dfe2e2", -1.55, -1.2, -1.95, -1.88, h + 2.1, h + 2.6, { base: true }); block(s, "metal #3b4148", -1.45, -1.15, -2.72, -2.48, h + 0.55, h + 1.2, { base: true }); const k = up(-0.8, -1); block(s, "paint #e9ecec", -0.85, -0.7, -1.35, -0.55, k, k + 1.85); block(s, "paint #d5dadb", -1.25, -1.12, -0.55, 0.15, k, k + 1.7); lathe(s, "metal #77746e", -0.9, -3.35, [[0.32, up(-0.9, -3.35) + 0.04], [0.32, up(-0.9, -3.35) + 0.07]], 14); }
  // Along Ángel Flores: a wooden pole, two trees, and a street light whose arm reaches over the roadway.
  { const p = on(8, 1.35), g = up(...p); rod(s, "wood #6a4a37", P(...p, g - 0.1), P(...p, g + 7.4), 0.13, 7, 0.09); } { const p = on(29.6, 1.75), q = on(29.4, 4.4), g = up(...p); rod(s, "metal #4f8f97", P(...p, g), P(...p, g + 6.4), 0.09, 6, 0.06); const arc = Array.from({ length: 7 }, (_, k) => { const t = (k / 6) * (PI / 2); return P(...p.map((v, j) => v + (q[j] - v) * (1 - cos(t))), g + 6.4 + 1.75 * sin(t)); }); for (let k = 0; k < 6; k++) rod(s, "metal #4f8f97", arc[k], arc[k + 1], 0.05, 5); s.bar("metal #d8dbda", arc[6], P(...on(29.3, 5.1), g + 8.12), 0.24, 0.1); s.bar(GLOW, P(...on(29.35, 4.55), g + 8.06), P(...on(29.3, 5), g + 8.04), 0.18, 0.03); }
  const GREEN = ["planting #7f9f45", "planting #93b153", "planting #6b8a3a"]; for (const [c0, h, r, k] of [[20.2, 5.6, 2.5, 3], [40.6, 6.4, 2.9, 8]]) { const p = on(c0, 1.5); tree(s, G, ...p, up(...p), h, r, k, GREEN, 60, 0.33); } { const p = [17.6, -3.75]; tree(s, G, ...p, up(...p), 4.4, 2.1, 5, ["planting #a3bd4e", "planting #b5cb62", "planting #8ba643"], 56, 0.3); }
  // North of the house, where the map's outline goes on: a low wall with a white cap around a bed with a palm.
  for (const [k, [v0, v1]] of [[1.2, 15], [15, 24], [24, 33], [33, 42]].entries()) { const u0 = 28.7, u1 = 32.7, soil = max(up(u0, v0), up(u1, v0), up(u0, v1), up(u1, v1)) + 0.04, h = k ? soil + 0.8 : 0.95; const low = min(up(u0, v0), up(u1, v1), up(u1, v0), up(u0, v1)) - 0.3; for (const [p, q, r, t] of [[u0, u1, v0, v0 + 0.22], [u0, u1, v1 - 0.22, v1], [u0, u0 + 0.22, v0 + 0.22, v1 - 0.22], [u1 - 0.22, u1, v0 + 0.22, v1 - 0.22]]) { block(s, "paint #b08a7c", p, q, r, t, low, h); block(s, TRIM, p - 0.04, q + 0.04, r - 0.04, t + 0.04, h, h + 0.12, { base: true }); } G.deck(s, SOIL, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], k ? soil : h - 0.15, 4); for (const [u, v, t, r, k2] of [[30.6, 3.4, 1.7, 1.9, 1], [30.2, 7.6, 0.3, 1.1, 4], [31, 11.6, 1.2, 1.6, 6], [30.4, 19, 0.2, 1.1, 2], [30.9, 37.5, 0.9, 1.5, 5]]) if (v > v0 && v < v1) tuft(s, G, u, v, k ? soil : h - 0.15, t, r, k2, 18); }
  { tuft(s, G, 28.75, -0.75, up(28.75, -0.75), 1.5, 1.9, 3, 20); pave(s, WALKWAY, [[L, 0], [33.6, 0], [33.6, 16], [L, 16]], 0.05); }
}
/** The trees of the patio: one royal palm far above the roofs, three lower ones, and shrubs. */
function planting(s, G) {
  const g = YARD + 0.15; royal(s, G, 12.1, 24.4, g, 17.3, 3, 1.1, { thick: 0.2, lift: 0.8, leaf: 16, fine: 18 }); royal(s, G, 14, 26.8, g, 9.2, 3.2, 2.2, { leaf: 15, thick: 0.16, lift: 0.8 }); royal(s, G, 11.7, 21.4, g, 6.1, 2.7, 0.2, { leaf: 13, thick: 0.13 }); royal(s, G, 12.6, 29.2, g, 6, 2.6, 3.3, { leaf: 12, thick: 0.13 });
  for (const [u, v, r] of [[12.6, 20.6, 0.9], [13.8, 23, 1], [11.2, 27.4, 1]]) tuft(s, G, u, v, g, 0.1, r, u, 13); tree(s, G, 19.3, 21.6, YARD, 7.4, 3.1, 11, ["planting #5f8038", "planting #729546", "planting #53722f"], 56, 0.36);
  // The great ceiba behind the north roof, which the satellites' heights show too: 15 m high.
  tree(s, G, 31.4, 28.8, G.G(31.4, 28.8), 15, 8.2, 21, ["planting #5f7f3c", "planting #70914a", "planting #527034"], 200, 0.52);
}

/** The plain shape for far away: walls, the dark arcade, the cornice and the roofs around the patio. */
function far(t, G) {
  const { pane, wall, face, P, corner, side, box, UP } = G, big = 99, f = wall([0, 0], [L, 0], [0, -1]), x = wall([0, 0], corner, [-corner[1] / side, corner[0] / side]), n = wall([L, 0], [L, DEPTH], [1, 0]), d = [L - corner[0], DEPTH - corner[1]], l = hypot(...d), q = wall(corner, [L, DEPTH], [-d[1] / l, d[0] / l]), [U0, U1, V0, V1] = PATIO, W = [f, x, n, q];
  for (const w of W) pane(t, WHITE, w, 0, w.l, -1.6, TOP, 0, w.out, big); for (const [w, h] of [[f, HIGH], [x, HIGH], [n, HIGH]]) box(t, "paint #cfc6b8", w, 0, w.l, 0, 0.3, h + 0.2, h + 0.5, "d");
  pane(t, RIB, f, 0, L, -0.4, FLOOR, 0.05, f.out, big); for (const [c, half, rise] of ARCHES) { pane(t, "dull #6e4a42", f, c - half, c + half, FLOOR, SPRING, 0.04, f.out, big); const p = bow(c, half, rise, 4); for (let k = 0; k < 4; k++) face(t, "dull #8b7f77", f.out, f.at(c, 0.04, SPRING), f.at(...[p[k][0], 0.04, p[k][1]]), f.at(p[k + 1][0], 0.04, p[k + 1][1])); }
  for (const c of [2.55, 25.45]) pane(t, WOOD, f, c - 0.55, c + 0.55, FLOOR, 3.5, 0.05, f.out, big); for (const c of [3, 10, 16.7, 22.4, 28.4, 32.4, 36.2, 40.3]) pane(t, "wood #5a4640", x, c - 0.72, c + 0.72, 0.72, 3.4, 0.05, x.out, big);
  const at = (v) => (corner[0] * v) / corner[1], quad = (m, ...r) => face(t, m, UP, ...r.map((p) => P(...p, ROOF + 0.35))); quad(SLAB, [0, 0], [U0, 0], [U0, V0], [at(V0), V0]); quad(SLAB2, [at(V0), V0], [U0, V0], [U0, V1], [at(V1), V1]); quad(SLAB, [at(V1), V1], [U0, V1], [U0, 42.6], corner); quad(SLAB, [U0, 0], [L, 0], [L, V0], [U0, V0]); quad(SLAB2, [U1, V0], [L, V0], [L, V1], [U1, V1]); quad(SLAB, [U0, V1], [L, V1], [L, DEPTH], [U0, 42.6]);
  face(t, PAVER, UP, P(U0, V0, YARD), P(U1, V0, YARD), P(U1, V1, YARD), P(U0, V1, YARD)); for (const w of [wall([U0, V0], [U1, V0], [0, 1]), wall([U0, V0], [U0, V1], [1, 0]), wall([U1, V0], [U1, V1], [-1, 0]), wall([U0, V1], [U1, V1], [0, -1])]) pane(t, WHITE, w, 0, w.l, YARD, ROOF + 0.35, 0, w.out, big);
}

/** The whole house with its sidewalks. */
export function casa(K) {
  const s = K.shape(), light = K.shape(), G = tools(K); s.normals = new Map(); walls(s, G); patio(s, G); roofs(s, G); street(s, G); planting(s, G); far(light, G);
  // The model's own spot is its lowest corner.
  let at, low = 1e9; for (let u = -22; u <= 36; u += 1) for (let v = -17; v <= 47; v += 1) { const p = G.flat(u, v), g = K.ground(...p); if (g < low) { low = g; at = p; } }
  const Z = G.Z, line = (...q) => q.map(([u, v, h]) => [...G.flat(u, v), Z + h]);
  // What stops people: the whole house but the arcade behind the columns, which opens at the steps. The patio is closed.
  const house = [[0, 0], [ENTRY - 1.5, 0], [ENTRY - 1.5, DEEP], [A0, DEEP], [A0, BACK], [A1, BACK], [A1, DEEP], [ENTRY + 1.5, DEEP], [ENTRY + 1.5, 0], [L, 0], [L, DEPTH], G.corner].map(([u, v]) => { const [x, y] = G.flat(u, v); return [K.LAT + y / K.KY, K.LON + x / K.KX].map((n) => near(n * 1e7) / 1e7); });
  return { s, light, at, houses: [house], floors: [{ width: BACK, line: line([A0, BACK / 2, FLOOR], [ENTRY - 1.6, BACK / 2, FLOOR]) }, { width: BACK, line: line([ENTRY + 1.6, BACK / 2, FLOOR], [A1, BACK / 2, FLOOR]) }, { width: 3.2, line: line([ENTRY, -0.35, G.G(ENTRY, -0.35) + 0.05], [ENTRY, 0.92, FLOOR], [ENTRY, BACK, FLOOR]) }] };
}
