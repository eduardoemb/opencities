// Parque Revolución, for culiacan.mjs: the clock tower, the paved square with its floor fountain, the chess tables, the pond, the walks, beds, trees and palms.
// Outline, walks, the shop, the fountain's spot and bicycle stands are from OpenStreetMap (ODbL), read in December 2026. What stands on them follows openly licensed photos:
// - https://commons.wikimedia.org/wiki/File:Torre_reloj_monumental_del_Parque_Revolución.jpg and File:Mesas_de_ajedrez_al_aire_libre.jpg (FAL56, 2015, CC BY-SA 4.0), whose cameras were placed on the map, so what they show is measured
// - https://www.sinaloa360.com/avenida-alvaro-obregon/ (Miguel Angel Victoria / Sinaloa 360, CC BY 4.0), for the pond and the row of trees behind it
// - The canopy height map of Meta and WRI (CC BY 4.0), for the spots and heights of the other trees, and Google Open Buildings 2.5D (CC BY 4.0), for the clearings.
// Left out: the woman's figure in the pond, the boxer, all plaques and the text and relief on the tower, whose panels stay blank. Keep them so.
// Estimated: the south and west faces of the tower, the west end of the fountain, the shop, the eastern half with its beds, and most lamps and benches there.
const { PI, cos, sin, min, max, abs, hypot, floor, sqrt } = Math;
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); }, many = (n, f) => Array.from({ length: n }, (_, k) => f(k)), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), one = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); };
const LAWN = "lawn #6f8f45", SLAB = "stone #918b8f", DARK = "stone #6d6a72", SEAM = "stone #6f6a6e", WALK = "stone #9b9592", CURB = "stone #a89d8c", RED = "paint #8c4335", SOIL = "dull #7d5c44", WET = "paint #75707c", JET = "paint #f1f6f8", POND = "paint #3d4a3c", RIM = "stone #8d7460", POST = "metal #dfe4e6", GLOW = "lamp #fff4dc", TABLE = "concrete #c2ae92", STONE = "stone #cdb99a", EDGE = "stone #dbc9ab", NAVY = "paint #3a3c50", TAN = "stone #c4a48d", BARK = "dull #857463", SEAT = "stone #cbb99c", CREAM = "paint #e0d5bf";

