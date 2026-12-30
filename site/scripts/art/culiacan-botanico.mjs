// The Jardín Botánico Culiacán, for culiacan.mjs, in five models: the lily pond, the promenade of palms at the south entrance, the avenue of royal palms, the bamboos, and the paths with their beds.
// Drawn from openly licensed photos only, on the paths and the pond of OpenStreetMap:
// - https://www.sinaloa360.com/jardin-botanico-culiacan/ and https://www.sinaloa360.com/culiacan-botanical-garden/ (Miguel Angel Victoria / Sinaloa 360, CC BY 4.0)
// - https://commons.wikimedia.org/wiki/File:Jardín_Botánico_en_Culiacán,_Sinaloa.png (Niccrowley, CC BY-SA 4.0), for the promenade in December 2023
// - https://commons.wikimedia.org/wiki/File:Jardín_Botánico_CLN_(1).jpg and _(2).jpg (Universidad Autónoma de Sinaloa, CC BY-SA 4.0), for the entrance on the avenue
// The garden has about 40 works by living artists. None is drawn, so these spots stay empty: the grassy mound under a white disc (James Turrell), the yellow shades (Sofía Táboas), the pink archway by the pond (Olafur Eliasson),
// the concrete frames on the promenade, the crashed car, the bronze head, the stones on the lawn, the blue tree and the concrete seats. Lettering is left out too. Keep them so.
import { readFileSync } from "node:fs";
import { ShapeUtils, Vector2 } from "three";

const { PI, cos, sin, min, max, abs, hypot, floor, sqrt } = Math;
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - floor(v); }, many = (n, f) => Array.from({ length: n }, (_, k) => f(k)), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), one = (v) => { const l = hypot(...v) || 1; return v.map((x) => x / l); };
// Glass would light up like windows at night, so water is a dark shiny paint.
const WATER = "paint #2f453c", SOIL = "dull #6e4d38", MULCH = "dull #94755a", LAWN = "lawn #6f9a3c", ASPHALT = "concrete #4a484a", PALE = "concrete #cfc4b0", DARK = "stone #77747a", WOOD = "paint #8d4a38", IRON = "metal #2a2c2e", LAMP = "lamp #fff0cf";

