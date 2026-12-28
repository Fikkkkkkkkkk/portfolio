import { projects, type StationId } from '../data/portfolio';
import type { ToolId } from '../bus';

export const TILE = 32;
export const WORLD_W = 240;
export const WORLD_H = 110;
/** Surface row: the row the player stands on at the house. */
export const S = 48;

// ---------------------------------------------------------------- tile types
export enum T {
  AIR = 0,
  DIRT,
  GRASS,
  STONE,
  COPPER,
  IRON,
  GOLD,
  CRYSTAL,
  PLANK,
  BRICK,
  ROOF,
  PLATFORM,
  BEDROCK,
  TRUNK,
  BEAM,
  STAIR_R, // stair rising to the right  /
  STAIR_L, // stair rising to the left   \
  COUNT,
}

export enum W {
  NONE = 0,
  DIRT,
  STONE,
  WOOD,
  BRICK,
  WINDOW,
  COUNT,
}

export interface TileInfo {
  name: string;
  solid: boolean;
  platform?: boolean;
  /** Which tool class can break it; undefined = unbreakable. */
  tool?: 'pick' | 'axe';
  hardness: number;
  /** Minimum pickaxe power. */
  tier: number;
  colors: string[];
  /** Tiles that visually merge with this one (no border between them). */
  merge?: number[];
}

const EARTH = [T.DIRT, T.GRASS, T.STONE, T.COPPER, T.IRON, T.GOLD, T.CRYSTAL];

export const TILES: TileInfo[] = [];
TILES[T.AIR] = { name: 'Air', solid: false, hardness: 0, tier: 0, colors: [] };
TILES[T.DIRT] = { name: 'Dirt Block', solid: true, tool: 'pick', hardness: 0.9, tier: 1, colors: ['#7d5437', '#6b4630', '#5a3a27'], merge: EARTH };
TILES[T.GRASS] = { name: 'Dirt Block', solid: true, tool: 'pick', hardness: 0.9, tier: 1, colors: ['#5fae43', '#7d5437', '#3d7c2e'], merge: EARTH };
TILES[T.STONE] = { name: 'Stone Block', solid: true, tool: 'pick', hardness: 1.6, tier: 1, colors: ['#7a7c86', '#6d6f78', '#55575f'], merge: EARTH };
TILES[T.COPPER] = { name: 'Copper Ore', solid: true, tool: 'pick', hardness: 2.0, tier: 1, colors: ['#d47f42', '#e79f62', '#6d6f78'], merge: EARTH };
TILES[T.IRON] = { name: 'Iron Ore', solid: true, tool: 'pick', hardness: 2.4, tier: 1, colors: ['#c8b8a8', '#e3dad0', '#6d6f78'], merge: EARTH };
TILES[T.GOLD] = { name: 'Gold Ore', solid: true, tool: 'pick', hardness: 2.8, tier: 2, colors: ['#f1c94a', '#fff1a0', '#6d6f78'], merge: EARTH };
TILES[T.CRYSTAL] = { name: 'Amethyst', solid: true, tool: 'pick', hardness: 3.0, tier: 2, colors: ['#b06cff', '#e3c4ff', '#6d6f78'], merge: EARTH };
TILES[T.PLANK] = { name: 'Wood Plank', solid: true, hardness: 0, tier: 99, colors: ['#a0693d', '#8a5a33'], merge: [T.BEAM] };
TILES[T.BRICK] = { name: 'Stone Brick', solid: true, hardness: 0, tier: 99, colors: ['#7a7680', '#5e5b63'] };
TILES[T.ROOF] = { name: 'Roof', solid: true, hardness: 0, tier: 99, colors: ['#a8432f', '#86342a'] };
TILES[T.PLATFORM] = { name: 'Platform', solid: true, platform: true, hardness: 0, tier: 99, colors: ['#a0693d'] };
TILES[T.BEDROCK] = { name: 'Bedrock', solid: true, hardness: 0, tier: 99, colors: ['#2c2633', '#3a3242'] };
TILES[T.TRUNK] = { name: 'Wood', solid: false, tool: 'axe', hardness: 0.55, tier: 0, colors: ['#7a5233', '#5e3d25', '#8f6340'] };
TILES[T.BEAM] = { name: 'Beam', solid: true, hardness: 0, tier: 99, colors: ['#5e3c22', '#4a2f1b'], merge: [T.PLANK] };
TILES[T.STAIR_R] = { name: 'Stairs', solid: false, hardness: 0, tier: 99, colors: ['#a0693d'] };
TILES[T.STAIR_L] = { name: 'Stairs', solid: false, hardness: 0, tier: 99, colors: ['#a0693d'] };
export const isStairType = (t: number) => t === T.STAIR_R || t === T.STAIR_L;