// ---- the plan, in meters east and north of the map's center
const PARK = [[3166.4, 456], [3065.9, 452.5], [3071.8, 362.9], [3165.5, 383.7]];
const disc = ([x, y], r, n = 24) => many(n, (k) => [x + r * cos((k / n) * 2 * PI), y + r * sin((k / n) * 2 * PI)]);
/** The paved square, the round one with the chess tables, the one around the shop and the one around the pond. */
const SQUARE = [[3069.1, 407], [3071.8, 363.2], [3080, 364.9], [3099, 369.2], [3103.5, 373], [3105.8, 381], [3105.4, 392], [3104, 400.8], [3106, 401.2], [3106, 407.6]], ROUND = [3097, 417.5], SHOP_YARD = [[3105, 401.4], [3129, 401], [3129, 429.2], [3107, 429.2], [3108.4, 416], [3105, 408]], POND_YARD = [[3099.4, 429], [3129, 429], [3131.5, 446], [3096, 446]];
/** The other walks: middle lines from the map, and widths estimated. */
const WALKS = [[[[3066.4, 446.4], [3094.8, 447.3], [3166.2, 448.8]], 5], [[[3105, 404.4], [3138.7, 403.3], [3157.4, 385.9], [3165.2, 384.6]], 5], [[[3138.7, 403.3], [3146.1, 412.2], [3165.8, 416.8]], 4], [[[3101.2, 424], [3096, 446]], 4.6], [[[3067.6, 423.2], [3090.5, 423.4]], 4.4]];
const FOUNTAIN = [[3091, 397], [3096, 397.3], [3101, 396.8], [3104, 395], [3104.4, 392.8], [3103, 389.5], [3102.5, 387], [3101, 386.2], [3099, 387], [3096, 386], [3094, 384.5], [3092.5, 385], [3089.4, 386.4], [3087.2, 389.4], [3087.2, 393], [3088.6, 396]];
const JETS = [[3099.4, 391.6, 2.9], [3096.6, 393.2, 2.4], [3101.6, 393.4, 1.5], [3093.8, 390.6, 2.6], [3097.4, 388.8, 1.7], [3091.2, 393.4, 2], [3090.2, 389.6, 2.3], [3094.2, 387.2, 1.4], [3100.4, 388.4, 1.2], [3094.4, 395.2, 1.7], [3098.6, 395.2, 1.3]];
const RED_BED = [[3098.1, 400.4], [3096.8, 397.8], [3088.6, 398.4], [3088.4, 404], [3090, 403.8]], LAWN_MOON = [[3097.3, 407.6], [3097.4, 409.2], [3096.6, 409.6], [3092.3, 410.2], [3090.6, 411.6], [3089.4, 413.9], [3089, 416.3], [3089.2, 418.4], [3088.4, 420.2], [3084, 420.8], [3083.4, 408.4], [3086, 407.6]], ISLAND = many(18, (k) => [3095.6 + 5.2 * cos((k / 18) * 2 * PI), 372.7 + 2.7 * sin((k / 18) * 2 * PI) + 0.22 * 5.2 * cos((k / 18) * 2 * PI)]);
/** The two chess tables nearest to the camera and the four behind them, with their stools. */
const TABLES = [[3096.8, 412], [3094.9, 411.9], [3092.8, 412.5], [3091.4, 414.3], [3090.8, 416.4], [3090.9, 418.4]], STOOLS = [[3097, 411.1], [3096, 412.5], [3094.6, 412.9], [3093.8, 411.5], [3093.2, 413.4], [3091.9, 415.1], [3091.7, 416.5], [3089.9, 416.4], [3091.8, 418.4], [3090, 418.6]];
const TABLE_YARD = [[3098, 406.4], [3108.8, 406.4], [3108.8, 429.6], [3099.6, 429.6], [3097, 427.6], [3089.2, 427.4], [3089.2, 420.4], [3093, 412]], BOARD = [3091.7, 421.2, 0.57], TOWER = [3085, 372.8];
/** Benches: where, and which way they run in degrees from east. */
const BENCHES = [[3097.6, 376.6, 10], [3093.6, 376.4, 0], [3085.9, 421, 2], [3081.7, 420.6, 2], [3103.4, 449.2, 2], [3110.4, 449.4, 2], [3116.6, 449.5, 2], [3133, 449.9, 2], [3142, 450.1, 2], [3151, 450.3, 2], [3122.6, 407, 0], [3132, 400.4, -2], [3154.4, 393, 137], [3152.2, 416, 13]];
const LAMPS = [[3097.9, 397.4], [3101.8, 382.7], [3104.1, 375.2], [3090.7, 366.9], [3092.2, 380.8], [3089.5, 373.1], [3087.6, 405], [3087, 412.8], [3083.8, 401.5], [3107.2, 449.4], [3114, 449.5], [3128.6, 445], [3137.6, 450], [3147, 450.2], [3158, 450.5], [3130, 407], [3143, 395.4], [3150.4, 411], [3160.4, 418.2], [3101.6, 434.8], [3074, 426]], BINS = [[3097.4, 408.8], [3088.6, 420.9], [3077.8, 399.7], [3129.4, 408.6]];
/** Shade trees: spot, height and width of the crown. Heights and spots are from the canopy map, and a trunk that would stand on a walk is moved beside it. */
const TREES = [[3080.6, 417.8, 12, 6.2], [3077, 393.7, 12.5, 6], [3107.1, 418.6, 13.5, 6.2], [3109, 397.2, 14.5, 6.2], [3116.6, 397, 14, 5.6], [3127, 398.6, 14.5, 6.6], [3118, 386.6, 13.5, 6.4], [3133, 388, 13.5, 6.8], [3142.6, 386.4, 14.5, 6.2], [3115.4, 377, 10.6, 5], [3107.4, 375.4, 8.6, 4.2], [3158.8, 400, 13.5, 6.8], [3149.4, 405.6, 12.5, 5.6], [3134, 421.6, 14.5, 6], [3141.4, 421.4, 14.5, 5.8], [3150, 422.8, 14, 5.4], [3160, 427, 13.5, 6.8], [3136.4, 439.4, 13.5, 6.8], [3151.6, 440.4, 14.5, 7], [3073.4, 410.6, 11.6, 5], [3077.4, 430.8, 11.6, 6.2], [3076, 440.6, 12.4, 5.8], [3087.4, 439.8, 9.6, 5], [3104, 430.4, 11.6, 5], [3111.4, 452.8, 12.4, 5.9], [3122.4, 453.2, 12.6, 5.9], [3099.4, 452.4, 11.4, 5.4]];
const ROYALS = [[3085.3, 415.8, 13.2], [3131.6, 452.4, 12], [3146.4, 453, 12.6], [3157.6, 453.3, 11.8]], SLENDER = [[3090, 405.9, 7.8], [3089.2, 407.8, 8.6], [3090.8, 408.4, 7], [3087.7, 412.7, 8.4], [3087.2, 411.6, 7.2], [3086.6, 414.2, 8.8], [3087.2, 417.5, 8], [3087.8, 418.6, 6.8], [3094.4, 410, 8.8], [3095.2, 409.7, 7.6], [3093.4, 409, 8.2], [3094, 408.4, 6.6]], DWARF = [[3095.8, 399.1, 1.7], [3091, 402.4, 1.5], [3097.8, 371.9, 3.8], [3095.4, 372.6, 3.6], [3093.4, 371.6, 3.9], [3091.8, 372.2, 3.5]];
const SHOP = [[3110.4, 410.6], [3125.3, 411], [3124.9, 425.9], [3110.4, 425.6]];
/** The pond's edge: a line from its west end to its east one with the half width along it, and rounded ends. */
const pond = (grow = 0) => { const C = [[3105.6, 438.7, 3.3], [3108.6, 438.7, 3.05], [3111.4, 439.4, 2.2], [3114.2, 440.2, 2.15], [3117, 440.4, 2.5], [3118.8, 440.2, 2.6]], out = []; const end = ([x, y, r], a0) => many(9, (k) => [x + (r + grow) * cos(a0 + (k / 8) * PI), y + (r + grow) * sin(a0 + (k / 8) * PI)]); C.slice(1, -1).forEach(([x, y, r]) => out.push([x, y - r - grow])); return [...out, ...end(C.at(-1), -PI / 2), ...C.slice(1, -1).reverse().map(([x, y, r]) => [x, y + r + grow]), ...end(C[0], PI / 2)]; };
/** Rounds the corners of an outline. */
const smooth = (r, times = 1) => (times ? smooth(r.flatMap((p, i) => { const q = r[(i + 1) % r.length]; return [add(p, add(q, p, -1), 0.25), add(p, add(q, p, -1), 0.75)]; }), times - 1) : r);