/** Everything that grows and stands in the garden. `s` is the near shape, `light` the far one. `Z` gives the height of the floor at a spot. */
function garden(K, Z = K.ground) {
  const s = K.shape(), light = K.shape(); s.normals = new Map();
  const up = ([x, y], h = 0) => [x, Z(x, y) + h, -y];
  /** One leaf: a triangle lit from the side it faces, whichever way it is wound. */
  const leaf = (m, a, b, c, face = [0, 1, 0]) => { const u = add(b, a, -1), w = add(c, a, -1), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], f = one(face); s.tri(m, a, ...(n[0] * f[0] + n[1] * f[1] + n[2] * f[2] >= 0 ? [b, c] : [c, b])); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...f, ...f, ...f); };
  const leaf4 = (m, a, b, c, d, face) => { leaf(m, a, b, c, face); leaf(m, a, c, d, face); };
  /** A thin stick that narrows from one end to the other. */
  const stick = (t, m, a, b, r0, r1 = r0, n = 4) => { const d = one(add(b, a, -1)), e = one(abs(d[1]) > 0.9 ? [d[1], -d[0], 0] : [-d[2], 0, d[0]]), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], at = (p, r) => many(n, (k) => { const w = (k / n) * 2 * PI; return p.map((v, i) => v + (e[i] * cos(w) + f[i] * sin(w)) * r); }), A = at(a, r0), B = at(b, r1); for (let k = 0; k < n; k++) { const j = (k + 1) % n; t.quad(m, A[k], A[j], B[j], B[k]); } };
  const lathe = (t, m, p, rows, n = 7, o = {}) => { const b = up(p); t.skin(m, rows.map(([r, h]) => K.round(r, b[1] + h, n, b[0], b[2])), o); };
  /** A feathered leaf that arches out from `c`: narrow leaflets on both sides. */
  const feather = (tones, c, w, long, rise, fall, wide, n, k) => {
    const d = [cos(w), 0, sin(w)], q = [-sin(w), 0, cos(w)], at = (t) => [c[0] + d[0] * long * t * (1 - 0.12 * t), c[1] + rise * t - fall * t * t, c[2] + d[2] * long * t * (1 - 0.12 * t)], tone = tones[k % tones.length];
    for (let i = 0; i < n; i++) { const t0 = 0.08 + (0.92 * i) / n, t1 = 0.08 + (0.92 * (i + 1.05)) / n, a = at(t0), b = at(t1), l = wide * sin(PI * min(1, 0.22 + 0.8 * t0)) ** 0.7; for (const e of [-1, 1]) { const tip = add(add(b, q, e * l), [d[0] * l * 0.45, -l * (0.28 + 0.22 * hash(k, i)), d[2] * l * 0.45]); leaf(tone, a, b, tip, [q[0] * e * 0.45 + d[0] * 0.25, 1, q[2] * e * 0.45 + d[2] * 0.25]); } }
  };
  const far = (p, high, r, tone, trunk = "dull #9a9186") => { const c = up(p, high); light.skin(trunk, [K.round(0.28, up(p)[1], 3, p[0], -p[1]), K.round(0.22, c[1], 3, p[0], -p[1])], { cap: false }); light.skin(tone, [K.round(r, c[1] - r * 0.35, 5, p[0], -p[1]), K.round(r * 0.3, c[1] + r * 0.4, 5, p[0], -p[1])], { base: true }); };
  const g = {
    s, light, up, leaf, leaf4, stick, lathe,
    /** A royal palm: a pale ringed trunk, a green shaft and a full crown of feathered leaves. */
    royal(p, high = 13, seed = 0) {
      const b = up(p), lean = [(hash(seed, 1) - 0.5) * 0.5, (hash(seed, 2) - 0.5) * 0.5], ring = (r, h) => K.round(r, b[1] + h, 7, b[0] + (lean[0] * h) / high, b[2] + (lean[1] * h) / high), c = [b[0] + lean[0], b[1] + high - 0.1, b[2] + lean[1]], cut = high - 1.9;
      s.skin("dull #b3aa9d", [ring(0.4, 0), ring(0.3, 0.5), ring(0.25, high * 0.3), ring(0.27, high * 0.55), ring(0.2, cut)], { cap: false });
      for (let h = 1.4; h < cut - 0.5; h += 1.1) s.skin("dull #8d8579", [ring(0.275, h), ring(0.275, h + 0.07)], { cap: false });
      s.skin("dull #7f9a4c", [ring(0.21, cut), ring(0.24, cut + 0.5), ring(0.1, high)], { cap: false });
      for (let k = 0; k < 3; k++) { const w = seed + k * 2.1; stick(s, "dull #a5764a", [b[0] + lean[0], b[1] + cut, b[2] + lean[1]], [b[0] + lean[0] + cos(w) * 0.75, b[1] + cut - 0.75, b[2] + lean[1] + sin(w) * 0.75], 0.09, 0.02, 3); }
      for (let k = 0; k < 17; k++) { const t = k / 16; feather(["dull #56803a", "dull #648c40", "dull #486f35"], c, k * 2.399 + seed, 3.5 + 0.6 * hash(seed, k), 3.7 - 2.3 * t, 2 + 0.9 * t, 0.95, 10, k); }
      far(p, high, 3.1, "dull #5a823c", "dull #aaa195");
    },
    /** A tall fan palm with its beard of dead leaves. */
    fan(p, high = 14, seed = 0, beard = 2.6, { tones = ["dull #638741", "dull #547838", "dull #73964a"], r = 1.8, trunk = "dull #8f7a66", foot = 0.3 } = {}) {
      const b = up(p), c = [b[0], b[1] + high, b[2]], ring = (q, h) => K.round(q, b[1] + h, 7, b[0], b[2]); s.skin(trunk, [ring(foot * 1.35, 0), ring(foot, 0.6), ring(foot * 0.72, high)], { cap: false });
      if (beard) { for (let k = 0; k < 16; k++) { const w = (k / 16) * 2 * PI + seed, w2 = w + 0.42, o = 0.34, h1 = high - 0.35, h0 = high - beard * (0.72 + 0.5 * hash(seed, k)), q = 0.85 + 0.3 * hash(k, seed); leaf(k % 2 ? "dull #a98c5f" : "dull #8c7049", [c[0] + cos(w) * o, b[1] + h1, c[2] + sin(w) * o], [c[0] + cos(w2) * o, b[1] + h1, c[2] + sin(w2) * o], [c[0] + cos(w + 0.2) * q, b[1] + h0, c[2] + sin(w + 0.2) * q], [cos(w), 0.5, sin(w)]); } }
      for (let k = 0; k < 19; k++) {
        const t = k / 18, w = k * 2.399 + seed, el = 1.25 - 1.95 * t, d = [cos(w) * cos(el), sin(el), sin(w) * cos(el)], q = [-sin(w), 0, cos(w)], n = [-cos(w) * sin(el), cos(el), -sin(w) * sin(el)], h = add(c, d, r * 0.62), tone = tones[k % tones.length]; stick(s, "dull #7d8d4c", c, h, 0.03, 0.02, 3);
        const tip = (z, l) => add(add(add(h, d, cos(z) * l), q, sin(z) * l), [0, -1, 0], 0.3 * l * (0.5 + abs(z))); for (let j = 0; j < 6; j++) { const z = -1.5 + j * 0.5, face = add(n, [0, 0.8, 0]); leaf(tone, h, tip(z, r * 0.82), tip(z + 0.44, r * (0.9 + 0.2 * hash(k, j))), face); }
      }
      far(p, high, r * 1.35, tones[0], "dull #95836f");
    },
    /** A date palm: a stout rough trunk and a wide head of long arching leaves. */
    date(p, high = 4.6, seed = 0) {
      const b = up(p), c = [b[0], b[1] + high, b[2]]; lathe(s, "dull #6f563f", p, [[0.52, 0], [0.4, 0.5], [0.42, high * 0.6], [0.52, high - 0.5], [0.3, high]], 8); for (let k = 0; k < 22; k++) { const w = k * 2.4, h = 0.5 + ((high - 0.9) * k) / 22, a = [b[0] + cos(w) * 0.4, b[1] + h, b[2] + sin(w) * 0.4]; leaf("dull #8b6d4d", a, add(a, [-sin(w) * 0.2, 0.05, cos(w) * 0.2]), add(a, [cos(w) * 0.16, 0.34, sin(w) * 0.16]), [cos(w), 0.4, sin(w)]); }
      for (let k = 0; k < 30; k++) { const t = k / 29; feather(["dull #6f8a45", "dull #86a052", "dull #5b7a3e"], c, k * 2.399 + seed, 3.6 + 0.6 * hash(seed, k), 4.3 - 4 * t, 3 + 1.6 * t, 0.5, 11, k); }
      far(p, high + 0.8, 3.4, "dull #748f48", "dull #6f563f");
    },
    /** A clump of tall bamboo: jointed culms that lean out, under hanging sprays of leaves. */
    bamboo(p, high = 11, seed = 0, { culms = 17, r = 0.9, spread = 2.4, tones = ["planting #5d7a35", "planting #6d893b", "planting #4a672d"], cane = ["dull #688740", "dull #7f9a4f", "dull #54733a"], leaves = 15 } = {}) {
      for (let k = 0; k < culms; k++) {
        const w = k * 2.399 + seed, a = r * sqrt((k + 0.5) / culms), h = high * (0.72 + 0.34 * hash(seed, k)), o = spread * (0.35 + 0.65 * a / r) * (0.8 + 0.4 * hash(k, seed)), at = (t) => { const q = a + o * t * t; return up([p[0] + cos(w) * a, p[1] + sin(w) * a]).map((v, i) => v + [cos(w) * (q - a), h * (t - 0.13 * t * t), -sin(w) * (q - a)][i]); }, m = cane[k % 3];
        stick(s, m, at(0), at(0.35), 0.075, 0.07, 4); stick(s, m, at(0.35), at(0.7), 0.07, 0.045, 3); stick(s, m, at(0.7), at(1), 0.045, 0.01, 3); for (const t of [0.06, 0.14, 0.23, 0.32]) { const c = at(t); s.skin("dull #a9b07a", [K.round(0.085, c[1], 4, c[0], c[2]), K.round(0.085, c[1] + 0.05, 4, c[0], c[2])], { cap: false }); }
        for (let i = 0; i < leaves; i++) { const t = 0.44 + (0.56 * (i + hash(k, i))) / leaves, c = at(t), z = i * 2.4 + k, l = 1.05 + 0.7 * hash(i, k + seed), dir = [cos(z), -0.45 - 0.4 * hash(k + 3, i), sin(z)], e = add(c, dir, l), q = [-sin(z) * 0.4 * l, 0.12, cos(z) * 0.4 * l], mid = add(c, dir, l * 0.45), tone = tones[(i + k) % 3], f = [cos(w) * 0.5 + cos(z) * 0.4, 0.9, -sin(w) * 0.5 + sin(z) * 0.4]; leaf(tone, c, add(mid, q), e, f); leaf(tone, c, e, add(mid, q, -1), f); leaf(tone, mid, add(e, q, 0.9), add(e, [dir[0] * 0.3, -0.35, dir[2] * 0.3]), f); }
      }
      const b = up(p); light.skin("dull #5f7a42", [K.round(r * 0.8, b[1], 5, b[0], b[2]), K.round(r * 1.15, b[1] + high * 0.45, 5, b[0], b[2])], { cap: false }); light.skin("dull #66823a", [K.round(r * 1.2, b[1] + high * 0.38, 6, b[0], b[2]), K.round(spread * 1.15, b[1] + high * 0.62, 6, b[0], b[2]), K.round(spread * 0.6, b[1] + high * 0.93, 6, b[0], b[2])], { base: true });
    },
    /** A big agave: stiff gray-green blades. */
    agave(p, r = 1.5, seed = 0) { const b = up(p, 0.1); for (let k = 0; k < 26; k++) { const t = k / 25, w = k * 2.399 + seed, el = 1.35 - 1.05 * t, l = r * (0.8 + 0.3 * hash(seed, k)), d = [cos(w) * cos(el), sin(el), sin(w) * cos(el)], q = [-sin(w), 0, cos(w)], m = add(b, d, l * 0.4), e = add(b, d, l * 1.2), wide = 0.1 * r, tone = k % 3 ? "planting #8fa394" : "planting #a9b8a2", f = [cos(w) * -0.3, 1, sin(w) * -0.3], under = add(m, [0, -0.09, 0]); for (const v of [-1, 1]) { leaf(tone, b, under, add(m, q, v * wide), f); leaf(tone, under, e, add(m, q, v * wide), f); } } },
    /** A tuft of upright blades, such as snake plants, irises and spider lilies. */
    tuft(p, h = 0.9, r = 0.5, n = 9, tones = ["planting #7f9440", "planting #5f7c38"], bend = 0.35) { for (let k = 0; k < n; k++) { const w = k * 2.4 + p[0], o = r * sqrt(hash(k, p[1])), a = up([p[0] + cos(w) * o, p[1] + sin(w) * o]), H = h * (0.7 + 0.5 * hash(k + 5, p[0])), t = add(a, [cos(w) * bend * H, H, -sin(w) * bend * H]), q = [sin(w) * 0.055, 0, cos(w) * 0.055]; leaf(tones[k % tones.length], add(a, q), add(a, q, -1), t, [cos(w) * 0.6, 0.8, -sin(w) * 0.6]); } },
    /** Ginger and other broad leaves on leaning stems. */
    ginger(p, h = 1.7, seed = 0, flower) { for (let k = 0; k < 6; k++) { const w = k * 1.1 + seed, a = up([p[0] + cos(w) * 0.3, p[1] + sin(w) * 0.3]), H = h * (0.75 + 0.4 * hash(seed, k)), top = add(a, [cos(w) * 0.55 * H, H, -sin(w) * 0.55 * H]); stick(s, "planting #5f7d3c", a, top, 0.022, 0.012, 3); for (let i = 0; i < 5; i++) { const t = 0.3 + 0.16 * i, c = a.map((v, j) => v + (top[j] - v) * t), z = w + (i % 2 ? 1.1 : -1.1), l = 0.62, e = add(c, [cos(z) * l, 0.12 - 0.05 * i, -sin(z) * l]), q = [sin(z) * 0.12, 0, cos(z) * 0.12], m = c.map((v, j) => (v + e[j]) / 2 + (j === 1 ? 0.1 : 0)), tone = ["planting #4f8038", "planting #6a9a45", "planting #3f6c33"][(k + i) % 3]; leaf(tone, c, add(m, q), e); leaf(tone, c, e, add(m, q, -1)); } if (flower && k % 2) lathe(s, flower, [top[0], -top[2]], [[0.03, H - 0.1], [0.08, H], [0.02, H + 0.22]], 4); } },
    /** A shrub of any size: a rough round body and loose leaves around it. */
    shrub(p, r = 0.8, h = 1.4, tones = ["planting #4d7435", "planting #67904a"], n = 26, blooms) { const seed = p[0] * 3 + p[1], b = up(p), at = (w, z, k = 1) => { const q = sqrt(max(0, 1 - z * z)); return [b[0] + cos(w) * r * q * k, b[1] + h * (0.48 + 0.5 * z * k), b[2] + sin(w) * r * q * k]; }, rows = [-0.85, -0.3, 0.3, 0.8], N = 7, P = rows.map((z, i) => many(N, (k) => at(((k + i * 0.5) / N) * 2 * PI, z, 0.86 + 0.24 * hash(seed + k, i)))), top = at(0, 1), f = (v) => [v[0] - b[0], (v[1] - b[1]) * 0.9, v[2] - b[2]]; for (let i = 0; i < 3; i++) for (let k = 0; k < N; k++) { const j = (k + 1) % N; leaf(tones[0], P[i][k], P[i][j], P[i + 1][k], f(P[i + 1][k])); leaf(tones[0], P[i][j], P[i + 1][j], P[i + 1][k], f(P[i + 1][k])); } for (let k = 0; k < N; k++) leaf(tones[0], P[3][k], P[3][(k + 1) % N], top, [0, 1, 0]); for (let k = 0; k < n; k++) { const w = hash(seed, k) * 6.28, z = -0.6 + 1.6 * hash(k, seed), c = at(w, min(1, z), 1), l = 0.16 + 0.12 * r, a = hash(k, 7) * 6.28; leaf(blooms && k % 3 === 0 ? blooms : tones[1], add(c, [cos(a) * l, 0.04, sin(a) * l]), add(c, [-cos(a) * l * 0.5, l * 0.6, sin(a + 1) * l]), add(c, [sin(a) * l, -l * 0.5, -cos(a) * l]), f(c)); } },
    /** Low planting over a strip or a bed: soil hidden under a mat of small leaves. */
    mat(ring, h, tones, dense = 5) { const box = [0, 1].map((i) => [min(...ring.map((p) => p[i])), max(...ring.map((p) => p[i]))]), n = floor((box[0][1] - box[0][0]) * (box[1][1] - box[1][0]) * dense); for (let k = 0; k < n; k++) { const p = [0, 1].map((i) => box[i][0] + (box[i][1] - box[i][0]) * hash(k + 1, i * 7 + ring[0][0])); if (!K.holds(p, ring)) continue; const w = hash(k, 3) * 6.28, l = 0.2 + 0.16 * hash(k, 4), c = up(p, h * (0.6 + 0.5 * hash(k, 5))); leaf(tones[k % tones.length], add(c, [cos(w) * l, -0.08, sin(w) * l]), add(c, [cos(w + 2.1) * l, -0.02, sin(w + 2.1) * l]), add(c, [cos(w + 4.2) * l, 0.08, sin(w + 4.2) * l]), [cos(w) * 0.3, 1, sin(w) * 0.3]); } },
    /** A clipped hedge between two spots. */
    hedge(a, b, wide = 0.5, h = 0.5, tones = ["planting #4a6b34", "planting #638545"], dense = 9) { const l = K.len(a, b), n = max(1, Math.round(l / 2.5)), q = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], P = (t, v, y) => { const p = K.lerp(a, b, t); return up([p[0] + q[0] * v, p[1] + q[1] * v], y); }; for (let k = 0; k < n; k++) { const t0 = k / n, t1 = (k + 1) / n, w = wide / 2; for (const e of [-1, 1]) leaf4(tones[0], P(t0, e * w, 0), P(t1, e * w, 0), P(t1, e * w * 0.9, h), P(t0, e * w * 0.9, h), [q[0] * e, 0.5, -q[1] * e]); leaf4(tones[0], P(t0, -w * 0.9, h), P(t1, -w * 0.9, h), P(t1, w * 0.9, h), P(t0, w * 0.9, h)); } for (const [t, e] of [[0, -1], [1, 1]]) leaf4(tones[0], P(t, -wide / 2, 0), P(t, wide / 2, 0), P(t, wide * 0.45, h), P(t, -wide * 0.45, h), [((b[0] - a[0]) / l) * e, 0.4, (-(b[1] - a[1]) / l) * e]); for (let k = 0; k < l * dense; k++) { const t = hash(k, a[0]), v = (hash(k, a[1]) - 0.5) * wide * 1.1, c = P(t, v, h + 0.02 - 0.12 * hash(k, 9)), w = hash(k, 2) * 6.28, r = 0.1; leaf(tones[1], add(c, [cos(w) * r, 0, sin(w) * r]), add(c, [cos(w + 2) * r, 0.05, sin(w + 2) * r]), add(c, [cos(w + 4) * r, 0.02, sin(w + 4) * r]), [cos(w) * 0.4, 1, sin(w) * 0.4]); } },
    /** Umbrella papyrus at the water's edge: thin stems, each with a star of narrow leaves. */
    papyrus(p, r = 1.1, h = 2, n = 40) { for (let k = 0; k < n; k++) { const w = k * 2.4 + p[1], o = r * 0.45 * sqrt(k / n), H = h * (0.55 + 0.5 * hash(k, p[0])), a = up([p[0] + cos(w) * o, p[1] + sin(w) * o]), l = 0.25 + (0.75 * k) / n, t = add(a, [cos(w) * r * l * 0.8, H, -sin(w) * r * l * 0.8]); stick(s, "planting #6d8436", a, t, 0.018, 0.012, 3); for (let i = 0; i < 9; i++) { const z = (i / 9) * 6.28 + k, e = add(t, [cos(z) * 0.5, -0.14 - 0.1 * hash(i, k), sin(z) * 0.5]), q = [-sin(z) * 0.045, 0, cos(z) * 0.045]; leaf(["dull #7f963b", "dull #94a645", "dull #a88f47"][(i + k) % 7 ? (i + k) % 2 : 2], add(t, q), add(t, q, -1), e, [cos(z) * 0.4, 1, sin(z) * 0.4]); } } },
    /** A post with a square lantern that opens upward under a flat cap, as around the pond. */
    lamp(p, h = 5.3) { const b = up(p), M = "metal #8a8478"; s.box("concrete #b9b0a0", b[0], b[2], 0.45, 0.45, b[1] - 0.05, b[1] + 0.12); lathe(s, M, p, [[0.09, 0.1], [0.075, 0.6], [0.06, h - 0.55]], 6, { cap: false }); const sq = (r, y) => [[-r, r], [r, r], [r, -r], [-r, -r]].map(([x, z]) => [b[0] + x, b[1] + y, b[2] + z]); s.skin(LAMP, [sq(0.09, h - 0.5), sq(0.25, h)], { base: true }); for (const [x, z] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) stick(s, M, [b[0] + x * 0.1, b[1] + h - 0.52, b[2] + z * 0.1], [b[0] + x * 0.265, b[1] + h, b[2] + z * 0.265], 0.018, 0.018, 3); s.box(M, b[0], b[2], 0.72, 0.72, b[1] + h, b[1] + h + 0.06); light.bar(LAMP, up(p, h - 0.4), up(p, h), 0.4); },
    /** A bench of red-brown slats on two posts, looking toward `to`. */
    bench(p, to, wood = WOOD, wide = 2.3) { const l = K.len(p, to) || 1, n = [(to[0] - p[0]) / l, (to[1] - p[1]) / l], q = [-n[1], n[0]], P = (a, b, h) => up([p[0] + q[0] * a + n[0] * b, p[1] + q[1] * a + n[1] * b], h); for (let k = 0; k < 4; k++) s.bar(wood, P(-wide / 2, -0.19 + k * 0.13, 0.45), P(wide / 2, -0.19 + k * 0.13, 0.45), 0.1, 0.045); for (let k = 0; k < 3; k++) s.bar(wood, P(-wide / 2, -0.29 - k * 0.035, 0.6 + k * 0.13), P(wide / 2, -0.29 - k * 0.035, 0.6 + k * 0.13), 0.04, 0.1); for (const e of [-0.36, 0.36]) { s.bar(IRON, P(e * wide, -0.05, 0), P(e * wide, -0.05, 0.43), 0.1); s.bar(IRON, P(e * wide, -0.25, 0.42), P(e * wide, -0.4, 0.92), 0.05); s.bar(IRON, P(e * wide, -0.28, 0.4), P(e * wide, 0.22, 0.4), 0.05); } },
    /** A bent steel strip that holds the name of a plant, or the red post of the audio tour. Both are blank. */
    label(p, to) { const l = K.len(p, to) || 1, n = [(to[0] - p[0]) / l, (to[1] - p[1]) / l], P = (b, h) => up([p[0] + n[0] * b, p[1] + n[1] * b], h); s.bar("metal #9db0bb", P(0, 0), P(0, 0.95), 0.13, 0.03); s.bar("metal #9db0bb", P(0, 0.95), P(0.3, 1.06), 0.13, 0.03); },
    marker(p) { s.bar("paint #b3392f", up(p), up(p, 0.75), 0.15, 0.05); },
    rock(p, r = 0.45, h = 0.4) { const b = up(p); s.skin("stone #6b6560", [[1, -0.05], [0.95, 0.45], [0.5, 0.95]].map(([k, y], i) => many(6, (j) => { const w = -(j / 6) * 2 * PI, q = r * k * (0.8 + 0.4 * hash(j + p[0], i + p[1])); return [b[0] + cos(w) * q, b[1] + h * y, b[2] + sin(w) * q * 0.8]; }))); },
    /** Paving that lies at the height that `Z` gives, cut into squares so that it bends with it. */
    sheet(ts, m, ring, h = 0, step = 3) { for (const f of ShapeUtils.triangulateShape(ring.map((p) => new Vector2(...p)), [])) { const tri = K.ccw(f.map((i) => ring[i])), x = tri.map((p) => floor(p[0] / step)), y = tri.map((p) => floor(p[1] / step)); for (let i = min(...x); i <= max(...x); i++) for (let j = min(...y); j <= max(...y); j++) { let q = tri; for (const c of [(p) => p[0] - i * step, (p) => (i + 1) * step - p[0], (p) => p[1] - j * step, (p) => (j + 1) * step - p[1]]) if (q.length) q = K.cut(q, c); if (q.length < 3 || abs(K.area(q)) < 1e-4) continue; for (let k = 2; k < q.length; k++) for (const t of ts) t.tri(m, up(q[0], h), up(q[k - 1], h), up(q[k], h)); } } },
  };
  return g;
}

