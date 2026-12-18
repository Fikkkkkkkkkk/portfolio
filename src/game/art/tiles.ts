import { T, W, TILES } from '../world';
import { type ArtSheet, type Ctx, hash, mix, mk, r, shade, tnoise, disc, ellipse, poly } from './util';

export const TS = 64; // tile size in art pixels
export const TILESET_COLS = 48; // 16 masks x 3 variants
export const tileIndex = (type: number, mask: number, variant: number) => type * TILESET_COLS + mask * 3 + variant;

const cache = new Map<string, HTMLCanvasElement>();
/** Draw a cached 64x64 texture, generating it on first use. */
function cached(x: Ctx, ox: number, oy: number, key: string, gen: (x: Ctx) => void) {
  let c = cache.get(key);
  if (!c) {
    const [cc, cx] = mk(TS, TS);
    gen(cx);
    cache.set(key, (c = cc));
  }
  x.drawImage(c, ox, oy);
}

/** Paint a tileable noise texture quantised to a palette. */
function noiseFill(x: Ctx, ox: number, oy: number, pal: string[], seed: number, cell = 16, px = 2) {
  cached(x, ox, oy, `n${pal.join()}${seed}${cell}${px}`, (cx) => noiseRaw(cx, pal, seed, cell, px));
}
function noiseRaw(x: Ctx, pal: string[], seed: number, cell: number, px: number) {
  const ox = 0, oy = 0;
  for (let j = 0; j < TS; j += px)
    for (let i = 0; i < TS; i += px) {
      const n = tnoise(i, j, cell, TS, seed) * 0.65 + tnoise(i, j, cell / 2, TS, seed + 1) * 0.35;
      const k = Math.min(pal.length - 1, Math.floor(n * pal.length * 1.1 - 0.05 * pal.length));
      r(x, pal[Math.max(0, k)], ox + i, oy + j, px, px);
    }
}

/** Tileable Voronoi cobbles (stone). */
function cobbles(x: Ctx, ox: number, oy: number, pal: string[], crack: string, seed: number, count = 7) {
  cached(x, ox, oy, `c${pal.join()}${crack}${seed}${count}`, (cx) => cobblesRaw(cx, pal, crack, seed, count));
}
function cobblesRaw(x: Ctx, pal: string[], crack: string, seed: number, count: number) {
  const ox = 0, oy = 0;
  const pts: [number, number, number][] = [];
  for (let i = 0; i < count; i++) pts.push([hash(i, seed, 1) * TS, hash(seed, i, 2) * TS, hash(i, i, seed)]);
  const near = (px: number, py: number) => {
    let best = 1e9, second = 1e9, id = 0;
    for (const [qx, qy, v] of pts)
      for (let dx = -TS; dx <= TS; dx += TS)
        for (let dy = -TS; dy <= TS; dy += TS) {
          const d = Math.hypot(px - qx - dx, py - qy - dy);
          if (d < best) {
            second = best;
            best = d;
            id = v;
          } else if (d < second) second = d;
        }
    return { edge: second - best, id, best };
  };
  for (let j = 0; j < TS; j += 2)
    for (let i = 0; i < TS; i += 2) {
      const n = near(i + 1, j + 1);
      if (n.edge < 2.2) r(x, crack, ox + i, oy + j, 2, 2);
      else {
        const base = Math.floor(n.id * (pal.length - 1));
        const lit = near(i - 1, j - 1).edge < 3.2 ? 1 : 0; // top-left rim highlight
        const dark = near(i + 3, j + 3).edge < 3.2 ? -1 : 0;
        const k = Math.max(0, Math.min(pal.length - 1, base + lit + dark));
        r(x, pal[k], ox + i, oy + j, 2, 2);
      }
    }
}

