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
    meteors: "Meteor shower", clouds: "Above the clouds", fireflies: "Fireflies", petals: "Falling petals", city: "City at night",
    circuit: "Circuit board", radar: "Radar", sound: "Sound wave", silk: "Folded silk", mosaic: "Stained glass", bokeh: "Soft lights", dotwave: "Dot wave",
    wormhole: "Wormhole", gwaves: "Gravity waves", lighthouse: "Lighthouse", koi: "Koi pond", balloons: "Hot-air balloons", lanterns: "Paper lanterns", bubbles: "Soap bubbles",
    bridge: "Bridge", turbines: "Wind turbines", pendulum: "Pendulum wave", network: "Linked notes", helix: "Double helix", guilloche: "Line rosette", paths: "Endless paths",
};

/* One line about each style. It shows below the name of the chosen style, and
 * when you point at a card. */
export const STYLE_ABOUT: Record<string, string> = {
    hole: "Hot gas circles a black hole, which bends the light of the stars behind it.",
    galaxy: "A spiral galaxy turns slowly, with dust along its arms.",
    horseshoe: "A bright cloud of gas in the shape of a horseshoe.",
    ringneb: "A ring of gas that an old star threw off.",
    nebula: "Clouds of gas and dust between the stars.",
    moon: "The moon with craters and dark seas. You choose the phase.",
    planet: "A planet with cloud bands and wide rings.",
    orbits: "Planets on their orbits round a small sun.",
    eclipse: "The moon covers the sun, and only the corona shows.",
    grid: "Heavy bodies bend a grid of lines, as gravity bends space.",
    stars: "A calm night sky with stars that twinkle.",
    comet: "A comet with a long tail of gas and dust.",
    meteors: "Now and then a meteor crosses a sky full of stars.",
    sun: "The surface of the sun, with spots and flares.",
    earth: "The edge of a planet at night, with town lights and the first sunlight.",
    warp: "Stars fly past from one point.",
    wormhole: "You fly through a tunnel of gas and stars.",
    gwaves: "Two heavy stars circle each other and send waves through space.",
    fjord: "Rows of mountains round still water, with a low sun.",
    forest: "Dark pines in the mist, with a moon behind them.",
    harbour: "Lights of a small harbour in the water, and a lighthouse.",
    city: "A town at night. Windows go on and off slowly.",
    clouds: "You look over a sea of clouds, with the moon behind it.",
    fireflies: "Small lights blink over a meadow at night.",
    petals: "Petals turn and fall, some near and some far away.",
    aurora: "Northern lights move like curtains over a dark sky.",
    storm: "Dark clouds over the sea, with lightning now and then.",
    sea: "Long, slow waves with the light of a low moon.",
    depth: "Sunbeams come down through the water between long plants.",
    jelly: "Jellyfish drift slowly up through dark water.",
    dunes: "You fly low over sand dunes.",
    lava: "Dark plates of rock with glowing cracks between them.",
    snow: "Snow falls softly, near and far away.",
    frost: "Ice flowers grow from the edges of a window.",
    rain: "Drops make rings on still water.",
    glass: "Drops on a window, with soft lights behind it.",
    caustics: "The net of light on the floor of a pool.",
    embers: "Sparks rise from a fire that you do not see.",
    lighthouse: "A beam turns through the mist over a dark sea.",
    koi: "Fish swim slowly in a pond, below the leaves of water lilies.",
    balloons: "Balloons drift over misty hills, with a low sun.",
    lanterns: "Lanterns rise over still water.",
    bubbles: "Bubbles rise, with colours that move over their skin.",
    topo: "The height lines of a map, over hills that change slowly.",
    rope: "A steel wire rope, with every wire drawn.",
    gears: "A planetary gear that turns with the correct tooth counts.",
    stress: "The stress round a hole in a plate under tension.",
    magnet: "The field lines between magnetic poles.",
    plate: "The pattern that sand makes on a plate that vibrates.",
    vortex: "Swirls behind a round bar in a slow current.",
    buckle: "A flat plate that bends into waves under pressure.",
    circuit: "Tracks and chips, with light that runs along the lines.",
    radar: "A beam turns round and lights up what it finds.",
    bridge: "A long bridge in the evening mist, with lights on the road.",
    turbines: "Turbines at sea, with a low sun behind them.",
    pendulum: "A row of pendulums makes waves, falls apart and meets again.",
    network: "Points with lines between them, like the graph of your notes.",
    helix: "Two strands wind round each other.",
    flow: "Thin lines follow a slow current.",
    sound: "Thin lines that swing together, like a sound on a screen.",
    pulsar: "Rows of sharp peaks, like the signal of a pulsar.",
    dither: "Soft waves in small dots.",
    retro: "A striped sun over a grid, like an old video game.",
    quasi: "Waves from many directions. The pattern never repeats.",
    hex: "Six-sided cells that rise and sink.",
    fractal: "A pattern with the same shapes at every size.",
    vinyl: "A record that turns, with light on its grooves.",
    ink: "Ink spreads in water.",
    silk: "Cloth in slow folds, with light from the side.",
    mesh: "Large, soft areas of colour that melt together.",
    fluted: "Soft colours behind ribbed glass.",
    mosaic: "Pieces of glass between dark lead, with a light behind them.",
    bokeh: "Round lights out of focus, as in a photo at night.",
    dotwave: "A floor of small points that rises and sinks.",
    guilloche: "Fine lines make a rosette, as on a banknote.",
    paths: "Curved paths without a start or an end.",
    paper: "Fine paper with fibres. Almost nothing moves.",
};