// ---------------------------------------------------------------- the lily pond
/** The pond's own directions: `a` runs 46 m southwest along it from the paved end, and `v` to the northwest. */
const POND = { from: [3977.2, 2712], u: [-0.597, -0.802], r: [-0.802, 0.597] }, along = (rows, a) => { if (a <= rows[0][0]) return rows[0][1]; for (let i = 1; i < rows.length; i++) if (a <= rows[i][0]) return rows[i - 1][1] + ((rows[i][1] - rows[i - 1][1]) * (a - rows[i - 1][0])) / (rows[i][0] - rows[i - 1][0]); return rows.at(-1)[1]; };
const flat = (a, v) => [0, 1].map((i) => POND.from[i] + POND.u[i] * a + POND.r[i] * v), pondOf = ([x, y]) => { const d = [x - POND.from[0], y - POND.from[1]]; return [d[0] * POND.u[0] + d[1] * POND.u[1], d[0] * POND.r[0] + d[1] * POND.r[1]]; };
/** Half the width of the beds and of the water, along the pond. The middle third is the widest. */
const BEDS = [[0, 6.5], [14.9, 8], [27.8, 8], [46.4, 6.3]], BASIN = [[0, 3.8], [14.9, 5.1], [27.8, 5.1], [43, 3.7]], WALK = 2.7;
/** The dark platform that zigzags across the middle basin. */
const DECK = [[30, -8], [27.9, -5.1], [24.4, 1.2], [18.1, 0.9], [16.4, 3], [16.2, 5.1], [16.2, 8], [13.8, 8], [15.05, 5.1], [15.05, 1.8], [16.7, -1.8], [22.1, -1.1], [25.7, -5.1], [27, -8]];

