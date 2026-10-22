# StrangeBug

Three interactive experiences: feeding insects, insect Minesweeper, and a musical insect sequencer. Each arrival chooses one. Reloading always chooses a different experience. There is no visible branding, explanation, menu, or reference to the other experiences.

## Visual and interaction system

Everything is generated in code. The insects have articulated legs, antennae, patterned wing cases and three shell shapes. They steer toward scattered grains, keep some distance from each other, and consume individual grains. Click or drag to feed them; Space scatters food in the center.

Minesweeper fills the available screen with a grid sized for the device. The first click is safe. Right click, hold on touch, press F, or toggle the small flag control to mark an insect. Arrow keys move around the board. Revealing a numbered square with the correct surrounding flags opens its remaining neighbors. The central insect restarts the game.

The sequencer has cricket, cicada, and beetle presets, each with a distinct synthesized sound, pattern and palette. Draw notes, adjust tempo or volume, mute, clear, and play. On desktop, time travels horizontally; on portrait screens it travels vertically. Preset patterns retain edits while the page is open. Sound begins only after user interaction and playback stops when the page is hidden. These are synthesized musical interpretations, not field recordings.

All three fill the viewport and share the same near-black glass, warm ivory, bright phosphor accents, grid, pixel, and line language. Shell shading uses ordered dithering and hue-shifted shadow/highlight pairs, with striped iridescence on wing cases. Accessible control names provide instructions without visible helper copy. Reduced motion stops the insects' idle wandering while retaining their response to food.

## Local preview

No third-party package dependencies. Build the versioned static assets, then serve them locally:

```
npm run build
python3 -m http.server 4173 --directory dist
```

Open http://localhost:4173.

## Hosting

Upload `dist/` to any static host. There are no external scripts, generated images, remote fonts, recordings, analytics, or API keys. `vercel.json` configures Vercel to serve `dist/` with no framework and a dependency-free build script. Production deploys follow the GitHub repository’s default branch.

## CRT display

The live interface is composited through a WebGL shader. It has explicit scanline beam modulation, RGB aperture-grille triads, bloom, color separation, and edge-preserving internal curvature. The viewport stays rectangular with square corners. Native controls retain focus, keyboard interaction and accessible labels; pointer positions are mapped through the same curvature as the shader. If WebGL is unavailable, the native interface remains usable.

The CRT pass adapts [Matt Sephton’s Serenity Shader](https://github.com/gingerbeardman/webgl-crt-shader). The original shader and its MIT license are retained in `src/vendor/`. All artwork and sound for StrangeBug itself is generated in code.