const EDGE = 4;
function edges(x: Ctx, ox: number, oy: number, mask: number, dark: string, light?: string) {
  if (light && mask & 1) r(x, light, ox, oy + EDGE, TS, 2);
  if (mask & 1) r(x, dark, ox, oy, TS, EDGE);
  if (mask & 2) r(x, dark, ox + TS - EDGE, oy, EDGE, TS);
  if (mask & 4) r(x, dark, ox, oy + TS - EDGE, TS, EDGE);
  if (mask & 8) r(x, dark, ox, oy, EDGE, TS);
  // rounded corners
  const corner = (cx: number, cy: number, sx: number, sy: number) => {
    for (let j = 0; j < 8; j++)
      for (let i = 0; i < 8; i++) {
        const d = Math.hypot(8 - i - 0.5, 8 - j - 0.5);
        const px = sx > 0 ? cx + i : cx + TS - 1 - i;
        const py = sy > 0 ? cy + j : cy + TS - 1 - j;
        if (d > 8) x.clearRect(px, py, 1, 1);
        else if (d > 8 - EDGE) r(x, dark, px, py, 1, 1);
      }
  };
  if (mask & 1 && mask & 8) corner(ox, oy, 1, 1);
  if (mask & 1 && mask & 2) corner(ox, oy, -1, 1);
  if (mask & 4 && mask & 8) corner(ox, oy, 1, -1);
  if (mask & 4 && mask & 2) corner(ox, oy, -1, -1);
}

const DIRT = ['#5b3a26', '#6b4630', '#7a5137', '#8a5d3f'];
const STONE = ['#5a5c66', '#686a75', '#777a85', '#878a95'];

function pebbles(x: Ctx, ox: number, oy: number, v: number, t: number) {
  for (let i = 0; i < 3; i++) {
    const px = 8 + hash(i, v, t) * 46, py = 8 + hash(v, i, t + 1) * 46;
    const c = hash(i, t, v) < 0.5 ? '#4a3020' : '#94664a';
    ellipse(x, shade(c, -0.1), ox + px + 1, oy + py + 1, 3, 2);
    ellipse(x, c, ox + px, oy + py, 3, 2);
  }
}

function ore(x: Ctx, ox: number, oy: number, v: number, t: number, c0: string, c1: string) {
  const spots = 4 + (v % 2);
  for (let i = 0; i < spots; i++) {
    const px = 10 + hash(i, v, t) * 42, py = 10 + hash(v, i, t + 3) * 42;
    const rad = 4 + hash(i, i, t + v) * 4;
    disc(x, shade(c0, -0.3), ox + px + 1, oy + py + 2, rad);
    disc(x, c0, ox + px, oy + py, rad);
    disc(x, c1, ox + px - rad * 0.35, oy + py - rad * 0.35, rad * 0.45);
    r(x, '#ffffff', ox + px - rad * 0.4, oy + py - rad * 0.5, 2, 2);
  }
}

