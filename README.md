<p align="center"><img src="docs/logo.svg" width="120" alt="Vaultscape logo: an arch with hills and a moon"></p>
<h1 align="center">Vaultscape</h1>
<p align="center"><b>Give your thoughts a place.</b><br>Slow, moving pictures behind your notes in Obsidian.</p>

Thoughts pick things up from their surroundings. A walk by the sea gives you other ideas than a desk in an office. Your notes have surroundings too, and most of the time they are an empty grey page. Vaultscape lets you choose: rain on a window for a slow evening, a fjord for a long text, a night sky for a big question.

![A tour of twelve styles behind the same note, in dark and light themes and in different colours](docs/showcase.webp)

Choose one of 123 drawn styles and adjust it, or use your own pictures and videos. The text stays on top and stays easy to read.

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

**Weather on top.** Add rain, snow, fireflies, stars, sunbeams or mist to each style, also to your own pictures:

![Rain over a city, snow in a forest, fireflies at a fjord and sunbeams under water](docs/weather.jpg)

**The colour follows your theme.** Each picture above uses the accent colour of Obsidian. Change that colour, and the background changes with it. You can also give each style its own colour.

**Easy to read, also with a busy picture.** Darken only the part behind the text, and the side panels:

| Off | On |
|---|---|
| ![Stained glass at full strength](docs/text-plain.jpg) | ![The same picture, darker behind the text and on the panels](docs/text-dark.jpg) |

| Your own picture | Settings with a live picture |
|---|---|
| ![A drawn landscape as an own picture](docs/own-picture.jpg) | ![The settings page](docs/settings.jpg) |

<details>
<summary><b>See all 123 styles</b></summary>

![All 123 styles in seven groups: Space, Nature, Places, Calm, Technical, Art and Patterns](docs/styles.jpg)

</details>

## What you can set

Open **Settings > Vaultscape** and click a picture. That is all you need. The search in the settings of Obsidian also finds each setting (Obsidian 1.13 and later). A live picture at the top shows each change. In many styles you can drag the object in that picture to move it.

Above the tabs are the two main controls: **Visibility**, and **Overall feel** with five steps from Muted to Extreme. The rest is in six tabs:

| Tab | What you find there |
|---|---|
| **Style** | All styles in seven groups, a search, favourites, and a random style. Each style has its own sliders, colours and ready-made looks. You can save your own looks, and save the background as a picture or a short video |
| **Power** | How smooth and how fast it moves, power saving, and a pause when you are away |
| **Reading** | Fade or darken the picture behind the text, on the whole page, at the edges and on the side panels |
| **Effects** | Dots, weather, a second style in the same picture, a second colour, film grain, and the real sun and moon of a place |
| **Automatic** | A new style after some time or with the time of day, a style for a folder, a tag or one note, and a focus timer |
| **Theme** | Optional: 14 ready-made themes for Obsidian, your own themes and colours, and a text to share them |

**A style for one note.** Write a property in the note, for example `vaultscape: fjord`, or `vaultscape: off`.

**Share a look.** **Copy this look** gives a short text. Another person can paste it in the same place.

**Commands.** A random style, the next style, the style chooser, pause, the next feel and others can each have a hotkey.

## The Vaultscape theme

The [Vaultscape theme](https://github.com/Ruuuuuubi/vaultscape-theme) fits the plugin. It is optional. The plugin works with each theme, and the theme works without the plugin.

The icon bar stands in the middle of the bottom edge, the tabs stand above the cards, and the buttons of the side panels are in the two lower corners. Small helpers make the properties smaller, hide a double title, or show the size of a pane while you change it. You can switch off each one. A note can also use the full width of the pane: add `cssclasses: wide-page` to its properties. The [page of the theme](https://github.com/Ruuuuuubi/vaultscape-theme#in-a-note) shows all these names.

| Dark | Light |
|---|---|
| ![The dark theme with a cabin in the snow behind a note](docs/theme-dark.jpg) | ![The light theme with clouds behind a note](docs/theme-light.jpg) |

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
- **Move behind other windows** can be off. The picture then stops while another window is in front.
- **Second style** draws two pictures at the same time, so it needs more power.
- **Speed** at 0 gives a still picture. A photo without **Slow drift** is also still, and then needs almost no power.

Measured on one desktop computer (Radeon RX 9070 XT, 2880 x 1800 pixels), the 51 styles of version 1.0.0 used 3% of the time of the graphics card on average, and 1% with power saving. A laptop with built-in graphics uses a larger share.

## Privacy

Vaultscape does not use the network and does not collect data. It does not read or change your notes. In your vault, it reads only the picture folder that you choose, and it writes there only when you add a file or save a picture. With a rule for a tag or a note property, it looks at the tags and the properties of the open note. The sun and the moon come from a calculation on your device. It keeps its settings in its own `data.json`, and the small pictures of the settings page in the local storage of Obsidian on your device. It uses the clipboard only when you click a button to copy or paste a look or a theme.

## Install

From Obsidian: **Settings > Community plugins > Browse**, then search for "Vaultscape".

By hand:

1. Download `main.js`, `manifest.json` and `styles.css` from the latest release.
2. Put them in the folder `.obsidian/plugins/vaultscape` of your vault.
3. Start Obsidian again, and switch on **Vaultscape** in **Settings > Community plugins**.

**The theme** is a separate download:

1. Open the [page of the theme](https://github.com/Ruuuuuubi/vaultscape-theme). Select **Code > Download ZIP**, and extract the file.
2. In Obsidian, open **Settings > Appearance**. Select the folder icon next to **Themes**. The themes folder of your vault opens.
3. Make a folder with the name `Vaultscape` there. Copy `theme.css` and `manifest.json` into it.
4. Restart Obsidian, and choose **Vaultscape** under **Settings > Appearance > Themes**.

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

`src/shaders` holds the pictures, `theme` the theme, `src/styles` the sliders and the looks, and `src/renderer.ts` the drawing.

## Help

[Report a fault or suggest a style](https://github.com/Ruuuuuubi/vaultscape/issues/new/choose). To help with the code, read [CONTRIBUTING.md](CONTRIBUTING.md). The [change log](CHANGELOG.md) lists what is new in each version.

## Licence

Vaultscape has the [MIT licence](LICENSE). The logo and the pictures on this page belong to the project and have the same licence.

One short function comes from another author, also with the MIT licence. The font in the theme has the SIL Open Font License 1.1. See [THIRD-PARTY.md](THIRD-PARTY.md).

Vaultscape is a community plugin. It is not made or endorsed by Obsidian.
