// The zoo beside Parque Constitución in Culiacán.
// The outline of the grounds and the western path are from OpenStreetMap (ODbL). The rest is placed from three open photos, by fitting a camera to each:
// - https://www.sinaloa360.com/parque-las-riberas-de-culiacan/ and https://www.sinaloa360.com/rio-tamazula/ (Miguel Angel Victoria / Sinaloa 360, CC BY 4.0): roofs, basin, clearings, cages, palms and the aviary from the air
// - https://commons.wikimedia.org/wiki/File:Culiacan_bridge2019.jpg (Carlos Valenzuela, CC BY-SA 4.0): the aviary's pipes, net and thin rail from the footbridge
// Heights of roofs are from Open Buildings 2.5D (CC BY 4.0). Three small roofs in the southwest stand where Overture Maps has them, because the photo is less exact there.
// Seen in a photo: the entrance hall, the cream block, the red roof and its patio, the ribbed roof, the basin, the orange roof, the twin roofs, the pit, the cages, the pond's channel.
// Estimated: what is under the roofs, the way from the entrance to the mapped path, every yard's edge but the pit's, and the fence on the west side.
// Animals, people, murals, sculptures and lettering are left out. Keep them so. No open source says where the seal show, the reptile house, the petting zoo, the botanical garden or the kiosks are, so none is marked.
// All points are meters east and north of the map's center. `culiacan.mjs` hands over its drawing tools as K.
import { tools } from "./culiacan-constitucion.mjs";

const { PI, cos, sin, min, max, hypot, abs, floor, sqrt } = Math, TAU = 2 * PI;
const CREAM = "paint #e9dec8", CREAM_EDGE = "paint #f1e9d9", SEAM = "paint #d3c6ad", RUST = "paint #a9614f", RAIL = "metal #7d9078", NET = "metal #4a4e43", POST = "metal #747b7c", BARS = "metal #5b6160", PAVE = "concrete #b3a797", PALE = "concrete #cfc5b4", DARK_PAVE = "concrete #9d9182", EARTH = "dull #a98d69", WATER = "paint #6fa9ab", BLUE = "paint #7f9fb4", TILE = "paint #d5743f", BRICK = "brick #b9714f", WALL = "concrete #cdc0aa", ROCK = ["stone #a2978a", "stone #94897c", "stone #b0a596"], LED = "lamp #fff1d0", LEAF = ["planting #55793a", "planting #668a3f", "planting #759647", "planting #4a6c33"];
const hash = (a, b = 0) => { const v = sin(a * 127.1 + b * 311.7 + 17.3) * 43758.5453; return v - floor(v); };
const box4 = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const plus = (a, b, k = 1) => a.map((v, i) => v + b[i] * k), unit = (a) => { const l = hypot(...a) || 1; return a.map((v) => v / l); };

const ZOO = [[4088.6, 1794], [4082.8, 1604.7], [3962.5, 1602.4], [3965, 1502.3], [3930.2, 1503.4], [3885.8, 1504.7], [3858, 1629.1], [3862.2, 1636.1]];
/** The walks. Only the first is on the map. The clearings that the photo shows lie on the others. */
const WALKS = {
  west: [[3964, 1554], [3954, 1558.1], [3948.7, 1587.1], [3929, 1591.7], [3913.9, 1583.8], [3927.7, 1576.6], [3929, 1560.8], [3920.4, 1552.2], [3904.6, 1575.9], [3888.8, 1571.3], [3898.7, 1547.6], [3954, 1558.1]],
  main: [[4056, 1738], [4045.5, 1727], [4045.5, 1716], [4052, 1703.5], [4055.5, 1692], [4056.5, 1683], [4049, 1685], [4040, 1684.5], [4033, 1681], [4030.5, 1675], [4031, 1667], [4028.5, 1657], [4026.5, 1645], [4026.5, 1638], [4018, 1636], [4004, 1639], [3992, 1637], [3980, 1635.5], [3973.5, 1628], [3967, 1614], [3958, 1602], [3951, 1594], [3948.7, 1587.1]],
  basin: [[4026.5, 1638], [4033, 1630], [4041, 1626.8], [4053, 1625], [4062, 1626.5], [4068, 1631], [4070, 1642], [4069.5, 1656], [4067, 1665.5], [4062, 1673], [4056.5, 1683]],
  pond: [[4033, 1681], [4024, 1692.5], [4013, 1695], [4003.5, 1693], [4000.5, 1684], [3995.5, 1675.5], [3994.5, 1663], [3995.5, 1649], [3992, 1637]],
  aviary: [[4045.5, 1722.5], [4035.2, 1726.6]],
  cages: [[4049, 1685], [4049.8, 1676], [4050, 1663.5], [4056, 1660.4], [4068.4, 1660.4]],
};
/** Fan palms that stand out in the photo, by their crowns. */
const PALMS = [[4079.4, 1644.9], [4081.6, 1653.5], [4075.7, 1655.1], [4079.9, 1657.1], [4074.8, 1657.9], [4076, 1662.6], [4074.2, 1665], [4082.5, 1656.7], [4079.4, 1664.8], [4064.5, 1665.3], [4063.6, 1650.2], [4058, 1666.9], [4057.9, 1671.3], [4035.5, 1693.2], [4039.7, 1694.8], [4046.2, 1696.2], [4048.5, 1701.3], [4046.6, 1702.9], [4042.7, 1707.6], [4042.2, 1711.6], [4059.8, 1687.7], [4027.6, 1702.6], [4022.6, 1702], [4038.6, 1731.5], [4034.3, 1734.8], [4035.2, 1739.6], [4018.1, 1687.3], [4007, 1688.9], [4006.1, 1700.1], [3998.4, 1711.4], [4055.7, 1630.9], [4045.6, 1614.7], [4053.6, 1615.4], [4038.6, 1618.9], [4031, 1629.5], [3989, 1645], [3971.2, 1605.4], [3973, 1621.5], [3966.8, 1625], [3947.5, 1616.9], [3952.6, 1622.6], [3948.8, 1646.2], [3942.2, 1655.5], [3936.2, 1608.7], [3959.8, 1572.5]];

/** Things that grow. Leaves carry their own directions, so a crown looks soft. */
function plants(T) {
  const { s, up3, round } = T; s.normals = new Map();
  const leaf = (m, a, b, c, face) => { const u = plus(b, a, -1), w = plus(c, a, -1), n = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], f = unit(face); s.tri(m, a, ...(n[0] * f[0] + n[1] * f[1] + n[2] * f[2] >= 0 ? [b, c] : [c, b])); if (!s.normals.has(m)) s.normals.set(m, []); s.normals.get(m).push(...f, ...f, ...f); };
  const stick = (m, a, b, r0, r1 = r0, n = 4) => { const d = unit(plus(b, a, -1)), e = unit(abs(d[1]) > 0.9 ? [d[1], -d[0], 0] : [-d[2], 0, d[0]]), f = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]], at = (p, r) => Array.from({ length: n }, (_, k) => { const w = (k / n) * TAU; return p.map((v, i) => v + (e[i] * cos(w) + f[i] * sin(w)) * r); }), A = at(a, r0), B = at(b, r1); for (let k = 0; k < n; k++) { const j = (k + 1) % n; s.quad(m, A[k], A[j], B[j], B[k]); } };
  /** Leaves scattered over a ball, turned outward. */
  const clump = (c, r, n, seed, size = 0.75) => { for (let k = 0; k < n; k++) { const y = 1 - (1.75 * (k + 0.5)) / n, q = sqrt(max(0, 1 - y * y)), w = k * 2.399 + seed, d = [cos(w) * q, y * 0.72, sin(w) * q], o = plus(c, d, r * (0.72 + 0.34 * hash(seed, k))), a = [-sin(w), 0.3 * (hash(k, seed) - 0.5), cos(w)], b = unit([d[0] * 0.4 + 0.2, 0.75 - y, d[2] * 0.4]), l = size * (0.75 + 0.6 * hash(k + 3, seed)); leaf(LEAF[floor(hash(seed + k, 5) * 4)], plus(plus(o, a, -l * 0.6), b, -l * 0.25), plus(plus(o, a, l * 0.6), b, -l * 0.2), plus(o, b, l), plus(d, [0, 0.55, 0])); } };
  return {
    /** A fan palm with its beard of dead leaves, as tall as those behind the aviary's net. */
    palm(p, high, seed, r = 1.75) {
      const b = up3(p), c = [b[0], b[1] + high, b[2]], ring = (q, h) => round(q, b[1] + h, 6, b[0], b[2]); s.skin("dull #a08a72", [ring(0.42, -0.2), ring(0.3, 0.7), ring(0.21, high)], { cap: false });
      for (let k = 0; k < 14; k++) { const w = (k / 14) * TAU + seed, w2 = w + 0.5, h0 = high - 2.3 * (0.7 + 0.5 * hash(seed, k)), q = 0.75 + 0.35 * hash(k, seed); leaf(k % 2 ? "dull #c09a62" : "dull #a37d4e", [c[0] + cos(w) * 0.32, c[1] - 0.3, c[2] + sin(w) * 0.32], [c[0] + cos(w2) * 0.32, c[1] - 0.3, c[2] + sin(w2) * 0.32], [c[0] + cos(w + 0.2) * q, b[1] + h0, c[2] + sin(w + 0.2) * q], [cos(w), 0.5, sin(w)]); }
      for (let k = 0; k < 17; k++) {
        const t = k / 16, w = k * 2.399 + seed, el = 1.25 - 1.95 * t, d = [cos(w) * cos(el), sin(el), sin(w) * cos(el)], q = [-sin(w), 0, cos(w)], n = [-cos(w) * sin(el), cos(el), -sin(w) * sin(el)], h = plus(c, d, r * 0.62), tone = t > 0.75 ? "dull #b08f42" : t > 0.6 ? "dull #97933d" : ["dull #778a36", "dull #87963c", "dull #667b30"][k % 3]; leaf("dull #8f9148", c, plus(h, q, 0.05), plus(h, q, -0.05), n);
        const tip = (z, l) => plus(plus(plus(h, d, cos(z) * l), q, sin(z) * l), [0, -1, 0], 0.3 * l * (0.5 + abs(z))); for (let j = 0; j < 6; j++) { const z = -1.5 + j * 0.5; leaf(tone, h, tip(z, r * 0.82), tip(z + 0.44, r * (0.9 + 0.2 * hash(k, j))), plus(n, [0, 0.8, 0])); }
      }
    },
    /** A spreading tree with several stems. */
    tree(p, high, r, seed) {
      const b = up3(p, -0.2), fork = plus(b, [0.2, high * 0.4, 0.1]); stick("dull #8b7a68", b, fork, 0.034 * high, 0.024 * high, 6);
      for (let k = 0; k < 15; k++) { const w = k * 2.399 + seed, q = r * sqrt((k + 0.4) / 15) * 0.86, c = [b[0] + cos(w) * q, b[1] + high * (0.93 - 0.3 * (q / r) ** 2) + 0.5 * hash(seed, k), b[2] + sin(w) * q]; if (k % 2 === 0) stick("dull #8b7a68", fork, plus(c, [0, -0.5, 0]), 0.13, 0.04, 3); clump(c, r * 0.37, 27, seed + k, 0.95); }
    },
    shrub(p, r, h, seed) { const c = up3(p, h * 0.45); for (let k = 0; k < 3; k++) { const w = seed + k * 2.1; clump(plus(c, [cos(w) * r * 0.45, 0.12 * k, sin(w) * r * 0.45]), r * 0.66, 17, seed + k, 0.35); } },
    /** Upright blades beside water. */
    reeds(p, h, seed) { for (let k = 0; k < 9; k++) { const w = k * 2.4 + seed, a = up3([p[0] + cos(w) * 0.32 * hash(k, seed), p[1] + sin(w) * 0.32]), H = h * (0.7 + 0.5 * hash(k, seed + 1)); leaf(LEAF[k % 4], plus(a, [sin(w) * 0.05, 0, cos(w) * 0.05]), plus(a, [-sin(w) * 0.05, 0, -cos(w) * 0.05]), plus(a, [cos(w) * 0.3 * H, H, -sin(w) * 0.3 * H]), [cos(w) * 0.5, 0.8, -sin(w) * 0.5]); } },
  };
}

