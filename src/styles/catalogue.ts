/* The names of the styles, as the settings page shows them. */
export const STYLES: Record<string, string> = {
    hole: "Black hole", galaxy: "Galaxy", planet: "Ringed planet", eclipse: "Eclipse", grid: "Gravity grid", stars: "Star field",
    nebula: "Nebula", horseshoe: "Omega nebula", ringneb: "Ring nebula", moon: "Moon", orbits: "Solar system",
    comet: "Comet", sun: "Sun", earth: "Low orbit", warp: "Warp", meteors: "Meteor shower", wormhole: "Wormhole", gwaves: "Gravity waves", supernova: "Supernova", constellation: "Star chart",
    fjord: "Fjord", aurora: "Aurora", sea: "Sea swell", snow: "Snow", rain: "Rain", caustics: "Caustics",
    frost: "Frost", storm: "Thunderstorm", forest: "Pine forest", jelly: "Jellyfish", depth: "Under water",
    lava: "Lava", dunes: "Dunes", clouds: "Above the clouds", fireflies: "Fireflies", petals: "Falling petals",
    koi: "Koi pond", bubbles: "Soap bubbles", waterfall: "Waterfall", autumn: "Autumn leaves", dandelion: "Dandelion seeds",
    sakura: "Cherry blossom", whales: "Whales", bamboogrove: "Bamboo grove",
    lofoten: "Island peaks", midnightsun: "Midnight sun", auroracabin: "Snowy cabin", driftice: "Drift ice",
    harbour: "Harbour", lighthouse: "Lighthouse", city: "City at night", lanterns: "Paper lanterns",
    balloons: "Hot-air balloons", glass: "Rain on glass", embers: "Embers", bridge: "Bridge",
    fireplace: "Fireplace", candle: "Candle", torii: "Shrine gate", cathedral: "Rose window", campfire: "Camp at night",
    teahouse: "Paper doors",
    trainwindow: "Night train",
    mesh: "Mesh gradient", fluted: "Fluted glass", bokeh: "Soft lights", zengarden: "Zen garden", incense: "Smoke", lavalamp: "Floating wax",
    silkribbon: "Light ribbons", monochrome: "Thin waves",
    eclipsearc: "Ring of light", dotmatrix: "Dot matrix",
    ancientmap: "Old sea map",
    topo: "Topographic", network: "Linked notes", turbines: "Wind turbines", rope: "Wire rope",
    gears: "Planetary gears", pendulum: "Pendulum wave", stress: "Stress field", magnet: "Magnetic field",
    plate: "Vibration plate", vortex: "Vortex street", buckle: "Buckling plate", circuit: "Circuit board",
    radar: "Radar", flow: "Flow lines", sound: "Sound wave", pulsar: "Pulsar lines", helix: "Double helix",
    astrolabe: "Star clock", interference: "Wave rings",
    attractor: "Two loops", blueprint: "Drafting grid",
    cadtorus: "Wireframe ring", turbineflow: "Wind tunnel",
    ink: "Ink", silk: "Folded silk", mosaic: "Stained glass", vinyl: "Vinyl record", paper: "Paper",
    sumie: "Ink mountains", woodblock: "Printed waves", artdeco: "Art Deco", bauhaus: "Shape tiles", origami: "Origami",
    retro: "Retro grid", dotwave: "Dot wave",
    coderain: "Code rain", wireterrain: "Wireframe terrain", hud: "Scan rings", isocubes: "Isometric cubes", equalizer: "Spectrum bars",
    dither: "Waurora Borealis", quasi: "Quasicrystal", hex: "Honeycomb", fractal: "Fractal",
    guilloche: "Line rosette", paths: "Endless paths", sacred: "Circle flower", opart: "Bent stripes", scales: "Scales",
};

