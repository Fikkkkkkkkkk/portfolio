// Builds every texture once at boot. Art is drawn in detail, then reduced with a pixel-art-safe
// downsampler to 16 art pixels per block (16-bit look), outlined, and shown on the game's 32px blocks.
import { buildPlayerSheets, buildRobot, loadStyle } from './character';
import { buildCritters } from './critters';
import { buildFurniture, buildTools } from './furniture';
import {
  buildCloud, buildGlow, buildHills, buildIcons, buildMoon, buildPixel, buildRain, buildSkyDay, buildSkyNight, buildSkyStorm,
  buildSnow, buildStars, buildSun,
} from './sky';
import { buildCracks, buildTileset, buildWallset } from './tiles';
import { type ArtSheet, halveSheet, pixelCanvas, pixelSheet } from './util';

export type { ArtSheet } from './util';
export { TILESET_COLS, WALL_COLS, tileIndex } from './tiles';
export { PLAYER_FRAMES, PW, PH, SHOULDER_Y, SIT, buildPlayerSheets, type Style } from './character';

export function buildArt() {
  const tileset = buildTileset();
  const wallset = buildWallset();
  const detailed: Record<string, ArtSheet> = {
    ...buildFurniture(),
    ...buildTools(),
    ...buildCritters(),
    robot: buildRobot(),
    crack: buildCracks(),
    stars: buildStars(),
    moon: buildMoon(),
    sun: buildSun(),
    hills0: buildHills(0),
    hills1: buildHills(1),
    hills2: buildHills(2),
    cloud0: buildCloud(0),
    cloud1: buildCloud(1),
    rain: buildRain(),
    snow: buildSnow(),
    px: buildPixel(),
  };
  // UI icons are made from the detailed drawings (they are shown larger than in the game).
  const icons = buildIcons(tileset, detailed);

  const sheets: Record<string, ArtSheet> = {};
  // tiny particles (stars, rain, snow) would vanish at 16px, so they keep the finer size
  const fine = new Set(['stars', 'rain', 'snow', 'px']);
  for (const [k, s] of Object.entries(detailed)) sheets[k] = fine.has(k) ? halveSheet(s) : pixelSheet(s);
  Object.assign(sheets, buildPlayerSheets(loadStyle()));
  // smooth textures stay as they are
  sheets.glow = buildGlow();
  sheets.sky_night = buildSkyNight();
  sheets.sky_day = buildSkyDay();
  sheets.sky_storm = buildSkyStorm();
  return { tileset: pixelCanvas(tileset), wallset: pixelCanvas(wallset), sheets, icons };
}
