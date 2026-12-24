/* The names of the styles, as the settings page shows them. */
export const STYLES: Record<string, string> = {
    hole: "Black hole", galaxy: "Galaxy", planet: "Ringed planet", eclipse: "Eclipse", grid: "Gravity grid", stars: "Star field",
    nebula: "Nebula", horseshoe: "Omega nebula", ringneb: "Ring nebula", moon: "Moon", orbits: "Solar system", harbour: "Harbour", frost: "Frost", glass: "Rain on glass", embers: "Embers",
    rope: "Wire rope", stress: "Stress field", hex: "Honeycomb", fractal: "Fractal", vinyl: "Vinyl record",
    fjord: "Fjord", aurora: "Aurora", sea: "Sea swell", snow: "Snow", rain: "Rain", caustics: "Caustics",
    topo: "Topographic", gears: "Planetary gears", magnet: "Magnetic field", plate: "Vibration plate", flow: "Flow lines", pulsar: "Pulsar lines",
    comet: "Comet", sun: "Sun", earth: "Low orbit", warp: "Warp", storm: "Thunderstorm", forest: "Pine forest", jelly: "Jellyfish",
    depth: "Under water", lava: "Lava", dunes: "Dunes", vortex: "Vortex street", buckle: "Buckling plate", quasi: "Quasicrystal", retro: "Retro grid",
    dither: "Waurora Borealis", ink: "Ink", mesh: "Mesh gradient", fluted: "Fluted glass", paper: "Paper",
};

/* The groups in the settings page. */
export const STYLE_GROUPS: Record<string, string[]> = {
    Space: ["hole", "galaxy", "horseshoe", "ringneb", "nebula", "moon", "planet", "orbits", "eclipse", "grid", "stars", "comet", "sun", "earth", "warp"],
    Nature: ["fjord", "forest", "harbour", "aurora", "storm", "sea", "depth", "jelly", "dunes", "lava", "snow", "frost", "rain", "glass", "caustics", "embers"],
    Technical: ["topo", "rope", "gears", "stress", "magnet", "plate", "vortex", "buckle", "flow", "pulsar"],
    Pattern: ["dither", "retro", "quasi", "hex", "fractal", "vinyl", "ink", "mesh", "fluted", "paper"],
};

/* What the coloured part marks, where that is not clear. */
export const STYLE_TEXT: Record<string, string> = {
    topo: "How much of the lit slopes gets the colour.",
    aurora: "How far the colour goes up the rays.",
    sea: "How much of the highlights gets the colour.",
    stars: "How many of the brightest stars.",
    snow: "How many of the flakes.",
    flow: "How much of the fastest lines.",
    paper: "How many fibres.",
    grid: "Higher colours more than the deep parts.",
    magnet: "How far the colour goes from the poles.",
    stress: "Higher colours only the high stress.",
    hex: "Higher colours only the highest cells.",
    moon: "Higher colours only the dark seas.",
};

/* The styles with an object that you can drag in the settings page. The first
 * two sliders of such a style are the place of the object. */
export const POS_STYLES: string[] = ["hole", "galaxy", "planet", "eclipse", "gears", "stress", "vinyl", "moon", "nebula", "fractal", "orbits", "horseshoe", "ringneb", "comet", "sun", "warp", "vortex", "buckle"];

/* Without dots, a soft style looks the same at a lower resolution. It then
 * costs less work on a laptop and a phone. */
export const SOFT_SCALE: Record<string, number> = { hole: 1.5, galaxy: 1.5, ink: 2, caustics: 1.5, fjord: 1.25, sea: 1.5, eclipse: 1.5, nebula: 2, horseshoe: 1.75, ringneb: 1.75, embers: 1.25, moon: 1.25, comet: 1.25, sun: 1.25, earth: 1.25, storm: 1.5, forest: 1.25, jelly: 1.25, depth: 1.5, lava: 1.5, dunes: 1.5 };

/* For the small pictures: the object in the middle and large enough. */
export const THUMB_VALUES: Record<string, Record<number, number>> = {
    hole: { 0: 50, 1: 50, 2: 19 }, galaxy: { 0: 50, 1: 50, 2: 75 }, planet: { 0: 50, 1: 50, 2: 25 },
    eclipse: { 0: 50, 1: 50, 2: 22 }, gears: { 0: 50, 1: 50, 2: 40, 4: 20 }, grid: { 0: 14 }, pulsar: { 0: 24 }, magnet: { 1: 18 },
    stress: { 0: 50, 1: 50, 2: 20, 5: 8 }, vinyl: { 0: 50, 1: 50, 2: 45, 3: 16 }, moon: { 0: 50, 1: 50, 2: 38 }, nebula: { 0: 50, 1: 50, 6: 80 }, horseshoe: { 0: 50, 1: 50, 2: 55 }, ringneb: { 0: 50, 1: 50, 2: 46 },
    fractal: { 0: 50, 1: 50, 2: 60 }, orbits: { 0: 50, 1: 50, 2: 75, 7: 170 }, hex: { 0: 8 }, frost: { 0: 60, 1: 4, 2: 9 }, glass: { 4: 170 }, embers: { 3: 160 },
    comet: { 0: 80, 1: 66, 2: 110 }, sun: { 0: 50, 1: 50, 2: 38 }, earth: { 1: 110, 3: 66 }, warp: { 0: 50, 1: 50, 5: 160 }, storm: { 1: 12.8, 2: 100 }, forest: { 0: 5, 1: 130 }, jelly: { 0: 3, 1: 190 },
    depth: { 1: 140 }, lava: { 0: 2.5 }, dunes: { 0: 110 }, vortex: { 0: 8, 1: 50, 2: 18, 7: 0 }, buckle: { 0: 50, 1: 50, 2: 23 }, quasi: { 1: 6, 2: 3 }, retro: { 4: 5 },
    snow: { 2: 170 }, sea: { 2: 50 }, plate: { 0: 2, 1: 5, 3: 0 },
};

export const TINTS: Record<string, string> = { "Accent colour of Obsidian": "", "Amber": "#e6b566", "Ember": "#e0703c", "Rose": "#d9748c", "Violet": "#9a86e0", "Ice": "#7db8e8", "Teal": "#45b8b0", "Bone": "#d8d2c4" };

/* The order gives the number in the shader. */
export const DITHER_MODES: Record<string, string> = {
    bayer4: "Bayer 4x4 (the original)",
    bayer8: "Bayer 8x8 (finer steps)",
    grain: "Grain (random, as film)",
    blue: "Blue noise (even, no pattern)",
    halftone: "Halftone (round dots)",
    lines: "Lines (a line screen)",
};
