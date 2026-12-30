// The Congreso del Estado de Sinaloa in Culiacán, for culiacan.mjs: the assembly hall with its two wings, and the great corner portico with its steps, garden and forecourt.
// The hall's outline is from OpenStreetMap (ODbL). Cameras fitted to two openly licensed photos on Wikimedia Commons gave everything on the corner, and Google Open Buildings 2.5D Temporal (2023, CC BY 4.0) the length of the wings:
// - https://commons.wikimedia.org/wiki/File:Congreso_del_Estado_de_Sinaloa.png (Alberto0617, CC0), of 2020
// - https://commons.wikimedia.org/wiki/File:Congreso_Sinaloa.JPG (MightyKC, public domain), of 2005
// The seals and the lettering on the edge of the roof are left out. Keep them so.
const { PI, cos, sin, min, max, abs, hypot, floor, round: near } = Math;
// The hall's east corner. u runs northeast along the boulevard and v northwest, away from it. Heights count from the portico's floor.
const SPOT = [24.80435933, -107.41170237], TURN = 47.66, FLOOR = 22.25;
// The canopy is the same on both sides of the corner, so both arms are drawn once: `a` is how far out from the hall, and `b` runs back along the arm from the corner.
const EDGE = 17.16, INNER = 11, END = 11.9, SOFFIT = 6.85, TOP = 8.21, R = 0.32, GAP = 5.74, OUT = EDGE - R, IN = 11.32;
const NOSE = 17.67, TREAD = 0.93, RISE = 0.16, STEPS = 6, FOOT = NOSE + TREAD * (STEPS - 1), LOW = -RISE * STEPS, FALL = 0.045, STREET = 33.5, SIDE = 31, FACE = 21.9;
const HALL = { u: -39.5, v: 39.4, under: 6.8, top: 12.72 }, SEAT = 0.44;
const EARTH = "paint #a9743f", COLUMN = "paint #dba878", CEIL = "paint #f3cd9b", DRIP = "dull #41311f", ROUGH = "concrete #b8a591", ROOF = "concrete #b9b2a5", PENT = "paint #dcc3a0";
const CLAD = ["stone #ab835f", "stone #b38b67", "stone #a17a58", "stone #bb9570"], STEP = "stone #d3b186", RISER = ["stone #8a6442", "stone #98714d", "stone #7a583a", "stone #a37c57"], COPE = "stone #dcbd96", PLAIN = "stone #b89470";
const TILE = ["stone #dea07c", "stone #d89873", "stone #e3a987", "stone #d08f6b"], BAND = "concrete #a39a8b", WALK = "stone #c9b193", CREAM = "concrete #cdbf98", FIN = "concrete #b9a98d", GLASS = "glass #17191a", BLACK = "dull #25211d", FRAME = "metal #d3d3ce", STEEL = "metal #c3c7c8", LAMP = "lamp #ffe2ad";
const SOIL = "planting #4a5f33", LAWN = "lawn #64833f", BARK = "dull #94866f", LEAF = ["planting #4c6b34", "planting #587a3b", "planting #426030", "planting #688946"], FROND = ["planting #56793a", "planting #67894a", "planting #496a33"], RED = ["planting #8c4030", "planting #a5613a", "planting #7f8a3e"];
const many = (n, f) => Array.from({ length: n }, (_, k) => f(k)), hash = (i, j = 0) => { const v = sin(i * 127.1 + j * 311.7 + 4.7) * 43758.5453; return v - floor(v); }, mix = (a, b, t) => a + (b - a) * t;

function tools(K) {
  const f = K.turned(SPOT, TURN), at = (u, v, h) => { const [x, y] = f.flat([u, v]); return [x, FLOOR + h, -y]; };
  const land = (u, v) => K.ground(...f.flat([u, v])) - FLOOR;
  /** A flat piece with four corners that looks toward `out`, in small parts so the shade under a roof stays even. */
  const face = (t, m, q, out, n = 1, k = 1) => {
    const o = at(0, 0, 0), d = K.sub(at(...out), o), p = (i, j) => { const x = i / n, y = j / k; return q[0].map((_, c) => mix(mix(q[0][c], q[1][c], x), mix(q[3][c], q[2][c], x), y)); };
    const w = q.map((c) => at(...c)), e = K.cross(K.sub(w[2], w[0]), K.sub(w[3], w[1])), turn = e[0] * d[0] + e[1] * d[1] + e[2] * d[2] < 0;
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const c = [p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1)].map((r) => at(...r)), g = turn ? c.reverse() : c; t.quad(typeof m === "function" ? m(i, j) : m, ...g); }
  };
  /** The two arms: `M` turns meters out and back into u and v. */
  const arms = [{ M: (a, b, h) => [-b, -a, h], south: true, end: 11.4 }, { M: (a, b, h) => [a, b, h], south: false, end: END }];
  /** A box on an arm, without the sides that `skip` names. */
  const box = (t, M, m, a0, a1, b0, b1, h0, h1, skip = "", n = 1) => {
    const sides = { o: [[a1, b0, h0], [a1, b1, h0], [a1, b1, h1], [a1, b0, h1], [1, 0, 0]], i: [[a0, b0, h0], [a0, b1, h0], [a0, b1, h1], [a0, b0, h1], [-1, 0, 0]], f: [[a0, b0, h0], [a1, b0, h0], [a1, b0, h1], [a0, b0, h1], [0, -1, 0]], b: [[a0, b1, h0], [a1, b1, h0], [a1, b1, h1], [a0, b1, h1], [0, 1, 0]], t: [[a0, b0, h1], [a0, b1, h1], [a1, b1, h1], [a1, b0, h1], [0, 0, 1]], d: [[a0, b0, h0], [a0, b1, h0], [a1, b1, h0], [a1, b0, h0], [0, 0, -1]] };
    for (const [k, [p, q, r, w, o]] of Object.entries(sides)) if (!skip.includes(k)) face(t, m, [p, q, r, w].map((c) => M(...c)), M(...o), n);
  };
  const bar = (t, M, m, p, q, w, h = w) => t.bar(m, at(...M(...p)), at(...M(...q)), w, h);
  /** A round body from radii and heights, with smooth sides when the shape keeps directions. */
  const lathe = (t, m, u, v, list, n = 14, cap = false) => {
    const p = (r, h, k) => at(u + r * cos((k / n) * 2 * PI), v + r * sin((k / n) * 2 * PI), h), dir = (k) => { const a = K.sub(p(1, 0, k), at(u, v, 0)); return [a[0], 0, a[2]]; };
    for (let i = 0; i + 1 < list.length; i++) for (let k = 0; k < n; k++) { t.quad(m, p(...list[i], k), p(...list[i], k + 1), p(...list[i + 1], k + 1), p(...list[i + 1], k)); if (t.normals) { if (!t.normals.has(m)) t.normals.set(m, []); const [a, b] = [dir(k), dir(k + 1)]; t.normals.get(m).push(...a, ...b, ...b, ...a, ...b, ...a); } }
    if (cap) for (let k = 0; k < n; k++) { t.tri(m, p(0, list.at(-1)[1], 0), p(...list.at(-1), k), p(...list.at(-1), k + 1)); if (t.normals) t.normals.get(m).push(0, 1, 0, 0, 1, 0, 0, 1, 0); }
  };
  return { K, f, at, land, face, arms, box, bar, lathe };
}

