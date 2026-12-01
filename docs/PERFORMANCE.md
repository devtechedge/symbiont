# Performance

- One rAF loop. Damped orbit. Physics + FSM + audio in-loop.
- Reuse geometry + material. Bake environment once. Never rebuild pipelines per frame. Geometry update only for verlet tentacle lines + instance matrices + snow positions.
- Thousands of instanced plankton via `InstancedMesh`. Marine snow `Points`. DPR cap 2 desktop / 1.5 mobile. Adaptive quality tiers.
- Lazy postprocessing (selective bloom). Lazy vision Web Worker. Initial JS <=300KB gz. Postprocessing + vision worker lazy-loaded.
- `webglcontextlost/restored`. `visibilitychange` pause. `ResizeObserver`. Full disposal on unmount. `renderer.dispose`. No rAF/listener/heap growth on toggle. 5-minute soak safe.
- Film grain static. No flash >3Hz. Calm reduced-motion.
