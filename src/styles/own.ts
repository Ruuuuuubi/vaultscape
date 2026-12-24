import type { Param } from "./params";

/* A picture of yours is a style of its own: "own:" and the path of the file.
 * So each file keeps its own sliders, colour and looks. */
const PREFIX = "own:";
export const ownStyle = (path: string): string => PREFIX + path;
export const isOwn = (style: string): boolean => style.startsWith(PREFIX);
export const pathOf = (style: string): string => style.slice(PREFIX.length);
/* The key in the lists that all your pictures share. */
export const kindOf = (style: string): string => isOwn(style) ? "own" : style;

/* The place of each value in the list. */
export const OWN = { x: 0, y: 1, zoom: 2, turn: 3, blur: 4, contrast: 5, colour: 6, drift: 7, speed: 8, fit: 9, mirror: 10 } as const;

export const OWN_PARAMS: Param[] = [
    ["Left to right", "Or drag the picture.", 0, 100, 1, 50, 0.01],
    ["Top to bottom", "Or drag the picture.", 0, 100, 1, 50, 0.01],
    ["Zoom", "100 is the size that Fit to the page gives.", 25, 400, 1, 100, 0.01],
    ["Turn", "Degrees.", -180, 180, 1, 0, 1],
    ["Blur", "Hides a low quality and makes text easier to read.", 0, 100, 1, 0, 0.01],
    ["Contrast", "", 0, 200, 5, 100, 0.01],
    ["Colours", "0 is black and white.", 0, 200, 5, 100, 0.01],
    ["Slow drift", "A slow zoom and movement. 0 is a still picture.", 0, 100, 5, 0, 0.01],
    ["Film speed", "Only for a video or an animated picture.", 10, 300, 5, 100, 0.01],
    ["", "", 0, 4, 1, 0, 1],   // Fit to the page: a list, see FITS
    ["", "", 0, 1, 1, 0, 1],   // Mirror: a switch
];

export const FITS: Record<string, string> = {
    0: "Fill: no empty sides",
    1: "Fit: the whole picture",
    2: "Stretch to the page",
    3: "Tiles: repeat it",
    4: "Real size",
};

export interface LivePlace {
    uv: number[];
    ew: number;       // the size of the picture in the pane, canvas pixels
    eh: number;
    slackX: number;   // the free space, below 0 when the picture is larger
    slackY: number;
}
