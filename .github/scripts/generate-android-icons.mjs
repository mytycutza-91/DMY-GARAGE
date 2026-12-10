import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePng(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0;
    rgba.copy(raw, y * (1 + w * 4) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function pointInPoly(x, y, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0];
    const yi = poly[i][1];
    const xj = poly[j][0];
    const yj = poly[j][1];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

function distSeg(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len2 = dx * dx + dy * dy;
  const t = len2 ? Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / len2)) : 0;
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function drawDmyIcon(size, paddingScale = 1, transparentBg = false) {
  const buf = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size * 0.43 * paddingScale;
  const stroke = Math.max(1.5, size * 0.048 * paddingScale);
  const hex = [];
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    hex.push([cx + rOuter * Math.cos(a), cy + rOuter * Math.sin(a)]);
  }

  // Diagonal stylized wrench behind DMY text
  const s = size * paddingScale;
  const ox = cx - s / 2;
  const oy = cy - s / 2;
  const wrenchHeadX = ox + s * 0.68;
  const wrenchHeadY = oy + s * 0.31;
  const wrenchTailX = ox + s * 0.34;
  const wrenchTailY = oy + s * 0.65;

  const glyphs = {
    D: ['1110', '1001', '1001', '1001', '1110'],
    M: ['10001', '11011', '10101', '10001', '10001'],
    Y: ['10001', '01010', '00100', '00100', '00100'],
  };
  const cell = s * 0.036;
  const textW = (4 + 1 + 5 + 1 + 5) * cell;
  const textH = 5 * cell;
  const tx0 = cx - textW / 2;
  const ty0 = cy - textH / 2 - s * 0.025;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      let r = 15;
      let g = 23;
      let b = 42;
      let a = transparentBg ? 0 : 255;

      const inHex = pointInPoly(px, py, hex);
      if (inHex) {
        r = 28;
        g = 39;
        b = 56;
        a = 255;
      }

      // Wrench silhouette subtle amber glow inside hex
      if (inHex) {
        const dShaft = distSeg(px, py, wrenchTailX, wrenchTailY, wrenchHeadX, wrenchHeadY);
        const dHead = Math.hypot(px - wrenchHeadX, py - wrenchHeadY);
        if (
          dShaft <= s * 0.042 ||
          (dHead <= s * 0.088 && dHead >= s * 0.04)
        ) {
          r = 160;
          g = 105;
          b = 18;
          a = 255;
        }
      }

      // Hex border
      let minD = 1e9;
      for (let i = 0; i < 6; i++) {
        const p1 = hex[i];
        const p2 = hex[(i + 1) % 6];
        minD = Math.min(minD, distSeg(px, py, p1[0], p1[1], p2[0], p2[1]));
      }
      if (minD <= stroke / 2) {
        r = 245;
        g = 158;
        b = 11;
        a = 255;
      }

      // Amber accent bar under DMY
      const barY0 = ty0 + textH + cell * 0.85;
      const barY1 = barY0 + cell * 0.65;
      if (px >= cx - textW * 0.42 && px <= cx + textW * 0.42 && py >= barY0 && py <= barY1) {
        r = 245;
        g = 158;
        b = 11;
        a = 255;
      }

      // Crisp DMY letters in white
      const gx = (px - tx0) / cell;
      const gy = (py - ty0) / cell;
      if (gy >= 0 && gy < 5 && gx >= 0 && gx < 16) {
        const row = Math.floor(gy);
        const col = Math.floor(gx);
        let on = false;
        if (col < 4) on = glyphs.D[row][col] === '1';
        else if (col >= 5 && col < 10) on = glyphs.M[row][col - 5] === '1';
        else if (col >= 11 && col < 16) on = glyphs.Y[row][col - 11] === '1';
        if (on) {
          r = 255;
          g = 255;
          b = 255;
          a = 255;
        }
      }

      const idx = (y * size + x) * 4;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
      buf[idx + 3] = a;
    }
  }
  return encodePng(size, size, buf);
}

const args = process.argv.slice(2);

if (args.includes('--public')) {
  fs.writeFileSync('public/pwa-192x192.png', drawDmyIcon(192, 0.96, false));
  fs.writeFileSync('public/pwa-512x512.png', drawDmyIcon(512, 0.96, false));
  fs.writeFileSync('public/pwa-maskable-512x512.png', drawDmyIcon(512, 0.74, false));
  fs.writeFileSync('public/apple-touch-icon.png', drawDmyIcon(180, 0.94, false));
  console.log('Generated public PWA icons');
}

const resDir = path.resolve('android/app/src/main/res');
if (fs.existsSync(resDir)) {
  const densities = [
    ['mipmap-mdpi', 48, 108],
    ['mipmap-hdpi', 72, 162],
    ['mipmap-xhdpi', 96, 216],
    ['mipmap-xxhdpi', 144, 324],
    ['mipmap-xxxhdpi', 192, 432],
  ];

  for (const [folder, legacySize, fgSize] of densities) {
    const dir = path.join(resDir, folder);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'ic_launcher.png'), drawDmyIcon(legacySize, 0.94, false));
    fs.writeFileSync(path.join(dir, 'ic_launcher_round.png'), drawDmyIcon(legacySize, 0.88, false));
    fs.writeFileSync(path.join(dir, 'ic_launcher_foreground.png'), drawDmyIcon(fgSize, 0.66, true));
  }

  const valuesDir = path.join(resDir, 'values');
  fs.mkdirSync(valuesDir, { recursive: true });
  fs.writeFileSync(
    path.join(valuesDir, 'ic_launcher_background.xml'),
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#0F172A</color>\n</resources>\n'
  );
  console.log('Generated Android APK launcher icons in', resDir);
}
