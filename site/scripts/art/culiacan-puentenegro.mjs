// Puente Negro, the steel railway bridge of 1907 in Culiacán, for culiacan.mjs.
// The track's line and height are the map's own, from rails.json, so everything here is placed by three numbers: t, meters along the track from the south bank to the north; v, meters to its left; and h, meters above the rails.
// Cameras fitted to three photos by Miguel Angel Victoria / Sinaloa 360 (CC BY 4.0), with the great flagpole as a mark, gave: two trusses of seven panels of 30 feet (9.14 m), 5.3 m from side to side and 11.4 m high, eleven pairs of round piers 22.55 m apart, and a third truss with a curved top.
// The year on the portals, the painted walls, the writing on the girders and every sign are left out. Keep them so.
import { readFileSync } from "node:fs";

const { PI, cos, sin, min, max, floor, hypot, abs, round } = Math;
const PANEL = 9.144, HALF = 2.65, PIN = -1.35, T1 = 31, T2 = T1 + 7 * PANEL + 0.97, T3 = 428, BAY = 9.75, EDGE = 19.9;
/** The tops of the trusses over their pins at each panel point: 0 at the ends. */
const PRATT = [0, 9.65, 11.4, 11.4, 11.4, 11.4, 9.65, 0], CURVED = [0, 10.3, 12.4, 13.9, 14.7, 14.7, 13.9, 12.4, 10.3, 0];
/** `EDGE` is where the girders over the boulevard end, on the abutment. Where the round piers of the plain spans stand. */
const PIERS = Array.from({ length: 11 }, (_, k) => 179.9 + 22.55 * k), JOINT = T1 + 7 * PANEL + 0.48, FIRST = T2 + 7 * PANEL + 0.3;
const IRON = "metal #303337", FACE = "metal #373c42", DUST = "metal #54483f", LACE = "metal #2a2d31", PLATE = "metal #2e3135", GIRDER = "metal #292b2e", RIB = "metal #2a2e33", UNDER = "dull #24262a", RUST = "metal #644638", PIPE = "metal #8d9499";
const RAIL = "metal #6d4c3b", HEAD = "metal #b5aea6", BED = "dull #2f2925", WOOD = ["dull #5a4d42", "dull #4c4138", "dull #655749"], STONES = "stone #90807a", WHITE = "concrete #dcd8cf", CEMENT = "concrete #bdb5a7", TAN = "concrete #a3907b", DARK = "concrete #4a4d50", GRAY = "concrete #6f706c", MUD = "concrete #8f6d52";
const PATH = "stone #a08d86", LAWN = "lawn #71894a", BRICK = "stone #98716a", SEAT = "concrete #cdbb9d", GLOW = "neon #8f6be8", STREAK = "neon #5b46cc", UNDERGLOW = "neon #7b5cff";

/** The same number between 0 and 1 for the same k. */
const noise = (k) => { const x = sin(k * 12.9898) * 43758.5453; return x - floor(x); };

/** Where things go on this bridge, and the simple pieces it is built from. */
function frame(K) {
  const s = K.shape(), light = K.shape(), { ground, lerp } = K, A = K.xy([24.8071745, -107.4079374]), B = K.xy([24.8103383, -107.4117167]), long = K.len(A, B), d = [(B[0] - A[0]) / long, (B[1] - A[1]) / long];
  // The track as the map has it: how far to the left of the straight line it runs, and how high.
  const line = [];
  for (const [, ...n] of JSON.parse(readFileSync(new URL("../../../places/mx/culiacan/rails.json", import.meta.url), "utf8")).tracks) { let p = [0, 0, 0]; for (let i = 0; i + 2 < n.length; i += 3) { p = p.map((q, k) => q + n[i + k]); const [x, y, h] = p.map((q) => q / 10), t = (x - A[0]) * d[0] + (y - A[1]) * d[1], v = (y - A[1]) * d[0] - (x - A[0]) * d[1]; if (abs(v) < 26 && t > -130 && t < long + 230) line.push([t, v, h]); } }
  line.sort((a, b) => a[0] - b[0]);
  const track = (t) => { let i = line.findIndex((q) => q[0] > t); i = i < 1 ? (i < 0 ? line.length - 1 : 1) : i; const [a, b] = [line[i - 1], line[i]], k = b[0] - a[0] < 0.01 ? 0 : (t - a[0]) / (b[0] - a[0]); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; };
  /** On the map, meters east and north, for a spot beside the straight line between the bridge's two ends. */
  const flat = ([t, v]) => [A[0] + d[0] * t - d[1] * v, A[1] + d[1] * t + d[0] * v], G = (t, v) => ground(...flat([t, v]));
  const at = ([t, v, h]) => { const [c, up] = track(t), [x, y] = flat([t, v + c]); return [x, up + h, -y]; };
  /** The height over the rails of something at a height on the map. */
  const over = (t, y) => y - track(t)[1], foot = (t, v) => over(t, G(t, v + track(t)[0]));

  // ---- simple shapes in the bridge's own directions
  /** A member from a to b: where a spot is, by meters along it, across the bridge and up from its middle. */
  const member = (a, b, side = [0, 1, 0]) => { const L = hypot(...K.sub(b, a)), e = K.sub(b, a).map((q) => q / L), u0 = K.cross(e, side), l = hypot(...u0), u = u0.map((q) => q / l), w = K.cross(u, e); return { L, p: (x, y, z) => a.map((q, i) => q + e[i] * x + w[i] * y + u[i] * z) }; };
  /** A straight piece of a member, y0 to y1 across and z0 to z1 up. */
  const piece = (o, m, M, x0, x1, y0, y1, z0, z1, ends = false) => {
    const k = [[y0, z0], [y1, z0], [y1, z1], [y0, z1]], P = (x, [y, z]) => at(M.p(x, y, z));
    k.forEach((q, i) => { const r = k[(i + 1) % 4]; o.quad(m, P(x0, q), P(x0, r), P(x1, r), P(x1, q)); });
    if (ends) { o.quad(m, ...k.map((q) => P(x1, q))); o.quad(m, ...[...k].reverse().map((q) => P(x0, q))); }
  };
  const bar = (o, m, a, b, w, h = w, ends = false, side) => { const M = member(a, b, side); piece(o, m, M, 0, M.L, -w / 2, w / 2, -h / 2, h / 2, ends); };
  /** A thin round piece with three sides. */
  const rod = (o, m, a, b, r, side) => { const M = member(a, b, side), k = [0, 1, 2].map((i) => [r * cos(i * 2.0944 + 0.5), r * sin(i * 2.0944 + 0.5)]), P = (x, q) => at(M.p(x, ...q)); k.forEach((q, i) => { const n = k[(i + 1) % 3]; o.quad(m, P(0, q), P(0, n), P(M.L, n), P(M.L, q)); }); };
  /** Flat bars going to and fro across the open side of a member. */
  const lacing = (o, M, y, z, x0, x1, step, both = false, r = 0.026) => { const n = max(2, round((x1 - x0) / step)); for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, b = x0 + ((x1 - x0) * (i + 1)) / n, e = i % 2 ? 1 : -1; for (const f of both ? [e, -e] : [e]) { const [p, q] = [f, -f].map((g, j) => M.p(j ? b : a, ...(Array.isArray(y) ? [y[g < 0 ? 0 : 1], z] : [y, z[g < 0 ? 0 : 1]]))); rod(o, LACE, p, q, r, abs(p[1] - q[1]) > 2 * abs(p[0] - q[0]) ? [1, 0, 0] : undefined); } } };
  /** The head of a rivet on a face that looks along n. */
  const rivet = (m, p, n, r = 0.032) => { const a = abs(n[1]) > 0.7 ? [1, 0, 0] : [0, 1, 0], u = K.cross(n, a), l = hypot(...u), e = u.map((q) => q / l), f = K.cross(n, e), k = [0, 1, 2].map((i) => p.map((q, j) => q + r * (e[j] * cos(i * 2.0944) + f[j] * sin(i * 2.0944)))), top = p.map((q, j) => q + n[j] * r * 0.7); k.forEach((q, i) => s.tri(m, at(q), at(k[(i + 1) % 3]), at(top))); };
  const box = (o, m, t0, t1, v0, v1, h0, h1, ends = true) => { const M = member([t0, 0, 0], [t1, 0, 0]); piece(o, m, M, 0, t1 - t0, v0, v1, h0, h1, ends); };
  /** A box on the ground, turned by an angle from the bridge's direction. Heights are over the ground at its middle. */
  const onLand = (o, m, [t, v], turn, l, w, h0, h1, g = G(t, v)) => { const c = cos(turn), e = sin(turn), r = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => flat([t + (i * l * c - j * w * e) / 2, v + (i * l * e + j * w * c) / 2])); o.skin(m, [h0, h1].map((h) => r.map(([x, y]) => [x, g + h, -y]))); };
  const drum = (o, m, t, v, r, n, list, cap = true) => { const [x, y] = flat([t, v + track(t)[0]]), up = track(t)[1]; o.skin(m, list.map(([h, k = 1]) => K.round(r * k, up + h, n, x, -y)), { cap }); };
  const wide = (o, m, ring, lift) => K.pave(o, ring.map(flat), m, lift);

  return { s, light, ground, lerp, long, track, flat, G, at, over, foot, member, piece, bar, rod, lacing, rivet, box, onLand, drum, wide };
}

