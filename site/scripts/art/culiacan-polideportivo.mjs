// Polideportivo Juan S. Millán, for culiacan.mjs: the sports hall behind the pond of Parque Revolución, and its forecourt on Avenida Álvaro Obregón.
// The outline is from OpenStreetMap (way 189797832, ODbL), read in December 2026. What stands on it follows four photos of
// https://www.sinaloa360.com/avenida-alvaro-obregon/ (Miguel Angel Victoria / Sinaloa 360, CC BY 4.0): un-domingo-19 (west front), -26 (from the northwest corner), -27 (south wall behind the pond) and -28 (southwest corner).
// A camera was fitted to each one, with the outline's 51.5 m from north to south as the scale. Heights of the roofs that no photo shows follow Google Open Buildings 2.5D (CC BY 4.0).
// Left out: the bronze figures on both plinths, the murals, the emblem, lettering and posters. The panels, the plinth and the red glass stay blank. Keep them so.
// No open photo shows the east side or the roof from above, so they are plain.
import { plants } from "./culiacan-revolucion.mjs";

const { PI, sin, cos, min, max, abs, floor, round: whole, sqrt, hypot } = Math;
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); }, many = (n, f) => Array.from({ length: n }, (_, k) => f(k)), mix = (a, b, t) => a + (b - a) * t;
// The colored glass boxes are `metal`: it reflects in their own color, and after dark it has none of the lit windows that `glass` gets.
const PANEL = ["paint #a08b72", "paint #9a856b", "paint #a69178"], JOINT = "paint #6f5b47", WHITE = "paint #e9e7e1", FRAME = "metal #d3d7d6", ROOF = "concrete #cfc8ba", PLAIN = "concrete #cdbfa6", DARK = "glass #2f3a3a", PALE = "metal #a9c6bb", PALE_TOP = "metal #bfcdc2", CLEAR = "glass #63756f", INSIDE = "paint #dde3da";
const RED = ["metal #c30f1c", "metal #b80d18", "metal #cc1322"], RED_LOW = ["metal #960914", "metal #8b0811", "metal #a00b18"], RED_EDGE = "paint #7e1219", RED_SEAM = "paint #e08a88";
const SHEET = ["paint #bccdba", "paint #adc0ab"], SHEET_LOW = ["paint #a0b49f", "paint #90a68f"], WARM = ["paint #cdbf95", "paint #c2b388"], RIB = ["paint #d8cfc0", "paint #b9ae9d"], BEIGE = "concrete #c3a988", LEDGE = "concrete #d3c3a8", VAULT = "concrete #b9b2a6", SLAB = "stone #9d948f", SLAB_DARK = "stone #6f696b", SOIL = "dull #8a6a50", GRASS = "lawn #72883f", CURB = "stone #b7ac9b", GLOW = "lamp #fff4dc", POST = "metal #dfe4e6", BLUE = "paint #3f9fd0";
/** The slats of the south wall, from west to east: dark maroon and brown first, then more and more red, with a few in orange. */
const MAROON = "paint #4a2226", BROWN = "paint #86543a", BRIGHT = "paint #d0251f", DEEP = "paint #a01f24", ORANGE = "paint #c98a3c";

/** The hall stands on one level, close to the ground at its west doors. The map's ground falls from 0.4 m above it in the south to 0.8 m below it in the north, and the walls reach down to it. */
const LEVEL = 43.35, NORTH = -3.83, SOUTH = 47.67, EAST = 72.7;
/** Meters: `u` east of the west wall, `v` south of the brown wall's northwest corner, `h` above the hall's floor. */
function frame(K) {
  const NW = [3084.5, 509.8], e = [72.7 / 72.733, 2.2 / 72.733], d = [2.2 / 51.547, -51.5 / 51.547], flat = ([u, v]) => [NW[0] + e[0] * u + d[0] * (v - NORTH), NW[1] + e[1] * u + d[1] * (v - NORTH)];
  const P = (u, v, h) => { const [x, y] = flat([u, v]); return [x, LEVEL + h, -y]; }, G = (u, v) => K.ground(...flat([u, v])) - LEVEL;
  return { flat, P, G, on: (u, v, h) => P(u, v, G(u, v) + h), latlon: ([u, v]) => { const [x, y] = flat([u, v]); return [K.LAT + y / K.KY, K.LON + x / K.KX].map((q) => whole(q * 1e7) / 1e7); } };
}
/** Sides that face away from the hall: `w`, `s`, `e` and `n`. A side is drawn from meters along it, height and meters outward. */
const SIDES = { w: (at) => (a, h, o) => [at - o, a, h], e: (at) => (a, h, o) => [at + o, a, h], s: (at) => (a, h, o) => [a, at + o, h], n: (at) => (a, h, o) => [a, at - o, h] };
function pen(F, t) {
  /** A flat piece whose front faces the way of `n`, in the hall's own directions. */
  const face = (m, n, ...q) => { const [a, b, c] = q, x = [0, 1, 2].map((k) => b[k] - a[k]), y = [0, 1, 2].map((k) => c[k] - a[k]), up = [x[2] * y[1] - x[1] * y[2], x[0] * y[2] - x[2] * y[0], x[1] * y[0] - x[0] * y[1]], p = (up[0] * n[0] + up[1] * n[1] + up[2] * n[2] >= 0 ? q : [...q].reverse()).map((v) => F.P(...v)); for (let i = 2; i < p.length; i++) t.tri(m, p[0], p[i - 1], p[i]); };
  const box = (m, u0, u1, v0, v1, h0, h1, skip = "") => { const c = (u, v, h) => [u, v, h]; if (!skip.includes("w")) face(m, [-1, 0, 0], c(u0, v0, h0), c(u0, v1, h0), c(u0, v1, h1), c(u0, v0, h1)); if (!skip.includes("e")) face(m, [1, 0, 0], c(u1, v0, h0), c(u1, v1, h0), c(u1, v1, h1), c(u1, v0, h1)); if (!skip.includes("n")) face(m, [0, -1, 0], c(u0, v0, h0), c(u1, v0, h0), c(u1, v0, h1), c(u0, v0, h1)); if (!skip.includes("s")) face(m, [0, 1, 0], c(u0, v1, h0), c(u1, v1, h0), c(u1, v1, h1), c(u0, v1, h1)); if (!skip.includes("t")) face(m, [0, 0, 1], c(u0, v0, h1), c(u1, v0, h1), c(u1, v1, h1), c(u0, v1, h1)); if (!skip.includes("b")) face(m, [0, 0, -1], c(u0, v0, h0), c(u1, v0, h0), c(u1, v1, h0), c(u0, v1, h0)); };
  /** A side of the hall to draw on. */
  const side = (k, at) => { const S = SIDES[k](at), n = { w: [-1, 0, 0], e: [1, 0, 0], s: [0, 1, 0], n: [0, -1, 0] }[k], poly = (m, o, ...q) => face(m, n, ...q.map(([a, h]) => S(a, h, o))), pane = (m, a0, a1, h0, h1, o = 0) => poly(m, o, [a0, h0], [a1, h0], [a1, h1], [a0, h1]);
    /** A bar that stands `o1` proud of the side. */
    const slab = (m, a0, a1, h0, h1, o1, o0 = 0) => { const p = S(a0, h0, o0), q = S(a1, h1, o1); box(m, min(p[0], q[0]), max(p[0], q[0]), min(p[1], q[1]), max(p[1], q[1]), h0, h1, { w: "e", e: "w", s: "n", n: "s" }[k]); };
    return { S, poly, pane, slab }; };
  return { face, box, side };
}