/* The groups in the settings page. */
export const STYLE_GROUPS: Record<string, string[]> = {
    Space: ["hole", "galaxy", "horseshoe", "ringneb", "nebula", "moon", "planet", "orbits", "eclipse", "grid", "stars", "comet", "meteors", "sun", "earth", "warp", "wormhole", "gwaves"],
    "Nature and places": ["fjord", "forest", "harbour", "lighthouse", "city", "lanterns", "balloons", "clouds", "fireflies", "petals", "aurora", "storm", "sea", "depth", "jelly", "dunes", "lava", "snow", "frost", "rain", "glass", "caustics", "koi", "bubbles", "embers"],
    Technical: ["topo", "network", "bridge", "turbines", "rope", "gears", "pendulum", "stress", "magnet", "plate", "vortex", "buckle", "circuit", "radar", "flow", "sound", "pulsar", "helix"],
    Pattern: ["dither", "retro", "quasi", "hex", "fractal", "vinyl", "ink", "silk", "mesh", "fluted", "mosaic", "bokeh", "dotwave", "guilloche", "paths", "paper"],
};

/* The first group: calm styles that look good without any change. */
export const START_STYLES: string[] = ["hole", "fjord", "aurora", "lighthouse", "bridge", "jelly", "clouds", "lanterns", "koi", "silk", "network", "topo"];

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
export const POS_STYLES: string[] = ["hole", "galaxy", "planet", "eclipse", "gears", "stress", "vinyl", "moon", "nebula", "fractal", "orbits", "horseshoe", "ringneb", "comet", "sun", "warp", "vortex", "buckle", "radar", "wormhole", "gwaves", "helix", "guilloche"];

/* Without dots, a soft style looks the same at a lower resolution. It then
 * costs less work on a laptop and a phone. */
export const SOFT_SCALE: Record<string, number> = { hole: 1.5, galaxy: 1.5, ink: 2, caustics: 1.5, fjord: 1.25, sea: 1.5, eclipse: 1.5, nebula: 2, horseshoe: 1.75, ringneb: 1.75, embers: 1.25, moon: 1.25, comet: 1.25, sun: 1.25, earth: 1.25, storm: 1.5, forest: 1.25, jelly: 1.25, depth: 1.5, lava: 1.5, dunes: 1.5, meteors: 1.25, clouds: 1.5, fireflies: 1.25, petals: 1.25, silk: 2, bokeh: 2, wormhole: 1.5, lighthouse: 1.25, koi: 1.25, balloons: 1.25, lanterns: 1.5, bubbles: 1.25, turbines: 1.25, helix: 1.25, paths: 1.25 };