export function bridge(K) {
  const { s, light, long, track, flat, G, at, foot, member, piece, bar, rod, lacing, rivet, box, onLand, drum, wide } = frame(K);

  // ---- the two pin trusses of 1907
  const pinTruss = (t0) => {
    const N = 7, node = (i, v, top) => [t0 + i * PANEL, v, PIN + (top ? PRATT[i] : 0)];
    for (const e of [-1, 1]) {
      const v = e * HALF, U = (i) => node(i, v, true), L = (i) => node(i, v, false), Q = (i) => (i === 0 || i === N ? L(i) : U(i));
      for (let i = 0; i < N; i++) {
        // The slanted ends and the top: a cover plate, two webs, and bars laced across the open side below.
        const M = member(Q(i), Q(i + 1)), post = i === 0 || i === N - 1;
        piece(s, post ? FACE : DUST, M, -0.08, M.L + 0.08, -0.3, 0.3, 0.2, 0.235); for (const y of [-0.235, 0.235]) { piece(s, IRON, M, 0, M.L, y - 0.02, y + 0.02, -0.21, 0.2); piece(s, LACE, M, 0, M.L, y - 0.05, y + 0.05, -0.235, -0.21); }
        lacing(s, M, [-0.23, 0.23], -0.22, 0.3, M.L - 0.3, 0.5, post);
        if (post) for (let x = 0.4; x < M.L - 0.2; x += 0.3) for (const y of [-0.255, 0.255]) rivet(FACE, M.p(x, y, 0.235), K.sub(M.p(0, 0, 1), M.p(0, 0, 0)));
        // Light on the underside, which by day lies in shade.
        { const P = (x, y) => at(M.p(x, y, -0.245)), [a, b, c, d] = [P(0.3, -0.06), P(M.L - 0.3, -0.06), P(M.L - 0.3, 0.06), P(0.3, 0.06)], up = K.cross(K.sub(b, a), K.sub(d, a))[1]; s.quad(UNDERGLOW, ...(up < 0 ? [a, b, c, d] : [a, d, c, b])); }
        // The bottom: stiff and laced in the two panels at each end, flat eyebars between them.
        const C = member(L(i), L(i + 1)); if (i < 2 || i > 4) { for (const y of [-0.2, 0.2]) piece(s, IRON, C, 0, C.L, y - 0.025, y + 0.025, -0.16, 0.16); lacing(s, C, [-0.2, 0.2], 0.15, 0.2, C.L - 0.2, 0.55); } else for (const y of [-0.24, -0.1, 0.1, 0.24]) piece(s, y < 0 ? IRON : RUST, C, 0, C.L, y - 0.02, y + 0.02, -0.09, 0.09);
      }
      for (let i = 1; i < N; i++) {
        // Upright posts of two channels with bars laced between them. The first and last only hang.
        const M = member(L(i), U(i)), thin = i === 1 || i === N - 1, w = thin ? 0.12 : 0.17, dep = thin ? 0.11 : 0.17;
        for (const y of [-w, w]) piece(s, IRON, M, -0.15, M.L - 0.05, y - 0.02, y + 0.02, -dep, dep);
        if (thin) piece(s, IRON, M, 0.1, M.L - 0.1, -w, w, -0.012, 0.012); else for (const z of [-dep + 0.01, dep - 0.01]) lacing(s, M, [-w, w], z, 1.9, M.L - 0.7, 0.42);
        if (!thin) for (const z of [-1, 1]) piece(s, PLATE, M, 0, 1.75, -w, w, z * dep - 0.012, z * dep + 0.012);
        // The knee plate on the inside, down to the floor beam.
        const t = L(i)[0], a = [t, e * 2.44, 1.25], b = [t, e * 1.98, 0.17], c = [t, e * 2.44, 0.17]; for (const f of [-0.015, 0.015]) { const tri = [a, b, c].map(([x, y, h]) => at([x + f, y, h])); s.tri(PLATE, ...(f * e > 0 ? tri : tri.reverse())); }
        // Plates and pins where the members meet.
        for (const [q, l, h] of [[U(i), 0.62, 0.34], [L(i), 0.42, 0.34]]) for (const f of [-1, 1]) { const y = q[1] + f * 0.315, C = member([q[0] - l, y, q[2]], [q[0] + l, y, q[2]]); piece(s, PLATE, C, 0, 2 * l, -0.012, 0.012, -h, h, true); if (f === e) { for (const x of [0.12, 0.45, 0.8, 1.15].filter((x) => x < 2 * l)) for (const z of [-h + 0.09, h - 0.09]) rivet(PLATE, C.p(x, 0.012 * f, z), [0, f, 0]); const D = member([q[0], y, q[2]], [q[0], y + f * 0.1, q[2]], [1, 0, 0]), ring = Array.from({ length: 6 }, (_, k) => [0.13 * cos(k * PI / 3), 0.13 * sin(k * PI / 3)]); ring.forEach((g, k) => { const n = ring[(k + 1) % 6]; s.quad(LACE, at(D.p(0, ...g)), at(D.p(0, ...n)), at(D.p(0.1, ...n)), at(D.p(0.1, ...g))); s.tri(PLATE, at(D.p(0.1, 0, 0)), at(D.p(0.1, ...g)), at(D.p(0.1, ...n))); }); } }
      }
      // Slanted eyebars in pairs, and thin rods against them in the middle panels.
      const pair = (a, b) => { for (const y of [-0.13, 0.13]) bar(s, IRON, [a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], 0.035, 0.15); }, thinRod = (a, b) => { const M = member(a, b); piece(s, RUST, M, 0, M.L, -0.022, 0.022, -0.022, 0.022); piece(s, RUST, M, 1.5, 1.95, -0.045, 0.045, -0.045, 0.045, true); };
      pair(U(1), L(2)); pair(U(2), L(3)); pair(U(3), L(4)); pair(U(4), L(3)); pair(U(5), L(4)); pair(U(6), L(5)); thinRod(L(2), U(3)); thinRod(L(5), U(4));
      // Shoes at both ends.
      for (const [i, f] of [[0, 1], [N, -1]]) { const [t] = L(i); box(s, PLATE, t - 0.45, t + 0.45, v - 0.42, v + 0.42, PIN - 0.62, PIN - 0.18); box(s, PLATE, t - 0.75 * f - 0.1, t - 0.75 * f + 0.65, v - 0.45, v + 0.45, PIN + 0.28, PIN + 0.33); box(s, RUST, t - 0.6, t + 0.6, v - 0.55, v + 0.55, PIN - 0.8, PIN - 0.62); }
    }
    const across = (i, h, m = IRON, w = 0.1) => bar(s, m, [t0 + i * PANEL, -HALF + 0.2, h], [t0 + i * PANEL, HALF - 0.2, h], w, w, false, [1, 0, 0]);
    for (let i = 1; i < N; i++) {
      const t = t0 + i * PANEL, h = PIN + PRATT[i];
      // Floor beams under the deck, with a flange, reaching out to the pins.
      for (const e of [-1, 1]) box(s, PLATE, t - 0.03, t + 0.03, min(e * 2.37, e * 2.6), max(e * 2.37, e * 2.6), PIN - 0.75, -0.25); box(s, PLATE, t - 0.03, t + 0.03, -2.6, 2.6, -2.05, -1.5); box(s, RUST, t - 0.17, t + 0.17, -2.62, 2.62, -2.1, -2.05);
      if (i === 1 || i === N - 1) continue;
      // Between the posts at the top: a laced strut, and crossed bars over a second strut.
      const M = member([t, -HALF + 0.25, h], [t, HALF - 0.25, h], [1, 0, 0]); for (const z of [-0.17, 0.17]) piece(s, IRON, M, 0, M.L, -0.06, 0.06, z - 0.03, z + 0.03); lacing(s, M, 0, [-0.15, 0.15], 0, M.L, 0.4);
      across(i, h - 2.2, IRON, 0.11); for (const e of [-1, 1]) rod(s, IRON, [t, e * (HALF - 0.2), h - 0.25], [t, -e * (HALF - 0.2), h - 2.15], 0.05, [1, 0, 0]); box(s, PLATE, t - 0.06, t + 0.06, -0.2, 0.2, h - 1.38, h - 1.02);
    }
    for (let i = 0; i < N; i++) {
      // Crossed bars under the deck, and over the train: one laced, one plain.
      for (const e of [-1, 1]) bar(s, RUST, [t0 + i * PANEL, -2.4 * e, -1.72], [t0 + (i + 1) * PANEL, 2.4 * e, -1.72], 0.13, 0.05);
      if (i === 0 || i === N - 1) continue;
      const f = i % 2 ? 1 : -1, a = [t0 + i * PANEL, -f * (HALF - 0.2), PIN + PRATT[i]], b = [t0 + (i + 1) * PANEL, f * (HALF - 0.2), PIN + PRATT[i + 1]], M = member(a, b); for (const z of [-0.16, 0.16]) piece(s, IRON, M, 0, M.L, -0.05, 0.05, z - 0.025, z + 0.025); lacing(s, M, 0, [-0.15, 0.15], 0, M.L, 0.42); bar(s, "metal #858583", [a[0], -a[1], a[2] + 0.1], [b[0], -b[1], b[2] + 0.1], 0.08);
    }
    // The portals at both ends, in the plane of the slanted posts: two struts, a lattice, a bare plate in the middle and curved knees.
    for (const i of [0, N]) {
      const f = i ? -1 : 1, low = [t0 + i * PANEL, 0, PIN], hip = [t0 + (i + f) * PANEL, 0, PIN + PRATT[1]], L = hypot(hip[0] - low[0], hip[2] - low[2]), X = (y, z, o = 0.05) => { const k = 1 - z / L; return [low[0] + (hip[0] - low[0]) * k - f * o * 0.72, y, low[2] + (hip[2] - low[2]) * k + o * 0.69]; }, r = (a, b, w = 0.05) => rod(s, IRON, X(...a), X(...b), w, [1, 0, 0]);
      for (const z of [0, 1.75]) bar(s, FACE, X(-HALF + 0.2, z), X(HALF - 0.2, z), 0.2, 0.09, false, [1, 0, 0]);
      const y = [-2.4, -1.6, -0.8, 0, 0.8, 1.6, 2.4]; for (let k = 0; k < 6; k++) { r([y[k], k % 2 ? 0 : 1.75], [y[k + 1], k % 2 ? 1.75 : 0]); r([y[k], k % 2 ? 1.75 : 0], [y[k + 1], k % 2 ? 0 : 1.75]); }
      const shield = [[-0.42, 0.12], [0.42, 0.12], [0.55, 0.55], [0.3, 1.2], [0, 1.65], [-0.3, 1.2], [-0.55, 0.55]]; for (const o of [0.12, 0]) for (let k = 1; k + 1 < shield.length; k++) { const q = [shield[0], shield[k], shield[k + 1]].map((g) => at(X(...g, o))), up = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0]))[1]; s.tri(PLATE, ...((up > 0) === (o > 0) ? q : q.reverse())); }
      for (const e of [-1, 1]) { const knee = [[0.75, 1.8], [1.35, 2.2], [1.9, 3.1], [2.38, 4.3]]; for (let k = 0; k < 3; k++) { r([e * knee[k][0], knee[k][1]], [e * knee[k + 1][0], knee[k + 1][1]], 0.08); } r([e * 1.35, 2.2], [e * 1.9, 1.75]); r([e * 1.35, 2.2], [e * 2.4, 2.5]); r([e * 1.9, 3.1], [e * 2.4, 2.5]); }
    }
  };
  pinTruss(T1); pinTruss(T2);

  // ---- the third truss, riveted, with a curved top in nine panels
  {
    const N = 9, node = (i, v, top) => [T3 + i * BAY, v, PIN + (top ? CURVED[i] : 0)], TOP = "metal #7a695b", OLD = "metal #4b443f";
    for (const e of [-1, 1]) {
      const v = e * HALF, U = (i) => node(i, v, true), L = (i) => node(i, v, false), Q = (i) => (i === 0 || i === N ? L(i) : U(i));
      for (let i = 0; i < N; i++) { const M = member(Q(i), Q(i + 1)); piece(s, TOP, M, -0.06, M.L + 0.06, -0.3, 0.3, 0.22, 0.26); for (const y of [-0.24, 0.24]) piece(s, OLD, M, 0, M.L, y - 0.025, y + 0.025, -0.22, 0.22); lacing(s, M, [-0.23, 0.23], -0.21, 0.3, M.L - 0.3, 0.75); const C = member(L(i), L(i + 1)); for (const y of [-0.2, 0.2]) piece(s, OLD, C, 0, C.L, y - 0.03, y + 0.03, -0.2, 0.2); }
      for (let i = 1; i < N; i++) { const M = member(L(i), U(i)); for (const y of [-0.17, 0.17]) piece(s, OLD, M, 0, M.L, y - 0.02, y + 0.02, -0.15, 0.15); lacing(s, M, [-0.17, 0.17], 0, 1.6, M.L - 0.5, 0.6); const t = L(i)[0], c = [[t, e * 2.44, 1.7], [t, e * 1.95, 0.17], [t, e * 2.44, 0.17]]; for (const f of [-0.02, 0.02]) { const q = c.map(([x, y, h]) => at([x + f, y, h])); s.tri(PLATE, ...(f * e > 0 ? q : q.reverse())); } for (const [q, l, h] of [[U(i), 0.7, 0.42], [L(i), 0.75, 0.42]]) { const y = q[1] + e * 0.29; box(s, PLATE, q[0] - l, q[0] + l, y - 0.015, y + 0.015, q[2] - h, q[2] + h); } }
      for (let i = 1; i < N - 1; i++) { const go = (a, b) => { const M = member(a, b); for (const y of [-0.13, 0.13]) piece(s, OLD, M, 0, M.L, y - 0.02, y + 0.02, -0.12, 0.12); }; if (i <= 4) go(U(i), L(i + 1)); if (i >= 4) go(U(i + 1), L(i)); }
      for (const i of [0, N]) { const [t] = L(i); box(s, PLATE, t - 0.6, t + 0.6, v - 0.5, v + 0.5, PIN - 0.75, PIN - 0.2); }
    }
    for (let i = 1; i < N; i++) {
      const t = T3 + i * BAY, h = PIN + CURVED[i]; box(s, PLATE, t - 0.03, t + 0.03, -2.6, 2.6, -2.15, -1.5); box(s, RUST, t - 0.18, t + 0.18, -2.62, 2.62, -2.2, -2.15); for (const e of [-1, 1]) box(s, PLATE, t - 0.03, t + 0.03, min(e * 2.37, e * 2.6), max(e * 2.37, e * 2.6), PIN - 0.75, -0.25);
      bar(s, OLD, [t, -HALF + 0.2, h], [t, HALF - 0.2, h], 0.22, 0.3, false, [1, 0, 0]); if (i > 1 && i < N - 1) { bar(s, OLD, [t, -HALF + 0.2, h - 1.9], [t, HALF - 0.2, h - 1.9], 0.12, 0.12, false, [1, 0, 0]); for (const e of [-1, 1]) rod(s, OLD, [t, e * 2.45, h - 0.2], [t, -e * 2.45, h - 1.85], 0.05, [1, 0, 0]); }
      if (i < N - 1) for (const e of [-1, 1]) bar(s, OLD, [t, -e * 2.45, h], [t + BAY, e * 2.45, PIN + CURVED[i + 1]], 0.1);
    }
    for (let i = 0; i < N; i++) for (const e of [-1, 1]) bar(s, RUST, [T3 + i * BAY, -2.4 * e, -1.75], [T3 + (i + 1) * BAY, 2.4 * e, -1.75], 0.13, 0.05);
    // Its portals are arches of plate.
    for (const i of [0, N]) {
      const f = i ? -1 : 1, X = (y, z, o) => { const L = hypot(BAY, CURVED[1]), k = 1 - z / L; return [T3 + i * BAY + f * BAY * k - f * o * 0.7, y, PIN + CURVED[1] * k + o * 0.7]; }, n = 10, y = (k) => -2.4 + (4.8 * k) / n, low = (k) => 1.35 + 2.4 * abs(y(k) / 2.4) ** 2.6;
      for (let k = 0; k < n; k++) for (const o of [0.12, 0]) { const q = [X(y(k), 0.05, o), X(y(k + 1), 0.05, o), X(y(k + 1), low(k + 1), o), X(y(k), low(k), o)].map(at), up = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0]))[1]; s.quad(OLD, ...((up > 0) === (o > 0) ? q : q.reverse())); }
    }
  }

  // ---- the deck: sleepers on girders, under rails that lie on the map's own
  const END = long, ends = [23, T1 - 0.4, JOINT, FIRST, ...PIERS, T3 - 0.4, T3 + 9 * BAY + 0.4, END], truss = (t) => (t > T1 - 0.5 && t < FIRST) || t > T3 - 0.5;
  for (let i = 0; i + 1 < ends.length; i++) {
    const [a, b] = [ends[i], ends[i + 1]], mid = (a + b) / 2, inside = truss(mid), low = inside ? -1.56 : -2.42, n = max(1, round((b - a) / 11)), m = inside ? GIRDER : "metal #2d3033"; if (mid < T1) continue;
    for (let k = 0; k < n; k++) { const p = a + ((b - a) * k) / n + (k ? 0 : 0.12), q = a + ((b - a) * (k + 1)) / n - (k + 1 < n ? 0 : 0.12); for (const e of [-1, 1]) { const x = [e * 2.36, e * 2.31].sort((g, h) => g - h); box(s, m, p, q, ...x, low, 0.1, !k || k + 1 === n); box(s, RIB, p, q, ...[e * 2.2, e * 2.43].sort((g, h) => g - h), low - 0.03, low + 0.02, !k || k + 1 === n); } box(s, UNDER, p, q, -2.31, 2.31, -1.545, -1.52, false); if (inside) for (const v of [-1, 1]) box(s, RIB, p, q, v - 0.12, v + 0.12, -1.7, -1.545, false); }
    if (!inside) for (const e of [-1, 1]) for (const f of [0.25, 0.75]) { const t = a + (b - a) * f, P = (x, y) => at([x, e * y, low - 0.04]), q = [P(t - 1.6, 2.24), P(t + 1.6, 2.24), P(t + 1.6, 2.4), P(t - 1.6, 2.4)], up = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0]))[1]; s.quad(UNDERGLOW, ...(up < 0 ? q : q.reverse())); }
    const ribs = round((b - a) / 1.31); for (let k = 0; k <= ribs; k++) { const t = a + 0.15 + ((b - a - 0.3) * k) / ribs; for (const e of [-1, 1]) box(s, RIB, t - 0.045, t + 0.045, ...[e * 2.36, e * 2.42].sort((g, h) => g - h), low + 0.02, 0, false); }
    if (!inside) for (let k = 0; k < 4; k++) { const t = a + ((k + 0.5) * (b - a)) / 4; for (const e of [-1, 1]) rod(s, RIB, [t, -2.3 * e, -1.56], [t, 2.3 * e, -2.38], 0.05, [1, 0, 0]); bar(s, RIB, [t, -2.3, -2.38], [t, 2.3, -2.38], 0.1, 0.1, false, [1, 0, 0]); }
  }
  for (let t = T1 - 0.4; t < END; t += 8) { const q = min(END, t + 8); box(s, BED, t, q, -1.9, 1.9, 0.02, 0.06, false); for (const e of [-1, 1]) { box(s, BED, t, q, ...[e * 1.88, e * 2.33].sort((g, h) => g - h), 0.09, 0.115, false); box(s, WOOD[1], t, q, ...[e * 1.86, e * 2.04].sort((g, h) => g - h), 0.16, 0.26, false); } }
  const tie = (t, half, j, h = 0.155) => { const o = (noise(j) - 0.5) * 0.1, q = [t - 0.115, t + 0.115], m = WOOD[floor(noise(j + 7) * 3)], P = (x, y, z) => at([x, y + o, z]); s.quad(m, P(q[0], -half, h), P(q[1], -half, h), P(q[1], half, h), P(q[0], half, h)); s.quad(m, P(q[0], half, 0.03), P(q[0], -half, 0.03), P(q[0], -half, h), P(q[0], half, h)); s.quad(m, P(q[1], -half, 0.03), P(q[1], half, 0.03), P(q[1], half, h), P(q[1], -half, h)); if (half > 2) for (const e of [-1, 1]) { const w = [P(q[0], e * half, -0.12), P(q[1], e * half, -0.12), P(q[1], e * half, h), P(q[0], e * half, h)]; s.quad(m, ...(e < 0 ? w : w.reverse())); } };
  for (let t = T1 - 0.2, j = 0; t < END - 0.2; t += 0.47, j++) tie(t, 2.42, j); for (let t = 0.4, j = 5000; t < T1 - 0.5; t += 0.58, j++) tie(t, 1.3, j, 0.12);
  for (let t = 0; t < END; t += 9.5) for (const e of [-1, 1]) { const q = min(END, t + 9.5); box(s, RAIL, t, q, e * 0.755 - 0.036, e * 0.755 + 0.036, 0.1, 0.215, false); box(s, HEAD, t, q, e * 0.755 - 0.022, e * 0.755 + 0.022, 0.215, 0.222, false); }

  // ---- piers
  const pier = (t, v, r, top, paint, n = 18) => { const g = foot(t, v) - 1.2, mud = min(g + 1.2 + 1.7, top - 1); drum(s, MUD, t, v, r * 1.01, n, [[g], [mud]], false); drum(s, paint, t, v, r, n, [[mud], [top - 0.35]], false); drum(s, paint, t, v, r * 1.05, n, [[top - 0.35], [top]]); drum(light, paint, t, v, r, 8, [[g], [top]]); return g + 1.2; };
  for (const [t, braced] of [[JOINT, false], [FIRST - 0.3, true]]) {
    const top = PIN - 0.8, r = 1.3; let g = 0; for (const e of [-1, 1]) { g = pier(t, e * HALF, r, top, DARK, 20); for (const h of [top - 2.2, top - 4.2]) if (h > g + 2) drum(s, "concrete #55585b", t, e * HALF, r * 1.02, 20, [[h, 0.98], [h + 0.03], [h + 0.09], [h + 0.12, 0.98]], false); }
    box(s, PLATE, t - 0.5, t + 0.5, -1.4, 1.4, top - 0.75, top - 0.1); if (braced) { const h = top - 0.9, n = 3, q = (h - g - 0.4) / n; for (let k = 0; k < n; k++) for (const f of [-0.3, 0.3]) { for (const e of [-1, 1]) rod(s, RUST, [t + f, -e * 1.42, h - q * k], [t + f, e * 1.42, h - q * (k + 1)], 0.055, [1, 0, 0]); bar(s, RUST, [t + f, -1.42, h - q * (k + 1)], [t + f, 1.42, h - q * (k + 1)], 0.08, 0.08, false, [1, 0, 0]); } }
  }
  for (const t of PIERS) { for (const e of [-1, 1]) { pier(t, e * 1.55, 1.08, -2.72, GRAY); box(s, RUST, t - 0.75, t + 0.75, e * 1.95 - 0.4, e * 1.95 + 0.4, -2.72, -2.45); } box(s, GRAY, t - 0.55, t + 0.55, -0.9, 0.9, -3.6, -2.95); }
  for (const t of [T3 - 0.2, T3 + 9 * BAY + 0.2]) { const g = foot(t, 0) - 1.5, ring = (h, a, b) => [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => at([t + i, j, h])); for (const o of [s, light]) { o.skin(TAN, [ring(g, 1.45, 4), ring(-2.75, 1.15, 3.65)], { cap: o === light }); if (o === s) { s.skin(TAN, [ring(-2.75, 1.32, 3.85), ring(-2.15, 1.32, 3.85)], { base: true }); s.skin(MUD, [ring(g, 1.47, 4.02), ring(g + 2.6, 1.42, 3.92)], { cap: false }); } } }

  // ---- the south bank: the girders over the boulevard, the concrete abutment and what stands by it
  for (const e of [-1, 1]) {
    const v = [e * 3.02, e * 2.96].sort((g, h) => g - h); box(s, "metal #23262a", -1, EDGE, ...v, -2.35, 0.42); box(light, "metal #23262a", -1, EDGE, ...v, -2.35, 0.42);
    for (const [h0, h1] of [[0.42, 0.47], [-2.4, -2.35]]) box(s, "metal #1c1f22", -1, EDGE, e * 2.99 - 0.2, e * 2.99 + 0.2, h0, h1); box(s, "metal #858b8d", -0.9, EDGE - 0.1, ...[e * 2.95, e * 2.9].sort((g, h) => g - h), -0.15, 0.4);
    for (let k = 0; k <= 9; k++) { const t = -0.9 + ((EDGE + 0.8) * k) / 9; box(s, "metal #1c1f22", t - 0.09, t + 0.09, ...[e * 3.02, e * 3.09].sort((g, h) => g - h), -2.35, 0.42); for (let j = 0; j < 9; j++) for (const x of [-0.14, 0.14]) rivet("metal #1c1f22", [t + x, e * 3.02, -2.2 + j * 0.31], [0, e, 0], 0.028); if (k && k < 9) { const q = [[2.9, 0.38], [2.9, -0.05], [2.45, -0.05]]; for (const f of [-0.06, 0.06]) { const p = q.map(([y, h]) => at([t + f, e * y, h])); s.tri("metal #858b8d", ...(f * e < 0 ? p : p.reverse())); } const p = [[2.9, 0.38], [2.45, -0.05]].flatMap(([y, h]) => [at([t - 0.06, e * y, h]), at([t + 0.06, e * y, h])]); K.away(s, "metal #858b8d", at([t, e * 2.95, -0.5]), p[0], p[1], p[3], p[2]); } }
  }
  // Ballast under the track as far as the first truss.
  box(s, STONES, -1, EDGE, -2.92, 2.92, 0, 0.07); box(s, UNDER, -1, EDGE, -2.95, 2.95, -1.65, -1.55);
  for (const o of [s, light]) { box(o, CEMENT, -1.6, -0.4, -3.6, 3.6, foot(-1, 0) - 1, -0.3); box(o, CEMENT, EDGE - 0.4, EDGE + 0.5, -3.2, 3.2, foot(EDGE, 0) - 1, -2.42); }
  // Two blocks, the first one wider toward the park, with gravel and dry grass on top.
  const block = (t0, t1, v0, v1, top) => { for (const o of [s, light]) { const g = min(foot(t0, v0), foot(t1, v1), foot(t1, v0)) - 1; box(o, WHITE, t0, t1, v0, v1, g, top); } box(s, STONES, t0 + 0.3, t1 - 0.3, v0 + 0.3, v1 - 0.3, top - 0.1, top + 0.03); };
  block(EDGE + 0.1, 24.6, -8.8, 4.2, 0); block(24.6, T1 - 0.6, -5, 4.2, 0); box(s, STONES, EDGE, T1 - 0.5, -2.5, 2.5, 0, 0.07); box(s, CEMENT, T1 - 0.7, T1 + 1.6, -4.2, 4.2, foot(T1, 0) - 1.2, PIN - 0.8); box(light, CEMENT, T1 - 0.7, T1 + 1.6, -4.2, 4.2, foot(T1, 0) - 1.2, PIN - 0.8);
  for (const e of [-1, 1]) box(s, CEMENT, T1 - 2.3, T1 - 0.7, ...[e * 1.7, e * 3.3].sort((g, h) => g - h), 0, 0.22);
  const tuft = (t, v, h, r, j, dry) => { for (let k = 0; k < 9; k++) { const w = noise(j + k) * 6.28, l = r * (0.3 + 0.7 * noise(j + k + 40)), x = [t + cos(w) * l, v + sin(w) * l], up = 0.35 + 0.45 * noise(j + k + 80), q = [at([x[0] - 0.05, x[1] + 0.05, h]), at([x[0] + 0.05, x[1] - 0.05, h]), at([x[0] + 0.25 * cos(w), x[1] + 0.25 * sin(w), h + up])]; s.tri(dry ? "planting #a99a52" : "planting #86993f", ...q); s.tri(dry ? "planting #a99a52" : "planting #86993f", q[1], q[0], q[2]); } };
  for (let j = 0; j < 46; j++) { const t = EDGE + 0.6 + noise(j) * 3.8, v = -8.3 + noise(j + 300) * 4.6; tuft(t, v, 0.02, 0.5, j * 11, false); } for (let j = 0; j < 16; j++) tuft(25 + noise(j + 90) * 4.6, j % 2 ? -3.2 - noise(j) * 1.4 : 2.9 + noise(j), 0.02, 0.45, j * 13, true);
  // On the other side a paved slope between white walls.
  { const h0 = -1.6, h1 = -3.4, q = [[EDGE + 0.1, 4.2, h0], [EDGE + 0.2, 13, h1], [28.5, 15.6, h1], [T1 - 0.7, 4.2, h0]], low = q.map(([t, v]) => [t, v, foot(t, v) - 1]); for (const o of [s, light]) { o.quad(CEMENT, ...[...q].reverse().map(at)); q.forEach((p, i) => { const j = (i + 1) % 4; if (i < 3) o.quad(WHITE, at(p), at(q[j]), at(low[j]), at(low[i])); }); } }
  // A small white hut with a dark door.
  onLand(s, WHITE, [26.2, -7.6], 0, 2, 2.2, -0.3, 2.4); onLand(s, CEMENT, [26.2, -7.6], 0, 2.4, 2.6, 2.4, 2.55); onLand(s, "metal #2b2e31", [26.2, -8.72], 0, 1, 0.06, 0.25, 2);

  // ---- a gray pipe along the west side, and the lights
  const tube = (a, b) => { const M = member(a, b), n = 7, P = (x, k) => at(M.p(x, 0.13 * cos((k / n) * 2 * PI), 0.13 * sin((k / n) * 2 * PI))); for (let k = 0; k < n; k++) s.quad(PIPE, P(0, k), P(0, k + 1), P(M.L, k + 1), P(M.L, k)); };
  const run = [[T1 + 0.5, -0.75]]; for (let t = T1 + 9; t < FIRST - 1; t += 9) run.push([t, -0.75]); run.push([FIRST, -0.75], [FIRST + 3, -1.05], [FIRST + 6, -1.3]); for (const t of PIERS) run.push([t, -1.3], [t + 11, -1.3]); run.push([T3 - 3, -1.2], [T3, -0.75]); for (let i = 1; i <= 9; i++) run.push([T3 + i * BAY, -0.75]);
  for (let i = 0; i + 1 < run.length; i++) { const v = (t) => (truss(t) ? 3.12 : 2.62), [a, b] = [run[i], run[i + 1]]; if (b[0] - a[0] > 0.5) tube([a[0], v(a[0]), a[1]], [b[0], v(b[0]), b[1]]); box(s, RIB, a[0] - 0.04, a[0] + 0.04, 2.4, v(a[0]) + 0.14, a[1] - 0.2, a[1] - 0.13); }
  // Floodlights on arms beside the first two trusses, others on the posts, and the streaks they leave on the iron after dark.
  for (const t0 of [T1, T2]) for (const e of [-1, 1]) {
    for (let k = 0; k < 10; k++) { const t = t0 + 4 + k * 6.25, a = [t, e * 2.9, PIN - 0.15], b = [t + 0.6, e * 4.7, PIN - 0.25]; rod(s, RIB, a, b, 0.035); rod(s, RIB, [t, e * 2.9, PIN - 0.75], [t + 0.35, e * 3.8, PIN - 0.2], 0.025); rod(s, RIB, [t, e * 2.9, PIN - 0.75], a, 0.03); box(s, "metal #202326", t + 0.33, t + 0.87, e * 4.7 - 0.1, e * 4.7 + 0.1, PIN - 0.27, PIN + 0.12); box(s, GLOW, t + 0.38, t + 0.82, ...[e * 4.6, e * 4.57].sort((g, h) => g - h), PIN - 0.22, PIN + 0.07); }
    for (let i = 1; i < 7; i++) { const t = t0 + i * PANEL, o = e * (HALF + 0.4), h = PIN + 4.6; box(s, "metal #202326", t - 0.14, t + 0.14, o - 0.12, o + 0.12, h, h + 0.28); box(s, GLOW, t - 0.11, t + 0.11, o - 0.09, o + 0.09, h + 0.28, h + 0.31); box(s, GLOW, t - 0.1, t + 0.1, e * (HALF + 0.36) - 0.06, e * (HALF + 0.36) + 0.06, PIN - 0.1, PIN); bar(s, RIB, [t, e * (HALF + 0.15), h + 0.1], [t, o, h + 0.1], 0.04, 0.04, false, [1, 0, 0]); const y = e * (HALF + (i === 1 || i === 6 ? 0.142 : 0.192)), hi = 5, P = (x, z) => at([t + x, y, PIN + z]), q = [P(-0.13, 0.35), P(0.13, 0.35), P(0.03, hi), P(-0.03, hi)]; s.quad(STREAK, ...(e < 0 ? q : q.reverse())); }
    for (const [i, f] of [[0, 1], [7, -1]]) { const a = [t0 + i * PANEL, e * (HALF + 0.257), PIN], b = [t0 + (i + f) * PANEL, e * (HALF + 0.257), PIN + PRATT[1]], M = member(a, b), P = (x, z) => at(M.p(x, 0, z)), q = [P(0.8, -0.19), P(0.8, 0.19), P(8.5, 0.05), P(8.5, -0.05)], n = K.cross(K.sub(q[1], q[0]), K.sub(q[2], q[0])), out = K.sub(at([a[0], a[1] + e, a[2]]), at(a)); s.quad(STREAK, ...(n[0] * out[0] + n[2] * out[2] > 0 ? q : q.reverse())); const c = [t0 + i * PANEL + f * 0.7, e * (HALF + 0.55), PIN + 0.1]; box(s, "metal #202326", c[0] - 0.2, c[0] + 0.2, c[1] - 0.14, c[1] + 0.14, c[2] - 0.15, c[2] + 0.12); box(s, GLOW, c[0] - 0.16, c[0] + 0.16, c[1] - 0.11, c[1] + 0.11, c[2] + 0.12, c[2] + 0.15); }
  }

  // ---- from far away: the same trusses in a few bars, and the deep girders between them
  const far = (t0, step, tops, m) => { const N = tops.length - 1; for (const v of [-HALF, HALF]) { const P = (i, top) => [t0 + i * step, v, PIN + (top ? tops[i] : 0)]; for (let i = 0; i < N; i++) { bar(light, m, P(i, 1), P(i + 1, 1), 0.6, 0.46); if (i) bar(light, IRON, P(i, 0), P(i, 1), 0.34); if (i && i < N - 1) { if (i <= (N - 1) / 2) bar(light, IRON, P(i, 1), P(i + 1, 0), 0.26, 0.16); if (i >= (N - 1) / 2) bar(light, IRON, P(i + 1, 1), P(i, 0), 0.26, 0.16); } } bar(light, IRON, P(0, 0), P(N, 0), 0.4, 0.32); } for (let i = 1; i < N; i++) bar(light, IRON, [t0 + i * step, -HALF, PIN + tops[i]], [t0 + i * step, HALF, PIN + tops[i]], 0.3, 0.3, false, [1, 0, 0]); };
  far(T1, PANEL, PRATT, IRON); far(T2, PANEL, PRATT, IRON); far(T3, BAY, CURVED, "metal #55504c"); for (const v of [-2.4, 2.4]) { const p = [FIRST, ...PIERS, T3]; for (let i = 0; i + 1 < p.length; i += 1) bar(light, GIRDER, [p[i], v, -1.2], [p[i + 1], v, -1.2], 0.12, 2.5); }

  const [x, y] = flat([98, 0]), walk = []; for (let t = 0; t < END; t += 20) walk.push(t); walk.push(END);
  return { s, light, at: [x, y], floors: [{ width: 4.6, line: walk.map((t) => { const [c, h] = track(t); return [...flat([t, c]), h + 0.14]; }) }] };
}

