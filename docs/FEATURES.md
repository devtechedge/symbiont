# Feature checklist

Maps shipped features to LIVE / BREATHE / SEE / HEAR / FEEL.

## LIVE
- Autonomous metabolism energy, curiosity, bond (`src/creature/metabolism.ts`)
- Mood FSM drifting/curious/delighted/startled/resting with hysteresis (`src/creature/moodFsm.ts`)
- Circadian tint local clock (`src/render/circadian.ts`)
- Remembers name + bond localStorage; welcome back (`src/persistence/storage.ts`)
- Naming

## BREATHE
- Procedural respiration GLSL vertex displacement (`src/render/shaders/bell.vert.glsl`)
- Verlet tentacle chains buoyancy drag current (`src/creature/verlet.ts`)
- Layered simplex noise idle never loops exactly (`src/creature/noise.ts`)

## SEE
- Optional webcam 64x48 local (`src/senses/camera.ts`)
- Web Worker frame-diff motion centroid + mean luminance (`src/workers/vision.worker.ts`, `src/vision/frameDiff.ts`)
- Turns toward movement; glow adapts to room light
- No ML; no recording; visible indicator; graceful denied

## HEAR
- Optional mic AnalyserNode FFT bass/mid/treble + onset (`src/senses/mic.ts`, `src/audio/bandEnergy.ts`)
- Clap startle; sustained hum soothe
- Synthesized pentatonic call (`src/audio/engine.ts`)
- Graceful denied

## FEEL
- Pointer + touch proximity; tentacles reach; fast-strike recoil; gentle stroking raises bond
- DeviceOrientation tilt current; iOS permission (`src/senses/tilt.ts`)
- navigator.vibrate haptics
- Damped orbit; keyboard

## Rendering + sound + product
See docs/ARCHITECTURE.md. Synthesized Web Audio; mute. Control dock. HUD. Dev overlay `d`. PNG snapshot. Share genome. Privacy. A11y. Performance. Fallback.
