import { outlineOf } from "../blocks.mjs";
import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { shapeOf } from "../plants.mjs";
import { inside, middle } from "../geo.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

// The middle of the wide median of Boulevard Gabriel Leyva Solano, halfway between its two roadways on OpenStreetMap, and the rows of trees that OpenStreetMap has.
const PALMS = [
  [[-107.395604, 24.801945], [-107.395978, 24.801795], [-107.396369, 24.801724], [-107.396768, 24.801644], [-107.397162, 24.801569], [-107.397576, 24.801556], [-107.397983, 24.801583], [-107.398376, 24.801664], [-107.398759, 24.801792], [-107.399112, 24.801966], [-107.399443, 24.802189], [-107.399748, 24.80242], [-107.400055, 24.802649], [-107.400371, 24.802888], [-107.400678, 24.80312], [-107.400999, 24.803359], [-107.401303, 24.803593], [-107.401609, 24.80383], [-107.401732, 24.803925]],
  [[-107.394196, 24.802111], [-107.393795, 24.802181], [-107.393403, 24.80225], [-107.393012, 24.802319], [-107.39262, 24.802393], [-107.392228, 24.802466], [-107.391836, 24.802539], [-107.391444, 24.802612], [-107.391055, 24.802688], [-107.390656, 24.802766], [-107.390256, 24.802839], [-107.389855, 24.80291], [-107.389464, 24.80298], [-107.389074, 24.803048], [-107.388682, 24.803114], [-107.388291, 24.803181], [-107.3879, 24.803252], [-107.387509, 24.803323], [-107.387116, 24.803391], [-107.386719, 24.803462], [-107.386324, 24.803531], [-107.38593, 24.803599], [-107.385532, 24.803661], [-107.385138, 24.803716], [-107.384738, 24.803749], [-107.384339, 24.803765], [-107.383942, 24.80378], [-107.383535, 24.803796], [-107.383137, 24.803815], [-107.382736, 24.803843], [-107.382335, 24.803872], [-107.382166, 24.803903]],
  [[-107.403191, 24.804599], [-107.403594, 24.804622], [-107.404003, 24.8046], [-107.404405, 24.804566], [-107.404727, 24.804535]],
];
// The long middle of the botanical garden's lily pond, which a photo shows between two rows of royal palms.
const POND = [[-107.385459, 24.823056], [-107.385092, 24.823332]];
const ROWS = [
  [[-107.366351, 24.775518], [-107.366107, 24.774954], [-107.366057, 24.774871], [-107.365885, 24.77449]],
  [[-107.365821, 24.774342], [-107.365621, 24.773921], [-107.365589, 24.773878], [-107.365397, 24.773432]],
  [[-107.366431, 24.775785], [-107.366653, 24.776283]],
  [[-107.366774, 24.776543], [-107.366873, 24.776758], [-107.367087, 24.777226], [-107.367801, 24.778815]],
  [[-107.368099, 24.779494], [-107.368008, 24.779295]],
  [[-107.368414, 24.823546], [-107.367919, 24.824297], [-107.367713, 24.824628]],
  [[-107.389554, 24.8254], [-107.389731, 24.825067]],
  [[-107.389795, 24.824975], [-107.389916, 24.824745]],
  [[-107.38998, 24.82461], [-107.390292, 24.824031]],
  [[-107.368546, 24.823354], [-107.368869, 24.822838]],
  [[-107.391356, 24.797453], [-107.391972, 24.79743]],
  [[-107.392863, 24.797468], [-107.393831, 24.797417]],
  [[-107.397823, 24.797289], [-107.400145, 24.79718]],
];
const KX = 111320 * Math.cos((24.8 * Math.PI) / 180), KY = 111320;
/** Trees along a line, `gap` meters apart, `off` to its left. */
function along(line, gap, off, tree) {
  const out = []; let left = gap / 2;
  for (let i = 0; i + 1 < line.length; i++) {
    const [a, b] = [line[i], line[i + 1]], dx = (b[0] - a[0]) * KX, dy = (b[1] - a[1]) * KY, l = Math.hypot(dx, dy);
    for (; left < l; left += gap) out.push({ lon: a[0] + (dx * left / l - (dy / l) * off) / KX, lat: a[1] + (dy * left / l + (dx / l) * off) / KY, ...tree });
    left -= l;
  }
  return out;
}
// A photo shows royal palms in rows on the boulevard's grass. How far apart they stand and their 14 m are estimated.
const trees = {
  source: { name: "OpenStreetMap contributors", license: "ODbL-1.0", url: "https://www.openstreetmap.org/copyright", used: "Rows of trees. The royal palms of Boulevard Gabriel Leyva Solano are from https://commons.wikimedia.org/wiki/File:Boulevard_Gabriel_Leyva_Solano,_Culiac%C3%A1n,_14_de_julio_de_2022.jpg (CC0)" },
  read: async () => [...PALMS.flatMap((l) => [-2.6, 2.6].flatMap((off) => along(l, 9, off, { tall: 14, shape: shapeOf("Roystonea") }))), ...[-15, 15].flatMap((off) => along(POND, 6, off, { tall: 13, shape: shapeOf("Roystonea") })), ...ROWS.flatMap((l) => along(l, 8, 0, { tall: 7 }))],
};