// ---------------------------------------------------------------- the hall and its wings
/** Upright blades in front of dark glass, as under the stone band of both wings. */
function fins(s, { box }, M, a0, a1, b, h0, h1, n) { box(s, M, GLASS, a0, a1, b + 0.62, b + 0.7, h0, h1, "iobtd", 3); for (let k = 0; k < n; k++) { const a = mix(a0, a1, (k + 0.5) / n); box(s, M, FIN, a - 0.1, a + 0.1, b + 0.02, b + 0.6, h0, h1, "btd"); } }
/** A stone wall whose blocks differ in tone. */
const clad = (s, { face }, M, p, q, h0, h1, out, wide = 0.95, high = 0.46) => { const l = hypot(q[0] - p[0], q[1] - p[1]), n = max(1, near(l / wide)), k = max(1, near((h1 - h0) / high)); face(s, (i, j) => CLAD[floor(hash(i + near(p[0] * 7), j + near(h0 * 3)) * 4)], [[...p, h0], [...q, h0], [...q, h1], [...p, h1]].map((c) => M(...c)), M(...out), n, k); };

export function building(K) {
  const s = K.shape(), light = K.shape(), T = tools(K), { at, face, arms, box, bar, lathe } = T, U = (u, v, h) => [u, v, h], BASE = -2.2;
  const { u: W, v: D, under, top } = HALL;
  // The hall: a rough gray box that rests on columns at its east corner, over dark glass set back behind them.
  box(light, U, ROUGH, W, 0, 0, D, BASE, top, "d"); box(s, U, ROUGH, W, 0, 0, D, under, top - 0.02, "td", 6);
  for (const [q, o] of [[[[W, 0], [-12, 0]], [0, -1, 0]], [[[0, 12], [0, D]], [1, 0, 0]], [[[W, 0], [W, D]], [-1, 0, 0]], [[[W, D], [0, D]], [0, 1, 0]]]) face(s, ROUGH, [[...q[0], BASE], [...q[1], BASE], [...q[1], under], [...q[0], under]], o, 5);
  box(s, U, ROOF, W + 0.4, -0.4, 0.4, D - 0.4, top - 0.4, top - 0.35, "oifbd"); for (const [u0, u1, v0, v1] of [[W, 0, 0, 0.4], [W, 0, D - 0.4, D], [W, W + 0.4, 0.4, D - 0.4], [-0.4, 0, 0.4, D - 0.4]]) box(s, U, ROUGH, u0, u1, v0, v1, top - 0.4, top, "d");
  for (const { M } of arms) {
    face(s, "concrete #a08d78", [M(0, 0, under), M(0, 12, under), M(-1.7, 12, under), M(-1.7, 1.7, under)], [0, 0, -1], 6); face(s, WALK, [M(0, 0, 0.01), M(0, 12, 0.01), M(-1.7, 12, 0.01), M(-1.7, 1.7, 0.01)], [0, 0, 1], 4);
    face(s, GLASS, [M(-1.7, 1.7, 0), M(-1.7, 12, 0), M(-1.7, 12, under), M(-1.7, 1.7, under)], M(1, 0, 0), 5, 2); for (let k = 0; k <= 7; k++) box(s, M, k % 2 ? "metal #3d3730" : COLUMN, -1.7, k % 2 ? -1.62 : -1.5, 1.7 + k * 1.45 - 0.05, 1.7 + k * 1.45 + (k % 2 ? 0.05 : 0.2), 0, under, "itd"); bar(s, M, "metal #3d3730", [-1.62, 1.7, 2.6], [-1.62, 12, 2.6], 0.09);
    face(s, ROUGH, [M(-1.7, 12, 0), M(0, 12, 0), M(0, 12, under), M(-1.7, 12, under)], M(0, -1, 0), 1, 3); for (const b of [6.35]) lathe(s, COLUMN, ...M(-0.36, b, 0), [[0.29, 0], [0.29, 3.4], [0.29, under]]);
  }
  lathe(s, COLUMN, -0.36, 0.36, [[0.29, 0], [0.29, 3.4], [0.29, under]]);
  // On the hall: the white ladder up from the wing's roof, and the pale duct on the side of the boulevard.
  for (const v of [13.2, 13.8]) s.bar(FRAME, at(0.22, v, TOP), at(0.22, v, top + 0.9), 0.07); for (let k = 0; k < 15; k++) s.bar(FRAME, at(0.22, 13.2, TOP + 0.3 + k * 0.33), at(0.22, 13.8, TOP + 0.3 + k * 0.33), 0.04);
  for (const u of [-16.9, -15.9]) s.bar("metal #dcd8d0", at(u, -0.3, TOP), at(u, -0.3, 10.4), 0.4); s.bar("metal #dcd8d0", at(-17.1, -0.3, 10.5), at(-15.7, -0.3, 10.5), 0.4);

  for (const { M, south, end } of arms) {
    // How far the wing runs back, where it meets the hall, and the taller part on its roof. The satellites' heights give these.
    const L = south ? 67 : 73, a0 = south ? 4.6 : 0, P = south ? [4.9, 16.9, 17.6, 50] : [0.6, 16.9, 16, 60], bay = 26;
    { const d = end + 1.9; box(light, M, PLAIN, a0, FACE, d, L, BASE, TOP, "d"); box(light, M, PLAIN, 0, INNER, end - 0.3, d, BASE, TOP, "db"); box(light, M, PLAIN, EDGE - 0.2, FACE, end - 0.2, d, BASE, TOP, "db"); box(light, M, PENT, ...P, TOP, 11, "d"); if (south) box(light, M, PLAIN, 0, a0, d, bay, BASE, TOP, "dof"); }
    // Its front toward the forecourt, from the garden to the street: a painted band over blades, dark glass, the way in, a stone band over blades and a plain stone wall.
    const band = under, half = FACE - 1.45;
    box(s, M, EARTH, 0, 8.7, end, end + 0.75, band, TOP, "b", 3); fins(s, T, M, 0.15, 8.7, end, 0, band, 13); box(s, M, GLASS, 8.7, 11.1, end - 0.5, end + 0.7, 0, SOFFIT, "bd", 2); for (let k = 0; k <= 4; k++) bar(s, M, BLACK, [8.7 + k * 0.6, end - 0.52, 0], [8.7 + k * 0.6, end - 0.52, SOFFIT], 0.07); box(s, M, EARTH, 8.7, INNER, end, end + 0.7, SOFFIT, TOP, "bd");
    const E = end + 2.6; face(s, WALK, [M(INNER, end - 0.1, 0.012), M(EDGE, end - 0.1, 0.012), M(EDGE, E, 0.012), M(INNER, E, 0.012)], [0, 0, 1], 3, 2); face(s, CEIL, [M(INNER, end, SOFFIT), M(EDGE, end, SOFFIT), M(EDGE, E, SOFFIT), M(INNER, E, SOFFIT)], [0, 0, -1], 3, 2);
    for (const [a, o] of [[INNER + 0.1, 1], [EDGE + 0.1, -1]]) face(s, PENT, [M(a, end, 0), M(a, E, 0), M(a, E, SOFFIT), M(a, end, SOFFIT)], M(o, 0, 0), 2, 3);
    face(s, PENT, [M(INNER, E, 4.35), M(EDGE + 0.1, E, 4.35), M(EDGE + 0.1, E, SOFFIT), M(INNER, E, SOFFIT)], M(0, -1, 0), 4, 2); face(s, GLASS, [M(INNER, E, 0), M(EDGE + 0.1, E, 0), M(EDGE + 0.1, E, 4.35), M(INNER, E, 4.35)], M(0, -1, 0), 4, 2); box(s, M, CEIL, INNER + 0.1, EDGE + 0.1, E - 0.35, E, 2.88, 3.12, "b", 3);
    box(s, M, GLASS, 13.4, 16.6, E - 0.05, E, 4.4, 5.85, "b"); for (const h of [4.4, 5.85]) bar(s, M, FRAME, [13.4, E - 0.06, h], [16.6, E - 0.06, h], 0.07); for (const a of [13.4, 15, 16.6]) bar(s, M, FRAME, [a, E - 0.06, 4.4], [a, E - 0.06, 5.85], 0.07);
    bar(s, M, FRAME, [INNER + 0.2, E - 0.06, 2.12], [EDGE, E - 0.06, 2.12], 0.08); for (let k = 0; k <= 6; k++) bar(s, M, FRAME, [INNER + 0.3 + k * 0.95, E - 0.06, 0], [INNER + 0.3 + k * 0.95, E - 0.06, 2.12], 0.07);
    clad(s, T, M, [EDGE, end], [FACE, end], SOFFIT, TOP, [0, -1, 0]); fins(s, T, M, EDGE + 0.15, half, end, -0.4, SOFFIT, 5); face(s, PLAIN, [M(EDGE, end, SOFFIT), M(half, end, SOFFIT), M(half, end + 0.7, SOFFIT), M(EDGE, end + 0.7, SOFFIT)], [0, 0, -1]); clad(s, T, M, [half, end], [FACE, end], BASE, SOFFIT, [0, -1, 0], 0.72);
    // The long side: stone at the corner, then plain wall in shallow panels. No photo shows more than its first meters.
    clad(s, T, M, [FACE, end], [FACE, end + 2.6], BASE, TOP, [1, 0, 0]); face(s, PLAIN, [M(FACE, end + 2.6, 7), M(FACE, L, 7), M(FACE, L, TOP), M(FACE, end + 2.6, TOP)], M(1, 0, 0), 9); const n = south ? 9 : 10;
    for (let k = 0; k < n; k++) { const b = (x) => mix(end + 2.6, L, (k + x) / n); face(s, "paint #cdb496", [M(FACE - 0.18, b(0), BASE), M(FACE - 0.18, b(1), BASE), M(FACE - 0.18, b(1), 7), M(FACE - 0.18, b(0), 7)], M(1, 0, 0), 2, 2); box(s, M, PLAIN, FACE - 0.18, FACE, b(1) - 0.45, b(1), BASE, 7, "itd"); }
    face(s, PLAIN, [M(FACE - 0.18, end + 2.6, 7), M(FACE - 0.18, L, 7), M(FACE, L, 7), M(FACE, end + 2.6, 7)], [0, 0, -1], 4); if (south) box(s, M, "dull #4a3527", FACE - 0.18, FACE - 0.1, end + 3.1, end + 4.1, -0.4, 1.9, "id");
    face(s, PLAIN, [M(a0, L, BASE), M(FACE, L, BASE), M(FACE, L, TOP), M(a0, L, TOP)], M(0, 1, 0), 3); for (const [b0, b1, a] of south ? [[end, bay, 0], [bay, L, a0]] : [[HALL.v, L, 0]]) face(s, PLAIN, [M(a, b0, BASE), M(a, b1, BASE), M(a, b1, TOP), M(a, b0, TOP)], M(-1, 0, 0), 4); if (south) face(s, PLAIN, [M(0, bay, BASE), M(a0, bay, BASE), M(a0, bay, TOP), M(0, bay, TOP)], M(0, 1, 0));
    // The roof inside its low wall, and the taller plain part.
    for (const [x0, x1, y0, y1] of south ? [[0, a0, end + 0.3, bay], [a0, FACE - 0.3, end + 0.3, L]] : [[0, FACE - 0.3, end + 0.3, L]]) face(s, ROOF, [M(x0, y0, TOP - 0.3), M(x1, y0, TOP - 0.3), M(x1, y1, TOP - 0.3), M(x0, y1, TOP - 0.3)], [0, 0, 1], 2, 5);
    for (const [x0, x1, y0, y1] of [[0, FACE, end, end + 0.3], [FACE - 0.3, FACE, end + 0.3, L], [a0, FACE - 0.3, L - 0.3, L]]) box(s, M, PLAIN, x0, x1, y0, y1, TOP - 0.3, TOP + 0.02, "d");
    box(s, M, PENT, ...P, TOP - 0.3, 11, "d", 4); for (const [x0, x1, y0, y1] of [[P[0], P[1], P[2], P[2] + 0.25], [P[1] - 0.25, P[1], P[2], P[3]], [P[0], P[1], P[3] - 0.25, P[3]], [P[0], P[0] + 0.25, P[2], P[3]]]) box(s, M, PENT, x0, x1, y0, y1, 11, 11.14, "d");
  }
  // A lower plain building behind the hall, on the satellites' heights.
  for (const t of [s, light]) box(t, U, "concrete #bfb39f", -37, 0, 47.5, 61.5, BASE, 7.6, "d");
  // What stops people: the hall with the columns under its corner, and each wing with its way in left open as far as the glass doors. The portico is open, so people walk there.
  const spot = (a) => { const [x, , y] = at(...a); return [K.LAT - y / K.KY, K.LON + x / K.KX].map((v) => near(v * 1e7) / 1e7); }, column = (u, v) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => [u + x * 0.29, v + y * 0.29]);
  const wings = arms.map(({ M, south, end }) => { const E = end + 2.6, L = south ? 67 : 73, a0 = south ? 4.6 : 0; return [[0, end], [8.7, end], [8.7, end - 0.5], [INNER + 0.1, end - 0.5], [INNER + 0.1, E], [EDGE, E], [EDGE, end], [FACE, end], [FACE, L], [a0, L], ...(south ? [[a0, 26], [0, 26]] : [])].map(([a, b]) => M(a, b, 0)); });
  const houses = [[[W, 0], [-12, 0], [-12, 1.7], [-1.7, 1.7], [-1.7, 12], [0, 12], [0, D], [W, D]], ...wings, [[-37, 47.5], [0, 47.5], [0, 61.5], [-37, 61.5]], column(-0.36, 0.36), column(-0.36, 6.35), column(-6.35, 0.36)].map((r) => r.map(([u, v]) => spot([u, v, 0])));
  return { s, light, houses, at: T.f.flat([FACE, 73]) };
}

