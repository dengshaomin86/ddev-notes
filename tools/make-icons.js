/**
 * 生成扩展图标（纯 Node，无依赖）。
 * 图形：墨绿圆角方块上的一张纸，右上角折角用赭黄标记，纸上三行横线。
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

function crc32(buffer) {
  let c = -1;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

function hex(value) {
  return [
    parseInt(value.slice(1, 3), 16),
    parseInt(value.slice(3, 5), 16),
    parseInt(value.slice(5, 7), 16)
  ];
}

const BG = hex('#1F5D4C');
const PAPER = hex('#F7F5EA');
const FOLD = hex('#E7B84A');
const RULE = hex('#2F6B55');

function inRoundedRect(u, v, x0, y0, x1, y1, r) {
  if (u < x0 || u > x1 || v < y0 || v > y1) return false;
  const cx = Math.min(Math.max(u, x0 + r), x1 - r);
  const cy = Math.min(Math.max(v, y0 + r), y1 - r);
  const dx = u - cx;
  const dy = v - cy;
  return dx * dx + dy * dy <= r * r;
}

function inTriangle(px, py, ax, ay, bx, by, cx, cy) {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const hasNeg = d1 < 0 || d2 < 0 || d3 < 0;
  const hasPos = d1 > 0 || d2 > 0 || d3 > 0;
  return !(hasNeg && hasPos);
}

function shade(u, v, size) {
  const x0 = 0.29;
  const y0 = 0.175;
  const x1 = 0.715;
  const y1 = 0.825;
  const fold = 0.145;

  if (!inRoundedRect(u, v, 0, 0, 1, 1, 0.22)) return null;

  if (inRoundedRect(u, v, x0, y0, x1, y1, 0.025)) {
    if (inTriangle(u, v, x1, y0, x1 - fold, y0, x1, y0 + fold)) return FOLD;
    if (size >= 48 && inRoundedRect(u, v, 0.355, 0.4, 0.64, 0.432, 0.016)) return RULE;
    if (size >= 48 && inRoundedRect(u, v, 0.355, 0.515, 0.64, 0.547, 0.016)) return RULE;
    if (size >= 48 && inRoundedRect(u, v, 0.355, 0.63, 0.565, 0.662, 0.016)) return RULE;
    return PAPER;
  }
  return BG;
}

function render(size) {
  const scale = 4;
  const width = size * scale;
  const rgba = Buffer.alloc(size * size * 4);

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let hits = 0;
      let covered = 0;
      for (let sy = 0; sy < scale; sy += 1) {
        for (let sx = 0; sx < scale; sx += 1) {
          const u = (x + (sx + 0.5) / scale) / size;
          const v = (y + (sy + 0.5) / scale) / size;
          const color = shade(u, v, size);
          if (color) {
            r += color[0];
            g += color[1];
            b += color[2];
            hits += 1;
          }
          covered += 1;
        }
      }
      const offset = (y * size + x) * 4;
      if (!hits) {
        rgba[offset + 3] = 0;
        continue;
      }
      rgba[offset] = Math.round(r / hits);
      rgba[offset + 1] = Math.round(g / hits);
      rgba[offset + 2] = Math.round(b / hits);
      rgba[offset + 3] = Math.round((hits / covered) * 255);
    }
  }

  return encodePng(size, size, rgba);
}

const outputDir = path.join(__dirname, '..', 'icons');
fs.mkdirSync(outputDir, { recursive: true });
for (const size of [16, 32, 48, 128]) {
  const file = path.join(outputDir, `icon${size}.png`);
  fs.writeFileSync(file, render(size));
  console.log(`wrote ${path.relative(process.cwd(), file)}`);
}