/** Everything that grows. `s` is the near shape, `light` the far one. */
export function plants(K, s, light) {
  s.normals = new Map(); const up = ([x, y], h = 0) => [x, K.ground(x, y) + h, -y];
  /** One leaf: a triangle lit from the side it faces, whichever way it is wound. */
  const leaf = (m, a, b, c, face = [0, 1, 0]) => { const u = add(b, a, -1), w = add(c, a, -1), n = K.cross(u, w), f = one(face); s.tri(m, a, ...(n[0] * f[0] + n[1] * f[1] + n[2] * f[2] >= 0 ? [b, c] : [c, b])); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...f, ...f, ...f); };
  const stick = (m, a, b, r0, r1 = r0, n = 4) => { const d = one(add(b, a, -1)), e = one(abs(d[1]) > 0.9 ? [d[1], -d[0], 0] : [-d[2], 0, d[0]]), f = K.cross(d, e), at = (p, r) => many(n, (k) => { const w = (k / n) * 2 * PI; return p.map((v, i) => v + (e[i] * cos(w) + f[i] * sin(w)) * r); }), A = at(a, r0), B = at(b, r1); for (let k = 0; k < n; k++) { const j = (k + 1) % n; s.quad(m, A[k], A[j], B[j], B[k]); } };
  /** A feathered leaf that arches out from `c`: narrow leaflets on both sides. */
  const feather = (tones, c, w, long, rise, fall, wide, n, k) => { const d = [cos(w), 0, sin(w)], q = [-sin(w), 0, cos(w)], at = (t) => [c[0] + d[0] * long * t * (1 - 0.12 * t), c[1] + rise * t - fall * t * t, c[2] + d[2] * long * t * (1 - 0.12 * t)], tone = tones[k % tones.length]; for (let i = 0; i < n; i++) { const t0 = 0.08 + (0.92 * i) / n, t1 = 0.08 + (0.92 * (i + 1.05)) / n, a = at(t0), b = at(t1), l = wide * sin(PI * min(1, 0.22 + 0.8 * t0)) ** 0.7; for (const e of [-1, 1]) leaf(tone, a, b, add(add(b, q, e * l), [d[0] * l * 0.45, -l * (0.28 + 0.22 * hash(k, i)), d[2] * l * 0.45]), [q[0] * e * 0.45 + d[0] * 0.25, 1, q[2] * e * 0.45 + d[2] * 0.25]); } };
  const farTop = (p, high, r, tone) => { const c = up(p, high); light.skin("dull #a39a8d", [up(p)[1], c[1]].map((h) => K.round(0.25, h, 3, p[0], -p[1])), { cap: false }); light.skin(tone, [K.round(r, c[1] - r * 0.35, 4, p[0], -p[1]), K.round(r * 0.3, c[1] + r * 0.4, 4, p[0], -p[1])]); };
  return {
    up, leaf, stick,
    /** A shade tree: a trunk that forks low, bare limbs, and a crown of small leaf clusters with gaps between them. */
    tree([x, y, high, r], seed) {
      const g = K.ground(x, y), tones = [["planting #6a7f3e", "planting #7f9148"], ["planting #5f7a40", "planting #74894a"], ["planting #7d8a45", "planting #93994f"]][seed % 3], P = (a, b, h) => [x + a, g + h, -(y + b)], fork = high * 0.24, thick = 0.12 + high * 0.02;
      s.skin(BARK, [[1.9, -0.3], [1.25, 0.45], [1, fork]].map(([q, h]) => K.round(q * thick, g + h, 7, x, -y)), { cap: false });
      const clumps = [[0, 0, high * 0.84, r * 0.44]]; for (const [m, d, h] of [[5, 0.42, 0.76], [8, 0.76, 0.56]]) for (let k = 0; k < m; k++) { const w = seed + ((k + 0.6 * hash(seed, k + m)) / m) * 2 * PI, e = r * d * (0.85 + 0.3 * hash(seed, k + 20 + m)); clumps.push([e * cos(w), e * sin(w), high * (h + 0.13 * (hash(seed, k + 30 + m) - 0.5)), r * 0.38 * (0.85 + 0.35 * hash(seed, k + 40 + m))]); }
      for (const [a, b, h] of clumps.slice(1).filter((_, k) => k % 2 === 0)) { const mid = P(a * 0.42, b * 0.42, fork + (h - fork) * 0.5); stick(BARK, P(0, 0, fork * 0.94), mid, thick * 0.62, thick * 0.4, 3); stick(BARK, mid, P(a * 0.88, b * 0.88, h), thick * 0.4, thick * 0.12, 3); }
      clumps.forEach(([a, b, h, q], j) => { const c = P(a, b, h), full = Math.round(3 * q * q + 8.5); for (let i = 0; i < full; i++) {
        const w = i * 2.399 + j, z = 1 - (2 * (i + 0.5)) / full, f = sqrt(1 - z * z), e = q * (0.62 + 0.48 * hash(seed + i, j)), o = [cos(w) * f, z * 0.8, sin(w) * f], p = o.map((v, k) => c[k] + v * e), n = one([o[0] * 0.75 + (a / r) * 0.3, max(0.15, o[1] + 0.55), o[2] * 0.75 - (b / r) * 0.3]), turn = hash(i, seed + j) * 6.28, size = (0.72 + 0.48 * hash(i + 9, j)) * min(1, 0.55 + q * 0.3), u = [cos(turn) * size, (hash(i, j + 5) - 0.5) * 1.4 * size, sin(turn) * size], t = [-sin(turn) * size * 0.55, (hash(i + 3, j) - 0.45) * size * 1.6, cos(turn) * size * 0.55], at = (k, l) => p.map((d, m) => d + u[m] * k + t[m] * l), tone = tones[(i + j) % 2];
        leaf(tone, at(-1, 0.1), at(0.1, -1.05), at(0.5, 0.35), n); if (i % 4) leaf(tone, at(1.05, -0.15), at(-0.1, 1.1), at(-0.4, -0.25), n);
      } });
      light.skin(tones[0], [[0.1, 0], [0.95, 0.5], [0.5, 0.93]].map(([e, h]) => K.round(r * e, g + high * h, 4, x, -y)));
    },
    /** A royal palm: a stout pale trunk, a green shaft and a full crown. */
    royal([x, y, high], seed) {
      const b = up([x, y]), ring = (r, h) => K.round(r, b[1] + h, 8, b[0], b[2]), top = high - 1.9, c = [b[0], b[1] + high - 0.1, b[2]];
      s.skin("dull #bdb6aa", [ring(0.42, -0.1), ring(0.34, 0.5), ring(0.3, high * 0.3), ring(0.31, high * 0.5), ring(0.2, top)], { cap: false }); s.skin("dull #7f9a4c", [ring(0.21, top), ring(0.24, top + 0.5), ring(0.1, high)], { cap: false });
      for (let k = 0; k < 15; k++) { const t = k / 14; feather(["dull #5e8640", "dull #6e9548", "dull #4f763a"], c, k * 2.399 + seed, 3.4 + 0.6 * hash(seed, k), 3.6 - 2.3 * t, 2 + 0.9 * t, 0.95, 8, k); }
      farTop([x, y], high, 3, "dull #5f8740");
    },
    /** A slender palm that leans and bends up again, as those in the clumps beside the tables. */
    slender([x, y, high], seed) {
      const w = seed * 2.1, o = 0.5 + 1.1 * hash(seed, 3), at = (t) => [x + cos(w) * o * t * (1.5 - 0.5 * t), K.ground(x, y) + high * t, -y + sin(w) * o * t * (1.5 - 0.5 * t)], M = "dull #b5a28c"; stick(M, at(-0.01), at(0.35), 0.11, 0.075, 5); stick(M, at(0.35), at(0.7), 0.075, 0.065, 5); stick(M, at(0.7), at(0.9), 0.065, 0.06, 5); stick("dull #8a9a55", at(0.9), at(1), 0.075, 0.05, 5);
      for (let k = 0; k < 9; k++) { const t = k / 8; feather(["dull #6b8c40", "dull #82994a", "dull #5a7b3a"], at(1), k * 2.399 + seed, 2.2 + 0.4 * hash(seed, k), 1.9 - 1.5 * t, 1.9 + 0.8 * t, 0.62, 7, k); }
    },
    /** A bushy palm that sends its leaves up from the ground. */
    bushy([x, y], h, n, seed) { const c = up([x, y], 0.1); for (let k = 0; k < n; k++) { const t = k / n; feather(["dull #5d7d3c", "dull #728f45", "dull #8a9c4c"], [c[0] + cos(k * 2.4) * 0.25, c[1], c[2] + sin(k * 2.4) * 0.25], k * 2.399 + seed, h * (0.55 + 0.35 * t), h * (1.9 - 0.9 * t), h * (1.05 - 0.1 * t), 0.5, 8, k); } },
    dwarf([x, y, high], seed) { const b = up([x, y]), c = [b[0], b[1] + high, b[2]]; stick("dull #8b7159", b, c, 0.13, 0.1, 6); for (let k = 0; k < 13; k++) { const t = k / 12; feather(["dull #6f8c43", "dull #84994c", "dull #5d7c3b"], c, k * 2.399 + seed, 1.35, 1.35 - 1.2 * t, 1.1 + 0.5 * t, 0.34, 6, k); } },
    /** A shrub: a rough round body and loose leaves around it. */
    shrub(p, r = 0.7, h = 1, tones = ["planting #587d3a", "planting #7c9f4a"], n = 22, bloom) { const seed = p[0] * 3 + p[1], b = up(p), at = (w, z, k = 1) => { const q = sqrt(max(0, 1 - z * z)); return [b[0] + cos(w) * r * q * k, b[1] + h * (0.46 + 0.5 * z * k), b[2] + sin(w) * r * q * k]; }, P = [-0.85, -0.1, 0.7].map((z, i) => many(6, (k) => at(((k + i * 0.5) / 6) * 2 * PI, z, 0.86 + 0.24 * hash(seed + k, i)))), top = at(0, 1), f = (v) => [v[0] - b[0], (v[1] - b[1]) * 0.9, v[2] - b[2]]; for (let i = 0; i < 2; i++) for (let k = 0; k < 6; k++) { const j = (k + 1) % 6; leaf(tones[0], P[i][k], P[i][j], P[i + 1][k], f(P[i + 1][k])); leaf(tones[0], P[i][j], P[i + 1][j], P[i + 1][k], f(P[i + 1][k])); } for (let k = 0; k < 6; k++) leaf(tones[0], P[2][k], P[2][(k + 1) % 6], top); for (let k = 0; k < n; k++) { const w = hash(seed, k) * 6.28, z = -0.5 + 1.5 * hash(k, seed), c = at(w, min(1, z)), l = 0.13 + 0.12 * r, a = hash(k, 7) * 6.28; leaf(bloom && k % 6 === 0 ? bloom : tones[1], add(c, [cos(a) * l, 0.04, sin(a) * l]), add(c, [-cos(a) * l * 0.5, l * 0.6, sin(a + 1) * l]), add(c, [sin(a) * l, -l * 0.5, -cos(a) * l]), f(c)); } },
  };
}

