import type { ParsedCommand } from "./commandParser";
import { buildDrawing } from "./commandDrawing";

type ExportOptions = {
  filename?: string;
  sheetSizeMm?: number;
  pixelsPerMm?: number;
};

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

const readUint32 = (bytes: Uint8Array, offset: number) =>
  (bytes[offset] << 24) |
  (bytes[offset + 1] << 16) |
  (bytes[offset + 2] << 8) |
  bytes[offset + 3];

const writeUint32 = (value: number) => {
  const out = new Uint8Array(4);
  out[0] = (value >>> 24) & 0xff;
  out[1] = (value >>> 16) & 0xff;
  out[2] = (value >>> 8) & 0xff;
  out[3] = value & 0xff;
  return out;
};

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[i] = c >>> 0;
  }
  return table;
})();

const crc32 = (bytes: Uint8Array) => {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    c = crcTable[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
};

const createPhysChunk = (xppm: number, yppm: number) => {
  const type = new TextEncoder().encode("pHYs");
  const data = new Uint8Array(9);
  data.set(writeUint32(xppm), 0);
  data.set(writeUint32(yppm), 4);
  data[8] = 1;

  const length = writeUint32(data.length);
  const crcInput = new Uint8Array(type.length + data.length);
  crcInput.set(type, 0);
  crcInput.set(data, type.length);
  const crc = writeUint32(crc32(crcInput));

  const chunk = new Uint8Array(4 + type.length + data.length + 4);
  chunk.set(length, 0);
  chunk.set(type, 4);
  chunk.set(data, 8);
  chunk.set(crc, 8 + data.length);
  return chunk;
};

const insertPhysChunk = (pngBytes: Uint8Array, xppm: number, yppm: number) => {
  const signature = pngBytes.slice(0, 8);
  for (let i = 0; i < PNG_SIGNATURE.length; i += 1) {
    if (signature[i] !== PNG_SIGNATURE[i]) {
      return pngBytes;
    }
  }

  let offset = 8;
  let insertOffset = -1;
  while (offset + 8 <= pngBytes.length) {
    const length = readUint32(pngBytes, offset);
    const type = String.fromCharCode(
      pngBytes[offset + 4],
      pngBytes[offset + 5],
      pngBytes[offset + 6],
      pngBytes[offset + 7],
    );
    const chunkEnd = offset + 8 + length + 4;
    if (type === "IHDR") {
      insertOffset = chunkEnd;
      break;
    }
    offset = chunkEnd;
  }

  if (insertOffset === -1) return pngBytes;

  const physChunk = createPhysChunk(xppm, yppm);
  const out = new Uint8Array(pngBytes.length + physChunk.length);
  out.set(pngBytes.slice(0, insertOffset), 0);
  out.set(physChunk, insertOffset);
  out.set(pngBytes.slice(insertOffset), insertOffset + physChunk.length);
  return out;
};

export const exportCommandsToPng = async (
  commands: ParsedCommand[],
  options: ExportOptions = {},
) => {
  const sheetSizeMm = options.sheetSizeMm ?? 300;
  const pixelsPerMm = options.pixelsPerMm ?? 10;
  const filename = options.filename ?? "laser-drawing.png";
  const sizePx = Math.round(sheetSizeMm * pixelsPerMm);

  const canvas = document.createElement("canvas");
  canvas.width = sizePx;
  canvas.height = sizePx;
  const context = canvas.getContext("2d");
  if (!context) return;

  context.save();
  context.translate(0, sizePx);
  context.scale(pixelsPerMm, -pixelsPerMm);
  context.lineWidth = 1 / pixelsPerMm;
  context.strokeStyle = "#0a0a0a";
  context.lineCap = "square";

  const { segments } = buildDrawing(commands);
  context.beginPath();
  segments.forEach((segment) => {
    context.moveTo(segment.from.x, segment.from.y);
    context.lineTo(segment.to.x, segment.to.y);
  });
  context.stroke();
  context.restore();

  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, "image/png");
  });
  if (!blob) return;

  const buffer = new Uint8Array(await blob.arrayBuffer());
  const pixelsPerMeter = Math.round(pixelsPerMm * 1000);
  const patched = insertPhysChunk(buffer, pixelsPerMeter, pixelsPerMeter);

  const arrayBuffer = new ArrayBuffer(patched.byteLength);
  new Uint8Array(arrayBuffer).set(patched);
  const finalBlob = new Blob([arrayBuffer], { type: "image/png" });
  const url = URL.createObjectURL(finalBlob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