/** The big aviary: thick pipes in four rooms under dusky red beams, with a dark net from the rim to the ground. */
function aviary(T, G) {
  const { s, both, frame, lay, solid, up3 } = T, c = [4020, 1721.8], a = 0.56, U = 15.2, H = 8.5, q = (u, v) => [c[0] + u * cos(a) - v * sin(a), c[1] + u * sin(a) + v * cos(a)], f = frame([q(-U, -U), q(U, -U), q(U, U), q(-U, U)], false), rows = [1.6, 3.2, 4.8, 6.4, 7.6];
  // The frame may start at any corner, so points are given in the photo's own directions.
  const P = (u, v, h) => { const [x, y] = q(u, v); return [x, f.g + h, -y]; }, foot = (u, v, h = 0) => up3(q(u, v), h), R = (u0, v0, u1, v1) => [q(u0, v0), q(u1, v0), q(u1, v1), q(u0, v1)];
  solid.push(R(-U - 0.5, -U - 0.5, U + 0.5, U + 0.5)); for (const t of both) lay(t, R(-U, -U, U, U), "dull #a08a68", 0.05);
  // A path from the door at the main walk to the middle, and rooms with plants, water and dead branches to sit on.
  for (const r of [R(1.4, -5, U, -3.2), R(-9, -5, 1.4, -3.2), R(-9, -3.2, -7.2, 9)]) lay(s, r, PAVE, 0.075);
  for (const e of [[-1, 0], [0, -1], [1, 0], [0, 1]]) {
    const L = (k, h, o = 0) => P(e[0] * (U + o) - e[1] * k, e[1] * (U + o) + e[0] * k, h), door = e[0] === 1;
    for (const t of both) { t.bar(RUST, L(-U - 0.35, H), L(U + 0.35, H), 0.7, 0.42); t.bar("paint #c88a74", L(-U - 0.3, H + 0.23), L(U + 0.3, H + 0.23), 0.5, 0.04); }
    const [w0, w1] = [L(-U, 0.3), L(U, 0.3)]; for (const t of both) if (!door) t.bar(WALL, w0, w1, 0.3, 1.2); else { t.bar(WALL, w0, L(-5.1, 0.3), 0.3, 1.2); t.bar(WALL, L(-3.1, 0.3), w1, 0.3, 1.2); }
    for (let k = -3; k <= 3; k++) s.bar(RAIL, L((U * k) / 3, -0.3), L((U * k) / 3, H - 0.2), 0.2);
    for (const h of rows) { if (door && h < 2) { s.bar(RAIL, L(-U, h, -0.1), L(-5.1, h, -0.1), 0.15); s.bar(RAIL, L(-3.1, h, -0.1), L(U, h, -0.1), 0.15); } else s.bar(RAIL, L(-U, h, -0.1), L(U, h, -0.1), 0.15); }
    // The net: narrow strands, seen from both sides, close enough to look dark from afar.
    const strand = (p, r, v) => { const x = [p, r, plus(r, v, 1), plus(p, v, 1)]; s.quad(NET, ...x); s.quad(NET, ...x.reverse()); }, along = plus(L(1, 0), L(0, 0), -1);
    for (let k = -U + 0.12; k < U; k += 0.28) { const low = door && k > -5.1 && k < -3.1 ? 2.3 : 0.85; strand(L(k, low, 0.06), L(k, H - 0.2, 0.06), along.map((v) => v * (door ? 0.09 : 0.17))); }
    for (let h = 1.1; h < H - 0.3; h += 0.55) { const gap = door && h < 2.3; for (const [k0, k1] of gap ? [[-U, -5.1], [-3.1, U]] : [[-U, U]]) strand(L(k0, h, 0.07), L(k1, h, 0.07), [0, 0.06, 0]); }
    // The thin rail over the rim that the photo from the footbridge shows.
    for (const h of [0.55, 1.1]) s.bar(NET, L(-U, H + h), L(U, H + h), 0.035); for (let k = -4; k <= 4; k++) s.bar(NET, L((U * k) / 4, H + 0.2), L((U * k) / 4, H + 1.1), 0.035);
  }
  for (const k of [-5.1, -3.1]) s.bar(RAIL, foot(U, k), P(U, k, 2.35), 0.14); s.bar(RAIL, P(U, -5.1, 2.3), P(U, -3.1, 2.3), 0.12);
  // The two walls of pipes inside, open where the path passes, and fine wires overhead.
  for (const t of both) { t.bar(RUST, P(-U, 0, H), P(U, 0, H), 0.6, 0.4); t.bar(RUST, P(0, -U, H), P(0, U, H), 0.6, 0.4); }
  for (const k of [-2, -1, 0, 1, 2]) { s.bar(RAIL, foot((U * k) / 3, 0, -0.2), P((U * k) / 3, 0, H - 0.2), 0.16); if (k) s.bar(RAIL, foot(0, (U * k) / 3, -0.2), P(0, (U * k) / 3, H - 0.2), 0.16); }
  for (const h of rows) { const low = h < 2; for (const [k0, k1] of low ? [[-U, -9.2], [-7, U]] : [[-U, U]]) s.bar(RAIL, P(k0, 0, h), P(k1, 0, h), 0.12); for (const [k0, k1] of low ? [[-U, -5.2], [-3, U]] : [[-U, U]]) s.bar(RAIL, P(0, k0, h), P(0, k1, h), 0.12); }
  for (let k = -U + 1.9; k < U; k += 1.9) { s.bar(NET, P(k, -U, H), P(k, U, H), 0.022); s.bar(NET, P(-U, k, H), P(U, k, H), 0.022); }
  for (const [u, v, r, k] of [[8, 8, 2.1, 1], [-5, -10.5, 1.7, 2]]) { const [x, y] = q(u, v); basin(T, Array.from({ length: 14 }, (_, i) => { const w = (i / 14) * TAU, o = r * (1 + 0.14 * sin(w * 3 + k)); return [x + o * cos(w), y + o * sin(w)]; }), "stone #a89c8b", 0.3); }
  for (const [u, v, h, t] of [[9, -9.5, 3.4, 0.5], [-11, 5.5, 3.8, 2.2], [7.5, 11.8, 3, 4], [-11.5, -8, 3.2, 1.1]]) { const b = foot(u, v, -0.1), top = plus(b, [0.3, h, 0.2]); s.bar("wood #a58c6c", b, top, 0.2); for (let i = 0; i < 5; i++) { const w = t + i * 1.3, m = plus(b, plus(top, b, -1), 0.45 + 0.13 * i); s.bar("wood #a58c6c", m, plus(m, [cos(w) * 1.3, 0.55, sin(w) * 1.3]), 0.09); } }
  rocks(T, [...[[8, 5.2, 0.7], [10.4, 7, 0.55], [-3, -9, 0.6], [-6.9, -9, 0.5]].map(([u, v, r]) => [...q(u, v), r])]);
  for (const [i, [u, v]] of [[4.5, 4], [12.6, 10], [11, 13], [-12.8, 11.5], [-4, 12.8], [-3.6, 5], [-13, -2.8], [-11.8, -12.8], [-3, -13], [5, -8.4], [12.8, -12.6], [10, -1.8], [3.4, -12.8]].entries()) G.shrub(q(u, v), 0.95, 1.2, i * 3.1);
  G.tree([4019.6, 1727.8], 9.6, 5.2, 2); for (const [i, p] of [[4017.1, 1707.1], [4010.6, 1713.7], [4009.7, 1719.8]].entries()) G.palm(p, 10.4 + i * 0.5, i * 1.7 + 1);
}

/** Still water inside a low rim. */
function basin(T, ring, rim, high = 0.35, water = WATER) {
  const { both, lid, ccw, ground, mid } = T, r = ccw(ring), g = ground(...mid(r));
  for (const t of both) { lid(t, water, r, g + high - 0.08); r.forEach((p, i) => { const q = r[(i + 1) % r.length]; t.bar(rim, [p[0], g + high / 2 - 0.15, -p[1]], [q[0], g + high / 2 - 0.15, -q[1]], 0.36, high + 0.3); }); }
}