/** The clock tower. Its north and east faces are measured in the photo, and the other two repeat them without the door. */
function tower(K, s, light) {
  const [x, y] = TOWER, g = K.ground(x, y), a = (-3 * PI) / 180, P = (u, v, h) => [x + u * cos(a) - v * sin(a), g + h, -(y + u * sin(a) + v * cos(a))], sq = (w, h) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => P((i * w) / 2, (j * w) / 2, h)), body = (t, m, w, h0, h1, w1 = w) => t.skin(m, [sq(w, h0), sq(w1, h1)], { base: true });
  body(light, STONE, 2.5, -0.2, 9.75); body(light, STONE, 3.05, 9.8, 13.85); body(light, NAVY, 2.5, 13.85, 15.5);
  body(s, EDGE, 3.1, -0.3, 0.8, 3.04); body(s, NAVY, 1.8, 0.8, 9.7); body(s, NAVY, 2, 9.66, 9.82); body(s, NAVY, 2.44, 9.86, 13.8); body(s, NAVY, 2.5, 13.85, 15.42); body(s, "paint #494b60", 2.62, 15.42, 15.5);
  // Shaft: four corner piers with a cut corner, and a course under the neck.
  const box = (m, u0, v0, u1, v1, h0, h1) => s.skin(m, [h0, h1].map((h) => [P(u0, v0, h), P(u1, v0, h), P(u1, v1, h), P(u0, v1, h)]), { base: true });
  for (const i of [-1, 1]) for (const j of [-1, 1]) { const q = (u0, v0, u1, v1, h0, h1, m) => box(m, min(u0 * i, u1 * i), min(v0 * j, v1 * j), max(u0 * i, u1 * i), max(v0 * j, v1 * j), h0, h1); q(0.7, 0.7, 1.13, 1.13, 0.8, 9.7, STONE); q(0.7, 0.9, 1.1, 1.25, 0.8, 9.7, EDGE); q(0.9, 0.7, 1.25, 1.1, 0.8, 9.7, EDGE); }
  for (let side = 0; side < 4; side++) {
    // Sides run south, east, north and west. `u` goes to the right as seen from in front, `o` outward.
    const d = [[0, -1], [1, 0], [0, 1], [-1, 0]][side], r = [-d[1], d[0]], on = (u, o, h) => P(d[0] * o + r[0] * u, d[1] * o + r[1] * u, h), plate = (m, ring, o, thick) => { const c = [0, 1].map((k) => ring.reduce((n, p) => n + p[k] / ring.length, 0)); ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length]; s.tri(m, on(c[0], o, c[1]), on(p[0], o, p[1]), on(q[0], o, q[1])); if (thick) s.quad(m, on(p[0], o - thick, p[1]), on(q[0], o - thick, q[1]), on(q[0], o, q[1]), on(p[0], o, p[1])); }); };
    const slab = (m, u0, u1, h0, h1, o0, o1) => s.skin(m, [h0, h1].map((h) => [on(u0, o0, h), on(u0, o1, h), on(u1, o1, h), on(u1, o0, h)]), { base: true });
    slab(STONE, -0.72, 0.72, 9.3, 9.7, 0.7, 1.12); slab(STONE, -0.72, 0.72, 0.8, 1.2, 0.7, 1.12);
    // The blank stone with its round top.
    plate(TAN, [[-0.56, 3], [0.56, 3], [0.56, 8.5], ...many(9, (k) => [0.56 * cos((k / 8) * PI), 8.5 + 0.56 * sin((k / 8) * PI)]).slice(1, -1), [-0.56, 8.5]], 1, 0.1);
    if (side === 1) { slab("metal #3f5f92", -0.42, 0.42, 0.9, 2.8, 0.88, 0.96); s.bar("metal #c9ced2", on(0.3, 0.99, 1.75), on(0.3, 0.99, 1.95), 0.04); }
    else for (const u of [-0.42, 0.42]) s.skin(JET, [[0.05, 1.2], [0.07, 1.5], [0.02, 1.85]].map(([q, h]) => { const c = on(u, 1.02, h); return K.round(q, c[1], 4, c[0], c[2]); }));
    // The clock's box: a stone frame around a deep field, a stone plate with round corners and the dial.
    slab(STONE, -1.525, 1.525, 9.8, 10.25, 1, 1.525); slab(STONE, -1.525, 1.525, 13.42, 13.85, 1, 1.525); for (const e of [-1, 1]) slab(EDGE, min(e * 1.52, e * 1.02), max(e * 1.52, e * 1.02), 10.25, 13.42, 1, 1.52);
    plate("stone #d9cdb8", [[-0.875, 10.75], [-0.62, 10.5], [0.62, 10.5], [0.875, 10.75], [0.875, 12.95], [0.62, 13.2], [-0.62, 13.2], [-0.875, 12.95]], 1.34, 0.12);
    const ring = (q, n) => many(n, (k) => [q * cos((k / n) * 2 * PI), 12.3 + q * sin((k / n) * 2 * PI)]), INK = "metal #2b2c33"; plate(INK, ring(0.67, 24), 1.36, 0.02); plate("lamp #f4f1e6", ring(0.635, 24), 1.375); 
    const dash = (w, q0, q1, wide, o = 1.385) => { const e = [sin(w), cos(w)], n = [e[1] * wide / 2, -e[0] * wide / 2], at = (q, k) => on(e[0] * q + n[0] * k, o, 12.3 + e[1] * q + n[1] * k); s.quad(INK, at(q0, 1), at(q1, 1), at(q1, -1), at(q0, -1)); };
    for (let k = 0; k < 12; k++) dash((k / 6) * PI, 0.42, 0.57, k % 3 ? 0.07 : 0.11); dash((4.97 / 6) * PI, -0.08, 0.34, 0.07, 1.392); dash((58 / 30) * PI, -0.1, 0.5, 0.045, 1.398);
    // Louvers under the roof.
    for (let k = 0; k < 9; k++) { const h = 13.96 + k * 0.145; s.quad("paint #54566c", on(-0.88, 1.33, h), on(0.88, 1.33, h), on(0.88, 1.26, h + 0.12), on(-0.88, 1.26, h + 0.12)); s.quad("paint #23243d", on(-0.88, 1.252, h + 0.1), on(0.88, 1.252, h + 0.1), on(0.88, 1.252, h + 0.145), on(-0.88, 1.252, h + 0.145)); } slab("paint #23243d", -0.17, 0.17, 14.4, 14.74, 1.25, 1.35);
  }
}