export const TOOLS: Record<ToolId, { name: string; kind: 'pick' | 'axe'; power: number; speed: number }> = {
  pickaxe: { name: 'Copper Pickaxe', kind: 'pick', power: 1, speed: 1 },
  goldpick: { name: 'Gold Pickaxe', kind: 'pick', power: 2, speed: 1.7 },
  axe: { name: 'Iron Axe', kind: 'axe', power: 1, speed: 1 },
};

// ---------------------------------------------------------------- house layout
// A Terraria-style house: wood-block frame, platform stairwells, three levels.
//   upper floor   (F1): study + trophy room
//   ground floor  (F0): bedroom + living room, front door on the left
//   basement      (FB): workshop + storage (underground)
export const HX0 = 100; // left wall column
export const HX1 = 138; // right wall column
export const F0 = S; // ground floor tile row (player stands on top of it)
export const F1 = S - 5; // upper floor tile row (4 blocks of headroom per floor)
export const CEIL = S - 10; // ceiling row of the upper floor
export const FB = S + 5; // basement floor row
/** Up-stair "/" from the ground floor to the upper floor: base column (row F0-1) to top column (row F1). */
export const UP0 = HX0 + 32;
/** Down-stair "/" from the basement to the ground floor: base column (row FB-1) to top column (row F0). */
export const DN0 = HX0 + 32;
/** Walkable world: a fenced plot around the house (the sky and hills still scroll past beyond it). */
export const BX0 = HX0 - 24;
export const BX1 = HX1 + 22;
export type FloorId = -1 | 0 | 1;
export const floorY = (f: FloorId) => (f === 1 ? F1 : f === 0 ? F0 : FB);

export type ToggleId = 'daynight' | 'weather' | 'sound' | 'music' | 'clock';
export type ModalId = 'education' | 'experience' | 'robot' | 'wardrobe';

export type Interact =
  | { kind: 'station'; station: StationId; label: string }
  | { kind: 'chest'; projectId: string; label: string }
  | { kind: 'tool'; tool: ToolId; label: string }
  | { kind: 'toggle'; toggle: ToggleId; label: string }
  | { kind: 'modal'; modal: ModalId; label: string }
  | { kind: 'switch'; area: LightArea; label: string }
  | { kind: 'sit'; label: string }
  | { kind: 'sleep'; label: string }
  | { kind: 'fire'; fire: FireId; label: string };
export type FireId = 'fireplace' | 'campfire';

/** Rooms whose lamps and chandeliers share one wall switch (torches are never switched). */
export type LightArea = 'bedroom' | 'living' | 'study' | 'trophy';
export const LIGHT_AREAS: Record<LightArea, string> = { bedroom: 'Bedroom', living: 'Living room', study: 'Study', trophy: 'Trophy room' };

export interface Furniture {
  key: string; // texture key
  x: number; // tile x (left, may be fractional)
  y: number; // tile y (top, may be fractional)
  w: number; // tiles
  h: number; // tiles
  interact?: Interact;
  station?: StationId;
  primary?: boolean; // the piece the hotbar arrow points at
  light?: { r: number; strength: number; color: number; dx?: number; dy?: number };
  depth?: number;
  flip?: boolean;
  /** Lights in a switched room, and that room's switch. */
  area?: LightArea;
  /** Where the player sits: seat centre in tiles from the left edge, and how far the feet lift off the floor (px). */
  seat?: { dx: number; lift: number; facing: 1 | -1 };
}

/** Leafy width of each crown size, in blocks (the canopy art is 4.5 / 5.5 / 6.5 blocks wide). */
export const CROWN_W = [4.5, 5.5, 6.5];

export interface Tree {
  x: number;
  base: number; // row of the ground tile under the trunk
  height: number;
  alive: boolean;
  variant: number;
  size: number; // canopy size: 0 small, 1 medium, 2 large
}

export interface Door {
  x: number;
  y: number; // top row
  open: boolean;
  openedAt: number;
}