/** Boulders of seven sides, each a little different. */
function rocks(T, list) {
  const { s, ground, round } = T; list.forEach(([x, y, r], k) => { const g = ground(x, y); s.skin(ROCK[k % 3], [[1, -0.2], [1.02, 0.3], [0.78, 0.72], [0.34, 0.95]].map(([w, h], j) => round(1, g + h * r, 7, 0, 0).map(([a, b, c], i) => { const o = r * w * (0.82 + 0.4 * hash(i + k * 7, 1 + (j >> 1))); return [x + a * o + j * 0.05 * r, b + (j ? 0.16 * r * (hash(i, k + j) - 0.5) : 0), -y + c * o]; })), { cap: true }); });
}

/** A roof of sheet metal on six posts, with a rack and a trough beneath. */
function shelter(T, [x, y], deg, wide = 5.6, deep = 3.8, high = 2.7, roof = "metal #b3aa9a") {
  const { s, both, frame, box, away } = T, a = (deg * PI) / 180, q = (u, v) => [x + u * cos(a) - v * sin(a), y + u * sin(a) + v * cos(a)], U = wide / 2, V = deep / 2, f = frame([q(-U, -V), q(U, -V), q(U, V), q(-U, V)]);
  for (const t of both) for (const [d, e] of [[0, -40], [-0.09, 40]]) for (const k of [-1, 1]) away(t, d ? "metal #8f887b" : roof, f.P(0, 0, e), f.P(-U - 0.4, 0, high + 0.7 + d), f.P(U + 0.4, 0, high + 0.7 + d), f.P(U + 0.4, k * (V + 0.4), high + d), f.P(-U - 0.4, k * (V + 0.4), high + d));
  for (const u of [-U, 0, U]) { for (const v of [-V, V]) s.bar("wood #9a7f61", f.up(u, v, -0.2), f.P(u, v, high + 0.05), 0.16); s.bar("wood #9a7f61", f.P(u, -V, high), f.P(u, V, high), 0.1); s.bar("wood #9a7f61", f.P(u, 0, high), f.P(u, 0, high + 0.62), 0.1); } s.bar("wood #9a7f61", f.P(-U, 0, high + 0.6), f.P(U, 0, high + 0.6), 0.1);
  box([s], WALL, f, -U + 0.5, V - 0.8, U - 0.5, V - 0.25, 0, 0.5); box([s], "dull #c2a566", f, -U + 0.6, V - 0.72, U - 0.6, V - 0.33, 0.5, 0.58);
}

/** A yard: sandy ground inside a wall with bars on it, or inside a strip of water with a railing. */
function yard(T, G, ring, { shade, stones = [], pool, moat, wall = 0.85, high = 2.6, mesh = false, door } = {}) {
  const { s, both, lay, wallAlong, lerp, len, up3, rod, solid, grow } = T, r = T.ccw(ring); solid.push(r);
  for (const t of both) lay(t, r, EARTH, 0.045); lay(s, grow(r, -2.6), "dull #b79b75", 0.06);
  if (moat) { const a = grow(r, -0.35), b = grow(r, -2.1); for (const t of both) a.forEach((p, i) => { const j = (i + 1) % a.length; lay(t, [p, a[j], b[j], b[i]], WATER, 0.09); }); b.forEach((p, i) => wallAlong([s], p, b[(i + 1) % b.length], "stone #b3a48f", 0.45, 0.35)); wall = 0.6; }
  r.forEach((a, i) => {
    const b = r[(i + 1) % r.length], n = max(1, Math.round(len(a, b) / 2.6)), shut = door === i; wallAlong(both, a, b, WALL, wall, 0.26);
    s.bar(PALE, up3(a, wall + 0.03), up3(b, wall + 0.03), 0.34, 0.07);
    if (moat) { for (let k = 0; k < n; k++) { const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n); s.bar(POST, up3(p, wall), up3(p, 1.25), 0.07); for (const h of [0.95, 1.22]) s.bar(POST, up3(p, h), up3(q, h), 0.05); } return; }
    for (let k = 0; k < n; k++) {
      const p = lerp(a, b, k / n), q = lerp(a, b, (k + 1) / n); s.bar(BARS, up3(p, wall), up3(p, high), 0.1); for (const h of [wall + 0.15, high - 0.04]) s.bar(BARS, up3(p, h), up3(q, h), 0.055);
      const c = Math.round(len(p, q) / (mesh ? 0.5 : 0.32)); for (let j = 1; j < c; j++) rod(s, BARS, up3(lerp(p, q, j / c), wall), high - wall - 0.04, mesh ? 0.014 : 0.024);
      if (mesh) for (let h = wall + 0.45; h < high - 0.2; h += 0.5) s.bar(BARS, up3(p, h), up3(q, h), 0.02);
      if (shut && k === (n >> 1)) for (const [m, h0, h1] of [["metal #6f7a6d", wall, 2.15]]) s.bar(m, up3(lerp(p, q, 0.5), h0), up3(lerp(p, q, 0.5), h1), 0.95, 0.07);
    }
  });
  if (shade) shelter(T, shade, shade[2] ?? 0); if (pool) basin(T, Array.from({ length: 14 }, (_, k) => { const w = (k / 14) * TAU, o = pool[2] * (1 + 0.16 * sin(2 * w + pool[0])); return [pool[0] + o * cos(w), pool[1] + 0.75 * o * sin(w)]; }), "stone #b0a28e", 0.22);
  rocks(T, stones); if (pool) for (let k = 0; k < 3; k++) G.reeds([pool[0] + pool[2] * 1.25 * cos(k * 1.3 + 0.4), pool[1] + pool[2] * 0.95 * sin(k * 1.3 + 0.4)], 1.1, k + pool[0]);
}

/** The entrance hall: a wide cream roof on posts. The counter and the turnstiles under it are typical ones. */
function hall(T) {
  const { s, both, frame, lay, box, away, solid, house, ccw, railing } = T, f = frame([[4063, 1724.5], [4093.5, 1745], [4080.5, 1765], [4050, 1744.5]]), { U, V } = f, H = 8.2, F = "metal #7b8284"; solid.push(f.box(-U, -V, U, V));
  for (const t of both) lay(t, f.box(-U, -V, U, V), "concrete #b7ac9b", 0.09); for (let k = 1; k < 7; k++) lay(s, T.strip(f.at(-U + (2 * U * k) / 7, -V), f.at(-U + (2 * U * k) / 7, V), 0.12), DARK_PAVE, 0.1);
  for (const t of both) for (const [d, e] of [[0, -90], [-0.28, 90]]) for (const k of [-1, 1]) away(t, d ? "paint #efe4cd" : CREAM, f.P(0, 0, e), f.P(0, -V, H + 0.6 + d), f.P(0, V, H + 0.6 + d), f.P(k * U, V, H + d), f.P(k * U, -V, H + d));
  for (const e of [-1, 1]) { for (const t of both) { t.bar(CREAM_EDGE, f.P(-U, e * V, H - 0.05), f.P(0, e * V, H + 0.55), 0.22, 0.6); t.bar(CREAM_EDGE, f.P(0, e * V, H + 0.55), f.P(U, e * V, H - 0.05), 0.22, 0.6); t.bar(CREAM_EDGE, f.P(e * U, -V, H - 0.05), f.P(e * U, V, H - 0.05), 0.22, 0.6); } for (let k = 1; k < 24; k++) { const u = (e * U * k) / 24, h = H + 0.6 - (0.6 * k) / 24 + 0.03; s.bar(k % 3 ? SEAM : "paint #c6b89e", f.P(u, -V, h), f.P(u, V, h), 0.07); } } s.bar(SEAM, f.P(0, -V, H + 0.63), f.P(0, V, H + 0.63), 0.35, 0.06);
  // Steel: posts, beams across, and thin braces between them.
  for (let i = 0; i < 4; i++) { const u = -U + 3 + ((2 * U - 6) * i) / 3; for (const v of [-V + 1.6, V - 1.6]) { for (const t of both) t.bar(F, f.up(u, v, -0.2), f.P(u, v, H - 0.4), 0.36); s.bar(PALE, f.up(u, v, -0.1), f.up(u, v, 0.45), 0.62); s.bar(F, f.P(u, v * 0.99, H - 2), f.P(u, v * 0.72, H - 0.6), 0.14); } s.bar(F, f.P(u, -V + 0.6, H - 0.35), f.P(u, V - 0.6, H - 0.35), 0.2, 0.5); s.bar(F, f.P(u, -V + 1.6, H - 1.25), f.P(u, V - 1.6, H - 1.25), 0.1); for (let k = 0; k < 10; k++) { const v = (j) => -V + 1.6 + ((2 * V - 3.2) * j) / 10; s.bar(F, f.P(u, v(k), k % 2 ? H - 0.45 : H - 1.25), f.P(u, v(k + 1), k % 2 ? H - 1.25 : H - 0.45), 0.06); } }
  for (let k = 0; k <= 6; k++) s.bar(F, f.P(-U + 0.5, -V + 0.8 + ((2 * V - 1.6) * k) / 6, H - 0.2), f.P(U - 0.5, -V + 0.8 + ((2 * V - 1.6) * k) / 6, H - 0.2), 0.09, 0.16);
  for (let i = 0; i < 3; i++) for (const v of [-5.5, 0, 5.5]) { const u = -U + 8.2 + ((2 * U - 16.4) * i) / 2; s.bar(LED, f.P(u - 0.9, v, H - 1.4), f.P(u + 0.9, v, H - 1.4), 0.26, 0.1); s.bar(F, f.P(u, v, H - 1.35), f.P(u, v, H - 0.3), 0.04); }
  // u runs along the long side. The way in is at the end by the car park, on the northeast.
  const w = f.d[0] > 0 ? 1 : -1, B = (m, u0, v0, u1, v1, h0, h1, t = [s]) => box(t, m, f, min(w * u0, w * u1), v0, max(w * u0, w * u1), v1, h0, h1); for (const [v0, v1] of [[-V + 2.6, -1.8], [6.2, V - 2.6]]) { B(CREAM, 6, v0, 9, v1, -0.2, 2.9, both); B("paint #c98e6a", 5.98, v0 - 0.02, 9.02, v1 + 0.02, 0, 0.7); B(CREAM_EDGE, 5.6, v0 - 0.3, 9.6, v1 + 0.3, 2.9, 3.08); }
  for (const v of [-6.9, -4.3]) { B("glass #5d7078", 8.98, v - 0.8, 9.06, v + 0.8, 1.05, 2.2); B("stone #d8ccb6", 8.9, v - 1, 9.45, v + 1, 0.95, 1.05); s.bar(LED, f.P(w * 9.25, v - 0.6, 2.86), f.P(w * 9.25, v + 0.6, 2.86), 0.12, 0.05); }
  for (let k = 0; k < 4; k++) { const v = -0.9 + k * 1.9; B("metal #b4babc", 6.9, v - 0.12, 8.1, v + 0.12, 0, 1); for (const r of [0.55, 0.85]) if (k < 3) s.bar("metal #c9cdce", f.P(w * 7.5, v + 0.1, r), f.P(w * 7.5, v + 0.8, r), 0.05); } for (const v of [-1.3, 5.6]) railing(s, POST, f.up(w * 9.6, v, 0), f.up(w * 13, v, 0), 1, 1.7);
  for (const u of [-9, -4]) for (const e of [-1, 1]) T.bench(f.at(u, e * (V - 2.6)), [f.at(u, 0)[0] - f.at(u, e)[0], f.at(u, 0)[1] - f.at(u, e)[1]]);
  // The small white room at its north corner, with a glazed side.
  const room = ccw([[4070.5, 1762.1], [4069.2, 1764.1], [4075.8, 1767.3], [4077.6, 1765.9]]); house(room, 3.7, { wall: "paint #eee8dc", roof: PALE, edge: CREAM_EDGE, lip: 0.3 }); s.bar("glass #6fa39b", T.up3([4071, 1765.15], 2), T.up3([4074.4, 1766.8], 2), 0.12, 1.6);
}

