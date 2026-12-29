# Lessons from Culiacán

- **OpenStreetMap has under 2,000 buildings here,** so most of the city comes from Overture. Those blocks have no map id, so a model's `replaces` can't take them away. When a church or a stadium is on the map as a plot and not as a building, list its plot in `DRAWN` in `builder/cities/mx-culiacan.mjs` and build the place again.
- **Check a height against a photo's proportions.** A page gives 24.75 m for the cathedral without saying to which point. The front's width on the map and a photo give about 47 m to the crosses.
- **Look at every new model from its shaded side too.** The roof of La Lomita was drawn inside out, and it showed only there, as nearly black. Draw each face once, pointing outward: two sides in one place leave dark spots up close.
- **Shade is kept only at corners,** so a large wall under a roof needs small pieces. Otherwise dark triangles show on it.
- **The satellite heights are a guide only.** They miss thin things, such as church towers, crosses and masts, and they stop near 100 m.
- **Not built yet,** because OpenStreetMap had no outline for them in December 2026: the church of Santa Inés, the Seminario, the Escuela Libre de Derecho, the Galería Frida Kahlo and the Casa de la Cultura of the UAS. Add their outlines there first.
- **Look at the skyline as a grid of satellite heights.** One height for each outline made Cuatro Ríos a single block of 37 m, though it is two towers of 100 m or more on a shopping center, and Torre Tres Ríos a box of 45 m. A tower of about 70 m beside Cuatro Ríos is on no map, so it is `NEW` in `builder/cities/mx-culiacan.mjs`. Take it out once OpenStreetMap has it.
- **Place a footbridge's model from its bank.** The viewer sets a model on the ground at its own spot. In the middle of the river the ground is lower, and the bridge no longer matched the map's path.
- **Give a model a separate shape for near and far.** The script moves each one to its own spot, so one shape used for both is moved twice and lands far away.
- **A boulevard's palms stand on its median.** The two roadways are separate lines on OpenStreetMap, so the middle between them is where the palms go. How far apart they stand is estimated.
- **The Plaza Agustina Ramírez has good open photos** (CC0, on Wikimedia Commons), but OpenStreetMap doesn't have it and no source said where it is. Add it there first. The same goes for the Coppel store on Avenida Obregón.
- **Shops:** OpenStreetMap has about 750 here. The INEGI's business directory, DENUE, lists 35,680 businesses inside this map and its terms allow this use, but `street.json` takes only OpenStreetMap's own numbers. Many entries are people's own businesses, so take only those with a company name.