export function pond(K) {
  // The ground falls 1.4 m across the pond, so everything between the two walks lies level, a little above its highest spot, and the lawn slopes down to the ground around it.
  let L = 0; for (let a = 0; a <= 49; a += 3.5) for (let v = -11; v <= 11; v += 2.2) L = max(L, K.ground(...flat(a, v)));
  L += 0.09;
  const Z = (x, y) => { const [a, v] = pondOf([x, y]), out = hypot(max(0, abs(v) - 11.4), max(0, a - 50, -a)); return max(K.ground(x, y) + 0.06, L - 0.2 * out); };
  const G = garden(K, Z), { s, light, leaf } = G, both = [s, light], beds = (a) => along(BEDS, a), basin = (a) => along(BASIN, a), P = (a, v, h = 0) => { const [x, y] = flat(a, v); return [x, L + h, -y]; };
  const top = (ts, m, q, h) => { const r = K.ccw(q.map((p) => flat(...p))); for (const t of ts) K.lid(t, m, r, L + h); };
  /** A strip along the pond between two lines, in pieces. */
  const band = (ts, m, a0, a1, v0, v1, h, step = 7) => { const n = max(1, Math.round((a1 - a0) / step)); for (let k = 0; k < n; k++) { const [p, q] = [k, k + 1].map((i) => a0 + ((a1 - a0) * i) / n); top(ts, m, [[p, v0(p)], [q, v0(q)], [q, v1(q)], [p, v1(p)]], h); } };
  const wall = (m, a0, v0, a1, v1, wide, h0, h1) => { const r = K.ccw(K.strip(flat(a0, v0), flat(a1, v1), wide)); s.skin(m, [h0, h1].map((h) => r.map(([x, y]) => [x, L + h, -y]))); };

  // ---- lawns, and the paved end with its dark squares
  for (const e of [-1, 1]) G.sheet(both, LAWN, [[-7, 10.2], [8, 10.7], [15, 10.7], [28, 10.7], [47, 9], [50, 13], [47, 21], [20, 22.5], [-3, 20]].map(([a, v]) => flat(a, v * e)), 0.02, 4);
  G.sheet([light], DARK, [[-8.8, -6.6], [-8.8, 6.6], [0, 6.6], [0, -6.6]].map((p) => flat(...p)), 0.05, 6);
  for (let i = 0; i < 14; i++) for (let j = 0; j < 14; j++) { const a = -8.8 + i * 0.63, v = -6.6 + j * 0.943, r = [[a, v], [a + 0.63, v], [a + 0.63, v + 0.943], [a, v + 0.943]].map((p) => flat(...p)), q = K.ccw(r).map((p) => G.up(p, 0.05)), m = ["stone #7d7879", "stone #76727a", "stone #837c7b", "stone #706d73"][floor(hash(i, j) * 4)]; s.quad(i < 7 ? m : ["stone #77747c", "stone #6c6c76", "stone #85838a", "stone #5c5c64"][floor(hash(i, j) * 4)], ...q); }
  // The two walks of pale concrete, one square after another, and the way around the far end.
  for (const e of [-1, 1]) {
    G.sheet(both, "concrete #978d7c", [-8.8, 0, 7, 14.9, 27.8, 37, 46.4, 49.2].flatMap((a) => [[a, e * beds(a)]]).concat([49.2, 46.4, 37, 27.8, 14.9, 7, 0, -8.8].map((a) => [a, e * (beds(a) + WALK)])).map((p) => flat(...p)), 0.03, 5);
    for (let k = 0; k < 20; k++) { const a = -8.8 + k * 2.92, b = min(49.2, a + 2.88), m = [PALE, "concrete #c3b7a2", "concrete #d8cdb9", "concrete #bdb19d"][floor(hash(k, e + 3) * 4)]; if (b - a < 0.4) continue; G.sheet([s], m, [[a, e * beds(a)], [b, e * beds(b)], [b, e * (beds(b) + WALK)], [a, e * (beds(a) + WALK)]].map((p) => flat(...p)), 0.05, 6); }
  }
  for (let k = 0; k < 5; k++) { const v = -6.3 + k * 2.52; G.sheet(k ? [s] : both, [PALE, "concrete #c3b7a2", "concrete #d8cdb9"][k % 3], [[46.4, v], [49.2, v], [49.2, v + 2.48], [46.4, v + 2.48]].map((p) => flat(...p)), 0.05, 6); }
  // The asphalt path comes up to the far corner on the low side. A gray path leaves the west walk, and a path of dark stones leaves the east one for the round spot where an artwork stands, which is left out.
  G.sheet(both, ASPHALT, [[49.2, -9], [46.6, -9], [47.6, -17], [52, -17.4]].map((p) => flat(...p)), 0.05); G.sheet(both, "concrete #7d7c80", [[16.4, 10.7], [13.8, 10.7], [15.4, 16], [17, 21.5], [19.6, 21], [18, 15.5]].map((p) => flat(...p)), 0.05); G.sheet(both, DARK, [[27, -10.7], [30, -10.7], [30.4, -14.2], [33, -16], [33, -19], [30, -20.5], [27.2, -19], [26.8, -16], [27.8, -14]].map((p) => flat(...p)), 0.05);

  // ---- the beds: a dark hedge outside, bright leaves beside the water, and red ones in the middle
  const M = "stone #c9beab"; for (const e of [-1, 1]) {
    band(both, SOIL, 0, 14.9, (a) => e * basin(a), (a) => e * beds(a), 0.02); band(both, SOIL, 14.9, 27.8, (a) => e * basin(a), (a) => e * beds(a), 0.02); band(both, SOIL, 27.8, 46.4, (a) => e * basin(a), (a) => e * beds(a), 0.02);
    const run = (a0, a1, v, wide, h, tones, dense) => { const n = Math.round((a1 - a0) / 4.6); for (let k = 0; k < n; k++) { const [p, q] = [k, k + 1].map((i) => a0 + ((a1 - a0) * i) / n); G.hedge(flat(p, e * v(p)), flat(q, e * v(q)), wide, h, tones, dense); } }, BRIGHT = ["planting #8aa62a", "planting #a9c23a", "planting #9ab52f"], DEEP = ["planting #3f5c2c", "planting #56763a"], RED = ["planting #7a3232", "planting #92403a", "planting #5d2a2a"];
    run(0.2, 14.6, (a) => beds(a) - 0.4, 0.75, 0.42, DEEP, 9); run(28.2, 46, (a) => beds(a) - 0.4, 0.75, 0.42, DEEP, 9); run(17.6, 25.6, (a) => beds(a) - 0.3, 0.5, 0.4, ["planting #8b9c34", "planting #a5b547"], 9);
    for (const [a0, a1] of [[3.4, 13.4], [30.4, 42.6]]) { const n = 3; for (let k = 0; k < n; k++) { const [p, q] = [k, k + 1].map((i) => a0 + ((a1 - a0) * i) / n), r = [[p, basin(p) + 0.25], [q, basin(q) + 0.25], [q, beds(q) - 1.15], [p, beds(p) - 1.15]].map(([a, v]) => flat(a, e * v)); band([light], "dull #93b031", p, q, (a) => e * (basin(a) + 0.2), (a) => e * (beds(a) - 1.1), 0.2); band([s], "planting #7f9a28", p, q, (a) => e * (basin(a) + 0.35), (a) => e * (beds(a) - 1.25), 0.2); G.mat(r, 0.38, BRIGHT, 13); } }
    const red = [[16.6, basin(16.6) + 0.4], [26, basin(26) + 0.4], [26, 7.3], [16.6, 7.3]].map(([a, v]) => flat(a, e * v)); band([light], "dull #75383a", 17, 25.6, (a) => e * (basin(a) + 0.5), () => e * 7.2, 0.15); G.mat(red, 0.3, RED, 15);
    // The stone edge of the water.
    for (const [a0, a1] of [[0, 14.9], [14.9, 27.8], [27.8, 43]]) { wall(M, a0, e * basin(a0), a1, e * basin(a1), 0.28, -0.05, 0.16); light.bar(M, P(a0, e * basin(a0), 0.08), P(a1, e * basin(a1), 0.08), 0.3, 0.16); }
    // Spider lilies where the platform meets the walks, and papyrus in the corners.
    for (const a of [12.9, 17.6, 26, 31]) for (let k = 0; k < 3; k++) G.tuft(flat(a + (k - 1) * 0.7, e * (basin(a) + 1 + (k % 2) * 0.9)), 1, 0.45, 15, ["planting #7e9a35", "planting #a0b548", "planting #64832f"], 0.75);
    for (const [a, v, r, h, n] of [[1.7, 3.4, 1.6, 2, 72], [43.6, 2.5, 1.2, 1.8, 40]]) G.papyrus(flat(a, e * v), r, h, n);
  }
  band(both, SOIL, 43, 46.4, () => -5, () => 5, 0.02); G.hedge(flat(46, -5.8), flat(46, 5.8), 0.6, 0.4, ["planting #3f5c2c", "planting #56763a"]); wall(M, 43, -3.7, 43, 3.7, 0.28, -0.05, 0.16); wall(DARK, 0.1, -3.8, 0.1, 3.8, 0.25, -0.05, 0.08);

  // ---- water in three basins, and the platform
  for (const [a0, a1] of [[0, 14.9], [14.9, 27.8], [27.8, 43]]) band(both, WATER, a0, a1, (a) => -basin(a), basin, -0.03, 20);
  for (const a of [14.9, 27.8]) { wall(M, a, -5.1, a, 5.1, 0.4, -0.05, 0.1); }
  { const r = K.ccw(DECK.map((p) => flat(...p))), h = 0.2; for (const t of both) K.lid(t, DARK, r, L + h); r.forEach((p, i) => { const q = r[(i + 1) % r.length], a = [p[0], L + h, -p[1]], b = [q[0], L + h, -q[1]], c = [q[0], L - 0.02, -q[1]], d = [p[0], L - 0.02, -p[1]]; s.quad("stone #4d4b50", d, c, b, a); });
    for (let i = 0; i < 26; i++) for (let j = 0; j < 27; j++) { const a = 13.8 + i * 0.63, v = -8 + j * 0.6 + (i % 2) * 0.3, z = [[a, v], [a + 0.6, v], [a + 0.6, v + 0.57], [a, v + 0.57]]; if (hash(i, j + 9) > 0.45 && z.every((p) => K.holds(p, DECK))) top([s], ["stone #85838a", "stone #6a6870", "stone #918d8f"][floor(hash(j, i) * 3)], z, h + 0.012); } }
  const inWater = (a, v) => a > 0.4 && a < 42.7 && abs(v) < basin(a) - 0.25 && !K.holds([a, v], DECK) && ![14.9, 27.8].some((x) => abs(a - x) < 0.35);
  const pad = (a, v, r, tone, lift = 0, tilt = 0) => { const c = P(a, v, 0.005 + lift), w0 = hash(a, v) * 6.28, n = 7; for (let k = 0; k < n; k++) { const [x, y] = [k, k + 1].map((i) => { const w = w0 + 0.25 + (i / n) * 5.8; return add(c, [cos(w) * r, tilt * r * cos(w - w0), sin(w) * r]); }); leaf(tone, c, x, y, [0.2 * cos(w0), 1, 0.2 * sin(w0)]); } };
  const bloom = (a, v, h, tone) => { const c = P(a, v, h); for (let k = 0; k < 7; k++) { const w = k * 0.9, q = [-sin(w) * 0.05, 0, cos(w) * 0.05], e = add(c, [cos(w) * 0.13, 0.13, sin(w) * 0.13]); leaf(tone, add(c, q), add(c, q, -1), e, [cos(w), 0.8, sin(w)]); } };
  const LILY = ["planting #5f8a47", "planting #7ea04f", "planting #4b7546", "planting #96a552"], PLUM = ["planting #57474b", "planting #6b5a50", "planting #7e7a4a"];
  /** A patch of lilies: many leaves on the water, and for lotus, others standing over it. */
  const patch = (a0, v0, r, n, tones, { size = 0.27, tall = 0, flower } = {}) => { for (let k = 0; k < n; k++) { const w = k * 2.399, q = r * sqrt((k + 0.5) / n) * (0.85 + 0.3 * hash(k, a0)), a = a0 + cos(w) * q, v = v0 + sin(w) * q; if (!inWater(a, v)) continue; const h = tall * hash(k, 8); pad(a, v, size * (0.75 + 0.5 * hash(k, v0)), tones[k % tones.length], 0.004 * (k % 5) + h, tall ? 0.25 : 0.03); if (flower && k % 9 === 0) bloom(a, v, 0.08 + h, flower); } };
  patch(6.5, -1.2, 3.6, 150, LILY, { tall: 0.5, flower: "paint #d879a6" }); patch(12, -3, 2.6, 46, LILY); patch(9.6, 3, 1.5, 44, PLUM, { size: 0.32, tall: 0.25, flower: "paint #c0306f" }); patch(1.9, 0, 1.9, 44, [...PLUM, ...LILY], { flower: "paint #c8287a" }); patch(4.6, 1.8, 1.6, 26, LILY);
  patch(33.4, -2.2, 1.7, 60, LILY, { tall: 0.4 }); patch(36.6, -0.4, 1.4, 40, LILY); patch(36.4, 2.6, 1.7, 56, LILY, { tall: 0.35, flower: "paint #e0a0bd" }); patch(30.4, 1, 1.8, 62, LILY, { tall: 0.4 }); patch(29.4, 3.8, 1.3, 40, PLUM, { size: 0.3, tall: 0.2, flower: "paint #c0306f" }); patch(40.6, 0, 1.6, 36, LILY); patch(26.2, 3.8, 1.2, 26, LILY); patch(17.4, -3.4, 1, 18, LILY); patch(17.2, 4.4, 0.7, 14, LILY); patch(26.7, -2.2, 0.6, 12, LILY);
  // The giant water lilies, whose edges turn up.
  for (const [a0, v0, n, size] of [[22.2, -3.2, 8, 0.55], [20, 3.1, 7, 0.38]]) for (let k = 0; k < n; k++) { const w = k * 2.399, q = 1.45 * sqrt((k + 0.4) / n), a = a0 + cos(w) * q, v = v0 + sin(w) * q; if (!inWater(a, v)) continue; const c = P(a, v), m = k % 5 === 4 ? "planting #9c6f5c" : "planting #a3b04b"; for (let i = 0; i < 12; i++) { const at = (j, r, h) => add(c, [cos((j / 12) * 2 * PI) * r, h, sin((j / 12) * 2 * PI) * r]); leaf(m, at(i, 0, 0.01), at(i, size, 0.01), at(i + 1, size, 0.01)); G.leaf4("planting #7b8a3a", at(i, size, 0), at(i + 1, size, 0), at(i + 1, size * 1.04, 0.07), at(i, size * 1.04, 0.07), at(i, 1, 0.4).map((x, j) => x - c[j])); } }

  // ---- royal palms in two rows on each lawn, lamps and small shrubs
  for (const e of [-1, 1]) { for (let k = 0; k < 11; k++) { const a = -2.5 + k * 4.5, v = beds(a) + WALK + 3.5; if (abs(a - 28.5) > 2 || e > 0) if (abs(a - 15.5) > 1.6 || e < 0) G.royal(flat(a + hash(k, e) - 0.5, e * (v + 0.5 * hash(e, k))), 12.4 + 2.6 * hash(k, e + 5), k * 1.7 + e); if (k < 10 && k !== (e < 0 ? 6 : 3) && hash(k, e + 8) > 0.2) G.royal(flat(a + 2.3, e * (v + 3.9 + hash(k, 3))), 11.8 + 3 * hash(k, e + 6), k * 2.3 + e); } }
  for (const [a, v] of [[8.2, -13], [41, -12.4], [6, 13.2], [37, 12.8]]) { G.lamp(flat(a, v)); G.shrub(flat(a + 1.4, v + 0.4), 0.55, 1.7, ["planting #3f6a33", "planting #5a8543"], 18); }
  for (const [a, v] of [[-4, 14], [-4, -14], [2, -17], [48, 14], [50, -13]]) G.shrub(flat(a, v), 1.3, 2, ["planting #48692f", "planting #6d8c44"], 46);
  G.bench(flat(-7.6, 8.4), flat(10, 8.4)); G.marker(flat(24, -11.4)); G.marker(flat(12.8, 11.4));
  // People walk on the level part, on the platform, and on the lawns down to the ground.
  const line = (...q) => q.map(([a, v, h]) => [...flat(a, v), h]), z = (a, v) => Z(...flat(a, v)) + 0.03, floors = [{ width: 23, line: line([0, 0, L + 0.05], [49.6, 0, L + 0.05]) }, { width: 18, line: line([-9.6, 0, z(-9.6, 0)], [-4.5, 0, z(-4.5, 0)], [0, 0, L + 0.05]) }];
  for (const q of [[[28.6, -8], [26.8, -5.1], [23.2, 0]], [[23.2, 0], [17.3, -0.4]], [[17.3, -0.4], [15.7, 3], [15, 8]]]) floors.push({ width: 2.3, line: line(...q.map(([a, v]) => [a, v, L + 0.2])) });
  for (let a = 2.5; a < 50; a += 5) for (const e of [-1, 1]) floors.push({ width: 5.2, line: line(...[11.4, 14, 17, 20.5].map((v) => [a, e * v, z(a, e * v)])) });
  const low = [-9, 0, 10, 20, 30, 40, 50].flatMap((a) => [-21, 21].map((v) => flat(a, v))).reduce((b, p) => (K.ground(...p) < K.ground(...b) ? p : b));
  return { s, light, at: low, floors };
}

