# Vaultscape

Vaultscape gives your notes a scene: a slow, moving picture behind the text in Obsidian. Choose one of 51 drawn styles and adjust it, or use your own pictures and videos. The text stays on top and stays easy to read.

![The Black hole style with the look "In a nebula"](docs/black-hole.jpg)

There are 51 styles in four groups: Space, Nature, Technical and Pattern. The plugin draws each picture itself, on the graphics card. You do not have to find or download anything.

![All 51 styles](docs/styles.jpg)

## What you can set

- **Each style** has its own sliders, for example the size, the angle or the number of stars. Most styles also have ready-made looks.
- **Colour:** the accent colour of Obsidian, one of seven others, or your own.
- **Visibility:** from full strength to barely visible.
- **Darkness:** the whole picture, behind the text, to the edges of the page, or on the side panels. On a light theme these options make the picture lighter.
- **Calm behind text:** fades the picture to the colour of the page. You also set how wide that part is.
- **Picture on panels:** how strong the picture is over the side panels.
- **Dots:** draws each style in dots, with six patterns.
- **Your own looks:** save the sliders of a style under a name.

Open **Settings > Vaultscape**. A live picture at the top shows each change. In many styles you can drag the object in that picture to move it.

## Your own pictures and videos

Choose **My pictures** in the settings. Then choose a folder in your vault, or select **Add pictures or videos** to copy files into it. Each file keeps its own settings.

- **On the page:** fill, fit, stretch, tiles or real size. Drag the picture to move it.
- **Tools:** zoom, turn, mirror, blur, contrast, colours, one colour, a slow drift, and the speed of a video.
- **Formats:** JPG, PNG, WebP, AVIF, BMP, GIF, MP4, WebM, MOV, M4V and OGV. What plays depends on the device. For example, an iPhone shows only the first frame of an animated GIF.
- **Size:** the settings page shows the best size for your window. A short video without sound and below 50 MB is light, also for the sync of your vault.

## Power use

A moving picture uses the graphics card. These settings lower the load:

- **Frame rate** sets the pictures per second, from 5 to 60. The default is 30.
- **Power saving** draws half the pictures per second, and a softer picture. The default is **On battery**.
- **Stop if idle (min)** stops the movement after some minutes without use of Obsidian. The default is 0, which is never.
- **Move in the background** can be off. The picture then stops while another window is in front.
- **Speed** at 0 gives a still picture. A photo without **Slow drift** is also still, and then needs almost no power.

Measured on one desktop computer (Radeon RX 9070 XT, 2880 x 1800 pixels), the styles used 3% of the time of the graphics card on average, and 1% with power saving. A laptop with built-in graphics uses a larger share.

## Privacy

Vaultscape does not use the network and does not collect data. It does not read or change your notes. In your vault, it reads only the picture folder that you choose, and it writes there only when you add a file. It keeps its settings in its own `data.json`, and the small pictures of the settings page in the local storage of Obsidian on your device.

## Install

From Obsidian: **Settings > Community plugins > Browse**, then search for "Vaultscape".

By hand:

1. Download `main.js`, `manifest.json` and `styles.css` from the latest release.
2. Put them in the folder `.obsidian/plugins/vaultscape` of your vault.
3. Start Obsidian again, and switch on **Vaultscape** in **Settings > Community plugins**.

## Limits

- The picture shows in the main window. A note in a window of its own keeps a plain background.
- On the phone, the side panels stay plain.
- A theme that gives the note area its own strong background can hide the picture.

## Build

```bash
npm ci
npm run lint
npm run build
```

`src/shaders` holds the pictures, `src/styles` the sliders and the looks, and `src/renderer.ts` the drawing.

## Credits

- The hash function in the shaders is "Hash without Sine" by David Hoskins (MIT licence).

## Licence

[MIT](LICENSE)
