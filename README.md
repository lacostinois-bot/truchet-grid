# Truchet Grid

A browser tool for laying out smooth Truchet tiles on an n × m grid.

## Run it

Open `index.html` in any modern browser. No build step or server is needed.

To put it online, upload the whole folder to any static host (GitHub Pages, Netlify, Cloudflare Pages, your own web server).

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page layout |
| `styles.css` | All styling (light and dark mode) |
| `tiles.js` | Tile geometry: the 7 families / 15 tiles as exact vector arcs |
| `app.js` | The editor: grid, tools, presets, colours, undo, export |

## Using it

- **Grid size**: set columns × rows (1–60 each).
- **Tools**: Paint (click or drag the selected tile), Rotate (step a tile's rotation), Cycle (step through all 15 tiles, Shift-click goes back), Random (drop random tiles).
- **Presets** below the grid: Classic arcs (default), Random, Rings, Waves, Pipes (all connected, no dead ends), Pearls, Lattice, Stars & dots, Weave, Blobs, Fill brush, Clear.
- **Colours**: basic pairs and Wes Anderson inspired pairs, custom colour pickers, Invert colours.
- **Export**: Download SVG, Download PNG, or Copy SVG.
- **Shortcuts**: R rotate brush · 1–7 pick family · P/T/C/D tools · I invert · Ctrl+Z / Ctrl+Shift+Z undo/redo · right-click a cell to rotate it.

Your board is remembered in the browser (localStorage).

The Outfit font loads from Google Fonts; offline, the page falls back to the system font.