/** What stands behind the hall: the cream block, the red roof with its patio, and the ribbed roof with skylights. */
function rooms(T, G) {
  const { s, both, frame, lay, box, house, solid, bed, up3, ccw, lerp, wallAlong, ground, lid, len, holds, strip } = T;
  { const r = ccw([[4059.9, 1700.3], [4050, 1721.6], [4063.6, 1727.9], [4074.2, 1710.5]]), H = 5; house(r, H, { wall: "paint #e2d8c5", roof: "concrete #e4dac8", edge: CREAM_EDGE }); const f = frame(r), { U, V } = f;
    for (let k = 1; k < 5; k++) { const u = -U + (2 * U * k) / 5; s.bar("concrete #c9b596", f.P(u, -V, H + 0.02), f.P(u, V, H + 0.02), 0.16, 0.05); } for (let k = 1; k < 3; k++) { const v = -V + (2 * V * k) / 3; s.bar("concrete #c9b596", f.P(-U, v, H + 0.02), f.P(U, v, H + 0.02), 0.16, 0.05); }
    { const b = frame([[4065.3, 1715.4], [4067.6, 1716.6], [4066.7, 1718.4], [4064.4, 1717.2]]); box([s], "metal #e2e1db", b, -b.U, -b.V, b.U, b.V, f.g + H - b.g, f.g + H + 1 - b.g); s.skin("dull #565c5e", [T.round(0.42, f.g + H + 1.01, 10, ...[b.P(0, 0, 0)].flatMap((p) => [p[0], p[2]])), T.round(0.42, f.g + H + 1.04, 10, ...[b.P(0, 0, 0)].flatMap((p) => [p[0], p[2]]))]); }
    // Windows and doors are typical ones: no photo shows the walls.
    for (let k = 0; k < 5; k++) for (const e of [-1, 1]) { const u = -U + 2.2 + k * ((2 * U - 4.4) / 4); if (k === 2) { box([s], "paint #7d9a8f", f, u - 0.7, e * V - 0.06, u + 0.7, e * V + 0.06, 0, 2.3); continue; } box([s], "glass #637780", f, u - 1, e * V - 0.05, u + 1, e * V + 0.05, 1.1, 2.6); box([s], CREAM_EDGE, f, u - 1.12, e * V - 0.12, u + 1.12, e * V + 0.12, 0.95, 1.08); } }
  // The teal lean-to of glass on the side of the aviary.
  { const r = [[4047.4, 1721.2], [4045.3, 1722.9], [4055.6, 1730.2], [4057.1, 1727.9]], g = ground(4051, 1725), M = "metal #5d8f8b", N = 9; for (const t of both) lid(t, "glass #7fb5ae", r, g + 3.3); for (let k = 0; k <= N; k++) { const a = lerp(r[0], r[3], k / N), b = lerp(r[1], r[2], k / N); s.bar(M, [a[0], g + 3.36, -a[1]], [b[0], g + 3.36, -b[1]], 0.09); if (k % 3 === 0) s.bar(M, up3(b, 0), [b[0], g + 3.3, -b[1]], 0.1); } for (const t of [0, 0.34, 0.67, 1]) { const a = lerp(r[0], r[1], t), b = lerp(r[3], r[2], t); s.bar(M, [a[0], g + 3.36, -a[1]], [b[0], g + 3.36, -b[1]], 0.09); } }
  // The red roof with its machines, the patio with planters and the wall of orange brick.
  { const r = ccw([[4076, 1705.7], [4069.9, 1715.6], [4075.3, 1718.8], [4081.3, 1709.1]]), H = 3.3, g = house(r, H, { wall: "paint #e6dac6", roof: "paint #cf4f3f", edge: CREAM_EDGE }), pad = [[4075.1, 1708], [4072.7, 1711.9], [4077.2, 1714.7], [4079.9, 1710.9]], up = (p, h) => [p[0], g + h, -p[1]]; lid(s, "concrete #b9b5ab", pad, g + H + 0.05);
    for (const p of [[4077.8, 1711.6], [4076.7, 1713.2]]) { s.bar("metal #e6e5df", up(p, H + 0.05), up(p, H + 0.95), 0.95); s.skin("dull #565c5e", [0.96, 0.99].map((h) => T.round(0.34, g + H + h, 10, p[0], -p[1]))); } for (const [a, b] of [[[4074.2, 1710.4], [4077.5, 1712]], [[4075.6, 1709], [4074, 1711.8]]]) s.bar("metal #c8c2b6", up(a, H + 0.15), up(b, H + 0.15), 0.1);
    s.bar("paint #7d9a8f", up([4072.6, 1717.25], 1.1), up([4073.4, 1717.75], 1.1), 0.12, 2.2);
    const patio = [[4068.4, 1715.2], [4060.5, 1727.5], [4065.7, 1730.8], [4072.9, 1718.2]]; for (const t of both) lay(t, patio, "stone #8f7a68", 0.06); for (const [a, b] of [[0.18, 0.44], [0.58, 0.86]]) { const e = (k, w) => lerp(lerp(patio[0], patio[1], k), lerp(patio[3], patio[2], k), w); const q = [e(a, 0.42), e(b, 0.42), e(b, 0.72), e(a, 0.72)]; bed(s, q, "stone #a18c78", "planting #6b8f47"); for (let k = 0; k < 4; k++) G.shrub(e(a + ((b - a) * (k + 0.5)) / 4, 0.57), 0.6, 1.3, k + a * 9); }
    wallAlong(both, [4081.5, 1709.2], [4067.5, 1731.3], BRICK, 3.1, 0.35); s.bar("brick #c98a67", up3([4081.5, 1709.2], 3.14), up3([4067.5, 1731.3], 3.14), 0.45, 0.1); solid.push(patio); }
  // The planted strip outside the brick wall, and the yard of bands beside the hall.
  { const yard = [[4085, 1711], [4086.2, 1723.3], [4087.2, 1734.3], [4086.2, 1740], [4079, 1735.2], [4072.6, 1730.9], [4078.5, 1721]]; for (const t of both) lay(t, yard, PAVE, 0.055); for (const [a, b] of [[[4084.7, 1719.8], [4077.7, 1731.5]], [[4085.5, 1727], [4080.2, 1735.6]], [[4086.6, 1733.6], [4083.6, 1738.4]]]) lay(s, strip(a, b, 0.35), PALE, 0.075); const green = [[4082.4, 1710], [4084.8, 1711], [4079, 1720.5], [4072.4, 1730.6], [4068.6, 1730.6]]; for (const t of both) lay(t, green, "planting #6b8f47", 0.09); for (let k = 0; k < 9; k++) G.shrub(lerp([4083, 1711.2], [4070.6, 1730.2], (k + 0.5) / 9), 1.05, 1.5, k * 2.3); }
  // The service yard with its reddish ramp, between walls.
  { const r = [[4063.7, 1695], [4059.2, 1700.2], [4070.6, 1708.4], [4074.5, 1701.7]]; for (const t of both) lay(t, r, DARK_PAVE, 0.055); lay(s, [[4062.3, 1697.3], [4059.9, 1700.3], [4070.5, 1708], [4072, 1705.8]], "stone #9d6a52", 0.075); lay(s, [[4061.7, 1699.5], [4059.9, 1700.3], [4062, 1701.8], [4063.4, 1700]], "stone #83553f", 0.085); wallAlong([s], [4062.3, 1697.3], [4072, 1705.8], WALL, 0.9, 0.2); wallAlong(both, [4063.4, 1695.6], [4059.7, 1700.1], WALL, 1.6, 0.25); solid.push(r); }
  // The ribbed roof: three fields of ribs that run different ways, brownish boards, and rows of square skylights.
  { const [a, b, c, d, e] = [[4071.2, 1679.2], [4062.7, 1691.6], [4079.5, 1703.8], [4083.7, 1697.7], [4085.3, 1682.8]], r = ccw([a, b, c, d, e]), J = [4075.5, 1692.5], M = [4082, 1700.2], g = ground(4075, 1691), H = 4.2, on = (p, h) => [p[0], g + H + h, -p[1]], GREEN = "metal #a0ab95", BROWN = "metal #ad9170", RIB = "metal #859481"; solid.push(r);
    for (const t of both) { lay(t, r, "concrete #b1a693", 0.07); T.slab(t, { p: ([x, y], h) => [x, g + h, -y] }, GREEN, r, H - 0.18, H); r.forEach((p, i) => { if (i > 1) T.away(t, "paint #f1e7d2", [4076, g + 99, -1692], ...[r[0], r[i - 1], p, p].map((v) => on(v, -0.2))); }); }
    /** Lines across a field, cut where they meet its edges. */
    const across = (ring, dir, gap, fn) => { const l = hypot(...dir), u = [dir[0] / l, dir[1] / l], n = [-u[1], u[0]], o = ring.map((p) => p[0] * n[0] + p[1] * n[1]), lo = min(...o), hi = max(...o); for (let k = lo + gap / 2, i = 0; k < hi; k += gap, i++) { const hit = []; ring.forEach((p, j) => { const q = ring[(j + 1) % ring.length], v0 = o[j] - k, v1 = o[(j + 1) % ring.length] - k; if (v0 > 0 !== v1 > 0) hit.push(lerp(p, q, v0 / (v0 - v1))); }); hit.sort((x, y) => (x[0] - y[0]) * u[0] + (x[1] - y[1]) * u[1]); for (let j = 0; j + 1 < hit.length; j += 2) if (len(hit[j], hit[j + 1]) > 0.4) fn(hit[j], hit[j + 1], i); } };
    const down = [c[0] - b[0], c[1] - b[1]], one = [a, b, c, M, J], two = [a, J, e], three = [e, J, M, d]; lid(s, BROWN, [lerp(a, b, 0.14), lerp(a, b, 0.78), lerp(M, c, 0.68), M, J], g + H + 0.03); 
    across(one, down, 0.55, (p, q, i) => s.bar(i % 4 ? RIB : "metal #75866f", on(p, 0.07), on(q, 0.07), 0.08, 0.09)); across(two, [-(e[1] - a[1]), e[0] - a[0]], 0.6, (p, q) => s.bar(RIB, on(p, 0.07), on(q, 0.07), 0.08, 0.09)); for (const [p, q] of [[a, J], [J, M], [J, e], [b, J], [c, J], [d, J]]) s.bar("paint #c9b58f", on(p, -0.36), on(q, -0.36), 0.2, 0.34); across(three, [-(d[1] - e[1]), d[0] - e[0]], 0.6, (p, q) => s.bar(RIB, on(p, 0.07), on(q, 0.07), 0.08, 0.09));
    for (const [p, q] of [[a, J], [J, M], [J, e], [lerp(a, b, 0.55), lerp(M, c, 0.4)]]) s.bar("metal #97a88f", on(p, 0.1), on(q, 0.1), 0.35, 0.1);
    for (const [p, q, n] of [[[4073.6, 1682.4], [4080.2, 1683.5], 4], [[4081.2, 1685.6], [4080.6, 1696], 7], [[4069, 1689.2], [4078.6, 1696.6], 7], [[4076.6, 1685.8], [4076, 1691], 5], [[4066.2, 1690.4], [4068.2, 1691.8], 2]]) for (let k = 0; k < n; k++) { const m = lerp(p, q, k / (n - 1)); if (!holds(m, r)) continue; s.bar("metal #8a9690", on(m, 0.02), on(m, 0.2), 1.14); s.bar("glass #eef5f3", on(m, 0.2), on(m, 0.29), 1); s.bar("lamp #ffffff", on(m, -0.24), on(m, -0.2), 0.8); }
    r.forEach((p, i) => { const q = r[(i + 1) % r.length], n = Math.round(len(p, q) / 5); s.bar("paint #dccba4", on(p, 0.08), on(q, 0.08), 0.24, 0.4); for (let k = 0; k < n; k++) { const m = lerp(lerp(p, q, k / n), [4075.4, 1690.6], 0.05); for (const t of both) t.bar(PALE, up3(m, -0.2), on(m, -0.1), 0.34); } });
    for (let k = 0; k < 5; k++) { const p = r[k], q = r[(k + 1) % 5], x = lerp(lerp(p, q, 0.5), [4075.4, 1690.6], 0.45); s.bar(LED, on(x, -0.24), plus(on(x, -0.24), [1.1, 0, 0]), 0.24, 0.1); }
    // Benches in its shade, and a low wall along the side of the service road.
    for (const [p, t] of [[[4069.5, 1689], [1, -0.7]], [[4073.6, 1692.6], [1, -0.7]], [[4077.6, 1687], [-1, 0.5]], [[4079.6, 1693], [-1, 0]]]) T.K_bench(p, t); wallAlong(both, lerp(d, e, 0.05), lerp(d, e, 0.95), WALL, 1, 0.22); }
  // The round basin, dry in the photo, with its rings, and the yellow-green curved wall beside it.
  { const [x, y] = [4072.8, 1672.4], R = 5.6, at = (k, r, n = 28) => [x + r * cos((k / n) * TAU), y + r * sin((k / n) * TAU)], g = ground(x, y); solid.push(Array.from({ length: 16 }, (_, k) => at(k, R + 0.7, 16)));
    for (const t of both) { lid(t, "concrete #bfae96", Array.from({ length: 28 }, (_, k) => at(k, R)), g + 0.12); for (let k = 0; k < 28; k++) t.bar("concrete #c9bda6", [at(k, R)[0], g + 0.28, -at(k, R)[1]], [at(k + 1, R)[0], g + 0.28, -at(k + 1, R)[1]], 0.32, 0.86); } lid(s, "concrete #ab9a83", Array.from({ length: 28 }, (_, k) => at(k, R - 0.75)), g + 0.14); lid(s, "concrete #b7a68e", Array.from({ length: 28 }, (_, k) => at(k, R - 1.15)), g + 0.155);
    const o = [x + 0.7, y + 0.8]; lid(s, "concrete #8d7b66", Array.from({ length: 20 }, (_, k) => { const w = (k / 20) * TAU; return [o[0] + 1.7 * cos(w), o[1] + 1.7 * sin(w)]; }), g + 0.17); s.skin("concrete #c0b098", [[1.05, 0.1], [1, 0.4], [0.5, 0.44]].map(([r, h]) => T.round(r, g + h, 14, o[0], -o[1])), { cap: true }); s.bar("metal #7f8788", [o[0], g + 0.4, -o[1]], [o[0], g + 0.75, -o[1]], 0.1);
    const arc = [[4068.7, 1677.6], [4065.7, 1679.1], [4063.6, 1681.6], [4063.1, 1684.5], [4063.4, 1687.3]]; for (let i = 0; i + 1 < arc.length; i++) { wallAlong(both, arc[i], arc[i + 1], "paint #b9bd68", 2.3, 0.3); s.bar("paint #cfd284", up3(arc[i], 2.33), up3(arc[i + 1], 2.33), 0.42, 0.08); } for (const t of both) lay(t, [[4068.7, 1677.6], [4065.7, 1679.1], [4063.6, 1681.6], [4063.1, 1684.5], [4063.4, 1687.3], [4064.4, 1689], [4071.2, 1679.2]], "concrete #b1a693", 0.06); }
}

