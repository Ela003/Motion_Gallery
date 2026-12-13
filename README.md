# Motion Design Studio

The React/Vite application is the project entry point (`index.html`). The earlier standalone HTML gallery and studio remain available as legacy references:

- `motion_animation_gallery.html`
- `studio.html`

The supplied artwork is kept at `assets/reference-artwork.png` and is also copied to `public/assets/` for the Vite app.

## Run locally

```powershell
npm.cmd install
npm.cmd run dev
```

Open the local URL printed by Vite. Production output is generated with:

```powershell
npm.cmd run build
```

## Current application structure

- `src/data/motions.ts` contains the typed catalog of all 124 original motion examples and their keyframes.
- `src/components/` contains the navigation, library, canvas, layer inspector, timeline, animated background, project pages, and 3D preview.
- `src/store/` manages editor state with Zustand.
- `src/lib/database.ts` stores projects and embedded image data in IndexedDB.
- `src/index.css` defines the Cloud Dancer light theme, dark theme, responsive layout, and reduced-motion behavior.

Project records and uploaded images stay in the local browser. Theme and reduced-motion preferences use local storage.
