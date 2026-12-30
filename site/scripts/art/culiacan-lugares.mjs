// Everyday places of Culiacán: chain shops, fuel stations, supermarkets, schools, clinics, shopping plazas, dealerships, public offices and bus stops.
// Each has a map id of its own, and OpenStreetMap itself says what it is. Outlines are from OpenStreetMap and Overture Maps (ODbL), heights from Google Open Buildings 2.5D Temporal (CC BY 4.0).
// Colors follow openly licensed photos where a note names one, and are plain estimates elsewhere. Names, logos, lettering and advertising are left out. Keep them so.
// culiacan.mjs draws them with the landmarks: node site/scripts/art/culiacan.mjs [model id ...]
import { readFileSync } from "node:fs";

const { min, max } = Math, data = (f) => JSON.parse(readFileSync(new URL(`./culiacan-${f}.json`, import.meta.url), "utf8"));

/** Every everyday place as an entry of `ALL` in culiacan.mjs. */
export function everyday(KIT) {
const { BLOCKS, PAINTS, STREETS, aisles, area, away, back, besideLine, block, car, carPark, ccw, court, ground, holds, len, lerp, lid, midOf, openRing, parapet, pave, photo, shape, sidesOf, up3, xy } = KIT;

// ---------------------------------------------------------------- Supermarkets
/** Outlines, car parks and aisles are the map's. The side with the car park is the front. A chain without an openly licensed photo has a plain, typical look. */
const CHAIN = {
  walmart: { wall: "paint #cfb08a", low: "paint #a98c6b", band: "paint #6f98a8", porch: "paint #d8bd99", rim: "paint #e4d3b8", shade: ["paint #b8473d", "paint #35598c"] },
  soriana: { wall: "paint #e2d6bd", low: "paint #b3a184", band: "paint #b7b8b6", porch: "paint #ece6d8", rim: "paint #c9bda6", shade: ["metal #c9cac5", "metal #c9cac5"] },
}, PLAIN_STORE = { wall: "paint #e6e2d8", low: "paint #b7b0a3", band: "paint #a3a6a3", porch: "paint #d9d4c8", rim: "paint #f0eee6", shade: ["metal #c3c5c1", "metal #c3c5c1"] };
const meters = (ring) => ccw(ring.map(xy));
/** A roof shaped like a tent over a box: its ridge runs outward from the wall. */
function gable(t, m, P, t0, t1, o0, o1, h, up) { const c = (t0 + t1) / 2, from = P(c, (o0 + o1) / 2, h - 3), q = [P(t0, o0, h), P(t0, o1, h), P(t1, o1, h), P(t1, o0, h)], r = [P(c, o0, h + up), P(c, o1, h + up)]; away(t, m, from, q[0], q[1], r[1], r[0]); away(t, m, from, q[3], q[2], r[1], r[0]); away(t, m, from, q[1], q[2], r[1], r[1]); away(t, m, from, q[0], q[3], r[0], r[0]); }
function store(e) {
  const s = shape(), light = shape(), both = [s, light], C = (CHAIN[e.brand] ?? PLAIN_STORE), r = meters(e.ring), all = r.map((p) => ground(...p)), low = min(...all) - 0.6, mean = all.reduce((a, b) => a + b, 0) / all.length, sides = sidesOf(r), f = e.front;
  const fronts = sides.filter((q) => q.l > 8 && q.n[0] * f[0] + q.n[1] * f[1] > 0.85), main = [...(fronts.length ? fronts : sides)].sort((a, b) => b.l - a.l)[0];
  const G = max(ground(...main.a), ground(...main.b), ground(...lerp(main.a, main.b, 0.5))), H = max(mean + (e.top ?? 8.5), G + 5.2, max(...all) + 3), K = min(1.2, max(0.72, (H - G) / 9.5)), ring = (h) => r.map((p) => [p[0], h, -p[1]]);
  for (const t of both) { t.skin(C.wall, [ring(low), ring(H + 0.5)], { cap: false }); lid(t, "concrete #cfccc4", r, H); for (const q of sides) if (q.l > 1.5) t.bar(C.rim, q.P(0, 0, H + 0.4), q.P(q.l, 0, H + 0.4), 0.4, 0.8); }
  for (const q of sides) {
    if (q.l < 3) continue; const g = max(ground(...q.a), ground(...q.b)), front = fronts.includes(q);
    s.quad(C.low, ...[q.P(0, 0.06, low), q.P(q.l, 0.06, low), q.P(q.l, 0.06, g + 1.1), q.P(0, 0.06, g + 1.1)]);
    for (let k = 1; k < q.l / 7; k++) if (H - g > 2) s.bar(C.low, q.P((k * q.l) / Math.ceil(q.l / 7), 0.04, g + 1), q.P((k * q.l) / Math.ceil(q.l / 7), 0.04, H), 0.14, 0.12);
    if (front && q !== main && q.l > 14) { // Shops beside the store: glass under a canopy, with plain panels above.
      for (const t of both) { block(t, "glass #46525a", q.P, 1, 0.05, q.l - 1, 0.14, g, g + 3.1); block(t, C.porch === C.band ? "paint #d9d4c8" : C.porch, q.P, 0.4, 0, q.l - 0.4, 2.4, g + 3.4, g + 3.9); }
      const n = Math.floor(q.l / 11), hues = ["paint #8f9fae", "paint #b88f6c", "paint #d8d3c6", "paint #7f8c7a", "paint #c7a35a"]; for (let k = 0; k < n; k++) block(s, hues[(k * 3 + e.key.length) % 5], q.P, (k + 0.12) * (q.l / n), 0.05, (k + 0.88) * (q.l / n), 0.3, g + 4.2, min(H - 0.3, g + 6)); for (let k = 0; k <= n; k++) s.bar(C.low, q.P(min(q.l - 0.5, max(0.5, (k * q.l) / n)), 2.1, g - 0.3), q.P(min(q.l - 0.5, max(0.5, (k * q.l) / n)), 2.1, g + 3.4), 0.3);
    }
    if (q.n[0] * f[0] + q.n[1] * f[1] < -0.85 && q.l > 24) for (let k = 0; k < 3; k++) { block(s, "metal #8b9092", q.P, q.l * 0.3 + k * 5.4, 0.05, q.l * 0.3 + k * 5.4 + 3.4, 0.2, g + 0.9, g + 4.3); block(s, "paint #3a3d3f", q.P, q.l * 0.3 + k * 5.4 - 0.3, 0.05, q.l * 0.3 + k * 5.4 + 3.7, 0.7, g + 0.2, g + 0.9); }
  }
  // The front: a deep porch with doors behind it, a plain colored panel above, and a tall porch over each way in.
  const mid = main.l / 2, span = min(main.l - 2, 120), t0 = max(1, mid - span / 2), t1 = min(main.l - 1, t0 + span), P = (t, o, h) => main.P(t, o, G + h * K), w = t1 - t0, top = (H - G) / K;
  for (const t of both) {
    block(t, "glass #30383d", P, t0 + 0.6, 0.06, t1 - 0.6, 0.16, 0, 3.9); block(t, "paint #dcd7cc", P, t0, 0, t1, 3.6, 4, 4.5); block(t, C.rim, P, t0 - 0.05, 3.5, t1 + 0.05, 3.75, 3.9, 4.7);
    const a = t0 + w * (e.brand === "soriana" ? 0.3 : 0.16), b = t1 - w * (e.brand === "soriana" ? 0.3 : 0.16); block(t, C.band, P, a, 0, b, 0.9, 4.7, top + (e.brand === "soriana" ? 2.6 : 1.5));
    const wide = min(12, max(6, w * 0.13)), ways = w < 40 ? [mid] : e.brand === "soriana" ? [t0 + w * 0.2, t0 + w * 0.8] : [t0 + w * 0.12, t0 + w * 0.88];
    for (const c of ways) { const h = min(top + 0.4, 7.6), x0 = max(t0, c - wide / 2), x1 = min(t1, c + wide / 2); for (const [q0, q1] of [[x0, x0 + 1.3], [x1 - 1.3, x1]]) block(t, C.porch, P, q0, 0, q1, 5.4, -0.4 / K, h); block(t, C.porch, P, x0, 0, x1, 5.4, 4.4, h); if (e.brand === "walmart" || e.brand === "soriana") gable(t, e.brand === "soriana" ? "metal #cfd2d1" : C.wall, P, x0 - 0.4, x1 + 0.4, 0, 5.8, h, 2.1); }
  }
  for (let t = t0 + 3; t < t1; t += 6.8) s.bar(C.low, P(t, 3.2, -0.3), P(t, 3.2, 4), 0.42); for (let t = t0 + 2; t < t1 - 1; t += 2.4) s.bar("metal #9aa2a5", P(t, 0.2, 0), P(t, 0.2, 3.9), 0.08); s.bar("metal #9aa2a5", P(t0 + 0.6, 0.2, 2.6), P(t1 - 0.6, 0.2, 2.6), 0.08);
  for (let t = t0 + w * 0.3; t < t0 + w * 0.7; t += 0.95) s.bar("metal #8f979a", P(t, 2.2, 0.55), P(t + 0.4, 2.2, 0.55), 0.5, 0.7); // Rows of trolleys.
  // The roof: skylights in rows, and machines.
  { const U = main.u, N = [-main.n[0], -main.n[1]], inner = (p) => [[4, 0], [-4, 0], [0, 4], [0, -4]].every(([x, y]) => holds([p[0] + x, p[1] + y], r)); let n = 0; const big = Math.sqrt(area(r)) / 7, gap = max(9, big); for (let v = 8; v < 260; v += gap) for (let t = -120; t < main.l + 120; t += gap) { const p = [main.a[0] + U[0] * t + N[0] * v, main.a[1] + U[1] * t + N[1] * v]; if (!inner(p)) continue; n++; const Q = (a, b, h) => [p[0] + U[0] * a + N[0] * b, H + h, -(p[1] + U[1] * a + N[1] * b)]; if (n % 3) block(s, "paint #eef2f2", Q, -1.6, -0.7, 1.6, 0.7, 0.02, 0.35); else { block(s, "metal #a9aeb0", Q, -1.5, -1.1, 1.5, 1.1, 0.02, 1.5); block(s, "metal #5c6163", Q, -0.6, -0.6, 0.6, 0.6, 1.5, 1.62); } } }
  return { s, light, at: midOf(r) };
}
/** A store's car park with the flat shades the satellites show over its bays. */
function storeLot(e, l) {
  const lot = openRing(l.ring), m = meters(lot), C = (CHAIN[e.brand] ?? PLAIN_STORE), ways = l.ways.length ? l.ways : aisles(m).map((q) => q.map(back)), o = carPark({ lot, ways: ways.map((line) => ({ aisle: true, line })), building: e.ring }, { cars: 0.45, trees: 12, solid: l.solid });
  l.shades.forEach((ring, k) => { const q = meters(ring), g = max(...q.map((p) => ground(...p))), long = sidesOf(q).sort((a, b) => b.l - a.l)[0], at = (h) => q.map((p) => [p[0], g + h, -p[1]]); for (const t of [o.s, o.light]) t.skin(C.shade[k % 2], [at(3), at(3.14)], { base: true }); const deep = area(q) / long.l; for (let t = 1; t < long.l; t += 7.5) for (const v of [-0.6, -deep + 0.6]) { const p = long.flat(t, v); if (holds(p, q)) o.s.bar("metal #8d9294", up3(p), [p[0], g + 3, -p[1]], 0.16); } });
  return { ...o, at: midOf(m) };
}

// ---------------------------------------------------------------- Chain shops
const SHOPS = data("shops");
/** The band over the glass and the line under it, the walls of a shop of its own, and the widest front on a shared building. */
const LOOKS = {
  oxxo: { band: "paint #c4333a", line: "paint #5f625d", wall: "paint #73766f", wide: 13 },
  coppel: { band: "paint #34459a", line: "paint #34459a", upper: "paint #ecc62f", wall: "paint #e6e4dd", wide: 34 },
}, PLAIN_SHOP = { band: "paint #8f8c85", line: "paint #dedad0", wall: "paint #e5e0d4", wide: 14 };
/** Which side of a building looks at the nearest street from a spot in it. */
function facing(r, p) { const near = STREETS.map((q) => ({ q, far: besideLine(p, q.line).far })).sort((a, b) => a.far - b.far)[0], S = (v) => besideLine(v, near.q.line).far; return { near, side: sidesOf(r).filter((e) => e.l > 4.5).map((e) => ({ e, far: S(e.flat(e.l / 2, 3)) - min(e.l, 12) * 0.35 + toSide(p, e) * 0.5 + (BLOCKS.some((b) => holds(e.flat(e.l / 2, 4), b)) ? 40 : 0) })).sort((a, b) => a.far - b.far)[0]?.e }; }
const toSide = (p, e) => len(p, e.flat(min(e.l, max(0, (p[0] - e.a[0]) * e.u[0] + (p[1] - e.a[1]) * e.u[1])), 0));
/** One shop of a chain. A shop with an outline of its own is drawn whole, and the others get their front on the building that holds them. */
const chainShop = (key, o) => () => {
  const s = shape(), light = shape(), both = [s, light], L = LOOKS[key] ?? PLAIN_SHOP;
  /** Glass, posts, a door and the colored band along part of a wall. `upper` is a second band, high on the wall, over a lower canopy. */
  const front = (q, t0, t1, G, top, own = false) => {
    const P = (t, o, h) => q.P(t, o, G + h), low = L.upper ? 3.3 : 3.1, high = L.upper ? 3.9 : 4.2, out = L.upper ? 1.5 : 0.5; for (const t of both) { block(t, "glass #3a474c", P, t0 + 0.4, 0.04, t1 - 0.4, 0.14, 0.5, 2.9); block(t, L.band, P, t0, 0, t1, out, low, high); if (!L.upper) block(t, L.line, P, t0, 0, t1, out + 0.04, low - 0.2, low); }
    if (L.upper && top > 5.4) { const h = own ? top - 0.6 : min(top - 0.3, 6.4); for (const t of both) block(t, L.upper, P, t0 + 0.3, 0, t1 - 0.3, 0.22, h - 1.5, h); }
    if (!L.upper) block(s, L.line, P, t0, 0, t1, 0.54, 4.2, 4.3);
    block(s, "paint #d8d2c5", P, t0, 0, t1, 0.18, -0.4, 0.5); for (let t = t0 + 0.4; t <= t1 - 0.3; t += 1.5) s.bar("metal #b7bdbf", P(t, 0.17, 0.5), P(t, 0.17, 2.9), 0.07); const d = (t0 + t1) / 2; block(s, "glass #26323a", P, d - 0.95, 0.1, d + 0.95, 0.2, 0.05, 2.5); for (const k of [-0.95, 0, 0.95]) s.bar("metal #d5d9da", P(d + k, 0.24, 0.05), P(d + k, 0.24, 2.5), 0.06);
  };
  const whole = (r, p, top) => {
    const { side } = facing(r, p), H = L.upper ? min(12, max(6.4, top ?? 7.5)) : 4.3, G = max(...r.map((q) => ground(...q))), low = min(...r.map((q) => ground(...q))) - 0.6, up = (h) => r.map((q) => [q[0], h, -q[1]]); for (const t of both) { t.skin(L.wall, [up(low), up(G + H)], { cap: false }); lid(t, "concrete #d3d0c8", r, G + H); parapet([t], r, G + H, L.wall, 0.45); } if (!side) return;
    for (const q of sidesOf(r)) if (len(q.a, side.a) + len(q.b, side.b) > 0.1 && q.l > 3) { const P = (t, o, h) => q.P(t, o, G + h), far = q.n[0] * side.n[0] + q.n[1] * side.n[1] > -0.5; if (far) for (const t of both) if (L.upper) block(t, L.upper, P, 0, 0, q.l, 0.1, H - 2, H - 0.6); else block(t, L.band, P, 0, 0, q.l, 0.08, 3.1, 4.2); if (far && !L.upper) block(s, L.line, P, 0, 0, q.l, 0.1, 2.9, 3.1); s.bar("paint #cfc6b2", q.P(0, 0.04, G + 0.25), q.P(q.l, 0.04, G + 0.25), 0.1, 0.5); }
    front(side, 0.2, side.l - 0.2, max(ground(...side.a), ground(...side.b)), H, true); const m = midOf(r); if (holds(m, r)) { s.box("metal #aab0b2", m[0], -m[1], 1.6, 1.2, G + H, G + H + 0.9); s.box("metal #aab0b2", m[0] + 2.4, -m[1], 1.2, 1.2, G + H, G + H + 0.8); }
  };
  const p = xy(o.at);
  if (o.ring) { whole(meters(o.ring), p, o.top); return { s, light, at: p }; }
  const { side: q } = facing(meters(o.host), p); if (!q) throw new Error(`${o.name} has no wall for its front`);
  const w = min(L.wide, q.l - 0.4), t = min(q.l - w - 0.2, max(0.2, (p[0] - q.a[0]) * q.u[0] + (p[1] - q.a[1]) * q.u[1] - w / 2)); front(q, t, t + w, max(ground(...q.flat(t, 0.5)), ground(...q.flat(t + w, 0.5))), o.top ?? 4.5);
  // The map presses everything below the ground of a model's own spot flat onto the street, so the spot is at the front and not in the middle of the building.
  return { s, light, at: q.flat(t + w / 2, 0.5) };
};

// ---------------------------------------------------------------- Schools, universities, hospitals and clinics
/** The map's blocks and streets by squares of 60 m, so a spot is compared only with what is near it. */
const squares = (lines) => { const all = new Map(); lines.forEach((l, i) => { const b = [0, 1].flatMap((k) => [min(...l.map((p) => p[k])), max(...l.map((p) => p[k]))].map((v) => Math.floor(v / 60))); for (let x = b[0]; x <= b[1]; x++) for (let y = b[2]; y <= b[3]; y++) { const k = `${x},${y}`; all.get(k)?.push(i) ?? all.set(k, [i]); } }); return ([x, y], r = 0) => { const out = new Set(); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) for (const i of all.get(`${Math.floor(x / 60) + a},${Math.floor(y / 60) + b}`) ?? []) out.add(i); return [...out]; }; };
const blocksAt = squares(BLOCKS), streetsAt = squares(STREETS.map((o) => o.line)), built = (p) => blocksAt(p).some((i) => holds(p, BLOCKS[i])), onStreet = (p, more = 0, least = 0) => streetsAt(p, 1).some((i) => STREETS[i].w > least && besideLine(p, STREETS[i].line).far < STREETS[i].w + more);
/** Estimated colors: walls, the painted band along the foot of the wall, and the edge of the roof. */
const SCHEMES = [["#ece7da", "#2f5f8f"], ["#efe9dc", "#8a2f36"], ["#e9e6dc", "#3f7a55"], ["#f0ebe0", "#c07a35"], ["#e6e0d2", "#4a5d74"], ["#f1ede4", "#a8483a"], ["#eae4d4", "#6a7f3f"]].map((p) => p.map((c) => `paint ${c}`));
/** A classroom hall: rows of windows between posts, a painted foot, and open corridors with railings along its longest side. */
function classrooms(s, light, r, top, [wall, trim], { side: chosen, plain = false } = {}) {
  const gs = r.map((q) => ground(...q)), G = max(...gs), low = min(...gs) - 0.6, H = min(max(3.3, top ?? 3.6), 48), floors = max(1, Math.round(H / 3.6)), storey = (H - 0.3) / floors, up = (h) => r.map((q) => [q[0], h, -q[1]]), sides = sidesOf(r), long = max(...sides.map((q) => q.l)), main = chosen ?? sides.find((q) => q.l === long);
  for (const t of [s, light]) { t.skin(wall, [up(low), up(G + H)], { cap: false }); lid(t, "concrete #aaa59a", r, G + H); parapet([t], r, G + H, trim, 0.4); }
  for (const q of sides) {
    if (q.l < 4) continue; const P = (t, o, h) => q.P(t, o, G + h), open = !plain && q.a[0] === main.a[0] && q.a[1] === main.a[1] && q.l > 9, n = max(1, Math.round(q.l / 4.5)), gap = q.l / n;
    if (q.l > 5) block(s, trim, P, 0, 0, q.l, 0.05, 0.1, 0.95);
    for (let k = 0; k < floors; k++) {
      const y = k * storey, h0 = y + 1.15, h1 = y + min(storey - 0.45, 2.75); if (h1 - h0 < 0.5 || q.l < 6) continue; block(light, "glass #46545c", P, 0.6, 0, q.l - 0.6, 0.06, h0, h1);
      for (let j = 0; j < n; j++) { const a = j * gap + 0.45, b = (j + 1) * gap - 0.45; block(s, "glass #46545c", P, a, 0, b, 0.06, h0, h1); s.bar("metal #dfe2e2", P((a + b) / 2, 0.08, h0), P((a + b) / 2, 0.08, h1), 0.06); if (open && j % 2 === 0) block(s, trim, P, a, 0.02, a + 1, 0.09, y + 0.05, y + min(storey - 0.5, 2.3)); }
      if (open && k) { for (const t of [s, light]) block(t, "concrete #c9c4b8", P, 0, 0, q.l, 1.9, y - 0.2, y); s.bar(trim, P(0, 1.85, y + 1), P(q.l, 1.85, y + 1), 0.07); s.bar(trim, P(0, 1.85, y + 0.55), P(q.l, 1.85, y + 0.55), 0.05); for (let t = 0; t <= q.l + 0.1; t += max(1.5, q.l / Math.ceil(q.l / 1.5))) s.bar(trim, P(min(t, q.l), 1.85, y), P(min(t, q.l), 1.85, y + 1), 0.05); }
    }
    for (let j = 0; j <= n; j++) { const t = min(q.l - 0.15, max(0.15, j * gap)); if (q.l > 6) s.bar("concrete #c9c4b8", P(t, 0.1, 0), P(t, 0.1, H - 0.3), 0.3); if (open && j % 2 === 0) s.bar("concrete #c9c4b8", P(t, 1.8, 0), P(t, 1.8, H - 0.1), 0.25); }
    if (open) for (const t of [s, light]) block(t, "concrete #d1cdc3", P, 0, 0, q.l, 2.2, H - 0.2, H);
  }
  const c = midOf(r); if (area(r) > 90 && holds(c, r)) for (const [d, w, m] of [[-1.6, 1.1, "paint #3a3d40"], [1.6, 1, "metal #aab0b2"]]) { const p = [c[0] + main.u[0] * d * 1.6, c[1] + main.u[1] * d * 1.6]; if (holds(p, r)) s.box(m, p[0], -p[1], w, w, G + H, G + H + 1.1); }
}
/** The wall around a plot, with a wide gate under a painted beam on the side of the nearest street. */
function schoolFence(s, light, plot, [wall, trim], solid) {
  const { side } = facing(plot, midOf(plot)), gate = side && { a: side.a, t: side.l / 2 };
  for (const q of sidesOf(plot)) {
    if (q.l < 1) continue; const own = gate && q.a[0] === gate.a[0] && q.a[1] === gate.a[1] && q.l > 12, runs = own ? [[0, gate.t - 3], [gate.t + 3, q.l]] : [[0, q.l]];
    for (const [t0, t1] of runs) { const n = max(1, Math.round((t1 - t0) / 12)); for (let i = 0; i < n; i++) {
      const a = lerp([t0], [t1], i / n)[0], b = lerp([t0], [t1], (i + 1) / n)[0], g = (t) => ground(...q.flat(t, 0)), hi = solid ? 2.3 : 0.7;
      if (built(q.flat((a + b) / 2, 0.3)) || onStreet(q.flat((a + b) / 2, 0), 0, 1.5)) continue;
      for (const t of [s, light]) t.bar(solid ? wall : trim, q.P(a, 0, g(a) + hi / 2 - 0.15), q.P(b, 0, g(b) + hi / 2 - 0.15), 0.2, hi + 0.3);
      if (!solid) { for (const h of [0.95, 2.1]) s.bar("metal #e4e6e6", q.P(a, 0, g(a) + h), q.P(b, 0, g(b) + h), 0.05); for (let t = a; t < b; t += 0.6) s.bar("metal #e4e6e6", q.P(t, 0, g(t) + 0.6), q.P(t, 0, g(t) + 2.15), 0.03); }
    } }
    if (own) { const g = max(ground(...q.flat(gate.t - 3, 0)), ground(...q.flat(gate.t + 3, 0))), P = (t, o, h) => q.P(gate.t + t, o, g + h); for (const t of [s, light]) { for (const k of [-1, 1]) t.bar(wall, P(k * 3.3, 0, -0.3), P(k * 3.3, 0, 3.6), 0.7); t.bar(trim, P(-3.7, 0, 3.9), P(3.7, 0, 3.9), 0.8, 0.6); } for (const k of [-1, 1]) for (let i = 0; i <= 6; i++) { const p = k * 2.95, o = -i * 0.45; s.bar("metal #4b5053", P(p, o, 0.1), P(p, o, 2.3), 0.05); } }
  }
}
/** Hospitals keep pale walls, and a band in the color their institution is known for. */
/** Hospitals and clinics have one pale, estimated look. */
const CARE = ["paint #f0eee8", "paint #6f94a8"];
const school = (e, i) => () => {
  const s = shape(), light = shape(), care = e.kind === "h", paint = care ? CARE : SCHEMES[i % SCHEMES.length], rings = e.buildings.map((b) => ({ ...b, r: ccw(meters(b.ring)) })), plot = e.plot && ccw(meters(e.plot)), heart = plot ? midOf(plot) : midOf(rings[0].r);
  rings.forEach((b, k) => { const alone = !plot && !k, { side } = alone ? facing(b.r, xy(e.at)) : {}; classrooms(s, light, b.r, b.top, paint, alone ? { side, plain: true } : { plain: care });
    // A school without a plot on the map has its door on the street: a canopy, a wide glass door and steps.
    if (alone && side) { const g = max(ground(...side.a), ground(...side.b)), m = side.l / 2, w = min(3.2, side.l / 2 - 0.3), P = (t, o, h) => side.P(m + t, o, g + h); for (const t of [s, light]) block(t, paint[1], P, -w, 0, w, 1.8, 2.9, 3.4); block(s, "glass #2c3940", P, -w * 0.6, 0.04, w * 0.6, 0.16, 0.05, 2.6); for (const d of [-0.6, 0, 0.6]) s.bar("metal #dfe2e2", P(d * w, 0.2, 0.05), P(d * w, 0.2, 2.6), 0.08); for (const d of [-1, 1]) s.bar("concrete #c9c4b8", P(d * (w - 0.15), 1.6, -0.2), P(d * (w - 0.15), 1.6, 2.9), 0.2); } });
  for (const [kind, ring] of e.courts ?? []) for (const t of [s, light]) court(t, ring, kind);
  if (plot) schoolFence(s, light, plot, paint, e.kind === "c");
  return { s, light, at: heart };
};