// ---------------------------------------------------------------- the promenade of palms at the south entrance
/** From the asphalt path, 114 m southwest to the gate. `t` runs along it and `w` to the northwest. */
const LANE = { from: [3785.2, 2597.2], d: [-0.5745, -0.8185] }, lane = (t, w) => [LANE.from[0] + LANE.d[0] * t + LANE.d[1] * w, LANE.from[1] + LANE.d[1] * t - LANE.d[0] * w];
export function promenade(K) {
  const G = garden(K), { s, light } = G, both = [s, light], SAND = "dull #c9ab80", EDGE = "stone #a59a8a", HALF = 4.2, END = 114, rect = (t0, t1, w0, w1) => K.ccw([[t0, w0], [t1, w0], [t1, w1], [t0, w1]].map((p) => lane(...p)));
  for (const t of both) K.pave(t, rect(2.9, END + 3.2, -HALF, HALF), SAND, 0.06);
  // Two drains across the start, where the sand meets the asphalt.
  K.pave(s, rect(2.2, 2.9, -HALF, HALF), "concrete #b7a995", 0.08); for (const e of [-1, 1]) for (let k = 0; k < 5; k++) K.pave(s, rect(2.32 + k * 0.1, 2.36 + k * 0.1, e * 1.6, e * 4), "dull #4a433c", 0.09);
  // The beds, open for a small path halfway along.
  for (const e of [-1, 1]) for (const [t0, t1] of [[2.6, 46.5], [50, END - 1]]) {
    for (const t of both) K.pave(t, rect(t0, t1, e * HALF, e * 11.5), "dull #5f4936", 0.05);
    for (let t = t0; t < t1 - 0.5; t += 1.5) { const h = 0.12 + 0.03 * hash(t, e); s.bar(hash(t, e + 2) > 0.5 ? EDGE : "stone #b8ad9c", G.up(lane(t + 0.03, e * (HALF + 0.12)), h - 0.04), G.up(lane(min(t1, t + 1.46), e * (HALF + 0.12)), h - 0.04), 0.24, 0.22); }
    light.bar(EDGE, G.up(lane(t0, e * (HALF + 0.1)), 0.08), G.up(lane(t1, e * (HALF + 0.1)), 0.08), 0.24, 0.2);
    G.mat(rect(t0 + 0.4, t1, e * (HALF + 0.35), e * (HALF + 1.15)), 0.24, ["planting #57434f", "planting #6d5464", "planting #473541"], 9);
    for (let t = t0 + 1; t < t1 - 0.6; t += 1.15) {
      const k = Math.round(t / 1.15), kind = floor(t / 7 + (e > 0 ? 2 : 0)) % 4, w = HALF + 1.7;
      if (kind === 0) for (const o of [0, 0.8]) G.tuft(lane(t, e * (w + o)), 1.05, 0.5, 14, ["planting #8f9a4a", "planting #6f8242", "planting #a7ab59"], 0.18);
      else if (kind === 1) G.ginger(lane(t, e * (w + 0.4 * hash(k, e))), 1.6, k); else if (kind === 2) G.shrub(lane(t, e * (w + 0.2)), 0.65, 1.2, ["planting #6b3a34", "planting #94503c"], 24); else G.tuft(lane(t, e * w), 0.8, 0.6, 18, ["planting #7f9a5a", "planting #9aae70"], 0.8);
      if (k % 2) G.ginger(lane(t + 0.4, e * (w + 1.6)), 2.2, k + 3); if (k % 3 === 0) G.shrub(lane(t, e * (w + 3.4 + hash(k, 2))), 1.3, 2.7, ["planting #456c33", "planting #64893f"], 46);
    }
    light.bar("dull #55773a", G.up(lane(t0 + 0.6, e * 8), 0.8), G.up(lane(t1, e * 8), 0.8), 6, 1.6);
  }
  // Tall fan palms close to the edge, and wide date palms between them.
  for (const e of [-1, 1]) for (let k = 0; k < 15; k++) { const t = 8 + k * 7.4 + 1.6 * (hash(k, e) - 0.5); if (t > END - 3) continue; if (abs(t - 48) > 2.4) G.fan(lane(t, e * (7.6 + 0.8 * hash(e, k))), 11.5 + 4.5 * hash(k, e + 4), k + e, 2 + 1.8 * hash(k, 7)); }
  for (const e of [-1, 1]) for (const [k, t] of [25.6, 41, 56, 71, 86, 101].entries()) G.date(lane(t + e * 0.8, e * 6.9), 4 + 1.2 * hash(k, e), k * 1.3 + e);
  // The gate: a wall and a rusty beam over the way in, and a fence of thin bars. Its two leaves stand open.
  const S = lane(END, 0), g = K.ground(...S), Q = (t, w, h) => { const [x, y] = lane(t, w); return [x, g + h, -y]; }, box = (t, m, t0, w0, t1, w1, h0, h1) => t.skin(m, [h0, h1].map((h) => [[t0, w0], [t1, w0], [t1, w1], [t0, w1]].map((p) => Q(...p, h))), { base: h0 > 0.2 }), WALL = "concrete #ab998e", BEAM = "metal #6d4a3b", BAR = "metal #4b4d4d";
  for (const t of both) { box(t, WALL, END, -5.4, END + 0.5, -2.8, -0.4, 3.3); box(t, WALL, END, 2.8, END + 0.5, 3.3, -0.4, 3.3); box(t, BEAM, END - 0.1, -5.6, END + 0.6, 5.2, 3.3, 3.65); }
  for (const [w0, w1] of [[-15, -5.4], [3.3, 15]]) { for (const h of [0.25, 2.35]) s.bar(BAR, Q(END + 0.25, w0, h), Q(END + 0.25, w1, h), 0.05); for (let w = w0; w <= w1; w += 0.16) s.bar(BAR, Q(END + 0.25, w, -0.3), Q(END + 0.25, w, 2.5), 0.025); for (let w = w0; w <= w1 + 0.1; w += 2.4) s.bar(BAR, Q(END + 0.25, w, -0.3), Q(END + 0.25, w, 2.6), 0.09); light.bar(BAR, Q(END + 0.25, w0, 1.1), Q(END + 0.25, w1, 1.1), 0.04, 0.5); }
  for (const e of [-1, 1]) { for (const h of [0.25, 2.3]) s.bar(BAR, Q(END - 0.1, e * 2.75, h), Q(END - 2.6, e * 2.95, h), 0.05); for (let k = 0; k <= 16; k++) s.bar(BAR, Q(END - 0.1 - k * 0.156, e * (2.75 + k * 0.0125), 0.12), Q(END - 0.1 - k * 0.156, e * (2.75 + k * 0.0125), 2.4), 0.025); }
  // Four silver palms at the entrance, benches, and big pots.
  for (const [k, [t, w]] of [[108, -9.6], [108, 9.6], [111.5, -13], [111.5, 13]].entries()) G.fan(lane(t, w), 5.4 + 0.5 * k, k, 0, { tones: ["dull #a3b3ab", "dull #8fa39b", "dull #b7c3b8"], r: 1.9, trunk: "dull #857c70", foot: 0.36 });
  for (const e of [-1, 1]) { G.lathe(s, "brick #9a5b43", lane(109, e * 3.5), [[0.28, 0.05], [0.45, 0.5], [0.4, 0.7]], 9); G.shrub(lane(109, e * 3.5), 0.55, 1.6, ["planting #456c33", "planting #6e9446"], 24); for (const t of [104.5, 62]) G.bench(lane(t, e * 3.4), lane(t, 0), "paint #4d4440", 2); }
  for (const [t, e] of [[8, 1], [30, -1], [66, 1], [90, -1]]) G.label(lane(t, e * 4.8), lane(t, 0)); G.marker(lane(14, 4.75));
  return { s, light, at: lane(END + 3, 0) };
}