export function park(K) {
  const s = K.shape(), light = K.shape(), both = [s, light], G = plants(K, s, light), { up, leaf } = G, lay = (ring, m, h, far = false) => { for (const t of far ? both : [s]) K.pave(t, K.ccw(ring), m, h); };
  lay(PARK, LAWN, 0.035, true);
  // ---- paving, each piece a little above the last so that no two lie in one plane
  lay(SHOP_YARD, WALK, 0.052, true); lay(POND_YARD, SLAB, 0.054, true); WALKS.forEach(([p, w], k) => { for (let i = 0; i + 1 < p.length; i++) { lay(K.strip(p[i], p[i + 1], w), WALK, 0.058 + 0.003 * k + 0.0015 * (i % 2), true); if (i) lay(disc(p[i], w / 2, 14), WALK, 0.0565 + 0.003 * k); } });
  lay(SQUARE, SLAB, 0.078, true); lay(TABLE_YARD, SLAB, 0.08, true); lay(disc(ROUND, 8, 28), SLAB, 0.082);
  // Joints of the stamped concrete, and darker squares here and there.
  const lines = (ring, step, h, skip = () => false) => { for (const i of [0, 1]) { const v = ring.map((p) => p[i]), u = 1 - i; for (let a = Math.ceil(min(...v) / step) * step; a < max(...v); a += step) { const hits = []; ring.forEach((p, k) => { const q = ring[(k + 1) % ring.length]; if (p[i] > a !== q[i] > a) hits.push(p[u] + ((q[u] - p[u]) * (a - p[i])) / (q[i] - p[i])); }); hits.sort((m, n) => m - n); for (let k = 0; k + 1 < hits.length; k += 2) { const at = (t) => (i ? [t, a] : [a, t]); if (!skip(at((hits[k] + hits[k + 1]) / 2))) lay(K.strip(at(hits[k]), at(hits[k + 1]), 0.045), SEAM, h); } } } };
  lines(SQUARE, 2.9, 0.09); lines(TABLE_YARD, 2.45, 0.094); lines(SHOP_YARD, 3.6, 0.075); lines(POND_YARD, 3.1, 0.075);
  for (const [x, y, w] of [[3094.6, 414.9, 1.5], [3097.8, 418.6, 1.4], [3099.6, 413.2, 1.7], [3101.4, 420.6, 1.5], [3096.4, 406.2, 1.5], [3100.8, 404.4, 1.4], [3074.6, 384.4, 1.5], [3079.8, 380.6, 1.5], [3083.4, 396, 1.5], [3072.8, 399, 1.4]]) lay([[x, y], [x + w, y], [x + w, y + w], [x, y + w]], DARK, 0.1);
  // ---- the giant chessboard with its rough border
  { const [x, y, d] = BOARD; lay([[x - 0.3, y - 0.3], [x + 8 * d + 0.3, y - 0.3], [x + 8 * d + 0.3, y + 8 * d + 0.3], [x - 0.3, y + 8 * d + 0.3]], "stone #938d86", 0.104, false); lay([[x, y], [x + 8 * d, y], [x + 8 * d, y + 8 * d], [x, y + 8 * d]], "stone #cfc6b6", 0.12); for (let i = 0; i < 8; i++) for (let j = i % 2; j < 8; j += 2) lay([[x + i * d, y + j * d], [x + (i + 1) * d, y + j * d], [x + (i + 1) * d, y + (j + 1) * d], [x + i * d, y + (j + 1) * d]], "stone #5e4f55", 0.142); }
  // ---- the fountain in the floor: wet paving without a rim, and jets that rise from it
  lay(smooth(FOUNTAIN), WET, 0.1, true); lay(disc([3103.2, 388], 0.45, 12), "stone #55535c", 0.11);
  JETS.forEach(([x, y, h], k) => { const g = K.ground(x, y) + 0.1; s.skin("metal #8f9498", [K.round(0.11, g, 6, x, -y), K.round(0.11, g + 0.012, 6, x, -y)]);
    // Water that rises in thin strands, bends over and falls in drops.
    for (let i = 0; i < 4; i++) { const w = i * 1.57 + k, q = 0.05 + 0.05 * hash(i, k), H = h * (0.82 + 0.18 * hash(k, i)), at = (o, t) => [x + cos(w) * o, g + t, -y + sin(w) * o], n = [-sin(w) * 0.022, 0, cos(w) * 0.022], a = at(0.01, 0), b = at(q, H), c = at(q + 0.1, H * 0.9); leaf(JET, add(a, n), add(a, n, -1), b, [cos(w), 0.6, sin(w)]); leaf(JET, add(b, n), add(b, n, -1), c, [cos(w), 0.8, sin(w)]); }
    for (let i = 0; i < 22; i++) { const w = i * 2.4 + k, q = 0.06 + 0.3 * hash(i, k) ** 1.5, c = [x + cos(w) * q, g + max(0.08, h * (1 - 1.9 * q * hash(k, i + 4) - 0.25 * hash(i, 5))), -y + sin(w) * q], l = 0.018 + 0.016 * hash(i, 8); leaf(JET, add(c, [l * cos(w + 1.5), 0, l * sin(w + 1.5)]), add(c, [-l * cos(w + 1.5), 0, -l * sin(w + 1.5)]), add(c, [0, l * 4, 0]), [cos(w), 1, sin(w)]); } });
  tower(K, s, light);

  // ---- beds: a kerb along each edge, with soil or grass inside
  const kerb = (ring, m, h, w) => ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length], l = K.len(p, q) || 1, d = [((q[0] - p[0]) / l) * w * 0.4, ((q[1] - p[1]) / l) * w * 0.4]; s.bar(m, up([p[0] - d[0], p[1] - d[1]], h / 2 - 0.05), up([q[0] + d[0], q[1] + d[1]], h / 2 - 0.05), w, h + 0.1); });
  lay(RED_BED, SOIL, 0.2); kerb(RED_BED, RED, 0.27, 0.2); s.skin(RED, [-0.2, 1].map((h) => [[3087.7, 401.3], [3088.4, 401.3], [3088.4, 404.8], [3087.7, 404.8]].map((p) => up(p, h)))); s.skin(RED, [-0.2, 0.4].map((h) => [[3086.9, 401.8], [3087.7, 401.8], [3087.7, 404.3], [3086.9, 404.3]].map((p) => up(p, h))));
  lay(LAWN_MOON, LAWN, 0.13); kerb(LAWN_MOON, CURB, 0.14, 0.12); lay(ISLAND, LAWN, 0.13); kerb(ISLAND, CURB, 0.16, 0.14); for (const q of [[3077, 393.7], [3107.1, 418.6], [3104, 430.4]]) { const pit = disc(q, 1.4, 10); lay(pit, SOIL, 0.13); kerb(pit, CURB, 0.2, 0.16); }
  s.skin("paint #b4623c", [-0.1, 0.32].map((h) => [[3084.5, 412.6], [3085.9, 412.6], [3085.9, 413.6], [3084.5, 413.6]].map((p) => up(p, h))));
  // Hibiscus, dwarf palms and purple cover in the red bed.
  for (const [k, p] of [[3089.6, 402.6], [3090.4, 400.6], [3091.8, 401], [3092.8, 399.6], [3093.9, 400.6], [3094.9, 400.1], [3092, 399.3], [3097.1, 399.6]].entries()) G.shrub(p, k === 7 ? 0.45 : 0.85, k === 7 ? 1 : 1.25, ["planting #5f8a35", "planting #86ab48"], 30, "planting #c0453d");
  for (let k = 0; k < 40; k++) { const p = [3088.8 + 8.8 * hash(k, 1), 398.4 + 1.2 * hash(k, 2)], c = up(p, 0.3), w = k * 2.4; leaf("planting #7d4458", add(c, [cos(w) * 0.2, 0, sin(w) * 0.2]), add(c, [cos(w + 2) * 0.2, 0.05, sin(w + 2) * 0.2]), add(c, [cos(w + 4) * 0.2, 0.12, sin(w + 4) * 0.2])); }
  // Low shrubs along the sports hall and at the foot of the trees on the west side.
  for (let k = 0; k < 40; k++) { const x = 3097 + k * 1.62, y = 452.1 + 1.3 * hash(k, 5) + (x - 3097) * 0.03; G.shrub([x, y], 0.55 + 0.25 * hash(k, 6), 0.5 + 0.4 * hash(k, 7), ["planting #587940", "planting #769552"], 4, k % 5 ? undefined : "planting #b65a62"); }
  for (const p of [[3083.6, 419], [3084.6, 418], [3082, 419.4], [3079, 419.4], [3078.6, 416.2]]) G.shrub(p, 0.6, 0.55, undefined, 16);

  // ---- the pond with its low rim, lights in the rim, lilies and reeds
  const outer = smooth(pond(0.45)), inner = smooth(pond()), L = max(...inner.map((p) => K.ground(...p))) + 0.21, flat = (r, h) => r.map((p) => [p[0], h, -p[1]]), O = flat(outer, L), I = flat(inner, L), low = outer.map((p) => up(p, -0.1)), deep = flat(inner, L - 0.13);
  outer.forEach((_, i) => { const j = (i + 1) % outer.length; s.quad(RIM, low[i], low[j], O[j], O[i]); s.quad("stone #a08a75", O[i], O[j], I[j], I[i]); s.quad("stone #6d5b4c", I[i], I[j], deep[j], deep[i]); }); K.lid(s, POND, inner, L - 0.1); K.lid(light, POND, pond(0.2), L);
  { const mid = smooth(pond(0.22)); for (let k = 0; k < mid.length; k += 5) { const [x, y] = mid[k]; s.skin("metal #c9cdc9", [K.round(0.09, L, 8, x, -y), K.round(0.085, L + 0.02, 8, x, -y)]); s.skin(GLOW, [K.round(0.055, L + 0.02, 6, x, -y), K.round(0.05, L + 0.03, 6, x, -y)]); } }
  for (let k = 0; k < 62; k++) { const w = k * 2.399, q = 2.7 * sqrt((k + 0.5) / 62), x = 3106.6 + cos(w) * q * 1.35, y = 438.7 + sin(w) * q, r = 0.16 + 0.15 * hash(k, 2), h = L - 0.085 + 0.004 * (k % 3); if (!K.holds([x, y], pond(-0.35))) continue; const p = K.round(r, h, 7, x, -y); for (let i = 1; i < 6; i++) leaf(k % 4 ? "planting #6f8560" : "planting #93806a", p[0], p[i], p[i + 1]); if (k % 11 === 3) for (let i = 0; i < 6; i++) { const a = i * 1.05, c = [x, h + 0.05, -y]; leaf("planting #d0466f", add(c, [cos(a) * 0.04, 0, sin(a) * 0.04]), add(c, [cos(a + 0.7) * 0.1, 0.1, sin(a + 0.7) * 0.1]), add(c, [cos(a) * 0.17, 0.13, sin(a) * 0.17]), [cos(a), 1, sin(a)]); } }
  for (let k = 0; k < 230; k++) { const w = k * 2.399, q = sqrt((k + 0.5) / 230), a = [3117.3 + cos(w) * q * 2.5, L - 0.2, -(440.7 + sin(w) * q * 1.35)], h = 1.75 * (0.7 + 0.45 * hash(k, 3)), o = 0.4 + 0.95 * q, m = add(a, [cos(w) * o * 0.35, h * 0.75, -sin(w) * o * 0.35]), e = add(a, [cos(w) * o, h * (0.98 - 0.35 * hash(k, 5)), -sin(w) * o]), n = [-sin(w + k) * 0.07, 0, cos(w + k) * 0.07], t = ["dull #9a9a58", "dull #7f8d48", "dull #b59a6c", "dull #6f8240"][k % 4], f = [cos(w) * 0.5, 0.9, -sin(w) * 0.5]; leaf(t, add(a, n), add(a, n, -1), m, f); leaf(t, add(m, n), add(m, n, -1), e, f); }

  // ---- furniture
  for (const [i, [x, y]] of TABLES.entries()) { const g = K.ground(x, y) + 0.08, a = 0.06 * (i % 3) - 0.05, P = (u, v, h) => [x + u * cos(a) - v * sin(a), g + h, -(y + u * sin(a) + v * cos(a))], box = (m, w, h0, h1) => s.skin(m, [h0, h1].map((h) => [P(-w, -w, h), P(w, -w, h), P(w, w, h), P(-w, w, h)]), { base: true }); box(TABLE, 0.25, -0.1, 0.66); box("concrete #cdbca2", 0.525, 0.68, 0.74); box("metal #4a4744", 0.47, 0.66, 0.68); const d = 0.075, sq = (u, v, w, m, h) => s.quad(m, P(u, v, h), P(u + w, v, h), P(u + w, v + w, h), P(u, v + w, h)); sq(-4 * d, -4 * d, 8 * d, "paint #ddd8cf", 0.744); for (let u = 0; u < 8; u++) for (let v = u % 2; v < 8; v += 2) sq((u - 4) * d, (v - 4) * d, d, "paint #39363c", 0.749); }
  for (const [x, y] of STOOLS) { const g = K.ground(x, y) + 0.08; s.box("concrete #97876f", x, -y, 0.34, 0.34, g - 0.1, g + 0.06); s.box(TABLE, x, -y, 0.42, 0.42, g + 0.06, g + 0.45); }
  for (const [x, y, turn] of BENCHES) { const w = (turn * PI) / 180, P = (u, h) => up([x + cos(w) * u, y + sin(w) * u], h); s.bar(SEAT, P(-0.95, 0.42), P(0.95, 0.42), 0.46, 0.13); for (const e of [-0.6, 0.6]) s.bar("stone #b8a78b", P(e - 0.13, 0.17), P(e + 0.13, 0.17), 0.36, 0.38); }
  for (const p of LAMPS) { const [x, h, z] = up(p), ring = (r, a) => K.round(r, h + a, 6, x, z); s.skin(POST, [ring(0.13, 0), ring(0.13, 0.1), ring(0.058, 0.12), ring(0.058, 2.75)], { cap: false }); s.skin(GLOW, [ring(0.06, 2.75), ring(0.06, 3.28)], { cap: false }); s.skin(POST, [ring(0.066, 3.28), ring(0.066, 3.33)]); }
  for (const [x, y] of BINS) { const g = K.ground(x, y) + 0.08; for (const e of [-0.29, 0.29]) s.bar(POST, [x + e, g, -y], [x + e, g + 1, -y], 0.045); s.bar(POST, [x - 0.29, g + 0.2, -y], [x + 0.29, g + 0.2, -y], 0.04); s.skin("metal #e6e9e8", [K.round(0.2, g + 0.32, 10, x, -y), K.round(0.235, g + 0.95, 10, x, -y)], { cap: false, base: true }); s.skin("metal #35373b", [K.round(0.25, g + 0.93, 10, x, -y), K.round(0.25, g + 0.985, 10, x, -y)]); }
  // Bicycle stands, from the map: 10 places in the east and 12 beside the square.
  for (const [x, y, n, w] of [[3160.4, 393.4, 5, 0.2], [3111, 384, 6, 1.75]]) for (let k = 0; k < n; k++) { const c = [x + cos(w) * k * 0.8, y + sin(w) * k * 0.8], q = [-sin(w) * 0.38, cos(w) * 0.38], a = [c[0] - q[0], c[1] - q[1]], b = [c[0] + q[0], c[1] + q[1]]; s.bar(POST, up(a), up(a, 0.8), 0.05); s.bar(POST, up(b), up(b, 0.8), 0.05); s.bar(POST, up(a, 0.8), up(b, 0.8), 0.05); }

  // ---- the shop: only its outline is known, so it is a plain pavilion with a flat roof, blank shutters and a glass front
  { const base = min(...SHOP.map((p) => K.ground(...p))), top = max(...SHOP.map((p) => K.ground(...p))), ring = K.ccw(SHOP), at = (r, h) => r.map((p) => [p[0], h, -p[1]]), roof = K.grow(ring, 0.9);
    for (const t of both) { t.skin(CREAM, [at(ring, base - 0.3), at(ring, top + 2.75)]); t.skin("concrete #c8bfae", [at(roof, top + 2.75), at(roof, top + 3)], { base: true }); }
    s.skin("concrete #a89f90", [at(K.grow(ring, 0.03), base - 0.3), at(K.grow(ring, 0.03), top + 0.35)], { cap: false });
    ring.forEach((p, i) => { const q = ring[(i + 1) % 4], l = K.len(p, q), d = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], n = [d[1], -d[0]], P = (u, o, h) => [p[0] + d[0] * u + n[0] * o, top + h, -(p[1] + d[1] * u + n[1] * o)], pane = (m, u0, u1, h0, h1, o) => s.quad(m, P(u0, o, h0), P(u1, o, h0), P(u1, o, h1), P(u0, o, h1)); for (let k = 0; k < 4; k++) { const u = 1 + (k * (l - 1.2)) / 4, glass = i === 0 || i === 3, h0 = glass && k === 1 ? 0.05 : 0.95; pane("metal #8b8f8e", u - 0.07, u + 2.67, h0 - 0.07, 2.47, 0.05); pane(glass ? "glass #7f949a" : "metal #c3c5c0", u, u + 2.6, h0, 2.4, 0.07); if (glass) s.bar("metal #8b8f8e", P(u + 1.3, 0.09, h0), P(u + 1.3, 0.09, 2.4), 0.06); else for (let j = 1; j < 8; j++) pane("metal #a3a6a2", u, u + 2.6, h0 + j * 0.18, h0 + j * 0.18 + 0.03, 0.08); } }); }

  // ---- trees and palms
  TREES.forEach((t, k) => G.tree(t, k + 1)); ROYALS.forEach((p, k) => G.royal(p, k * 1.7)); SLENDER.forEach((p, k) => G.slender(p, k + 1)); DWARF.forEach((p, k) => G.dwarf(p, k)); for (const [p, h, n] of [[[3095.2, 409], 1.75, 20], [[3088.4, 411.4], 1.1, 12], [[3090.2, 407.2], 1.2, 12], [[3085, 417.6], 0.9, 9]]) G.bushy(p, h, n, p[0]);
  return { s, light, at: PARK.reduce((a, b) => (K.ground(...b) < K.ground(...a) ? b : a)) };
}

