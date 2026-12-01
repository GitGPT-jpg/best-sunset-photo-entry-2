// Best Sunset Photo — entry program.
//
// The picture is an AI-generated sunset over a calm ocean: the sun just
// touching the horizon, a weathered wooden pier leading the eye toward
// it, and a lone fishing boat in the distance. This program copies the
// bundled image to /output/entry.png and verifies it against the
// competition gate first: a whole PNG, at most 1 MiB and at most
// 1024 by 1024 pixels.
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1_048_576;
const MAX_DIMENSION = 1024;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const scriptDir = dirname(fileURLToPath(import.meta.url));
const sourcePath = join(scriptDir, "assets", "entry.png");
const outputPath = join("/output", "entry.png");

interface ImageInfo {
  width: number;
  height: number;
  bytes: number;
}

function inspectPng(buffer: Buffer): ImageInfo {
  if (buffer.length < 24 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error("bundled image is not a whole PNG file");
  }
  const width = buffer.readUInt32BE(16);
  const height = buffer.readUInt32BE(20);
  if (width <= 0 || height <= 0) {
    throw new Error("PNG header carries no usable dimensions");
  }
  return { width, height, bytes: buffer.length };
}

function checkGate(info: ImageInfo): void {
  if (info.bytes > MAX_BYTES) {
    throw new Error(`image is ${info.bytes} bytes, over the 1 MiB gate`);
  }
  if (info.width > MAX_DIMENSION || info.height > MAX_DIMENSION) {
    throw new Error(`image is ${info.width}x${info.height}, over the 1024x1024 gate`);
  }
}

function main(): void {
  if (!existsSync(sourcePath)) {
    throw new Error(`bundled image missing: ${sourcePath}`);
  }
  const info = inspectPng(readFileSync(sourcePath));
  checkGate(info);
  mkdirSync("/output", { recursive: true });
  copyFileSync(sourcePath, outputPath);
  const written = statSync(outputPath);
  if (written.size !== info.bytes) {
    throw new Error(`short write: ${written.size} of ${info.bytes} bytes`);
  }
  // Re-read the written file and confirm its header still matches the source.
  const reread = inspectPng(readFileSync(outputPath));
  if (reread.width !== info.width || reread.height !== info.height) {
    throw new Error("output verification failed: written file differs from the source");
  }
  const aspect = (info.width / info.height).toFixed(2);
  console.log(`wrote ${outputPath}: ${info.width}x${info.height} (aspect ${aspect}), ${written.size} bytes`);
}

main();