// ---------------------------------------------------------------- the avenue of royal palms along the north side
const ROAD = [[3686.7, 2766], [3691.5, 2766.7], [3759.4, 2776.5], [3883.7, 2794.5], [4015.4, 2813.5], [4096.8, 2825.3], [4109.1, 2827.1]];
export function avenue(K) {
  const G = garden(K, (x, y) => K.ground(x, y) + 0.2), { s, light } = G, both = [s, light], CURB = "concrete #d5ccba", at = (o, t, v) => { const [a, b] = o, l = K.len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; return [a[0] + u[0] * t - u[1] * v, a[1] + u[1] * t + u[0] * v]; }, east = [ROAD[4], ROAD[5]], P = (t, v) => at(east, t, v), rect = (t0, t1, v0, v1) => K.ccw([[t0, v0], [t1, v0], [t1, v1], [t0, v1]].map((p) => P(...p)));
  for (let i = 0; i + 2 < ROAD.length; i++) { const o = [ROAD[i], ROAD[i + 1]], l = K.len(...o); for (const t of both) K.pave(t, K.ccw([[-0.02, -2.5], [l + 0.02, -2.5], [l + 0.02, 2.5], [-0.02, 2.5]].map((p) => at(o, ...p))), "concrete #6d6967", 0.27); // The map lays sidewalks along every road. The garden's road has none, so lawn covers them.
    if (i < 4) for (const e of [-1, 1]) { const end = i === 3 ? l - 2.6 : l; for (const t of both) K.pave(t, K.ccw([[0, 2.6], [end, 2.6], [end, 6.2], [0, 6.2]].map(([t, v]) => at(o, t, e * v))), LAWN, 0.3); const n = max(1, Math.round(end / 12)); for (let j = 0; j < n; j++) s.bar(CURB, G.up(at(o, (end * j) / n, e * 2.6), 0.03), G.up(at(o, (end * (j + 1)) / n, e * 2.6), 0.03), 0.16, 0.2); } }
  // Eight palms on each side, in lawns that open like a mouth at the crossing.
  const START = 1, STOP = 68; for (const t of both) K.pave(t, rect(-2.4, 7.2, -9.5, 9.5), "concrete #6d6967", 0.26);
  for (const e of [-1, 1]) {
    const mouth = many(7, (k) => { const w = (k / 6) * (PI / 2); return [START + 6 - 6 * sin(w), 2.68 + 6 - 6 * cos(w)]; }), ring = [...mouth, [START, 13], [STOP, 13], [STOP, 2.68]].map(([t, v]) => P(t, e * v)); for (const t of both) K.pave(t, K.ccw(ring), LAWN, 0.3);
    const edge = [[STOP, 2.6], ...mouth.map(([t, v]) => [t, v]), [START, 13]].map(([t, v]) => P(t, e * v)); for (let k = 0; k + 1 < edge.length; k++) { const n = max(1, Math.round(K.len(edge[k], edge[k + 1]) / 9)); for (let j = 0; j < n; j++) s.bar(CURB, G.up(K.lerp(edge[k], edge[k + 1], j / n), 0.03), G.up(K.lerp(edge[k], edge[k + 1], (j + 1) / n), 0.03), 0.16, 0.2); }
    for (let k = 0; k < 8; k++) { G.royal(P(5.5 + k * 8.4 + 0.6 * (hash(k, e) - 0.5), e * 4.5), 9.8 + 1.8 * hash(k, e + 2), k * 1.9 + e); }
    // Big shrubs with glossy leaves on bare soil behind the palms.
    for (const t of both) K.pave(t, rect(8, STOP - 2, e * 8.4, e * 13), SOIL, 0.33); for (let k = 0; k < 15; k++) G.shrub(P(9.6 + k * 4, e * (10.2 + 0.9 * hash(k, e))), 2.2, 3.3 + 1 * hash(e, k), ["planting #41632f", "planting #6d8c3f"], 110); light.bar("dull #4f7034", G.up(P(8, e * 10.4), 1.3), G.up(P(STOP - 2, e * 10.4), 1.3), 4.2, 2.6);
    // Black posts with a clear glass drum.
    for (const t of e < 0 ? [14, 52] : [33, 66]) { const p = P(t, e * 3.5), b = G.up(p); s.box("concrete #c3b9a6", b[0], b[2], 0.5, 0.5, b[1], b[1] + 0.14); G.lathe(s, IRON, p, [[0.07, 0.1], [0.055, 4.5], [0.16, 4.62], [0.17, 4.72]], 7); G.lathe(s, LAMP, p, [[0.13, 4.72], [0.15, 5.25]], 8, { base: true }); G.lathe(s, IRON, p, [[0.18, 5.25], [0.05, 5.36]], 8, { base: true }); light.bar(LAMP, G.up(p, 4.7), G.up(p, 5.25), 0.32); if (t === 14 || t === 33) for (const o of [-0.27, 0.27]) { const q = P(t + o, e * 3.5); G.lathe(s, "metal #35383a", q, [[0.17, 0.45], [0.19, 1.15], [0.12, 1.22]], 8, { base: true }); } }
  }
  // The entrance from the street: six-sided pavers beside the road, a clipped hedge along the bed of palms. The letters behind it are left out.
  const PAVER = "stone #b3a38b"; for (const t of both) { K.pave(t, rect(68, 94, 2.5, 9.5), PAVER, 0.28); K.pave(t, rect(68, 94, -4.4, -2.5), "concrete #75706c", 0.28); K.pave(t, rect(68, 92, -16, -4.4), "dull #5f4936", 0.29); }
  for (let i = 0; i < 40; i++) for (let j = 0; j < 12; j++) if (hash(i, j) > 0.5) { const c = [69.4 + i * 0.62, 2.9 + j * 0.54 + (i % 2) * 0.27]; K.pave(s, K.ccw(many(6, (k) => P(c[0] + 0.33 * cos((k * PI) / 3), c[1] + 0.29 * sin((k * PI) / 3)))), ["stone #a5957e", "stone #c0b199", "stone #9c8f7c"][(i * 5 + j) % 3], 0.3); }
  G.hedge(P(70, -4.9), P(88, -4.9), 0.9, 0.5, ["planting #41602f", "planting #5a7b40"], 16); light.bar("dull #4a6b34", G.up(P(70, -4.9), 0.25), G.up(P(88, -4.9), 0.25), 0.9, 0.5);
  for (const [k, t] of [72, 78.5, 84.5, 90].entries()) { G.fan(P(t, -8.6 - (k % 2) * 1.8), 6.4 + 1.4 * hash(k, 3), k, 0.8, { r: 1.7, trunk: "dull #a39a8c", foot: 0.34 }); } for (let k = 0; k < 13; k++) { G.ginger(P(70.6 + k * 1.55, -6.6 - 0.6 * hash(k, 1)), 1.8, k); G.shrub(P(70.6 + k * 1.55, -9.4 - 2 * hash(k, 2)), 1.1, 2.4, ["planting #3d6630", "planting #5c883c"], 40); }
  for (let k = 0; k < 4; k++) G.shrub(P(89.6 + (k % 2) * 1.2, -5.2 - floor(k / 2) * 1.2), 0.6, 0.8, ["planting #6d9038", "planting #8bab47"], 16);
  for (const t of [73, 82, 90]) G.bench(P(t, 9), P(t, 0));
  // People walk on the raised road and its lawns.
  const floors = ROAD.slice(0, 5).map((p, i) => { const q = ROAD[i + 1], n = Math.ceil(K.len(p, q) / 8), l = K.len(p, q), ends = i === 4 ? 94 / l : 1; return { width: i === 4 ? 18 : 12, line: many(n + 1, (k) => { const c = K.lerp(p, q, min(ends, k / n)); return [...c, K.ground(...c) + 0.28]; }) }; });
  return { s, light, at: ROAD[0], floors };
}