function drawTile(x: Ctx, ox: number, oy: number, t: number, mask: number, v: number) {
  const seed = t * 97;
  switch (t) {
    case T.DIRT:
      noiseFill(x, ox, oy, DIRT, seed);
      pebbles(x, ox, oy, v, t);
      edges(x, ox, oy, mask, '#2e1d12');
      break;
    case T.GRASS: {
      noiseFill(x, ox, oy, DIRT, T.DIRT * 97);
      pebbles(x, ox, oy, v, t);
      edges(x, ox, oy, mask, '#2e1d12');
      if (mask & 1) {
        // grass cap with hanging blades
        for (let i = 0; i < TS; i += 2) {
          const d = 12 + Math.floor(tnoise(i, v * 7, 8, TS, 5) * 10) + (hash(i, v, 2) < 0.2 ? 4 : 0);
          r(x, '#3f8a33', ox + i, oy, 2, d);
          r(x, '#4fa63c', ox + i, oy, 2, d - 4);
          r(x, '#6cc24f', ox + i, oy, 2, 4);
          r(x, '#2d6a26', ox + i, oy + d, 2, 2);
        }
        if (mask & 8) r(x, '#3f8a33', ox, oy + 6, 4, 22);
        if (mask & 2) r(x, '#3f8a33', ox + TS - 4, oy + 6, 4, 22);
        r(x, '#8ee06a', ox, oy, TS, 2);
        if (mask & 8) x.clearRect(ox, oy, 3, 3);
        if (mask & 2) x.clearRect(ox + TS - 3, oy, 3, 3);
      }
      break;
    }
    case T.STONE:
      cobbles(x, ox, oy, STONE, '#41434b', seed + v * 0);
      edges(x, ox, oy, mask, '#26272d');
      break;
    case T.COPPER:
    case T.IRON:
    case T.GOLD: {
      cobbles(x, ox, oy, STONE, '#41434b', T.STONE * 97);
      const [c0, c1] = TILES[t].colors;
      ore(x, ox, oy, v, t, c0, c1);
      edges(x, ox, oy, mask, '#26272d');
      break;
    }
    case T.CRYSTAL: {
      cobbles(x, ox, oy, STONE, '#41434b', T.STONE * 97);
      for (let i = 0; i < 3; i++) {
        const cx = ox + 14 + hash(i, v, 4) * 36, by = oy + 30 + hash(v, i, 5) * 26, h = 14 + hash(i, i, v) * 14;
        poly(x, '#6a34b8', [[cx - 6, by], [cx - 5, by - h * 0.7], [cx, by - h], [cx + 5, by - h * 0.7], [cx + 6, by]]);
        poly(x, '#b06cff', [[cx - 4, by - 2], [cx - 3, by - h * 0.65], [cx, by - h + 3], [cx + 1, by - 2]]);
        r(x, '#f0dcff', cx - 2, by - h * 0.6, 2, h * 0.3);
      }
      edges(x, ox, oy, mask, '#26272d');
      break;
    }
    case T.PLANK: {
      for (let row = 0; row < 4; row++) {
        const y = oy + row * 16;
        const tone = row % 2 ? '#94603a' : '#a56c41';
        r(x, tone, ox, y, TS, 16);
        r(x, shade(tone, 0.08), ox, y, TS, 2);
        r(x, '#5a3820', ox, y + 14, TS, 2);
        const seam = (row * 23 + v * 17) % TS;
        r(x, '#5a3820', ox + seam, y, 2, 14);
        r(x, '#3a2414', ox + seam + 4, y + 6, 2, 2);
        r(x, '#3a2414', ox + ((seam + 34) % TS), y + 6, 2, 2);
        for (let g = 0; g < 4; g++) r(x, shade(tone, -0.07), ox + Math.floor(hash(row, g, v) * 52), y + 4 + Math.floor(hash(g, row, v) * 8), 10, 1);
      }
      edges(x, ox, oy, mask & 5, '#3a2414');
      break;
    }
    case T.BRICK: {
      r(x, '#3a373f', ox, oy, TS, TS);
      for (let row = 0; row < 4; row++) {
        const off = row % 2 ? 16 : 0;
        for (let bx = -32; bx < TS; bx += 32) {
          const px = bx + off;
          const x0 = Math.max(0, px + 1), x1 = Math.min(TS, px + 31);
          if (x1 <= x0) continue;
          const c = mix('#6b6772', '#7c7884', hash(px, row, v));
          r(x, c, ox + x0, oy + row * 16 + 1, x1 - x0, 13);
          r(x, shade(c, 0.08), ox + x0, oy + row * 16 + 1, x1 - x0, 2);
          r(x, shade(c, -0.1), ox + x0, oy + row * 16 + 12, x1 - x0, 2);
        }
      }
      edges(x, ox, oy, mask, '#1f1c22');
      break;
    }
    case T.ROOF: {
      r(x, '#5e2119', ox, oy, TS, TS);
      for (let row = 0; row < 4; row++)
        for (let sx = -8; sx < TS; sx += 16) {
          const px = sx + (row % 2 ? 8 : 0);
          const c = mix('#9c3a2b', '#b14a35', hash(px, row, v));
          ellipse(x, c, ox + px + 8, oy + row * 16 + 6, 7.5, 9);
          r(x, shade(c, 0.1), ox + px + 3, oy + row * 16 + 2, 10, 2);
        }
      x.clearRect(ox - 8, oy, 8, TS);
      edges(x, ox, oy, mask, '#3e140f');
      break;
    }
    case T.PLATFORM: {
      r(x, '#a56c41', ox, oy, TS, 14);
      r(x, '#c08452', ox, oy, TS, 3);
      r(x, '#5a3820', ox, oy + 12, TS, 3);
      r(x, '#5a3820', ox + 30, oy, 2, 12);
      if (mask & 8) poly(x, '#7a4c2a', [[ox + 4, oy + 14], [ox + 14, oy + 14], [ox + 6, oy + 30], [ox + 4, oy + 30]]);
      if (mask & 2) poly(x, '#7a4c2a', [[ox + 50, oy + 14], [ox + 60, oy + 14], [ox + 60, oy + 30], [ox + 58, oy + 30]]);
      break;
    }
    case T.BEDROCK:
      noiseFill(x, ox, oy, ['#1c1822', '#26202d', '#2e2738', '#3a3146'], seed);
      edges(x, ox, oy, mask, '#0d0b10');
      break;
    case T.TRUNK: {
      const L = 12, R = 52;
      r(x, '#6e4a2e', ox + L, oy, R - L, TS);
      for (let i = L; i < R; i += 4) {
        const tone = mix('#5a3b24', '#8a5e3c', tnoise(i, 0, 8, TS, 7 + v));
        r(x, tone, ox + i, oy, 4, TS);
        r(x, shade(tone, -0.12), ox + i, oy + ((i * 7 + v * 13) % TS), 2, 10);
      }
      r(x, '#3e2817', ox + L, oy, 3, TS);
      r(x, '#3e2817', ox + R - 3, oy, 3, TS);
      r(x, '#9a6c46', ox + L + 4, oy, 3, TS);
      if (v === 1) {
        ellipse(x, '#3e2817', ox + 34, oy + 30, 5, 7);
        ellipse(x, '#5a3b24', ox + 34, oy + 30, 3, 5);
      }
      if (mask & 4) {
        poly(x, '#6e4a2e', [[ox + L, oy + 40], [ox + 2, oy + TS], [ox + TS - 2, oy + TS], [ox + R, oy + 40]]);
        poly(x, '#3e2817', [[ox + L, oy + 40], [ox + 2, oy + TS], [ox + 6, oy + TS], [ox + L + 3, oy + 42]]);
        poly(x, '#3e2817', [[ox + R, oy + 40], [ox + TS - 2, oy + TS], [ox + TS - 6, oy + TS], [ox + R - 3, oy + 42]]);
      }
      break;
    }
    case T.BEAM: {
      r(x, '#5a3a22', ox, oy, TS, TS);
      for (let i = 0; i < TS; i += 16) {
        r(x, mix('#5a3a22', '#6e4a2c', hash(i, v, 2)), ox + i, oy, 14, TS);
        r(x, '#3a2414', ox + i + 14, oy, 2, TS);
        r(x, '#7a5232', ox + i, oy, 2, TS);
      }
      edges(x, ox, oy, mask, '#24160c');
      break;
    }
    case T.STAIR_R:
    case T.STAIR_L: {
      // wooden platform stairs: four chunky treads climbing diagonally, on a dark stringer
      const right = t === T.STAIR_R;
      for (let k = 0; k < TS; k += 2) {
        const px = right ? k : TS - 2 - k;
        const top = TS - k - 2;
        r(x, '#4a2e1a', ox + px, oy + top, 2, Math.min(10, TS - top));
      }
      for (let i = 0; i < 4; i++) {
        const sx = right ? i * 16 : TS - (i + 1) * 16;
        const sy = TS - (i + 1) * 16;
        r(x, '#a56c41', ox + sx, oy + sy, 16, 14);
        r(x, '#cf9560', ox + sx, oy + sy, 16, 4);
        r(x, '#5a3820', ox + sx, oy + sy + 12, 16, 4);
        r(x, '#5a3820', ox + (right ? sx + 14 : sx), oy + sy, 2, 14);
      }
      break;
    }
  }
}

