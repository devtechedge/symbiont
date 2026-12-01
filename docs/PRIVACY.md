# Privacy

SYMBIONT is privacy-absolute. 100% client-side.

- No frame, sample, or event ever leaves your device.
- No frame, audio sample, pointer event, or name is transmitted.
- Camera is optional. When enabled, video is downscaled to 64x48 locally and frame-diffed in a Web Worker on your device. No ML. No recording. Not stored.
- Microphone is optional. When enabled, audio is analysed locally with AnalyserNode. Not recorded. Not stored. Not transmitted.
- Tilt is optional. DeviceOrientation is read locally. iOS asks once.
- Persistence is localStorage on your device: name, bond, genome, onboarding, muted, reducedMotion, visits.
- Share genome produces a URL seed you choose to share; it contains only a number.
- No backend. No network API. No analytics. No third-party scripts. Self-hosted fonts.

This is stated plainly in the UI.
