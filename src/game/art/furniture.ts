import { type ArtSheet, type Ctx, bands, bevel, capsule, disc, ellipse, flame, hash, mix, poly, r, shade, sheet, single, wood } from './util';

const WOOD = '#8a5a33', WOOD_D = '#5e3c22', WOOD_L = '#b07a48';
const IRON = '#5b5f6b', IRON_L = '#9aa0ad', IRON_D = '#3c3f48';
const GOLD = '#e8b93a', GOLD_L = '#ffe58a', GOLD_D = '#a87a1e';
const STONE_B = ['#6b6772', '#7c7884', '#5e5a66'];

function bricks(x: Ctx, X: number, Y: number, W: number, H: number, bw = 24, bh = 12) {
  r(x, '#2f2c34', X, Y, W, H);
  for (let row = 0; row * bh < H; row++) {
    const off = row % 2 ? bw / 2 : 0;
    for (let bx = -bw; bx < W; bx += bw) {
      const x0 = Math.max(0, bx + off + 1), x1 = Math.min(W, bx + off + bw - 1);
      const y0 = row * bh + 1, y1 = Math.min(H, row * bh + bh - 1);
      if (x1 <= x0 || y1 <= y0) continue;
      const c = STONE_B[Math.floor(hash(bx, row, X) * 3)];
      r(x, c, X + x0, Y + y0, x1 - x0, y1 - y0);
      r(x, shade(c, 0.08), X + x0, Y + y0, x1 - x0, 2);
    }
  }
}

function chestArt(gold: boolean) {
  return sheet(96, 80, 2, (x, ox, f) => {
    const body = gold ? GOLD : WOOD, dark = gold ? GOLD_D : WOOD_D, band = gold ? '#7a5a1a' : IRON;
    // body
    if (gold) bevel(x, ox + 6, 36, 84, 42, body, 3, 0.12);
    else wood(x, ox + 6, 36, 84, 42, body, 14, false, 3);
    r(x, band, ox + 6, 50, 84, 5);
    r(x, band, ox + 16, 36, 6, 42);
    r(x, band, ox + 74, 36, 6, 42);
    r(x, shade(band, 0.2), ox + 16, 36, 2, 42);
    if (f === 0) {
      // closed lid (rounded)
      ellipse(x, dark, ox + 48, 30, 44, 14);
      r(x, dark, ox + 4, 30, 88, 8);
      ellipse(x, body, ox + 48, 30, 41, 11);
      r(x, body, ox + 7, 30, 82, 6);
      r(x, shade(body, 0.15), ox + 20, 22, 56, 3);
      r(x, band, ox + 16, 18, 6, 20);
      r(x, band, ox + 74, 18, 6, 20);
      // lock
      bevel(x, ox + 40, 30, 16, 18, gold ? '#fff2b8' : GOLD, 2);
      r(x, '#2b1d16', ox + 46, 36, 4, 7);
    } else {
      // open: dark interior + treasure glow + lid tilted back
      r(x, '#1c120c', ox + 10, 26, 76, 12);
      for (let i = 0; i < 9; i++) disc(x, i % 3 ? GOLD : GOLD_L, ox + 18 + i * 7, 32 - (i % 2) * 2, 4);
      disc(x, '#8fd2ff', ox + 40, 28, 4);
      disc(x, '#ff6b8a', ox + 60, 29, 3);
      poly(x, dark, [[ox + 6, 26], [ox + 14, 2], [ox + 82, 2], [ox + 90, 26]]);
      poly(x, body, [[ox + 10, 24], [ox + 17, 5], [ox + 79, 5], [ox + 86, 24]]);
      r(x, band, ox + 18, 5, 6, 20);
      r(x, band, ox + 72, 5, 6, 20);
    }
  });
}

