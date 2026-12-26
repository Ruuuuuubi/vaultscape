import { COMMON_HEAD, COMMON_MAIN, FRESH_HEAD } from "./common";
import {
    HOLE_FIELD, GALAXY_FIELD, PLANET_FIELD, ECLIPSE_FIELD, GRID_FIELD, STARS_FIELD,
    MOON_FIELD, NEBULA_FIELD, HORSESHOE_FIELD, RINGNEB_FIELD, ORBITS_FIELD, COMET_FIELD,
    SUN_FIELD, EARTH_FIELD, WARP_FIELD, METEORS_FIELD,
    WORMHOLE_FIELD, GWAVES_FIELD,
} from "./space";
import {
    FJORD_FIELD, FOREST_FIELD, HARBOUR_FIELD, AURORA_FIELD, STORM_FIELD, SEA_FIELD,
    DEPTH_FIELD, JELLY_FIELD, DUNES_FIELD, LAVA_FIELD, SNOW_FIELD, FROST_FIELD,
    RAIN_FIELD, GLASS_FIELD, CAUSTICS_FIELD, EMBERS_FIELD, CLOUDS_FIELD, FIREFLIES_FIELD,
    PETALS_FIELD, CITY_FIELD,
    LIGHTHOUSE_FIELD, KOI_FIELD, BALLOONS_FIELD, LANTERNS_FIELD, BUBBLES_FIELD,
} from "./nature";
import {
    ROPE_FIELD, GEARS_FIELD, STRESS_FIELD, MAGNET_FIELD, PLATE_FIELD, VORTEX_FIELD,
    BUCKLE_FIELD, FLOW_FIELD, PULSAR_FIELD, CIRCUIT_FIELD, RADAR_FIELD, SOUND_FIELD,
    BRIDGE_FIELD, TURBINES_FIELD, PENDULUM_FIELD, NETWORK_FIELD, HELIX_FIELD,
} from "./technical";
import {
    RETRO_FIELD, QUASI_FIELD, HEX_FIELD, FRACTAL_FIELD, VINYL_FIELD, INK_FIELD,
    MESH_CORE, MESH_FIELD, FLUTED_FIELD, PAPER_FIELD, SILK_FIELD, MOSAIC_FIELD,
    BOKEH_FIELD, DOTWAVE_FIELD,
    GUILLOCHE_FIELD, PATHS_FIELD,
} from "./pattern";
import { isOwn } from "../styles/own";
import { OWN_FRAGMENT } from "./own";
import { TOPO_FRAGMENT } from "./topographic";
import { WAVES_FRAGMENT } from "./waves";

/* The newer styles. Each one has its own size and brightness sliders. */
const FIELDS: Record<string, string> = {
    hole: HOLE_FIELD, galaxy: GALAXY_FIELD, planet: PLANET_FIELD, eclipse: ECLIPSE_FIELD, grid: GRID_FIELD,
    fjord: FJORD_FIELD, snow: SNOW_FIELD, rain: RAIN_FIELD, caustics: CAUSTICS_FIELD, ink: INK_FIELD,
    pulsar: PULSAR_FIELD, magnet: MAGNET_FIELD, plate: PLATE_FIELD, gears: GEARS_FIELD, sea: SEA_FIELD,
    rope: ROPE_FIELD, stress: STRESS_FIELD, harbour: HARBOUR_FIELD, vinyl: VINYL_FIELD, frost: FROST_FIELD, moon: MOON_FIELD,
    nebula: NEBULA_FIELD, embers: EMBERS_FIELD, glass: GLASS_FIELD, fractal: FRACTAL_FIELD, hex: HEX_FIELD, orbits: ORBITS_FIELD,
    horseshoe: HORSESHOE_FIELD, ringneb: RINGNEB_FIELD,
    comet: COMET_FIELD, sun: SUN_FIELD, earth: EARTH_FIELD, warp: WARP_FIELD, storm: STORM_FIELD, forest: FOREST_FIELD,
    jelly: JELLY_FIELD, depth: DEPTH_FIELD, lava: LAVA_FIELD, dunes: DUNES_FIELD, vortex: VORTEX_FIELD, buckle: BUCKLE_FIELD,
    quasi: QUASI_FIELD, retro: RETRO_FIELD,
    meteors: METEORS_FIELD, clouds: CLOUDS_FIELD, fireflies: FIREFLIES_FIELD, petals: PETALS_FIELD, city: CITY_FIELD,
    circuit: CIRCUIT_FIELD, radar: RADAR_FIELD, sound: SOUND_FIELD, silk: SILK_FIELD, mosaic: MOSAIC_FIELD,
    bokeh: BOKEH_FIELD, dotwave: DOTWAVE_FIELD,
    wormhole: WORMHOLE_FIELD, gwaves: GWAVES_FIELD, lighthouse: LIGHTHOUSE_FIELD, koi: KOI_FIELD, balloons: BALLOONS_FIELD, lanterns: LANTERNS_FIELD, bubbles: BUBBLES_FIELD, bridge: BRIDGE_FIELD, turbines: TURBINES_FIELD, pendulum: PENDULUM_FIELD, network: NETWORK_FIELD, helix: HELIX_FIELD, guilloche: GUILLOCHE_FIELD, paths: PATHS_FIELD,
};

/* The fragment shader of each style. */
export const SHADERS: Record<string, string> = {
    own: OWN_FRAGMENT,
    dither: WAVES_FRAGMENT,
    topo: TOPO_FRAGMENT,
    aurora: COMMON_HEAD + AURORA_FIELD + COMMON_MAIN,
    stars: COMMON_HEAD + STARS_FIELD + COMMON_MAIN,
    flow: COMMON_HEAD + FLOW_FIELD + COMMON_MAIN,
    mesh: COMMON_HEAD + MESH_CORE + MESH_FIELD + COMMON_MAIN,
    fluted: COMMON_HEAD + MESH_CORE + FLUTED_FIELD + COMMON_MAIN,
    paper: COMMON_HEAD + PAPER_FIELD + COMMON_MAIN,
};
for (const [style, field] of Object.entries(FIELDS)) SHADERS[style] = "#define FRESH\n" + COMMON_HEAD + FRESH_HEAD + field + COMMON_MAIN;

/* The older styles follow the shared Zoom slider. The newer ones do not. */
export function hasZoom(style: string): boolean {
    return !(style in FIELDS) && !isOwn(style);
}