export interface StationDef {
  id: StationId;
  x: number; // tile x where the player stands (can be fractional)
  floor: FloorId;
  label: string;
}

/** Left edge of the first and last project chest in the basement (house-relative blocks). */
const CHEST_X0 = 4.7, CHEST_X1 = 16.1; // 8 chests: 1.5 wide, ~0.1 apart

export const STATIONS: Record<StationId, StationDef> = {
  home: { id: 'home', x: HX0 + 18, floor: 0, label: 'Living room' },
  skills: { id: 'skills', x: HX0 + 18.8, floor: -1, label: 'Workshop' },
  projects: { id: 'projects', x: HX0 + (CHEST_X0 + CHEST_X1) / 2 + 0.75, floor: -1, label: 'Storage' },
  achievements: { id: 'achievements', x: HX0 + 22, floor: 1, label: 'Trophy room' },
  contact: { id: 'contact', x: HX0 - 2.4, floor: 0, label: 'Mailbox' },
};

// ---------------------------------------------------------------- RNG
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------- world
export class World {
  readonly w = WORLD_W;
  readonly h = WORLD_H;
  fg = new Uint8Array(WORLD_W * WORLD_H);
  bg = new Uint8Array(WORLD_W * WORLD_H);
  surface: number[] = [];
  trees: Tree[] = [];
  plants = new Map<number, number>(); // index -> variant
  torches: { x: number; y: number }[] = [];
  doors: Door[] = [];
  furniture: Furniture[] = [];
  private rand = mulberry32(20261221);

  constructor() {
    this.generate();
  }