/* One line about each style. The search reads it too. */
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
    supernova: "The glowing shell of a star that exploded.",
    constellation: "A map of the sky, with lines between the stars.",
    fjord: "Rows of mountains round still water, with a low sun.",
    forest: "Dark pines in the mist, with a moon behind them.",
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
    caustics: "The net of light on the floor of a pool.",
    koi: "Fish swim slowly in a pond, below the leaves of water lilies.",
    bubbles: "Bubbles rise, with colours that move over their skin.",
    waterfall: "Water falls between dark rocks into a pool with mist.",
    autumn: "Leaves turn and fall through the air.",
    dandelion: "Seeds with small parachutes drift past.",
    sakura: "A branch in bloom moves in the wind, and petals fall.",
    whales: "A whale and her young swim slowly through beams of sunlight.",
    bamboogrove: "Bamboo stems with sunlight between them.",
    lofoten: "Steep mountains and small lights, mirrored in still water.",
    midnightsun: "A low sun over the sea, with light on the water.",
    auroracabin: "A small cabin with lit windows, below the northern lights.",
    driftice: "Ice floes from above. They drift and turn slowly.",
    harbour: "Lights of a small harbour in the water, and a lighthouse.",
    lighthouse: "A beam turns through the mist over a dark sea.",
    city: "A town at night. Windows go on and off slowly.",
    lanterns: "Lanterns rise over still water.",
    balloons: "Balloons drift over misty hills, with a low sun.",
    glass: "Drops on a window, with soft lights behind it.",
    embers: "Sparks rise from a fire that you do not see.",
    bridge: "A long bridge in the evening mist, with lights on the road.",
    fireplace: "Flames and glowing logs, with a few sparks.",
    candle: "One candle flame that moves a little.",
    torii: "A Japanese gate in still water, below the moon.",
    cathedral: "Light falls through a round church window.",
    campfire: "A tent and a fire below the stars.",
    teahouse: "Warm light through paper doors, with the shadow of bamboo.",
    trainwindow: "Hills, houses and poles go past the window of a night train.",
    mesh: "Large, soft areas of colour that melt together.",
    fluted: "Soft colours behind ribbed glass.",
    bokeh: "Round lights out of focus, as in a photo at night.",
    zengarden: "Raked sand round quiet stones.",
    incense: "One thin line of smoke goes up.",
    lavalamp: "Warm wax rises, sinks and melts together.",
    silkribbon: "A few bands of light that cross slowly.",
    monochrome: "Thin lines that rise and sink.",
    eclipsearc: "A dark disc with light on one side. The light moves round it.",
    dotmatrix: "A field of small lights with slow waves.",
    ancientmap: "Coasts, lines and a compass, as on an old map.",
    topo: "The height lines of a map, over hills that change slowly.",
    network: "Points with lines between them, like the graph of your notes.",
    turbines: "Turbines at sea, with a low sun behind them.",
    rope: "A steel wire rope, with every wire drawn.",
    gears: "A planetary gear that turns with the correct tooth counts.",
    pendulum: "A row of pendulums makes waves, falls apart and meets again.",
    stress: "The stress round a hole in a plate under tension.",
    magnet: "The field lines between magnetic poles.",
    plate: "The pattern that sand makes on a plate that vibrates.",
    vortex: "Swirls behind a round bar in a slow current.",
    buckle: "A flat plate that bends into waves under pressure.",
    circuit: "Tracks and chips, with light that runs along the lines.",
    radar: "A beam turns round and lights up what it finds.",
    flow: "Thin lines follow a slow current.",
    sound: "Thin lines that swing together, like a sound on a screen.",
    pulsar: "Rows of sharp peaks, like the signal of a pulsar.",
    helix: "Two strands wind round each other.",
    astrolabe: "An old brass instrument for the stars.",
    interference: "Waves from a few points cross each other.",
    attractor: "A line that circles round two points and never repeats.",
    blueprint: "Circles and lines on drawing paper.",
    cadtorus: "A ring of thin lines that turns, as in a drawing program.",
    turbineflow: "Smoke lines round the section of a wing.",
    ink: "Ink spreads in water.",
    silk: "Cloth in slow folds, with light from the side.",
    mosaic: "Pieces of glass between dark lead, with a light behind them.",
    vinyl: "A record that turns, with light on its grooves.",
    paper: "Fine paper with fibres. Almost nothing moves.",
    sumie: "Mountains in ink wash, with mist between them.",
    woodblock: "Waves with clear lines, as in an old print.",
    artdeco: "Gold fans, as on the walls of the 1920s.",
    bauhaus: "Circles, bars and arcs in a grid.",
    origami: "Folded paper with slow light.",
    retro: "A striped sun over a grid, like an old video game.",
    dotwave: "A floor of small points that rises and sinks.",
    coderain: "Columns of small signs fall down the page.",
    wireterrain: "You fly over hills of thin lines.",
    hud: "Rings and marks that turn in different directions.",
    isocubes: "Stacked cubes that rise and sink in waves.",
    equalizer: "Bars that move, as to music.",
    dither: "Soft waves in small dots.",
    quasi: "Waves from many directions. The pattern never repeats.",
    hex: "Six-sided cells that rise and sink.",
    fractal: "A pattern with the same shapes at every size.",
    guilloche: "Fine lines make a rosette, as on a banknote.",
    paths: "Curved paths without a start or an end.",
    sacred: "Circles that make a flower pattern.",
    opart: "Stripes that bend in slow waves.",
    scales: "Rows of scales with light that moves over them.",
};

