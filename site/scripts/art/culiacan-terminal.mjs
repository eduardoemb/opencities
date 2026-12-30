// The passenger terminal of Culiacán's airport: the long hall under its arched roof, the porch over the drop-off road with its two glass drums, and the walks around them.
// The outline is from OpenStreetMap (ODbL). Sizes come from cameras fitted to photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0) and openly licensed ones on Wikimedia Commons.
// Lettering, logos, flags, the statue, people and anything about how the airport is guarded are left out. Keep them so.
// Drawn by culiacan.mjs, which hands over its tools: node site/scripts/art/culiacan.mjs aeropuerto-terminal aeropuerto-terminal-porche
import { cycad, field, loft, middle, mix, rod, sail, span, tunnel, WALKWAYS } from "./culiacan-aeropuerto.mjs";

const { PI, cos, sin, min, max, floor, round: whole, abs, sqrt, atan2 } = Math;
/** u runs northeast along the hall and v from the car park to the runway. The hall and the porch are the same on both sides of `MID`. */
const MID = -5.3, HALF = 56.25, W = MID - HALF, E = MID + HALF, STREET = -7.6, PLANES = 38.9, ROOF = [-72.7, 62.1, -13.4, 44.4];
const A = -29, B = 18.4, FRONT = -33.7, FOLD = -31, PANE = -27.3, BACK = -8.9, HIGH = 9.77, CEIL = 9.2, LEVEL = 8.35, LOW = 3.15, UPPER = 4.4;
const LIP = "metal #a6aeb3", SKIN = "metal #9da5aa", UNDER = "metal #a0a5a9", SHADE = "metal #858a8e", PANEL = "metal #c3c9ce", PALE = "metal #cdd2d5", GRAY = "metal #9a9fa3", CEILING = "metal #a6a9ac", FASCIA = "metal #8f9cab", JOINT = "metal #74787c", WHITE = "paint #eceeec", FRAME = "metal #e3e7e7", TILE = "stone #9a969e", DARKTILE = "stone #716c78", GLASS = "glass #8fb6b4", DEEP = "glass #35494d", TEAL = "glass #7cbdb5", DRUM = "glass #7fcaca", GLOW = "lamp #8fb8b1", STEEL = "metal #b4babc", RED = "paint #b3392f", YELLOW = "paint #e2a52e", PAVING = "stone #bdb9b1", SEAM = "stone #a5a199", ROAD = "concrete #66666a", TUBE = "metal #d9dddf";
/** How high the roof's lip is over the apron: it bends down toward both ends. */
const crest = (u) => 15 - 0.00087 * (u - MID) ** 2;

/** Points around a rectangle with round corners, always the same number, so that rings of any size can be joined. */
function rim([u0, u1, v0, v1], r, [n, m, k]) {
  const c = [[u1 - r, v0 + r], [u1 - r, v1 - r], [u0 + r, v1 - r], [u0 + r, v0 + r]], list = [];
  [n, m, n, m].forEach((parts, i) => {
    const a = c[(i + 3) % 4], b = c[i], w = (i - 1) * (PI / 2), o = [cos(w) * r, sin(w) * r];
    for (let j = 0; j < parts; j++) list.push([mix(a[0], b[0], j / parts) + o[0], mix(a[1], b[1], j / parts) + o[1]]);
    for (let j = 0; j < k; j++) { const q = w + (j / k) * (PI / 2); list.push([b[0] + r * cos(q), b[1] + r * sin(q)]); }
  });
  return list;
}
const inset = (d) => [ROOF[0] + d, ROOF[1] - d, ROOF[2] + d, ROOF[3] - d];
/** Everything the drawings share. `S` measures heights from the walk under the porch and `H` from the apron. */
function frame(K) {
  const F = field(K), low = F.below(MID, -23), out = F.below(MID, 45), S = (u, v, h) => F.P(u, v, h + low), H = (u, v, h) => F.P(u, v, h + out), R = (u, v, dh) => H(u, v, crest(u) + dh);
  /** A thin flat strip on a face, for joints. `side` is half its width, and `o` a spot behind the face. */
  const tape = (t, m, o, a, b, side) => K.away(t, m, o, K.sub(a, side), K.sub(b, side), K.sub(b, side.map((v) => -v)), K.sub(a, side.map((v) => -v)));
  const along = (P, w) => { const a = P(0, 0, 0), b = P(w, 0, 0); return K.sub(b, a); }, across = (P, w) => K.sub(P(0, w, 0), P(0, 0, 0));
  return { ...F, S, H, R, tape, x: along(F.P, 1), z: across(F.P, 1) };
}
const by = (v, k) => v.map((q) => q * k);
/** Lets light run smoothly over round shapes: at every corner, the faces that meet there at less than 40 degrees share one direction. */
function soften(s) {
  const key = (p, i) => `${whole(p[i] * 200)},${whole(p[i + 1] * 200)},${whole(p[i + 2] * 200)}`; s.normals = new Map();
  for (const [m, p] of s.sets) {
    const faces = [], at = new Map(), out = [];
    for (let i = 0; i < p.length; i += 9) { const a = p.slice(i, i + 3), u = p.slice(i + 3, i + 6).map((v, k) => v - a[k]), w = p.slice(i + 6, i + 9).map((v, k) => v - a[k]), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], l = sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2) || 1; faces.push([n, n.map((v) => v / l)]); for (const j of [0, 3, 6]) { const k = key(p, i + j); if (!at.has(k)) at.set(k, []); at.get(k).push(i / 9); } }
    for (let i = 0; i < p.length; i += 3) { const own = faces[floor(i / 9)][1], n = [0, 0, 0]; for (const f of at.get(key(p, i))) { const [big, d] = faces[f]; if (d[0] * own[0] + d[1] * own[1] + d[2] * own[2] > 0.76) for (const k of [0, 1, 2]) n[k] += big[k]; } const l = sqrt(n[0] ** 2 + n[1] ** 2 + n[2] ** 2); out.push(...(l > 1e-9 ? n.map((v) => v / l) : l === 0 && own.some(Boolean) ? own : [0, 1, 0])); }
    s.normals.set(m, out);
  }
  return s;
}

export function terminal(K) {
  const F = frame(K), s = K.shape(), light = K.shape();
  for (const [t, fine] of [[s, true], [light, false]]) { roof(K, t, F, fine); hall(K, t, F, fine); porch(K, t, F, fine); for (const [, u] of WALKWAYS) walkway(K, t, F, u, fine); }
  island(K, s, light, F);
  return { s: soften(s), light, at: F.flat([51, 47]) };
}

