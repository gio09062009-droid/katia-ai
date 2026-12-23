# Katya 3D Studio

Isolated first foundation for the 3D Studio. This folder is not connected to the production chat yet.

## Current prototype
- Standalone responsive page.
- Three.js viewport with orbit, zoom and pan controls.
- A procedural cartoon mannequin assembled from primitive meshes.
- No API key, backend, Blender runtime or external model-generation service is required for this demo.

## Important distinction: AI vs. 3D engine
The AI interprets a request and can plan a model or produce structured construction instructions. A 3D engine must turn those instructions into actual geometry, materials and meshes.

The current prototype uses Three.js to construct a simple demonstrator from geometric primitives. It is **not** yet an AI text-to-3D generator and it does not create production-quality characters.

## Planned generation architecture
1. **Prompt planner (AI):** convert the user's description into a validated, structured model specification.
2. **Geometry backend:** build geometry from that specification. Initial procedural shapes can run in Three.js; advanced character topology may require Blender automation or a dedicated model-generation service.
3. **Renderer:** show the resulting mesh in the Studio viewport.
4. **Review loop:** inspect errors and apply explicit revisions to the model specification.
5. **Project memory:** persist project files, model version, learning progress and remaining tasks.

API credentials must stay on a server/Worker and must never be embedded in browser JavaScript or committed to GitHub.

## Next steps
- Test the page on Android and desktop.
- Add a scene/model data format and save/load.
- Add a safe backend endpoint for AI planning.
- Evaluate a real geometry-generation route (Blender runtime or a suitable 3D generation service) before promising text-to-3D character creation.
- Connect the Studio to the main chat only after the isolated prototype is stable.

## Open locally
Open `studio/index.html` through a static web server or GitHub Pages preview. ES modules and CDN imports may not work reliably when opened as a local `file://` URL.