/** One picture per project, framed. */
export function buildFurniture(): Record<string, ArtSheet> {
  const a: Record<string, ArtSheet> = {};

  a.bed = single(192, 80, (x) => {
    wood(x, 0, 6, 16, 74, WOOD, 16, true, 1); // headboard
    ellipse(x, WOOD_L, 8, 8, 9, 6);
    wood(x, 176, 30, 16, 50, WOOD, 16, true, 2); // footboard
    r(x, WOOD_D, 14, 58, 164, 12);
    bands(x, 16, 40, 162, 18, '#f1e8d6', '#d8ccb4', 3); // mattress
    bevel(x, 18, 28, 36, 16, '#fbf6ea', 2, 0.06); // pillow
    bands(x, 54, 34, 124, 26, '#b63a44', '#86252f', 4); // blanket
    for (let i = 62; i < 176; i += 18) r(x, '#e8c058', i, 42, 6, 6);
    r(x, '#d6545c', 54, 34, 124, 3);
    r(x, WOOD_D, 18, 70, 10, 10);
    r(x, WOOD_D, 164, 70, 10, 10);
  });

  a.fireplace = sheet(192, 192, 4, (x, ox, f) => {
    bricks(x, ox + 16, 0, 160, 192);
    bricks(x, ox + 4, 72, 184, 120);
    r(x, '#141014', ox + 52, 110, 88, 82); // firebox
    bands(x, ox + 58, 116, 76, 76, '#2a1812', '#4a2216', 4);
    bevel(x, ox, 60, 192, 16, WOOD_D, 3, 0.12); // mantel
    r(x, WOOD_L, ox, 60, 192, 3);
    capsule(x, '#4e321e', ox + 66, 182, ox + 126, 178, 6);
    capsule(x, '#6e4a2e', ox + 72, 174, ox + 122, 182, 6);
    flame(x, ox + 82, 178, f, 1.25);
    flame(x, ox + 110, 178, f + 2, 1.05);
    r(x, '#ff7a22', ox + 66, 186, 60, 2);
    // mantel decor: candle, clock, books
    r(x, '#f3e6c8', ox + 20, 40, 6, 20);
    flame(x, ox + 23, 40, f, 0.25);
    disc(x, WOOD_D, ox + 96, 44, 14);
    disc(x, '#f3e6c8', ox + 96, 44, 11);
    capsule(x, '#2b1d16', ox + 96, 44, ox + 96, 36, 1);
    capsule(x, '#2b1d16', ox + 96, 44, ox + 102, 46, 1);
    bevel(x, ox + 150, 34, 8, 26, '#4b6fa8', 1);
    bevel(x, ox + 158, 38, 8, 22, '#a8323a', 1);
    bevel(x, ox + 166, 36, 7, 24, '#4e9a3a', 1);
  });

  a.sofa = single(160, 80, (x) => {
    bevel(x, 8, 10, 144, 40, '#6a3a5a', 3, 0.1); // back
    for (let i = 0; i < 3; i++) bevel(x, 18 + i * 42, 16, 38, 30, '#7d4a6c', 2, 0.08);
    bevel(x, 0, 30, 22, 40, '#5a2e4c', 3, 0.1); // arms
    bevel(x, 138, 30, 22, 40, '#5a2e4c', 3, 0.1);
    bevel(x, 20, 46, 120, 20, '#8a5478', 3, 0.1); // seat
    bevel(x, 110, 34, 22, 16, '#e8c058', 2, 0.1); // cushion
    r(x, WOOD_D, 6, 68, 10, 12);
    r(x, WOOD_D, 144, 68, 10, 12);
  });

  a.lamp = sheet(48, 176, 2, (x, ox, f) => {
    poly(x, f ? '#ffd88a' : '#d8c8a8', [[ox + 8, 46], [ox + 14, 4], [ox + 34, 4], [ox + 40, 46]]);
    if (f) r(x, '#fff1c8', ox + 16, 10, 16, 30);
    r(x, shade(f ? '#ffd88a' : '#d8c8a8', -0.15), ox + 8, 42, 32, 4);
    r(x, '#3a2a20', ox + 22, 46, 4, 118);
    r(x, '#5a4232', ox + 23, 46, 1, 118);
    ellipse(x, '#3a2a20', ox + 24, 168, 16, 6);
    r(x, '#e8b93a', ox + 30, 60, 2, 14); // pull cord
  });

  a.jukebox = sheet(96, 128, 4, (x, ox, f) => {
    poly(x, '#7a2a3a', [[ox + 6, 128], [ox + 6, 36], [ox + 48, 4], [ox + 90, 36], [ox + 90, 128]]);
    poly(x, '#a83a4c', [[ox + 12, 124], [ox + 12, 40], [ox + 48, 12], [ox + 84, 40], [ox + 84, 124]]);
    // glowing arch
    const glow = ['#ffd27a', '#ff9ad0', '#8fd2ff', '#9aff9a'];
    for (let i = 0; i < 7; i++) disc(x, glow[(i + f) % 4], ox + 48 + Math.cos(Math.PI + (i / 6) * Math.PI) * 26, 44 + Math.sin(Math.PI + (i / 6) * Math.PI) * 20, 4);
    bevel(x, ox + 24, 50, 48, 30, '#2a1d26', 2);
    disc(x, '#111', ox + 48, 65, 12);
    disc(x, '#a8323a', ox + 48, 65, 4);
    r(x, GOLD, ox + 20, 88, 56, 4);
    for (let i = 0; i < 6; i++) r(x, '#1a1018', ox + 22 + i * 9, 96, 6, 22);
    // notes
    if (f % 2) { r(x, '#fff', ox + 78, 10, 3, 10); disc(x, '#fff', ox + 76, 20, 3); }
  });

  a.signpost = single(128, 128, (x) => {
    wood(x, 56, 44, 16, 84, WOOD_D, 16, true, 4);
    bevel(x, 4, 8, 120, 48, '#b3804c', 4, 0.12);
    wood(x, 8, 12, 112, 40, '#b3804c', 10, false, 5);
    r(x, '#4a3324', 12, 16, 4, 4);
    r(x, '#4a3324', 112, 16, 4, 4);
    // carved arrow (decorative)
    poly(x, '#6e4a2e', [[22, 32], [92, 32], [92, 24], [108, 34], [92, 44], [92, 36], [22, 36]]);
  });

  a.mailbox = single(48, 112, (x) => {
    wood(x, 18, 44, 12, 68, WOOD_D, 12, true, 6);
    bevel(x, 2, 14, 44, 34, '#2f5d8a', 3, 0.14);
    ellipse(x, '#3a72a8', 24, 16, 22, 10);
    r(x, '#1f3f5e', 4, 42, 40, 6);
    r(x, '#0f1a26', 8, 28, 22, 5);
    r(x, '#f3e6c8', 10, 24, 14, 4); // letter peeking out
    r(x, '#a8323a', 40, 0, 4, 26);
    bevel(x, 40, 0, 8, 10, '#d0454c', 1);
  });

  a.campfire = sheet(128, 64, 4, (x, ox, f) => {
    for (let i = 0; i < 6; i++) ellipse(x, STONE_B[i % 3], ox + 18 + i * 18, 58, 10, 6);
    capsule(x, '#4e321e', ox + 30, 52, ox + 98, 44, 6);
    capsule(x, '#6e4a2e', ox + 32, 44, ox + 96, 52, 6);
    flame(x, ox + 64, 48, f, 1.1);
  });

  a.lamppost = single(64, 256, (x) => {
    r(x, '#24262c', 28, 48, 8, 200);
    r(x, '#3a3d45', 30, 48, 2, 200);
    poly(x, '#24262c', [[16, 256], [48, 256], [40, 240], [24, 240]]);
    r(x, '#24262c', 14, 44, 36, 6);
    poly(x, '#24262c', [[18, 8], [46, 8], [52, 16], [12, 16]]);
    r(x, '#ffd27a', 18, 16, 28, 28);
    r(x, '#fff1c0', 24, 20, 16, 20);
    r(x, '#24262c', 30, 16, 4, 28);
  });

  a.rack = single(192, 96, (x) => {
    wood(x, 0, 0, 192, 76, '#6e4a2c', 19, false, 7);
    r(x, WOOD_D, 0, 0, 192, 4);
    r(x, WOOD_D, 0, 72, 192, 4);
    for (const px of [30, 94, 158]) {
      r(x, '#c9a26b', px, 22, 6, 6);
      r(x, '#c9a26b', px, 52, 6, 6);
    }
    poly(x, WOOD_D, [[8, 76], [20, 76], [14, 96]]);
    poly(x, WOOD_D, [[172, 76], [184, 76], [178, 96]]);
  });

  a.workbench = single(128, 64, (x) => {
    wood(x, 0, 6, 128, 16, WOOD, 8, false, 8);
    r(x, WOOD_L, 0, 6, 128, 2);
    wood(x, 6, 22, 14, 42, WOOD_D, 14, true, 9);
    wood(x, 108, 22, 14, 42, WOOD_D, 14, true, 10);
    r(x, WOOD, 20, 44, 88, 6);
    // saw + hammer + plank on top
    poly(x, IRON_L, [[16, 6], [58, 6], [58, 0], [20, 2]]);
    bevel(x, 58, 0, 10, 6, WOOD, 1);
    r(x, WOOD_L, 80, 2, 30, 4);
    bevel(x, 92, -2, 14, 6, IRON, 1);
  });

  a.anvil = single(96, 64, (x) => {
    wood(x, 24, 38, 48, 26, '#5e4030', 12, true, 11); // stump
    ellipse(x, '#8a6a4a', 48, 38, 24, 4);
    poly(x, IRON_D, [[6, 10], [22, 6], [82, 6], [86, 18], [62, 20], [58, 34], [38, 34], [34, 20], [14, 18]]);
    r(x, IRON_L, 22, 6, 60, 3);
    r(x, shade(IRON_D, -0.08), 38, 28, 20, 6);
  });

  a.furnace = sheet(128, 128, 4, (x, ox, f) => {
    poly(x, '#4a4752', [[ox + 8, 128], [ox + 8, 40], [ox + 30, 12], [ox + 98, 12], [ox + 120, 40], [ox + 120, 128]]);
    bricks(x, ox + 14, 36, 100, 92, 20, 10);
    r(x, '#2b282f', ox + 46, 0, 36, 16);
    r(x, '#141014', ox + 34, 70, 60, 56);
    bands(x, ox + 38, 74, 52, 52, '#3a1a10', '#ff6a1a', 4);
    flame(x, ox + 64, 124, f, 1);
  });

  a.weather = sheet(64, 160, 4, (x, ox, f) => {
    wood(x, ox + 26, 70, 12, 90, WOOD_D, 12, true, 12);
    ellipse(x, WOOD_D, ox + 32, 156, 22, 4);
    bevel(x, ox + 6, 56, 52, 14, '#4a3324', 2);
    // glass dome
    ellipse(x, '#9cc6e8', ox + 32, 36, 26, 26);
    ellipse(x, '#1c2a40', ox + 32, 36, 23, 23);
    r(x, 'rgba(255,255,255,0.35)', ox + 16, 18, 4, 12);
    const cx = ox + 32, cy = 36;
    if (f === 0) {
      disc(x, '#ffd45c', cx, cy, 9);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        capsule(x, '#ffd45c', cx + Math.cos(a) * 12, cy + Math.sin(a) * 12, cx + Math.cos(a) * 16, cy + Math.sin(a) * 16, 1.2);
      }
    } else {
      ellipse(x, f === 2 ? '#6a6f80' : '#c8d0dc', cx, cy - 4, 15, 8);
      disc(x, f === 2 ? '#6a6f80' : '#c8d0dc', cx - 7, cy - 8, 7);
      if (f === 1) for (let i = 0; i < 4; i++) r(x, '#6fb8ff', cx - 10 + i * 6, cy + 6 + (i % 2) * 3, 2, 6);
      if (f === 2) poly(x, '#ffe14a', [[cx + 2, cy], [cx - 6, cy + 10], [cx, cy + 10], [cx - 4, cy + 18], [cx + 8, cy + 6], [cx + 2, cy + 6]]);
      if (f === 3) for (let i = 0; i < 5; i++) disc(x, '#ffffff', cx - 12 + i * 6, cy + 8 + (i % 2) * 4, 2);
    }
  });

  a.barrel = single(64, 96, (x) => {
    ellipse(x, '#6e4428', 32, 48, 26, 46);
    r(x, '#6e4428', 8, 12, 48, 76);
    for (let i = 0; i < 5; i++) r(x, mix('#7a4c2a', '#93613a', hash(i, 1, 1)), 10 + i * 9, 6, 8, 86);
    r(x, IRON, 4, 20, 56, 6);
    r(x, IRON, 4, 68, 56, 6);
    r(x, IRON_L, 4, 20, 56, 2);
    ellipse(x, '#5a3820', 32, 8, 24, 5);
  });

  a.crate = single(64, 64, (x) => {
    bevel(x, 0, 0, 64, 64, '#5e3c22', 4, 0.1);
    wood(x, 6, 6, 52, 52, '#a0693d', 13, false, 13);
    capsule(x, '#7a4c2a', 8, 8, 56, 56, 4);
    r(x, '#5e3c22', 0, 28, 64, 6);
  });

  a.plantpot = single(64, 112, (x) => {
    poly(x, '#a0522d', [[12, 72], [52, 72], [46, 112], [18, 112]]);
    r(x, '#c46a3a', 10, 70, 44, 6);
    capsule(x, '#3d7c2e', 32, 72, 32, 20, 2);
    for (let i = 0; i < 7; i++) {
      const a = -Math.PI / 2 + (i - 3) * 0.45, len = 26 + (i % 2) * 10;
      const ex = 32 + Math.cos(a) * len, ey = 52 + Math.sin(a) * len * 0.9;
      capsule(x, i % 2 ? '#4f9a3a' : '#6cbf4b', 32, 54, ex, ey, 4);
    }
  });

  // side-view chair facing right: tall back on the left, seat at knee height so seated feet reach the floor
  a.chair = single(64, 96, (x) => {
    wood(x, 8, 0, 12, 96, WOOD_D, 12, true, 14);
    for (let i = 0; i < 3; i++) r(x, WOOD, 10, 8 + i * 16, 8, 8);
    bevel(x, 6, 64, 52, 10, WOOD, 2);
    r(x, WOOD_L, 8, 64, 48, 2);
    wood(x, 46, 74, 10, 22, WOOD_D, 10, true, 15);
    r(x, WOOD_D, 18, 84, 30, 4);
  });

  a.desk = single(192, 112, (x) => {
    bevel(x, 0, 40, 192, 12, WOOD_D, 3, 0.12);
    wood(x, 8, 52, 14, 60, WOOD_D, 14, true, 16);
    bevel(x, 112, 52, 72, 60, WOOD, 3, 0.1);
    r(x, WOOD_D, 116, 80, 64, 2);
    r(x, GOLD, 142, 64, 12, 3);
    r(x, GOLD, 142, 94, 12, 3);
    // CV scroll, quill + ink, stacked books (the candle is its own sprite)
    bevel(x, 30, 30, 44, 10, '#f3e6c8', 2);
    for (let i = 0; i < 3; i++) r(x, '#b8a88a', 36, 32 + i * 2, 30, 1);
    disc(x, '#f3e6c8', 30, 35, 5);
    disc(x, '#f3e6c8', 74, 35, 5);
    bevel(x, 84, 30, 12, 10, '#1b1b2a', 2);
    capsule(x, '#f4efe6', 90, 30, 100, 8, 2);
    bevel(x, 6, 26, 20, 7, '#4b6fa8', 1);
    bevel(x, 8, 19, 18, 7, '#a8323a', 1);
    bevel(x, 6, 33, 22, 7, '#4e9a3a', 1);
  });

  a.bookshelf = single(128, 192, (x) => {
    bevel(x, 0, 0, 128, 192, WOOD_D, 6, 0.1);
    r(x, '#2a1c14', 8, 8, 112, 176);
    const cols = ['#a8323a', '#4b6fa8', '#4e9a3a', '#e0b04a', '#8a5aa8', '#d0d0d0', '#c46a2a', '#2f6a7a'];
    for (let s = 0; s < 4; s++) {
      const sy = 8 + s * 44;
      let bx = 10;
      while (bx < 112) {
        const bw = 7 + Math.floor(hash(bx, s, 1) * 6), bh = 26 + Math.floor(hash(s, bx, 2) * 12);
        const c = cols[Math.floor(hash(bx, s, 3) * cols.length)];
        if (hash(bx, s, 5) < 0.12) {
          // leaning book
          poly(x, c, [[bx, sy + 38], [bx + bw, sy + 38], [bx + bw + 8, sy + 38 - bh], [bx + 8, sy + 38 - bh]]);
          bx += bw + 10;
          continue;
        }
        bevel(x, bx, sy + 38 - bh, bw, bh, c, 1, 0.12);
        r(x, shade(c, 0.25), bx + 1, sy + 44 - bh, bw - 2, 2);
        bx += bw + (hash(bx, s, 4) < 0.15 ? 4 : 1);
      }
      bevel(x, 6, sy + 38, 116, 6, WOOD, 2);
    }
    // graduation cap on top shelf (education)
    poly(x, '#1a1a22', [[64, -0], [92, 6], [64, 12], [36, 6]]);
  });

  a.trophyshelf = single(256, 160, (x) => {
    wood(x, 0, 0, 256, 140, '#3e2a1f', 20, false, 17);
    bevel(x, 0, 0, 256, 6, WOOD_D, 2);
    bevel(x, 0, 130, 256, 12, WOOD_D, 3, 0.12);
    r(x, WOOD_L, 0, 130, 256, 2);
    poly(x, WOOD_D, [[20, 142], [40, 142], [26, 160]]);
    poly(x, WOOD_D, [[216, 142], [236, 142], [230, 160]]);
    // big 2nd-place trophy (silver with gold trim)
    const cx = 128;
    bevel(x, cx - 34, 114, 68, 16, '#3c3f48', 3);
    bevel(x, cx - 26, 102, 52, 12, '#5b5f6b', 2);
    r(x, '#c9ccd6', cx - 6, 78, 12, 24);
    ellipse(x, '#c9ccd6', cx, 74, 14, 6);
    poly(x, '#dfe2ea', [[cx - 36, 18], [cx + 36, 18], [cx + 30, 48], [cx + 14, 70], [cx - 14, 70], [cx - 30, 48]]);
    poly(x, '#ffffff', [[cx - 28, 22], [cx - 16, 22], [cx - 16, 56], [cx - 22, 48]]);
    r(x, '#a9adb8', cx + 18, 24, 8, 34);
    capsule(x, '#dfe2ea', cx - 38, 26, cx - 50, 40, 4);
    capsule(x, '#dfe2ea', cx - 50, 40, cx - 30, 54, 4);
    capsule(x, '#dfe2ea', cx + 38, 26, cx + 50, 40, 4);
    capsule(x, '#dfe2ea', cx + 50, 40, cx + 30, 54, 4);
    r(x, GOLD, cx - 36, 16, 72, 5);
    disc(x, GOLD, cx, 40, 12);
    disc(x, GOLD_L, cx - 3, 37, 5);
    r(x, '#7a5a1a', cx - 3, 34, 6, 12); // "2"
    bevel(x, cx - 18, 118, 36, 8, GOLD, 1); // plaque
    // medals
    for (const [mx, c1, c2] of [[40, '#4b6fa8', '#c9ccd6'], [76, '#a8323a', GOLD]] as [number, string, string][]) {
      poly(x, c1, [[mx - 8, 10], [mx + 8, 10], [mx + 4, 60], [mx - 4, 60]]);
      disc(x, shade(c2, -0.2), mx, 72, 15);
      disc(x, c2, mx, 72, 12);
      disc(x, '#ffffff', mx - 4, 68, 3);
    }
    // framed team photo (silhouettes)
    bevel(x, 168, 28, 72, 56, GOLD_D, 3);
    bands(x, 174, 34, 60, 44, '#6fa8d8', '#3a7a4a', 3);
    for (let i = 0; i < 5; i++) {
      disc(x, '#2a2230', 182 + i * 11, 56, 4);
      r(x, '#2a2230', 178 + i * 11, 60, 9, 18);
    }
    // football
    disc(x, '#f4efe6', 206, 116, 13);
    poly(x, '#1a1a1a', [[202, 110], [210, 110], [212, 117], [206, 122], [200, 117]]);
  });

  a.banner = single(48, 160, (x) => {
    capsule(x, WOOD_D, 2, 4, 46, 4, 3);
    poly(x, '#a8323a', [[6, 6], [42, 6], [42, 150], [24, 136], [6, 150]]);
    r(x, '#7d2129', 6, 6, 6, 140);
    r(x, GOLD, 6, 14, 36, 3);
    disc(x, GOLD, 24, 52, 10);
    disc(x, GOLD_L, 21, 49, 4);
    poly(x, GOLD, [[18, 64], [30, 64], [24, 86]]);
  });

  a.chest_wood = chestArt(false);
  a.chest_gold = chestArt(true);

  a.door = sheet(64, 192, 2, (x, ox, f) => {
    if (f === 0) {
      bevel(x, ox + 10, 0, 44, 192, WOOD_D, 3);
      wood(x, ox + 14, 4, 36, 184, WOOD, 12, true, 18);
      r(x, WOOD_D, ox + 14, 40, 36, 6);
      r(x, WOOD_D, ox + 14, 140, 36, 6);
      disc(x, GOLD, ox + 44, 100, 4);
      r(x, IRON, ox + 10, 24, 12, 6);
      r(x, IRON, ox + 10, 162, 12, 6);
    } else {
      bevel(x, ox, 0, 12, 192, WOOD_D, 2);
      r(x, WOOD, ox + 3, 4, 6, 184);
      r(x, IRON, ox + 6, 24, 8, 6);
      r(x, IRON, ox + 6, 162, 8, 6);
    }
  });

  a.torch = sheet(64, 64, 4, (x, ox, f) => {
    poly(x, '#5e3c22', [[ox + 28, 34], [ox + 36, 34], [ox + 34, 62], [ox + 30, 62]]);
    r(x, IRON, ox + 26, 30, 12, 6);
    flame(x, ox + 32, 32, f, 0.75);
  });

  // tree canopies: 0 = round oak, 1 = tall leafy crown, 2 = pine. Leaves are drawn as overlapping
  // scalloped clumps (dark underside, lit top-left) so they read as foliage at 16px.
  const canopy = (v: number) =>
    single(256, 256, (x) => {
      const pal = [
        ['#1c4a1e', '#2a6326', '#3b7f2e', '#57a03c', '#7cc256'],
        ['#1a4528', '#275c34', '#367a42', '#4f9a55', '#76bd6e'],
        ['#13382a', '#1d4d36', '#286244', '#377a52', '#4f9466'],
      ][v];
      if (v === 2) {
        // pine: five stacked tiers, narrower towards the top, on a short dark core
        r(x, '#4a3020', 122, 200, 12, 56);
        for (let t = 0; t < 5; t++) {
          const yb = 232 - t * 40, half = 100 - t * 18, top = yb - 64;
          poly(x, pal[0], [[128 - half, yb], [128 + half, yb], [128, top]]);
          poly(x, pal[2], [[128 - half + 10, yb - 8], [128 + half - 22, yb - 8], [128 - 4, top + 10]]);
          poly(x, pal[3], [[128 - half + 18, yb - 12], [128 - 8, yb - 12], [128 - 6, top + 18]]);
          for (let k = -half + 16; k < half - 8; k += 16) r(x, pal[1], 128 + k, yb - 6, 8, 6);
        }
        return;
      }
      const lumps: [number, number, number][] =
        v === 0
          ? [[128, 110, 76], [64, 150, 50], [192, 150, 50], [96, 186, 46], [160, 186, 46], [128, 70, 52]]
          : [[128, 96, 54], [128, 150, 66], [86, 128, 42], [170, 128, 42], [104, 196, 40], [152, 196, 40], [128, 52, 40]];
      const inside = (px: number, py: number, pad = 0) => lumps.some(([cx, cy, rad]) => Math.hypot(px - cx, py - cy) < rad - pad);
      // silhouette with a darker underside
      for (const [cx, cy, rad] of lumps) disc(x, pal[0], cx, cy, rad);
      for (const [cx, cy, rad] of lumps) disc(x, pal[1], cx - 4, cy - 6, rad - 8);
      // leaf clumps on a staggered grid: shadow, body, highlight
      for (let gy = 20; gy < 240; gy += 24)
        for (let gx = 16 + ((gy / 24) % 2) * 12; gx < 248; gx += 24) {
          const jx = gx + (hash(gx, gy, v) - 0.5) * 8, jy = gy + (hash(gy, gx, v) - 0.5) * 8;
          if (!inside(jx, jy, 14)) continue;
          const lit = jy < 130 ? 1 : 0;
          disc(x, pal[1], jx + 3, jy + 4, 13);
          disc(x, pal[2 + lit], jx, jy, 11);
          disc(x, pal[3 + lit], jx - 4, jy - 4, 5);
        }
      // a few branches peeking out underneath
      capsule(x, '#4a3020', 128, 250, 96, 200, 5);
      capsule(x, '#4a3020', 128, 250, 166, 206, 5);
      r(x, '#4a3020', 122, 210, 12, 46);
      if (v === 0) for (let i = 0; i < 6; i++) disc(x, '#d84a3a', 70 + hash(i, 9, 9) * 116, 80 + hash(9, i, 9) * 90, 5); // apples
    });
  a.canopy0 = canopy(0);
  a.canopy1 = canopy(1);
  a.canopy2 = canopy(2);

  a.plants = sheet(64, 64, 6, (x, ox, f) => {
    if (f <= 1) {
      for (let i = 0; i < 9; i++) {
        const bx = ox + 6 + i * 6 + f * 3, h = 12 + Math.floor(hash(i, f, 1) * 18);
        capsule(x, i % 2 ? '#4f9a3a' : '#6cbf4b', bx, 64, bx + (hash(i, 2, f) - 0.5) * 8, 64 - h, 1.5);
      }
    } else if (f <= 4) {
      const petal = ['#e8534a', '#f1c94a', '#8fb8ff'][f - 2];
      capsule(x, '#3d7c2e', ox + 32, 64, ox + 32, 30, 1.5);
      ellipse(x, '#4f9a3a', ox + 24, 50, 7, 3);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        disc(x, petal, ox + 32 + Math.cos(a) * 6, 26 + Math.sin(a) * 6, 4.5);
      }
      disc(x, '#fff1a0', ox + 32, 26, 3);
    } else {
      r(x, '#e8dccb', ox + 28, 44, 8, 20);
      ellipse(x, '#c4454c', ox + 32, 42, 16, 10);
      r(x, '#c4454c', ox + 16, 42, 32, 4);
      disc(x, '#f4efe6', ox + 26, 38, 2.5);
      disc(x, '#f4efe6', ox + 38, 36, 2);
    }
  });

  // ---------------- new pieces for the Terraria-style house
  a.wardrobe = single(128, 192, (x) => {
    wood(x, 4, 10, 120, 178, WOOD_D, 20, true, 11); // body
    bevel(x, 0, 0, 128, 14, WOOD, 3, 0.12); // crown
    r(x, WOOD_L, 0, 0, 128, 2);
    bevel(x, 12, 20, 50, 150, WOOD, 3, 0.1); // doors
    bevel(x, 66, 20, 50, 150, WOOD, 3, 0.1);
    for (const dx of [12, 66]) {
      bevel(x, dx + 8, 30, 34, 56, shade(WOOD, -0.05), 2, 0.08);
      bevel(x, dx + 8, 98, 34, 62, shade(WOOD, -0.05), 2, 0.08);
    }
    r(x, GOLD, 54, 88, 4, 16); // handles
    r(x, GOLD, 70, 88, 4, 16);
    r(x, GOLD_L, 54, 88, 2, 4);
    r(x, WOOD_D, 6, 176, 116, 8); // plinth
    r(x, '#3a2414', 10, 184, 12, 8);
    r(x, '#3a2414', 106, 184, 12, 8);
    // a sleeve and a scarf peeking out of the doors
    r(x, '#2f5bea', 60, 120, 6, 18);
    r(x, '#c4454c', 62, 52, 4, 24);
  });

  a.table = single(128, 80, (x) => {
    bevel(x, 0, 8, 128, 14, WOOD, 3, 0.12);
    r(x, WOOD_L, 0, 8, 128, 2);
    r(x, WOOD_D, 10, 22, 108, 6);
    wood(x, 12, 22, 12, 58, WOOD_D, 12, true, 5);
    wood(x, 104, 22, 12, 58, WOOD_D, 12, true, 6);
    // candle + plate
    r(x, '#f3e6c8', 30, 0, 6, 8);
    r(x, '#ffd45c', 32, -2, 2, 2);
    ellipse(x, '#e6e1d6', 84, 6, 16, 3);
    disc(x, '#c4454c', 80, 3, 3);
    disc(x, '#e8b93a', 88, 3, 3);
  });

  // grandfather clock: 5 frames of the pendulum swing (-12°, -6°, 0°, 6°, 12°)
  a.clock = sheet(64, 192, 5, (x, ox, f) => {
    wood(x, ox + 8, 30, 48, 156, WOOD_D, 16, true, 9);
    poly(x, WOOD, [[ox + 4, 34], [ox + 32, 2], [ox + 60, 34]]);
    poly(x, WOOD_L, [[ox + 10, 32], [ox + 32, 8], [ox + 36, 12], [ox + 16, 32]]);
    disc(x, GOLD_D, ox + 32, 50, 18);
    disc(x, '#f3e6c8', ox + 32, 50, 15);
    for (let i = 0; i < 12; i++) {
      const ang = (i / 12) * Math.PI * 2;
      r(x, '#3a2414', ox + 32 + Math.cos(ang) * 12 - 1, 50 + Math.sin(ang) * 12 - 1, 2, 2);
    }
    capsule(x, '#2b1d16', ox + 32, 50, ox + 32, 40, 1);
    capsule(x, '#2b1d16', ox + 32, 50, ox + 39, 53, 1);
    bevel(x, ox + 16, 76, 32, 90, '#1f140d', 2, 0.06); // pendulum window
    const ang = ((f - 2) * 6 * Math.PI) / 180;
    const bx = ox + 32 + Math.sin(ang) * 62, by = 80 + Math.cos(ang) * 62;
    capsule(x, GOLD, ox + 32, 80, bx, by, 2);
    disc(x, GOLD, bx, by, 8);
    disc(x, GOLD_L, bx - 2, by - 2, 3);
    r(x, WOOD, ox + 4, 180, 56, 12);
  });

  // frame 0 = off, 1 = lit
  // blanket drawn over the sleeping player, lined up with the bed sprite
  a.blanket = single(192, 80, (x) => {
    bands(x, 50, 18, 128, 42, '#b63a44', '#86252f', 4);
    for (let i = 60; i < 176; i += 18) r(x, '#e8c058', i, 30, 6, 6);
    r(x, '#f1e8d6', 50, 14, 128, 6); // folded sheet
    r(x, '#d6545c', 50, 20, 128, 3);
  });

  a.chandelier = sheet(128, 64, 2, (x, ox, f) => {
    r(x, IRON_D, ox + 62, 0, 4, 18);
    poly(x, IRON, [[ox + 20, 30], [ox + 108, 30], [ox + 96, 42], [ox + 32, 42]]);
    r(x, IRON_L, ox + 26, 30, 76, 3);
    for (const cx of [24, 48, 80, 104]) {
      r(x, IRON_D, ox + cx - 4, 22, 8, 10);
      r(x, '#f3e6c8', ox + cx - 3, 12, 6, 12);
      if (f) flame(x, ox + cx, 12, cx % 4, 0.3);
      else r(x, '#2a2a2a', ox + cx - 1, 8, 2, 4); // snuffed wick
    }
    disc(x, GOLD, ox + 64, 48, 7);
    disc(x, GOLD_L, ox + 62, 46, 3);
  });

  // desk candle in a brass holder, 4 flicker frames
  a.candle = sheet(32, 48, 4, (x, ox, f) => {
    ellipse(x, GOLD_D, ox + 16, 44, 14, 4);
    r(x, GOLD, ox + 12, 38, 8, 6);
    r(x, '#f3e6c8', ox + 12, 22, 8, 16);
    r(x, '#fff8e8', ox + 12, 22, 3, 16);
    flame(x, ox + 16, 22, f, 0.45);
  });

  // cobweb tucked into a top-left corner (flip for the right)
  a.cobweb = single(64, 64, (x) => {
    const c = 'rgba(226,226,236,0.9)';
    for (let i = 0; i <= 4; i++) {
      const a = (i / 4) * (Math.PI / 2);
      capsule(x, c, 0, 0, Math.cos(a) * 60, Math.sin(a) * 60, 2.2);
    }
    for (const rad of [16, 30, 44, 58]) {
      for (let i = 0; i < 4; i++) {
        const a0 = (i / 4) * (Math.PI / 2), a1 = ((i + 1) / 4) * (Math.PI / 2), sag = 0.82;
        const mx = Math.cos((a0 + a1) / 2) * rad * sag, my = Math.sin((a0 + a1) / 2) * rad * sag;
        capsule(x, c, Math.cos(a0) * rad, Math.sin(a0) * rad, mx, my, 2);
        capsule(x, c, mx, my, Math.cos(a1) * rad, Math.sin(a1) * rad, 2);
      }
    }
  }, false);

  // wooden picket fence at the edge of the plot
  a.fence = single(128, 80, (x) => {
    for (const px of [8, 40, 72, 104]) {
      bevel(x, px, 8, 16, 72, WOOD, 3, 0.12);
      poly(x, WOOD, [[px, 8], [px + 8, 0], [px + 16, 8]]);
      r(x, WOOD_L, px + 2, 10, 4, 60);
    }
    bevel(x, 0, 24, 128, 10, WOOD_D, 2, 0.1);
    bevel(x, 0, 54, 128, 10, WOOD_D, 2, 0.1);
  });

  // old-fashioned toggle switch on a wooden mount, drawn pixel by pixel on the 16px art grid:
  // a metal ring with a brass bat-handle lever tilted up (on, frame 1) or down (off, frame 0)
  a.switch = sheet(32, 48, 2, (x, ox, f) => {
    const P = (c: string, col: number, row: number, w = 1, h = 1) => r(x, c, ox + col * 4, row * 4, w * 4, h * 4);
    P('#8a5a34', 1, 1, 6, 10); // wooden mount
    P('#a8744a', 1, 1, 6, 1);
    P('#6a4226', 1, 10, 6, 1);
    P('#b0b0b8', 2, 4, 4, 4); // metal ring
    P('#7a7a84', 2, 7, 4, 1);
    P('#1e1a18', 3, 5, 2, 2); // pivot boss
    const lever: [number, number][] = f ? [[4, 4], [5, 3], [6, 2]] : [[4, 7], [5, 8], [6, 9]];
    for (const [c, rw] of lever) P('#c8962a', c, rw);
    const [tc, tr] = lever[2];
    P(f ? '#ffe07a' : '#a07a30', tc, tr); // ball tip, glints when on
  });

  // wall-mounted medal board: three medals on ribbons
  a.medalshelf = single(128, 96, (x) => {
    bevel(x, 0, 0, 128, 84, WOOD_D, 4, 0.1);
    r(x, '#2a1c14', 6, 6, 116, 72);
    r(x, '#4a2f86', 6, 6, 116, 4);
    bevel(x, 0, 80, 128, 12, WOOD, 3, 0.12);
    r(x, WOOD_L, 0, 80, 128, 2);
    const medals: [number, string, string, string][] = [
      [26, '#cd7f32', '#e8a868', '#2f6a8a'], // bronze
      [64, '#c9ccd6', '#ffffff', '#a8323a'], // silver — 2nd place
      [102, '#e8b93a', '#ffe58a', '#4e9a3a'], // gold
    ];
    for (const [cx, metal, hi, ribbon] of medals) {
      poly(x, ribbon, [[cx - 12, 10], [cx - 4, 10], [cx + 2, 44], [cx - 6, 44]]);
      poly(x, shade(ribbon, -0.25), [[cx + 4, 10], [cx + 12, 10], [cx + 6, 44], [cx - 2, 44]]);
      disc(x, shade(metal, -0.3), cx, 56, 15);
      disc(x, metal, cx, 55, 13);
      disc(x, shade(metal, -0.15), cx, 56, 8);
      disc(x, hi, cx - 5, 50, 3);
    }
    r(x, '#ffffff', 58, 52, 3, 9); // a "2" glint on the silver medal
    r(x, '#ffffff', 61, 52, 4, 2);
    r(x, '#ffffff', 58, 59, 7, 2);
  });

  a.arrow = single(36, 30, (x) => {
    poly(x, '#ffd27a', [[2, 2], [34, 2], [34, 10], [26, 10], [18, 26], [10, 10], [2, 10]]);
    r(x, '#fff1c0', 6, 4, 24, 2);
  });

  return a;
}

