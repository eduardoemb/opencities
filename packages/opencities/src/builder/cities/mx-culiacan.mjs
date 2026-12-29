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

// Plots, as [longitude, latitude] corners, where a landmark's own 3D model stands and the satellites' outlines would show through it: the slide of Parque 87, Iglesia del Carmen and the terrace of La Lomita.
const DRAWN = [
  [[-107.387242, 24.771583], [-107.38657, 24.771583], [-107.38657, 24.772141], [-107.387242, 24.772141]],
  [[-107.3923056, 24.8039666], [-107.3919344, 24.8039903], [-107.3918644, 24.8040774], [-107.3919033, 24.8044219], [-107.3923526, 24.8043817]],
  [[-107.3935032, 24.7899167], [-107.3938509, 24.7898779], [-107.3938873, 24.7897231], [-107.3939107, 24.789313], [-107.3935868, 24.7893475], [-107.393609, 24.789702], [-107.3933831, 24.7897284], [-107.3933653, 24.7894228], [-107.3932978, 24.7894303], [-107.3932992, 24.7894529], [-107.3933174, 24.7897393], [-107.3931196, 24.7897554], [-107.3931243, 24.7898107], [-107.3931251, 24.7898237], [-107.3933918, 24.7897999], [-107.3933947, 24.7899269]],
];

// A tower of about 70 m beside Cuatro Ríos, new enough that no map has its outline. The corners are where the satellites' heights of 2023 rise above 30 m.
const NEW = { ring: [[-107.40135, 24.8218], [-107.40101, 24.82179], [-107.40101, 24.82211], [-107.40134, 24.82212]], main: true };
/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), buildings.map(lineOf).filter((l) => l.length > 3)).filter((q) => !DRAWN.some((plot) => inside(middle(q.ring), plot)));
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "87_EPSG_32613_2023_06_30.json", zone: 13 }, box);
  return { added: addTops(buildings, at), houses: withTops([...pieces, NEW], at) };
}

// Culiacán, a low city on the plain where the Humaya and Tamazula rivers meet. The map has under 2,000 of its buildings. No open laser scan that we know of covers it.
export default {
  box: [24.68, -107.55, 24.92, -107.3], roofs, trees, ground: townGround, groundSource: GEDTM,
  // Palms stand among the shade trees in most street photos. Nobody counted them: the share is a rough guess.
  palms: () => 0.18,
  // October 19, 2025 had no clouds, soon after the summer rains, when gardens and river banks are at their greenest.
  greenery: { day: "S2B_MSIL2A_20251019T174249_R098_T13RBH_20251019T213128", cover: "ESA_WorldCover_10m_2021_v200_N24W108",
    source: { name: "Contains modified Copernicus Sentinel data 2025; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
