import { T } from '../world';
import { type ArtSheet, type Ctx, bevel, capsule, disc, ellipse, hash, mk, outline, poly, r, single } from './util';
import { TS } from './tiles';

export function buildGlow(): ArtSheet {
  const [c, x] = mk(256, 256);
  const g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, 'rgba(255,255,255,0.9)');
  g.addColorStop(0.35, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 256, 256);
  return { canvas: c };
}

function gradient(stops: [number, string][]): ArtSheet {
  const [c, x] = mk(4, 512);
  const g = x.createLinearGradient(0, 0, 0, 512);
  for (const [o, col] of stops) g.addColorStop(o, col);
  x.fillStyle = g;
  x.fillRect(0, 0, 4, 512);
  return { canvas: c };
}
export const buildSkyNight = () => gradient([[0, '#0b0a1a'], [0.45, '#1d1838'], [0.8, '#4a2f55'], [1, '#8a4a5a']]);
export const buildSkyDay = () => gradient([[0, '#3d86d6'], [0.5, '#6fb0ec'], [0.85, '#a8d8f6'], [1, '#e8f2d8']]);
export const buildSkyStorm = () => gradient([[0, '#2a2f3a'], [0.6, '#4a5260'], [1, '#6a7280']]);

export function buildStars(): ArtSheet {
  const [c, x] = mk(1024, 512);
  for (let i = 0; i < 260; i++) {
    const px = Math.floor(hash(i, 1, 2) * 1024), py = Math.floor(hash(i, 3, 4) * 440);
    const b = hash(i, 5, 6);
    const s = b > 0.9 ? 3 : 2;
    r(x, b > 0.9 ? '#fff6d8' : b > 0.5 ? '#c9c4e8' : '#7d77a8', px, py, s, s);
    if (b > 0.97) {
      r(x, '#8a83b8', px - 3, py + 1, 3, 1);
      r(x, '#8a83b8', px + s, py + 1, 3, 1);
      r(x, '#8a83b8', px + 1, py - 3, 1, 3);
      r(x, '#8a83b8', px + 1, py + s, 1, 3);
    }
  }
  return { canvas: c };
}

export function buildMoon(): ArtSheet {
  return single(96, 96, (x) => {
    disc(x, '#d8d2b8', 48, 48, 40);
    disc(x, '#f4efd8', 46, 46, 36);
    for (const [cx, cy, rad] of [[30, 34, 8], [58, 56, 11], [40, 64, 5], [62, 28, 5]]) {
      disc(x, '#ddd6bc', cx, cy, rad);
      disc(x, '#e8e2c8', cx - 1, cy - 1, rad - 2);
    }
  }, false);
}

export function buildSun(): ArtSheet {
  return single(128, 128, (x) => {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      capsule(x, '#ffe58a', 64 + Math.cos(a) * 42, 64 + Math.sin(a) * 42, 64 + Math.cos(a) * 58, 64 + Math.sin(a) * 58, 4);
    }
    disc(x, '#ffd45c', 64, 64, 36);
    disc(x, '#fff1a0', 60, 60, 26);
  }, false);
}

/** Hills are drawn in daytime colours; night is a tint applied by the scene. */
/** The body colour of each hill layer: the scene fills this in below the layer's image. */
export const HILL_FILL = [0x7fa6c8, 0x4f8a6a, 0x2f6a3e];

export function buildHills(layer: number): ArtSheet {
  const w = 1024, h = 480;
  const [c, x] = mk(w, h);
  const cfg = [
    { base: 210, amp: [80, 34, 14], col: '#7fa6c8', top: '#9cbcd8' },
    { base: 260, amp: [60, 36, 12], col: '#4f8a6a', top: '#68a47e' },
    { base: 320, amp: [44, 24, 10], col: '#2f6a3e', top: '#3f8a4c' },
  ][layer];
  const k = (2 * Math.PI) / w;
  const yAt = (px: number) =>
    Math.round(cfg.base - cfg.amp[0] * Math.sin(px * k * 2 + layer) - cfg.amp[1] * Math.sin(px * k * 5 + layer * 2) - cfg.amp[2] * Math.sin(px * k * 11));
  for (let px = 0; px < w; px += 2) {
    const y = yAt(px);
    r(x, cfg.top, px, y, 2, 6);
    r(x, cfg.col, px, y + 6, 2, h - y - 6);
  }
  if (layer >= 1) {
    for (let i = 0; i < 40; i++) {
      const px = Math.floor(hash(i, 7, layer) * w);
      const y = yAt(px);
      const th = (layer === 2 ? 50 : 30) + Math.floor(hash(i, 8, 8) * 40);
      poly(x, layer === 2 ? '#24552f' : '#3f7656', [[px, y - th], [px + th * 0.3, y + 4], [px - th * 0.3, y + 4]]);
    }
  }
  return { canvas: c };
}

export function buildCloud(v: number): ArtSheet {
  return single(256, 96, (x) => {
    const blobs = [[64, 58, 34], [118, 42, 42], [176, 56, 34], [94, 64, 30], [150, 64, 30]];
    for (const [cx, cy, rad] of blobs) disc(x, '#c8d0e0', cx + v * 8, cy, rad);
    for (const [cx, cy, rad] of blobs) disc(x, '#eef2fa', cx + v * 8 - 4, cy - 6, rad - 8);
    r(x, '#c8d0e0', 40, 80, 170, 8);
  }, false);
}