/* For the small pictures: the object in the middle and large enough. */
export const THUMB_VALUES: Record<string, Record<number, number>> = {
    hole: { 0: 50, 1: 50, 2: 19 }, galaxy: { 0: 50, 1: 50, 2: 75 }, planet: { 0: 50, 1: 50, 2: 25 },
    eclipse: { 0: 50, 1: 50, 2: 22 }, gears: { 0: 50, 1: 50, 2: 40, 4: 20 }, grid: { 0: 14 }, pulsar: { 0: 24 }, magnet: { 1: 18 },
    stress: { 0: 50, 1: 50, 2: 20, 5: 8 }, vinyl: { 0: 50, 1: 50, 2: 45, 3: 16 }, moon: { 0: 50, 1: 50, 2: 38 }, nebula: { 0: 50, 1: 50, 6: 80 }, horseshoe: { 0: 50, 1: 50, 2: 55 }, ringneb: { 0: 50, 1: 50, 2: 46 },
    fractal: { 0: 50, 1: 50, 2: 60 }, orbits: { 0: 50, 1: 50, 2: 75, 7: 170 }, hex: { 0: 8 }, frost: { 0: 60, 1: 4, 2: 9 }, glass: { 4: 170 }, embers: { 3: 160 },
    comet: { 0: 80, 1: 66, 2: 110 }, sun: { 0: 50, 1: 50, 2: 38 }, earth: { 1: 110, 3: 66 }, warp: { 0: 50, 1: 50, 5: 160 }, storm: { 1: 12.8, 2: 100 }, forest: { 0: 5, 1: 130 }, jelly: { 0: 3, 1: 190 },
    depth: { 1: 140 }, lava: { 0: 2.5 }, dunes: { 0: 110 }, vortex: { 0: 8, 1: 50, 2: 18, 7: 0 }, buckle: { 0: 50, 1: 50, 2: 23 }, quasi: { 1: 6, 2: 3 }, retro: { 4: 5 },
    snow: { 2: 170 }, sea: { 2: 50 }, plate: { 0: 2, 1: 5, 3: 0 },
    radar: { 0: 50, 1: 50, 2: 44 }, circuit: { 0: 4 }, city: { 0: 130 }, mosaic: { 0: 4 }, petals: { 0: 80, 1: 130 }, fireflies: { 0: 85, 1: 150 }, dotwave: { 1: 70, 5: 170 }, sound: { 1: 6, 3: 110 },
    wormhole: { 0: 50, 1: 50 }, gwaves: { 0: 50, 1: 50, 2: 130 }, lighthouse: { 0: 70, 4: 130 }, koi: { 0: 6, 1: 170 }, balloons: { 0: 5, 1: 165 }, lanterns: { 0: 60, 1: 150 }, bubbles: { 1: 140 },
    bridge: { 0: 85 }, turbines: { 0: 5, 1: 125 }, pendulum: { 0: 11, 2: 200 }, network: { 0: 3.5, 1: 130 }, helix: { 0: 50, 1: 50, 2: 25, 3: 150, 6: 0 }, guilloche: { 0: 50, 1: 50, 2: 50, 3: 12, 4: 7, 6: 150 }, paths: { 0: 4 },
};

export const TINTS: Record<string, string> = { "Amber": "#e6b566", "Ember": "#e0703c", "Rose": "#d9748c", "Violet": "#9a86e0", "Ice": "#7db8e8", "Teal": "#45b8b0", "Bone": "#d8d2c4" };

/* The order gives the number in the shader. */
export const DITHER_MODES: Record<string, string> = {
    bayer4: "Bayer 4x4 (the original)",
    bayer8: "Bayer 8x8 (finer steps)",
    grain: "Grain (random, as film)",
    blue: "Blue noise (even, no pattern)",
    halftone: "Halftone (round dots)",
    lines: "Lines (a line screen)",
};