/** What people meet: the tower, the tables, the bins and the shop stop them. Stools, benches and the red bed are lower than the 0.6 m that the walking code climbs, so in the open people step up on them. Flat tops just inside what the park's own model draws, because that one is open and people could walk through all of it. */
export function guard(K) {
  const s = K.shape(), light = K.shape(), houses = [], latlon = ([x, y]) => [K.LAT + y / K.KY, K.LON + x / K.KX].map((v) => Math.round(v * 1e7) / 1e7);
  const top = (ring, h, m, stop = ring) => { for (const t of [s, light]) K.lid(t, m, K.ccw(ring), h); houses.push(K.ccw(stop).map(latlon)); }, box = ([x, y], w, d = w, turn = 0) => { const a = (turn * PI) / 180; return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (i * w * cos(a) - j * d * sin(a)) / 2, y + (i * w * sin(a) + j * d * cos(a)) / 2]); };
  top(K.inset(SHOP, 0.1), max(...SHOP.map((p) => K.ground(...p))) + 2.7, CREAM); top(box(TOWER, 2.2, 2.2, -3), K.ground(...TOWER) + 9.5, STONE, box(TOWER, 3.04, 3.04, -3));
  for (const p of TABLES) top(box(p, 0.4), K.ground(...p) + 0.72, TABLE, box(p, 1)); for (const p of STOOLS) top(box(p, 0.36), K.ground(...p) + 0.5, TABLE, box(p, 0.8)); for (const p of BINS) top(box(p, 0.3), K.ground(...p) + 0.98, "metal #35373b", box(p, 0.8));
  for (const [x, y, turn] of BENCHES) top(box([x, y], 1.8, 0.4, turn), K.ground(x, y) + 0.45, SEAT, box([x, y], 1.9, 0.8, turn));
  const mid = (r) => r.reduce((a, p) => [a[0] + p[0] / r.length, a[1] + p[1] / r.length], [0, 0]), tight = (r, k) => r.map((p) => K.lerp(mid(r), p, k));
  top(tight(RED_BED, 0.9), min(...RED_BED.map((p) => K.ground(...p))) + 0.18, SOIL, RED_BED); top(box([3087.65, 403.05], 1.3, 3.2), K.ground(3087.6, 403) + 0.38, RED);
  // The pond's rim is lower than what people climb, so they can wade. Its reeds stop them: a flat top hidden among the leaves, in their color.
  const reeds = (a, b) => many(12, (k) => [3117.3 + a * cos((k / 12) * 2 * PI), 440.7 + b * sin((k / 12) * 2 * PI)]); top(reeds(1.85, 1), max(...reeds(3, 2).map((p) => K.ground(...p))) + 0.74, "dull #66753c", reeds(2.05, 1.2));
  return { s, light, houses, at: PARK.reduce((a, b) => (K.ground(...b) < K.ground(...a) ? b : a)) };
}
