# Uniqueness gate audit

Before any code was written, the full public repo list for the target account was fetched and studied:

```
curl -s "https://api.github.com/users/devtechedge/repos?per_page=100"
```

Command run on 2026-12-01. Result: 71 repositories returned. Every `name`, `description`, and `topic` field was read.

## Verdict

No existing `devtechedge` repository overlaps SYMBIONT in concept, name, or headline demo.

- Chosen name `symbiont`: no repo with this name exists in the 71 returned. Case-insensitive check performed.
- Concept checked: browser-native living bioluminescent deep-sea organism; autonomous metabolism with mood FSM; procedural respiration; WebGL2 custom shaders; verlet tentacles; optional webcam motion sensing in a Web Worker; optional microphone reactivity with synthesized pentatonic calls; pointer and tilt interaction; 100% client-side privacy. No existing repo combines these.
- Headline demo checked: a single living creature you talk to, feed with attention, and tune, not a game, marketplace, editor, or portfolio page.

## Closest neighbors (not collisions)

- `motif`: soundscape atelier, Web Audio ambient scenes. SYMBIONT is a living organism, not a soundscape tool.
- `obsidian`: single-file immersive generative sculpture portfolio with Three.js and Web Audio. SYMBIONT is an interactive autonomous creature with senses, memory, and a control dock, not a static sculpture.
- `understory`: living browser terrarium (moss, fern) on canvas. SYMBIONT is a deep-sea bioluminescent organism on WebGL2 with mic and webcam sensing, not a plant terrarium.
- `escapement`: silent watchmaker bench, SVG movement. Unrelated.
- `zenith-canvas`: neo-brutalist family workspace with web-audio. Unrelated.
- `vivid-pulse`: neo-noir visual social network. Unrelated.

## Source snapshot

Raw JSON saved during the audit. 71 names reviewed in full. Representative topics seen across the account: webgl, threejs, creative-coding, web-audio, generative-art, react, typescript, vite, nextjs, vercel, canvas, simulation. The required SYMBIONT topics (webgl, threejs, creative-coding, web-audio, generative-art, privacy-first) do not form a colliding set on any existing repo; `privacy-first` is new for this account.

No code was written before this audit. No architecture change was needed; no re-theme was required because nothing collides.