// ---------------------------------------------------------------- Fuel stations and dealerships
/** The band around a canopy and the line under it. */
const PUMPS = { pemex: ["#1f7a4a", "#b5363a"], chevron: ["#1f4f8f", "#f1efe9"] }, NO_PUMPS = ["#a9aca8", "#6f7674"];
/** The narrowest box around an outline along its longest side: its middle, direction and half sizes. */
function boxOf(r) { const q = sidesOf(r).reduce((a, b) => (b.l > a.l ? b : a)), t = r.map((p) => (p[0] - q.a[0]) * q.u[0] + (p[1] - q.a[1]) * q.u[1]), v = r.map((p) => (p[0] - q.a[0]) * q.n[0] + (p[1] - q.a[1]) * q.n[1]), [t0, t1, v0, v1] = [min(...t), max(...t), min(...v), max(...v)], c = q.flat((t0 + t1) / 2, (v0 + v1) / 2); return { c, u: q.u, n: q.n, L: (t1 - t0) / 2, W: (v1 - v0) / 2, at: (a, b) => [c[0] + q.u[0] * a + q.n[0] * b, c[1] + q.u[1] * a + q.n[1] * b] }; }
const fuel = (o) => () => {
  const s = shape(), light = shape(), both = [s, light];
  const [band, line] = (PUMPS[o.brand] ?? NO_PUMPS).map((c) => `paint ${c}`);
  o.canopies.forEach((ring, first) => {
    const b = boxOf(ccw(meters(ring))), g = max(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => ground(...b.at(x * b.L, y * b.W)))), P = (t, v, h) => { const [x, y] = b.at(t, v); return [x, g + h, -y]; }, H = 5.1, W = b.W, L = b.L;
    for (const t of both) { t.skin("paint #f1efe9", [H, H + 0.85].map((h) => [[-L, -W], [L, -W], [L, W], [-L, W]].map(([x, y]) => P(x, y, h))), { base: true }); for (const k of [-1, 1]) { t.bar(band, P(-L - 0.05, k * (W + 0.04), H + 0.5), P(L + 0.05, k * (W + 0.04), H + 0.5), 0.12, 0.72); t.bar(band, P(k * (L + 0.04), -W, H + 0.5), P(k * (L + 0.04), W, H + 0.5), 0.12, 0.72); t.bar(line, P(-L, k * (W + 0.09), H + 0.05), P(L, k * (W + 0.09), H + 0.05), 0.1, 0.2); } }
    pave(s, ccw([[-L, -W], [L, -W], [L, W], [-L, W]].map(([x, y]) => b.at(x, y))), "concrete #b9b5ab", 0.07); const n = max(1, Math.round((2 * L - 2) / 7)), rows = W > 7 ? [-W / 2, W / 2] : [0];
    for (const v of rows) for (let i = 0; i < n; i++) {
      const t = -L + ((i + 0.5) * 2 * L) / n; for (const q of both) q.bar("paint #e4e2dc", P(t, v, -0.2), P(t, v, H), 0.4); s.bar("concrete #d9d5ca", P(t - 1.9, v, 0.14), P(t + 1.9, v, 0.14), 1.1, 0.24);
      for (const d of [-1.1, 1.1]) { s.bar("paint #eceae4", P(t + d - 0.35, v, 1), P(t + d + 0.35, v, 1), 0.5, 1.5); s.bar(band, P(t + d - 0.36, v, 1.95), P(t + d + 0.36, v, 1.95), 0.54, 0.4); s.bar("glass #2b343a", P(t + d - 0.2, v, 1.4), P(t + d + 0.2, v, 1.4), 0.54, 0.32); } for (const d of [-2, 2]) s.bar(line, P(t + d, v, 0), P(t + d, v, 0.8), 0.12);
      s.bar("lamp #fff4dc", P(t - 1, v, H - 0.05), P(t + 1, v, H - 0.05), 0.6, 0.06);
    }
    if (!first) { // The tall price board, left blank, at the corner by the street.
      const near = STREETS.map((q) => ({ q, far: besideLine(b.c, q.line).far })).sort((x, y) => x.far - y.far)[0].q, spots = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => b.at(x * (L + 1.6), y * (W + 1.6))).map((p) => ({ p, far: besideLine(p, near.line).far })).filter((q) => q.far > near.w + 0.8 && !built(q.p)).sort((x, y) => x.far - y.far)[0];
      if (spots) { const [x, y] = spots.p, e = ground(x, y), U = (d, h) => [x + b.u[0] * d, e + h, -(y + b.u[1] * d)]; for (const t of both) { t.bar("paint #e4e2dc", U(-0.75, 0), U(-0.75, 6.4), 0.2); t.bar("paint #e4e2dc", U(0.75, 0), U(0.75, 6.4), 0.2); t.bar(band, U(-0.95, 5.7), U(0.95, 5.7), 0.3, 1.5); t.bar("paint #f1efe9", U(-0.85, 4), U(0.85, 4), 0.24, 1.7); } }
    }
  });
  if (o.shop) { const r = ccw(meters(o.shop)), { side } = facing(r, midOf(ccw(meters(o.canopies[0])))); classrooms(s, light, r, 3.8, ["paint #ece9e1", band], { side, plain: true }); }
  return { s, light, at: xy(o.at) };
};
const dealer = (e, i) => () => {
  const s = shape(), light = shape(), both = [s, light], r = ccw(meters(e.ring)), band = "paint #56636c", H = min(12, max(5.2, e.top ?? 6)), gs = r.map((q) => ground(...q)), G = max(...gs), low = min(...gs) - 0.6, up = (h) => r.map((q) => [q[0], h, -q[1]]), { side, near } = facing(r, xy(e.at)), W = "metal #d9dbda";
  for (const t of both) { t.skin(W, [up(low), up(G + H)], { cap: false }); lid(t, "concrete #aaa59a", r, G + H); parapet([t], r, G + H, W, 0.6); }
  for (const q of sidesOf(r)) {
    const main = side && q.a[0] === side.a[0] && q.a[1] === side.a[1], P = (t, o, h) => q.P(t, o, G + h), h1 = min(H - 1.5, 5); if (q.l < 5) continue;
    if (main || (side && q.l > 6 && q.n[0] * side.n[0] + q.n[1] * side.n[1] > -0.3)) { const l0 = main ? 0.5 : q.l * 0.05, l1 = main ? q.l - 0.5 : q.l * 0.95; for (const t of both) block(t, "glass #3d5160", P, l0, 0, l1, 0.08, 0.15, h1); const n = max(1, Math.round((l1 - l0) / 2.4)); for (let k = 0; k <= n; k++) { const t = l0 + ((l1 - l0) * k) / n; s.bar("metal #c9cdce", P(t, 0.12, 0.15), P(t, 0.12, h1), 0.07); } s.bar("metal #c9cdce", P(l0, 0.12, 2.7), P(l1, 0.12, 2.7), 0.07); for (const t of both) block(t, main ? band : "metal #e9eaea", P, 0, 0, q.l, main ? 0.9 : 0.25, h1, min(H - 0.1, h1 + 1.3)); }
    else for (let t = 2; t + 2.4 < q.l; t += 6) block(s, "glass #46545c", P, t, 0, t + 2.4, 0.06, H * 0.55, H * 0.55 + 1);
    if (main) { const c = q.l / 2, w = min(3.4, q.l / 3); for (const t of both) { for (const k of [-1, 1]) block(t, band, P, c + k * w - 0.35, 0, c + k * w + 0.35, 2.4, -0.3, H + 0.7); block(t, band, P, c - w - 0.35, 0, c + w + 0.35, 2.4, H, H + 0.7); } block(s, "glass #26323a", P, c - 1.5, 0.08, c + 1.5, 0.2, 0.05, 2.6);
      // New cars in a row in front, where there is room before the street.
      for (let t = 2, k = i; t < q.l - 1.5; t += 3.1, k++) { if (Math.abs(t - c) < w + 1) continue; const p = q.flat(t, 5.6); if (besideLine(p, near.q.line).far < near.q.w + 3.4 || onStreet(p, 2.6) || [3, 5.6, 8].some((d) => built(q.flat(t, d)))) continue; car(s, p, q.n, PAINTS[k % PAINTS.length]); } }
  }
  return { s, light, at: midOf(r) };
};