/** The lawn, the riverside walk and what stands on them, a model of its own so that the map clears its trees there. */
export function park(K) {
  const { s, light, ground, lerp, flat, G, onLand, wide } = frame(K);
  const river = [[47.5, 24.5], [56, 14.5], [67.5, 5.4], [90.4, -11.4], [101.8, -29], [108.1, -40], [114.7, -64], [116.5, -78]], inner = [[44.5, 21], [51, 11], [52.4, 7.5], [69.9, -12.3], [86, -34.3], [93.9, -50.1], [102, -68], [105.8, -78]];
  const wall = [[31.4, -10], [32, -20], [32.6, -38], [37, -60], [41.5, -78]], lawn = [...inner.slice(2), [41.5, -78], ...wall.slice(0, 4).reverse(), [31.4, 4], [32, 12], [44.5, 21], [51, 11]];
  for (const o of [s, light]) { wide(o, LAWN, lawn, 0.05); for (let i = 0; i + 1 < river.length; i++) wide(o, PATH, [river[i], river[i + 1], inner[i + 1], inner[i]], 0.075); wide(o, PATH, [[34, 22.5], [44.5, 21], [47.5, 24.5], [35, 27]], 0.075); wide(o, BRICK, [[EDGE + 0.6, -9], [31.2, -9], ...wall, [33.5, -78], [24.5, -52], [22.6, -30]], 0.06); }
  const curb = (list, m, w, h0, h1, lift = 0) => { for (let i = 0; i + 1 < list.length; i++) { const n = max(1, round(hypot(...K.sub(list[i + 1], list[i])) / 6)); for (let k = 0; k < n; k++) { const [a, b] = [lerp(list[i], list[i + 1], k / n), lerp(list[i], list[i + 1], (k + 1) / n)], c = (a[0] + b[0]) / 2, e = (a[1] + b[1]) / 2, L = hypot(b[0] - a[0], b[1] - a[1]), g = min(G(...a), G(...b)); onLand(s, m, [c, e], Math.atan2(b[1] - a[1], b[0] - a[0]), L + 0.02, w, h0 - 0.3, h1 + abs(G(...a) - G(...b)) + lift, g); } } };
  curb(inner, "concrete #c4b8a7", 0.16, 0, 0.13); curb(river, "concrete #c4b8a7", 0.2, 0, 0.16); curb(wall, WHITE, 0.45, -0.6, 0.55);
  // Low seats of pale stone, tables, bins, a rack for bicycles, a bare board and a tall mast with lamps.
  const seat = (p, turn, l) => { for (const [k, w] of [[-0.34, 0.45], [0, 0.62], [0.34, 0.45]]) onLand(s, SEAT, [p[0] + cos(turn) * l * k, p[1] + sin(turn) * l * k + (k ? 0.35 : 0)], turn + k * 0.9, l * 0.36, 0.55, -0.2, w); };
  seat([96.3, -28.9], -2.1, 6); seat([99.1, -49.9], -1.9, 6.5); seat([108.4, -58], -1.35, 6); seat([111, -72], -1.3, 6); seat([92, -41], -1.9, 5);
  for (const [t, v, w] of [[102, -79.5, 0.4], [90, -61, 0.9], [86, -53, 0.9], [45, -64.4, 0.7], [44, -47, 0.7], [54, -50, 0.7]]) { onLand(s, "stone #a5948b", [t, v], w, 4, 3.6, -0.2, 0.09); onLand(s, "concrete #e6e4de", [t, v], w, 2, 0.85, 0.74, 0.82); for (const e of [-1, 1]) { const q = [t - sin(w) * e * 0.95, v + cos(w) * e * 0.95]; onLand(s, "concrete #e6e4de", q, w, 1.8, 0.42, 0.42, 0.5); for (const k of [-0.6, 0.6]) onLand(s, "metal #3a3d40", [q[0] + cos(w) * k, q[1] + sin(w) * k], w, 0.35, 0.09, 0.05, 0.42); } for (const k of [-0.6, 0.6]) onLand(s, "metal #3a3d40", [t + cos(w) * k, v + sin(w) * k], w, 0.45, 0.09, 0.05, 0.74); }
  for (const [t, v] of [[84.7, -31.4], [91.8, -46], [68.6, -12.6], [56.2, 2.1]]) { onLand(s, "concrete #c4b8a7", [t, v], 0.9, 1.4, 0.8, 0, 0.12); for (const e of [-0.55, 0.55]) onLand(s, "metal #26282b", [t + cos(0.9) * e, v + sin(0.9) * e], 0.9, 0.08, 0.5, 0.12, 1.25); onLand(s, "metal #26282b", [t, v], 0.9, 1.18, 0.5, 1.2, 1.26); for (const e of [-0.26, 0.26]) { const q = flat([t + cos(0.9) * e, v + sin(0.9) * e]), g = G(t, v); s.skin("metal #b3b7b9", [0.2, 0.95].map((h) => K.round(0.19, g + h, 8, q[0], -q[1]))); } }
  onLand(s, "metal #2b2d31", [54.2, 9.4], 0.8, 1, 0.16, -0.2, 2.2); onLand(s, "metal #2b2d31", [88.5, -21], 0.8, 0.5, 0.16, -0.2, 2.3); for (let k = 0; k < 6; k++) { const t = 87.4 + 0.42 * k, v = -37 - 0.62 * k; onLand(s, "metal #7e8487", [t, v], 0.6, 0.8, 0.05, 0.75, 0.8); for (const e of [-0.38, 0.38]) onLand(s, "metal #7e8487", [t + cos(0.6) * e, v + sin(0.6) * e], 0.6, 0.05, 0.05, 0, 0.78); }
  { const [t, v] = [74.8, -52.4], [x, y] = flat([t, v]), g = G(t, v), H = 24; for (const [o, n] of [[s, 10], [light, 5]]) o.skin("metal #aeb3b4", [[0.24, 0], [0.12, H]].map(([r, h]) => K.round(r, g + h, n, x, -y))); onLand(s, CEMENT, [t, v], 0, 1.2, 1.2, -0.3, 0.3); for (let k = 0; k < 6; k++) { const w = (k * PI) / 3, q = [t + 1.1 * cos(w), v + 1.1 * sin(w)]; onLand(s, "metal #8d9294", q, w, 0.55, 0.45, H - 0.1, H + 0.12, g); onLand(s, "lamp #fff1cf", q, w, 0.46, 0.38, H - 0.16, H - 0.1, g); onLand(s, "metal #8d9294", [t + 0.55 * cos(w), v + 0.55 * sin(w)], w, 1, 0.07, H, H + 0.07, g); } }
  // White rails beside the ramp down from the street.
  const fence = [[33.2, 24.4], [21.8, 18.4]]; for (const [p, q] of [fence, [[21.8, 18.4], [22.4, 38.9]]]) { const a = flat(p), b = flat(q), P = ([x, y], h) => [x, ground(x, y) + h, -y]; for (const h of [0.35, 0.7, 1.05]) s.bar("metal #e2e4e2", P(a, h), P(b, h), 0.06); const n = round(K.len(a, b) / 2); for (let k = 0; k <= n; k++) { const c = lerp(a, b, k / n); s.bar("metal #e2e4e2", P(c, 0), P(c, 1.08), 0.07); } }
  // Young trees of the lawn and the great fig tree beside the abutment.
  const tree = (t, v, high, r, m, j, n = 6) => { const [x, y] = flat([t, v]), g = G(t, v), blob = (o, cx, cy, h, q, k, sides, n = 4) => { const rings = Array.from({ length: n }, (_, i) => { const u = -1.05 + (2.3 * (i + 0.25)) / n; return Array.from({ length: sides }, (_, w) => { const z = ((w + (i % 2) * 0.5) / sides) * 2 * PI, f = 0.82 + 0.36 * noise(j + k * 31 + w * 7 + i * 13); return [cx + q * cos(u) * f * cos(z), g + h + q * sin(u) * 0.78 * (0.9 + 0.2 * noise(j + k + w)), -(cy + q * cos(u) * f * sin(z))]; }); }); o.skin(m[k % m.length], rings, { base: true }); };
    s.skin("dull #7d7265", [[1.5, -0.1], [1, 0.4], [0.7, high * 0.5]].map(([a, h]) => K.round(0.05 + high * 0.028 * a, g + h, 6, x, -y))); light.skin("dull #7d7265", [[1, 0], [0.7, high * 0.5]].map(([a, h]) => K.round(0.05 + high * 0.028 * a, g + h, 4, x, -y))); blob(light, x, y, high * 0.66, r * 0.95, 0, 6);
    for (let k = 0; k < n; k++) { const w = k * 2.4 + j, e = k ? r * 0.58 : 0, h = k ? high * (0.52 + 0.2 * noise(j + k)) : high * 0.78, c = [x + e * cos(w), y + e * sin(w)]; blob(s, ...c, h, r * (k ? 0.5 : 0.56), k, r > 5 ? 14 : 9, r > 5 ? 6 : 4); for (let i = 0; i < (r > 5 ? 90 : 26); i++) { const a = noise(j + k * 9 + i) * 6.28, u = noise(j + k * 5 + i + 60) * 2 - 0.7, q = r * 0.54, z = Math.sqrt(max(0, 1 - min(1, abs(u)) ** 2)), p = [c[0] + q * z * cos(a), g + h + q * u * 0.75, -(c[1] + q * z * sin(a))], b = min(0.42, 0.16 + r * 0.05), f = noise(i + k) * 3; const l = [p, [p[0] + b * cos(f), p[1] + b * 0.6, p[2] + b * sin(f)], [p[0] - b * sin(f), p[1] - b * 0.3, p[2] + b * cos(f)]]; s.tri(m[(i + k) % m.length], ...l); s.tri(m[(i + k) % m.length], l[0], l[2], l[1]); } } };
  const LEAF = ["planting #5f7f3c", "planting #6d8c45", "planting #547236"], FIG = ["planting #3f5f35", "planting #4a6b3b", "planting #375530"];
  [[94.8, -32, 4.6, 1.9], [86.5, -26.5, 4.4, 1.8], [89.8, -21, 4, 1.6], [77.4, -31, 3.6, 1.2], [92.9, -73.7, 5, 2.2], [56, -69.1, 4.2, 1.5], [40.2, -37, 5, 2], [99.6, -71, 3.6, 1.4], [60, -22, 3.4, 1.1]].forEach(([t, v, h, r], j) => tree(t, v, h, r, LEAF, j * 17 + 3, 5)); tree(38.5, 14.5, 12.5, 8.4, FIG, 211, 16);
  // Shrubs on the strip between the walk and the water, and a taller willow.
  const REED = ["planting #6f8f3e", "planting #7c9a47", "planting #61813a"];
  [[72, 5.6, 1.7, 1.3], [77.5, 3.2, 2.1, 1.5], [83, 0.2, 1.6, 1.2], [87.6, -2.6, 2.3, 1.7], [92, -6.6, 1.8, 1.4], [96.8, -11.5, 2.6, 1.8], [101.5, -19, 2.2, 1.6], [105.4, -27.5, 1.8, 1.4], [108.3, -34, 2.2, 1.5], [57, 17.5, 2.4, 1.8], [51, 25.5, 2.2, 1.6], [63.5, 12, 1.9, 1.4]].forEach(([t, v, h, r], j) => tree(t, v, h, r, REED, j * 23 + 7, 4)); tree(104.6, -23.4, 7.5, 3.1, REED, 401, 9);
  // The model stands on the lowest corner of its paving, because everything lower than its foot is pressed flat.
  const [x, y] = [...river, ...inner, ...wall].map(flat).sort((a, b) => ground(...a) - ground(...b))[0];
  return { s, light, at: [x, y] };
}