  idx(x: number, y: number) {
    return y * this.w + x;
  }
  inside(x: number, y: number) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h;
  }
  get(x: number, y: number): number {
    if (x < 0 || x >= this.w || y >= this.h) return T.BEDROCK;
    if (y < 0) return T.AIR;
    return this.fg[y * this.w + x];
  }
  set(x: number, y: number, t: number) {
    if (this.inside(x, y)) this.fg[y * this.w + x] = t;
  }
  getBg(x: number, y: number) {
    return this.inside(x, y) ? this.bg[y * this.w + x] : W.NONE;
  }
  setBg(x: number, y: number, t: number) {
    if (this.inside(x, y)) this.bg[y * this.w + x] = t;
  }

  /** Solid for collision (platforms excluded; closed doors included). */
  isSolid(x: number, y: number) {
    const t = this.get(x, y);
    if (TILES[t].solid && !TILES[t].platform) return true;
    for (const d of this.doors) if (!d.open && d.x === x && y >= d.y && y < d.y + 3) return true;
    return false;
  }
  /** One-way support: platforms, plus stair tiles that sit level with a floor beside them. */
  isPlatform(x: number, y: number) {
    const t = this.get(x, y);
    if (TILES[t].platform) return true;
    if (!isStairType(t)) return false;
    const floorish = (nx: number) => {
      const n = this.get(nx, y);
      return n === T.PLANK || n === T.PLATFORM;
    };
    return floorish(x - 1) || floorish(x + 1);
  }
  isStair(x: number, y: number) {
    return isStairType(this.get(x, y));
  }
  /** Blocks light (opaque). */
  isOpaque(x: number, y: number) {
    const t = this.get(x, y);
    return TILES[t].solid && !TILES[t].platform;
  }
  isProtected(x: number, y: number) {
    return x >= HX0 - 3 && x <= HX1 + 3 && y >= CEIL - 14 && y <= FB + 1;
  }

  // ------------------------------------------------------------ generation
  private generate() {
    const r = this.rand;
    const { w, h } = this;
    const flatL = HX0 - 18;
    const flatR = HX1 + 14;

    // surface heights
    const p1 = r() * 10, p2 = r() * 10, p3 = r() * 10;
    for (let x = 0; x < w; x++) {
      let n = Math.sin(x * 0.035 + p1) * 6 + Math.sin(x * 0.09 + p2) * 3 + Math.sin(x * 0.21 + p3) * 1;
      let blend = 1;
      if (x >= flatL && x <= flatR) blend = 0;
      else if (x < flatL) blend = Math.min(1, (flatL - x) / 18);
      else blend = Math.min(1, (x - flatR) / 18);
      // rise toward the world edges for a natural boundary
      const edge = Math.max(0, 22 - Math.min(x, w - 1 - x)) * 0.35;
      this.surface[x] = Math.round(S + n * blend - edge);
    }

    // layers
    for (let x = 0; x < w; x++) {
      const top = this.surface[x];
      const dirtDepth = 12 + Math.round(Math.sin(x * 0.2 + p2) * 2 + r() * 1.5);
      for (let y = top; y < h; y++) {
        let t: number = T.STONE;
        if (y === top) t = T.GRASS;
        else if (y < top + dirtDepth) t = T.DIRT;
        if (y >= h - 3 || (y === h - 4 && r() < 0.5)) t = T.BEDROCK;
        this.set(x, y, t);
        if (y > top) this.setBg(x, y, y < top + dirtDepth + 2 ? W.DIRT : W.STONE);
      }
    }

    // blobs: stone in dirt, dirt in stone, ores
    const blob = (cx: number, cy: number, rad: number, t: number, onlyIn: number[]) => {
      for (let y = Math.floor(cy - rad); y <= cy + rad; y++)
        for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
          const d = Math.hypot(x - cx, y - cy) + r() * 0.9;
          if (d <= rad && onlyIn.includes(this.get(x, y)) && this.inside(x, y)) this.set(x, y, t);
        }
    };
    for (let i = 0; i < 90; i++) blob(r() * w, S + 4 + r() * 12, 1 + r() * 2.4, T.STONE, [T.DIRT]);
    for (let i = 0; i < 80; i++) blob(r() * w, S + 18 + r() * 40, 1 + r() * 2.8, T.DIRT, [T.STONE]);
    for (let i = 0; i < 100; i++) blob(r() * w, S + 3 + r() * 40, 0.8 + r() * 1.4, T.COPPER, [T.DIRT, T.STONE]);
    for (let i = 0; i < 75; i++) blob(r() * w, S + 12 + r() * 45, 0.8 + r() * 1.3, T.IRON, [T.STONE]);
    for (let i = 0; i < 55; i++) blob(r() * w, S + 22 + r() * 36, 0.7 + r() * 1.2, T.GOLD, [T.STONE]);
    for (let i = 0; i < 35; i++) blob(r() * w, S + 30 + r() * 26, 0.6 + r() * 1, T.CRYSTAL, [T.STONE]);

    // caves: worms
    const carve = (cx: number, cy: number, rad: number) => {
      for (let y = Math.floor(cy - rad); y <= cy + rad; y++)
        for (let x = Math.floor(cx - rad); x <= cx + rad; x++) {
          if (!this.inside(x, y) || y >= h - 4) continue;
          if (x >= HX0 - 5 && x <= HX1 + 5 && y <= FB + 5) continue; // keep the house and basement
          if (Math.hypot(x - cx, y - cy) <= rad) this.set(x, y, T.AIR);
        }
    };
    for (let i = 0; i < 22; i++) {
      let x = r() * w;
      let y = S + 12 + r() * 45;
      let a = r() * Math.PI * 2;
      const len = 50 + r() * 100;
      for (let s = 0; s < len; s++) {
        carve(x, y, 1.2 + Math.sin(s * 0.15) * 0.6 + r() * 1.3);
        a += (r() - 0.5) * 0.6;
        x += Math.cos(a);
        y += Math.sin(a) * 0.55;
        if (y < S + 10) a = Math.PI / 2;
      }
    }
    // a couple of surface cave entrances away from the house
    for (const cx of [40, 200]) {
      let x = cx, y = this.surface[cx];
      for (let s = 0; s < 40; s++) {
        carve(x, y, 1.6);
        x += Math.sin(s * 0.3) * 0.9;
        y += 0.8;
      }
    }

    this.buildHouse();

    // trees + plants
    let x = 6;
    while (x < w - 6) {
      // keep the house, the yard furniture (campfire … lamppost) and the fences clear
      const inYard = (x > HX0 - 13 && x < HX1 + 6) || Math.abs(x - BX0) < 2 || Math.abs(x - BX1) < 2;
      const top = this.surface[x];
      const flat = this.surface[x - 1] === top && this.surface[x + 1] === top;
      // inside the fenced plot (what visitors actually see) trees grow on gentle slopes too, and nearly every spot gets one
      const gentle = Math.abs(this.surface[x - 1] - top) <= 1 && Math.abs(this.surface[x + 1] - top) <= 1;
      // near the plot (in it, or in view past the fences) it's a dense wood of overlapping crowns
      const nearPlot = x > BX0 - 22 && x < BX1 + 22;
      if (!inYard && (flat || (nearPlot && gentle)) && this.get(x, top) === T.GRASS && this.get(x, top - 1) === T.AIR && r() < (nearPlot ? 0.92 : 0.55)) {
        this.plantTree(x, top, 4 + Math.floor(r() * 6), Math.floor(r() * 3)); // 4–9 blocks of trunk, any crown size
        x += 2; // plantTree keeps the crowns apart
      } else x++;
    }
    // a couple of trees framing the house
    this.plantTree(HX0 - 17, S, 4 + Math.floor(r() * 6), 2);
    this.plantTree(HX1 + 10, S, 4 + Math.floor(r() * 6), 2);
    for (let px = 1; px < w - 1; px++) {
      const top = this.surface[px];
      if (this.get(px, top) === T.GRASS && this.get(px, top - 1) === T.AIR && !(px >= HX0 - 14 && px <= HX1 + 5) && r() < 0.45)
        this.plants.set(this.idx(px, top - 1), Math.floor(r() * 6));
    }

    // fences mark the edge of the plot
    for (const fx of [BX0 - 2, BX1 + 1]) {
      const top = Math.min(this.surface[fx], this.surface[fx + 1]);
      this.furniture.push({ key: 'fence', x: fx, y: top - 1.25, w: 2, h: 1.25 });
    }

    // cave torches
    for (let i = 0; i < 400 && this.torches.length < 12; i++) {
      const tx = BX0 + Math.floor(r() * (BX1 - BX0));
      const ty = S + 12 + Math.floor(r() * 48);
      if (this.get(tx, ty) === T.AIR && this.isSolid(tx, ty + 1) && this.get(tx, ty - 1) === T.AIR) {
        if (this.torches.some((t) => Math.abs(t.x - tx) + Math.abs(t.y - ty) < 14)) continue;
        this.torches.push({ x: tx, y: ty });
      }
    }
  }

  plantTree(x: number, base: number, height: number, size = 1) {
    // crowns may only just touch, never overlap
    if (this.trees.some((t) => Math.abs(t.x - x) < (CROWN_W[t.size] + CROWN_W[size]) / 2 - 0.5)) return;
    for (let i = 1; i <= height; i++) this.set(x, base - i, T.TRUNK);
    this.trees.push({ x, base, height, alive: true, variant: this.trees.length % 2, size });
  }

  private buildHouse() {
    const fill = (x0: number, y0: number, x1: number, y1: number, t: number) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.set(x, y, t);
    };
    const fillBg = (x0: number, y0: number, x1: number, y1: number, t: number) => {
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) this.setBg(x, y, t);
    };
    const X = (dx: number) => HX0 + dx;

    // clear the sky above the yard, lay grass
    fill(HX0 - 14, CEIL - 16, HX1 + 8, F0 - 1, T.AIR);
    fillBg(HX0 - 14, CEIL - 16, HX1 + 8, F0 - 1, W.NONE);
    for (let x = HX0 - 14; x <= HX1 + 8; x++) this.set(x, F0, T.GRASS);

    // ---------- basement (dug into the ground, stone-brick shell)
    fill(HX0 - 1, F0 + 1, HX1 + 1, FB + 1, T.BRICK);
    fill(HX0 + 1, F0 + 1, HX1 - 1, FB - 1, T.AIR);
    fillBg(HX0, F0 + 1, HX1, FB, W.BRICK);
    fill(HX0, FB, HX1, FB, T.PLANK);

    // ---------- wood-block frame: outer walls, floors, ceiling (4 blocks of headroom per floor)
    fill(HX0, CEIL, HX0, F0 - 1, T.BEAM);
    fill(HX1, CEIL, HX1, F0 - 1, T.BEAM);
    // the upper floor's side walls use the same horizontal planks as the floors and door lintels
    fill(HX0, CEIL + 1, HX0, F1 - 1, T.PLANK);
    fill(HX1, CEIL + 1, HX1, F1 - 1, T.PLANK);
    fill(HX0, F0, HX1, F0, T.PLANK);
    fill(HX0, F1, HX1, F1, T.PLANK);
    fill(HX0, CEIL, HX1, CEIL, T.PLANK);
    // interior archways (3-block openings)
    fill(X(15), F1 + 1, X(15), F0 - 4, T.PLANK);
    fill(X(18), CEIL + 1, X(18), F1 - 4, T.PLANK);

    // ---------- stairwells: platform stairs under a platform hatch, a landing at the top
    for (let i = 0; i <= 4; i++) this.set(UP0 + i, F0 - 1 - i, T.STAIR_R); // ground -> upper
    fill(UP0, F1, UP0 + 3, F1, T.PLATFORM);
    for (let i = 0; i <= 4; i++) this.set(DN0 + i, FB - 1 - i, T.STAIR_R); // basement -> ground
    fill(DN0, F0, DN0 + 3, F0, T.PLATFORM);

    // ---------- doors on both sides of the ground floor
    for (const dx of [HX0, HX1]) {
      fill(dx, F0 - 3, dx, F0 - 1, T.AIR);
      this.set(dx, F0 - 4, T.PLANK); // lintel: same horizontal planks as the floors
      this.doors.push({ x: dx, y: F0 - 3, open: false, openedAt: 0 });
    }

    // ---------- stepped roof + chimney over the fireplace
    let x0 = HX0 - 2, x1 = HX1 + 2, y = CEIL - 1;
    while (x1 - x0 >= 2) {
      fill(x0, y, x1, y, T.ROOF);
      x0 += 2;
      x1 -= 2;
      y--;
    }
    fill(X(21), CEIL - 11, X(22), CEIL - 1, T.BRICK);

    // ---------- back walls per room
    fillBg(HX0, CEIL, HX1, F0, W.WOOD);
    fillBg(X(1), F0 - 4, X(14), F0 - 1, W.WOOD); // bedroom
    fillBg(X(16), F0 - 4, HX1 - 1, F0 - 1, W.WOOD); // living + dining room
    fillBg(X(1), F1 - 4, X(17), F1 - 1, W.WOOD); // study
    fillBg(X(19), F1 - 4, HX1 - 1, F1 - 1, W.WOOD); // trophy room
    fillBg(X(21), F1 + 1, X(22), F0 - 4, W.BRICK); // chimney breast
    // small windows: 2 blocks wide, 1 tall, with 2 blocks of wall below them
    for (const [wx, wy] of [
      [X(11), F0 - 3], [X(30), F0 - 3], [X(13), F1 - 3], [X(33), F1 - 3],
    ])
      fillBg(wx, wy, wx + 1, wy, W.WINDOW);

    // ---------- furniture
    const g = F0, u = F1, b = FB;
    const add = (f: Furniture) => this.furniture.push(f);
    const on = (floor: number, h: number) => floor - h; // top y so the piece stands on the floor
    const chandelier = (x: number, ceilRow: number, area: LightArea) =>
      add({ key: 'chandelier', x, y: ceilRow + 1, w: 2, h: 1, area, light: { r: 6, strength: 0.85, color: 0xffc070, dx: 1, dy: 0.8 } });
    const lightSwitch = (x: number, floor: number, area: LightArea) =>
      add({ key: 'switch', x, y: floor - 2.1, w: 0.5, h: 0.75, area, interact: { kind: 'switch', area, label: '' }, depth: 3 });
    // chairs are drawn facing right; flip to face left
    const chair = (x: number, floor: number, facing: 1 | -1) =>
      add({ key: 'chair', x, y: on(floor, 1.5), w: 1, h: 1.5, flip: facing < 0, interact: { kind: 'sit', label: 'Chair — sit down' }, seat: { dx: facing > 0 ? 0.73 : 0.27, lift: 0, facing } });

    // Outside
    add({ key: 'signpost', x: X(-6), y: on(g, 2), w: 2, h: 2 }); // just a sign: not interactive
    add({ key: 'mailbox', x: X(-2.8), y: on(g, 1.75), w: 0.75, h: 1.75, interact: { kind: 'station', station: 'contact', label: 'Mailbox — Contact & CV' }, station: 'contact', primary: true });
    add({ key: 'campfire', x: X(-11), y: on(g, 1), w: 2, h: 1, light: { r: 7, strength: 1, color: 0xff7a22, dx: 1, dy: 0.4 }, interact: { kind: 'fire', fire: 'campfire', label: 'Campfire' } });
    // Viking banners on both outer walls, hung from the upper floor's beam line (F1) over the ground-floor doors;
    // added before the potted plants so the plants stand in front of their hems
    add({ key: 'vikingbanner', x: HX0 - 1.05, y: F1 + 1, w: 1, h: 3 });
    add({ key: 'vikingbanner', x: HX1 + 1.05, y: F1 + 1, w: 1, h: 3, flip: true });
    // potted plants by both doors
    add({ key: 'plantpot', x: X(-1.3), y: on(g, 1.75), w: 1, h: 1.75 });
    add({ key: 'plantpot', x: HX1 + 1.2, y: on(g, 1.75), w: 1, h: 1.75 });
    add({ key: 'lamppost', x: HX1 + 3.5, y: on(g, 4), w: 1, h: 4, light: { r: 7, strength: 0.95, color: 0xffc070, dx: 0.5, dy: 0.5 } });

    // Bedroom (ground floor, left)
    add({ key: 'bed', x: X(1.4), y: on(g, 1.25), w: 3, h: 1.25, interact: { kind: 'sleep', label: '' } });
    // the bedroom's only light: a standing lamp by the bed
    add({ key: 'lamp', x: X(4.7), y: on(g, 2.75), w: 0.75, h: 2.75, area: 'bedroom', light: { r: 5, strength: 0.85, color: 0xffd08a, dx: 0.375, dy: 0.4 } });
    add({ key: 'clock', x: X(6.2), y: on(g, 3), w: 1, h: 3, interact: { kind: 'toggle', toggle: 'clock', label: '' } });
    add({ key: 'wardrobe', x: X(8.4), y: on(g, 3), w: 2, h: 3, interact: { kind: 'modal', modal: 'wardrobe', label: 'Wardrobe — change your style' } });
    lightSwitch(X(14.3), g, 'bedroom');
    // tool rack on the bedroom wall, right above the window
    add({ key: 'rack', x: X(10.5), y: g - 4, w: 3, h: 1, depth: 4 });
    add({ key: 'tool_pickaxe', x: X(10.6), y: g - 4, w: 1, h: 1, interact: { kind: 'tool', tool: 'pickaxe', label: 'Copper Pickaxe — equip' }, depth: 5 });
    add({ key: 'tool_axe', x: X(11.5), y: g - 4, w: 1, h: 1, interact: { kind: 'tool', tool: 'axe', label: 'Iron Axe — equip' }, depth: 5 });
    add({ key: 'tool_goldpick', x: X(12.4), y: g - 4, w: 1, h: 1, interact: { kind: 'tool', tool: 'goldpick', label: 'Gold Pickaxe — equip' }, depth: 5 });

    // Living room (ground floor, right) — stairwell up and down on the far right
    add({ key: 'sofa', x: X(16.4), y: on(g, 1.25), w: 2.5, h: 1.25, interact: { kind: 'sit', label: 'Sofa — sit down' }, seat: { dx: 1.3, lift: 0, facing: 1 } });
    // fireplace (click to light / put out), centred on the chimney: breast X21-22, roof stack X21-22, basement furnace below
    add({ key: 'fireplace', x: X(20.5), y: on(g, 3), w: 3, h: 3, light: { r: 8, strength: 1.15, color: 0xff8a2a, dx: 1.5, dy: 2.2 }, interact: { kind: 'fire', fire: 'fireplace', label: 'Fireplace' } });
    add({ key: 'jukebox', x: X(23.7), y: on(g, 2), w: 1.5, h: 2, interact: { kind: 'toggle', toggle: 'music', label: 'Jukebox — music on / off' } });
    chair(X(25.2), g, 1); // facing the table
    add({ key: 'table', x: X(26.2), y: on(g, 1.25), w: 2, h: 1.25 });
    chair(X(28.2), g, -1); // facing the table
    chandelier(X(26.2), F1, 'living');
    lightSwitch(X(16.1), g, 'living');

    // Study (upper floor, left)
    chair(X(1.2), u, 1);
    add({ key: 'desk', x: X(2.1), y: on(u, 1.75), w: 3, h: 1.75, interact: { kind: 'station', station: 'contact', label: 'Writing desk — Contact & CV' }, station: 'contact' });
    add({ key: 'bookshelf', x: X(6), y: on(u, 3), w: 2, h: 3, interact: { kind: 'modal', modal: 'education', label: 'Bookshelf — Education' } });
    add({ key: 'bookshelf', x: X(8.2), y: on(u, 3), w: 2, h: 3, interact: { kind: 'modal', modal: 'experience', label: 'Bookshelf — Experience' }, flip: true });
    add({ key: 'weather', x: X(11), y: on(u, 2.5), w: 1, h: 2.5, interact: { kind: 'toggle', toggle: 'weather', label: 'Weather station — change the weather' } });
    chandelier(X(8.1), CEIL, 'study'); // centred in the study (X1..X17)
    // desk candle: always lit, not on the switch
    add({ key: 'candle', x: X(4.35), y: u - 1.875, w: 0.5, h: 0.75, depth: 3, light: { r: 3, strength: 0.7, color: 0xffb050, dx: 0.25, dy: 0.2 } });
    lightSwitch(X(17.3), u, 'study');

    // Trophy room (upper floor, right): trophy shelf, medal shelf, robot
    add({ key: 'trophyshelf', x: X(19.8), y: u - 3.8, w: 4, h: 2.5, interact: { kind: 'station', station: 'achievements', label: 'Trophy shelf — Achievements' }, station: 'achievements', primary: true });
    add({ key: 'medalshelf', x: X(24.2), y: u - 3.6, w: 2, h: 1.5, interact: { kind: 'station', station: 'achievements', label: 'Medal shelf — Achievements' }, station: 'achievements' });
    add({ key: 'robot', x: X(26.8), y: on(u, 2), w: 1.5, h: 2, interact: { kind: 'modal', modal: 'robot', label: 'Humanoid robot — ARC 2026' } });
    add({ key: 'banner', x: X(31.4), y: u - 3.8, w: 0.75, h: 2.5 });
    add({ key: 'banner', x: X(36.2), y: u - 3.8, w: 0.75, h: 2.5 });
    chandelier(X(29.1), CEIL, 'trophy');
    lightSwitch(X(19.1), u, 'trophy');

    // Basement, left to right: crates and a barrel by the wall, the project chests, then the workshop round the
    // furnace (which sits under the chimney): workbench on its left, anvil on its right
    add({ key: 'workbench', x: X(17.8), y: on(b, 1), w: 2, h: 1, interact: { kind: 'station', station: 'skills', label: 'Workbench — Skills' }, station: 'skills', primary: true });
    add({ key: 'anvil', x: X(23.6), y: on(b, 1), w: 1.5, h: 1 }); // decoration
    // furnace: same chimney column as the fireplace above (X21-22)
    add({ key: 'furnace', x: X(21), y: on(b, 2), w: 2, h: 2, light: { r: 6, strength: 0.9, color: 0xff6a1a, dx: 1, dy: 1.4 } });
    // one chest per project, centred between the barrel (ends ~X4.6) and the workbench (X17.8);
    // a few chests stand 2.2 blocks apart, many squeeze closer
    const step = Math.min(2.2, (CHEST_X1 - CHEST_X0) / Math.max(1, projects.length - 1));
    const first = (CHEST_X0 + CHEST_X1) / 2 - ((projects.length - 1) * step) / 2;
    projects.forEach((p, i) => {
      add({ key: `chest_${p.chest}`, x: X(first + i * step), y: on(b, 1.25), w: 1.5, h: 1.25, interact: { kind: 'chest', projectId: p.id, label: '' }, station: 'projects', primary: i === Math.floor(projects.length / 2) });
    });
    // cobwebs only in the two ceiling corners, where walls meet the ceiling (none in mid-air)
    add({ key: 'cobweb', x: X(1), y: F0 + 1, w: 2, h: 2, depth: 1 });
    add({ key: 'cobweb', x: HX1 - 1.5, y: F0 + 1, w: 1.5, h: 1.5, depth: 1, flip: true });
    add({ key: 'crate', x: X(1.3), y: on(b, 1), w: 1, h: 1 });
    add({ key: 'crate', x: X(2.4), y: on(b, 1), w: 1, h: 1 });
    add({ key: 'crate', x: X(1.85), y: on(b, 2), w: 1, h: 1 });
    add({ key: 'barrel', x: X(3.6), y: on(b, 1.5), w: 1, h: 1.5 });

    // Torches only where there is no switched light: the basement and the dark stairwell landing
    for (const [tx, ty] of [
      [X(4.6), b - 3], [X(16.6), b - 3], [X(30), b - 3],
      [X(37), g - 3],
    ])
      this.torches.push({ x: Math.floor(tx), y: ty });
  }
}