// Plots, as [longitude, latitude] corners, where a landmark's own 3D model stands and the satellites' outlines would show through it: the slide of Parque 87, Iglesia del Carmen, the terrace of La Lomita, and the square, the cemetery and a school of Aguaruto.
const DRAWN = [
  [[-107.509058, 24.778748], [-107.508701, 24.778107], [-107.507966, 24.778437], [-107.508311, 24.779075]],
  [[-107.506849, 24.782435], [-107.505267, 24.782696], [-107.50467, 24.782124], [-107.506704, 24.781829], [-107.50678, 24.782075]],
  [[-107.514557, 24.776961], [-107.513629, 24.777038], [-107.513577, 24.776174], [-107.514472, 24.776075]],
  [[-107.387242, 24.771583], [-107.38657, 24.771583], [-107.38657, 24.772141], [-107.387242, 24.772141]],
  [[-107.3923056, 24.8039666], [-107.3919344, 24.8039903], [-107.3918644, 24.8040774], [-107.3919033, 24.8044219], [-107.3923526, 24.8043817]],
  [[-107.3935032, 24.7899167], [-107.3938509, 24.7898779], [-107.3938873, 24.7897231], [-107.3939107, 24.789313], [-107.3935868, 24.7893475], [-107.393609, 24.789702], [-107.3933831, 24.7897284], [-107.3933653, 24.7894228], [-107.3932978, 24.7894303], [-107.3932992, 24.7894529], [-107.3933174, 24.7897393], [-107.3931196, 24.7897554], [-107.3931243, 24.7898107], [-107.3931251, 24.7898237], [-107.3933918, 24.7897999], [-107.3933947, 24.7899269]],
];