export const buildRain = (): ArtSheet => single(4, 28, (x) => { r(x, '#a8d0ff', 1, 0, 2, 28); r(x, '#e0f0ff', 1, 0, 2, 6); }, false);
export const buildSnow = (): ArtSheet => single(8, 8, (x) => { disc(x, '#ffffff', 4, 4, 3.5); }, false);
export const buildPixel = (): ArtSheet => single(4, 4, (x) => r(x, '#ffffff', 0, 0, 4, 4), false);

// ============================================================== UI icons (data URLs, 64x64)
export function buildIcons(tileset: HTMLCanvasElement, sheets: Record<string, ArtSheet>) {
  const icon = (draw: (x: Ctx) => void, outlined = true) => {
    const [c, x] = mk(64, 64);
    draw(x);
    if (outlined) outline(c);
    return c.toDataURL();
  };
  const fromSheet = (s: ArtSheet, frame = 0) =>
    icon((x) => {
      const w = s.frameW ?? s.canvas.width, h = s.frameH ?? s.canvas.height;
      const scale = Math.min(60 / w, 60 / h);
      const dw = Math.round(w * scale), dh = Math.round(h * scale);
      x.imageSmoothingEnabled = scale < 1;
      x.drawImage(s.canvas, frame * w, 0, w, h, Math.floor((64 - dw) / 2), Math.floor((64 - dh) / 2), dw, dh);
    }, s.outlined !== false);
  const out: Record<string, string> = {};
  out.home = icon((x) => {
    poly(x, '#7d2a1f', [[4, 30], [32, 6], [60, 30]]);
    poly(x, '#b14a35', [[10, 28], [32, 10], [54, 28]]);
    bevel(x, 12, 28, 40, 30, '#8a5a33', 3);
    bevel(x, 27, 38, 12, 20, '#3a2414', 2);
    bevel(x, 16, 34, 9, 9, '#ffd27a', 1);
    bevel(x, 42, 34, 9, 9, '#ffd27a', 1);
    r(x, '#5e3c22', 6, 58, 52, 4);
  });
  out.skills = fromSheet(sheets.anvil);
  out.projects = fromSheet(sheets.chest_gold);
  out.chest_wood = fromSheet(sheets.chest_wood);
  out.achievements = icon((x) => {
    poly(x, '#e8b93a', [[16, 8], [48, 8], [44, 30], [36, 38], [28, 38], [20, 30]]);
    poly(x, '#ffe58a', [[20, 11], [28, 11], [28, 30], [23, 26]]);
    capsule(x, '#e8b93a', 16, 12, 8, 20, 3);
    capsule(x, '#e8b93a', 8, 20, 18, 28, 3);
    capsule(x, '#e8b93a', 48, 12, 56, 20, 3);
    capsule(x, '#e8b93a', 56, 20, 46, 28, 3);
    r(x, '#a87a1e', 29, 38, 6, 10);
    bevel(x, 20, 46, 24, 8, '#e8b93a', 2);
    bevel(x, 16, 54, 32, 6, '#5e3c22', 2);
  });
  out.contact = fromSheet(sheets.mailbox);
  out.education = fromSheet(sheets.bookshelf);
  out.wardrobe = fromSheet(sheets.wardrobe);
  out.clock = fromSheet(sheets.clock);
  for (const t of ['pickaxe', 'axe', 'goldpick']) out[`tool_${t}`] = fromSheet(sheets[`tool_${t}`]);
  const tileIcon = (t: number) => icon((x) => x.drawImage(tileset, 15 * 3 * TS, t * TS, TS, TS, 8, 8, 48, 48), false);
  out.item_dirt = tileIcon(T.DIRT);
  out.item_stone = tileIcon(T.STONE);
  out.item_copper = tileIcon(T.COPPER);
  out.item_iron = tileIcon(T.IRON);
  out.item_gold = tileIcon(T.GOLD);
  out.item_crystal = tileIcon(T.CRYSTAL);
  out.item_wood = icon((x) => {
    ellipse(x, '#6e4a2e', 32, 32, 26, 14);
    r(x, '#6e4a2e', 6, 22, 40, 20);
    ellipse(x, '#c9a26b', 46, 32, 10, 12);
    ellipse(x, '#a8834f', 46, 32, 5, 6);
    r(x, '#8f6340', 8, 22, 36, 3);
  });
  out.sun = fromSheet(sheets.sun);
  out.moon = fromSheet(sheets.moon);
  for (let f = 0; f < 5; f++) out[`weather${f}`] = icon((x) => x.drawImage(sheets.weather.canvas, f * 64, 6, 64, 64, 0, 0, 64, 64), false);
  // speaker (sound settings button): sound waves when on, a red cross when off
  const speaker = (on: boolean) =>
    icon((x) => {
      r(x, '#c9a26b', 8, 24, 14, 16);
      poly(x, '#e0b878', [[22, 24], [36, 10], [36, 54], [22, 40]]);
      r(x, '#8f6340', 8, 36, 14, 4);
      if (on)
        for (const [rad, w] of [[12, 3], [22, 3]] as const)
          for (let a = -0.9; a <= 0.9; a += 0.12) disc(x, '#f2e6c4', 36 + Math.cos(a) * rad, 32 + Math.sin(a) * rad, w);
      else {
        capsule(x, '#d84a3a', 44, 22, 58, 42, 3.5);
        capsule(x, '#d84a3a', 58, 22, 44, 42, 3.5);
      }
    });
  out.sound_on = speaker(true);
  out.sound_off = speaker(false);
  return out;
}