// ---------------------------------------------------------------- Shopping plazas and public offices
/** The blank bands over the shops of a plaza, and the walls of the plazas, all estimated. */
const BANDS = ["#b5443a", "#2f5f8f", "#e0a83a", "#3f7a55", "#4a4d52", "#7a4a6b", "#d8d4ca", "#c07a35", "#2b8a92"].map((c) => `paint ${c}`), FRONTS = ["#ece6d8", "#e3d2b4", "#e9e7e1", "#d9c3a2", "#e6d9c8", "#dcd9d1"].map((c) => `paint ${c}`);
/** Where the chains' shops already have their front on a wall, so a plaza leaves that part to them. */
const HOSTED = Object.entries(SHOPS).flatMap(([key, shops]) => shops.filter((o) => o.host).map((o) => ({ p: xy(o.at), wide: (LOOKS[key] ?? PLAIN_SHOP).wide, host: meters(o.host) })));
const plaza = (e, i) => () => {
  const s = shape(), light = shape(), both = [s, light], wall = FRONTS[i % FRONTS.length];
  e.buildings.forEach((b, k) => {
    const r = ccw(meters(b.ring)), H = min(30, max(4.6, b.top ?? 5.5)), gs = r.map((q) => ground(...q)), G = max(...gs), low = min(...gs) - 0.6, up = (h) => r.map((q) => [q[0], h, -q[1]]), { side, near } = facing(r, k ? midOf(r) : xy(e.at)), shops = HOSTED.filter((o) => len(midOf(o.host), midOf(r)) < 4).map((o) => ({ ...o, q: facing(o.host, o.p).side }));
    for (const t of both) { t.skin(wall, [up(low), up(G + H)], { cap: false }); lid(t, "concrete #aaa59a", r, G + H); parapet([t], r, G + H, wall, 0.7); } if (!side) return;
    for (const q of sidesOf(r)) {
      const P = (t, o, h) => q.P(t, o, G + h), main = q.a[0] === side.a[0] && q.a[1] === side.a[1], open = q.l > 6 && (main || (q.n[0] * side.n[0] + q.n[1] * side.n[1] > -0.3 && !built(q.flat(q.l / 2, 4)))); if (q.l < 3) continue;
      if (!open) { for (let t = 4; t + 1.6 < q.l; t += 9) block(s, "metal #9da2a4", P, t, 0, t + 1.6, 0.05, 0, 2.3); continue; }
      const n = max(1, Math.round(q.l / 5.2)), gap = q.l / n, taken = shops.filter((o) => o.q && len(o.q.a, q.a) + len(o.q.b, q.b) < 0.2).map((o) => { const w = min(o.wide, q.l - 0.4), t = min(q.l - w - 0.2, max(0.2, (o.p[0] - q.a[0]) * q.u[0] + (o.p[1] - q.a[1]) * q.u[1] - w / 2)); return [t, t + w]; }), y1 = min(H - 0.3, 4.35), y0 = 3.1;
      for (let j = 0; j < n; j++) {
        const a = j * gap, z = a + gap, off = taken.some(([x, y]) => x < z && y > a), band = BANDS[(i * 3 + k * 2 + j * 5 + (j >> 2)) % BANDS.length];
        if (!off) { for (const t of both) { block(t, "glass #3d4d55", P, a + 0.3, 0, z - 0.3, 0.08, 0.35, 2.8); block(t, band, P, a + 0.25, 0, z - 0.25, 0.3, y0, y1); } block(s, "glass #26323a", P, a + gap / 2 - 0.55, 0.06, a + gap / 2 + 0.55, 0.14, 0.03, 2.4); for (const d of [-0.55, 0.55]) s.bar("metal #d5d9da", P(a + gap / 2 + d, 0.15, 0.03), P(a + gap / 2 + d, 0.15, 2.8), 0.06); s.bar("metal #c9cdce", P(a + 0.3, 0.1, 2.45), P(z - 0.3, 0.1, 2.45), 0.05); s.bar(wall, P(a, 0.12, 0), P(a, 0.12, y1), 0.36); }
        for (let y = 4.9; y + 1.7 < H; y += 3.5) { block(s, "glass #46545c", P, a + 0.7, 0, z - 0.7, 0.07, y, y + 1.5); s.bar("metal #dfe2e2", P(a + gap / 2, 0.09, y), P(a + gap / 2, 0.09, y + 1.5), 0.06); }
        if (j % 2 === 0 && main) { const p = q.flat(a + gap / 2, 5.8); if (besideLine(p, near.q.line).far > near.q.w + 3.2 && !onStreet(p, 2.6) && ![2.5, 5.8, 8.6].some((d) => built(q.flat(a + gap / 2, d)))) car(s, p, q.n, PAINTS[(i + j) % PAINTS.length]); }
      }
      for (let y = 4.9; y + 1.7 < H; y += 3.5) block(light, "glass #46545c", P, 0.7, 0, q.l - 0.7, 0.07, y, y + 1.5);
      if (!taken.length) for (const t of both) block(t, "concrete #cfcbc1", P, 0, 0, q.l, 1.5, 2.88, 3.05); s.bar("concrete #cfcbc1", P(q.l, 0.12, 0), P(q.l, 0.12, y1), 0.36);
    }
    const c = midOf(r), n = min(8, 1 + Math.floor(area(r) / 260)); for (let j = 0; j < n; j++) { const p = [c[0] + side.u[0] * (j - (n - 1) / 2) * 7, c[1] + side.u[1] * (j - (n - 1) / 2) * 7]; if (holds(p, r)) s.box("metal #aab0b2", p[0], -p[1], 1.7, 1.3, G + H, G + H + 1); }
  });
  return { s, light, at: xy(e.at) };
};
/** Fire stations, police and courts: walls and trim, all estimated. */
const CIVIC = { b: ["paint #efe9dc", "paint #b8322c"], p: ["paint #eceeee", "paint #23406f"], j: ["paint #ece6d8", "paint #6b5138"] };
const civic = (e) => () => {
  const s = shape(), light = shape(), both = [s, light], [wall, trim] = CIVIC[e.kind];
  e.buildings.forEach((b, k) => {
    const r = ccw(meters(b.ring)), { side: q, near } = facing(r, k ? midOf(r) : xy(e.at)); classrooms(s, light, r, b.top, [wall, trim], { side: q, plain: true }); if (k || !q) return;
    const g = max(ground(...q.a), ground(...q.b)), m = q.l / 2, w = min(e.kind === "j" ? 6 : 3.6, q.l / 2 - 0.3), top = max(3.3, b.top ?? 3.6), P = (t, o, h) => q.P(t, o, g + h);
    if (e.kind === "b") { // Wide doors for the engines.
      const n = max(1, min(4, Math.floor((q.l - 1) / 4.8))), from = m - (n * 4.8) / 2, h = min(3.9, top - 0.3); for (let i = 0; i < n; i++) { const a = from + i * 4.8 + 0.45, z = a + 3.9; for (const t of both) block(t, trim, P, a, 0, z, 0.16, -0.1, h); for (let y = 0.7; y < h - 0.2; y += 0.7) s.bar("paint #8f2621", P(a, 0.18, y), P(z, 0.18, y), 0.05); block(s, "glass #46545c", P, a + 0.4, 0.1, z - 0.4, 0.2, h * 0.55, h * 0.55 + 0.45); s.bar("paint #f1efe9", P(a - 0.2, 0.14, -0.1), P(a - 0.2, 0.14, h), 0.25); }
      return;
    }
    for (const t of both) block(t, trim, P, m - w, 0, m + w, 2.4, min(3, top - 0.4), min(3.6, top + 0.2)); block(s, "glass #2c3940", P, m - w * 0.6, 0.06, m + w * 0.6, 0.18, 0.05, 2.6); for (const d of [-0.6, -0.2, 0.2, 0.6]) s.bar("metal #dfe2e2", P(m + d * w, 0.22, 0.05), P(m + d * w, 0.22, 2.6), 0.07);
    const n = e.kind === "j" ? 5 : 2; for (let i = 0; i < n; i++) { const t = m - w + 0.25 + ((2 * w - 0.5) * i) / (n - 1); for (const v of both) v.bar(e.kind === "j" ? "stone #d8cdb8" : "concrete #c9c4b8", P(t, 2.1, -0.3), P(t, 2.1, min(3, top - 0.4)), e.kind === "j" ? 0.45 : 0.28); } for (let i = 0; i < 3; i++) block(s, "concrete #c9c4b8", P, m - w, 0, m + w, 2.4 + i * 0.35, -0.5, 0.02 - i * 0.12);
    for (let t = 2.5; t < q.l - 2; t += 3.2) { if (Math.abs(t - m) < w + 1.4) continue; const p = q.flat(t, 6); if (besideLine(p, near.q.line).far < near.q.w + 3.4 || onStreet(p, 2.6) || [3, 6, 8.5].some((d) => built(q.flat(t, d)))) continue; car(s, p, q.n, PAINTS[Math.round(t) % PAINTS.length]); }
  });
  return { s, light, at: xy(e.at) };
};