// A tower of about 70 m beside Cuatro Ríos, new enough that no map has its outline. The corners are where the satellites' heights of 2023 rise above 30 m.
const NEW = { ring: [[-107.40135, 24.8218], [-107.40101, 24.82179], [-107.40101, 24.82211], [-107.40134, 24.82212]], main: true };
/** Meters in a square of the grid below, and how high, in meters, a roof must stand to count as one that every map lacks. */
const SQUARE = 4, RISES = 4.5;
const sorted = (list) => [...list].sort((a, b) => a - b), share = (list, k) => list[Math.floor((list.length - 1) * k)];
const meters = ([lon, lat]) => [(lon + 107.4245) * KX, (lat - 24.799) * KY], degrees = ([x, y]) => [x / KX - 107.4245, y / KY + 24.799];
/** The squares between the corners of a ring, both in squares. */
function eachIn(ring, wide, high, seen) {
  const ys = ring.map((p) => p[1]);
  for (let j = Math.max(0, Math.floor(Math.min(...ys))); j <= Math.min(high - 1, Math.max(...ys)); j++) {
    const cuts = [];
    ring.forEach(([x, y], i) => { const [a, b] = ring.at(i - 1); if (y > j + 0.5 !== b > j + 0.5) cuts.push(x + ((j + 0.5 - y) * (a - x)) / (b - y)); });
    cuts.sort((a, b) => a - b);
    for (let k = 0; k + 1 < cuts.length; k += 2) for (let i = Math.max(0, Math.ceil(cuts[k] - 0.5)); i <= Math.min(wide - 1, cuts[k + 1] - 0.5); i++) seen(j * wide + i);
  }
}
/** The turn, from 0 to a quarter, at which the smallest box fits around some spots. */
function turnOf(spots) {
  let best = [Infinity, 0];
  for (let t = 0; t < Math.PI / 2; t += Math.PI / 60) {
    const c = Math.cos(t), s = Math.sin(t); let a = Infinity, b = -Infinity, d = Infinity, e = -Infinity;
    for (const [x, y] of spots) { const u = x * c + y * s, v = y * c - x * s; a = Math.min(a, u); b = Math.max(b, u); d = Math.min(d, v); e = Math.max(e, v); }
    best = (b - a + 3) * (e - d + 3) < best[0] ? [(b - a + 3) * (e - d + 3), t] : best;
  }
  return best[1];
}
/** Outlines, square to their own walls, around the spots where `solid` holds. Each spot is the middle of a square, in meters. */
function around(spots, solid) {
  const t = turnOf(spots), c = Math.cos(t), s = Math.sin(t), cells = new Map(), K = 3;
  for (const [x, y] of spots) for (const a of [-2, 0, 2]) for (const b of [-2, 0, 2]) { const u = Math.round((x * c + y * s + a) / K), v = Math.round((y * c - x * s + b) / K); cells.set(`${u},${v}`, [u, v]); }
  const back = (u, v) => [(u * c - v * s) * K, (u * s + v * c) * K], kept = [...cells.values()].filter(([u, v]) => solid(back(u, v)));
  // The outlines are worked out in half meters.
  return kept.length ? outlineOf(kept.map(([u, v]) => [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]].map(([a, b]) => back(u + a, v + b).map((n) => n * 2))), () => true, true).map((r) => r.map(([x, y]) => degrees([x / 2, y / 2]))) : [];
}
/** Spots that lie together, from a set of squares. Those too thin to be a building are only the blur around one, and are left out. */
function together(set, wide, few) {
  const out = [], left = new Set(set);
  for (const first of set) {
    if (!left.delete(first)) continue;
    const list = [first];
    for (let i = 0; i < list.length; i++) for (const d of [1, -1, wide, -wide]) if (left.delete(list[i] + d)) list.push(list[i] + d);
    if (list.length >= few && list.filter((k) => [1, -1, wide, -wide, wide + 1, wide - 1, 1 - wide, -1 - wide].every((d) => set.has(k + d))).length >= few / 5) out.push(list);
  }
  return out;
}
/** More of the city's real volume, all from the satellites' heights: large roofs that no map has an outline for, such as stores and warehouses, and the higher parts of large buildings that would otherwise be one plain box. */
function volumes(pieces, taken, at, [s, w, n, e]) {
  const [x0, y0] = meters([w, s]), [x1, y1] = meters([e, n]), wide = Math.ceil((x1 - x0) / SQUARE), high = Math.ceil((y1 - y0) / SQUARE), busy = new Uint8Array(wide * high);
  const grid = (ring) => ring.map((p) => { const [x, y] = meters(p); return [(x - x0) / SQUARE, (y - y0) / SQUARE]; }), spot = (k) => [x0 + ((k % wide) + 0.5) * SQUARE, y0 + (Math.floor(k / wide) + 0.5) * SQUARE], up = (p) => { const [lon, lat] = degrees(p); return at(lat, lon) ?? 0; };
  for (const ring of [...taken, ...pieces.map((q) => q.ring)]) eachIn(grid(ring), wide, high, (k) => { for (const d of [0, 1, -1, wide, -wide]) busy[k + d] = 1; });
  const found = new Set(), out = [];
  for (let k = 0; k < busy.length; k++) if (!busy[k] && up(spot(k)) > RISES) found.add(k);
  let lacking = 0, stepped = 0;
  const whole = [...pieces];
  for (const list of together(found, wide, 14)) {
    const spots = list.map(spot), m = share(sorted(spots.map(up)), 0.6);
    for (const ring of around(spots, (p) => up(p) > Math.max(3.5, m / 2))) { whole.push({ ring, main: true, own: true }); lacking++; }
  }
  for (const q of whole) {
    const cells = new Set(); eachIn(grid(q.ring), wide, high, (k) => cells.add(k));
    const all = cells.size < 30 ? [] : sorted([...cells].map((k) => up(spot(k)))), low = share(all, 0.25), top = share(all, 0.92);
    if (!all.length || top - low < 4 || top < 7) { out.push(q); continue; }
    const half = (low + top) / 2, parts = together(new Set([...cells].filter((k) => up(spot(k)) > half)), wide, 9).flatMap((list) => { const spots = list.map(spot), m = share(sorted(spots.map(up)), 0.7); return around(spots, (p) => up(p) > half).map((ring) => ({ ring, main: true, own: true, m: Math.round(m * 10) / 10 })); });
    if (!parts.length) { out.push(q); continue; }
    const rest = all.filter((v) => v <= half);
    out.push({ ...q, own: true, m: Math.max(3.5, Math.round(share(rest, 0.6) * 10) / 10) }, ...parts); stepped++;
  }
  return { pieces: out, lacking, stepped };
}
/** Meters from which a house keeps its own shape and height, about two floors. Lower ones are joined. */
const TWO = 6.5;
/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const mapped = buildings.map(lineOf).filter((l) => l.length > 3), pieces = unmapped(await overturePieces(box, say), mapped).filter((q) => !DRAWN.some((plot) => inside(middle(q.ring), plot)));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "87_EPSG_32613_2023_06_30.json", zone: 13 }, box);
  const more = volumes([...pieces, NEW], [...mapped, ...DRAWN], at, box);
  say(`${more.lacking} large roofs that no map has, and ${more.stepped} buildings with a higher part.`);
  const measured = withTops(more.pieces, at).map((q, i) => { const m = more.pieces[i].m ?? q.m; return { ...q, m, ...(m >= TWO && { own: true }) }; });
  return { added: addTops(buildings, at), houses: measured };
}

// Culiacán, a low city on the plain where the Humaya and Tamazula rivers meet. The map has under 2,000 of its buildings. No open laser scan that we know of covers it.
export default {
  box: [24.68, -107.55, 24.92, -107.3], roofs, trees, ground: townGround, groundSource: GEDTM,
  // Palms stand among the shade trees in most street photos. Nobody counted them: the share is a rough guess.
  palms: () => 0.18,
  // October 19, 2025 had no clouds, soon after the summer rains, when gardens and river banks are at their greenest.
  greenery: {
    // On a map this wide the trees thin out, so the river park, the botanical garden, Parque Constitución, Parque 87, La Lomita and Aguaruto keep all of theirs. Each is a spot and meters around it.
    groves: [[24.8125, -107.4035, 900], [24.825, -107.3862, 600], [24.8145, -107.387, 600], [24.772, -107.3885, 500], [24.7898, -107.3935, 350], [24.7785, -107.508, 700]],
    day: "S2B_MSIL2A_20251019T174249_R098_T13RBH_20251019T213128", cover: "ESA_WorldCover_10m_2021_v200_N24W108",
    source: { name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