// ---------------------------------------------------------------- the hall
/** The arched roof with a round metal lip on all four sides. Its shape and heights are measured on the side of the planes. */
function roof(K, t, { R, H, tape, x, z }, fine) {
  const N = fine ? [54, 18, 6] : [6, 2, 1], cap = fine ? [90, 65, 40, 15, -10, -35, -62, -90] : [90, 0, -90];
  const ring = (d, dh) => rim(inset(d), max(4.2 - d, 0.05), N).map(([u, v]) => R(u, v, dh)), core = ring(0.72, -0.7);
  const top = [[4.6, 0.3], [3, 0.2], [1.2, 0.04]].filter((_, i) => fine || i !== 1), lip = cap.map((d) => [0.72 - 0.72 * cos((d * PI) / 180), -0.7 + 0.7 * sin((d * PI) / 180)]);
  const join = (m, a, b, from) => a.forEach((p, i) => { const j = (i + 1) % a.length; K.away(t, m, from(i, j), p, a[j], b[j], b[i]); }), down = (r, k) => (i, j) => { const c = middle([r[i], r[j]]); return [c[0], c[1] + k, c[2]]; };
  const outer = [...top, ...lip].map((q) => ring(...q));
  for (let k = 0; k + 1 < outer.length; k++) join(k < top.length - 1 ? SKIN : LIP, outer[k], outer[k + 1], k < top.length ? down(outer[k], -30) : (i, j) => middle([core[i], core[j]]));
  // The middle of the roof, a little higher than its edge.
  const [p0, p1, q0, q1] = inset(4.6), rise = (u, v) => 0.3 + 0.65 * [min(u - p0, p1 - u) / 18, min(v - q0, q1 - v) / 18].reduce((n, f) => { const g = max(0, min(1, f)); return n * g * (2 - g); }, 1), U = span(p0, p1, N[0]), Q = span(q0, q1, N[1]);
  for (let i = 0; i < N[0]; i++) for (let j = 0; j < N[1]; j++) { const at = (u, v) => R(u, v, rise(u, v)); K.away(t, SKIN, H(U[i], Q[j], -30), at(U[i], Q[j]), at(U[i + 1], Q[j]), at(U[i + 1], Q[j + 1]), at(U[i], Q[j + 1])); }
  // The underside: smooth panels, a darker band with a bright line, and an open grille beside the glass.
  const inner = rim([W, E, STREET, PLANES], 0.05, N), edge = rim(inset(0.72), 3.48, N), soffit = (f) => edge.map(([u, v], i) => { const p = mix(u, inner[i][0], f), q = mix(v, inner[i][1], f); return R(p, q, mix(-1.4, -2.45, f)); });
  const bands = fine ? [[0, 0.3, UNDER], [0.3, 0.36, SHADE], [0.36, 0.7, UNDER], [0.7, 1, "metal #70767a"]] : [[0, 1, UNDER]];
  for (const [f, g, m] of bands) { const a = soffit(f); join(m, a, soffit(g), down(a, 30)); }
  if (!fine) return;
  // Joints around the lip, seams over the roof, a line along the band and the bars of the grille.
  const [u0, u1, v0, v1] = ROOF, sides = [[u0 + 6, u1 - 6, (p, d) => [p, v0 + d], x], [u0 + 6, u1 - 6, (p, d) => [p, v1 - d], x], [v0 + 6, v1 - 6, (p, d) => [u0 + d, p], z], [v0 + 6, v1 - 6, (p, d) => [u1 - d, p], z]];
  for (const [a, b, at, way] of sides) {
    const n = whole((b - a) / 1.92), arc = lip.map(([d, dh]) => [d - (0.72 - d) * 0.012, dh + (dh + 0.7) * 0.012]);
    for (let i = 0; i <= n; i++) { const p = mix(a, b, i / n), c = R(...at(p, 0.72), -0.7); for (let k = 0; k + 1 < arc.length - 1; k++) tape(t, "metal #858c91", c, R(...at(p, arc[k][0]), arc[k][1]), R(...at(p, arc[k + 1][0]), arc[k + 1][1]), by(way, 0.018)); }
  }
  for (let u = u0 + 5; u < u1 - 4; u += 2.2) { const f = (v) => R(u, v, (v < q0 || v > q1 ? mix(0.05, 0.3, (min(v - v0, v1 - v) - 1.2) / 3.4) : rise(max(p0, min(p1, u)), v)) + 0.02), line = [v0 + 1.2, v0 + 3, ...Q, v1 - 3, v1 - 1.2]; for (let k = 0; k + 1 < line.length; k++) tape(t, "metal #868e93", H(u, 15, -20), f(line[k]), f(line[k + 1]), by(x, 0.03)); }
  for (const [v, w] of [[STREET, v0], [PLANES, v1]]) {
    const at = (u, f, o = 0) => R(u, mix(w + (w < 0 ? 0.72 : -0.72), v, f), mix(-1.4, -2.45, f) - 0.015 - o), n = 30;
    for (let u = u0 + 5; u < u1 - 4; u += 3.75) for (const [f, g] of [[0.02, 0.3], [0.36, 0.7]]) tape(t, JOINT, R(u, v, 20), at(u, f), at(u, g), by(x, 0.02));
    for (let i = 0; i < n; i++) { const a = mix(W, E, i / n), b = mix(W, E, (i + 1) / n); for (const [f, m, k] of [[0.33, "metal #dfe3e4", 0.035], [0.7, JOINT, 0.05], [0.8, "metal #9aa1a5", 0.035], [0.9, "metal #9aa1a5", 0.035]]) tape(t, m, R(a, v, 20), at(a, f), at(b, f), by(z, k)); }
    for (let u = W + 0.45; u < E; u += 0.9375) tape(t, "metal #9aa1a5", R(u, v, 20), at(u, 0.71, 0.01), at(u, 0.99, 0.01), by(x, 0.09));
    for (let u = W + 9.4; u < E; u += 18.75) tape(t, "lamp #fff0d2", R(u, v, 20), at(u, 0.4, 0.02), at(u, 0.66, 0.02), by(x, 0.07));
  }
  // Pairs of red lamps and small wind sensors on the lip.
  for (const [u, v] of [[-66, 40.5], [-43, 41.5], [MID, 41.5], [32, 41.5], [55.4, 40.5], [-60, -10], [50, -10]]) { t.bar(STEEL, R(u, v, 0.1), R(u, v, 0.95), 0.06); t.bar(STEEL, R(u - 0.28, v, 0.95), R(u + 0.28, v, 0.95), 0.05); for (const e of [-0.26, 0.26]) K.pipe(t, "lamp #ff5a46", (a, b, h) => R(a, b, h), u + e, v, 0.09, 0.97, 1.2, 8); }
  for (const u of [-30, 24]) { t.bar(STEEL, R(u, 42, 0.1), R(u, 42, 2.3), 0.05); t.bar(STEEL, R(u - 0.4, 42, 2.1), R(u + 0.4, 42, 2.1), 0.04); for (const e of [-0.4, 0.4]) t.bar("metal #8b9296", R(u + e, 42, 2.1), R(u + e, 42, 2.35), 0.12); }
}
/** The walls: glass between tile blocks toward the street, and toward the planes a tall window over a ledge with two tubes and a row of leaning columns. */
function hall(K, t, F, fine) {
  const { S, H, R, on, tape, x, z, below } = F, { away, block, pipe } = K, eave = (u) => crest(u) - 2.45, mid = H(MID, 15, 6), up = [0, 1, 0], n = fine ? 30 : 3, U = span(W, E, n);
  // The tall glass over the ledge, with 60 panes of 1.875 m, and the street's upper windows.
  for (let i = 0; i < n; i++) { const [q, r] = [U[i], U[i + 1]]; away(t, GLASS, mid, H(q, PLANES, 5.25), H(r, PLANES, 5.25), H(r, PLANES, eave(r)), H(q, PLANES, eave(q))); away(t, GLASS, mid, S(q, STREET, 3.4), S(r, STREET, 3.4), H(r, STREET, eave(r)), H(q, STREET, eave(q))); }
  for (const u of [W, E]) { const V = span(STREET, PLANES, fine ? 12 : 2); for (let i = 0; i + 1 < V.length; i++) { const [a, b] = [V[i], V[i + 1]]; away(t, GLASS, mid, H(u, a, 5), H(u, b, 5), H(u, b, eave(u)), H(u, a, eave(u))); away(t, TILE, mid, H(u, a, -0.7), H(u, b, -0.7), H(u, b, 5), H(u, a, 5)); } }
  // Toward the planes: the ledge, its two tubes, dark tile blocks at both ends and the lower glass set back.
  block(t, "metal #c3c9cb", H, W - 1.6, 33.4, E + 1.6, 41.2, 4.35, 5.05); block(t, "metal #b6bcbf", H, W - 1.6, 38, E + 1.6, 42, 3.55, 4.35);
  rod(K, t, TUBE, H(W - 1.7, 40.9, 4.9), H(E + 1.7, 40.9, 4.9), 0.24, fine ? 12 : 4); rod(K, t, TUBE, H(W - 1.7, 42.3, 3.9), H(E + 1.7, 42.3, 3.9), 0.36, fine ? 14 : 4);
  for (let i = 0; i < n; i++) away(t, DEEP, mid, H(U[i], 33.5, -0.4), H(U[i + 1], 33.5, -0.4), H(U[i + 1], 33.5, 3.7), H(U[i], 33.5, 3.7));
  for (const e of [-1, 1]) { const a = MID + e * 53.4, b = MID + e * 58; block(t, DARKTILE, H, min(a, b), 33.2, max(a, b), 41.4, -0.7, 3.6); }
  for (let k = -8; k <= 8; k++) { const u = MID + 6.25 * k; for (const e of [-1, 1]) if (fine) { rod(K, t, "paint #e6e8e7", on(u + e * 0.25, 40.3, 0.1), H(u + e * 1.2, 40.5, 3.6), 0.215, 10); } else if (k % 4 === 0) t.bar("paint #e6e8e7", on(u + e * 0.25, 40.3, 0), H(u + e * 1.2, 40.5, 3.6), 0.42); if (fine) block(t, "concrete #b9b5ab", on, u - 0.55, 39.95, u + 0.55, 40.65, -0.05, 0.16); }
  // Round concrete columns outside both ends, and slanted struts out to the end of the roof.
  for (const [u, e] of [[W, -1], [E, 1]]) for (const v of [37, 22, 8, -6.6]) { const c = u + e * 1.15; pipe(t, "concrete #d5d0c6", H, c, v, 0.62, below(c, v) - below(MID, 45) - 0.3, eave(c) + 0.05, fine ? 18 : 4); if (v > 0 && fine) rod(K, t, "metal #cfd4d6", H(c + e * 0.4, v, 5.2), R(u + e * 8.4, v, -2.1), 0.27, 10); }
  // The street side: a wall of gray tiles with dark doorways set into it, a ledge with two white lines, and a taller dark block behind the porch.
  const doors = [[MID - 45.1, 2.4], [MID - 4.6, 3.4], [MID + 4.6, 3.4], [MID + 47.3, 2.4]], V = STREET - 1, cuts = [W, ...doors.flatMap(([u, w]) => [u - w, u + w]), E];
  for (let i = 0; i < cuts.length; i += 2) { const P = span(cuts[i], cuts[i + 1], fine ? max(1, whole((cuts[i + 1] - cuts[i]) / 4)) : 1); for (let k = 0; k + 1 < P.length; k++) away(t, abs((P[k] + P[k + 1]) / 2 - MID) < 24 ? "stone #d6d3d9" : TILE, mid, S(P[k], V, -0.6), S(P[k + 1], V, -0.6), S(P[k + 1], V, 2.8), S(P[k], V, 2.8)); }
  block(t, "metal #c9cdcf", S, W - 1.2, V - 0.55, E + 1.2, STREET + 0.1, 2.8, 3.4); block(t, DARKTILE, S, MID - 28, V - 0.3, MID + 28, STREET + 0.1, 3.4, 9);
  for (const [u, w] of doors) { away(t, DEEP, S(u, 20, 1), S(u - w, V + 1.5, -0.4), S(u + w, V + 1.5, -0.4), S(u + w, V + 1.5, 2.8), S(u - w, V + 1.5, 2.8)); for (const e of [-1, 1]) away(t, DARKTILE, S(u + e * 40, V, 1), S(u + e * w, V, -0.4), S(u + e * w, V + 1.5, -0.4), S(u + e * w, V + 1.5, 2.8), S(u + e * w, V, 2.8)); }
  if (!fine) return;
  // Panes, white lines across them, the hall's round columns and its lamps behind the glass.
  for (let i = 0; i <= 60; i++) { const u = mix(W, E, i / 60); tape(t, "metal #4d6b6d", mid, H(u, PLANES + 0.055, 5.25), H(u, PLANES + 0.055, eave(u)), by(x, i % 10 ? 0.018 : 0.03)); if (abs(u - MID) > 28) tape(t, "metal #4d6b6d", mid, S(u, STREET - 0.055, 3.4), H(u, STREET - 0.055, eave(u)), by(x, 0.018)); if (abs(u - MID) < 53.4) tape(t, "metal #879497", mid, H(u, 33.55, -0.3), H(u, 33.55, 3.6), by(x, 0.03)); }
  for (const h of [8, 10.75]) { const k = 24; for (let i = 0; i < k; i++) { const [a, b] = [mix(W, E, i / k), mix(W, E, (i + 1) / k)]; if (h < min(eave(a), eave(b)) - 0.1) { tape(t, WHITE, mid, H(a, PLANES + 0.07, h), H(b, PLANES + 0.07, h), by(up, 0.045)); if (max(a, b) < MID - 28 || min(a, b) > MID + 28) tape(t, WHITE, mid, H(a, STREET - 0.07, h - 0.6), H(b, STREET - 0.07, h - 0.6), by(up, 0.045)); } } }
  for (let k = 0; k <= 6; k++) { const u = MID + (k - 3) * 18.75 + (k === 0 ? 0.62 : k === 6 ? -0.62 : 0); tape(t, "glass #b9cfc9", mid, H(u, PLANES + 0.04, 5.3), H(u, PLANES + 0.04, eave(u) - 0.02), by(x, 0.55)); if (abs(u - MID) > 28) tape(t, "glass #b9cfc9", mid, S(u, STREET - 0.04, 3.45), H(u, STREET - 0.04, eave(u) - 0.02), by(x, 0.55)); }
  for (let i = 0; i < 30; i++) for (const [h, o] of [[9.35, 0.3], [6.9, 1.2]]) { const u = W + 1.9 + i * 3.75 + o; if (h < eave(u) - 0.3) tape(t, "lamp #ffeccb", mid, H(u - 0.15, PLANES + 0.06, h), H(u + 0.15, PLANES + 0.06, h), by(up, 0.055)); if (h < 9 && abs(u - MID) > 29) tape(t, "lamp #ffeccb", mid, H(u - 0.4, STREET - 0.06, h), H(u + 0.4, STREET - 0.06, h), by(up, 0.045)); }
  // The hall's ceiling shows through the top of the glass, and glows after dark.
  for (let i = 0; i < 30; i++) { const [a, b] = [U[i], U[i + 1]], f = (P, u, v, dh) => P(u, v, eave(u) + dh); for (const v of [PLANES + 0.02, STREET - 0.02]) if (v > 0 || max(a, b) < MID - 27.9 || min(a, b) > MID + 27.9) away(t, GLOW, mid, f(H, a, v, -0.95), f(H, b, v, -0.95), f(H, b, v, -0.03), f(H, a, v, -0.03)); }
  // The rail behind the glass, the red band on the doors and round lamps under the ledge.
  tape(t, GLOW, mid, H(W + 0.2, PLANES + 0.025, 6.3), H(E - 0.2, PLANES + 0.025, 6.3), by(up, 0.05)); tape(t, GLOW, mid, H(MID - 53, 33.52, 3.2), H(MID + 53, 33.52, 3.2), by(up, 0.3)); tape(t, RED, mid, H(MID - 53, 33.58, 1.1), H(MID + 53, 33.58, 1.1), by(up, 0.05)); tape(t, "metal #879497", mid, H(MID - 53, 33.56, 2.5), H(MID + 53, 33.56, 2.5), by(up, 0.05));
  for (let u = W + 3; u < E; u += 3.125) { pipe(t, "lamp #fff0d2", H, u, 36.2, 0.16, 4.31, 4.36, 10); if (whole(u) % 2) tape(t, "metal #8f979b", H(u, 37, 30), H(u, 33.6, 4.34), H(u, 38, 4.34), by(x, 0.03)); }
  for (let u = W - 1; u < E + 1; u += 3.75) for (const [v, h, r] of [[40.9, 4.9, 0.245], [42.3, 3.9, 0.365]]) t.bar("metal #a9b0b3", H(u - 0.03, v, h), H(u + 0.03, v, h), r * 1.96, r * 1.96);
  // The glass at both ends.
  for (const [u, e] of [[W, -1], [E, 1]]) { const o = u + e * 0.02; for (let v = STREET; v < PLANES + 0.1; v += 2.02) tape(t, "metal #4d6b6d", mid, H(o, v, 5), H(o, v, eave(u)), by(z, 0.02)); for (const h of [5.05, 8]) tape(t, WHITE, mid, H(o + e * 0.01, STREET, h), H(o + e * 0.01, PLANES, h), by(up, 0.05)); for (const h of [0.6, 1.9, 3.2, 4.5]) tape(t, "stone #66626c", mid, H(o, STREET, h), H(o, PLANES, h), by(up, 0.012)); for (let v = STREET + 1; v < PLANES; v += 3.1) tape(t, "stone #66626c", mid, H(o, v, -0.5), H(o, v, 5), by(z, 0.012)); }
  // Tile joints, the ledge's two white lines, door frames and a warm lamp over each doorway.
  for (const h of [0.35, 1.15, 1.95]) for (let i = 0; i < cuts.length; i += 2) tape(t, "stone #817d86", mid, S(cuts[i], V - 0.01, h), S(cuts[i + 1], V - 0.01, h), by(up, 0.012));
  for (let i = 0; i < cuts.length; i += 2) for (let u = cuts[i] + 1.6; u < cuts[i + 1] - 0.4; u += 1.6) tape(t, "stone #817d86", mid, S(u, V - 0.01, -0.3), S(u, V - 0.01, 2.8), by(x, 0.012));
  for (const h of [4.8, 6.2, 7.6]) tape(t, "stone #4b4751", mid, S(MID - 28, V - 0.31, h), S(MID + 28, V - 0.31, h), by(up, 0.012));
  for (const h of [2.92, 3.28]) rod(K, t, WHITE, S(W - 1.2, V - 0.62, h), S(E + 1.2, V - 0.62, h), 0.085, 8);
  for (const [u, w] of doors) { const k = whole(w / 0.6); for (let i = 0; i <= k; i++) tape(t, FRAME, S(u, 20, 1), S(mix(u - w, u + w, i / k), V + 1.48, -0.2), S(mix(u - w, u + w, i / k), V + 1.48, 2.7), by(x, i % 2 ? 0.02 : 0.045)); for (const h of [2.2, 2.72]) tape(t, FRAME, S(u, 20, 1), S(u - w, V + 1.47, h), S(u + w, V + 1.47, h), by(up, 0.04)); t.bar("lamp #ffe6bb", S(u - w + 0.3, V + 0.7, 2.76), S(u + w - 0.3, V + 0.7, 2.76), 0.16, 0.05); }
  for (let u = W + 4; u < E; u += 6.25) if (abs(u - MID) > 25 && doors.every(([d, w]) => abs(u - d) > w + 0.4)) t.bar("lamp #ffe6bb", S(u - 0.35, V - 0.2, 2.77), S(u + 0.35, V - 0.2, 2.77), 0.2, 0.05);
}
/** The closed walkway to a stand, with the gray room where it joins the hall and the round column that carries it. */
function walkway(K, t, { H, on }, u, fine) {
  const { block, pipe } = K; tunnel(K, t, H, [u, 42.6, 5.05], [u, 64.2, 4.78], fine, { wide: 2.9, high: 2.95, glass: "glass #55928f", gap: 1.05 });
  block(t, "metal #8d9498", H, u - 1.85, PLANES - 0.1, u + 1.85, 42.7, 4.75, 8.45); pipe(t, WHITE, on, u, 47, 0.62, -0.1, 4.7, fine ? 18 : 6); block(t, STEEL, H, u - 1.9, 46.6, u + 1.9, 47.4, 4.55, 4.95);
  if (!fine) return; for (const h of [4.8, 8.4]) for (const e of [-1.86, 1.86]) t.bar("metal #b9bfc2", H(u + e, PLANES, h), H(u + e, 42.7, h), 0.09); for (const e of [-1.86, 1.86]) for (const v of [39.9, 41.3, 42.7]) t.bar("metal #b9bfc2", H(u + e, v, 4.75), H(u + e, v, 8.45), 0.08); block(t, "metal #757c80", H, u - 1.5, 39.4, u - 0.1, 41.2, 8.45, 9.3); block(t, "metal #a7aeb1", H, u + 0.3, 39.8, u + 1.4, 41, 8.45, 9);
}