// ---------------------------------------------------------------- Bus stops
const busStop = (o) => () => {
  const s = shape(), light = shape(), GREEN = "paint #2f6b52", M = "metal #8d9396";
  const p = xy(o.at), { near } = facing([[p[0] - 5, p[1] - 5], [p[0] + 5, p[1] - 5], [p[0] + 5, p[1] + 5], [p[0] - 5, p[1] + 5]], p), l = near.q.line.slice(1).map((b, i) => [near.q.line[i], b]).sort((a, b) => besideLine(p, a).far - besideLine(p, b).far)[0], u = [(l[1][0] - l[0][0]) / len(...l), (l[1][1] - l[0][1]) / len(...l)]; let n = [-u[1], u[0]]; if ((p[0] - l[0][0]) * n[0] + (p[1] - l[0][1]) * n[1] < 0) n = [-n[0], -n[1]];
  const out = max(0, near.q.w + 1.6 - besideLine(p, l).far), c = [p[0] + n[0] * out, p[1] + n[1] * out], g = ground(...c), P = (t, v, h) => [c[0] + u[0] * t + n[0] * v, g + h, -(c[1] + u[1] * t + n[1] * v)];
  for (const t of [s, light]) { t.bar(M, P(-2.4, -0.4, -0.2), P(-2.4, -0.4, 2.9), t === light ? 0.16 : 0.09); t.bar(GREEN, P(-2.4, -0.7, 2.55), P(-2.4, -0.1, 2.55), 0.06, 0.6); } s.bar("paint #f1efe9", P(-2.4, -0.6, 2.55), P(-2.4, -0.2, 2.55), 0.08, 0.36);
  if (o.roof) { for (const t of [s, light]) { block(t, GREEN, P, -2, -0.6, 2, 1.1, 2.55, 2.7); for (const k of [-1.8, 1.8]) t.bar(M, P(k, 0.9, -0.2), P(k, 0.9, 2.55), 0.1); } block(s, "glass #9fb2b8", P, -1.8, 0.92, 1.8, 0.98, 0.5, 2.2); s.bar("metal #6d7276", P(-1.4, 0.5, 0.45), P(1.4, 0.5, 0.45), 0.4, 0.07); for (const k of [-1.1, 1.1]) s.bar(M, P(k, 0.5, 0), P(k, 0.5, 0.42), 0.08); }
  return { s, light, at: c };
};

