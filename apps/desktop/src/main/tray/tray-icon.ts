import { nativeImage, type NativeImage } from "electron";

const SIZE = 18;
/** Three shrinking bars, like a sieve: left edge, top edge and width, in points. */
const bars = [
  [2, 4, 14],
  [5, 8, 8],
  [7, 12, 4],
] as const;
const BAR_HEIGHT = 2;
const OPAQUE = 255;

/** Drawn here so that it is sharp at both resolutions. macOS recolours it to suit the menu bar. */
export function trayIcon(): NativeImage {
  const icon = nativeImage.createEmpty();
  for (const scaleFactor of [1, 2]) {
    const pixels = SIZE * scaleFactor;
    icon.addRepresentation({
      scaleFactor,
      width: pixels,
      height: pixels,
      buffer: draw(pixels, scaleFactor),
    });
  }
  icon.setTemplateImage(true);
  return icon;
}

function draw(pixels: number, scale: number): Buffer {
  const bitmap = Buffer.alloc(pixels * pixels * 4);
  for (const [left, top, width] of bars) {
    for (let y = top * scale; y < (top + BAR_HEIGHT) * scale; y++)
      for (let x = left * scale; x < (left + width) * scale; x++)
        bitmap[(y * pixels + x) * 4 + 3] = OPAQUE;
  }
  return bitmap;
}