// ---------------------------------------------------------------- the porch
/** The porch: a shell of metal panels like a wide funnel, open to the street, with the window of the upper floor at its end. Its back and sides are not in any photo seen, so they stay plain. */
function porch(K, t, F, fine) {
  const { S, tape, x, z } = F, { away, block } = K, up = [0, 1, 0], k = fine ? 6 : 2;
  const shell = (r, o, top) => [[A + o, LOW], ...[-1, 1].flatMap((e) => Array.from({ length: k + 1 }, (_, i) => { const w = ((e < 0 ? i : k - i) / k) * (PI / 2); return [(e < 0 ? A + o + r : B - o - r) + e * r * cos(w), top - r + r * sin(w)]; })), [B - o, LOW]];
  const outer = shell(1.9, 0, HIGH), open = shell(1.2, 0.4, CEIL), axis = (v) => S(MID, v, 5), V = span(FRONT, BACK, fine ? 6 : 1), n = outer.length;
  for (let i = 0; i + 1 < n; i++) {
    const [a, b, c, d] = [outer[i], outer[i + 1], open[i], open[i + 1]], wide = b[0] - a[0], q = fine && wide > 9 ? 9 : 1;
    for (let j = 0; j < q; j++) { const e = [mix(a[0], b[0], j / q), mix(a[1], b[1], j / q)], f = [mix(a[0], b[0], (j + 1) / q), mix(a[1], b[1], (j + 1) / q)]; for (let m = 0; m + 1 < V.length; m++) away(t, PANEL, axis((V[m] + V[m + 1]) / 2), S(e[0], V[m], e[1]), S(f[0], V[m], f[1]), S(f[0], V[m + 1], f[1]), S(e[0], V[m + 1], e[1])); }
    away(t, i === floor((n - 1) / 2) ? FASCIA : PALE, S(MID, 0, 6), S(a[0], FRONT, a[1]), S(b[0], FRONT, b[1]), S(d[0], FRONT, d[1]), S(c[0], FRONT, c[1]));
  }
  // The ceiling slopes down to a fold and runs level from there. The side walls are light before the fold and gray behind it.
  const FW = 22.1, PW = 21.6, eye = S(MID, FRONT - 40, 5), face = (m, ...q) => { const c = middle(q), o = c.map((v, i) => 2 * v - eye[i]); away(t, m, o, ...q); }, h = floor(n / 2);
  for (const e of [-1, 1]) {
    const side = e < 0 ? open.slice(0, h) : open.slice(h).reverse(), fold = S(MID + e * FW, FOLD, LEVEL), foot = S(MID + e * FW, FOLD, LOW), at = (q) => S(q[0], FRONT, q[1]);
    face(PALE, at(side[0]), foot, fold, at(side[1])); for (let i = 1; i + 1 < side.length; i++) face(i < h - 2 ? PALE : CEILING, at(side[i]), fold, at(side[i + 1]), at(side[i + 1]));
    face(GRAY, foot, S(MID + e * PW, PANE, LOW), S(MID + e * PW, PANE, LEVEL), fold);
    // The underside of the side walls.
    away(t, GRAY, S(MID, -30, 40), S(e < 0 ? A : B, FRONT, LOW), at(side[0]), foot, S(e < 0 ? A : B, FOLD, LOW)); away(t, GRAY, S(MID, -30, 40), S(e < 0 ? A : B, FOLD, LOW), foot, S(MID + e * PW, PANE, LOW), S(e < 0 ? A : B, PANE, LOW));
  }
  const cols = fine ? 18 : 1, [a0, b0] = [open[h - 1][0], open[h][0]];
  for (let i = 0; i < cols; i++) { const at = (o, w, v, y) => S(mix(MID - o, MID + w, i / cols), v, y), to = (o, w, v, y) => S(mix(MID - o, MID + w, (i + 1) / cols), v, y), l = MID - a0, r = b0 - MID; away(t, CEILING, S(MID, -31, 40), at(l, r, FRONT, CEIL), to(l, r, FRONT, CEIL), to(FW, FW, FOLD, LEVEL), at(FW, FW, FOLD, LEVEL)); away(t, "metal #969a9d", S(MID, -31, 40), at(FW, FW, FOLD, LEVEL), to(FW, FW, FOLD, LEVEL), to(PW, PW, PANE, LEVEL), at(PW, PW, PANE, LEVEL)); }
  // The floor over the road, the window, and the old canopy's pale edge under the floor.
  block(t, "metal #6d7278", S, MID - PW - 0.05, PANE - 0.22, MID + PW + 0.05, PANE + 0.6, LOW, 3.75); { const Y = span(PANE + 0.1, BACK, fine ? 5 : 1), X = span(A, B, fine ? 12 : 1); for (let i = 0; i + 1 < X.length; i++) for (let j = 0; j + 1 < Y.length; j++) away(t, "metal #8b9094", S(MID, -18, 40), S(X[i], Y[j], UPPER), S(X[i + 1], Y[j], UPPER), S(X[i + 1], Y[j + 1], UPPER), S(X[i], Y[j + 1], UPPER)); }
  for (const X = span(MID - PW, MID + PW, fine ? 15 : 1); X.length > 1; X.shift()) away(t, TEAL, S(MID, 0, 6), S(X[0], PANE, 3.75), S(X[1], PANE, 3.75), S(X[1], PANE, LEVEL), S(X[0], PANE, LEVEL));
  block(t, "paint #f0eee6", S, MID - 17.5, -18.3, MID + 17.5, BACK, 2.84, UPPER);
  for (const [u, e] of [[A, -1], [B, 1]]) for (let i = 0, V2 = span(PANE, BACK, fine ? 4 : 1); i + 1 < V2.length; i++) away(t, "metal #8b9094", S(u + e * 30, -18, 4), S(u - e * 0.4, V2[i], LOW), S(u - e * 0.4, V2[i + 1], LOW), S(u - e * 0.4, V2[i + 1], UPPER), S(u - e * 0.4, V2[i], UPPER));
  if (!fine) return;
  // Mullions, the pale rail behind the glass, dark rooms in both corners and two stretches of lamps over the window.
  for (let i = 0; i <= 30; i++) { const u = i ? (i === 30 ? MID + PW : MID - 20.3 + (i - 1) * 1.4) : MID - PW; tape(t, "metal #b7cfcd", S(MID, 0, 6), S(u, PANE - 0.07, 3.75), S(u, PANE - 0.07, LEVEL), by(x, 0.022)); }
  for (const [y, m, w] of [[4.75, "glass #c2dedb", 0.05], [4.23, GLOW, 0.42], [7.85, "lamp #7f9f98", 0.4], [3.78, FRAME, 0.05]]) tape(t, m, S(MID, 0, 6), S(MID - PW, PANE - 0.02, y), S(MID + PW, PANE - 0.02, y), by(up, w));
  for (const [a, b, m] of [[-18.2, -14.9, "glass #42605f"], [7.2, 8.1, "glass #9b7272"], [17.6, 19.4, "glass #42605f"]]) tape(t, m, S(MID, 0, 6), S(MID + (a + b) / 2, PANE - 0.045, 4.8), S(MID + (a + b) / 2, PANE - 0.045, LEVEL), by(x, (b - a) / 2));
  for (const [y, o] of [[7.5, 0], [7.95, 1.3]]) for (let u = MID - 20.2 + o; u < MID + 21; u += 2.8) if (u < -14.5 || u > -1.5) tape(t, "lamp #fff1d4", S(MID, 0, 6), S(u - 0.17, PANE - 0.05, y), S(u + 0.17, PANE - 0.05, y), by(up, 0.035));
  for (const [a, b, m] of [[-21.4, -14.3, "lamp #ff8f6a"], [-13.4, -7.6, "lamp #ff8f6a"], [7, 13.3, "lamp #ff8f6a"], [14.2, 21.3, "lamp #c89cf0"]]) t.bar(m, S(MID + a, PANE - 0.12, LEVEL - 0.05), S(MID + b, PANE - 0.12, LEVEL - 0.05), 0.07, 0.06);
  // Joints between the panels of the ceiling and the side walls.
  const slope = (v) => mix(CEIL, LEVEL, max(0, min(1, (v - FRONT) / (FOLD - FRONT)))) - 0.012, sky = S(MID, -31, 40), half = (v) => (v < FOLD ? mix(22.1, FW, (v - FRONT) / (FOLD - FRONT)) : mix(FW, PW, (v - FOLD) / (PANE - FOLD)));
  for (const v of [-32.8, -31.9, -30.0, -29, -28]) tape(t, JOINT, sky, S(MID - half(v), v, slope(v)), S(MID + half(v), v, slope(v)), by(z, 0.02)); for (let i = -8; i <= 8; i++) { const u = MID + i * 2.54; tape(t, JOINT, sky, S(u, FRONT, slope(FRONT)), S(u, FOLD, slope(FOLD)), by(x, 0.018)); tape(t, JOINT, sky, S(u, FOLD, slope(FOLD)), S(u, PANE - 0.1, slope(PANE)), by(x, 0.018)); }
  for (let i = -9; i <= 9; i++) if (abs(i) < 9) tape(t, "metal #6f7b89", S(MID, 0, 9.5), S(MID + i * 2.54, FRONT - 0.012, CEIL + 0.02), S(MID + i * 2.54, FRONT - 0.012, HIGH - 0.02), by(x, 0.016)); tape(t, "metal #b8c4d0", S(MID, 0, 9.5), S(A + 1.9, FRONT - 0.014, HIGH - 0.05), S(B - 1.9, FRONT - 0.014, HIGH - 0.05), by(up, 0.045));
  for (const e of [-1, 1]) {
    const lit = (f, y) => S(mix(e < 0 ? A + 0.4 : B - 0.4, MID + e * FW, f) - e * 0.012, mix(FRONT, FOLD, f), mix(LOW, mix(CEIL - 1.2, LEVEL, f), y)), dim = (f, y) => S(MID + e * mix(FW, PW, f) - e * 0.012, mix(FOLD, PANE, f), mix(LOW, LEVEL, y)), o = S(MID + e * 40, -30, 5);
    for (const y of [1 / 3, 2 / 3]) { tape(t, "metal #9aa1a6", o, lit(0, y), lit(1, y), by(up, 0.016)); tape(t, "metal #5d6368", o, dim(0, y), dim(1, y), by(up, 0.016)); } for (const f of [0.33, 0.67]) tape(t, "metal #9aa1a6", o, lit(f, 0), lit(f, 1), by(z, 0.014)); for (const f of [0.22, 0.44, 0.66, 0.88]) tape(t, "metal #5d6368", o, dim(f, 0), dim(f, 1), by(z, 0.014));
    const out = (v, y) => S(e < 0 ? A - 0.012 : B + 0.012, v, y); for (const y of [4.8, 6.4, 7.9]) tape(t, "metal #9fa6ab", S(MID, -20, 5), out(FRONT, y), out(BACK, y), by(up, 0.014)); for (let v = FRONT + 2.54; v < BACK; v += 2.54) tape(t, "metal #9fa6ab", S(MID, v, 5), out(v, LOW), out(v, 7.9), by(z, 0.014));
  }
  // Dark beams under the floor, warm lamps between them and seams on the roof.
  for (let v = PANE + 2; v < -19; v += 2.2) t.bar("metal #62676b", S(A + 0.4, v, UPPER - 0.15), S(B - 0.4, v, UPPER - 0.15), 0.24, 0.3); for (let u = MID - 20; u < MID + 21; u += 5) for (const v of [-23.1, -20.2]) t.bar("lamp #ffe3b3", S(u - 0.5, v, UPPER - 0.03), S(u + 0.5, v, UPPER - 0.03), 0.22, 0.04); for (let u = MID - 15; u < MID + 16; u += 6) for (const v of [-16.5, -11]) t.bar("lamp #ffe3b3", S(u - 0.4, v, 2.83), S(u + 0.4, v, 2.83), 0.3, 0.03);
  for (let i = -8; i <= 8; i++) tape(t, "metal #a6adb2", S(MID, -20, -20), S(MID + i * 2.54, FRONT + 0.3, HIGH + 0.012), S(MID + i * 2.54, BACK, HIGH + 0.012), by(x, 0.03));
}
/** The outline of the two joined glass drums, `out` meters beyond the glass. */
const CORE = [-7.85, -29.6], TURN = 2.15, WIDE = 3.7;
function outline(out, n) {
  const r = WIDE + out, q = 0.55 - out, y = sqrt((WIDE + 0.55) ** 2 - TURN ** 2), a = atan2(y, -TURN), list = [], arc = (cx, cy, rad, from, to, k) => { for (let i = 0; i < k; i++) { const w = mix(from, to, i / k); list.push([CORE[0] + cx + rad * cos(w), CORE[1] + cy + rad * sin(w)]); } }, k = max(1, whole(n / 7));
  arc(TURN, 0, r, -a, a, n); arc(0, y, q, a - PI, -a, k); arc(-TURN, 0, r, PI - a, PI + a, n); arc(0, -y, q, a, PI - a, k); return list;
}
/** The glass drums and every column under the porch. They are a model of their own, because people walk under the porch and have to walk around these. */
export function drums(K) {
  const F = frame(K), { S, on, tape } = F, { pipe, block } = K, s = K.shape(), light = K.shape(), up = [0, 1, 0];
  for (const [t, fine] of [[s, true], [light, false]]) {
    const n = fine ? 28 : 7, ring = (o, h) => outline(o, n).map(([u, v]) => S(u, v, h)), N = fine ? 24 : 7;
    for (const [d, v, r] of [[19.35, -25.6, 0.75], [9.6, -21, 0.7], [14, -12.4, 0.55], [4.7, -12.4, 0.55]]) for (const e of [-1, 1]) { pipe(t, "paint #eceae5", on, MID + e * d, v, r, -0.1, v > -18 ? 2.9 : UPPER + 0.05, N); if (fine && r > 0.6) pipe(t, "paint #d9d6cf", on, MID + e * d, v, r + 0.02, 0.12, 0.2, N); }
    t.skin(DRUM, [ring(0, 2.35), ring(0, 8.35)], { cap: false, base: true }); t.skin(WHITE, (fine ? [[0.02, 8.24], [0.24, 8.3], [0.25, 8.62], [0.18, 8.86], [0, 9.02], [-0.5, 9.1]] : [[0.24, 8.25], [0.2, 9]]).map(([o, h]) => ring(o, h)), { base: true });
    const list = outline(0, n), left = (p) => p[0] < CORE[0] + 0.05;
    if (!fine) { list.forEach((p, i) => { const q = list[(i + 1) % list.length]; if (left(p) && left(q)) K.away(t, DRUM, S(CORE[0] - TURN, CORE[1], 1), S(...p, -0.2), S(...q, -0.2), S(...q, 2.35), S(...p, 2.35)); }); continue; }
    // The left drum stands on the ground behind a pale curb. Its front is left open, since glass here isn't clear and the stairs show through it.
    list.forEach((p, i) => { const q = list[(i + 1) % list.length], back = (p[1] + q[1]) / 2 > CORE[1] + 0.4; if (left(p) && left(q)) { if (back) K.away(s, "glass #5f9c9d", S(CORE[0] - TURN, CORE[1] - 30, 1), S(...p, -0.2), S(...q, -0.2), S(...q, 2.35), S(...p, 2.35)); s.bar("concrete #c9ccc9", S(...p, 0.1), S(...q, 0.1), 0.2, 0.24); } });
    const post = (w, e, h0, h1, r) => { const p = [CORE[0] + e * TURN + (WIDE + 0.03) * sin(w), CORE[1] - (WIDE + 0.03) * cos(w)]; rod(K, s, FRAME, S(...p, h0), S(...p, h1), r, 8); };
    // White posts and rings, counted in the photo: the front of each drum has five posts, and three rings run around both.
    const turn = (d) => (d * PI) / 180; for (const [e, degrees] of [[-1, [-112, -78, -44, -12, 18]], [1, [-18, 12, 44, 78, 112]]]) for (const d of degrees) { post(turn(d), e, e < 0 || abs(d) !== 44 ? 0 : 2.35, 8.3, abs(d) > 100 ? 0.04 : 0.055); }
    for (const w of [150, 200]) for (const e of [-1, 1]) post(turn(w * -e), e, 0, 8.3, 0.05);
    const rail = outline(0.04, n); for (const h of [2.35, 4.25, 6.2]) rail.forEach((p, i) => s.bar(FRAME, S(...p, h), S(...rail[(i + 1) % rail.length], h), 0.09, h < 3 ? 0.14 : 0.07)); rail.forEach((p, i) => { const q = rail[(i + 1) % rail.length]; if (!left(p) && !left(q)) s.bar(FRAME, S(...p, 2.08), S(...q, 2.08), 0.06); });
    for (const h of [4.25, 6.2]) for (const [e, d] of [[-1, -44], [-1, -12], [1, 12], [1, 44]]) { const p = [CORE[0] + e * TURN + (WIDE + 0.12) * sin(turn(d)), CORE[1] - (WIDE + 0.12) * cos(turn(d))]; pipe(s, "metal #9aa3a6", S, ...p, 0.05, h - 0.1, h + 0.1, 8); }
    // The slender dark trees and the sky that the glass mirrors are left to the light of the map. A lift core, the bridge to the upper floor and lamps stand inside.
    block(s, "metal #4e6a6d", S, -12.6, -29.2, -10.4, -27.4, 0, 2.35); block(s, "glass #5e9a9b", S, CORE[0] - 2.2, -26.2 - 0.7, CORE[0] + 2.2, PANE + 0.05, 3.75, 8);
    for (const [u, v] of [[-10.6, -30.4], [-5, -30.4], [-5, -27.8]]) pipe(s, "lamp #ffe3b3", S, u, v, 0.14, 2.28, 2.34, 10);
    // Stairs along the front of the left drum, from its right end up to a landing on the left, between steel rails with six lines.
    const a = [-7.7, -31.7], b = [-12.35, -31.3], k = 15, top = 2.7, at = (f, o) => [mix(a[0], b[0], f), mix(a[1], b[1], f) + o];
    for (let i = 0; i < k; i++) { const c = at((i + 0.5) / k, 0), h = (top * (i + 1)) / k; s.bar("concrete #b9bcba", S(c[0], c[1] - 0.6, h), S(c[0], c[1] + 0.6, h), 0.33, 0.06); s.bar("metal #8d9597", S(c[0] + 0.15, c[1] - 0.6, h - 0.09), S(c[0] + 0.15, c[1] + 0.6, h - 0.09), 0.02, 0.15); }
    for (const o of [-0.64, 0.64]) { s.bar(STEEL, S(...at(0, o), 0.02), S(...at(1, o), top - 0.08), 0.07, 0.3); for (let i = 0; i < 6; i++) s.bar(i === 5 ? FRAME : "metal #c5cbcd", S(...at(0, o), 0.3 + i * 0.14), S(...at(1, o), top + 0.3 + i * 0.14), i === 5 ? 0.06 : 0.025); for (let i = 0; i <= 5; i++) s.bar(FRAME, S(...at(i / 5, o), (top * i) / 5), S(...at(i / 5, o), (top * i) / 5 + 1), 0.05); }
  }
  return { s: soften(s), light, at: F.flat([7, -12.4]) };
}