/** The main vault, seen from the south: part of a circle whose west end comes down to the ground. `UNDER` is the lower edge of its rim, `OVER` the roof itself. */
const arc = (mid, crown, r) => (u) => crown - r + sqrt(max(0, r * r - (u - mid) ** 2)), UNDER = arc(39.3, 8.1, 24.5), OVER = arc(39.3, 9.25, 25.65);
/** An arch by its two ends, its middle and its height at both: flatter than a circle toward the ends, as the photo shows. */
const bow = (u0, u1, low, high, k = 2.1) => (u) => low + (high - low) * (1 - abs((2 * (u - u0)) / (u1 - u0) - 1) ** k);
const NORTH_ARCH = { u0: 9.9, u1: 69, at: bow(9.9, 69, 7.1, 11.8) }, SOUTH_ARCH = { u0: 38.65, u1: 69, at: bow(38.65, 69, 4.7, 8.9) };
const WING = 6.66, GREEN = { v0: 27.93, u1: 10.04, top: 7.77, out: 0.33 }, BOX = { v0: 21.89, v1: 40.12, h0: 3.75, h1: 9.24, out: 0.98 }, WALL_END = 21.76, SILL = 4.67, HEAD = 5.24, DOOR = 2.66, FRONT = 50.7;
const PILLARS = many(7, (k) => [-3.25, 0.43 + 3.08 * k]), BOARDS = [[1.4, 7.6], [9.9, 16.1]], BOARD = -4.45, POOL = [-13.4, -4.7, 4.9, 18.4], RIM = { high: 0.13, wide: 0.42 }, PLINTH = { at: [-11.6, 1.7], turn: 31 }, BUTTRESS = [48.02, 48.82];
const plinth = (w, [u, v] = PLINTH.at, a = (PLINTH.turn * PI) / 180) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [u + ((i * cos(a) - j * sin(a)) * w) / 2, v + ((i * sin(a) + j * cos(a)) * w) / 2]);

