// Pixel-exact drawing helpers (no anti-aliasing anywhere).
export type Ctx = CanvasRenderingContext2D;

export interface ArtSheet {
  canvas: HTMLCanvasElement;
  frameW?: number;
  frameH?: number;
  frames?: number;
  /** Gets a dark sprite outline once it is shrunk to game resolution. */
  outlined?: boolean;
}

export function mk(w: number, h: number): [HTMLCanvasElement, Ctx] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true })!;
  x.imageSmoothingEnabled = false;
  return [c, x];
}

export function hash(a: number, b: number, c = 0) {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Fill a rectangle (coordinates rounded to whole pixels). */
export const r = (x: Ctx, c: string, px: number, py: number, w = 1, h = 1) => {
  x.fillStyle = c;
  x.fillRect(Math.round(px), Math.round(py), Math.round(w), Math.round(h));
};

export function shade(hex: string, amt: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  const rr = f((n >> 16) & 255), gg = f((n >> 8) & 255), bb = f(n & 255);
  return `#${((1 << 24) | (rr << 16) | (gg << 8) | bb).toString(16).slice(1)}`;
}

export function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return `#${((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1)}`;
}

/** Filled ellipse, pixel exact. */
export function ellipse(x: Ctx, c: string, cx: number, cy: number, rx: number, ry: number) {
  x.fillStyle = c;
  for (let py = Math.floor(cy - ry); py <= Math.ceil(cy + ry); py++) {
    const dy = (py + 0.5 - cy) / ry;
    if (Math.abs(dy) > 1) continue;
    const hw = rx * Math.sqrt(1 - dy * dy);
    const x0 = Math.round(cx - hw), x1 = Math.round(cx + hw);
    if (x1 > x0) x.fillRect(x0, py, x1 - x0, 1);
  }
}
export const disc = (x: Ctx, c: string, cx: number, cy: number, rad: number) => ellipse(x, c, cx, cy, rad, rad);

/** Thick line with round caps (pixels whose centre is within `rad` of the segment). */
export function capsule(x: Ctx, c: string, x1: number, y1: number, x2: number, y2: number, rad: number) {
  x.fillStyle = c;
  const minX = Math.floor(Math.min(x1, x2) - rad), maxX = Math.ceil(Math.max(x1, x2) + rad);
  const minY = Math.floor(Math.min(y1, y2) - rad), maxY = Math.ceil(Math.max(y1, y2) + rad);
  const dx = x2 - x1, dy = y2 - y1, len2 = dx * dx + dy * dy || 1;
  for (let py = minY; py <= maxY; py++) {
    let run = -1;
    for (let px = minX; px <= maxX + 1; px++) {
      let inside = false;
      if (px <= maxX) {
        const t = Math.max(0, Math.min(1, ((px + 0.5 - x1) * dx + (py + 0.5 - y1) * dy) / len2));
        const ex = x1 + dx * t - (px + 0.5), ey = y1 + dy * t - (py + 0.5);
        inside = ex * ex + ey * ey <= rad * rad;
      }
      if (inside && run < 0) run = px;
      if (!inside && run >= 0) {
        x.fillRect(run, py, px - run, 1);
        run = -1;
      }
    }
  }
}

/** Polygon fill (even-odd scanline). */
export function poly(x: Ctx, c: string, pts: [number, number][]) {
  x.fillStyle = c;
  const ys = pts.map((p) => p[1]);
  for (let py = Math.floor(Math.min(...ys)); py <= Math.ceil(Math.max(...ys)); py++) {
    const sy = py + 0.5;
    const xs: number[] = [];
    for (let i = 0; i < pts.length; i++) {
      const [ax, ay] = pts[i], [bx, by] = pts[(i + 1) % pts.length];
      if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const x0 = Math.round(xs[i]), x1 = Math.round(xs[i + 1]);
      if (x1 > x0) x.fillRect(x0, py, x1 - x0, 1);
    }
  }
}

/** Box with a light top/left rim and dark bottom/right rim. */
export function bevel(x: Ctx, X: number, Y: number, W: number, H: number, base: string, b = 2, amt = 0.1) {
  r(x, base, X, Y, W, H);
  r(x, shade(base, amt), X, Y, W, b);
  r(x, shade(base, amt * 0.6), X, Y, b, H);
  r(x, shade(base, -amt), X, Y + H - b, W, b);
  r(x, shade(base, -amt * 0.7), X + W - b, Y, b, H);
}

/** Vertical gradient quantised into `steps` bands (keeps the pixel-art look). */
export function bands(x: Ctx, X: number, Y: number, W: number, H: number, top: string, bottom: string, steps = 4) {
  for (let i = 0; i < steps; i++) {
    const y0 = Y + Math.round((H * i) / steps), y1 = Y + Math.round((H * (i + 1)) / steps);
    r(x, mix(top, bottom, i / Math.max(1, steps - 1)), X, y0, W, y1 - y0);
  }
}

