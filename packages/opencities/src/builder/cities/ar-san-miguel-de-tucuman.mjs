import { GEDTM, townGround } from "../gedtm.mjs";
import { addTops, openTops, withTops } from "../openbuildings.mjs";
import { overturePieces } from "../overture.mjs";
import { unmapped } from "../rio.mjs";

const lineOf = (b) => (b.geometry ?? b.members?.filter((m) => m.role === "outer").flatMap((m) => m.geometry ?? []) ?? []).filter(Boolean).map((q) => [q.lon, q.lat]);

/** The terrace of the Cristo Bendicente above San Javier. The satellites took the statue for a house of 15 m. */
const CRISTO = [[-65.36115, -26.79647], [-65.36075, -26.79647], [-65.36075, -26.79611], [-65.36115, -26.79611]];

/** Houses that the map lacks, and Google's satellite heights of 2023 for every building without a height or floors on the map. */
async function roofs(buildings, box, { say }) {
  const pieces = unmapped(await overturePieces(box, say), [...buildings.map(lineOf).filter((l) => l.length > 3), CRISTO]);
  say("Reading building heights from Google's Open Buildings 2.5D Temporal...");
  const at = await openTops({ manifest: "95_EPSG_32720_2023_06_30.json", zone: 20, south: true }, box);
  return { added: addTops(buildings, at), houses: withTops(pieces, at) };
}

// San Miguel de Tucumán lies on a plain at about 430 m, and the Sierra de San Javier rises behind Yerba Buena, west of it. No open laser scan covers them. The box holds both cities, because their maps overlap.
export default {
  box: [-26.95, -65.5, -26.7, -65.08], roofs, mountains: true, ground: townGround, groundSource: GEDTM,
  // Gardens, street trees and groves that nobody has mapped. May 1, 2026 had no clouds, at the end of the rainy season. By September the grass is dry and brown.
  greenery: { day: "S2B_MSIL2A_20260501T141709_R010_T20JKR_20260501T175603", cover: "ESA_WorldCover_10m_2021_v200_S27W066",
    source: { name: "Contains modified Copernicus Sentinel data 2026; ESA WorldCover project 2021, contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium", license: "CC BY 4.0", url: "https://esa-worldcover.org/en/data-access", used: "Where the ground is green, how close trees stand, and where there is farmland" } },
  source: { name: "Overture Maps Foundation, from Microsoft Global ML Building Footprints and Google Open Buildings, with heights from Google Open Buildings 2.5D Temporal (2023)", license: "ODbL-1.0 (Microsoft); CC BY 4.0, also offered under ODbL-1.0 (Google)", url: "https://docs.overturemaps.org/attribution/", used: "Houses that OpenStreetMap doesn't have, and heights that nobody recorded" },
};
