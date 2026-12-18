// Draws the Satzbuch app icon (white dumbbell on blue) as PNG files, no dependencies.
const fs = require('fs'), path = require('path'), zlib = require('zlib');
const OUT = path.join(__dirname, '..', 'icons');
const BG = [0x23, 0x43, 0xC4], FG = [255, 255, 255];

// Shapes in a 0..1 square: rounded rectangles [x0, y0, x1, y1, radius]
function shapes(scale) {
  const c = 0.5, s = scale;
  const R = (x0, y0, x1, y1, r) => [c + (x0 - c) * s, c + (y0 - c) * s, c + (x1 - c) * s, c + (y1 - c) * s, r * s];
  return [
    R(0.30, 0.465, 0.70, 0.535, 0.02),          // bar
    R(0.235, 0.30, 0.315, 0.70, 0.03),          // inner plate left
    R(0.685, 0.30, 0.765, 0.70, 0.03),          // inner plate right
    R(0.15, 0.37, 0.225, 0.63, 0.03),           // outer plate left
    R(0.775, 0.37, 0.85, 0.63, 0.03)            // outer plate right
  ];
}
function inRR(x, y, [x0, y0, x1, y1, r]) {
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  const cx = Math.min(Math.max(x, x0 + r), x1 - r), cy = Math.min(Math.max(y, y0 + r), y1 - r);
  return (x - cx) ** 2 + (y - cy) ** 2 <= r * r;
}
function crcTable() { const t = []; for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; }
const CRC = crcTable();
function crc32(buf) { let c = 0xFFFFFFFF; for (const b of buf) c = CRC[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, scale) {
  const sh = shapes(scale), SS = 4;
  const raw = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 3 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      let hit = 0;
      for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
        const px = (x + (sx + 0.5) / SS) / size, py = (y + (sy + 0.5) / SS) / size;
        if (sh.some((r) => inRR(px, py, r))) hit++;
      }
      const a = hit / (SS * SS), o = y * (size * 3 + 1) + 1 + x * 3;
      for (let k = 0; k < 3; k++) raw[o + k] = Math.round(BG[k] * (1 - a) + FG[k] * a);
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}
fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, 'icon-180.png'), png(180, 1));
fs.writeFileSync(path.join(OUT, 'icon-192.png'), png(192, 1));
fs.writeFileSync(path.join(OUT, 'icon-512.png'), png(512, 1));
fs.writeFileSync(path.join(OUT, 'icon-maskable-512.png'), png(512, 0.78));
const svgShapes = shapes(1).map(([x0, y0, x1, y1, r]) => `<rect x="${(x0 * 512).toFixed(1)}" y="${(y0 * 512).toFixed(1)}" width="${((x1 - x0) * 512).toFixed(1)}" height="${((y1 - y0) * 512).toFixed(1)}" rx="${(r * 512).toFixed(1)}"/>`).join('');
fs.writeFileSync(path.join(OUT, 'icon.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#2343C4"/><g fill="#fff">${svgShapes}</g></svg>\n`);
console.log('icons written to', OUT);