// ---------------------------------------------------------------- The entries
const ALL = {}, STREET = "Its street is added to a name that the map gives several places.", HEIGHT = "heights are from Google Open Buildings 2.5D Temporal (2023)", NONE = "No openly licensed photo was found";
/** The map presses flat what lies lower than a model's own spot, so on a slope the spot goes to the drawing's lowest ground. */
const settled = (make) => async () => {
  const o = await make(); let low = ground(...o.at) - 1, at = o.at;
  for (const p of o.light.sets.values()) for (let i = 0; i < p.length; i += 3) { const q = [p[i], -p[i + 2]], h = ground(...q); if (h < low - 0.01) { low = h; at = q; } }
  return { ...o, at };
};
const put = (key, make, e, notes, more) => { ALL[key] = { make: settled(make), open: true, everyday: true, building: e.id, name: e.name, replaces: e.replaces, notes, ...more }; };
const STORE_LOOK = {
  walmart: `Its colors, gabled porches and shades follow photos of other stores of the chain: ${photo("Walmart avila camacho .jpg")} and ${photo("Walmart Valle real.jpg")}.`,
  soriana: `Its colors and porches follow photos of other stores of the chain: ${photo("Soriana San Jose del Cabo.jpg")} and ${photo("SorianaOriente.jpg")}.`,
};
for (const e of data("stores")) {
  put(`tienda-${e.key}`, () => store(e), e, `The outline is from ${e.street ? "Overture Maps, since OpenStreetMap has only a point for the store" : "OpenStreetMap"}. ${e.top ? "The height is from Google Open Buildings 2.5D Temporal (2023)." : "Its height is estimated."} ${STORE_LOOK[e.brand] ?? `${NONE}, so its look is plain and estimated.`} The doors, porches, roof and windows of this store are estimated. Signs are left out.`, { open: false });
  (e.lots ?? []).forEach((l, i) => put(`tienda-${e.key}-estacionamiento${i ? `-${i + 1}` : ""}`, () => storeLot(e, l), { id: l.id, name: `Estacionamiento de ${e.name}` }, `The car park and its aisles are from OpenStreetMap. ${l.shades.length ? "The shades stand where Overture Maps has long narrow outlines, and their height and colors are estimated. " : ""}The bays, lamps, trees and plain cars are estimated.`));
}
const SHOP_LOOK = {
  oxxo: `The gray walls and the plain red band follow a photo of another shop of the chain: ${photo("Tienda Oxxo, Loma Linda.jpg")}.`,
  coppel: `The pale walls, the yellow band and the blue canopy follow photos of the chain's stores: ${photo("Coppel Obregón, Culiacán, 14 de julio de 2022.jpg")} and ${photo("Coppel Aviación.jpg")}.`,
};
for (const [key, rows] of Object.entries(SHOPS)) for (const e of rows) put(`${key}-${e.id}`, chainShop(key, e), e, `${e.ring ? "Its outline is from OpenStreetMap." : "Its spot is from OpenStreetMap. Which wall of the building there holds its front is estimated."} ${SHOP_LOOK[key] ?? `${NONE}, so it is a plain, typical shop.`} Doors and windows are estimated. ${STREET} Signs are left out.`);
data("schools").forEach((e, i) => put(`${e.kind === "h" ? "salud" : "escuela"}-${e.key}`, school(e, i), e, `${e.plot ? "The buildings are the outlines of OpenStreetMap and Overture Maps inside its plot" : "Its outline is from OpenStreetMap"}, and ${HEIGHT}. ${NONE}, so colors, windows, doors${e.plot ? ", the fence and the gate" : ""} are estimated.${e.courts ? " The courts are the map's." : ""} Signs are left out.`));
const PUMPS_SEEN = { pemex: `The green band with a red line follows a photo of another station: ${photo("Gasolinera PEMEX, Mazatlán, 17 de octubre de 2019.jpg")}.`, chevron: `The blue band follows a photo of another station: ${photo("Gasolinera Chevron.jpg")}.` };
for (const e of data("fuel")) put(`gasolinera-${e.id}`, fuel(e), e, `The station and the outline of its roof are from open maps. Where OpenStreetMap doesn't say which roof is the canopy, the one at its spot is taken. ${PUMPS_SEEN[e.brand] ?? "Its colors are plain and estimated."} Pumps, posts, heights and the blank price board are estimated. ${STREET} Signs are left out.`);
data("plazas").forEach((e, i) => put(`plaza-${e.key}`, plaza(e, i), e, `The outlines are from OpenStreetMap and Overture Maps, and ${HEIGHT}. ${NONE}, so the shop fronts, colors and parked cars are estimated. Signs are left out.`));
for (const e of data("public")) put(`publico-${e.key}`, civic(e), e, `Its spot is from OpenStreetMap, outlines are from there and Overture Maps, and ${HEIGHT}. ${NONE}, so colors, doors and vehicles are estimated. Signs and flags are left out.`);
data("dealers").forEach((e, i) => put(`agencia-${e.id}`, dealer(e, i), e, `The outline is from open maps, and ${HEIGHT}. ${NONE}, so the glass front, the plain band and the cars are estimated. Signs are left out.`));
for (const e of data("bus")) put(`parada-${e.id}`, busStop(e), e, "Its spot, and whether it has a roof, are from OpenStreetMap. The post, the blank sign and the roof are typical ones. The nearest streets are in the name, since most stops have none on the map.");
return ALL;
}