// ---------------------------------------------------------------- the paths, the two circles, the bamboos and the car park
/** Paths that the other models draw, by their first corner. */
const ELSEWHERE = [[3687, 2766], [3963, 2701], [3942, 2677], [3990, 2716], [3965, 2684]];
export function paths(K) {
  const campus = JSON.parse(readFileSync(new URL("./culiacan-campus.json", import.meta.url), "utf8")).jardin, { carPark } = K, back = ([x, y]) => [K.LAT + y / K.KY, K.LON + x / K.KX];
  const G = garden(K), { s, light, up } = G, both = [s, light], isAt = (p, q) => K.len(p, q) < 2, lines = campus.paths.map((l) => l.map(K.xy)), mid = (l) => [0, 1].map((i) => l.reduce((n, p) => n + p[i], 0) / l.length);
  const strip = (ts, a, b, half, m, h) => { for (const t of ts) K.pave(t, K.ccw(K.strip(a, b, half * 2)), m, h); }, disc = (ts, c, r, m, h, n = 28, wobble = 0) => { for (const t of ts) K.pave(t, many(t === light ? 12 : n, (i) => { const w = (i / (t === light ? 12 : n)) * 2 * PI, q = r * (1 + wobble * sin(w * 3 + r)); return [c[0] + cos(w) * q, c[1] + sin(w) * q]; }), m, h); };
  // ---- asphalt between edges of dry leaves
  const ways = lines.flatMap((l) => { const m = mid(l); if (m[0] > 4090 || m[0] < 3700 || ELSEWHERE.some((p) => isAt(p, l[0]))) return []; if (isAt(l[0], [3708, 2488])) return [l.slice(2)]; if (isAt(l[0], [4040, 2680]) && l.length === 7) return [l.slice(0, 5)]; return [l]; });
  for (const l of ways) { const ring = K.len(l[0], l.at(-1)) < 1, half = ring ? 2.6 : 2.1; for (let i = 0; i + 1 < l.length; i++) { strip(both, l[i], l[i + 1], half, ASPHALT, 0.09); if (!ring) strip([s], l[i], l[i + 1], half + 0.9, MULCH, 0.05); disc([s], l[i], half, ASPHALT, 0.09, 12); } }
  for (const l of campus.service.map((q) => q.map(K.xy))) { const m = mid(l); if (m[1] < 2820 && m[0] < 4090 && m[0] > 3700) for (let i = 0; i + 1 < l.length; i++) { strip(both, l[i], l[i + 1], 2.8, "concrete #6b6b6f", 0.06); disc([s], l[i], 2.8, "concrete #6b6b6f", 0.06, 12); } }
  for (const ring of Object.values(campus.parking)) { const lot = ring.map(K.xy), aisles = campus.service.map((l) => l.map(K.xy)).filter((l) => l.some((p) => K.holds(p, lot))), o = carPark({ lot: ring, ways: aisles.map((l) => ({ aisle: true, line: l.map(back) })), building: [[3700, 2900], [3701, 2900], [3701, 2901]].map(back) }, { cars: 0.28, trees: 12 }); for (const [t, from] of [[s, o.s], [light, o.light]]) for (const [m, p] of from.sets) for (let i = 0; i < p.length; i += 9) t.tri(m, p.slice(i, i + 3), p.slice(i + 3, i + 6), p.slice(i + 6, i + 9)); }

  // ---- beds, lamps, benches and labels along the paths. Which plants stand where is estimated.
  const busy = [[4018, 2812, 15], [3908, 2731, 14], [3881.5, 2578, 15], [4010, 2652, 30], [3965, 2692, 34], [3785, 2597, 7], [4006, 2618, 22]], road = ways.flatMap((l) => l.slice(1).map((q, i) => [l[i], q])), toWay = (p) => min(...road.map(([a, b]) => { const l = K.len(a, b) || 1, t = max(0, min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l ** 2)); return K.len(p, K.lerp(a, b, t)); })), free = (p, r = 2.9) => toWay(p) > r && !busy.some(([x, y, q]) => K.len(p, [x, y]) < q); let n = 0;
  for (const [a, b] of road) { const l = K.len(a, b), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let t = 3; t < l - 2; t += 2.1) for (const e of [-1, 1]) {
    const k = n++, kind = floor((a[0] + a[1] + t) / 11 + e) % 5, P = (o, d = 0) => [a[0] + u[0] * (t + d) - u[1] * o * e, a[1] + u[1] * (t + d) + u[0] * o * e], p = P(3.6); if (!free(p)) continue;
    if (kind === 0) { G.tuft(p, 0.95, 0.5, 11, ["planting #8f9a4a", "planting #6f8242"], 0.18); G.tuft(P(4.4, 1), 0.95, 0.5, 9, ["planting #8f9a4a", "planting #6f8242"], 0.18); } else if (kind === 1) G.ginger(P(3.9), 1.7, k, k % 3 ? undefined : "paint #c4483f"); else if (kind === 2) G.shrub(P(4.1), 0.8, 1.3, ["planting #66792c", "planting #7f9238"], 20); else if (kind === 3 && k % 2) G.shrub(P(4.8), 1.4, 2.3, ["planting #45682f", "planting #668a40"], 36, k % 4 === 1 ? "paint #c14a34" : undefined); else if (k % 5 === 0) G.agave(P(4.2), 0.8, k);
    if (k % 34 === 7) G.lamp(P(3)); if (k % 46 === 12) G.bench(P(3.3), a.map((v, i) => v + u[i] * t)); if (k % 13 === 5) G.label(P(2.8), a.map((v, i) => v + u[i] * t)); if (k % 40 === 20) G.marker(P(2.9));
  } }
  // The talipot palm that OpenStreetMap has beside the path, 15 m high, planted in 1987.
  G.fan([4014.4, 2672.4], 12.6, 3, 0, { r: 2.7, trunk: "dull #7d7468", foot: 0.52 });

  // ---- the northern circle: a strip of grass around pale ground, and one bare tree in an iron grate. The yellow shades over it are an artwork and are left out.
  { const C = [3908, 2731]; disc([s], C, 7.5, PALE, 0.11); disc(both, C, 7.05, LAWN, 0.13); disc([s], C, 6.1, "metal #4c4640", 0.145, 36); disc(both, C, 6.02, "dull #cfc3ae", 0.16, 36);
    const T = [C[0] + 2, C[1] - 1.7]; for (const [r, m, h] of [[0.95, IRON, 0.18], [0.7, "metal #55504a", 0.19], [0.5, "dull #5b4534", 0.2]]) disc([s], T, r, m, h, 16);
    const grow = (a, d, l, r, deep, seed) => { const b = add(a, d, l); G.stick(s, "dull #5d4d42", a, b, r, r * 0.72, deep > 3 ? 7 : deep > 1 ? 4 : 3); if (!deep) return; const m = deep > 3 ? 2 : 3; for (let k = 0; k < m; k++) { const w = seed + (k / m) * 6.28 + hash(seed, k), o = 0.42 + 0.22 * hash(k, seed); grow(b, one([d[0] + cos(w) * o, d[1] * 0.9 + 0.1, d[2] + sin(w) * o]), l * (0.68 + 0.18 * hash(seed, k + 4)), r * 0.62, deep - 1, seed * 1.7 + k + 1); } };
    grow(up(T), one([0.32, 1, 0.1]), 3.1, 0.24, 5, 1); light.bar("dull #5d4d42", up(T), up([T[0] + 1, T[1]], 5), 0.4); for (const w of [0.4, 2.2, 4.4]) { const p = [C[0] + cos(w) * 11.2, C[1] + sin(w) * 11.2]; if (toWay(p) > 1) G.bench(p, C, "paint #dcd6ca", 1.8); } }

  // ---- the southern circle: a wide parota over agaves
  { const C = [3881.5, 2578]; disc(both, C, 7.2, "dull #8d6c4d", 0.12, 30, 0.05); G.mat(many(20, (i) => [C[0] + 6.9 * cos((i / 20) * 2 * PI), C[1] + 6.9 * sin((i / 20) * 2 * PI)]), 0.18, ["planting #7f9440", "planting #93a24c"], 1.6);
    for (let k = 0; k < 11; k++) { const w = (k / 11) * 2 * PI + 0.3 * hash(k, 1), r = 5.2 + 1.1 * hash(k, 2); G.agave([C[0] + cos(w) * r, C[1] + sin(w) * r], 1.25 + 0.5 * hash(k, 3), k); }
    const b = up(C), BARK = "dull #5c4a3c"; G.lathe(s, BARK, C, [[0.95, -0.1], [0.62, 0.6], [0.55, 1.7], [0.7, 2.3]], 9); light.bar(BARK, b, up(C, 4), 1); for (let k = 0; k < 11; k++) { const w = k * 2.399, r = 4 + 5 * sqrt(k / 11), h = 8.6 - 0.04 * r * r, a = add(b, [cos(w) * 0.35, 1.9, sin(w) * 0.35]), m = add(b, [cos(w) * r * 0.45, h * 0.62, sin(w) * r * 0.45]), e = add(b, [cos(w) * r, h, sin(w) * r]); G.stick(s, BARK, a, m, 0.26, 0.16, 5); G.stick(s, BARK, m, e, 0.16, 0.05, 4); for (const o of [-0.5, 0.5]) G.stick(s, BARK, m, add(b, [cos(w + o) * r * 0.85, h + 0.2, sin(w + o) * r * 0.85]), 0.1, 0.03, 3); }
    const LEAVES = ["planting #5a7a35", "planting #6b893d", "planting #4a692d"]; for (let k = 0; k < 64; k++) { const w = k * 2.399, t = sqrt((k + 0.5) / 64), r = 11.4 * t, c = add(b, [cos(w) * r, 10.4 - 4.6 * t ** 2.4 + 0.5 * (hash(k, 1) - 0.5), sin(w) * r]), q = 1.55 - 0.3 * t, N = 6, face = (p) => [(p[0] - b[0]) * 0.08 + (p[0] - c[0]) * 0.4, 1, (p[2] - b[2]) * 0.08 + (p[2] - c[2]) * 0.4], rim = many(N, (i) => { const z = (i / N) * 2 * PI + k; return add(c, [cos(z) * q * (0.8 + 0.4 * hash(k, i)), -0.35 - 0.3 * hash(i, k), sin(z) * q * (0.8 + 0.4 * hash(k, i))]); }), peak = add(c, [0, 0.55, 0]); for (let i = 0; i < N; i++) { const j = (i + 1) % N; leafy(rim[i], rim[j], peak, LEAVES[k % 3]); } for (let i = 0; i < 24; i++) { const z = hash(k, i) * 6.28, y = q * sqrt(hash(i, k)) * 1.1, p = add(c, [cos(z) * y, 0.45 - 0.7 * (y / q) ** 2, sin(z) * y]), l = 0.42; leafy(add(p, [cos(z * 3) * l, 0, sin(z * 3) * l]), add(p, [cos(z * 3 + 2) * l, 0.12, sin(z * 3 + 2) * l]), add(p, [cos(z * 3 + 4) * l, 0.03, sin(z * 3 + 4) * l]), LEAVES[(i + k) % 3]); } function leafy(x, y, z2, m, f) { G.leaf(m, x, y, z2, f ?? face(x)); } }
    light.skin("dull #6c8c3d", [[9, 5.6], [11.6, 6], [8, 9.4], [3, 10.8]].map(([r, h]) => K.round(r, b[1] + h, 9, b[0], b[2])), { base: true });
    // The low dry wall on the far side of the ring.
    for (let k = 0; k < 14; k++) { const w = 0.35 + k * 0.075, [p, q] = [w, w + 0.072].map((x) => [C[0] + cos(x) * 13.4, C[1] + sin(x) * 13.4]); if (toWay(p) > 1.6) for (let j = 0; j < 3; j++) s.bar(["stone #8f7a66", "stone #a08a74", "stone #7d6a5a"][(k + j) % 3], up(p, 0.1 + j * 0.17), up(q, 0.1 + j * 0.17), 0.42 - 0.03 * j, 0.15); } }

  // ---- the lawn where the mound with the white disc stands. It is an artwork, so only the pale walk around it is drawn.
  { const C = [3797, 2614]; disc(both, C, 13.4, PALE, 0.07, 40); disc(both, C, 11.6, LAWN, 0.09, 40); strip(both, [3790, 2603], [3786, 2598], 1.2, PALE, 0.07); }

  return { s, light, at: [3878.6, 2566.1] };
}