/** Wood planks with grain. */
export function wood(x: Ctx, X: number, Y: number, W: number, H: number, base: string, plank = 16, vertical = false, seed = 0) {
  const n = Math.ceil((vertical ? W : H) / plank);
  for (let i = 0; i < n; i++) {
    const tone = shade(base, (hash(i, seed, 3) - 0.5) * 0.08);
    if (vertical) {
      const px = X + i * plank, w = Math.min(plank, X + W - px);
      r(x, tone, px, Y, w, H);
      r(x, shade(tone, 0.06), px, Y, 2, H);
      r(x, shade(tone, -0.16), px + w - 2, Y, 2, H);
      for (let g = 0; g < 3; g++) {
        const gx = px + 4 + Math.floor(hash(i, g, seed) * Math.max(1, w - 8));
        const gy = Y + Math.floor(hash(g, i, seed + 1) * H * 0.7);
        r(x, shade(tone, -0.08), gx, gy, 1, 6 + Math.floor(hash(g, i, 9) * 14));
      }
    } else {
      const py = Y + i * plank, h = Math.min(plank, Y + H - py);
      r(x, tone, X, py, W, h);
      r(x, shade(tone, 0.07), X, py, W, 2);
      r(x, shade(tone, -0.18), X, py + h - 2, W, 2);
      const seam = X + Math.floor(hash(i, seed, 5) * W);
      r(x, shade(tone, -0.18), seam, py, 2, h);
      for (let g = 0; g < Math.ceil(W / 20); g++) {
        const gx = X + Math.floor(hash(i, g, seed + 2) * W);
        const gy = py + 4 + Math.floor(hash(g, i, seed + 3) * Math.max(1, h - 8));
        r(x, shade(tone, -0.08), gx, gy, 6 + Math.floor(hash(g, i, 7) * 12), 1);
      }
    }
  }
}

/** Tileable value noise sampled at (px,py) over a period of `period` pixels. */
export function tnoise(px: number, py: number, cell: number, period: number, seed: number) {
  const n = period / cell;
  const gx = px / cell, gy = py / cell;
  const x0 = Math.floor(gx), y0 = Math.floor(gy);
  const fx = gx - x0, fy = gy - y0;
  const v = (i: number, j: number) => hash(((i % n) + n) % n, ((j % n) + n) % n, seed);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = v(x0, y0) + (v(x0 + 1, y0) - v(x0, y0)) * sx;
  const b = v(x0, y0 + 1) + (v(x0 + 1, y0 + 1) - v(x0, y0 + 1)) * sx;
  return a + (b - a) * sy;
}

/** Draw a dark outline around every opaque pixel of a region (sprite style). */
export function outline(c: HTMLCanvasElement, color = [18, 12, 16], X = 0, Y = 0, W = c.width, H = c.height) {
  const x = c.getContext('2d')!;
  const img = x.getImageData(X, Y, W, H);
  const d = img.data;
  const out = new Uint8ClampedArray(d);
  const op = (i: number, j: number) => i >= 0 && j >= 0 && i < W && j < H && d[(j * W + i) * 4 + 3] > 40;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      if (op(i, j)) continue;
      if (op(i - 1, j) || op(i + 1, j) || op(i, j - 1) || op(i, j + 1)) {
        const o = (j * W + i) * 4;
        out[o] = color[0];
        out[o + 1] = color[1];
        out[o + 2] = color[2];
        out[o + 3] = 255;
      }
    }
  x.putImageData(new ImageData(out, W, H), X, Y);
}

export function sheet(fw: number, fh: number, frames: number, draw: (x: Ctx, ox: number, f: number) => void, outlined = true): ArtSheet {
  const [c, x] = mk(fw * frames, fh);
  for (let f = 0; f < frames; f++) draw(x, f * fw, f);
  return { canvas: c, frameW: fw, frameH: fh, frames, outlined };
}

/**
 * Halve a pixel-art canvas without blurring: each 2x2 block becomes its most common colour
 * (ties go to the darker one, which keeps thin dark detail lines). Blocks with fewer than
 * two opaque pixels become transparent.
 */