/** Small roofs along the walks. */
function sheds(T) {
  const { s, both, frame, lay, box, house, solid, away, wallAlong, up3, lerp } = T;
  // The orange roof beside the service road, with its dark green side.
  { const f = frame([[4072.2, 1614.2], [4084, 1613.6], [4083.4, 1624], [4073.4, 1622.6]]), { U, V } = f, g = 2.8; solid.push(f.box(-U, -V, U, V)); for (const t of both) { lay(t, f.box(-U, -V, U, V), PAVE, 0.07); for (const [d, e] of [[0, -60], [-0.1, 60]]) { const m = d ? "paint #b9663d" : TILE; for (const k of [-1, 1]) { away(t, m, f.P(0, 0, e), f.P(-U * 0.4, 0, 4.2 + d), f.P(U * 0.4, 0, 4.2 + d), f.P(U, k * V, g + d), f.P(-U, k * V, g + d)); away(t, m, f.P(0, 0, e), f.P(k * U * 0.4, 0, 4.2 + d), f.P(k * U, -V, g + d), f.P(k * U, V, g + d), f.P(k * U * 0.4, 0, 4.201 + d)); } } }
    for (let k = -8; k <= 8; k++) for (const e of [-1, 1]) { const u = (U * k) / 8, top = min(1, (U - abs(u)) / (U * 0.6)); s.bar("paint #bd6032", f.P(u, e * V, g + 0.03), f.P(u, e * V * (1 - top), g + 1.4 * top + 0.03), 0.06, 0.06); } for (const u of [-U + 0.5, 0, U - 0.5]) for (const v of [-V + 0.5, V - 0.5]) s.bar("paint #55796a", f.up(u, v, 0), f.P(u, v, g), 0.16);
    const e = f.P(U, 0, 0)[0] > f.P(-U, 0, 0)[0] ? 1 : -1; box([s], "paint #3f7a63", f, e > 0 ? U - 0.5 : -U + 0.4, -V + 0.5, e > 0 ? U - 0.4 : -U + 0.5, V - 0.5, 0, 2.6); box([s], "wood #b08a63", f, -2.5, -0.4, 2.5, 0.4, 0, 1.05); box([s], PALE, f, -2.7, -0.55, 2.7, 0.55, 1.05, 1.12); s.bar(LED, f.P(-1, 0, g - 0.15), f.P(1, 0, g - 0.15), 0.18, 0.08); }
  // The twin cream roofs with a teal strip between them, over a row of rooms with barred fronts.
  { const f = frame([[4018.6, 1657.8], [4019, 1671.6], [4001.3, 1670.4], [4001.5, 1658.2]], false), { U, V } = f, W = "paint #e3d9c6", H = 2.7; solid.push(f.box(-U, -V, U, V)); for (const t of both) { lay(t, f.box(-U - 0.6, -V - 0.6, U + 0.6, V + 0.6), PAVE, 0.06); box([t], W, f, -U + 0.4, -V + 2.2, U - 0.4, V - 2.2, -0.3, H); }
    for (const t of both) for (const k of [-1, 1]) for (const [d, e] of [[0, -50], [-0.1, 50]]) away(t, d ? "metal #b8ac98" : "metal #ddd2bd", f.P(0, 0, e), f.P(-U, k * 0.75, H + 1 + d), f.P(U, k * 0.75, H + 1 + d), f.P(U, k * V, H + 0.1 + d), f.P(-U, k * V, H + 0.1 + d)); for (const t of both) box([t], "glass #4f9a92", f, -U + 0.6, -0.75, U - 0.6, 0.75, H + 0.4, H + 0.8);
    for (const k of [-1, 1]) for (let i = 0; i <= 18; i++) { const u = -U + (2 * U * i) / 18; s.bar("metal #c6b99f", f.P(u, k * 0.75, H + 1.03), f.P(u, k * V, H + 0.13), 0.06, 0.05); } for (const k of [-1, 1]) for (let i = 0; i <= 4; i++) { const u = -U + 0.5 + ((2 * U - 1) * i) / 4; s.bar("paint #55796a", f.up(u, k * (V - 0.3), -0.1), f.P(u, k * (V - 0.3), H + 0.1), 0.13); if (i === 4) continue; const a = f.at(u + 0.3, k * (V - 0.35)), b = f.at(u + (2 * U - 1) / 4 - 0.3, k * (V - 0.35)); wallAlong([s], a, b, WALL, 0.7, 0.18); for (let j = 1; j < 18; j++) T.rod(s, BARS, up3(lerp(a, b, j / 18), 0.7), 1.9, 0.014); for (const h of [1.6, 2.55]) s.bar(BARS, up3(a, h), up3(b, h), 0.045); box([s], "paint #6d8577", f, u + (2 * U - 1) / 8 - 0.5, k * (V - 2.2) - 0.05, u + (2 * U - 1) / 8 + 0.5, k * (V - 2.2) + 0.05, 0, 1.9); } }
  // The flat gray roof, the cream rooms edged in orange, and the long low wall.
  house([[4016.2, 1613.2], [4023.8, 1613.6], [4023.4, 1622.8], [4016, 1622.8]], 2.8, { wall: "paint #d9cfbd", roof: "concrete #b7b2a7", edge: "concrete #c9c3b7", lip: 0.25 }); s.bar("paint #6d8577", up3([4019.4, 1622.86], 1.05), up3([4020.4, 1622.86], 1.05), 0.12, 2.1); house([[3995.5, 1618], [4000.2, 1618], [4000, 1628], [3995.6, 1628]], 2.6, { wall: "paint #e6dbc6", roof: "concrete #d9cfbd", edge: TILE, lip: 0.35 }); s.bar("paint #6d8577", up3([4000.16, 1622.5], 1.05), up3([4000.16, 1623.5], 1.05), 0.12, 2.1);
  // The low roof by the south wall, known only from its outline.
  house([[4057, 1603.6], [4069.4, 1603.6], [4069, 1606.6], [4057, 1606.2]], 2.6, { wall: "paint #d9cfbd", roof: "metal #b1b3ad", edge: "metal #c4c4bd", lip: 0.15 }); house([[4044.4, 1748.8], [4042.6, 1757.2], [4046.8, 1761.4], [4052.2, 1752.4]], 2.7, { wall: "paint #d9cfbd", roof: "concrete #a9a69c", edge: "concrete #bdb8ac", lip: 0.2 });
}