/* The groups of the settings page. */
export const STYLE_GROUPS: Record<string, string[]> = {
    Space: [
        "hole", "galaxy", "nebula", "horseshoe", "ringneb", "supernova", "moon",
        "planet", "orbits", "earth", "sun", "eclipse", "stars", "constellation", "comet", "meteors",
        "warp", "wormhole", "grid", "gwaves",
    ],
    Nature: [
        "fjord", "lofoten", "forest", "bamboogrove", "waterfall", "clouds", "aurora", "midnightsun", "storm",
        "sea", "whales", "depth", "jelly", "koi", "driftice", "dunes", "lava", "snow",
        "frost", "rain", "caustics", "bubbles", "fireflies", "sakura", "petals", "autumn", "dandelion",
    ],
    Places: [
        "auroracabin", "campfire", "fireplace", "candle", "trainwindow", "teahouse", "torii", "cathedral", "harbour",
        "lighthouse", "city", "bridge", "turbines", "lanterns", "balloons", "glass", "embers",
    ],
    Calm: [
        "zengarden", "lavalamp", "incense", "bokeh", "mesh", "fluted", "silkribbon", "monochrome", "eclipsearc",
        "silk", "ink", "paper",
    ],
    Technical: [
        "topo", "network", "blueprint", "cadtorus", "turbineflow", "vortex", "flow", "gears",
        "rope", "pendulum", "stress", "buckle", "plate", "magnet", "interference", "circuit", "radar",
        "sound", "pulsar", "helix", "attractor",
    ],
    Art: [
        "sumie", "woodblock", "origami", "mosaic", "artdeco", "bauhaus", "vinyl",
        "ancientmap", "astrolabe",
    ],
    Patterns: [
        "dither", "dotwave", "dotmatrix", "coderain", "equalizer", "hud", "retro", "wireterrain", "isocubes",
        "hex", "quasi", "fractal", "guilloche", "paths", "sacred", "opart", "scales",
    ],
};

/* One click for how much you notice the background. These values belong to all
 * styles, so another style keeps the feel. The last two count only when the
 * plugin also manages the colours of Obsidian. */
export interface FeelPreset {
    name: string;
    desc: string;
    vis: number;
    dim: number;
    speed: number;
    fps: number;
    side: number;
    veilOpacity: number;
    sidebarDarken: number;
}
export const FEEL_PRESETS: FeelPreset[] = [
    { name: "Muted", desc: "Hardly there. Very slow, and light on power.", vis: 45, dim: 70, speed: 40, fps: 15, side: 20, veilOpacity: 66, sidebarDarken: 36 },
    { name: "Calm", desc: "Soft and slow, for long reading.", vis: 70, dim: 55, speed: 70, fps: 24, side: 45, veilOpacity: 56, sidebarDarken: 30 },
    { name: "Standard", desc: "Clear, and the text stays easy to read.", vis: 100, dim: 40, speed: 100, fps: 30, side: 70, veilOpacity: 42, sidebarDarken: 22 },
    { name: "Bold", desc: "Stronger colours and more movement.", vis: 140, dim: 20, speed: 120, fps: 45, side: 85, veilOpacity: 24, sidebarDarken: 16 },
    { name: "Extreme", desc: "Full strength everywhere. Uses the most power.", vis: 190, dim: 5, speed: 150, fps: 60, side: 100, veilOpacity: 10, sidebarDarken: 10 },
];