export function buildTileset(): HTMLCanvasElement {
  const [c, x] = mk(TILESET_COLS * TS, T.COUNT * TS);
  // draw each (type, variant) once per mask
  for (let t = 1; t < T.COUNT; t++)
    for (let m = 0; m < 16; m++) for (let v = 0; v < 3; v++) drawTile(x, (m * 3 + v) * TS, t * TS, t, m, v);
  return c;
}

export const WALL_COLS = 4;
export function buildWallset(): HTMLCanvasElement {
  const [c, x] = mk(WALL_COLS * TS, W.COUNT * TS);
  for (let t = 1; t < W.COUNT; t++)
    for (let v = 0; v < WALL_COLS; v++) {
      const ox = v * TS, oy = t * TS, seed = t * 31;
      switch (t) {
        case W.DIRT:
          noiseFill(x, ox, oy, ['#231711', '#2a1c14', '#322218', '#3a281c'], seed, 16, 4);
          break;
        case W.STONE:
          noiseFill(x, ox, oy, ['#1f1f25', '#25252c', '#2c2c34', '#33333c'], seed, 16, 4);
          break;
        case W.WOOD:
          for (let px = 0; px < TS; px += 16) {
            const tone = mix('#4a301d', '#573923', hash(px, v, 1));
            r(x, tone, ox + px, oy, 16, TS);
            r(x, shade(tone, 0.05), ox + px, oy, 2, TS);
            r(x, '#2e1d11', ox + px + 14, oy, 2, TS);
            r(x, '#2e1d11', ox + px + 7, oy + ((px * 3 + v * 19) % 56), 2, 2);
          }
          break;
        case W.BRICK:
          r(x, '#1f1d23', ox, oy, TS, TS);
          for (let row = 0; row < 4; row++) {
            const off = row % 2 ? 16 : 0;
            for (let bx = -32; bx < TS; bx += 32) {
              const px = bx + off;
              const x0 = Math.max(0, px + 1), x1 = Math.min(TS, px + 31);
              if (x1 > x0) r(x, mix('#36333c', '#3e3b45', hash(px, row, v + 9)), ox + x0, oy + row * 16 + 1, x1 - x0, 13);
            }
          }
          break;
        case W.WINDOW: {
          r(x, '#162238', ox, oy, TS, TS);
          for (let j = 0; j < TS; j += 4) r(x, mix('#1d2d4a', '#2c4270', j / TS), ox + 6, oy + j, 52, 4);
          poly(x, 'rgba(160,200,255,0.18)', [[ox + 14, oy + 6], [ox + 24, oy + 6], [ox + 10, oy + 58], [ox + 6, oy + 58]]);
          r(x, '#6b4428', ox, oy, TS, 6);
          r(x, '#6b4428', ox, oy + TS - 6, TS, 6);
          r(x, '#6b4428', ox, oy, 6, TS);
          r(x, '#6b4428', ox + TS - 6, oy, 6, TS);
          r(x, '#8a5a33', ox + 29, oy, 6, TS);
          r(x, '#8a5a33', ox, oy + 29, TS, 6);
          break;
        }
      }
    }
  return c;
}

export function buildCracks(): ArtSheet {
  const [c, x] = mk(TS * 4, TS);
  const rays = 7;
  for (let f = 0; f < 4; f++) {
    const len = 10 + f * 9;
    for (let i = 0; i < rays; i++) {
      let a = (i / rays) * Math.PI * 2 + hash(i, 1, 1);
      let px = 32, py = 32;
      for (let s = 0; s < len; s += 2) {
        a += (hash(i, s, 2) - 0.5) * 0.7;
        px += Math.cos(a) * 2;
        py += Math.sin(a) * 2;
        if (px < 2 || py < 2 || px > 61 || py > 61) break;
        r(x, 'rgba(12,8,6,0.85)', f * TS + px, py, 2, 2);
      }
    }
  }
  return { canvas: c, frameW: TS, frameH: TS, frames: 4 };
}