// ---------------------------------------------------------------- the walks
/** The island in front of the porch and the walk along the hall: gray pavers in yellow curbs, posts, planting, shades, blank signs and palms. */
function island(K, s, light, F) {
  const { flat, on, edge } = F, { block, pipe } = K, lay = (r, m, h, t = s) => K.pave(t, K.ccw(r.map(flat)), m, h), rect = (u0, v0, u1, v1, m, h) => lay([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], m, h);
  const N = -34, TIP = -36.9, BACKSIDE = -18.6, ring = [[-52, N], [-19.4, N], [-16.6, TIP], [9, TIP], [11.6, N], [40, N], [40, BACKSIDE], [-52, BACKSIDE]];
  rect(-52, -36.6, 40, N, ROAD, 0.05); lay(ring, PAVING, 0.13); ring.forEach((p, i) => edge(s, YELLOW, p, ring[(i + 1) % ring.length], 0.07, 0.26, 0.2));
  // Seams between the pavers.
  for (let v = N + 2; v < -22.5; v += 2.4) rect(-51.8, v, 39.8, v + 0.05, SEAM, 0.14); for (let u = -49; u < 39.5; u += 3.2) rect(u, N + 0.2, u + 0.05, -22.4, SEAM, 0.14); for (const v of [-35.6]) rect(-17.4, v, 9.8, v + 0.05, SEAM, 0.14);
  // Ramps marked in blue at both ends of the middle part.
  for (const u of [-18.6, 8.6]) rect(u, N - 0.9, u + 1.9, N + 0.5, "paint #7fa3bd", 0.145);
  // Posts of brushed steel with black tops: along the middle at every 1.33 m, along the sides, and in a row behind the columns.
  const post = (u, v) => { pipe(s, "metal #bcc1c3", on, u, v, 0.075, 0.1, 0.62, 8); pipe(s, "dull #26282a", on, u, v, 0.08, 0.62, 0.86, 8); };
  for (let u = -15.8; u <= 8.4; u += 1.33) post(u, TIP + 0.36); for (const [q, r] of [[-51, -18.6], [11.2, 39.4]]) for (let u = q; u <= r; u += 1.75) post(u, N + 0.62); for (let u = -28.5; u <= 18.4; u += 2) if (u < -13.5 || u > -2) post(u, -23.5);
  // A strip of plants keeps people from the covered road, except in the middle, where they cross to the doors.
  for (const [q, r] of [[-51, -13.6], [-0.4, 39]]) { rect(q, -22.2, r, -19.2, "lawn #5f8b43", 0.15); const n = whole((r - q) / 2.5); for (let k = 0; k < n; k++) { const j = ((k * 7) % 5) * 0.04; loft(K, s, k % 4 === 3 ? "planting #6c8f46" : "planting #3f6e37", [[0.02, 0.12], [-0.06, 0.4], [0.08, 0.62 + j]].map(([g, h]) => [[mix(q, r, k / n) + g, -20.6 + g], [mix(q, r, (k + 1) / n) - g, -20.6 + g], [mix(q, r, (k + 1) / n) - g, -19.6 - g], [mix(q, r, k / n) + g, -19.6 - g]].map((p) => on(...p, h)))); } }
  for (const u of [-46.5, -38.2, -33, 24.4, 30.6, 37]) K.fanPalm(s, light, flat([u, -21.6]), 4.3 + (abs(whole(u)) % 3) * 0.45);
  for (const [u, v] of [[-50, -22.9], [-43.6, -23.1], [-35.6, -23], [-29.6, -21.8], [21, -21.6], [27.4, -23], [34, -23], [38.6, -22.9]]) cycad(K, s, on, u, v);
  // White shades on posts at both sides of the porch.
  for (const u0 of [-47.6, -39.6, 21.6, 29.6]) sail(K, [s, light], on, u0, -32.4, u0 + 7.4, -24, 2.95);
  // Blank blue signs on posts, and red panels, also blank.
  for (const [u, v] of [[-41, -23.2], [-32.4, -23.2], [22.6, -23.2], [31.2, -23.2]]) { s.bar(STEEL, on(u, v, 0), on(u, v, 2.75), 0.07); s.bar("paint #4a7fb0", on(u - 0.28, v - 0.05, 2.45), on(u + 0.28, v - 0.05, 2.45), 0.04, 0.6); } for (const u of [-30.4, 19.8]) { block(s, "paint #a9472f", on, u - 0.28, -22.75, u + 0.28, -22.6, 0.3, 2.9); }
  // The walk along the hall, with the ways over the covered road.
  rect(-73, -13.2, 62, -8.6, PAVING, 0.13); edge(s, YELLOW, [-73, -13.2], [62, -13.2], 0.07, 0.26, 0.2); for (let u = -70; u < 62; u += 3.2) rect(u, -13, u + 0.05, -8.7, SEAM, 0.14); rect(-72.8, -10.9, 61.8, -10.85, SEAM, 0.14);
  for (const [c, n] of [[-50.4, 5], [-7.2, 12], [42, 5]]) for (let k = 0; k < n; k++) { const u = c - (n * 0.95) / 2 + k * 0.95; rect(u, -18.4, u + 0.5, -13.4, "paint #eceae2", 0.085); }
  for (let u = -68; u < 60; u += 4.2) if (abs(u - MID) > 26 && abs(u + 50.4) > 3 && abs(u - 42) > 3) post(u, -12.75);
  // Benches and bins beside the doors.
  for (const u of [-57.5, -44, -38, 27, 35.5, 47.5]) { s.bar("metal #8c9296", on(u - 1.1, -9.25, 0.55), on(u + 1.1, -9.25, 0.55), 0.5, 0.06); s.bar("metal #8c9296", on(u - 1.1, -9, 0.9), on(u + 1.1, -9, 0.9), 0.05, 0.45); for (const a of [-0.9, 0.9]) s.bar("metal #6c7276", on(u + a, -9.25, 0.1), on(u + a, -9.25, 0.55), 0.07, 0.4); pipe(s, "metal #5d6367", on, u + 2, -9.3, 0.28, 0.1, 0.95, 10); }
}
/** Where people walk under something, as [width, height, from, to]: under the porch from the street to the hall, along the hall under the roof's lip, and under the shades. */
const WAYS = [[25.6, 3.4, [-30, -21.6], [19.4, -21.6]], [5.4, 3.4, [-75, -11.4], [64, -11.4]], [10.4, 3.2, [-49, -28.2], [-30, -28.2]], [10.4, 3.2, [19.4, -28.2], [38.5, -28.2]]];
export function gates(K) {
  const { flat } = field(K); return WAYS.map(([width, height, ...ends]) => ({ width, height, ends: ends.map((q) => { const [x, y] = flat(q); return [K.LAT + y / K.KY, K.LON + x / K.KX].map((v) => whole(v * 1e7) / 1e7); }) }));
}
