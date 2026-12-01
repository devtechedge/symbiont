import type * as THREE from "three";

export interface ComposerLike {
  render: () => void;
  setSize: (w: number, h: number) => void;
  dispose?: () => void;
}

// Lazy-loaded selective bloom. Returns null if postprocessing cannot load.
export async function setupBloomComposer(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.Camera,
  width: number,
  height: number,
  strength: number,
): Promise<{ composer: ComposerLike; bloom: { strength: number } } | null> {
  try {
    const { EffectComposer } = await import("three/addons/postprocessing/EffectComposer.js");
    const { RenderPass } = await import("three/addons/postprocessing/RenderPass.js");
    const { UnrealBloomPass } = await import("three/addons/postprocessing/UnrealBloomPass.js");
    const { Vector2 } = await import("three");
    const composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    const bloom = new UnrealBloomPass(new Vector2(width, height), strength, 0.5, 0.2);
    composer.addPass(bloom);
    return { composer, bloom };
  } catch {
    return null;
  }
}
