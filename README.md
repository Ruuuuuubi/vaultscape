<p align="center"><img src="docs/logo.svg" width="120" alt="Vaultscape logo: an arch with hills and a moon"></p>
<h1 align="center">Vaultscape</h1>
<p align="center">Slow, moving pictures behind your notes in Obsidian.</p>

![A tour of twelve styles behind the same note, in dark and light themes and in different colours](docs/showcase.webp)

Choose one of 77 drawn styles and adjust it, or use your own pictures and videos. The text stays on top and stays easy to read.

The plugin draws each style itself, on the graphics card. You do not have to find or download anything. The tour above shows some styles faster than normal.

## Pictures

| Lighthouse | Koi pond |
|---|---|
| ![A lighthouse beam behind a note](docs/lighthouse.jpg) | ![Koi behind a note](docs/koi.jpg) |
| **Bridge** | **Linked notes** |
| ![A bridge at night behind a note](docs/bridge.jpg) | ![Points and lines behind a note](docs/linked-notes.jpg) |
| **Paper lanterns** | **Jellyfish** |
| ![Paper lanterns behind a note](docs/lanterns.jpg) | ![Jellyfish behind a note](docs/jellyfish.jpg) |
| **Wind turbines, on a light theme** | **Above the clouds, on a light theme** |
| ![Wind turbines behind a note on a light theme](docs/wind-turbines.jpg) | ![Clouds behind a note on a light theme](docs/light-theme.jpg) |

**The colour follows your theme.** Each picture above uses the accent colour of Obsidian. Change that colour, and the background changes with it. You can also give each style its own colour.

**Easy to read, also with a busy picture.** Darken only the part behind the text, and the side panels:

| Off | On |
|---|---|
| ![Stained glass at full strength](docs/text-plain.jpg) | ![The same picture, darker behind the text and on the panels](docs/text-dark.jpg) |

| Your own picture | Settings with a live picture |
|---|---|
| ![A drawn landscape as an own picture](docs/own-picture.jpg) | ![The settings page](docs/settings.jpg) |

<details>
<summary><b>See all 77 styles</b></summary>

![All 77 styles in four groups: Space, Nature and places, Technical and Pattern](docs/styles.jpg)

</details>

## What you can set

- **A quick start:** the group **Start here** has twelve styles that look good without any change. **Random style** picks one for you.
- **Each style** has its own sliders, for example the size, the angle or the number of stars. Most styles also have ready-made looks.
- **Colour:** **Follow theme** uses the accent colour of Obsidian. Or choose one of seven others, or your own.
- **Visibility:** from full strength to barely visible.
- **Quick choice:** Calm, Normal or Bold, in one click.
- **Fade behind text:** hides the picture behind your text. You also set how wide that part is.
- **Darken:** everything, behind the text, the edges of the page, or the side panels. On a light theme these options make the picture lighter.
- **Side panels:** how strong the picture is there, and how dark.
- **Draw with dots:** each style in dots, with six patterns.
- **Your own looks:** save the sliders of a style under a name.

The command **Change to a random style** can have its own hotkey.

Open **Settings > Vaultscape**. A live picture at the top shows each change. In many styles you can drag the object in that picture to move it.

## Your own pictures and videos

Choose **My pictures** in the settings. Then choose a folder in your vault, or select **Add pictures or videos** to copy files into it. Each file keeps its own settings.

- **On the page:** fill, fit, stretch, tiles or real size. Drag the picture to move it.
- **Tools:** zoom, turn, mirror, blur, contrast, colours, one colour, a slow drift, and the speed of a video.
- **Formats:** JPG, PNG, WebP, AVIF, BMP, GIF, MP4, WebM, MOV, M4V and OGV. What plays depends on the device. For example, an iPhone shows only the first frame of an animated GIF.
- **Size:** the settings page shows the best size for your window. A short video without sound and below 50 MB is light, also for the sync of your vault.

## Power use

A moving picture uses the graphics card. These settings lower the load:

- **Smoothness** sets the pictures per second, from 5 to 60. The default is 30.
- **Power saving** draws half the pictures per second, and a softer picture. The default is **On battery**.
- **Pause when you are away** stops the movement after 1 to 5 minutes without use of Obsidian. The default is never.
- **Keep moving behind other windows** can be off. The picture then stops while another window is in front.
- **Speed** at 0 gives a still picture. A photo without **Slow drift** is also still, and then needs almost no power.

Measured on one desktop computer (Radeon RX 9070 XT, 2880 x 1800 pixels), the 51 styles of version 1.0.0 used 3% of the time of the graphics card on average, and 1% with power saving. A laptop with built-in graphics uses a larger share.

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

## Help

[Report a fault or suggest a style](https://github.com/Ruuuuuubi/vaultscape/issues/new/choose). The [change log](CHANGELOG.md) lists what is new in each version.

## Licence

Vaultscape has the [MIT licence](LICENSE). The logo and the pictures on this page belong to the project and have the same licence.

One short function comes from another author, also with the MIT licence. See [THIRD-PARTY.md](THIRD-PARTY.md).

Vaultscape is a community plugin. It is not made or endorsed by Obsidian.