export function halve(src: HTMLCanvasElement): HTMLCanvasElement {
  const W = Math.ceil(src.width / 2), H = Math.ceil(src.height / 2);
  const sd = src.getContext('2d')!.getImageData(0, 0, src.width, src.height).data;
  const [c, x] = mk(W, H);
  const img = x.createImageData(W, H);
  const d = img.data;
  const sw = src.width, sh = src.height;
  const cols: number[] = [], alph: number[] = [], lum: number[] = [];
  for (let j = 0; j < H; j++)
    for (let i = 0; i < W; i++) {
      cols.length = alph.length = lum.length = 0;
      for (let dy = 0; dy < 2; dy++)
        for (let dx = 0; dx < 2; dx++) {
          const px = i * 2 + dx, py = j * 2 + dy;
          if (px >= sw || py >= sh) continue;
          const o = (py * sw + px) * 4;
          if (sd[o + 3] < 100) continue;
          cols.push((sd[o] << 16) | (sd[o + 1] << 8) | sd[o + 2]);
          alph.push(sd[o + 3]);
          lum.push(sd[o] * 0.3 + sd[o + 1] * 0.59 + sd[o + 2] * 0.11);
        }
      if (cols.length < 2) continue;
      let best = 0, bestN = 0;
      for (let k = 0; k < cols.length; k++) {
        let n = 0;
        for (let m = 0; m < cols.length; m++) if (cols[m] === cols[k]) n++;
        if (n > bestN || (n === bestN && lum[k] < lum[best])) {
          best = k;
          bestN = n;
        }
      }
      const o = (j * W + i) * 4;
      d[o] = (cols[best] >> 16) & 255;
      d[o + 1] = (cols[best] >> 8) & 255;
      d[o + 2] = cols[best] & 255;
      d[o + 3] = alph.reduce((a, b) => a + b, 0) / alph.length;
    }
  x.putImageData(img, 0, 0);
  return c;
}

/** Shrink a sheet to game resolution (half size) and add its outline. */
export function halveSheet(s: ArtSheet): ArtSheet {
  const c = halve(s.canvas);
  const out: ArtSheet = { canvas: c, outlined: s.outlined };
  if (s.frameW && s.frameH) {
    out.frameW = Math.ceil(s.frameW / 2);
    out.frameH = Math.ceil(s.frameH / 2);
    out.frames = s.frames;
  }
  if (s.outlined) {
    const n = s.frames ?? 1, fw = out.frameW ?? c.width, fh = out.frameH ?? c.height;
    for (let f = 0; f < n; f++) outline(c, undefined, f * fw, 0, fw, fh);
  }
  return out;
}

export const single = (w: number, h: number, draw: (x: Ctx) => void, outlined = true) => sheet(w, h, 1, (x) => draw(x), outlined);

/** A small flame, f = animation frame 0..3. */
export function flame(x: Ctx, cx: number, by: number, f: number, size = 1) {
  const wob = [0, 2, -2, 1][f % 4] * size;
  const h = (34 + (f % 2) * 6) * size;
  const w = 26 * size;
  poly(x, '#d8401c', [[cx - w / 2, by], [cx - w / 2 + 2, by - h * 0.45], [cx - 4 + wob, by - h * 0.8], [cx + wob, by - h], [cx + 5 + wob, by - h * 0.7], [cx + w / 2 - 1, by - h * 0.4], [cx + w / 2, by]]);
  poly(x, '#ff8a26', [[cx - w * 0.36, by], [cx - w * 0.3, by - h * 0.4], [cx - 2 + wob * 0.6, by - h * 0.7], [cx + 4 + wob * 0.6, by - h * 0.45], [cx + w * 0.34, by]]);
  poly(x, '#ffd45c', [[cx - w * 0.2, by], [cx - w * 0.14, by - h * 0.28], [cx + wob * 0.3, by - h * 0.45], [cx + w * 0.18, by - h * 0.22], [cx + w * 0.2, by]]);
  r(x, '#fff3c0', cx - 3 * size, by - h * 0.18, 6 * size, h * 0.12);
}

/** Nearest-neighbour 2× enlargement, cropped to w×h. */
function double(src: HTMLCanvasElement, w: number, h: number) {
  const [c, x] = mk(w, h);
  x.imageSmoothingEnabled = false;
  x.drawImage(src, 0, 0, src.width * 2, src.height * 2);
  return c;
}

/**
 * 16-bit look: a detailed drawing (4 drawing px per art px) is reduced to 16 art pixels per block,
 * outlined at that size, then shown at the game's 32px block (each art pixel = 2×2 screen px).
 */
export function pixelCanvas(src: HTMLCanvasElement): HTMLCanvasElement {
  return double(halve(halve(src)), Math.ceil(src.width / 2), Math.ceil(src.height / 2));
}

export function pixelSheet(s: ArtSheet): ArtSheet {
  const fw = s.frameW ?? s.canvas.width, fh = s.frameH ?? s.canvas.height, n = s.frames ?? 1;
  const ow = Math.ceil(fw / 2), oh = Math.ceil(fh / 2);
  const [c, x] = mk(ow * n, oh);
  for (let f = 0; f < n; f++) {
    const [fc, fx] = mk(fw, fh);
    fx.drawImage(s.canvas, f * fw, 0, fw, fh, 0, 0, fw, fh);
    const small = halve(halve(fc));
    if (s.outlined) outline(small);
    x.drawImage(double(small, ow, oh), f * ow, 0);
  }
  const out: ArtSheet = { canvas: c, outlined: s.outlined };
  if (s.frameW && s.frameH) {
    out.frameW = ow;
    out.frameH = oh;
    out.frames = n;
  }
  return out;
}