export function hall(K) {
  const F = frame(K), { P, G } = F, s = K.shape(), light = K.shape(), D = pen(F, s), L = pen(F, light);

  // ---- the shape from far away
  L.box(PANEL[0], 0, WALL_END, 0, SOUTH, -0.9, WING, "bt"); L.box(ROOF, 0, WALL_END, 0, SOUTH, 5, WING, "nswbe"); L.box(PALE, -0.33, GREEN.u1, GREEN.v0, SOUTH + 0.06, 2.9, GREEN.top, "e"); L.box(CLEAR, -0.32, GREEN.u1 - 0.02, GREEN.v0 + 0.02, SOUTH + 0.04, -0.6, 2.9, "etb"); L.box("metal #b00c18", -BOX.out, 3, BOX.v0, BOX.v1, BOX.h0, BOX.h1);
  L.box(PLAIN, WALL_END, EAST, NORTH + 0.02, SOUTH - 0.02, -1.2, 6.3, "b"); L.box("glass #7c8d87", 3.39, 9.9, NORTH, 0, -1, 5.4, "b"); L.box(WHITE, 0.2, 11, NORTH - 0.05, 0.4, 5.4, 5.76);
  { const us = many(13, (k) => mix(WALL_END, 57, k / 12)); for (let k = 0; k < 12; k++) { const [a, b] = [us[k], us[k + 1]]; L.face(VAULT, [0, 0, 1], [a, 0, OVER(a)], [b, 0, OVER(b)], [b, 48.9, OVER(b)], [a, 48.9, OVER(a)]); }
    const rim = many(13, (k) => mix(20.6, 50, k / 12)); for (let k = 0; k < 12; k++) { const [a, b] = [rim[k], rim[k + 1]]; L.face(RIB[0], [0, 1, 0], [a, 48.9, max(-0.4, UNDER(a))], [b, 48.9, UNDER(b)], [b, 48.9, OVER(b)], [a, 48.9, OVER(a)]); }
    for (const [u0, u1, m] of [[22.2, 30, BROWN], [30, 38.65, BRIGHT]]) for (let k = 0; k < 4; k++) { const [a, b] = [mix(u0, u1, k / 4), mix(u0, u1, (k + 1) / 4)]; L.face(m, [0, 1, 0], [a, 47.9, 0], [b, 47.9, 0], [b, 47.9, UNDER(b)], [a, 47.9, UNDER(a)]); }
    for (const [A, v, back, n, m] of [[NORTH_ARCH, NORTH, 1.2, -1, SHEET[0]], [SOUTH_ARCH, FRONT, 37, 1, WARM[0]]]) for (let k = 0; k < 10; k++) { const [a, b] = [mix(A.u0, A.u1, k / 10), mix(A.u0, A.u1, (k + 1) / 10)]; L.face(m, [0, n, 0], [a, v, -0.6], [b, v, -0.6], [b, v, A.at(b)], [a, v, A.at(a)]); L.face(ROOF, [0, 0, 1], [a, v, A.at(a)], [b, v, A.at(b)], [b, back, A.at(b)], [a, back, A.at(a)]); L.face(PLAIN, [0, -n, 0], [a, back, 5], [b, back, 5], [b, back, A.at(b)], [a, back, A.at(a)]); }
    L.box(WARM[0], SOUTH_ARCH.u0, SOUTH_ARCH.u1, SOUTH - 0.2, FRONT, -0.6, 4.7, "nst"); }
  // People bump into this shape, not into the detailed one. So the buttress is here too, with a steep side that nobody can walk up onto the roof, and it closes the gap behind it.
  L.box("concrete #cbb79c", 17.1, 22.4, SOUTH - 0.3, BUTTRESS[1], -0.7, 2.6, "b"); L.box("concrete #b8a58b", 15.4, 23.6, SOUTH - 0.3, 49.3, -0.7, G(19, 48.5) + 0.22, "b");
  // The rim of the pool, which people step onto.
  const [pu, pw, pv, ps] = POOL, w = RIM.wide, RIMS = [[pu - w, pw + w, pv - w, pv], [pu - w, pw + w, ps, ps + w], [pu - w, pu, pv, ps], [pw, pw + w, pv, ps]].map(([a, b, c, d]) => [[a, c], [b, c], [b, d], [a, d]]);
  for (const q of RIMS) L.face("stone #cbbba6", [0, 0, 1], ...q.map(([u, v]) => [u, v, G(u, v) + RIM.high]));
  for (const [u, v] of PILLARS) L.box(WHITE, u - 0.25, u + 0.25, v - 0.25, v + 0.25, G(u, v) - 0.3, 9.13, "b"); for (const [a, b] of BOARDS) { L.box(WHITE, BOARD - 0.2, BOARD + 0.2, a, b, 0.12, 3.18, "b"); L.box("concrete #8f877b", BOARD - 0.3, BOARD + 0.3, a - 0.1, b + 0.1, G(BOARD, a) - 0.3, 0.12, "b"); }
  { const g = G(...PLINTH.at), ring = (w, h) => K.ccw(plinth(w).map(F.flat)).map(([x, y]) => [x, LEVEL + h, -y]); light.skin("stone #c9a88f", [ring(4.4, g - 0.3), ring(4.4, g + 0.44)]); light.skin(WHITE, [ring(3.75, g + 0.44), ring(3.75, g + 1.25), ring(1.95, g + 6)]); }

  // ---- the brown walls: panels of 1.29 by 0.58 m with open joints, and a band of windows under the top
  const rows = [...many(10, (k) => [SILL - (k + 1) * 0.584, SILL - k * 0.584]).reverse(), [HEAD, HEAD + 0.71], [HEAD + 0.71, WING - 0.04]];
  const panels = (q, a0, a1, wide, keep = () => true, top = Infinity) => { const n = max(1, whole((a1 - a0) / wide)), w = (a1 - a0) / n; for (const [r, [h0, h1]] of rows.entries()) for (let k = 0; k < n && h0 < top; k++) { const a = a0 + k * w; if (keep(a + w / 2, (h0 + h1) / 2)) q.pane(PANEL[floor(hash(k * 3 + r, a0) * 3)], a + 0.014, a + w - 0.014, h0 + 0.012, h1 - 0.012, 0.03); } };
  const back = (q, a0, a1, h0, h1) => { const n = max(1, whole((a1 - a0) / 4)); for (let k = 0; k < n; k++) q.pane(JOINT, mix(a0, a1, k / n), mix(a0, a1, (k + 1) / n), h0, h1); };
  /** Windows in white frames, set back in the band. Every few of them stand open, hinged at the top. */
  const band = (q, a0, a1) => {
    const n = whole((a1 - a0) / 1.12), w = (a1 - a0) / n, [x, y] = [0, 1].map((k) => q.S(0, 0, 1)[k] - q.S(0, 0, 0)[k]), sash = (m, x0, x1, h0, h1, o) => D.face(m, [x, y, 0], q.S(x0, h0, o(h0)), q.S(x1, h0, o(h0)), q.S(x1, h1, o(h1)), q.S(x0, h1, o(h1)));
    q.pane(DARK, a0, a1, SILL, HEAD, -0.12); q.slab(PANEL[1], a0, a1, SILL - 0.03, SILL, 0.05, -0.12); q.slab(PANEL[1], a0, a1, HEAD, HEAD + 0.02, 0.03, -0.12);
    for (let k = 0; k < n; k++) {
      const a = a0 + k * w, b = a + w, tilt = [1, 4, 5].includes(k % 7) ? 0.3 : 0, o = (h) => -0.06 + tilt * ((HEAD - h) / (HEAD - SILL));
      for (const [h0, h1, x0, x1] of [[SILL + 0.02, SILL + 0.08, a + 0.04, b - 0.04], [HEAD - 0.07, HEAD - 0.01, a + 0.04, b - 0.04], [SILL + 0.08, HEAD - 0.07, a + 0.04, a + 0.1], [SILL + 0.08, HEAD - 0.07, b - 0.1, b - 0.04]]) sash(WHITE, x0, x1, h0, h1, o);
      if (tilt) sash("glass #9aacae", a + 0.1, b - 0.1, SILL + 0.08, HEAD - 0.07, o);
      if (k % 3 === 2) q.pane(PANEL[0], b - 0.05, b + 0.05, SILL, HEAD, 0.02);
    }
  };
  const W = D.side("w", 0), N0 = D.side("n", 0), S0 = D.side("s", SOUTH);
  back(W, 0, GREEN.v0, -1.2, SILL); back(W, 0, GREEN.v0, HEAD, WING); panels(W, 0, GREEN.v0, 1.29, (a, h) => !(a > 25.1 && a < 27.8 && h > 0.95 && h < 2.35)); band(W, 0.1, 21.9); W.pane(JOINT, 21.9, GREEN.v0, SILL, HEAD);
  back(N0, 0, 3.39, -1.2, SILL); back(N0, 0, 3.39, HEAD, WING); panels(N0, 0, 3.39, 1.2); band(N0, 0.1, 3.3);
  back(S0, GREEN.u1, WALL_END, -0.4, WING); panels(S0, GREEN.u1, WALL_END, 1.29, (a, h) => !(a < 11.2 && h < 2.4)); S0.pane(JOINT, GREEN.u1, WALL_END, SILL, HEAD, 0.02); for (let k = 0; k < 9; k++) { const w = (WALL_END - GREEN.u1) / 9, a = GREEN.u1 + k * w; S0.pane(PANEL[k % 3], a + 0.014, a + w - 0.014, SILL + 0.012, HEAD - 0.012, 0.03); }
  for (const [q, a0, a1] of [[W, -0.03, GREEN.v0], [N0, -0.03, 3.4], [S0, GREEN.u1, WALL_END]]) q.slab("metal #8f7c67", a0, a1, WING - 0.04, WING + 0.03, 0.06, -0.3);
  // The ticket window: a deep opening with three panes, a shelf and a panel below. Its poster and sign are left out.
  { const [a0, a1] = [25.08, 27.83]; W.pane(JOINT, a0, a1, 1.02, 2.38, 0.02); for (let k = 0; k < 3; k++) W.pane("glass #2f6a55", mix(a0, a1, k / 3) + 0.04, mix(a0, a1, (k + 1) / 3) - 0.04, 1.3, 2.33, 0.045); for (let k = 0; k < 4; k++) W.slab(FRAME, mix(a0, a1 - 0.06, k / 3), mix(a0 + 0.06, a1, k / 3), 1.26, 2.38, 0.09); W.slab(FRAME, a0, a1, 2.32, 2.4, 0.09); W.slab("concrete #bda788", a0 - 0.05, a1 + 0.05, 1.12, 1.26, 0.34); }
  // Spotlights on brackets.
  S0.slab("metal #26282a", 13.4, 13.85, 5.35, 5.75, 0.45, 0.2); S0.slab("metal #26282a", 13.58, 13.66, 5.5, 5.58, 0.2); D.box("metal #26282a", 5.6, 6.3, -3.72, -3.4, 6.2, 6.65);

  // ---- the pale green glass box at the southwest corner, over a clear ground floor with white columns
  { const w = D.side("w", -GREEN.out), z = D.side("s", SOUTH), a0 = GREEN.v0, u1 = GREEN.u1;
    const glass = (q, from, to, seams, foot) => { const edge = [from, ...seams, to]; for (let k = 0; k + 1 < edge.length; k++) { const [a, b] = [edge[k] + 0.012, edge[k + 1] - 0.012]; q.pane(k % 2 ? PALE : "metal #a0beb2", a, b, 2.9, 7.0, 0.02); q.pane(PALE_TOP, a, b, 7.02, GREEN.top - 0.05, 0.02); } q.pane("paint #7d918a", from, to, 2.9, GREEN.top); q.pane(CLEAR, from, to, foot, DOOR); q.slab(WHITE, from, to, DOOR, 2.9, 0.07, -0.05); q.slab("metal #aeb5ae", from, to, GREEN.top - 0.05, GREEN.top + 0.03, 0.05, -0.2); q.slab(WHITE, from, to, foot, foot + 0.16, 0.05); };
    const doors = [28.62, 31.18, 33.72, 34.8, 37.28, 39.7], base = G(-0.4, 34);
    glass(w, a0, SOUTH + 0.0, many(16, (k) => a0 + ((k + 1) * (SOUTH - a0)) / 17), base - 0.1); glass(z, -GREEN.out, u1, [2.25, 4.8, 7.4], 0.1);
    // Columns behind the glass.
    for (const a of [28.25, 34.26, 39.95, 44.4]) w.pane(INSIDE, a - 0.23, a + 0.23, base + 0.05, DOOR, 0.015); for (const a of [0.4, 4.1, 7.6]) z.pane(INSIDE, a - 0.25, a + 0.25, 0.26, DOOR, 0.015); w.pane(INSIDE, SOUTH - 0.75, SOUTH - 0.3, base + 0.05, DOOR, 0.015);
    for (const b of [41.6, 43.1, 44.95, 46.2]) w.slab("metal #b9c4be", b - 0.012, b + 0.012, base, DOOR, 0.03); for (const b of [2.25, 4.8, 7.4]) z.slab("metal #b9c4be", b - 0.012, b + 0.012, 0.2, DOOR, 0.03);
    // Four pairs of glass doors in white frames, with square handles.
    for (const d of [doors[0], doors[1] + 0.06, doors[3], doors[4] + 0.02]) { const e = d + 2.42; w.pane(DARK, d, e, base + 0.05, DOOR - 0.04, 0.04); for (let k = 0; k < 2; k++) { const p = d + k * 1.21, q = p + 1.21; for (const [x0, x1] of [[p, p + 0.09], [q - 0.09, q]]) w.slab(WHITE, x0, x1, base, DOOR - 0.02, 0.09); w.slab(WHITE, p, q, base, base + 0.16, 0.09); w.slab(WHITE, p, q, DOOR - 0.12, DOOR - 0.02, 0.09); } for (const x of [d + 1.1, d + 1.32]) { w.slab(FRAME, x - 0.02, x + 0.02, base + 0.9, base + 1.2, 0.2, 0.16); for (const h of [0.9, 1.17]) w.slab(FRAME, x - 0.02, x + 0.02, base + h, base + h + 0.03, 0.2, 0.08); } }
    D.box(ROOF, -GREEN.out + 0.05, u1, a0, SOUTH - 0.05, WING, GREEN.top - 0.12, "wsb"); D.face(PLAIN, [0, -1, 0], [-GREEN.out, a0, BOX.h1 - 3], [0.2, a0, BOX.h1 - 3], [0.2, a0, GREEN.top], [-GREEN.out, a0, GREEN.top]);
    // A narrow glass door where the brown wall begins.
    S0.pane(DARK, u1 + 0.06, u1 + 1.1, -0.1, 2.34, 0.035); for (const [x0, x1, h0, h1] of [[u1, u1 + 0.09, -0.1, 2.4], [u1 + 1.06, u1 + 1.15, -0.1, 2.4], [u1, u1 + 1.15, 2.32, 2.4]]) S0.slab(FRAME, x0, x1, h0, h1, 0.08); }

  // ---- the red glass box that hangs over the entrance: 16 panes across and two rows, held by small bolts
  { const { v0, v1, h0, h1, out } = BOX, q = D.side("w", -out), mid = 6.57, first = 0.86, w = (v1 - v0 - first) / 15, at = [v0, ...many(16, (k) => v0 + first + k * w)], end = 3;
    D.box(RED_EDGE, -out, end, v0, v1, h0, h1, "w"); q.pane(RED_SEAM, v0, v1, h0, h1);
    for (let k = 0; k < 16; k++) { const a = at[k] + 0.014, b = at[k + 1] - 0.014; q.pane(RED[floor(hash(k, 2) * 3)], a, b, mid + 0.014, h1 - 0.06, 0.02); q.pane(RED_LOW[floor(hash(k, 3) * 3)], a, b, h0 + 0.06, mid - 0.014, 0.02); if (k) for (const h of [h0 + 0.14, mid - 0.07, mid + 0.07, h1 - 0.14]) q.slab("metal #d9c6c4", at[k] - 0.045, at[k] + 0.045, h - 0.025, h + 0.025, 0.045); }
    for (const [a0, a1, b0, b1] of [[v0, v1, h0, h0 + 0.06], [v0, v1, h1 - 0.06, h1], [v0, v0 + 0.05, h0, h1], [v1 - 0.05, v1, h0, h1]]) q.slab(RED_EDGE, a0, a1, b0, b1, 0.04);
    for (const [k, at2] of [["n", v0], ["s", v1]]) { const e = D.side(k, at2); for (let i = 0; i < 3; i++) for (const [a, b, m] of [[h0 + 0.06, mid - 0.02, RED_LOW], [mid + 0.02, h1 - 0.06, RED]]) e.pane(m[i], mix(-out, end, i / 3) + 0.03, mix(-out, end, (i + 1) / 3) - 0.03, a, b, 0.02); }
    for (const v of [31, 32.6]) D.box(GLOW, -0.75, -0.62, v, v + 1.2, h0 - 0.05, h0 - 0.002, "t"); }

  // ---- roofs that no photo shows: flat ones with a low edge, and the plain east side
  D.face(ROOF, [0, 0, 1], [0.3, 0.3, WING - 0.25], [WALL_END, 0.3, WING - 0.25], [WALL_END, SOUTH - 0.3, WING - 0.25], [0.3, SOUTH - 0.3, WING - 0.25]); D.box(ROOF, WALL_END, 27.4, 0, 44, 5.4, 6.2, "wnb"); D.face(PLAIN, [1, 0, 0], [WALL_END, 0, 5.4], [WALL_END, SOUTH, 5.4], [WALL_END, SOUTH, WING], [WALL_END, 0, WING]); D.face(PLAIN, [1, 0, 0], [WALL_END, 44, 0], [WALL_END, SOUTH, 0], [WALL_END, SOUTH, 5.4], [WALL_END, 44, 5.4]);
  D.box(ROOF, 50.4, EAST, 1.2, SOUTH - 0.1, 5.4, 6.25, "nswbe"); D.box(ROOF, 60, EAST, NORTH + 0.1, 1.2, 5.4, 6.25, "nswbe"); { const e = D.side("e", EAST), n = D.side("n", NORTH), z = D.side("s", SOUTH); for (let k = 0; k < 9; k++) { const [a, b] = [mix(NORTH, SOUTH, k / 9), mix(NORTH, SOUTH, (k + 1) / 9)]; e.pane(PLAIN, a + 0.02, b - 0.02, -1.4, 3.1, 0.015); e.pane(PLAIN, a + 0.02, b - 0.02, 3.14, 6.45, 0.015); } e.pane("concrete #a4977f", NORTH, SOUTH, -1.4, 6.45); e.slab(LEDGE, NORTH, SOUTH, 6.42, 6.55, 0.06, -0.3); for (const [q, a0] of [[n, NORTH_ARCH.u1], [z, SOUTH_ARCH.u1]]) { q.pane(PLAIN, a0 - 0.05, EAST, -1.4, 6.45); q.pane(PLAIN, a0 - 4.4, a0, -1.4, 6.25, q === n ? -0.4 : 0); q.slab(LEDGE, a0, EAST, 6.42, 6.55, 0.06, -0.3); } }

  // ---- the main vault, in long sheets from north to south, and its ribbed rim on the south side
  { const n = 26, us = many(n + 1, (k) => mix(WALL_END, 57, k / n)); for (let k = 0; k < n; k++) { const [a, b] = [us[k], us[k + 1]]; for (let j = 0; j < 4; j++) { const [v0, v1] = [mix(0, 48.9, j / 4), mix(0, 48.9, (j + 1) / 4)]; D.face(VAULT, [0, 0, 1], [a, v0, OVER(a)], [b, v0, OVER(b)], [b, v1, OVER(b)], [a, v1, OVER(a)]); } }
    const rib = 0.23, from = 20.45, count = whole((50.6 - from) / rib); for (let k = 0; k < count; k++) { const a = from + k * rib, b = a + rib, o = k % 2 ? 48.9 : 48.84; D.face(RIB[k % 2], [0, 1, 0], [a, o, max(-0.5, UNDER(a))], [b, o, max(-0.5, UNDER(b))], [b, o, OVER(b)], [a, o, OVER(a)]); }
    const soft = many(16, (k) => mix(21, 50.6, k / 15)); for (let k = 0; k < 15; k++) { const [a, b] = [soft[k], soft[k + 1]]; D.face("paint #8d7c68", [0, 0, -1], [a, SOUTH, UNDER(a)], [b, SOUTH, UNDER(b)], [b, 48.84, UNDER(b)], [a, 48.84, UNDER(a)]); D.face(WHITE, [0, 1, 0], [a, 48.93, OVER(a) - 0.1], [b, 48.93, OVER(b) - 0.1], [b, 48.93, OVER(b) + 0.03], [a, 48.93, OVER(a) + 0.03]); D.face(WHITE, [0, 1, 0], [a, 48.93, UNDER(a) - 0.02], [b, 48.93, UNDER(b) - 0.02], [b, 48.93, UNDER(b) + 0.1], [a, 48.93, UNDER(a) + 0.1]); }
    // Where the vault comes down west of the wall's end.
    for (let k = 0; k < 3; k++) { const [a, b] = [mix(20.45, WALL_END, k / 3), mix(20.45, WALL_END, (k + 1) / 3)]; D.face(VAULT, [0, 0, 1], [a, SOUTH, OVER(a)], [b, SOUTH, OVER(b)], [b, 48.9, OVER(b)], [a, 48.9, OVER(a)]); } }
  // The concrete buttress that carries it: a block with a slanted west side.
  { const [v0, v1] = BUTTRESS, C = "concrete #cbb79c", Q = [[16.6, -0.7], [22.3, -0.7], [22.3, 2], [21.9, 3.6], [21.3, 3.6]], mid = [20.4, 0.9]; for (const [v, n] of [[v0, -1], [v1, 1]]) D.face(C, [0, n, 0], ...Q.map(([u, h]) => [u, v, h])); Q.forEach(([a, h], i) => { const [b, k] = Q[(i + 1) % Q.length], o = [h - k, b - a], away = o[0] * ((a + b) / 2 - mid[0]) + o[1] * ((h + k) / 2 - mid[1]) >= 0 ? 1 : -1; D.face(C, [o[0] * away, 0, o[1] * away], [a, v0, h], [b, v0, k], [b, v1, k], [a, v1, h]); }); D.box("concrete #b8a58b", 15.4, 23, 47.85, 49.3, -0.7, G(19, 48.5) + 0.22, "b"); }

  // ---- the south wall: slats from brown to red in front of a pale wall with two ledges, open under the roof
  { const n = 14, end = SOUTH_ARCH.u0; for (let k = 0; k < n; k++) { const [a, b] = [mix(WALL_END, end, k / n), mix(WALL_END, end, (k + 1) / n)]; S0.poly(BEIGE, 0, [a, -0.3], [b, -0.3], [b, min(4.5, UNDER(b))], [a, min(4.5, UNDER(a))]); if (UNDER(b) > 4.5) S0.poly("glass #3a3633", -0.02, [a, min(4.5, UNDER(a))], [b, 4.5], [b, UNDER(b)], [a, max(4.5, UNDER(a))]); }
    S0.slab(LEDGE, 25.9, end, 4.42, 4.6, 0.12); S0.slab(LEDGE, 23.7, end, 2.36, 2.52, 0.1);
    // Louvers and steel bars in the open part.
    for (let k = 0; k < 9; k++) { const a = 27 + k * 1.3; for (const h of [5.1, 5.6, 6.1]) if (h + 0.3 < UNDER(a)) S0.poly("metal #a39b90", 0.02, [a, h], [a + 1.2, h + 0.12], [a + 1.2, h + 0.18], [a, h + 0.06]); if (k > 4) S0.poly("metal #b9b2a8", 0.03, [a, 4.7], [a + 0.07, 4.7], [a + 0.9, 6.7], [a + 0.83, 6.7]); }
    for (let k = 0; k < 41; k++) { const u = 22.4 + k * 0.4, t = k / 40, r = hash(k, 5), m = t < 0.2 ? MAROON : t < 0.44 ? (r < 0.36 ? MAROON : BROWN) : t < 0.62 ? (r < 0.55 ? BRIGHT : BROWN) : r < 0.12 ? ORANGE : r < 0.36 ? DEEP : BRIGHT, h0 = max(0.35, G(u, 48) + 0.1), top = UNDER(u) - 0.03; if (top > h0 + 0.2) D.box(m, u - 0.085, u + 0.085, 47.85, 47.99, h0, top, "ntb"); } }

  // ---- the north and south fronts: arches of ribbed see-through sheets in white frames, that end a meter above the ground
  /** `q` is the side to draw on, `A` the arch, `v` where it stands and `back` how far its own roof goes. `door` is a low row of glass doors with slanted ends. */
  const front = (k, v, back, A, { low, high, tones, bandTones, door, posts, deep, sill = 1.05 }) => {
    const q = D.side(k, v), n = whole((A.u1 - A.u0) / 0.42), at = (i) => mix(A.u0, A.u1, i / n), RAIL = 4.05, under = (u) => A.at(u) - deep, inDoor = (a) => a > door[0] && a < door[1], out = k === "n" ? -1 : 1;
    // The ends lean outward toward the top.
    const lean = (u, h) => { const t = max(0, 1 - h / A.at(A.u0)); return u < A.u0 + 3.2 ? max(u, A.u0 + 3.1 * t) : u > A.u1 - 3.2 ? min(u, A.u1 - 3.1 * t) : u; };
    for (let i = 0; i < n; i++) { const [a, b] = [at(i), at(i + 1)], mid = (a + b) / 2, dark = i % 2; const strip = (m, o, h0, h1, g0 = h0, g1 = h1) => q.poly(m, o, [lean(a, h0), h0], [lean(b, g0), g0], [lean(b, g1), g1], [lean(a, h1), h1]);
      if (!inDoor(mid)) strip(low[dark], 0.02, sill, RAIL); else strip(low[dark], 0.02, door[2], RAIL); if (under(mid) > RAIL) strip(tones[dark], 0.02, RAIL, max(RAIL, under(a)), RAIL, max(RAIL, under(b))); strip(bandTones[dark], 0.07, max(RAIL, under(a)), A.at(a), max(RAIL, under(b)), A.at(b));
    }
    const m2 = 20; for (let i = 0; i < m2; i++) { const [a, b] = [mix(A.u0, A.u1, i / m2), mix(A.u0, A.u1, (i + 1) / m2)], v1 = v + out * 0.12; D.face(ROOF, [0, 0, 1], [a, v1, A.at(a)], [b, v1, A.at(b)], [b, back, A.at(b)], [a, back, A.at(a)]); D.face(PLAIN, [0, -out, 0], [a, back, 5.4], [b, back, 5.4], [b, back, A.at(b)], [a, back, A.at(a)]); for (const [lo, hi, o] of [[A.at, 0.1, 0.12], [under, 0.05, 0.1]]) q.poly(WHITE, o, [a, lo(a) - hi], [b, lo(b) - hi], [b, lo(b) + 0.02], [a, lo(a) + 0.02]); }
    // Posts, the rail and the frame around the bottom.
    for (const a of posts) q.slab(WHITE, a - 0.06, a + 0.06, inDoor(a) ? high : -1, under(a), 0.12); q.slab(WHITE, A.u0 + 1.2, A.u1 - 1.2, RAIL - 0.06, RAIL + 0.06, 0.1);
    for (const [a0, a1] of [[A.u0 + 2.6, door[0] - 0.4], [door[1] + 0.4, A.u1 - 2.6]]) if (a1 > a0) { q.slab(WHITE, a0, a1, sill - 0.08, sill + 0.04, 0.12); q.pane("paint #5f5a50", a0 + 0.1, a1 - 0.1, -1.2, sill - 0.08, -0.35); }
    for (const e of [0, 1]) { const u = e ? A.u1 : A.u0, d = e ? -1 : 1, top = A.at(u), foot = lean(u + d * 0.001, sill); q.poly(WHITE, 0.16, [foot, sill - 0.08], [foot + d * 0.16, sill - 0.08], [u + d * 0.16, top], [u, top]); D.face(WHITE, [-d, 0, 0], [foot, v + out * 0.16, sill - 0.08], [u, v + out * 0.16, top], [u, back, top], [foot, back, sill - 0.08]); }
    // The doors: dark glass in white frames.
    const [d0, d1, dh] = door, ground = min(...[d0, (d0 + d1) / 2, d1].map((u) => G(u, v + out * 0.3))), count = whole((d1 - d0) / 1.55); q.poly(DARK, 0.03, [d0 - 0.9, ground - 0.2], [d1 + 0.9, ground - 0.2], [d1, dh], [d0, dh]); q.slab(WHITE, d0 - 0.1, d1 + 0.1, dh - 0.02, dh + 0.12, 0.16);
    for (const [a, d] of [[d0, -1], [d1, 1]]) q.poly(WHITE, 0.17, [a + d * 0.95, sill - 0.1], [a + d * 1.13, sill - 0.1], [a + d * 0.12, dh + 0.1], [a, dh - 0.02]);
    for (let i = 0; i <= count; i++) { const a = mix(d0, d1, i / count); q.slab(WHITE, a - (i % 4 ? 0.035 : 0.11), a + (i % 4 ? 0.035 : 0.11), ground - 0.2, dh, 0.09); } q.slab(WHITE, d0 - 0.8, d1 + 0.8, ground - 0.2, ground + 0.12, 0.1);
  };
  front("n", NORTH, 1.2, NORTH_ARCH, { low: SHEET_LOW, high: 2.8, tones: SHEET_LOW, bandTones: SHEET, deep: 1.15, door: [13.3, 27.4, 2.8], posts: [15.6, 21.6, 27.6, 33.6, 39.6, 45.6, 51.6, 57.6, 63.6] });
  front("s", FRONT, 37, SOUTH_ARCH, { low: WARM, high: 2.66, tones: WARM, bandTones: WARM, deep: 0.3, door: [56.1, 63, 2.66], posts: [39.7, 42.9, 46.1, 49.3, 52.5, 55.7, 58.9, 62.1, 65.3] });
  // The glass side of the south front, with the last red slats behind it.
  { const w = D.side("w", SOUTH_ARCH.u0 + 0.1), a0 = SOUTH, a1 = FRONT; w.pane("glass #8d6a60", a0, a1, -0.4, 4.6); for (const a of [a0 + 0.35, a0 + 0.8, a0 + 1.2]) w.pane(DEEP, a, a + 0.17, 0.1, 4.2, 0.012); for (const a of [a0 + 0.06, (a0 + a1) / 2, a1 - 0.1]) w.slab(WHITE, a - 0.06, a + 0.06, -0.4, 4.7, 0.08); for (const h of [0.35, 3.3, 4.2]) w.slab(WHITE, a0, a1, h, h + (h > 4 ? 0.55 : 0.09), 0.07); }

  // ---- the glass vestibule at the northwest corner, under a white slab, with a pale block above it
  { const n = D.side("n", NORTH), w = D.side("w", 3.39), end = 13, base = G(4, NORTH) - 0.15; n.pane("glass #7b8b85", 3.39, end, base, 5.4); w.pane("glass #94a39d", NORTH, -2.52, base, 5.4); w.pane("glass #c3cfc9", -2.52, 0, base, 5.4);
    for (const a of [3.45, 5.55, 7.65, 9.75]) n.slab(WHITE, a - 0.045, a + 0.045, base, 5.4, 0.07); for (const a of [-2.52, -1.3]) w.slab(FRAME, a - 0.03, a + 0.03, base, 5.4, 0.05); for (const h of [base, 2.72]) { n.slab(WHITE, 3.39, end, h, h + 0.12, 0.08); w.slab(WHITE, NORTH, 0, h, h + 0.1, 0.06); } D.box(WHITE, 3.28, 3.5, NORTH - 0.1, NORTH + 0.12, base, 5.4, "tb");
    D.box(WHITE, 0.25, 12.4, NORTH - 0.12, 0, 5.42, 5.76, "s"); D.box("paint #cfcdc6", 0.4, 12, NORTH, -0.1, 5.3, 5.42, "st"); D.box("paint #b79d7f", 3.4, 10.8, -3.45, 0.3, 5.76, 6.95, "sb"); D.box(WHITE, 3.3, 10.9, -3.55, 0.3, 6.95, 7.04, "sb");
    // The white edge that sweeps down from the arch to the brown wall.
    for (let k = 0; k < 6; k++) { const u = (t) => mix(1.6, 10.6, t), h = (t) => 6.62 + 1.0 * t ** 2.2, [a, b] = [k / 6, (k + 1) / 6]; D.face(WHITE, [0, -1, 0], [u(a), -0.02, WING - 0.35], [u(b), -0.02, WING - 0.35], [u(b), -0.02, h(b)], [u(a), -0.02, h(a)]); D.face(WHITE, [0, 0, 1], [u(a), -0.02, h(a)], [u(b), -0.02, h(b)], [u(b), 1.2, h(b)], [u(a), 1.2, h(a)]); }
    // A low bed with a stone edge in the corner beside it.
    D.box(CURB, 0.35, 3.3, NORTH, -3.7, G(2, NORTH) - 0.2, G(2, NORTH) + 0.18, "b"); D.box(CURB, 0.35, 0.48, NORTH, 0, G(0.4, -2) - 0.4, G(0.4, -2) + 0.18, "b"); D.face(SOIL, [0, 0, 1], [0.4, NORTH, G(2, -2) + 0.1], [3.39, NORTH, G(2, -2) + 0.1], [3.39, 0, G(2, -2) + 0.1], [0.4, 0, G(2, -2) + 0.1]); }

  // ---- in front: tapered white pillars, two blank panels, and a blank plinth
  for (const [u, v] of PILLARS) { const g = G(u, v), ring = (a, b, h) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => P(u + i, v + j, h)), faces = [[0.17, 0.27, g - 0.3], [0.23, 0.33, 2.9], [0.13, 0.19, 9.13]].map((q) => ring(...q).reverse()); s.skin(WHITE, faces); s.skin("concrete #a59d92", [ring(0.34, 0.42, g - 0.2).reverse(), ring(0.34, 0.42, g + 0.1).reverse()]); }
  for (const [a, b] of BOARDS) { D.box("concrete #8f877b", BOARD - 0.3, BOARD + 0.3, a - 0.1, b + 0.1, G(BOARD, a) - 0.3, 0.12, "b"); D.box(WHITE, BOARD - 0.07, BOARD + 0.07, a, b, 0.12, 3.18, "b"); for (const x of [-1, 1]) { const q = D.side(x < 0 ? "w" : "e", BOARD + x * 0.07); q.pane("paint #d7d3c9", a + 0.09, b - 0.09, 0.21, 3.09, 0.006); } }
  { const g = G(...PLINTH.at), ring = (w, h) => K.ccw(plinth(w).map(F.flat)).map(([x, y]) => [x, LEVEL + h, -y]), PINK = "stone #c9a88f"; s.skin("stone #4b4845", [ring(3.5, g - 0.3), ring(3.5, g + 0.28)]); s.skin(PINK, [ring(4.4, g + 0.28), ring(4.4, g + 0.44), ring(3.9, g + 0.5), ring(3.7, g + 1.15)], { base: true }); s.skin(WHITE, [ring(3.1, g + 1.15), ring(1.95, g + 5.9)]); s.skin(PINK, [ring(2.05, g + 5.9), ring(2.05, g + 6.05)], { base: true }); }

  // Where people meet it: the hall, the buttress and what stands in front, each with its own outline.
  const square = ([u, v], w) => [[u - w, v - w], [u + w, v - w], [u + w, v + w], [u - w, v + w]], O = -GREEN.out, houses = [[[0, 0], [3.39, 0], [3.39, NORTH], [EAST, NORTH], [EAST, SOUTH], [SOUTH_ARCH.u1, SOUTH], [SOUTH_ARCH.u1, FRONT], [SOUTH_ARCH.u0, FRONT], [SOUTH_ARCH.u0, 48], [22.4, 48], [22.4, BUTTRESS[1]], [17.1, BUTTRESS[1]], [17.1, SOUTH], [O, SOUTH], [O, GREEN.v0], [0, GREEN.v0]], [[15.4, SOUTH], [23.6, SOUTH], [23.6, 49.3], [15.4, 49.3]], ...PILLARS.map((p) => square(p, 0.25)), ...BOARDS.map(([a, b]) => [[BOARD - 0.3, a - 0.1], [BOARD + 0.3, a - 0.1], [BOARD + 0.3, b + 0.1], [BOARD - 0.3, b + 0.1]]), plinth(3.75), plinth(4.4), ...RIMS].map((r) => r.map(F.latlon));
  // Its own spot is the lowest corner: the plinth's, or the wall's at the north end. What lies lower than that would be pressed flat.
  const at = [...plinth(4.4), [3.4, NORTH], [40, NORTH], [EAST, NORTH]].map(F.flat).reduce((a, b) => (K.ground(...b) < K.ground(...a) ? b : a));
  return { s, light, houses, at };
}