// ---------------------------------------------------------------- the bamboos, the red gate, and the pond among them
export function bamboos(K) {
  const G = garden(K), { s, light, up } = G, both = [s, light], strip = (ts, a, b, half, m, h) => { for (const t of ts) K.pave(t, K.ccw(K.strip(a, b, half * 2)), m, h); }, disc = (ts, c, r, m, h, n = 28, wobble = 0) => { for (const t of ts) K.pave(t, many(n, (i) => { const w = (i / n) * 2 * PI, q = r * (1 + wobble * sin(w * 3 + r)); return [c[0] + cos(w) * q, c[1] + sin(w) * q]; }), m, h); };
  // ---- the bamboos: dry leaves on the ground, tall clumps on both sides, and the red gate of the bonsai yard
  const walk = [[4027, 2669.5], [3998, 2663.1], [3973, 2661]], D = K.len(walk[0], walk[1]), U = [(walk[1][0] - walk[0][0]) / D, (walk[1][1] - walk[0][1]) / D], V = [-U[1], U[0]], Y = (t, v) => [walk[0][0] + U[0] * t + V[0] * v, walk[0][1] + U[1] * t + V[1] * v];
  for (const t of both) { K.pave(t, K.ccw([[-5, 2.1], [40, 2.1], [40, 18], [-5, 18]].map((p) => Y(...p))), MULCH, 0.05); K.pave(t, K.ccw([[-5, -2.1], [34, -2.1], [34, -9], [-5, -9]].map((p) => Y(...p))), MULCH, 0.05); }
  const GATE = 17; for (const [k, [t, v, h]] of [[-2, 4.6, 11], [5.4, 5.4, 12], [11.4, 4.9, 12.5], [22.6, 4.9, 12.5], [29, 5.6, 11.5], [36, 4.8, 11], [0, -5, 11], [7.5, -5.4, 12.5], [24.5, -4.9, 12], [32, -5.6, 11]].entries()) G.bamboo(Y(t, v), h, k * 1.3, { culms: 20, r: 1.05 });
  { const X = (o, v, h = 0) => up(Y(GATE + o, v), h), RED = "paint #a83229", BEAM = "dull #332d2a", CANE = "dull #b08d5b", CANE2 = "dull #94743f", floorAt = up(Y(GATE, 6))[1], F = (o, v, h) => { const [x, y] = Y(GATE + o, v); return [x, floorAt + h, -y]; };
    // Flat stones of odd shapes from the asphalt to the yard.
    for (const t of both) K.pave(t, K.ccw([[-2.6, 2.1], [2.8, 2.1], [2.2, 6.6], [-2, 6.6]].map(([o, v]) => Y(GATE + o, v))), "stone #8f7f76", 0.07); for (let k = 0; k < 30; k++) { const o = -1.9 + (k % 5) * 0.95 + 0.25 * hash(k, 1), v = 2.6 + floor(k / 5) * 0.7 + 0.2 * hash(k, 2), z = hash(k, 3) * 6; K.pave(s, K.ccw(many(6, (i) => { const w = z + (i / 6) * 2 * PI, r = 0.3 + 0.16 * hash(k, i + 5); return Y(GATE + o + cos(w) * r * 1.2, v + sin(w) * r); })), ["stone #cbb5a4", "stone #bda595", "stone #d5c3b2"][k % 3], 0.09); }
    // The gate: two leaning posts under one beam with slanted ends.
    for (const e of [-1, 1]) for (const t of both) { if (t === light) t.bar(RED, X(e * 1.7, 3), X(e * 1.25, 3, 3.45), 0.26); else { G.stick(s, RED, X(e * 1.7, 3, -0.1), X(e * 1.25, 3, 3.05), 0.15, 0.13, 8); G.stick(s, RED, X(e * 1.25, 3, 3.05), X(e * 1.22, 3, 3.4), 0.1, 0.1, 6); } } for (const t of both) t.bar(RED, X(-2.2, 3, 3.52), X(2.2, 3, 3.52), 0.22, 0.24); for (const e of [-1, 1]) s.bar(RED, X(e * 2.2, 3, 3.54), X(e * 2.36, 3, 3.6), 0.2, 0.18);
    for (const [o, v, r] of [[-2.7, 2.9, 0.5], [2.5, 3.5, 0.55], [2.9, 4.4, 0.4], [-2.3, 4.6, 0.4], [-3.4, 4, 0.45], [3.6, 3, 0.35]]) G.rock(Y(GATE + o, v), r, 0.42);
    // The bamboo fence: a dark beam on posts, rolled cane above and wire below, with cane down to the ground at its ends.
    const panel = (a, b, h0, h1) => { const l = hypot(b[0] - a[0], b[1] - a[1]), m = floor(l / 0.11); s.quad(CANE2, F(...a, h0), F(...b, h0), F(...b, h1), F(...a, h1)); for (let k = 0; k < m; k++) { const c = K.lerp(a, b, (k + 0.5) / m); G.stick(s, k % 3 ? CANE : "dull #c4a26c", F(...c, h0), F(...c, h1 - 0.04 * hash(k, 1)), 0.05, 0.05, 3); } light.quad(CANE, F(...a, h0), F(...b, h0), F(...b, h1), F(...a, h1)); };
    const post = (o, v) => s.bar(BEAM, F(o, v, -0.4), F(o, v, 2.4), 0.16), W = 8.4, B = 15.5, VF = 6.8; for (const [a, b] of [[[-W, VF], [W, VF]], [[W, VF], [W, B]], [[W, B], [-W, B]], [[-W, B], [-W, VF]]]) for (const t of both) t.bar(BEAM, F(...a, 2.45), F(...b, 2.45), 0.24, 0.22);
    for (const o of [-W, -5.5, -2.7, -0.9, 0.9, 2.7, 5.5, W]) post(o, VF); for (const o of [-W, -4.2, 0, 4.2, W]) post(o, B); for (const e of [-1, 1]) post(e * W, 11); panel([-2.7, VF], [2.7, VF], 1.6, 2.3); for (const e of [-1, 1]) { panel([e * 2.7, VF], [e * W, VF], -0.2, 2.3); panel([e * W, VF], [e * W, B], -0.5, 2.3); } panel([-W, B], [W, B], -0.8, 2.3);
    const wire = "metal #6d6862"; for (let k = 0; k <= 18; k++) if (abs(k - 9) > 2.5) G.stick(s, wire, F(-2.7 + k * 0.3, VF, 0.05), F(-2.7 + k * 0.3, VF, 1.6), 0.012, 0.012, 3); for (let k = 0; k < 6; k++) for (const e of [-1, 1]) G.stick(s, wire, F(e * 0.9, VF, 0.1 + k * 0.28), F(e * 2.7, VF, 0.1 + k * 0.28), 0.012, 0.012, 3);
    // Bonsai trees in pots on dark posts, in three rows.
    for (const t of both) K.pave(t, K.ccw([[-W, VF], [W, VF], [W, B], [-W, B]].map(([o, v]) => Y(GATE + o, v))), "dull #a4998a", 0.08); for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) { const o = -6.4 + k * 1.6 + (r % 2) * 0.5, v = 9.4 + r * 2, h = 0.5 + 0.32 * r + 0.15 * hash(k, r); s.bar(BEAM, X(o, v, 0), X(o, v, h), 0.2); s.bar(["dull #4b5a63", "brick #7e4a3b", "dull #3d3b3a"][(k + r) % 3], X(o - 0.24, v, h + 0.09), X(o + 0.24, v, h + 0.09), 0.34, 0.17); G.stick(s, "dull #6b5140", X(o, v, h + 0.15), X(o + 0.12, v, h + 0.6), 0.05, 0.025, 4); for (const [a, y, q] of [[0.2, 0.62, 0.32], [-0.16, 0.44, 0.25]]) { const c = X(o + a, v, h + y); for (let i = 0; i < 6; i++) { const z = (i / 6) * 6.28, z2 = z + 1.05; G.leaf(["planting #6d933e", "planting #86a84a"][(k + i) % 2], add(c, [cos(z) * q, -0.05, sin(z) * q]), add(c, [cos(z2) * q, -0.05, sin(z2) * q]), add(c, [0, 0.13, 0]), [cos(z) * 0.5, 1, sin(z) * 0.5]); } } } }
  for (const t of [-3, 5, 12, 23, 31]) { G.label(Y(t, 2.6), Y(t, 0)); G.label(Y(t + 3, -2.6), Y(t + 3, 0)); } G.marker(Y(12.6, 2.9));

  // ---- the pond among the bamboos, with its platform, the spout in the slope and the short canal below it. No map has it, so its spot is estimated.
  const floors = []; { const C = [4006, 2615.5], RIM = many(26, (i) => { const w = (i / 26) * 2 * PI, r = 1 + 0.07 * sin(3 * w + 1) + 0.05 * sin(5 * w); return [C[0] + 12.4 * cos(w) * r, C[1] + 7 * sin(w) * r]; }), L = max(...RIM.map((p) => K.ground(...p)), K.ground(...C)) + 0.05, W = (p, h = 0) => [p[0], L + h, -p[1]], grown = (k) => RIM.map((p) => { const l = K.len(C, p); return K.lerp(C, p, (l + k) / l); }), bank = grown(3.4), lip = grown(0.5);
    for (const t of both) { K.lid(t, "paint #3f4a34", K.ccw(RIM), L + 0.02); }
    RIM.forEach((p, i) => { const j = (i + 1) % RIM.length, q = [lip[i], lip[j], bank[j], bank[i]], h = (z) => [z[0], K.ground(...z) + 0.05, -z[1]]; for (const t of both) { t.quad("stone #6e675c", W(p), W(RIM[j]), W(lip[j], 0.12), W(lip[i], 0.12)); t.quad(LAWN, W(lip[i], 0.12), W(lip[j], 0.12), h(q[2]), h(q[3])); } });
    // The platform: concrete with one corner cut, over the water, and gravel with clipped balls behind it.
    const deck = [[3994.2, 2614.4], [4001.5, 2613.2], [4004, 2615.6], [4003.2, 2620.8], [3993, 2622.4]], r = K.ccw(deck); for (const t of both) { K.lid(t, "concrete #a89a89", r, L + 0.34); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; t.quad("concrete #8a7d6e", W(p, -0.3), W(q, -0.3), W(q, 0.34), W(p, 0.34)); }); }
    for (const [x, y, q] of [[4004.6, 2622.6, 0.42], [4005.9, 2623.2, 0.36], [3992, 2623.6, 0.4], [3990.8, 2622.8, 0.36]]) G.shrub([x, y], q, q * 1.9, ["planting #8a9a3c", "planting #a4b24c"], 16); disc([s], [3998, 2625], 3.2, "stone #b7a998", 0.07, 16, 0.1);
    for (let k = 0; k < 40; k++) { const w = 0.25 + (k / 40) * 5.9, i = floor(((w / (2 * PI)) % 1) * 26), p = K.lerp(lip[i], lip[(i + 1) % 26], hash(k, 1)); if (K.holds(p, deck.map((q) => K.lerp(C, q, 1.2)))) continue; const top = L - K.ground(...p); if (abs(top) < 1.2) for (const o of [0, 0.5]) { const q = [p[0] + 0.5 * cos(w) + o, p[1] + 0.4 * sin(w) + o * 0.3], base = K.ground(...q), a = max(0, L + 0.1 - base); for (let z = 0; z < 11; z++) { const c = z * 2.4 + k, b = [q[0] + cos(c) * 0.3, base + a, -q[1] + sin(c) * 0.3], e = add(b, [cos(c) * 0.6, 0.75 + 0.3 * hash(z, k), sin(c) * 0.6]), n2 = [-sin(c) * 0.05, 0, cos(c) * 0.05]; G.leaf(["planting #6a8a3c", "planting #86a04c", "planting #557636"][z % 3], add(b, n2), add(b, n2, -1), e, [cos(c) * 0.5, 0.9, sin(c) * 0.5]); } } }
    // People walk over the bank and the platform, and not down into the ground under them.
    const g = (p) => K.ground(...p) + 0.06; floors.push({ width: 11, line: [[C[0] - 10.5, C[1], L + 0.03], [C[0] + 10.5, C[1], L + 0.03]] }, { width: 8.6, line: [[3993.6, 2618.4, L + 0.35], [4003.4, 2617.6, L + 0.35]] });
    RIM.forEach((_, i) => { const m = (l) => K.lerp(l[i], l[(i + 1) % RIM.length], 0.5), a = K.lerp(C, m(RIM), 0.8), b = m(lip), c = m(bank); floors.push({ width: 3.4, line: [[...a, L + 0.03], [...b, L + 0.12], [...c, g(c)]] }); });
    // The canal and the spout.
    const A = [4010.4, 2621.6], E = [4011.4, 2629.4], l = K.len(A, E), d = [(E[0] - A[0]) / l, (E[1] - A[1]) / l], q = [-d[1], d[0]], N = (t, v) => [A[0] + d[0] * t + q[0] * v, A[1] + d[1] * t + q[1] * v], yOf = (t) => max(L, K.ground(...N(t, 0)) + 0.08), Q = (t, v, h) => { const p = N(t, v); return [p[0], yOf(t) + h, -p[1]]; };
    for (let k = 0; k < 4; k++) { const [t0, t1] = [k, k + 1].map((i) => (l * i) / 4); for (const t of both) t.quad(WATER, Q(t0, 1, 0.02), Q(t0, -1, 0.02), Q(t1, -1, 0.02), Q(t1, 1, 0.02)); for (const e of [-1, 1]) s.bar("concrete #7a7264", Q(t0, e * 1.12, 0.06), Q(t1, e * 1.12, 0.06), 0.18, 0.26); }
    const wall = (t0, v0, t1, v1, h1) => s.skin("concrete #8b8570", [-0.4, h1].map((h) => [[t0, v0], [t0, v1], [t1, v1], [t1, v0]].map(([t, v]) => { const p = N(t, v); return [p[0], yOf(l) + h, -p[1]]; }))); wall(l, -1.35, l + 1.7, -1.1, 1.35); wall(l, 1.1, l + 1.7, 1.35, 1.35); wall(l + 0.5, -1.1, l + 1.7, 1.1, 1.12); for (let k = 0; k < 7; k++) { const v = -0.85 + k * 0.243, y = yOf(l), at = (t, h) => { const p = N(t, v), z = N(t, v + 0.243); return [[p[0], y + h, -p[1]], [z[0], y + h, -z[1]]]; }, a = at(l + 0.52, 1.14), b = at(l + 0.3, 1.02), c = at(l + 0.18, 0.02), m = k % 2 ? "paint #b9cdbd" : "paint #d3dfd2"; s.quad(m, a[0], a[1], b[1], b[0]); s.quad(m, b[0], b[1], c[1], c[0]); }
    for (const [k, [x, y, h, o]] of [[3997, 2629.4, 6.4, { culms: 24, r: 1.3, spread: 3.2, leaves: 26 }], [4006, 2631.6, 9.5, { culms: 24, r: 1.5, spread: 4 }], [3987.6, 2626.4, 11, {}], [4020, 2628.4, 9, { spread: 3.4 }], [4026, 2618, 10, {}], [4024.4, 2609.6, 8.5, { cane: ["dull #8a5f45", "dull #a3714e", "dull #6d5038"] }], [3984.4, 2613, 10, { cane: ["dull #8a5f45", "dull #a3714e", "dull #6d5038"] }]].entries()) G.bamboo([x, y], h, k * 2.1 + 4, { leaves: 21, tones: ["planting #72872f", "planting #829439", "planting #5d772e"], ...o });
    G.bench([4021.6, 2614.6], C); G.bench([4012, 2605.6], C); for (let k = 0; k < 7; k++) G.ginger([3997 + k * 2.6, 2606.4 - 0.8 * hash(k, 2)], 1.9, k); G.marker([4014.6, 2627]); G.marker([3993, 2606]);
    // A path of packed earth from the asphalt around the pond.
    for (const [a, b] of [[[4035, 2630], [4024, 2623]], [[4024, 2623], [4021.6, 2611]], [[4021.6, 2611], [4010, 2604.4]], [[4010, 2604.4], [3996, 2603.6]], [[3996, 2603.6], [3978, 2588]]]) strip(both, a, b, 1, "dull #b08e69", 0.07); }
  return { s, light, at: [3978.7, 2587.2], floors };
}
