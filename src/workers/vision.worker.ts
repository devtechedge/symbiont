/// <reference lib="webworker" />
import { frameDiff, VISION_HEIGHT, VISION_WIDTH, type FrameDiffResult } from "../vision/frameDiff";

let prevGray: Uint8Array | null = null;

interface FrameMessage {
  type: "frame";
  buffer: ArrayBuffer; // RGBA, length width*height*4
  width: number;
  height: number;
}

interface ResetMessage {
  type: "reset";
}

self.onmessage = (ev: MessageEvent<FrameMessage | ResetMessage>) => {
  const msg = ev.data;
  if (msg.type === "reset") {
    prevGray = null;
    return;
  }
  const rgba = new Uint8ClampedArray(msg.buffer);
  const result: FrameDiffResult = frameDiff(prevGray, rgba, msg.width || VISION_WIDTH, msg.height || VISION_HEIGHT);
  prevGray = result.nextGray;
  (self as unknown as Worker).postMessage({ type: "vision", frame: result.frame });
};

export {};