/** The row of small barred cages, open on top in front, with gray sheets over their backs. */
function cages(T) {
  const { s, both, frame, lay, wallAlong, up3, rod, solid } = T, f = frame([[4039.8, 1669], [4046.8, 1670], [4045.2, 1680.4], [4038.8, 1679.6]]), { U, V } = f, H = 2.6, n = 4; solid.push(f.box(-U, -V, U, V)); for (const t of both) lay(t, f.box(-U - 0.5, -V - 0.5, U + 0.5, V + 0.5), "concrete #a69a89", 0.06);
  // u runs north. The backs with their sheets are on the west in the photo.
  const w = f.at(0, 1)[0] < f.at(0, -1)[0] ? 1 : -1, Q = (u, v, h) => f.P(u, w * v, h), A = (u, v) => f.at(u, w * v); wallAlong(both, A(-U, V), A(U, V), WALL, H, 0.2);
  for (let k = 0; k <= n; k++) { const u = -U + (2 * U * k) / n; wallAlong(both, A(u, 0.4), A(u, V), WALL, H, 0.2); wallAlong(both, A(u, -V), A(u, 0.4), WALL, 0.6, 0.18); for (const v of [-V, 0.4]) s.bar(BARS, f.up(u, w * v, 0), Q(u, v, H), 0.11); s.bar(BARS, Q(u, -V, H), Q(u, V, H), 0.11); for (let v = -V + 0.3; v < 0.4; v += 0.3) rod(s, BARS, up3(A(u, v), 0.6), H - 0.6, 0.014); }
  wallAlong(both, A(-U, -V), A(U, -V), WALL, 0.6, 0.2); for (const [v, h] of [[-V, H], [0.4, H], [-V, 1.5]]) s.bar(BARS, Q(-U, v, h), Q(U, v, h), 0.08); for (let u = -U + 0.16; u < U; u += 0.16) { rod(s, BARS, up3(A(u, -V), 0.6), H - 0.6, 0.014); s.bar(BARS, Q(u, -V, H), Q(u, 0.4, H), 0.024); }
  for (let k = 0; k < n; k++) { const a = -U + (2 * U * k) / n + 0.1, b = a + (2 * U) / n - 0.2, m = k % 2 ? "metal #8f979b" : "metal #a7adae"; for (const t of both) T.away(t, m, Q(0, 0, -50), Q(a, 0.1, H + 0.12), Q(b, 0.1, H + 0.12), Q(b, V + 0.3, H + 0.35), Q(a, V + 0.3, H + 0.35)); s.bar("wood #a58c6c", Q(a + 0.3, -0.8, 1.3), Q(b - 0.3, -0.8, 1.45), 0.09); s.bar("paint #6d8577", Q(a + 0.8, V - 0.2, 0.95), Q(a + 1.6, V - 0.2, 0.95), 0.1, 1.9); }
}

/** The shape for far away: plain blocks, the aviary's frame, the walls and the walks, in about 500 triangles. */
function far(T) {
  const t = T.shape(), { ground, up3, lid, strip, mid, ccw } = T, y = (r) => ground(...mid(r)), block = (r, h, wall, roof, low = -0.3) => { const q = ccw(r), g = y(q); t.skin(wall, [low, h].map((e) => q.map(([a, b]) => [a, g + e, -b])), { cap: false }); lid(t, roof, q, g + h); };
  const flat = (r, m, h = 0.12) => lid(t, m, r, y(r) + h), wall = (pts, m, h, w = 0.25) => { for (let i = 0; i + 1 < pts.length; i++) t.bar(m, up3(pts[i], h / 2), up3(pts[i + 1], h / 2), w, h); };
  const HALL = [[4063, 1724.5], [4093.5, 1745], [4080.5, 1765], [4050, 1744.5]]; block(HALL, 8.6, "paint #e9dec8", CREAM, 7.7); for (const p of HALL) t.bar("metal #7b8284", up3(T.lerp(p, mid(HALL), 0.12)), up3(T.lerp(p, mid(HALL), 0.12), 7.8), 0.4);
  block([[4059.9, 1700.3], [4050, 1721.6], [4063.6, 1727.9], [4074.2, 1710.5]], 5.4, "paint #e2d8c5", "concrete #e4dac8"); block([[4076, 1705.7], [4069.9, 1715.6], [4075.3, 1718.8], [4081.3, 1709.1]], 3.7, "paint #e6dac6", "paint #cf4f3f"); block([[4071.2, 1679.2], [4062.7, 1691.6], [4079.5, 1703.8], [4083.7, 1697.7], [4085.3, 1682.8]], 4.3, "concrete #b1a693", "metal #a0a38a", 3.6);
  block([[4072.2, 1614.2], [4084, 1613.6], [4083.4, 1624], [4073.4, 1622.6]], 3.5, "paint #55796a", TILE); block([[4018.6, 1657.8], [4019, 1671.6], [4001.3, 1670.4], [4001.5, 1658.2]], 3.2, "paint #e3d9c6", "metal #ddd2bd"); block([[4016.2, 1613.2], [4023.8, 1613.6], [4023.4, 1622.8], [4016, 1622.8]], 2.9, "paint #d9cfbd", "concrete #b7b2a7"); block([[3995.5, 1618], [4000.2, 1618], [4000, 1628], [3995.6, 1628]], 2.8, "paint #e6dbc6", "concrete #d9cfbd"); block([[4039.8, 1669], [4046.8, 1670], [4045.2, 1680.4], [4038.8, 1679.6]], 2.8, "metal #6b7071", "metal #9aa1a3"); block([[4044.4, 1748.8], [4042.6, 1757.2], [4046.8, 1761.4], [4052.2, 1752.4]], 2.8, "paint #d9cfbd", "concrete #a9a69c");
  // The aviary's sides are seen from both sides.
  { const c = [4020, 1721.8], q = (u, v) => [c[0] + u * cos(0.56) - v * sin(0.56), c[1] + u * sin(0.56) + v * cos(0.56)], g = ground(...c), P = (u, v, h) => { const [a, b] = q(u, v); return [a, g + h, -b]; }, U = 15.2, r = [[-U, -U], [U, -U], [U, U], [-U, U]]; lid(t, "dull #7f7355", r.map((p) => q(...p)), g + 0.15); r.forEach((a, i) => { const b = r[(i + 1) % 4], w = [P(...a, -0.2), P(...b, -0.2), P(...b, 8.4), P(...a, 8.4)]; t.quad("dull #57594b", ...w); t.quad("dull #57594b", ...w.reverse()); t.bar(RUST, P(...a, 8.5), P(...b, 8.5), 0.7, 0.42); }); t.bar(RUST, P(-U, 0, 8.5), P(U, 0, 8.5), 0.6, 0.4); t.bar(RUST, P(0, -U, 8.5), P(0, U, 8.5), 0.6, 0.4); }
  flat(Array.from({ length: 10 }, (_, k) => [4072.8 + 5.7 * cos((k / 10) * TAU), 1672.4 + 5.7 * sin((k / 10) * TAU)]), "concrete #bfae96", 0.5); flat([[3985, 1680.6], [3993.3, 1685.6], [3997.2, 1693.2], [3996.4, 1698], [3991.6, 1702], [3985, 1702.6], [3979, 1699], [3976.6, 1692.6], [3978.6, 1685.4]], BLUE, 0.3);
  for (const r of [[[3932.5, 1563.8], [3949, 1561.6], [3945, 1583.2], [3932, 1586.4]], [[3901.6, 1551.8], [3915.4, 1554.4], [3903.6, 1572], [3893, 1568.8]], [[3912.4, 1590.4], [3928, 1595.6], [3946.6, 1592], [3947.6, 1600.6], [3926, 1603.6], [3909.4, 1599.4]], [[3934, 1514], [3958, 1513.2], [3957.4, 1540], [3934, 1539]], [[3897, 1512], [3926, 1511.2], [3926, 1537], [3900, 1538]], [[3980.4, 1630.6], [3994.6, 1628], [3994.6, 1612], [3977.4, 1611.4]]]) flat(r, EARTH, 0.3);
  for (const w of [WALKS.west, WALKS.main.filter((_, i) => i % 2 === 0), WALKS.pond.filter((_, i) => i % 2 === 0)]) for (let i = 0; i + 1 < w.length; i++) { const q = ccw(strip(w[i], w[i + 1], 2.8)).map((p) => up3(p, 0.16)); t.quad(PAVE, ...q); }
  wall([ZOO[7], [3978, 1716.8], [4041.6, 1760.6]], "paint #a8705a", 2.3); wall([[4084.8, 1604.8], [4086, 1652], [4085.6, 1700.5]], CREAM, 2); wall([[4084.8, 1604.8], ZOO[2]], CREAM, 2);
  return t;
}

