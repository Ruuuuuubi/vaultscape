/* What the search of the Obsidian settings can find on the page of this plugin
 * (Obsidian 1.13 and later). A click there opens the right tab and marks the row. */
import { STYLES } from "./styles/catalogue";

export interface IndexEntry {
    name: string;              // what the search shows
    tab: string;               // the tab, or "theme:part"
    row?: string;              // the name on the page, if it is different
    near?: string;             // the row to mark while this one does not show
    words?: string[];          // other words for the same thing
}

const at = (tab: string, list: (string | Omit<IndexEntry, "tab">)[]): IndexEntry[] => list.map((e) => ({ tab, ...(typeof e === "string" ? { name: e } : e) }));

const DOTS = "Draw with dots", SUN = "Real sun and moon", STUDIO = "Change the colours of Obsidian";

export const SETTINGS_INDEX: IndexEntry[] = [
    ...at("style", [
        { name: "Show the background", words: ["wallpaper", "animation"] },
        { name: "Background style", row: "", words: Object.values(STYLES) },
        { name: "Visibility of the background", row: "Visibility", words: ["opacity", "strength", "transparent"] },
        { name: "Overall feel", words: ["muted", "extreme"] },
        { name: "My own pictures and videos", row: "Folder in the vault", words: ["photo", "image", "wallpaper", "video"] },
        { name: "Brightness of the background", row: "Brightness", near: "Strength" },
        { name: "Colour strength of the background", row: "Colour strength", near: "One colour" },
        { name: "Save as wallpaper, or share this look", words: ["export", "png", "video", "import"] },
    ]),
    ...at("power", [
        { name: "Power saving", words: ["battery", "performance", "lag"] },
        { name: "Smoothness", words: ["fps", "frames", "performance"] },
        { name: "Speed of the background", row: "Speed" },
        "Pause when you are away",
        "Move behind other windows",
        { name: "Move on the phone", words: ["mobile"] },
    ]),
    ...at("reading", [
        { name: "Fade behind text", words: ["readable"] },
        { name: "Darken behind text", words: ["readable", "dim"] },
        { name: "Width of the part behind the text", row: "Width" },
        { name: "Darken everything", words: ["dim"] },
        { name: "Darken the edges", words: ["vignette"] },
        { name: "Picture in the panels", words: ["sidebar", "side panel"] },
        { name: "Darken the panels", words: ["sidebar", "side panel"] },
    ]),
    ...at("effects", [
        { name: DOTS, words: ["dither", "pixel"] },
        { name: "Dot pattern", near: DOTS },
        { name: "Dot size", near: DOTS },
        { name: "Weather and light", words: ["rain", "snow", "stars", "fireflies", "mist"] },
        { name: "Second style", words: ["mix", "blend"] },
        { name: "Film grain", words: ["noise"] },
        "Second colour",
        { name: "Follow the mouse", words: ["pointer", "react"] },
        { name: "Glow when you type", words: ["typing", "pulse"] },
        { name: SUN, words: ["sunset", "sunrise", "astronomy"] },
        { name: "Place for the sun and the moon", row: "Place", near: SUN, words: ["latitude", "longitude", "city"] },
    ]),
    ...at("auto", [
        { name: "Change the style by itself", row: "By itself", words: ["rotate", "random", "shuffle", "slideshow"] },
        { name: "Style with the time of day", row: "With the time of day", words: ["morning", "night", "schedule"] },
        { name: "Soft change", words: ["fade", "transition"] },
        { name: "Name in the status bar", words: ["status bar"] },
        { name: "Notes with their own style", words: ["folder", "tag"] },
        { name: "Read the note property", words: ["frontmatter"] },
        { name: "Focus timer", words: ["pomodoro"] },
        { name: "Minutes of work", words: ["pomodoro"] },
        { name: "Minutes of break", words: ["pomodoro"] },
        "Show the time as",
    ]),
    ...at("theme", [
        { name: STUDIO, words: ["theme", "dark", "light"] },
        { name: "Your themes", words: ["save", "share", "paste", "import"] },
        "Ready themes",
        "Also change the background",
    ]),
    ...at("theme:reading", [
        { name: "Shade behind the text", row: "Shade", near: STUDIO },
        { name: "Brighter text", row: "Text", near: STUDIO, words: ["contrast"] },
        { name: "Easy to read font", near: STUDIO, words: ["low vision", "dyslexia", "atkinson", "accessibility"] },
        { name: "Darker side panels", near: STUDIO, words: ["sidebar"] },
        { name: "Glass blur", near: STUDIO, words: ["frosted"] },
    ]),
    ...at("theme:colours", [
        { name: "Your colours", near: STUDIO, words: ["page", "heading", "accent", "scheme"] },
        { name: "Ready colours", near: STUDIO },
        { name: "Accent colour", near: STUDIO },
        { name: "Letters", near: STUDIO, words: ["font"] },
    ]),
    ...at("theme:layout", [
        { name: "Separate cards", near: STUDIO, words: ["gap", "round"] },
        { name: "Borders", near: STUDIO },
        { name: "Icon bar", near: STUDIO, words: ["ribbon", "dock"] },
        { name: "Icon size", near: STUDIO, words: ["ribbon"] },
        { name: "Calendar size", near: STUDIO },
        { name: "Small helpers", near: STUDIO, words: ["tabs", "buttons", "properties", "title"] },
        { name: "Centre button in the graph", near: STUDIO },
        { name: "Side gap of wide pages", row: "Side gap", near: STUDIO, words: ["wide-page", "cssclasses", "full width", "padding"] },
    ]),
];