// ============================================================== tools (64x64, grip at (12,52))
export function drawTool(x: Ctx, ox: number, oy: number, tool: 'pickaxe' | 'axe' | 'goldpick') {
  capsule(x, '#5a3a22', ox + 10, oy + 54, ox + 46, oy + 18, 3.2);
  capsule(x, '#8f6340', ox + 9, oy + 53, ox + 45, oy + 17, 1.5);
  if (tool === 'axe') {
    poly(x, '#4a4e58', [[ox + 38, oy + 6], [ox + 50, oy + 18], [ox + 44, oy + 26], [ox + 34, oy + 16]]);
    poly(x, '#9aa0ad', [[ox + 42, oy + 2], [ox + 60, oy + 8], [ox + 62, oy + 26], [ox + 52, oy + 30], [ox + 46, oy + 20]]);
    poly(x, '#e6e9f0', [[ox + 56, oy + 6], [ox + 60, oy + 8], [ox + 62, oy + 26], [ox + 58, oy + 28]]);
  } else {
    const c = tool === 'goldpick' ? [GOLD, GOLD_L, GOLD_D] : ['#c8743a', '#eaa36a', '#8a4a20'];
    poly(x, c[0], [[ox + 18, oy + 10], [ox + 30, oy + 2], [ox + 46, oy + 2], [ox + 58, oy + 10], [ox + 62, oy + 24], [ox + 60, oy + 34], [ox + 54, oy + 22], [ox + 44, oy + 12], [ox + 30, oy + 10], [ox + 22, oy + 14]]);
    poly(x, c[1], [[ox + 26, oy + 6], [ox + 32, oy + 4], [ox + 46, oy + 4], [ox + 54, oy + 9], [ox + 44, oy + 8], [ox + 30, oy + 8]]);
    poly(x, c[2], [[ox + 54, oy + 22], [ox + 60, oy + 34], [ox + 62, oy + 24]]);
    bevel(x, ox + 38, oy + 8, 10, 10, IRON_D, 2);
  }
}

export function buildTools(): Record<string, ArtSheet> {
  const out: Record<string, ArtSheet> = {};
  for (const t of ['pickaxe', 'axe', 'goldpick'] as const) out[`tool_${t}`] = single(64, 64, (x) => drawTool(x, 0, 0, t));
  return out;
}