/* The first group: a few good ones to begin with. */
export const START_STYLES: string[] = [
    "hole", "fjord", "aurora", "auroracabin", "whales", "sakura", "fireplace", "teahouse", "trainwindow",
    "zengarden", "silkribbon", "lavalamp", "topo", "network", "sumie", "waterfall",
];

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
export const POS_STYLES: string[] = [
    "hole", "galaxy", "planet", "eclipse", "gears", "stress", "vinyl", "moon", "nebula", "fractal",
    "orbits", "horseshoe", "ringneb", "comet", "sun", "warp", "vortex", "buckle", "radar", "wormhole",
    "gwaves", "helix", "guilloche",
    "candle", "cathedral", "hud",
    "supernova", "astrolabe", "attractor", "sacred",
    "ancientmap", "eclipsearc",
    "cadtorus",
];

/* Without dots, a soft style looks the same at a lower resolution. It then
 * costs less work on a laptop and a phone. */
export const SOFT_SCALE: Record<string, number> = {
    hole: 1.5, galaxy: 1.5, ink: 2, caustics: 1.5, fjord: 1.25, sea: 1.5, eclipse: 1.5, nebula: 2,
    horseshoe: 1.75, ringneb: 1.75, embers: 1.25, moon: 1.25, comet: 1.25, sun: 1.25, earth: 1.25,
    storm: 1.5, forest: 1.25, jelly: 1.25, depth: 1.5, lava: 1.5, dunes: 1.5, meteors: 1.25,
    clouds: 1.5, fireflies: 1.25, petals: 1.25, silk: 2, bokeh: 2, wormhole: 1.5, lighthouse: 1.25,
    koi: 1.25, balloons: 1.25, lanterns: 1.5, bubbles: 1.25, turbines: 1.25, helix: 1.25, paths: 1.25,
    fireplace: 1.5, candle: 1.5, torii: 1.25, cathedral: 1.5, campfire: 1.25, teahouse: 1.5, incense: 1.5, lavalamp: 1.75,
    sumie: 1.5, supernova: 1.5, waterfall: 1.5, autumn: 1.25, dandelion: 1.25,
    silkribbon: 1.5, whales: 1.5,
    lofoten: 1.5, midnightsun: 1.5, auroracabin: 1.25, bamboogrove: 1.25,
};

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
    candle: { 0: 50, 1: 62, 2: 54 }, cathedral: { 0: 50, 1: 36, 2: 30 },
    hud: { 0: 50, 1: 50, 2: 44 },
    supernova: { 0: 50, 1: 50, 2: 44 },
    astrolabe: { 0: 50, 1: 50, 2: 45 }, attractor: { 0: 50, 1: 50, 2: 44 }, sacred: { 0: 50, 1: 50, 2: 5.5 },
    incense: { 0: 52 }, zengarden: { 0: 60 }, waterfall: { 0: 50 }, sakura: { 0: 40 }, auroracabin: { 3: 50, 4: 170 }, trainwindow: { 0: 60 }, driftice: { 0: 3.5 }, whales: { 1: 130 }, coderain: { 0: 16 }, equalizer: { 0: 20 },
    isocubes: { 0: 6 }, artdeco: { 0: 3.2 }, bauhaus: { 0: 3.5 }, origami: { 0: 4.5 },
    blueprint: { 0: 3.5 }, scales: { 0: 5 },
    ancientmap: { 0: 30, 1: 60 },
    eclipsearc: { 0: 50, 1: 50, 2: 72 },
    cadtorus: { 0: 50, 1: 50, 2: 52 },
};

export const TINTS: Record<string, string> = {
    Emerald: "#31b991",
    Teal: "#45b8b0",
    Ice: "#7db8e8",
    Cobalt: "#5b7ee6",
    Violet: "#9a86e0",
    Rose: "#d9748c",
    Crimson: "#d9535f",
    Ember: "#e0703c",
    Amber: "#e6b566",
    Bone: "#d8d2c4",
};

/* The order gives the number in the shader. */
export const DITHER_MODES: Record<string, string> = {
    bayer4: "Squares, large steps",
    bayer8: "Squares, fine steps",
    grain: "Grain, as on film",
    blue: "Even, no pattern",
    halftone: "Round dots",
    lines: "Lines",
};