export function zoo(K) {
  const kit = tools(K), T = { ...kit, shape: K.shape, both: [kit.s] }; T.K_bench = (p, t) => K.bench(T.s, p, t, "concrete #d5d0c4"); const G = plants(T), { s, both, lay, walk, solid, up3, lerp, wallAlong, furnish, ground, mid } = T, walks = Object.values(WALKS);
  // Paved clearings first, then the walks over them.
  const CLEAR = [[[4028.4, 1663], [4025.6, 1666.2], [4027.6, 1672.4], [4030.4, 1674.5], [4036.4, 1670.4], [4033.4, 1664.8]], [[4034.7, 1676.8], [4029.6, 1676.4], [4031, 1681.1], [4029.6, 1686.3], [4035, 1688.6], [4037.6, 1686.6], [4037, 1681]], [[4060.8, 1676], [4057.6, 1677.4], [4054.6, 1682.3], [4057, 1687.4], [4062.6, 1685.6], [4062.4, 1680.4]]]; for (const r of CLEAR) for (const t of both) lay(t, r, r[0][0] > 4050 ? "stone #a48a70" : "concrete #aca192", 0.045);
  hall(T); rooms(T, G); sheds(T); cages(T); aviary(T, G);
  for (const [k, w] of Object.entries(WALKS)) walk(w, k === "aviary" || k === "cages" ? 1.8 : k === "west" ? 2.6 : 3, PAVE, "concrete #c3b7a5", { west: 0.05, main: 0.055, basin: 0.06, pond: 0.065, aviary: 0.07, cages: 0.05 }[k]);
  // The strip of bands on the river side of the hall, the entrance between its low walls.
  { const r = [[4053.6, 1753], [4060, 1757.6], [4068.6, 1763.4], [4062.6, 1771.4], [4059.6, 1773.2], [4050.6, 1769]]; for (const t of both) lay(t, r, PAVE, 0.055); for (const [a, b] of [[[4056.6, 1755.8], [4052.4, 1769.4]], [[4059.8, 1758.2], [4055.4, 1770.8]], [[4063.6, 1760.6], [4059.4, 1772.4]]]) lay(s, T.strip(a, b, 0.35), PALE, 0.075); wallAlong(both, [4054.3, 1754.4], [4048.6, 1766], BRICK, 2.4, 0.3); }
  for (const t of both) lay(t, [[4080.2, 1757.4], [4085, 1757.4], [4084.4, 1762.2], [4081.4, 1764.8]], PALE, 0.06);
  // The pond for water birds. The photo shows its curved blue channel on the southeast; the rest of its edge is hidden by trees.
  { const r = [[3985, 1680.6], [3989, 1684], [3993.3, 1685.6], [3996.4, 1689.2], [3997.2, 1693.2], [3996.4, 1698], [3991.6, 1702], [3985, 1702.6], [3979, 1699], [3976.6, 1692.6], [3978.6, 1685.4]], m = mid(r); solid.push(r); basin(T, r, "stone #c0b29d", 0.3, BLUE); const isle = Array.from({ length: 11 }, (_, k) => { const w = (k / 11) * TAU, o = 3 * (1 + 0.15 * sin(3 * w)); return [m[0] - 1 + o * cos(w), m[1] + 1 + 0.8 * o * sin(w)]; }), g = ground(...m); for (const t of both) t.skin("dull #a98d69", [0, 0.42].map((h) => isle.map(([x, y]) => [x, g + h, -y])), { cap: true });
    for (let k = 0; k < 5; k++) G.shrub([m[0] - 1 + 1.7 * cos(k * 1.3), m[1] + 1 + 1.4 * sin(k * 1.3)], 0.9, 1.7, k * 5.3); for (let k = 0; k < 16; k++) { const p = lerp(r[(k * 3) % r.length], m, 0.1 + 0.05 * hash(k)); G.reeds([p[0] + hash(k, 2) - 0.5, p[1] + hash(k, 3) - 0.5], 1.4, k); } rocks(T, [[m[0] + 2.2, m[1] + 0.4, 0.6], [m[0] - 3.8, m[1] + 2.6, 0.5], [3991.5, 1700.4, 0.7], [3980.4, 1698, 0.8]]);
    for (const [a, b] of [[r[1], r[2]], [r[2], r[3]], [r[3], r[4]], [r[4], r[5]]]) { const o = (p) => lerp(p, m, -0.07); T.railing(s, POST, up3(o(a), 0), up3(o(b), 0), 1.05, 1.6); } }
  // The small turquoise pool, in a yard with a low wall.
  yard(T, G, [[4014.6, 1642.6], [4023, 1642.2], [4023.4, 1655.4], [4015, 1655.6]], { wall: 0.7, high: 1.5, mesh: true, stones: [[4021.4, 1653.6, 0.8], [4020, 1654.4, 0.6]] }); basin(T, [[4016.4, 1644.6], [4019.4, 1643.8], [4021.4, 1645.6], [4021, 1650], [4018.8, 1652], [4016.6, 1650.4]], "stone #c9bda8", 0.35, "paint #76b9bd");
  // The pit of bare earth, seen in the photo.
  yard(T, G, [[4057.1, 1648.2], [4053.2, 1650.4], [4053.4, 1654.6], [4057.5, 1657.4], [4061.8, 1656.2], [4062.6, 1652.2]], { wall: 0.95, high: 2.3, stones: [[4056, 1652, 0.9], [4057.6, 1653, 0.6], [4060.4, 1654.6, 0.7]] });
  // Yards beside the mapped path and behind the long wall. That yards lie here is known, but not where each one ends.
  yard(T, G, [[3932.5, 1563.8], [3949, 1561.6], [3945, 1583.2], [3932, 1586.4], [3932.4, 1577]], { moat: true, shade: [3939.4, 1568.4, -7], stones: [[3941.6, 1578.6, 1.3], [3939.6, 1580, 0.9], [3937, 1574.6, 0.7]] });
  yard(T, G, [[3901.6, 1551.8], [3915.4, 1554.4], [3903.6, 1572], [3893, 1568.8]], { shade: [3904.4, 1557.2, 12], pool: [3900.4, 1565.6, 1.7], stones: [[3898, 1561, 1.1], [3899.4, 1559.6, 0.7]], mesh: true });
  yard(T, G, [[3912.4, 1590.4], [3928, 1595.6], [3946.6, 1592], [3947.6, 1600.6], [3926, 1603.6], [3909.4, 1599.4]], { shade: [3941, 1597.4, 5], pool: [3930, 1599.6, 1.6], stones: [[3918, 1596.6, 1.4], [3921, 1598.2, 0.8], [3915.4, 1598, 0.6]] });
  yard(T, G, [[3934, 1514], [3958, 1513.2], [3957.4, 1540], [3934, 1539]], { moat: true, shade: [3951, 1520, 90], pool: [3941, 1522, 2], stones: [[3939, 1532, 1.5], [3941.6, 1533.6, 1], [3950, 1534, 0.8], [3937.6, 1534.4, 0.8]] });
  yard(T, G, [[3897, 1512], [3926, 1511.2], [3926, 1537], [3900, 1538]], { shade: [3905, 1517.6, 0], pool: [3911, 1529, 2.1], stones: [[3920, 1531, 1.3], [3918, 1532.8, 0.8], [3903, 1532, 0.9]], mesh: true });
  yard(T, G, [[3980.4, 1630.6], [3994.6, 1628], [3994.6, 1612], [3977.4, 1611.4]], { shade: [3990, 1616.4, 0], pool: [3986.6, 1623, 1.7], stones: [[3982.6, 1619, 1.2], [3981.4, 1616.8, 0.8]] });
  // The edge: a red-brown wall along the river road, a cream one along the service road and the south, plain bars on the west.
  const road = [ZOO[7], [3919, 1675.8], [3978, 1716.8], [4030, 1753], [4041.6, 1760.6]], ROAD = "paint #a8705a"; for (let i = 0; i + 1 < road.length; i++) { wallAlong(both, road[i], road[i + 1], ROAD, 2.2, 0.24); const n = Math.round(T.len(road[i], road[i + 1]) / 5); for (let k = 0; k <= n; k++) { const p = lerp(road[i], road[i + 1], k / n); s.bar("paint #b98470", up3(p, -0.2), up3(p, 2.42), 0.42); } s.bar("paint #c79a86", up3(road[i], 2.24), up3(road[i + 1], 2.24), 0.36, 0.09); }
  // The white room beside the hall closes the gap by the ramp of the cycle bridge.
  for (const r of [[[4041.6, 1760.6], [4048.4, 1768.6], [4060, 1773.8], [4069.2, 1764.4]], [[4077.8, 1766], [4082.4, 1765.9]]]) T.fence(r, { wall: WALL, m: "metal #768180", gap: 0.2 });
  const service = [[4084.8, 1604.8], [4085.3, 1617], [4086.3, 1628.9], [4086, 1652], [4086, 1680], [4085.6, 1700.5]], low = [[4085.6, 1700.5], [4085.2, 1713.8], [4086.4, 1723.3], [4087.4, 1734.3], [4086.2, 1745.3], [4085, 1756.4]]; for (let i = 0; i + 1 < service.length; i++) { wallAlong(both, service[i], service[i + 1], CREAM, 2, 0.25); s.bar(CREAM_EDGE, up3(service[i], 2.03), up3(service[i + 1], 2.03), 0.36, 0.08); } for (let i = 0; i + 1 < low.length; i++) wallAlong(both, low[i], low[i + 1], CREAM_EDGE, 0.75, 0.3); wallAlong(both, [4085, 1756.4], [4080.6, 1757.2], CREAM_EDGE, 0.75, 0.3);
  wallAlong(both, service[0], ZOO[2], CREAM, 2, 0.25); s.bar(CREAM_EDGE, up3(service[0], 2.03), up3(ZOO[2], 2.03), 0.36, 0.08); wallAlong(both, [3997, 1628.8], [3980.6, 1631.8], "stone #b98f76", 1.3, 0.3);
  T.fence([ZOO[2], ZOO[3], ZOO[5], ZOO[6], ZOO[7]], { wall: WALL, m: "metal #768180", gap: 0.75, gates: [[[3963.9, 1554], 3]] }); T.gate([3963.9, 1554], [-1, 0], 3.6, WALL, 2.8);
  furnish(WALKS.west, 2.6, { lamps: 24, seats: 27 }); furnish(WALKS.main, 3, { lamps: 20, seats: 26 }); furnish(WALKS.basin, 3, { lamps: 21, seats: 29, side: -1 }); furnish(WALKS.pond, 3, { lamps: 20, seats: 24 });
  // Three broad trees that cover parts of the entrance's roofs in the photo.
  G.tree([4052.6, 1711.4], 10.5, 5.8, 1); G.tree([4085, 1699.8], 5.8, 2.7, 4); G.tree([4077.8, 1732.4], 5.4, 2.5, 7);
  // Palms and shrubs keep off the walks and the roofs.
  const near = (p, d) => walks.some((w) => w.some((a, i) => { if (!i) return false; const b = w[i - 1], l = T.len(a, b), t = max(0, min(1, ((p[0] - b[0]) * (a[0] - b[0]) + (p[1] - b[1]) * (a[1] - b[1])) / l / l)); return T.len(p, lerp(b, a, t)) < d; }));
  PALMS.forEach((p, k) => { if (near(p, 1.9) || !T.free(p)) { if (process.env.ZOO_LOOK) console.log("palm in the way", p); return; } G.palm(p, 10.4 + 3 * hash(k, 4), k * 1.3, 1.65 + 0.35 * hash(k, 9)); });
  for (const [n, w] of Object.entries(WALKS)) if (n !== "aviary" && n !== "cages") for (const side of [-1, 1]) T.steps(w, 4.4, (p, d) => { const o = side * (2.7 + 1.2 * hash(p[0], p[1])), q = [p[0] - d[1] * o, p[1] + d[0] * o]; if (hash(p[1], side) < 0.72 && !near(q, 2.35) && T.free(q) && !CLEAR.some((r) => T.holds(q, r))) G.shrub(q, 0.7 + 0.45 * hash(q[0]), 0.9 + 0.7 * hash(q[1]), p[0] + side); }, side > 0 ? 1.5 : 3.6);
  return { s, light: far(T), at: [4088.8, 1794] };
}