// ---------------------------------------------------------------- plants
/** Leaves with directions of their own, so a crown looks round and soft in the light. */
function plants(s, l, T) {
  const { K, at } = T, dirs = s.normals;
  const leaf = (m, q, n) => { const w = q.map((p) => at(...p)), d = K.sub(at(...n), at(0, 0, 0)), z = hypot(...d) || 1, e = d.map((v) => v / z), c = K.cross(K.sub(w[1], w[0]), K.sub(w[2], w[0])), o = c[0] * e[0] + c[1] * e[1] + c[2] * e[2] < 0 ? [...w].reverse() : w; if (!dirs.has(m)) dirs.set(m, []); for (let i = 2; i < o.length; i++) { s.tri(m, o[0], o[i - 1], o[i]); dirs.get(m).push(...e, ...e, ...e); } };
  /** A round crown of loose leaf cards around a dark heart. */
  const crown = (tones, [u, v, h], [r, rh], n, size, seed) => {
    for (let k = 0; k < n; k++) {
      const z = 1 - 2 * ((k + 0.5) / n), w = k * 2.39996 + seed, q = Math.sqrt(1 - z * z), far = 0.6 + 0.48 * hash(k, seed), d = [q * cos(w), q * sin(w), z], c = [u + d[0] * r * far, v + d[1] * r * far, h + d[2] * rh * far], a = size * (0.7 + 0.6 * hash(k, seed + 1)), t = hash(k, seed + 2) * 6.28;
      const x = [cos(t), sin(t), 1.1 * (hash(k, seed + 3) - 0.5)], y = [-sin(t) * 0.75, cos(t) * 0.75, 1.5 * (hash(k, seed + 4) - 0.4)], p = (i, j) => c.map((o, g) => o + a * (x[g] * i + y[g] * j));
      leaf(tones[floor(hash(k, seed + 5) * tones.length)], [p(-1, -0.1), p(0, -0.62), p(1, 0.1), p(0, 0.62)], [d[0], d[1], d[2] * 0.8 + 0.45]);
    }
  };
  /** One arching frond: a rib with leaflets that hang to both sides. */
  const frond = (m, [u, v, h], w, L, up, wide, drop = 1) => { const X = (t, e, o = 0) => [u + cos(w) * L * t * (1 - 0.12 * t * t) - sin(w) * e, v + sin(w) * L * t * (1 - 0.12 * t * t) + cos(w) * e, h + up * L * t - drop * L * 0.62 * t * t - o], S = 5; for (let k = 0; k < S; k++) { const [t, r] = [k / S, (k + 1) / S], e0 = wide * sin(PI * min(1, t * 0.85 + 0.12)), e1 = k === S - 1 ? 0.03 : wide * sin(PI * min(1, r * 0.85 + 0.12)); for (const g of [-1, 1]) leaf(m, [X(t, 0), X(r, 0), X(r, g * e1, e1 * 0.65), X(t, g * e0, e0 * 0.65)], [cos(w) * 0.3 - sin(w) * g * 0.45, sin(w) * 0.3 + cos(w) * g * 0.45, 1]); } };
  const trunk = (m, pts, r0, r1, n = 6) => { for (let i = 0; i + 1 < pts.length; i++) { const q = (p, r) => many(n, (k) => at(p[0] + r * cos((k / n) * 2 * PI), p[1] + r * sin((k / n) * 2 * PI), p[2])), a = q(pts[i], mix(r0, r1, i / (pts.length - 1))), b = q(pts[i + 1], mix(r0, r1, (i + 1) / (pts.length - 1))); for (let k = 0; k < n; k++) s.quad(m, a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]); } };
  const far = (m, [u, v, h], r, rh) => l.skin(m, [[1, -0.3], [0.45, 0.7]].map(([e, y]) => many(4, (k) => at(u + r * e * cos((k / 4) * 2 * PI), v + r * e * sin((k / 4) * 2 * PI), h + rh * y))));
  return {
    crown, frond, trunk, far,
    /** A slim palm. `lean` moves its top, and `white` is the painted foot of the palms by the street. */
    palm(u, v, h, high, L, n, seed, { lean = [0, 0], white = false, r = 0.13 } = {}) {
      const p = (t) => [u + lean[0] * t, v + lean[1] * t, h + high * t], tip = p(1); trunk(BARK, [p(0), p(0.35), p(0.7), p(0.93)], r * 1.3, r); trunk("planting #6f8c4c", [p(0.9), p(1.02)], r, r * 0.6); if (white) trunk("paint #dedbd2", [p(0), [...p(0.13)]], r * 1.42, r * 1.36);
      for (let k = 0; k < n; k++) frond(FROND[k % 3], tip, k * 2.4 + seed, L * (0.85 + 0.25 * hash(k, seed)), [0.95, 0.5, 0.1][k % 3], L * 0.17, 1.05); for (const [x, y] of [[r, 0], [0, r]]) l.quad(BARK, ...[[p(0), -1], [p(0), 1], [tip, 1], [tip, -1]].map(([c, o]) => at(c[0] + o * x, c[1] + o * y, c[2]))); far(FROND[0], [tip[0], tip[1], tip[2] - 0.2], L * 0.75, L * 0.5);
    },
    /** A clump of arching leaves on short stems, as the arecas and low date palms are. */
    clump(u, v, h, stem, L, n, seed, stems = 1) { for (let j = 0; j < stems; j++) { const w = (j / stems) * 6.28 + seed, o = stems > 1 ? 0.32 : 0, c = [u + o * cos(w) * 1.6, v + o * sin(w) * 1.6, h + stem * (0.8 + 0.3 * hash(j, seed))]; trunk(BARK, [[u + o * cos(w), v + o * sin(w), h], c], stems > 1 ? 0.05 : 0.14, stems > 1 ? 0.04 : 0.12, 5); for (let k = 0; k < n; k++) frond(FROND[(k + j) % 3], c, k * 2.4 + w, L * (0.8 + 0.3 * hash(k, seed + j)), [1.15, 0.75, 0.35][k % 3], L * 0.16, 1.15); } },
    /** Stems with a few round clusters of leaves. */
    tree(u, v, h, high, r, seed, stems, parts, size) { trunk(BARK, [[u, v, h], [u, v, h + high * 0.12]], 0.28, 0.22); for (let k = 0; k < parts; k++) { const w = k * 2.4 + seed, d = k ? r * (0.38 + 0.3 * hash(k, seed)) : 0, c = [u + d * cos(w), v + d * sin(w), h + high * (k ? 0.52 + 0.22 * hash(k, seed + 1) : 0.78)], q = r * (0.42 + 0.12 * hash(k, seed + 2)); if (k < stems) trunk(BARK, [[u, v, h + high * 0.08], [mix(u, c[0], 0.45), mix(v, c[1], 0.45), mix(h + high * 0.1, c[2], 0.55)], [...c.slice(0, 2), c[2] - q * 0.3]], 0.13, 0.05, 5); crown(LEAF, c, [q, q * 0.8], near(170 * q), size, seed + k * 3); } l.bar(BARK, at(u, v, h), at(u, v, h + high * 0.5), 0.4); far(LEAF[0], [u, v, h + high * 0.6], r, high * 0.42); },
    /** A clipped hedge between two spots: a dark body with leaves on it. */
    hedge(p, q, h, high, wide, tones = LEAF) { const l0 = hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / l0, (q[1] - p[1]) / l0], n = [-d[1], d[0]], X = (x, y, z) => [p[0] + d[0] * x + n[0] * y, p[1] + d[1] * x + n[1] * y, h + z]; const m = tones[0]; for (const y of [-1, 1]) leaf(m, [X(0, (y * wide) / 2, 0), X(l0, (y * wide) / 2, 0), X(l0, y * wide * 0.44, high), X(0, y * wide * 0.44, high)], [n[0] * y, n[1] * y, 0.5]); leaf(m, [X(0, -wide * 0.44, high), X(l0, -wide * 0.44, high), X(l0, wide * 0.44, high), X(0, wide * 0.44, high)], [0, 0, 1]); for (const x of [0, l0]) leaf(m, [X(x, -wide / 2, 0), X(x, wide / 2, 0), X(x, wide * 0.44, high), X(x, -wide * 0.44, high)], [d[0] * (x ? 1 : -1), d[1] * (x ? 1 : -1), 0.4]);
      for (let k = 0; k < l0 * 11; k++) { const x = hash(k, l0) * l0, g = hash(k, 3) * 3, y = g < 1 ? -wide * 0.47 : g < 2 ? wide * 0.47 : (hash(k, 5) - 0.5) * wide * 0.9, z = g < 2 ? high * (0.15 + 0.85 * hash(k, 7)) : high, a = 0.13 + 0.09 * hash(k, 8), t = hash(k, 9) * 6.28; leaf(tones[floor(hash(k, 11) * tones.length)], [X(x - a * cos(t), y, z - a * sin(t) * 0.5), X(x, y - a * 0.6, z), X(x + a * cos(t), y, z + a * sin(t) * 0.7), X(x, y + a * 0.6, z + 0.05)], [n[0] * (g < 1 ? -1 : g < 2 ? 1 : 0), n[1] * (g < 1 ? -1 : g < 2 ? 1 : 0), 0.7]); } },
  };
}