// ---------------------------------------------------------------- the forecourt
const LAMPS = [[-7.4, 23.95], [-6.6, -9.2], [-16.8, 9.4], [-8.2, 40.6], [31, -5.75], [46, -5.75], [61, -5.75]], BED = { at: [-12.6, 35.8], a: 5.4, b: 5 }, PATH = [[-19.5, 51.4], [-1.2, 50.6], [11, 49.9], [13.6, 48.9]], BENCHES = [[-15.9, 11.2], [-15.9, 15.2]];
export function court(K) {
  const F = frame(K), { P, G, on, flat } = F, s = K.shape(), light = K.shape(), D = pen(F, s), plant = plants(K, s, light), lay = (ring, m, h, far) => { for (const t of far ? [s, light] : [s]) K.pave(t, K.ccw(ring.map(flat)), m, h); };
  const rect = (u0, u1, v0, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], WEST = -19.2, WALK = -6.4;
  // ---- paving: the forecourt, the walk along the north front and the path beside the glass box
  const corner = many(7, (k) => [WEST + 5 - 5 * cos((k / 6) * PI / 2) , -9 - 3.4 * sin((k / 6) * PI / 2)]);
  lay([...corner, [WEST + 5, -12.4], [-9, -12.4], [0, WALK - 1.4], [0, 47.6], [WEST, 47.6]], SLAB, 0.06, true); lay([[0, WALK - 1.4], [2.2, WALK], [EAST + 1.5, WALK], [EAST + 1.5, NORTH], [0, NORTH]], SLAB, 0.062, true);
  // The bay for cars in front of the north side, with the car park that OpenStreetMap has beside it (way 292109032).
  lay([[-9, -12.4], [-5.2, -20.6], [69.8, -21], [EAST + 1.5, -13.9], [EAST + 1.5, WALK], [2.2, WALK], [0, WALK - 1.4]], "asphalt #64666a", 0.03, true); lay(rect(0, 3.39, NORTH, 0), SLAB, 0.06, true);
  // The strip between the hall and the park: grass and earth, a hand's width under the edge of the park's own lawn, so no gap shows.
  const edge = (x) => mix(452.5, 456, (x - 3065.9) / (3166.4 - 3065.9)), park = (u) => { let v = 52; for (let k = 0; k < 8; k++) { const [x, y] = flat([u, v]); v += y - edge(x); } return v + 0.15; }, us = [WEST, -8, 4, 16, 28, 40, 52, 64, EAST + 1.5];
  for (let k = 0; k + 1 < us.length; k++) lay([[us[k], 47.6], [us[k + 1], 47.6], [us[k + 1], park(us[k + 1])], [us[k], park(us[k])]], GRASS, 0.03, true);
  lay(rect(15.5, 38.6, 47.6, 49.6), SOIL, 0.07); lay(rect(38.6, 69, 50.6, 51.8), SOIL, 0.07);
  for (let k = 0; k + 1 < PATH.length; k++) lay(K.strip(PATH[k], PATH[k + 1], 2.4), "stone #a89a8b", 0.085 + 0.002 * k, true); lay(rect(WEST, -0.33, 47.6, 49.4), SLAB, 0.066, true);
  // Joints of the slabs, and a few dark ones here and there.
  const inPool = (u, v) => u > POOL[0] && u < POOL[1] && v > POOL[2] && v < POOL[3], inBed = (u, v) => hypot((u - BED.at[0]) / BED.a, (v - BED.at[1]) / BED.b) < 1.02;
  for (let v = -8.4; v < 47; v += 2.4) for (let u = WEST + 0.6; u < -0.4; u += 4.6) if (!inPool(u + 2.3, v) && !inBed(u + 2.3, v)) lay(K.strip([u, v], [min(-0.35, u + 4.6), v], 0.035), "stone #7d7572", 0.074); for (let u = -16.8; u < -1; u += 2.4) for (let v = -6; v < 47; v += 4.8) if (!inPool(u, v + 2.4) && !inBed(u, v + 2.4)) lay(K.strip([u, v], [u, min(47.4, v + 4.8)], 0.035), "stone #7d7572", 0.076);
  for (const [u, v, w, d] of [[-9.6, 25.2, 1.9, 1.2], [-6.9, 23.1, 1.3, 1.5], [-12.6, 27.4, 1.9, 1.2], [-4.6, 28.6, 1, 1.5], [-9.4, 28.8, 1.3, 1.2], [-1.6, 31.4, 0.8, 1.4], [-2.6, 36.4, 1, 1.4], [-3.4, 41.2, 1, 1.4], [-7.4, 44, 1.3, 1.2], [-16.4, 24, 1.4, 1.2], [-15.8, -5.6, 1.4, 1.2], [-9, -6.4, 1.3, 1.2], [-3, -6, 1.2, 1.2], [-2.4, 14.4, 1, 1.4]]) lay(rect(u, u + w, v, v + d), SLAB_DARK, 0.088);
  // The edge of the sidewalk.
  { const line = [[WEST, 49.4], [WEST, 30], [WEST, 10], ...corner, [WEST + 5, -12.4], [-9, -12.4], [0, WALK - 1.4], [2.2, WALK], [20, WALK], [46, WALK], [EAST + 1.5, WALK]].filter((p, i, l) => !i || hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.05); for (let k = 0; k + 1 < line.length; k++) { const [a, b] = [line[k], line[k + 1]], n = max(1, whole(hypot(b[0] - a[0], b[1] - a[1]) / 8)); for (let i = 0; i < n; i++) s.bar(line[k][1] < -8.9 && line[k][0] < -10 ? "stone #c3a855" : CURB, on(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n), 0.0), on(mix(a[0], b[0], (i + 1) / n), mix(a[1], b[1], (i + 1) / n), 0.0), 0.22, 0.2); } }

  // ---- the blue pool. In the photo its rim stands 0.12 to 0.14 m above the paving, and the basin is sunk below it.
  // The map's ground isn't cut open here, and it falls 0.45 m from one end to the other, so the rim and the water follow the paving.
  { const [u0, u1, v0, v1] = POOL, c = (a, b, n) => many(n + 1, (k) => [mix(a[0], b[0], k / n), mix(a[1], b[1], k / n)]), m = RIM.wide / 2, far = [[u0 - m, v0 - m], [u1 + m, v0 - m], [u1 + m, v1 + m], [u0 - m, v1 + m]];
    lay(rect(u0 - m, u1 + m, v0 - m, v1 + m), BLUE, 0.07, true); far.forEach((a, k) => { const l = c(a, far[(k + 1) % 4], k % 2 ? 6 : 4); for (let i = 0; i + 1 < l.length; i++) s.bar("stone #cbbba6", on(...l[i], RIM.high - 0.12), on(...l[i + 1], RIM.high - 0.12), RIM.wide, 0.24); }); }
  // ---- the round bed of bare earth with its bent stone bench
  { const ring = (k) => many(26, (i) => [BED.at[0] + BED.a * k * cos((i / 26) * 2 * PI), BED.at[1] + BED.b * k * sin((i / 26) * 2 * PI)]), out = ring(1); lay(out, SOIL, 0.1, true); out.forEach((p, i) => { const q = out[(i + 1) % 26]; s.bar(CURB, on(...p, 0.06), on(...q, 0.06), 0.14, 0.12); });
    const seat = many(5, (k) => { const w = -1.53 + k * 0.1; return [BED.at[0] + BED.a * 1.06 * cos(w), BED.at[1] + BED.b * 1.06 * sin(w)]; }); for (let k = 0; k < 4; k++) s.bar("stone #dccba6", on(...seat[k], 0.46), on(...seat[k + 1], 0.46), 0.5, 0.13); for (const k of [0, 4]) { const [u, v] = seat[k]; D.box("stone #cdbb95", u - 0.2, u + 0.2, v - 0.2, v + 0.2, G(u, v), G(u, v) + 0.42, "b"); }
    const [bu, bv] = [-10.9, 31.45]; D.box("concrete #a89f92", bu - 0.3, bu + 0.3, bv - 0.3, bv + 0.3, G(bu, bv), G(bu, bv) + 0.2, "b"); for (let k = 0; k < 4; k++) for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) { const o = (k - 1.5) * 0.12; s.bar("metal #3a3836", on(bu + i * 0.2 + j * o, bv + j * 0.2 + i * o, 0.2), on(bu + i * 0.2 + j * o, bv + j * 0.2 + i * o, 0.62), 0.03); }
    for (const [k, p] of [[-15.8, 34.4], [-14.6, 38.4], [-10.4, 38.8], [-8.6, 36.8]].entries()) plant.shrub(flat(p), 0.5, 0.7, undefined, 14, k === 1 ? "planting #c0453d" : undefined); }

  // ---- lamps, like those of the park, and slatted benches by the pool
  for (const [u, v] of LAMPS) { const [x, h, z] = on(u, v, 0), ring = (r, a) => K.round(r, h + a, 6, x, z); s.skin(POST, [ring(0.15, 0), ring(0.15, 0.1), ring(0.062, 0.12), ring(0.062, 2.75)], { cap: false }); s.skin(GLOW, [ring(0.066, 2.75), ring(0.066, 3.3)], { cap: false }); s.skin(POST, [ring(0.07, 3.3), ring(0.07, 3.35)]); }
  for (const [u, v] of BENCHES) { for (const [o, h] of [[-0.2, 0.44], [-0.07, 0.44], [0.06, 0.44], [0.19, 0.44], [0.27, 0.62], [0.3, 0.78]]) s.bar("paint #8a4a3a", on(u - o, v - 0.8, h), on(u - o, v + 0.8, h), h > 0.5 ? 0.03 : 0.1, h > 0.5 ? 0.1 : 0.035); for (const e of [-0.65, 0.65]) { s.bar("metal #33302e", on(u - 0.2, v + e, 0), on(u - 0.2, v + e, 0.42), 0.05); s.bar("metal #33302e", on(u + 0.2, v + e, 0), on(u + 0.2, v + e, 0.42), 0.05); s.bar("metal #33302e", on(u - 0.24, v + e, 0.4), on(u - 0.3, v + e, 0.82), 0.05); } }
  // ---- plants: the palm with two trunks by the last pillar, the clump at the glass corner, and the low beds
  { const c = [-3.75, 20.35]; lay(many(12, (k) => [c[0] + 0.95 * cos((k / 12) * 2 * PI), c[1] + 0.95 * sin((k / 12) * 2 * PI)]), GRASS, 0.12); for (const [o, h] of [[-0.3, 3.9], [0.4, 3.5]]) plant.dwarf([...flat([c[0], c[1] + o]), h], o); }
  // Two shade trees by the avenue. A photo shows the first, and the satellites' treetops give the size of both.
  for (const [k, [u, v, high, r]] of [[-17.2, 25.7, 14.5, 6.4], [-17.8, 49.8, 11.5, 5.2]].entries()) { plant.tree([...flat([u, v]), high, r], 41 + k); lay(many(10, (i) => [u + 1.1 * cos((i / 10) * 2 * PI), v + 1.1 * sin((i / 10) * 2 * PI)]), SOIL, 0.12); }
  plant.bushy(flat([-3.7, 48.1]), 3.1, 26, 3); plant.bushy(flat([-2.5, 48.5]), 2.5, 20, 5); lay(rect(-5.2, -0.4, 47.3, 49.2), SOIL, 0.1); lay(rect(-0.4, 9.8, 47.6, 48.4), SOIL, 0.1);
  for (let k = 0; k < 9; k++) plant.shrub(flat([0.8 + (k % 3) * 0.95, -3.3 + floor(k / 3) * 1.25]), 0.5, 0.75 + 0.3 * hash(k, 3), ["planting #6b8a45", "planting #91a85a"], 16, k === 4 || k === 8 ? "planting #b8443f" : undefined);
  for (let k = 0; k < 22; k++) plant.shrub(flat([16.2 + k * 1.02, 49.5 + 0.5 * hash(k, 2)]), 0.5, 0.5 + 0.35 * hash(k, 3), ["planting #587940", "planting #769552"], 6); for (let k = 0; k < 14; k++) plant.shrub(flat([39.4 + k * 1.25, 51.5 + 0.3 * hash(k, 5)]), 0.5, 0.5 + 0.3 * hash(k, 6), ["planting #587940", "planting #769552"], 6); for (const u of [12.4, 13.6]) plant.shrub(flat([u, 48.4]), 0.45, 0.6, undefined, 14);
  const low = [[WEST, 49.4], [WEST, -9], [EAST + 1.5, -13.9], [69.8, -21], [55, -20.9], [40, -20.8], [25, -20.8], [10, -20.7], [-5.2, -20.6], [-14, -12.4]].map(flat);
  return { s, light, at: low.reduce((a, b) => (K.ground(...b) < K.ground(...a) ? b : a)) };
}