/** What stops people: the walls, the fenced yards, the cages and the closed buildings, as flat tops that lie just inside what the zoo's own model draws. That one is open, so people could walk through all of it. */
export function guard(K) {
  const s = K.shape(), light = K.shape(), houses = [], len = (a, b) => hypot(b[0] - a[0], b[1] - a[1]), lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), latlon = ([x, y]) => [K.LAT + y / K.KY, K.LON + x / K.KX].map((v) => Math.round(v * 1e7) / 1e7), bottom = (r) => min(...r.map((p) => K.ground(...p)));
  const top = (ring, h, m, stop = ring) => { for (const t of [s, light]) K.lid(t, m, K.ccw(ring), h); houses.push(K.ccw(stop).map(latlon)); };
  /** Along a wall or a rail, in pieces that follow the slope. `high` is just under its top. The outline is 0.8 m wide, because the walking code looks for a wall 0.4 m past its edge. */
  const along = (pts, high, m = WALL, wide = 0.2) => { for (let i = 0; i + 1 < pts.length; i++) { const [a, b] = [pts[i], pts[i + 1]], l = len(a, b), n = max(1, Math.ceil(l / 9)), d = [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; for (let k = 0; k < n; k++) { const p = plus(lerp(a, b, k / n), d, -0.06), q = plus(lerp(a, b, (k + 1) / n), d, 0.06), four = (w) => { const o = [(-d[1] * w) / 2, (d[0] * w) / 2]; return [plus(p, o, -1), plus(q, o, -1), plus(q, o), plus(p, o)]; }; top(four(wide), bottom([p, q]) + high, m, four(0.8)); } } };
  const around = (r, high, m, wide) => along([...r, r[0]], high, m, wide), solid = (r, high, m = "concrete #b7b2a7") => { const c = r.reduce((n, p) => [n[0] + p[0] / r.length, n[1] + p[1] / r.length], [0, 0]); top(r.map((p) => lerp(p, c, 0.03)), K.ground(...c) + high, m); };
  // The edge of the grounds. The way in is by the hall, and the mapped path has its gate in the west.
  along([ZOO[7], [3919, 1675.8], [3978, 1716.8], [4030, 1753], [4041.6, 1760.6]], 2.05, "paint #a8705a"); along([[4041.6, 1760.6], [4048.4, 1768.6], [4060, 1773.8], [4069.2, 1764.4]], 2.1, "metal #768180", 0.24); along([[4077.8, 1766], [4082.4, 1765.9]], 2.1, "metal #768180", 0.24);
  along([[4085.6, 1700.5], [4086, 1680], [4086, 1652], [4086.3, 1628.9], [4085.3, 1617], [4084.8, 1604.8], ZOO[2]], 1.85, CREAM); along([[4085.6, 1700.5], [4085.2, 1713.8], [4086.4, 1723.3], [4087.4, 1734.3], [4086.2, 1745.3], [4085, 1756.4]], 0.7, CREAM_EDGE, 0.2);
  along([ZOO[2], lerp(ZOO[2], ZOO[3], 0.455)], 2.1, "metal #768180", 0.24);
  along([lerp(ZOO[2], ZOO[3], 0.515), ZOO[3], ZOO[5], ZOO[6], ZOO[7]], 2.1, "metal #768180", 0.24);
  // Yards, the pond's rail and the cages.
  for (const [r, high] of [[[[4014.6, 1642.6], [4023, 1642.2], [4023.4, 1655.4], [4015, 1655.6]], 1.4], [[[4057.1, 1648.2], [4053.2, 1650.4], [4053.4, 1654.6], [4057.5, 1657.4], [4061.8, 1656.2], [4062.6, 1652.2]], 2.2], [[[3932.5, 1563.8], [3949, 1561.6], [3945, 1583.2], [3932, 1586.4], [3932.4, 1577]], 1.2], [[[3901.6, 1551.8], [3915.4, 1554.4], [3903.6, 1572], [3893, 1568.8]], 2.5], [[[3912.4, 1590.4], [3928, 1595.6], [3946.6, 1592], [3947.6, 1600.6], [3926, 1603.6], [3909.4, 1599.4]], 2.5], [[[3934, 1514], [3958, 1513.2], [3957.4, 1540], [3934, 1539]], 1.2], [[[3897, 1512], [3926, 1511.2], [3926, 1537], [3900, 1538]], 2.5], [[[3980.4, 1630.6], [3994.6, 1628], [3994.6, 1612], [3977.4, 1611.4]], 2.5]]) around(r, high, high < 1.3 ? POST : BARS, 0.2);
  solid([[4039.8, 1669], [4046.8, 1670], [4045.2, 1680.4], [4038.8, 1679.6]], 2.4, "metal #6b7071");
  // The closed buildings. The hall, the ribbed roof and the orange one are open below.
  for (const [r, high] of [[[[4059.9, 1700.3], [4050, 1721.6], [4063.6, 1727.9], [4074.2, 1710.5]], 4.9], [[[4076, 1705.7], [4069.9, 1715.6], [4075.3, 1718.8], [4081.3, 1709.1]], 3.2], [[[4016.2, 1613.2], [4023.8, 1613.6], [4023.4, 1622.8], [4016, 1622.8]], 2.7], [[[3995.5, 1618], [4000.2, 1618], [4000, 1628], [3995.6, 1628]], 2.5], [[[4057, 1603.6], [4069.4, 1603.6], [4069, 1606.6], [4057, 1606.2]], 2.5], [[[4044.4, 1748.8], [4042.6, 1757.2], [4046.8, 1761.4], [4052.2, 1752.4]], 2.6], [[[4070.5, 1762.1], [4069.2, 1764.1], [4075.8, 1767.3], [4077.6, 1765.9]], 3.6]]) solid(r, high);
  return { s, light, houses, at: [4088.8, 1794] };
}