// ---------------------------------------------------------------- the portico, its steps, garden and forecourt
export function portico(K) {
  const s = K.shape(), light = K.shape(), T = tools(K), { at, land, face, arms, box, bar, lathe } = T, floors = []; s.normals = new Map();
  const G = plants(s, light, T), walk = (width, ...line) => floors.push({ width, line: line.map(([u, v, h]) => { const [x, , z] = at(u, v, 0); return [x, -z, FLOOR + h]; }) });
  /** The forecourt falls a little from the steps to the street, and never dips under the map's own ground. */
  const slope = (u, v) => max(LOW - FALL * max(0, -FOOT - v, u - FOOT), land(u, v) + 0.07), nose = (k) => NOSE + TREAD * k;

  for (const { M, south, end } of arms) {
    const START = -EDGE, stop = south ? 0.3 : -1.45;
    // The canopy: a deep plain edge with a thin dark line under it, a pale ceiling, and a roof behind a low rim. The corners meet at 45 degrees.
    for (const t of [s, light]) {
      const fine = t === s, n = fine ? 8 : 1; face(t, EARTH, [M(EDGE, START, SOFFIT), M(EDGE, end, SOFFIT), M(EDGE, end, TOP), M(EDGE, START, TOP)], M(1, 0, 0), n); face(t, EARTH, [M(INNER, -INNER, SOFFIT), M(INNER, end, SOFFIT), M(INNER, end, TOP), M(INNER, -INNER, TOP)], M(-1, 0, 0), fine ? 6 : 1);
      face(t, CEIL, [M(INNER, -INNER, SOFFIT), M(INNER, end, SOFFIT), M(EDGE, end, SOFFIT), M(EDGE, START, SOFFIT)], [0, 0, -1], fine ? 12 : 1, fine ? 4 : 1); face(t, ROOF, [M(INNER, -INNER, TOP), M(INNER, end, TOP), M(EDGE, end, TOP), M(EDGE, START, TOP)], [0, 0, 1], fine ? 4 : 1);
    }
    for (const [a, o] of [[EDGE + 0.004, 1], [INNER - 0.004, -1]]) face(s, DRIP, [M(a, -a, SOFFIT), M(a, end, SOFFIT), M(a, end, SOFFIT + 0.045), M(a, -a, SOFFIT + 0.045)], M(o, 0, 0), 4); face(s, COPE, [M(EDGE + 0.02, START, TOP - 0.05), M(EDGE + 0.02, end, TOP - 0.05), M(EDGE + 0.02, end, TOP + 0.02), M(EDGE + 0.02, START, TOP + 0.02)], M(1, 0, 0), 2);
    // Five columns to a side on the outside and four behind them. The corner ones are shared.
    const shaft = (t, a, b) => { const [u, v] = M(a, b, 0); if (t === s) lathe(s, "paint #dca979", u, v, [[R, -0.02], [R, 1.7], [R, 3.4], [R, 5.1], [R, SOFFIT]], 16); else lathe(light, COLUMN, u, v, [[R, 0], [R, SOFFIT]], 4); };
    for (const t of [s, light]) { for (let i = south ? 0 : 1; i < 5; i++) shaft(t, OUT, -OUT + GAP * i); for (let i = south ? 0 : 1; i < 4; i++) shaft(t, IN, -IN + GAP * i); }
    // Round lamps in the ceiling, small spotlights on the edge and floodlights on arms above it.
    for (let i = south ? 0 : 1; i < 5; i++) { const [u, v] = M(14.05, -14.05 + 5.75 * i, 0), ring = (r, h) => many(12, (k) => at(u + r * cos((k / 12) * 2 * PI), v + r * sin((k / 12) * 2 * PI), h)); for (const [m, r0, r1, h] of [["metal #4c4238", 0.17, 0.25, SOFFIT - 0.03], [LAMP, 0, 0.17, SOFFIT - 0.02]]) { const [p, q] = [ring(r0, h), ring(r1, h)]; for (let k = 0; k < 12; k++) { const j = (k + 1) % 12; if (r0) s.quad(m, q[j], q[k], p[k], p[j]); else s.tri(m, at(u, v, h), q[j], q[k]); } } face(light, LAMP, [[u - 0.17, v - 0.17, SOFFIT - 0.03], [u + 0.17, v - 0.17, SOFFIT - 0.03], [u + 0.17, v + 0.17, SOFFIT - 0.03], [u - 0.17, v + 0.17, SOFFIT - 0.03]], [0, 0, -1]); }
    for (const b of south ? [-10.9, 1, 6.6] : [-4.8, 1.2, 7]) { bar(s, M, "metal #55473a", [EDGE, b, 7.42], [EDGE + 0.28, b, 7.42], 0.09); bar(s, M, "metal #55473a", [EDGE + 0.28, b - 0.22, 7.4], [EDGE + 0.28, b + 0.2, 7.4], 0.17); bar(s, M, LAMP, [EDGE + 0.28, b - 0.23, 7.4], [EDGE + 0.28, b - 0.22, 7.4], 0.13); }
    for (const b of south ? [-15, -7.4, -0.5] : [-0.8, 6]) { bar(s, M, "metal #8d8a84", [EDGE - 0.1, b, TOP - 0.1], [EDGE + 0.75, b, TOP + 0.5], 0.045); bar(s, M, "metal #8d8a84", [EDGE + 0.7, b - 0.13, TOP + 0.45], [EDGE + 0.7, b + 0.13, TOP + 0.45], 0.2, 0.13); bar(s, M, LAMP, [EDGE + 0.7, b - 0.1, TOP + 0.375], [EDGE + 0.7, b + 0.1, TOP + 0.375], 0.14, 0.02); }

    // The floor, and six steps that turn the corner. Each tread stands out a little over rough brown stone.
    for (const t of [s, light]) face(t, WALK, [M(INNER, -INNER, 0), M(INNER, end, 0), M(NOSE, end, 0), M(NOSE, -NOSE, 0)], [0, 0, 1], t === s ? 12 : 1, t === s ? 4 : 1);
    face(light, STEP, [M(NOSE, -NOSE, 0), M(NOSE, stop, 0), M(FOOT, stop, LOW), M(FOOT, -FOOT, LOW)], M(1, 0, 1));
    for (let k = 0; k < STEPS; k++) {
      const a = nose(k), h = -RISE * k, b = k ? stop : south ? 0.3 : end, n = near((stop + a) / 0.95);
      if (k) face(s, STEP, [M(a - TREAD - 0.05, -a + TREAD + 0.05, h), M(a - TREAD - 0.05, b, h), M(a, b, h), M(a, -a, h)], [0, 0, 1], 5);
      face(s, STEP, [M(a, -a, h - 0.045), M(a, stop, h - 0.045), M(a, stop, h), M(a, -a, h)], M(1, 0, 0), 3); face(s, BLACK, [M(a - 0.035, -a, h - 0.045), M(a - 0.035, stop, h - 0.045), M(a, stop, h - 0.045), M(a, -a, h - 0.045)], [0, 0, -1]);
      face(s, (i) => RISER[floor(hash(i + (south ? 0 : 50), k) * 4)], [M(a - 0.035, -a + 0.035, h - (k === STEPS - 1 ? 0.5 : RISE)), M(a - 0.035, stop, h - (k === STEPS - 1 ? 0.5 : RISE)), M(a - 0.035, stop, h - 0.045), M(a - 0.035, -a + 0.035, h - 0.045)], M(1, 0, 0), n);
    }
    // The low stone wall that runs out from the fourth column to the street, falls beside the steps, and turns along the planted ground.
    const b0 = south ? 0.3 : 0.75, wall = south ? STREET : SIDE, back = south ? 26 : 24, W = 0.36, line = [[NOSE - 0.25, 0.36], [20.3, 0.36], [24.6, -0.3], [wall, -0.3]], low = (a, b) => land(...M(a, b, 0).slice(0, 2)) - 0.35;
    for (let i = 0; i + 1 < line.length; i++) {
      const [[p, h], [q, g]] = [line[i], line[i + 1]], n = max(1, near((q - p) / 0.62)); for (const t of [s, light]) { const fine = t === s, m = fine ? (x, y) => CLAD[floor(hash(x + i * 9, y + wall) * 4)] : CLAD[0]; for (const [b, o] of [[b0, -1], [b0 + W, 1]]) face(t, m, [M(p, b, -1.75), M(q, b, -1.75), M(q, b, g), M(p, b, h)], M(0, o, 0), fine ? n : 1, fine ? 4 : 1); }
      face(s, COPE, [M(p, b0 - 0.03, h + 0.03), M(q, b0 - 0.03, g + 0.03), M(q, b0 + W + 0.03, g + 0.03), M(p, b0 + W + 0.03, h + 0.03)], [0, 0, 1]); face(s, COPE, [M(p, b0 - 0.03, h - 0.03), M(q, b0 - 0.03, g - 0.03), M(q, b0 - 0.03, g + 0.03), M(p, b0 - 0.03, h + 0.03)], M(0, -1, 0));
    }
    for (const t of [s, light]) { const fine = t === s, m = fine ? (x, y) => CLAD[floor(hash(x + 31, y + wall) * 4)] : CLAD[0]; face(t, m, [M(wall, b0, -1.9), M(wall, back, -1.9), M(wall, back, -0.3), M(wall, b0, -0.3)], M(1, 0, 0), fine ? 36 : 1, fine ? 4 : 1); face(t, m, [M(FACE, back, -1.9), M(wall, back, -1.9), M(wall, back, -0.3), M(FACE, back, -0.3)], M(0, 1, 0), fine ? 14 : 1, fine ? 4 : 1); }
    box(s, M, COPE, wall - W, wall + 0.03, b0, back, -0.3, -0.27, "d"); box(s, M, COPE, FACE, wall, back - W, back + 0.03, -0.3, -0.27, "d");
    // Lawn behind the wall, up to the canopy and the wing.
    for (const t of [s, light]) { face(t, LAWN, [M(NOSE - 0.4, b0 + W, -0.42), M(wall - W, b0 + W, -0.42), M(wall - W, end, -0.42), M(NOSE - 0.4, end, -0.42)], [0, 0, 1], t === s ? 5 : 1, t === s ? 4 : 1); face(t, LAWN, [M(FACE, end, -0.42), M(wall - W, end, -0.42), M(wall - W, back - W, -0.42), M(FACE, back - W, -0.42)], [0, 0, 1], t === s ? 3 : 1, t === s ? 4 : 1); }
    face(s, WALK, [M(NOSE - 0.4, b0, -0.5), M(NOSE - 0.4, end, -0.5), M(NOSE - 0.4, end, 0), M(NOSE - 0.4, b0, 0)], M(1, 0, 0), 3); walk(wall - NOSE - 3, M((NOSE + wall) / 2 + 0.4, b0 + 1.6, -0.42), M((NOSE + wall) / 2 + 0.4, end - 1, -0.42)); walk(wall - FACE - 2.4, M((FACE + wall) / 2, end - 1, -0.42), M((FACE + wall) / 2, back - 1.4, -0.42));

    // The garden between the canopy and the hall: soil, a clipped hedge along the floor's edge, and paving beside the hall.
    for (const t of [s, light]) face(t, t === s ? SOIL : LAWN, [M(1.9, -4.4, 0.02), M(INNER, -4.4, 0.02), M(INNER, end, 0.02), M(1.9, end, 0.02)], [0, 0, 1], t === s ? 4 : 1, t === s ? 6 : 1);
    face(s, WALK, [M(0, -4.4, 0), M(1.9, -4.4, 0), M(1.9, end, 0), M(0, end, 0)], [0, 0, 1], 2, 5); face(s, WALK, [M(0, 0, 0), M(0, -4.4, 0), M(INNER, -4.4, 0), M(INNER, -INNER, 0)], [0, 0, 1], 4, 4);
    G.hedge(M(10.65, -4, 0).slice(0, 2), M(10.65, end - 0.8, 0).slice(0, 2), 0.02, 0.38, 0.55); G.hedge(M(2.3, -4.2, 0).slice(0, 2), M(10.4, -4.2, 0).slice(0, 2), 0.02, 0.38, 0.5);
    // Where people walk.
    const w = EDGE - INNER; walk(w - 0.6, M((EDGE + INNER) / 2 + 0.2, south ? -EDGE + 0.6 : -INNER - 1, 0), M((EDGE + INNER) / 2 + 0.2, end + 2.2, 0)); walk(9.4, M(5.4, -9.4, 0), M(5.4, end - 1, 0)); const mid = (stop - NOSE) / 2; walk(stop + NOSE - 1.4, M(NOSE - 0.3, mid, 0), M(FOOT + 0.35, mid, LOW)); for (const [o, k] of [[1.1, 1], [3, 3]]) walk(2, M(NOSE + o, -NOSE - o - 0.1, 0).map((c, i) => (i === 2 ? -RISE * k : c)), M(FOOT + 0.35, -NOSE - o, LOW));
  }

  // The fountain on the inside of the corner: stone blocks at its corners, pale tiles between them, and one low jet.
  { const p = 6.6, q = 10.75, c = (p + q) / 2, U = (u, v, h) => [u, -v, h], Q = 1.15;
    box(s, U, "paint #ded6c6", p + 0.09, q - 0.09, p + 0.09, q - 0.09, 0, SEAT - 0.07, "td", 3); box(light, U, "paint #ded6c6", p, q, p, q, 0, SEAT, "d"); for (const [x0, x1, y0, y1] of [[p, q, p, p + 0.35], [p, q, q - 0.35, q], [p, p + 0.35, p + 0.35, q - 0.35], [q - 0.35, q, p + 0.35, q - 0.35]]) face(s, "paint #e6dfd1", [U(x0, y0, SEAT - 0.07), U(x1, y0, SEAT - 0.07), U(x1, y1, SEAT - 0.07), U(x0, y1, SEAT - 0.07)], [0, 0, 1]);
    for (const u of [p, q - Q]) for (const v of [p, q - Q]) { box(s, U, CLAD[1], u, u + Q, v, v + Q, 0, SEAT - 0.06, "td"); box(s, U, COPE, u - 0.05, u + Q + 0.05, v - 0.05, v + Q + 0.05, SEAT - 0.06, SEAT + 0.01, ""); }
    face(s, "glass #5f8f98", [U(p + 0.3, p + 0.3, SEAT - 0.1), U(q - 0.3, p + 0.3, SEAT - 0.1), U(q - 0.3, q - 0.3, SEAT - 0.1), U(p + 0.3, q - 0.3, SEAT - 0.1)], [0, 0, 1]); lathe(s, "paint #edf4f5", c, -c, [[0.035, 0.3], [0.045, 1.2], [0.02, 1.9]], 6, true); for (let k = 0; k < 26; k++) { const w = k * 2.4, t = hash(k, 2), r = 0.05 + 0.32 * t, h = 1.75 - 1.3 * t * t + 0.2 * hash(k, 6); s.bar("paint #edf4f5", at(c + r * cos(w), -c + r * sin(w), h), at(c + r * 1.12 * cos(w), -c + r * 1.12 * sin(w), h - 0.12), 0.018); }
  }

  // The forecourt: bands of gravel in squares of 2.87 m, filled with small tiles of baked clay.
  const CELL = 2.87, HALF = 0.21, F = 22.6, us = many(13, (k) => F + CELL * (3 - k)).filter((u) => u > -2.5).sort((a, b) => a - b), vs = us.map((u) => -u), X0 = 0.3 * -1, inside = (u0, u1, v0, v1) => [max(u0, X0), min(u1, SIDE), max(v0, -STREET), min(v1, 0.75)];
  const lay = (m, u0, u1, v0, v1, drop = 0) => { for (const [a, b, c, d] of [[u0, u1, v0, min(v1, -FOOT + 0.04)], [max(u0, FOOT - 0.04), u1, max(v0, -FOOT + 0.04), v1]]) { const [p, q, r, t] = inside(a, b, c, d); if (q - p < 0.02 || t - r < 0.02) continue; const y = (u, v) => [u, v, slope(u, v) - drop]; face(s, m, [y(p, r), y(q, r), y(q, t), y(p, t)], [0, 0, 1]); } };
  const lines = [-1.5, ...us, SIDE + 1], rows = [-STREET - 1, ...vs].sort((a, b) => a - b); rows.push(1.6);
  // A plain layer just below hides the hairlines between small pieces.
  for (let i = 0; i + 1 < lines.length; i++) for (let j = 0; j + 1 < rows.length; j++) lay(BAND, lines[i], lines[i + 1], rows[j], rows[j + 1], 0.025);
  for (let i = 0; i + 1 < lines.length; i++) for (let j = 0; j + 1 < rows.length; j++) {
    const [u0, u1, v0, v1] = [lines[i] + HALF, lines[i + 1] - HALF, rows[j] + HALF, rows[j + 1] - HALF]; if (v0 > -F && u0 < F) continue; const n = max(1, near((u1 - u0) / 0.49)), k = max(1, near((v1 - v0) / 0.49));
    for (let x = 0; x < n; x++) for (let y = 0; y < k; y++) lay(TILE[floor(hash(i * 17 + x, j * 13 + y) ** 1.3 * 4)], mix(u0, u1, x / n), mix(u0, u1, (x + 1) / n), mix(v0, v1, y / k), mix(v0, v1, (y + 1) / k));
  }
  lay(BAND, -1, F - HALF, HALF - F, 0.04 - FOOT); lay(BAND, FOOT - 0.04, F - HALF, HALF - F, 1); for (const u of us) for (let j = 0; j + 1 < rows.length; j++) lay(BAND, u - HALF, u + HALF, rows[j] + (j ? HALF : 0), rows[j + 1] - HALF); for (const v of vs) for (let i = 0; i + 1 < lines.length; i++) lay(BAND, i ? lines[i] - HALF : lines[i], lines[i + 1] - HALF, v - HALF, v + HALF);
  { const y = (u, v) => [u, v, slope(u, v)]; for (const q of [[[X0, -STREET], [FOOT, -STREET], [FOOT, -FOOT], [X0, -FOOT]], [[FOOT, -STREET], [SIDE, -STREET], [SIDE, -FOOT], [FOOT, -FOOT]], [[FOOT, -FOOT], [SIDE, -FOOT], [SIDE, 0.75], [FOOT, 0.75]]]) face(light, TILE[0], q.map((p) => y(...p)), [0, 0, 1], 2, 2);
    // Its stone curb toward the sidewalk.
    for (const [p, q, o] of [[[X0, -STREET], [SIDE, -STREET], [0, -1, 0]], [[SIDE, -STREET], [SIDE, 0.75], [1, 0, 0]]]) for (let k = 0; k < 10; k++) { const c = (t) => [mix(p[0], q[0], t), mix(p[1], q[1], t)], [a, b] = [c(k / 10), c((k + 1) / 10)], up = (e, h) => [...e, slope(...e) + h], w = (e) => [e[0] + o[0] * 0.3, e[1] + o[1] * 0.3]; face(s, COPE, [up(a, 0.02), up(b, 0.02), [...w(b), slope(...b) + 0.02], [...w(a), slope(...a) + 0.02]], [0, 0, 1]); face(s, RISER[1], [up(w(a), -0.7), up(w(b), -0.7), [...w(b), slope(...b) + 0.02], [...w(a), slope(...a) + 0.02]].map((e, i) => (i < 2 ? [e[0], e[1], slope(...(i ? b : a)) - 0.7] : e)), o); }
    for (let k = 0; k < 5; k++) { const u = 2.6 + k * 6.3; walk(4.8, y(u, -FOOT - 0.3), y(u, -STREET + 0.7)); } for (let k = 0; k < 4; k++) { const v = -19.8 + k * 5.4; walk(4, y(FOOT + 0.4, v), y(SIDE - 0.7, v)); } }

  // The ramp beside the steps, between its pale wall and the stone one, with steel rails on both sides.
  { const b0 = -1.45, b1 = 0.75, foot = slope(30, 0) + 0.02, line = [[NOSE - 0.02, 0], [23.4, -0.36], [24.8, -0.38], [30, foot]];
    for (let i = 0; i + 1 < line.length; i++) { const [[p, h], [q, g]] = [line[i], line[i + 1]]; for (const t of [s, light]) { face(t, CREAM, [[p, b0, h], [q, b0, g], [q, b1, g], [p, b1, h]], [0, 0, 1], t === s ? 3 : 1); face(t, CREAM, [[p, b0, -1.7], [q, b0, -1.7], [q, b0, g + 0.06], [p, b0, h + 0.06]], [0, -1, 0], t === s ? 3 : 1); } face(s, CREAM, [[p, b0, h + 0.06], [q, b0, g + 0.06], [q, b0 + 0.16, g + 0.06], [p, b0 + 0.16, h + 0.06]], [0, 0, 1]);
      for (const v of [b0 + 0.08, b1 - 0.1]) { for (const [y, w] of [[1.05, 0.055], [0.82, 0.03], [0.68, 0.03], [0.36, 0.03], [0.22, 0.03]]) s.bar(STEEL, at(p, v, h + y), at(q, v, g + y), w); const n = max(1, near((q - p) / 1.35)); for (let k = i ? 1 : 0; k <= n; k++) { const x = mix(p, q, k / n), y = mix(h, g, k / n); s.bar(STEEL, at(x, v, y), at(x, v, y + 1.05), 0.05); } } }
    walk(2, [NOSE - 0.5, -0.35, 0], [23.4, -0.35, -0.36], [24.8, -0.35, -0.38], [30.2, -0.35, foot]); }

  // Plants where the photos show them. In front of the south wing: a broad shade tree, two pairs of palms with white feet, a round bush, red-leaved hedges and arecas.
  const g = -0.42; G.tree(-6.4, -26.6, g, 10.6, 5, 3, 6, 12, 0.27); for (const [u, v, x, high, k] of [[-9.2, -31.4, -1.1, 6.2, 1], [-8.7, -31.2, 0.4, 6.8, 2], [-2.9, -31.4, -1.2, 6, 3], [-2.35, -31.2, 0.9, 5.6, 4]]) G.palm(u, v, g, high, 2.2, 13, k, { lean: [x, 0.2], white: true, r: 0.12 });
  G.crown(LEAF, [-6.8, -29.6, 0.25], [1.5, 0.95], 420, 0.14, 5); G.hedge([-10.8, -19, 0], [-1, -18.6, 0], g, 0.95, 0.9, RED); G.hedge([-1.4, -21.2], [-1.4, -24.6], g, 0.6, 0.8, RED); G.clump(-9.6, -19.8, g, 3.1, 2, 7, 1, 5); G.clump(-7.4, -20.4, g, 2.2, 1.7, 7, 4, 4); G.clump(-14.5, -24.3, g, 2.4, 1.8, 7, 2, 4); G.palm(-18.5, -26.5, g, 7, 2.4, 13, 9);
  // In front of the north wing: a tall palm, low date palms, a thicket and a cycad by the ramp.
  G.palm(21.7, 6.2, g, 8.1, 2.9, 16, 6, { lean: [0.2, 0], r: 0.17 }); G.clump(18.7, 3.4, g, 1.9, 1.9, 17, 3); G.clump(24, 3.6, g, 0.7, 1.6, 16, 8); G.tree(20.2, 4.4, g, 3.6, 1.9, 7, 4, 5, 0.2); G.tree(23.4, 8.2, g, 4, 1.9, 12, 4, 5, 0.22); G.clump(26.6, 6, g, 0.4, 1.3, 14, 2); G.palm(26.5, 16, g, 6.6, 2.4, 13, 11); G.hedge([18, 1.7], [29.8, 1.7], g, 0.42, 0.55); G.crown(LEAF, [28.6, 11, 0.1], [1.2, 0.8], 260, 0.14, 9);
  // In the garden: palms, arecas, a leafy tree on the south side, and balls of clipped green.
  G.palm(5.6, 9.4, 0, 6.2, 2.3, 14, 5); G.clump(8.6, 6.6, 0, 1.7, 1.7, 17, 6); G.clump(3.6, 3.4, 0, 1.2, 1.3, 9, 7, 3); G.crown(LEAF, [9.4, 10, 0.6], [0.75, 0.6], 90, 0.15, 3); G.crown(RED.slice(2), [8.2, 1.4, 0.35], [0.7, 0.45], 60, 0.15, 4);
  G.tree(-6.6, -5.6, 0, 7.4, 2.4, 8, 5, 8, 0.24); G.clump(-9.4, -8, 0, 2.2, 1.9, 7, 5, 4); G.clump(-2.4, -8.4, 0, 1.3, 1.5, 9, 9, 3); G.crown(LEAF, [-9, -4, 0.6], [0.9, 0.7], 100, 0.16, 6);
  // Low leaves that cover the soil of the garden, and a few taller ones among them.
  for (const { M, end } of arms) for (let k = 0; k < 30; k++) { const [u, v] = M(2.6 + 7.4 * hash(k, 21), mix(-3.4, end - 1, (k + 0.5) / 30), 0); if (k % 5 === 2) G.clump(u, v, 0, 0.35, 0.95 + 0.5 * hash(k, 23), 9, k); else G.crown(k % 7 === 3 ? RED : LEAF, [u, v, 0.18], [0.75, 0.42], 60, 0.13, k + 40); }
  return { s, light, floors, at: T.f.flat([SIDE, -STREET]) };
}
