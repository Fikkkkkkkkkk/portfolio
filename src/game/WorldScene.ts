import * as Phaser from 'phaser';
import { bus, isTyping, type ToolId } from '../bus';
import { projects, type StationId } from '../data/portfolio';
import { type ArtSheet, PH, PLAYER_FRAMES, PW, SHOULDER_Y, SIT, WALL_COLS, buildPlayerSheets, tileIndex, type Style } from './art/index';
import { HILL_FILL } from './art/sky';
import { type Hearing, sound } from './audio';
import { Critters } from './critters';
import {
  BX0, BX1, CEIL, DN0, F0, F1, FB, HX0, HX1, LIGHT_AREAS, S, STATIONS, T, TILE, TILES, TOOLS, UP0, W, World, floorY, isStairType,
  type Door, type FireId, type FloorId, type Furniture, type Interact, type LightArea, type ToggleId, type Tree,
} from './world';

// ---------------------------------------------------------------- tuning (pixels at 64px tiles)
const GRAV = 1960;
const MAX_FALL = 1100;
const WALK = 200;
const AUTO_WALK = 270;
const ACC_GROUND = 2100;
const ACC_AIR = 1300;
const JUMP_V = 690;
const COYOTE = 0.1;
const BUFFER = 0.12;
const REACH = 5.5 * TILE;
const USE_REACH = 4.5 * TILE;
/** Weather ids: 0 clear, 1 rain, 2 storm, 3 snow, 4 windy; the station cycles them in this order. */
const WEATHER_ORDER = [0, 4, 1, 2, 3];
/** How windy each weather is (0..1). */
const WIND = [0.1, 0.3, 0.85, 0.35, 1];
const LW = 150;
const LH = 96;

type Step = { kind: 'walk'; x: number; stairs: boolean } | { kind: 'drop'; started?: boolean };
interface Route {
  steps: Step[];
  station?: StationId;
  onArrive?: () => void;
  stuck: number;
  lastX: number;
}

interface FurnitureObj {
  def: Furniture;
  sprite: Phaser.GameObjects.Sprite;
  anim?: number;
  glow?: { img: Phaser.GameObjects.Image; base: number };
}

export interface ArtBundle {
  tileset: HTMLCanvasElement;
  wallset: HTMLCanvasElement;
  sheets: Record<string, ArtSheet>;
}

interface Drop {
  img: Phaser.GameObjects.Image;
  vx: number;
  vy: number;
  phase: number;
}

export class WorldScene extends Phaser.Scene {
  world!: World;
  private art!: ArtBundle;
  private fgLayer!: Phaser.Tilemaps.TilemapLayer;
  private bgLayer!: Phaser.Tilemaps.TilemapLayer;

  // player
  private px = 0;
  private py = 0;
  private vx = 0;
  private vy = 0;
  private onGround = false;
  private coyote = 0;
  private jumpBuffer = 0;
  private dropTimer = 0;
  private onStair = false;
  private stairsOn = true;
  private prevCx = 0;
  private facing: 1 | -1 = 1;
  private walkAnim = 0;
  private rig!: Phaser.GameObjects.Container;
  private body_!: Phaser.GameObjects.Sprite;
  private armPivot!: Phaser.GameObjects.Container;
  private heldTool!: Phaser.GameObjects.Image;
  private tool: ToolId | null = null;
  private swingT = 0;
  private swinging = false;

  // input
  private keys!: Record<'left' | 'right' | 'up' | 'down' | 'a' | 'd' | 'w' | 's' | 'space' | 'q' | 'e', Phaser.Input.Keyboard.Key>;
  /** The usable item next to the player: outlined, with a hint; E / the action button uses it. */
  private nearby: FurnitureObj | null = null;
  private outline: Phaser.GameObjects.Sprite[] = [];
  private nearSent = '';
  private touch = { left: false, right: false, down: false, jump: false, jumpHeld: false };
  private mouseDown = false;
  private mining: { x: number; y: number; t: number } | null = null;
  private crack!: Phaser.GameObjects.Sprite;
  private route: Route | null = null;
  private modalOpen = false;

  // world objects
  private furniture: FurnitureObj[] = [];
  private doorSprites: Phaser.GameObjects.Sprite[] = [];
  private treeCanopies = new Map<Tree, Phaser.GameObjects.Image>();
  private plantSprites = new Map<number, Phaser.GameObjects.Sprite>();
  private torchSprites: { x: number; y: number; sprite: Phaser.GameObjects.Sprite; glow: Phaser.GameObjects.Image }[] = [];
  private glows: { img: Phaser.GameObjects.Image; base: number; phase: number }[] = [];
  private particles: { o: Phaser.GameObjects.Rectangle; vx: number; vy: number; life: number; grav: number; grow?: number }[] = [];
  private highlight: { arrow: Phaser.GameObjects.Image; targets: FurnitureObj[]; until: number } | null = null;

  // environment
  private day = true;
  /** One wall switch per room: lamps and chandeliers in that room follow it (torches never do). */
  private roomLights: Record<LightArea, boolean> = { bedroom: true, living: true, study: true, trophy: true };
  private sitting: FurnitureObj | null = null;
  private soundT = 0;
  private lastStep = 0;
  private blanket!: Phaser.GameObjects.Image;
  private smokeT = 0;
  private snowT = 0;
  private windT = 0; // 0 = bare, 1 = fully snowed over
  private snowGfx!: Phaser.GameObjects.Graphics;
  private snowRedraw = 0;
  private fenceToastAt = 0;
  private critters!: Critters;
  private sleepBed: FurnitureObj | null = null;
  private weather = 0; // 0 clear, 1 rain, 2 storm, 3 snow
  private dayT = 1; // eased 0 (night) .. 1 (day)
  private stormT = 0;
  private drops: Drop[] = [];
  private nextBolt = 5;

  // parallax
  private skyNight!: Phaser.GameObjects.Image;
  private skyDay!: Phaser.GameObjects.Image;
  private skyStorm!: Phaser.GameObjects.Image;
  private stars!: Phaser.GameObjects.TileSprite;
  private moon!: Phaser.GameObjects.Image;
  private sun!: Phaser.GameObjects.Image;
  private hills: Phaser.GameObjects.TileSprite[] = [];
  // solid colour under each hill layer: the hill image is drawn once (not repeated downwards),
  // so where the ground dips low you see more hillside instead of the image's bottom edge
  private hillFill: Phaser.GameObjects.Rectangle[] = [];
  private clouds: { img: Phaser.GameObjects.Image; speed: number; fx: number; y: number; x: number }[] = [];

  // camera
  private camL = 0;
  private camT = 0;
  private zoomLevel = 1;

  // lighting
  private lightTex!: Phaser.Textures.CanvasTexture;
  private lightImg!: Phaser.GameObjects.Image;
  private lightData!: ImageData;
  private lightTimer = 0;
  /** Fireplace and campfire: lit by default; k is how far the flames have caught (0 -> 1 over IGNITE seconds). */
  private fires: Record<FireId, { on: boolean; k: number }> = { fireplace: { on: true, k: 1 }, campfire: { on: true, k: 1 } };
  private skyTop: number[] = [];
  private L = new Float32Array(LW * LH);
  private decay = new Float32Array(LW * LH);

  private time_ = 0;

  constructor() {
    super('world');
  }

  init(data: { art: ArtBundle }) {
    this.art = data.art;
  }

  create() {
    this.world = new World();
    const hour = new Date().getHours();
    this.day = hour >= 7 && hour < 19;
    this.dayT = this.day ? 1 : 0;
    this.registerTextures();
    this.buildBackground();
    this.buildTilemaps();
    this.buildObjects();
    this.critters = new Critters(this, this.world);
    this.perchBirds();
    this.snowGfx = this.add.graphics().setDepth(3.05);
    this.blanket = this.add.image(0, 0, 'blanket').setOrigin(0, 1).setDepth(5.1).setVisible(false);
    this.buildPlayer();
    this.buildLighting();
    this.buildWeather();
    this.setupInput();
    this.setupBus();
    this.applyZoom();
    this.scale.on('resize', () => this.applyZoom());
    this.snapCamera();
    this.syncEnvObjects();
    this.syncLights();
    this.emitEnv();
    bus.emit('ready', {});
  }

  // ================================================================= setup
  private registerTextures() {
    this.textures.addCanvas('tiles', this.art.tileset);
    this.textures.addCanvas('walls', this.art.wallset);
    for (const [k, s] of Object.entries(this.art.sheets)) {
      const tex = this.textures.addCanvas(k, s.canvas)!;
      if (s.frameW && s.frames) for (let i = 0; i < s.frames; i++) tex.add(i, 0, i * s.frameW, 0, s.frameW, s.frameH!);
    }
  }

  private buildBackground() {
    this.skyNight = this.add.image(0, 0, 'sky_night').setOrigin(0).setDepth(-22);
    this.skyDay = this.add.image(0, 0, 'sky_day').setOrigin(0).setDepth(-21);
    this.skyStorm = this.add.image(0, 0, 'sky_storm').setOrigin(0).setDepth(-20).setAlpha(0);
    this.stars = this.add.tileSprite(0, 0, 512, 256, 'stars').setOrigin(0).setDepth(-19);
    this.moon = this.add.image(0, 0, 'moon').setDepth(-18);
    this.sun = this.add.image(0, 0, 'sun').setDepth(-18);
    for (let i = 0; i < 6; i++) {
      const img = this.add.image(0, 0, i % 2 ? 'cloud1' : 'cloud0').setDepth(-17).setAlpha(0.85).setScale(0.8 + (i % 3) * 0.2);
      this.clouds.push({ img, speed: 6 + i * 3, fx: 0.08 + i * 0.02, y: 40 + (i % 3) * 45, x: i * 350 });
    }
    for (let i = 0; i < 3; i++) {
      this.hills.push(this.add.tileSprite(0, 0, 512, 240, `hills${i}`).setOrigin(0, 0).setDepth(-16 + i));
      this.hillFill.push(this.add.rectangle(0, 0, 4, 4, HILL_FILL[i]).setOrigin(0, 0).setDepth(-16 + i));
    }
  }

  private buildTilemaps() {
    const w = this.world;
    const map = this.make.tilemap({ tileWidth: TILE, tileHeight: TILE, width: w.w, height: w.h });
    const tiles = map.addTilesetImage('tiles', 'tiles', TILE, TILE, 0, 0, 0)!;
    const walls = map.addTilesetImage('walls', 'walls', TILE, TILE, 0, 0, 0)!;
    this.bgLayer = map.createBlankLayer('bg', walls)!.setDepth(1);
    this.fgLayer = map.createBlankLayer('fg', tiles)!.setDepth(3);
    for (let y = 0; y < w.h; y++)
      for (let x = 0; x < w.w; x++) {
        const b = w.getBg(x, y);
        if (b) this.bgLayer.putTileAt(b * WALL_COLS + ((x * 7 + y * 13) % WALL_COLS), x, y);
        this.refreshTile(x, y);
      }
    for (let x = 0; x < w.w; x++) this.updateSkyTop(x);
  }

  private maskFor(x: number, y: number, t: number) {
    const info = TILES[t];
    const same = (nx: number, ny: number) => {
      const n = this.world.get(nx, ny);
      if (t === T.TRUNK || t === T.PLATFORM || isStairType(t)) return n === t;
      if (n === t) return true;
      return !!info.merge?.includes(n);
    };
    let m = 0;
    if (!same(x, y - 1)) m |= 1;
    if (!same(x + 1, y)) m |= 2;
    if (!same(x, y + 1)) m |= 4;
    if (!same(x - 1, y)) m |= 8;
    return m;
  }

  private refreshTile(x: number, y: number) {
    if (!this.world.inside(x, y)) return;
    const t = this.world.get(x, y);
    if (t === T.AIR) {
      this.fgLayer.removeTileAt(x, y);
      return;
    }
    const v = (x * 5 + y * 11 + ((x * y) % 7)) % 3;
    this.fgLayer.putTileAt(tileIndex(t, this.maskFor(x, y, t), v), x, y);
  }

  private refreshAround(x: number, y: number) {
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) this.refreshTile(x + dx, y + dy);
  }

  private updateSkyTop(x: number) {
    let y = 0;
    while (y < this.world.h && !this.world.isOpaque(x, y) && this.world.getBg(x, y) === W.NONE) y++;
    this.skyTop[x] = y;
  }

  private buildObjects() {
    const w = this.world;
    for (const def of w.furniture) {
      const sprite = this.add
        .sprite(def.x * TILE, (def.y + def.h) * TILE, def.key, 0)
        .setOrigin(0, 1)
        .setDepth(def.depth ? 2 + def.depth * 0.01 : 2)
        .setFlipX(!!def.flip);
      const obj: FurnitureObj = { def, sprite };
      const sheet = this.art.sheets[def.key];
      if (sheet.frames && sheet.frames > 1 && ['fireplace', 'furnace', 'campfire', 'jukebox', 'clock', 'candle'].includes(def.key)) obj.anim = sheet.frames;
      if (def.interact) {
        sprite.setInteractive({ cursor: 'pointer' });
        sprite.setData('furniture', obj);
      }
      if (def.light) {
        this.addGlow((def.x + (def.light.dx ?? def.w / 2)) * TILE, (def.y + (def.light.dy ?? def.h / 2)) * TILE, def.light.r, def.light.color, 0.3);
        obj.glow = this.glows[this.glows.length - 1];
      }
      this.furniture.push(obj);
    }
    for (const d of w.doors) {
      const s = this.add.sprite(d.x * TILE, d.y * TILE, 'door', 0).setOrigin(0, 0).setDepth(2.5).setInteractive({ cursor: 'pointer' });
      s.setData('door', d);
      if (d.x === HX1) s.setFlipX(true);
      this.doorSprites.push(s);
    }
    for (const t of w.trees) this.spawnCanopy(t);
    for (const [i, v] of w.plants) {
      const x = i % w.w, y = Math.floor(i / w.w);
      this.plantSprites.set(i, this.add.sprite(x * TILE, y * TILE, 'plants', v).setOrigin(0).setDepth(3.6));
    }
    for (const t of w.torches) this.addTorch(t.x, t.y);
    this.crack = this.add.sprite(0, 0, 'crack', 0).setOrigin(0).setDepth(3.9).setVisible(false);
  }

  private spawnCanopy(t: Tree) {
    const x = t.x * TILE + TILE / 2, y = (t.base - t.height) * TILE + 56;
    const key = `canopy${t.variant}_${t.size}`;
    // smaller crowns sit a hair in front, so overlapping trees layer naturally
    const img = this.add.image(x, y, key).setOrigin(0.5, 1).setDepth(3.5 - t.size * 0.002);
    // snow settles on the leaves while it snows (alpha follows snowT)
    const snow = this.add.image(x, y, this.canopySnowKey(key)).setOrigin(0.5, 1).setDepth(img.depth + 0.0005).setAlpha(this.snowT);
    img.setData('snow', snow);
    img.setData('branches', this.spawnBranches(t));
    this.treeCanopies.set(t, img);
  }

  /**
   * Birds sitting in the trees near the plot: one on top of each crown and one on each branch's leaf tuft,
   * then doubled up on the biggest crowns until there are PERCHED of them (with the 3 yard birds, 25+ in all).
   */
  private perchBirds() {
    const PERCHED = 22;
    const spots: [number, number, Tree][] = [];
    const near = [...this.treeCanopies].filter(([t]) => t.x > BX0 - 22 && t.x < BX1 + 22);
    for (const [t, can] of near) {
      spots.push([can.x, can.y - can.displayHeight + 4, t]);
      for (const b of can.getData('branches') as Phaser.GameObjects.Image[]) spots.push([b.x + (b.flipX ? -28 : 28), b.y - 28, t]);
    }
    // more on the crowns' shoulders, biggest crowns first, while short of PERCHED
    const big = near.sort((a, b) => b[0].size - a[0].size);
    for (let i = 0; spots.length < PERCHED && big.length; i++) {
      const [t, can] = big[i % big.length];
      const side = i % 2 ? 1 : -1, w = can.displayWidth;
      spots.push([can.x + side * w * 0.28, can.y - can.displayHeight + w * 0.14, t]);
    }
    for (const [x, y, t] of spots.slice(0, Math.max(PERCHED, spots.length))) this.critters.perch(x, y, t);
  }

  /** 0-2 short leafy branches along a broadleaf tree's trunk, the same for a tree every time (seeded by its x). */
  private spawnBranches(t: Tree) {
    const out: Phaser.GameObjects.Image[] = [];
    if (t.height < 5) return out;
    let seed = (t.x * 2654435761) >>> 0;
    const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32);
    const n = Math.floor(rnd() * 3);
    let side = rnd() < 0.5 ? -1 : 1;
    const used = new Set<number>();
    for (let i = 0; i < n; i++) {
      // between the second block above the ground and two blocks under the crown
      const row = t.base - 2 - Math.floor(rnd() * (t.height - 4));
      if (used.has(row) || used.has(row - 1) || used.has(row + 1)) continue;
      used.add(row);
      const x = side > 0 ? (t.x + 1) * TILE - 10 : t.x * TILE + 10;
      out.push(this.add.image(x, (row + 1) * TILE - 6, 'treebranch').setOrigin(0, 1).setFlipX(side < 0).setDepth(3.45));
      if (side < 0) out[out.length - 1].setOrigin(1, 1);
      side = -side; // alternate sides, as on a real trunk
    }
    return out;
  }

  /** A white cap over every leaf pixel that has open sky directly above it, made once per canopy shape. */
  private canopySnowKey(canopy: string) {
    const key = `${canopy}snow`;
    if (this.textures.exists(key)) return key;
    const src = this.textures.get(canopy).getSourceImage() as HTMLCanvasElement;
    const w = src.width, h = src.height;
    const data = src.getContext('2d')!.getImageData(0, 0, w, h).data;
    const out = document.createElement('canvas');
    out.width = w;
    out.height = h;
    const g = out.getContext('2d')!;
    const solid = (px: number, py: number) => py >= 0 && data[(py * w + px) * 4 + 3] > 0;
    // art pixels are 2x2: walk them, and cap the top 2 art pixels of each exposed run (3 near the middle)
    for (let px = 0; px < w; px += 2) {
      for (let py = 0; py < h; py += 2) {
        if (!solid(px, py) || solid(px, py - 2)) continue;
        const depth = Math.abs(px - w / 2) < w * 0.22 ? 3 : 2;
        for (let k = 0; k < depth && solid(px, py + k * 2); k++) {
          g.fillStyle = k === depth - 1 ? '#c9d9ee' : '#f4f8ff';
          g.fillRect(px, py + k * 2, 2, 2);
        }
      }
    }
    this.textures.addCanvas(key, out);
    return key;
  }

  private addTorch(x: number, y: number) {
    const sprite = this.add.sprite(x * TILE, y * TILE, 'torch', Math.floor(Math.random() * 4)).setOrigin(0).setDepth(3.7);
    const glow = this.addGlow(x * TILE + 16, y * TILE + 11, 5, 0xffa040, 0.3);
    this.torchSprites.push({ x, y, sprite, glow });
  }

  private addGlow(x: number, y: number, radius: number, color: number, alpha: number) {
    const img = this.add
      .image(x, y, 'glow')
      .setDepth(7.5)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setTint(color)
      .setScale((radius * TILE * 2) / 256)
      .setAlpha(alpha);
    this.glows.push({ img, base: alpha, phase: Math.random() * 10 });
    return img;
  }

  private buildPlayer() {
    this.px = STATIONS.home.x * TILE - PW / 2;
    this.py = F0 * TILE - PH;
    this.body_ = this.add.sprite(0, 0, 'player', 0).setOrigin(0.5, 1);
    const arm = this.add.image(0, 0, 'arm').setOrigin(9 / 18, 6 / 50);
    this.heldTool = this.add.image(0, 19, 'tool_pickaxe').setOrigin(12 / 64, 52 / 64).setAngle(135).setVisible(false);
    this.armPivot = this.add.container(0, SHOULDER_Y, [this.heldTool, arm]);
    this.rig = this.add.container(0, 0, [this.body_, this.armPivot]).setDepth(5);
  }

  private buildLighting() {
    this.lightTex = this.textures.createCanvas('lightmap', LW, LH)!;
    this.lightTex.setFilter(Phaser.Textures.FilterMode.LINEAR);
    this.lightData = this.lightTex.context.createImageData(LW, LH);
    this.lightImg = this.add.image(0, 0, 'lightmap').setOrigin(0).setScale(TILE).setDepth(7);
  }

  private buildWeather() {
    for (let i = 0; i < 260; i++) {
      const img = this.add.image(0, 0, 'rain').setDepth(6).setVisible(false);
      this.drops.push({ img, vx: 0, vy: 0, phase: Math.random() * 10 });
    }
  }

  private setupInput() {
    const kb = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = kb.addKeys({
      left: K.LEFT, right: K.RIGHT, up: K.UP, down: K.DOWN, a: K.A, d: K.D, w: K.W, s: K.S, space: K.SPACE, q: K.Q, e: K.E,
    }) as typeof this.keys;
    // Phaser cancels the browser default for these keys page-wide, which would stop W/A/S/D, Space and the
    // arrows from typing in the mailbox form: hand the keyboard back while a text field has focus
    const typing = () => isTyping();
    document.addEventListener('focusin', () => (kb.manager.preventDefault = !typing()));
    document.addEventListener('focusout', () => (kb.manager.preventDefault = true));
    this.keys.q.on('down', () => !typing() && this.equip(null));
    this.keys.e.on('down', () => !typing() && this.useNearby());
    this.input.mouse?.disableContextMenu();

    this.input.on('pointerdown', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (this.modalOpen || p.button !== 0) return;
      this.mouseDown = true;
      const top = over[0];
      const door = top?.getData?.('door') as Door | undefined;
      if (door) return this.useDoor(door);
      const furn = top?.getData?.('furniture') as FurnitureObj | undefined;
      if (furn) return this.useFurniture(furn);
      const wx = p.worldX, wy = p.worldY;
      const tx = Math.floor(wx / TILE), ty = Math.floor(wy / TILE);
      if (this.tool && TILES[this.world.get(tx, ty)].tool && this.inReach(tx, ty)) {
        this.route = null;
        return; // mining happens in update while held
      }
      this.planRoute(wx, this.floorAtPoint(wx, wy));
    });
    this.input.on('pointerup', () => {
      this.mouseDown = false;
      this.mining = null;
      this.crack.setVisible(false);
    });
    const hover = (p: Phaser.Input.Pointer, o: Phaser.GameObjects.GameObject | undefined) => {
      const furn = o?.getData('furniture') as FurnitureObj | undefined;
      let text: string | null = null;
      if (furn?.def.interact) text = this.labelFor(furn.def.interact);
      else if (o?.getData('door')) text = 'Door';
      if (text) bus.emit('hover', { text, x: p.x, y: p.y });
    };
    this.input.on('gameobjectover', (p: Phaser.Input.Pointer, o: Phaser.GameObjects.GameObject) => hover(p, o));
    this.input.on('gameobjectout', () => bus.emit('hover', { text: null, x: 0, y: 0 }));
    this.input.on('pointermove', (p: Phaser.Input.Pointer, over: Phaser.GameObjects.GameObject[]) => {
      if (over.length) hover(p, over[0]);
    });
  }

  private labelFor(i: Interact) {
    if (i.kind === 'sleep') return this.day ? 'Bed — sleep until night' : 'Bed — sleep until morning';
    if (i.kind === 'switch') return `${LIGHT_AREAS[i.area]} lights — turn ${this.roomLights[i.area] ? 'off' : 'on'}`;
    if (i.kind === 'fire') {
      const name = i.fire === 'fireplace' ? 'Fireplace' : 'Campfire';
      return this.fires[i.fire].on ? `${name} — put it out` : `${name} — light it`;
    }
    if (i.kind === 'chest') return projects.find((p) => p.id === i.projectId)?.title ?? 'Project';
    if (i.kind === 'toggle') {
      if (i.toggle === 'daynight') return this.day ? 'Bed — sleep until night' : 'Bed — sleep until morning';
      if (i.toggle === 'music') return sound.on && sound.prefs.music ? 'Jukebox — stop the music' : 'Jukebox — play music';
      if (i.toggle === 'clock') return sound.clockOn ? 'Grandfather clock — stop the ticking' : 'Grandfather clock — hear it tick';
      return 'Weather station — change the weather';
    }
    return i.label;
  }

  private setupBus() {
    bus.on('nav', ({ station }) => this.goToStation(station));
    bus.on('stow', () => this.equip(null));
    bus.on('use', () => this.useNearby());
    bus.on('toggle', ({ toggle }) => this.toggle(toggle));
    bus.on('style', ({ style }) => this.applyStyle(style));
    bus.on('touch', ({ key, down }) => {
      if (key === 'jump') {
        if (down && !this.touch.jumpHeld) this.touch.jump = true;
        this.touch.jumpHeld = down;
      } else this.touch[key] = down;
    });
    bus.on('modal', ({ open }) => {
      this.modalOpen = open;
      this.input.keyboard!.enabled = !open;
      if (open) {
        this.input.keyboard!.resetKeys();
        this.mouseDown = false;
        this.mining = null;
        this.crack.setVisible(false);
      } else {
        for (const f of this.furniture) if (f.def.key.startsWith('chest')) f.sprite.setFrame(0);
        this.clearHighlight();
      }
    });
  }

  /** Redraw the player's sprites in a new outfit (from the wardrobe). */
  private applyStyle(style: Style) {
    const fresh = buildPlayerSheets(style);
    for (const key of ['player', 'arm'] as const) {
      const tex = this.textures.get(key) as Phaser.Textures.CanvasTexture;
      tex.context.clearRect(0, 0, tex.width, tex.height);
      tex.context.drawImage(fresh[key].canvas, 0, 0);
      tex.refresh();
    }
  }

  // ================================================================= environment
  toggle(t: ToggleId) {
    if (t === 'daynight') this.day = !this.day;
    else if (t === 'weather') this.weather = WEATHER_ORDER[(WEATHER_ORDER.indexOf(this.weather) + 1) % WEATHER_ORDER.length];
    else if (t === 'clock') sound.setClockOn(!sound.clockOn);
    else if (t === 'music') {
      // the jukebox plays music: if all sound is off, switching it on starts the music
      if (!sound.on) {
        sound.setPref('music', true);
        sound.setOn(true);
      } else sound.setPref('music', !sound.prefs.music);
    } else sound.setOn(!sound.on);
    sound.sfx('click');
    this.syncEnvObjects();
    const names = ['Clear skies', 'Rain', 'Thunderstorm', 'Snow', 'Windy'];
    bus.emit('toast', {
      text:
        t === 'daynight' ? (this.day ? 'Good morning!' : 'Good night!')
        : t === 'weather' ? names[this.weather]
        : t === 'clock' ? (!sound.clockOn ? 'Clock ticking off' : sound.on ? 'Clock ticking on — walk closer to hear it' : 'Clock ticking on — turn Sound on (speaker button) to hear it')
        : t === 'music' ? (sound.on && sound.prefs.music ? 'Jukebox — music on' : 'Jukebox — music off')
        : sound.on ? 'Sound on' : 'Sound off',
    });
    this.emitEnv();
  }

  private emitEnv() {
    bus.emit('env', { day: this.day, weather: this.weather, sound: sound.on, music: sound.prefs.music, clock: sound.clockOn });
  }

  private syncEnvObjects() {
    for (const f of this.furniture) {
      if (f.def.key === 'weather') f.sprite.setFrame(this.weather);
      if (f.def.key === 'jukebox' && !sound.on) f.sprite.setFrame(0);
    }
    const tex = this.weather === 3 ? 'snow' : 'rain';
    for (const d of this.drops) d.img.setTexture(tex).setVisible(false);
  }

  private lerpColor(a: number, b: number, t: number) {
    const ca = Phaser.Display.Color.IntegerToColor(a), cb = Phaser.Display.Color.IntegerToColor(b);
    return Phaser.Display.Color.GetColor(ca.red + (cb.red - ca.red) * t, ca.green + (cb.green - ca.green) * t, ca.blue + (cb.blue - ca.blue) * t);
  }

  private updateEnv(dt: number) {
    const k = Math.min(1, dt * 1.2);
    this.dayT += ((this.day ? 1 : 0) - this.dayT) * k;
    const wantStorm = this.weather === 1 ? 0.55 : this.weather === 2 ? 1 : this.weather === 3 ? 0.35 : 0;
    this.stormT += (wantStorm - this.stormT) * k;
    this.windT += (WIND[this.weather] - this.windT) * Math.min(1, dt * 0.6);
    this.blowLeaves(dt);
    const dT = this.dayT, sT = this.stormT;

    this.skyDay.setAlpha(dT);
    this.skyStorm.setAlpha(sT * (0.5 + 0.4 * dT));
    this.stars.setAlpha((1 - dT) * (1 - sT));
    this.moon.setAlpha((1 - dT) * (1 - sT * 0.8));
    this.sun.setAlpha(dT * (1 - sT * 0.9));
    const hillTint = this.lerpColor(this.lerpColor(0x4a4c80, 0xffffff, dT), 0x8a93a8, sT * 0.7);
    for (const h of this.hills) h.setTint(hillTint);
    // rectangles can't be tinted: multiply the fill colour by the tint by hand
    this.hillFill.forEach((r, i) => {
      const a = Phaser.Display.Color.IntegerToColor(HILL_FILL[i]), b = Phaser.Display.Color.IntegerToColor(hillTint);
      r.setFillStyle(Phaser.Display.Color.GetColor((a.red * b.red) / 255, (a.green * b.green) / 255, (a.blue * b.blue) / 255));
    });
    const cloudTint = this.lerpColor(this.lerpColor(0x5a5880, 0xffffff, dT), 0x7a8090, sT);
    for (const c of this.clouds) c.img.setTint(cloudTint).setAlpha(0.7 + sT * 0.3);

    // precipitation
    const want = this.weather === 0 || this.weather === 4 ? 0 : this.weather === 2 ? 260 : this.weather === 3 ? 140 : 170;
    const { vw, vh } = this.viewSize();
    const l = this.camL, t = this.camT;
    this.drops.forEach((d, i) => {
      if (i >= want) {
        d.img.setVisible(false);
        return;
      }
      if (!d.img.visible) this.respawnDrop(d, l, t, vw, vh, true);
      if (this.weather === 3) {
        d.phase += dt;
        d.img.x += (Math.sin(d.phase * 2) * 20 - 15) * dt;
      } else d.img.x += d.vx * dt;
      d.img.y += d.vy * dt;
      const tx = Math.floor(d.img.x / TILE), ty = Math.floor(d.img.y / TILE);
      const blocked = tx >= 0 && tx < this.world.w && ty >= (this.skyTop[tx] ?? 0);
      if (blocked && this.weather !== 3 && Math.random() < 0.3) this.splash(d.img.x, ty * TILE);
      if (blocked || d.img.y > t + vh + 40 || d.img.x < l - 200 || d.img.x > l + vw + 200) this.respawnDrop(d, l, t, vw, vh, false);
    });

    // snow builds up over ~40s while it snows and melts over ~20s after
    this.snowT = Phaser.Math.Clamp(this.snowT + (this.weather === 3 ? dt / 40 : -dt / 20), 0, 1);
    this.snowRedraw -= dt;
    if (this.snowRedraw <= 0) {
      this.snowRedraw = 0.3;
      this.drawSnow();
    }

    if (this.weather === 2) {
      this.nextBolt -= dt;
      if (this.nextBolt <= 0) {
        this.nextBolt = 4 + Math.random() * 6;
        this.cameras.main.flash(180, 220, 225, 255);
        this.time.delayedCall(300 + Math.random() * 700, () => sound.thunder({ open: { level: 1, cutoff: 6000, pan: 0 }, roof: { level: 0.6, cutoff: 500, pan: 0 }, deep: { level: 0.3, cutoff: 250, pan: 0 } }[this.shelter()]));
      }
    }
  }

  /** A white cap on every block open to the sky (ground and roof); anything under a roof stays clean. */
  private drawSnow() {
    const g = this.snowGfx;
    g.clear();
    for (const c of this.treeCanopies.values()) (c.getData('snow') as Phaser.GameObjects.Image).setAlpha(this.snowT);
    const h = Math.round(this.snowT * 5) * 2;
    if (h === 0) return;
    const { vw } = this.viewSize();
    const x0 = Math.max(0, Math.floor(this.camL / TILE) - 1), x1 = Math.min(this.world.w - 1, Math.ceil((this.camL + vw) / TILE) + 1);
    for (let x = x0; x <= x1; x++) {
      const y = this.skyTop[x];
      if (y === undefined || !this.world.isOpaque(x, y)) continue;
      const hh = h + (h > 4 && (x * 7) % 3 === 0 ? 2 : 0);
      g.fillStyle(0xf4f8ff, 1).fillRect(x * TILE, y * TILE, TILE, hh);
      g.fillStyle(0xc8d8ee, 1).fillRect(x * TILE, y * TILE + hh - 2, TILE, 2);
    }
  }

  /** Wind: canopies sway by one art pixel and, when it blows hard, leaves tear off and fly downwind. */
  private blowLeaves(dt: number) {
    for (const [t, c] of this.treeCanopies) {
      const sway = Math.round(Math.sin(this.time_ * 2.2 + t.x * 0.7) * this.windT * 1.4) * 2;
      const x = t.x * TILE + TILE / 2 + sway;
      c.x = x;
      (c.getData('snow') as Phaser.GameObjects.Image).x = x;
      const onScreen = x > this.camL - 200 && x < this.camL + this.viewSize().vw + 200;
      if (onScreen && this.windT > 0.5 && Math.random() < dt * this.windT * 1.6) {
        const o = this.add.rectangle(x + (Math.random() - 0.5) * 120, c.y - 40 - Math.random() * 100, 4, 2, Math.random() < 0.5 ? 0x3f8a33 : 0x8ab83f).setDepth(5.5);
        this.particles.push({ o, vx: 120 + Math.random() * 120, vy: 10 + Math.random() * 30, life: 3 + Math.random() * 2, grav: 12 });
      }
    }
  }

  private respawnDrop(d: Drop, l: number, t: number, vw: number, vh: number, anywhere: boolean) {
    const snow = this.weather === 3;
    d.vx = snow ? 0 : this.weather === 2 ? -190 : -80;
    d.vy = snow ? 45 + Math.random() * 35 : this.weather === 2 ? 950 : 750;
    d.img.setVisible(true).setAlpha(snow ? 0.9 : 0.55).setAngle(snow ? 0 : Math.atan2(-d.vx, d.vy) * (180 / Math.PI));
    d.img.setPosition(l - 100 + Math.random() * (vw + 300), anywhere ? t + Math.random() * vh : t - 20 - Math.random() * 100);
  }

  private splash(x: number, y: number) {
    const o = this.add.rectangle(x, y - 1, 2, 2, 0xbfe0ff).setDepth(6).setAlpha(0.8);
    this.particles.push({ o, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 40, life: 0.25, grav: 600 });
  }

  private ambient() {
    return (0.6 + 0.4 * this.dayT) * (1 - this.stormT * 0.35);
  }

  // ================================================================= camera
  private applyZoom() {
    const w = this.scale.width, h = this.scale.height;
    // Terraria-like field of view: about 24 blocks tall, character small on screen
    let z = h / (TILE * 24);
    z = Math.max(0.5, Math.round(z * 4) / 4);
    if (w / (z * TILE) < 26) z = Math.max(0.5, Math.floor((w / (26 * TILE)) * 4) / 4);
    this.zoomLevel = z;
    const cam = this.cameras.main;
    cam.setZoom(z);
    cam.setRoundPixels(true);
    this.snapCamera();
  }

  private viewSize() {
    const cam = this.cameras.main;
    return { vw: cam.width / this.zoomLevel, vh: cam.height / this.zoomLevel };
  }

  private targetCam() {
    const { vw, vh } = this.viewSize();
    const cx = this.px + PW / 2, cy = this.py + PH / 2 - 20;
    const maxT = this.world.h * TILE - vh;
    // keep the camera near the plot; a few blocks of scenery show past each fence
    const minL = (BX0 - 6) * TILE, maxL = (BX1 + 7) * TILE - vw;
    return {
      l: maxL < minL ? (minL + maxL) / 2 : Phaser.Math.Clamp(cx - vw / 2, minL, maxL),
      t: Phaser.Math.Clamp(cy - vh / 2, 0, Math.max(0, maxT)),
    };
  }

  private snapCamera() {
    if (!this.rig) return;
    const { l, t } = this.targetCam();
    this.camL = l;
    this.camT = t;
    this.applyCamera();
  }

  private applyCamera() {
    const cam = this.cameras.main;
    const { vw, vh } = this.viewSize();
    const z = this.zoomLevel;
    const l = Math.round(this.camL * z) / z, t = Math.round(this.camT * z) / z;
    cam.scrollX = l - (cam.width - vw) / 2;
    cam.scrollY = t - (cam.height - vh) / 2;

    for (const s of [this.skyNight, this.skyDay, this.skyStorm]) s.setPosition(l - 2, t - 2).setDisplaySize(vw + 4, vh + 4);
    this.stars.setPosition(l, t).setSize(vw + 2, vh + 2);
    this.stars.tilePositionX = l * 0.02;
    this.stars.tilePositionY = t * 0.02;
    const horizon = S * TILE;
    const skyY = t + 65 - (t - horizon + vh) * 0.03;
    this.moon.setPosition(l + vw * 0.8 - l * 0.01, skyY);
    this.sun.setPosition(l + vw * 0.76 - l * 0.01, skyY + 5);
    const factors = [0.1, 0.22, 0.38];
    this.hills.forEach((hill, i) => {
      const f = factors[i];
      hill.setPosition(l, horizon - 215 + i * 35 + (t + vh / 2 - horizon) * (1 - f) * 0.25);
      const texH = hill.texture.getSourceImage().height;
      hill.setSize(vw + 2, texH);
      hill.tilePositionX = l * f;
      // fill from the image's bottom row to below the view
      this.hillFill[i].setPosition(l, hill.y + texH - 1).setSize(vw + 2, Math.max(0, t + vh - hill.y - texH + 4));
    });
    for (const c of this.clouds) {
      const span = vw + 300;
      const x = (((c.x - l * c.fx) % span) + span) % span;
      c.img.setPosition(l + x - 150, t + c.y);
    }
  }

  // ================================================================= update
  update(_time: number, deltaMs: number) {
    const dt = Math.min(0.033, deltaMs / 1000);
    this.time_ += dt;
    this.updatePlayer(dt);
    this.touch.jump = false;
    this.updateMining(dt);
    this.updateDoors();
    this.updateRig(dt);

    const { l, t } = this.targetCam();
    const k = Math.min(1, dt * 9);
    this.camL += (l - this.camL) * k;
    this.camT += (t - this.camT) * k;
    if (Math.abs(l - this.camL) < 0.2) this.camL = l;
    if (Math.abs(t - this.camT) < 0.2) this.camT = t;
    for (const c of this.clouds) c.x += c.speed * dt * (1 + this.stormT * 2 + this.windT * 3);
    this.applyCamera();

    this.updateEnv(dt);
    this.updateFires(dt);
    this.chimneySmoke(dt);
    this.critters.update(dt, this.px + PW / 2, this.py + PH, this.time_, !this.day);
    this.updateSoundscape(dt);
    this.animate();
    this.updateNearby();
    this.updateParticles(dt);
    this.lightTimer -= dt;
    if (this.lightTimer <= 0) {
      this.lightTimer = 0.06;
      this.computeLight();
    }
  }

  /** The grandfather clock ticks louder the closer the player stands (walls and floors muffle it). */
  /**
   * How the player hears a sound at (sx, sy): fades with distance, and every solid block or closed door on the
   * straight line between them halves the volume and muffles it (lower low-pass), so the clock heard from the
   * yard is faint and dull while the same clock beside you is crisp.
   */
  private hear(sx: number, sy: number, range: number): Hearing {
    const cx = this.px + PW / 2, cy = this.py + PH / 2;
    const dx = sx - cx, dy = sy - cy, d = Math.hypot(dx, dy) / TILE;
    let level = Math.max(0, 1 - d / range);
    level *= level;
    let walls = 0, last = -1;
    const n = Math.ceil(d * 2);
    for (let i = 1; i < n && walls < 4; i++) {
      const tx = Math.floor((cx + (dx * i) / n) / TILE), ty = Math.floor((cy + (dy * i) / n) / TILE);
      const key = ty * this.world.w + tx;
      if (key !== last && this.world.isSolid(tx, ty)) walls++;
      last = key;
    }
    return { level: level * 0.5 ** walls, cutoff: Math.max(250, 8000 * 0.3 ** walls), pan: Phaser.Math.Clamp(dx / (8 * TILE), -1, 1) * 0.8 };
  }

  /** Under open sky, under a roof, or deep underground — decides how rain and thunder reach the player. */
  private shelter(): 'open' | 'roof' | 'deep' {
    const col = Math.floor((this.px + PW / 2) / TILE), row = Math.floor(this.py / TILE);
    if (row < (this.skyTop[col] ?? 0)) return 'open';
    return row - (this.world.surface[col] ?? row) > 3 ? 'deep' : 'roof';
  }

  private updateSoundscape(dt: number) {
    this.soundT -= dt;
    if (this.soundT > 0) return;
    this.soundT = 0.1;
    for (const f of this.furniture) {
      const k = f.def.key;
      if (k !== 'clock' && k !== 'fireplace' && k !== 'campfire') continue;
      const d = f.def;
      const h = this.hear((d.x + d.w / 2) * TILE, (d.y + d.h / 2) * TILE, k === 'campfire' ? 18 : k === 'clock' ? 16 : 14);
      if (k !== 'clock') h.level *= this.fires[k].on ? this.fires[k].k : 0;
      sound.place(k, h);
    }
    // light rain is noticeably softer than a thunderstorm (which also plays heavier: see sound.setRain)
    const rain = this.weather === 1 ? 0.45 : this.weather === 2 ? 1 : 0;
    const where = this.shelter();
    sound.setRain(rain * { open: 1, roof: 0.45, deep: 0.12 }[where], { open: 1400, roof: 450, deep: 300 }[where], this.weather === 2);
    sound.setWind(this.windT * { open: 1, roof: 0.35, deep: 0.08 }[where], { open: 1800, roof: 500, deep: 250 }[where]);
    for (const c of this.critters.calls.splice(0)) sound.call(c.kind, this.hear(c.x, c.y - 8, 18));
  }


  private animate() {
    const frame = Math.floor(this.time_ * 8);
    for (const f of this.furniture) {
      if (!f.anim) continue;
      if (f.def.key === 'clock') {
        // pendulum: one swing per second, in step with the tick-tock
        const sw = Math.sin(this.time_ * Math.PI);
        f.sprite.setFrame(Math.round((sw + 1) * 2));
      } else if (f.def.key === 'jukebox') {
        if (sound.on) f.sprite.setFrame(Math.floor(this.time_ * 4) % f.anim);
      } else if (f.def.key === 'fireplace' || f.def.key === 'campfire') {
        const fire = this.fires[f.def.key];
        f.sprite.setFrame(!fire.on ? 4 : fire.k < 1 ? 5 + Math.min(2, Math.floor(fire.k * 3)) : frame % 4);
      } else f.sprite.setFrame(frame % f.anim);
    }
    for (const t of this.torchSprites) t.sprite.setFrame((frame + t.x) % 4);
    for (const g of this.glows) g.img.setAlpha(g.base * (0.88 + 0.12 * Math.sin(this.time_ * 9 + g.phase) * Math.sin(this.time_ * 3.3 + g.phase)));
    if (this.highlight) {
      const h = this.highlight;
      const s = h.targets[0].sprite;
      h.arrow.setPosition(s.x + s.displayWidth / 2, s.y - s.displayHeight - 8 + Math.sin(this.time_ * 6) * 4);
      const a = 0.5 + 0.5 * Math.sin(this.time_ * 7);
      for (const f of h.targets) f.sprite.setTint(Phaser.Display.Color.GetColor(255, 235 + 20 * a, 180 + 75 * a));
      if (this.time_ > h.until && !this.modalOpen) this.clearHighlight();
    }
  }

  // ================================================================= player physics
  private readInput() {
    const k = this.keys, tc = this.touch;
    if (this.modalOpen) return { dir: 0, up: false, down: false, jump: false, jumpHeld: false };
    const left = k.left.isDown || k.a.isDown || tc.left;
    const right = k.right.isDown || k.d.isDown || tc.right;
    const jump =
      Phaser.Input.Keyboard.JustDown(k.space) || Phaser.Input.Keyboard.JustDown(k.up) || Phaser.Input.Keyboard.JustDown(k.w) || tc.jump;
    return {
      dir: (right ? 1 : 0) - (left ? 1 : 0),
      up: k.up.isDown || k.w.isDown || tc.jumpHeld,
      down: k.down.isDown || k.s.isDown || tc.down,
      jump,
      jumpHeld: k.space.isDown || k.up.isDown || k.w.isDown || tc.jumpHeld,
    };
  }

  private updatePlayer(dt: number) {
    const inp = this.readInput();
    if (this.sleepBed) {
      this.vx = this.vy = 0;
      return;
    }
    if (this.sitting) {
      // any movement key gets up again
      if (inp.dir !== 0 || inp.jump || inp.down || this.route) this.standUp();
      else {
        this.vx = this.vy = 0;
        return;
      }
    }
    let dir = inp.dir;
    let jump = inp.jump;
    if ((dir !== 0 || jump || inp.down) && this.route) this.route = null;
    // Terraria-style stairs: walking into them takes you up, holding down walks past or drops through
    this.stairsOn = !inp.down;

    let speed = WALK;
    if (this.route) {
      const r = this.route;
      const step = r.steps[0];
      speed = AUTO_WALK;
      if (!step) {
        this.route = null;
        r.onArrive?.();
      } else if (step.kind === 'drop') {
        this.stairsOn = true;
        dir = 0;
        if (!step.started) {
          step.started = true;
          this.dropTimer = 0.25;
          this.onGround = false;
        } else if (this.onGround && this.dropTimer <= 0) r.steps.shift();
      } else {
        this.stairsOn = step.stairs;
        const cx = this.px + PW / 2;
        const dx = step.x - cx;
        if (Math.abs(dx) < 6) {
          r.steps.shift();
          this.vx = 0;
        } else {
          dir = Math.sign(dx);
          if (Math.abs(cx - r.lastX) < 0.5 && this.onGround) r.stuck += dt;
          else r.stuck = Math.max(0, r.stuck - dt);
          if (r.stuck > 0.15) jump = true;
          if (r.stuck > 2.5) {
            this.route = null;
            this.recallThen(() => r.station && this.goToStation(r.station));
            return;
          }
          r.lastX = cx;
        }
      }
    }

    this.coyote = this.onGround ? COYOTE : this.coyote - dt;
    this.jumpBuffer = jump ? BUFFER : this.jumpBuffer - dt;
    this.dropTimer -= dt;

    const target = dir * speed;
    const acc = this.onGround ? ACC_GROUND : ACC_AIR;
    if (dir !== 0) {
      const st = acc * dt;
      if (Math.abs(target - this.vx) <= st) this.vx = target;
      else this.vx += Math.sign(target - this.vx) * st;
      this.facing = dir > 0 ? 1 : -1;
    } else {
      const dec = acc * dt * 1.4;
      this.vx = Math.abs(this.vx) <= dec ? 0 : this.vx - Math.sign(this.vx) * dec;
    }

    // down while standing still drops through a platform or off the stairs; down while walking just walks past the stairs
    if (inp.down && inp.dir === 0 && this.onGround && (this.onStair || this.standingOnPlatform())) this.dropTimer = 0.25;

    if (this.jumpBuffer > 0 && this.coyote > 0) {
      this.vy = -JUMP_V;
      this.jumpBuffer = 0;
      this.coyote = 0;
      this.onGround = false;
      this.onStair = false;
      sound.sfx('jump');
    }
    if (!inp.jumpHeld && !this.route && this.vy < -JUMP_V * 0.45) this.vy = -JUMP_V * 0.45;

    this.vy = Math.min(MAX_FALL, this.vy + GRAV * dt);
    this.prevCx = this.px + PW / 2;
    this.moveX(this.vx * dt);
    const wasAir = !this.onGround;
    const fallV = this.vy;
    this.moveY(this.vy * dt);
    if (wasAir && this.onGround && fallV > 520) this.dust(this.px + PW / 2, this.py + PH, 6);
    if (this.onGround && Math.abs(this.vx) > 2) this.walkAnim += Math.abs(this.vx) * dt * 0.064;
    // footsteps: two per walk cycle, sounding like whatever is underfoot
    const stepIdx = Math.floor(this.walkAnim / 3);
    if (stepIdx !== this.lastStep) {
      this.lastStep = stepIdx;
      if (this.onGround && Math.abs(this.vx) > 10) sound.sfx(this.footstepSound());
    }
  }

  private standingOnPlatform() {
    const ty = Math.floor((this.py + PH + 0.5) / TILE);
    const x0 = Math.floor(this.px / TILE), x1 = Math.floor((this.px + PW - 0.01) / TILE);
    let plat = false;
    for (let x = x0; x <= x1; x++) {
      if (this.world.isSolid(x, ty)) return false;
      if (this.world.isPlatform(x, ty)) plat = true;
    }
    return plat;
  }

  private collides(px: number, py: number) {
    const x0 = Math.floor(px / TILE), x1 = Math.floor((px + PW - 0.01) / TILE);
    const y0 = Math.floor(py / TILE), y1 = Math.floor((py + PH - 0.01) / TILE);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (this.world.isSolid(x, y)) return { x, y };
    return null;
  }

  private moveX(dx: number) {
    if (dx === 0) return;
    // the plot is fenced: you can step outside the house, but not wander off
    const lo = BX0 * TILE, hi = (BX1 + 1) * TILE - PW;
    const nx = Phaser.Math.Clamp(this.px + dx, lo, hi);
    if (nx !== this.px + dx && this.time_ > this.fenceToastAt) {
      this.fenceToastAt = this.time_ + 6;
      bus.emit('toast', { text: "That's the fence — the house is back this way." });
    }
    const hit = this.collides(nx, this.py);
    if (!hit) {
      this.px = nx;
      return;
    }
    const door = this.world.doors.find((d) => !d.open && d.x === hit.x && hit.y >= d.y && hit.y < d.y + 3);
    if (door) {
      this.setDoor(door, true);
      if (!this.collides(nx, this.py)) {
        this.px = nx;
        return;
      }
    }
    if (this.onGround) {
      const feet = this.py + PH;
      const rise = feet - hit.y * TILE;
      if (rise > 0 && rise <= TILE && !this.collides(nx, this.py - rise - 0.01)) {
        this.py -= rise + 0.01;
        this.px = nx;
        return;
      }
    }
    if (dx > 0) this.px = hit.x * TILE - PW - 0.001;
    else this.px = (hit.x + 1) * TILE + 0.001;
    this.vx = 0;
  }

  /**
   * Height of the stair surface under the player's centre, or null. A stair is taken when the feet
   * come onto its slope from above (walking into the bottom step, or landing on it), and followed
   * downhill while the player is already on it.
   */
  private stairSurface(prevCx: number, cx: number, prevFeet: number, feet: number, sticky: boolean): number | null {
    const tx = Math.floor(cx / TILE);
    const ty0 = Math.floor(feet / TILE) - 1;
    let best: number | null = null;
    for (let ty = ty0; ty <= ty0 + 2; ty++) {
      const t = this.world.get(tx, ty);
      if (!isStairType(t)) continue;
      const line = (x: number) => (t === T.STAIR_R ? ty * TILE + TILE - (x - tx * TILE) : ty * TILE + (x - tx * TILE));
      const sNew = Phaser.Math.Clamp(line(cx), ty * TILE, ty * TILE + TILE);
      const sPrev = line(prevCx);
      const land = prevFeet <= sPrev + 1 && feet >= sNew - 0.01 && feet - sNew <= TILE * 0.75;
      const stick = sticky && sNew >= feet - 1 && sNew - feet <= TILE * 0.6;
      if ((land || stick) && (best === null || sNew < best)) best = sNew;
    }
    return best;
  }

  private moveY(dy: number) {
    const prevBottom = this.py + PH;
    const ny = this.py + dy;
    const wasStair = this.onStair;
    this.onGround = false;
    this.onStair = false;
    const hit = this.collides(this.px, ny);
    if (hit && dy < 0) {
      this.py = (hit.y + 1) * TILE + 0.001;
      this.vy = 0;
      return;
    }
    if (hit) {
      this.py = hit.y * TILE - PH - 0.001;
      this.vy = 0;
      this.onGround = true;
    } else {
      this.py = ny;
      if (dy >= 0 && this.dropTimer <= 0) {
        const newBottom = ny + PH;
        const row = Math.floor(newBottom / TILE);
        if (prevBottom <= row * TILE + 0.5 && newBottom >= row * TILE) {
          const x0 = Math.floor(this.px / TILE), x1 = Math.floor((this.px + PW - 0.01) / TILE);
          for (let x = x0; x <= x1; x++)
            if (this.world.isPlatform(x, row)) {
              this.py = row * TILE - PH - 0.001;
              this.vy = 0;
              this.onGround = true;
              break;
            }
        }
        if (!this.onGround) {
          if (this.collides(this.px, this.py + 0.5)) this.onGround = true;
          else if (this.standingOnPlatform() && Math.abs((this.py + PH) % TILE) < 1) this.onGround = true;
        }
      }
    }
    if (this.stairsOn && this.vy >= 0) {
      const feet = this.py + PH;
      const s = this.stairSurface(this.prevCx, this.px + PW / 2, prevBottom, feet, wasStair && dy >= 0);
      if (s !== null && (!this.onGround || s < feet - 0.01) && !this.collides(this.px, s - PH - 0.002)) {
        this.py = s - PH - 0.001;
        this.vy = 0;
        this.onGround = true;
        this.onStair = true;
      }
    }
  }

  private updateRig(dt: number) {
    if (this.sleepBed) {
      // lying on the mattress, head on the pillow, looking up
      const d = this.sleepBed.def;
      this.rig.setPosition(Math.round(d.x * TILE + 83), Math.round((d.y + d.h) * TILE - 28));
      this.rig.scaleX = 1;
      this.rig.setAngle(-90);
      this.body_.setFrame(PLAYER_FRAMES.idle);
      this.armPivot.setPosition(0, SHOULDER_Y).setAngle(0);
      this.heldTool.setVisible(false);
      this.blanket.setPosition(d.x * TILE, (d.y + d.h) * TILE).setVisible(true);
      return;
    }
    this.blanket.setVisible(false);
    this.rig.setAngle(0);
    this.rig.setPosition(Math.round(this.px + PW / 2), Math.round(this.py + PH));
    this.rig.scaleX = this.facing;
    let frame = PLAYER_FRAMES.idle;
    if (this.sitting) frame = PLAYER_FRAMES.sit;
    else if (!this.onGround) frame = PLAYER_FRAMES.jump;
    else if (Math.abs(this.vx) > 10) frame = PLAYER_FRAMES.walk[Math.floor(this.walkAnim) % 6];
    this.body_.setFrame(frame);

    let angle = 0;
    const ph = (Math.floor(this.walkAnim) % 6) / 6;
    if (this.swinging) {
      this.swingT += dt;
      const period = 0.28 / (this.tool ? TOOLS[this.tool].speed : 1) + 0.06;
      angle = -210 + ((this.swingT % period) / period) * 200;
    } else if (this.tool) {
      angle = this.onGround ? -40 + Math.sin(ph * Math.PI * 2) * 6 : -70;
    } else if (!this.onGround) {
      angle = -140;
    } else if (this.sitting) {
      angle = -48; // hand resting on the lap
    } else if (Math.abs(this.vx) > 10) {
      angle = -Math.sin(ph * Math.PI * 2) * 28;
    }
    // the sitting frame draws the body lower and further back, so the shoulder moves with it
    if (this.sitting) this.armPivot.setPosition(-SIT.back, SHOULDER_Y + SIT.down);
    else this.armPivot.setPosition(0, SHOULDER_Y);
    this.armPivot.setAngle(angle);
    this.heldTool.setVisible(!!this.tool);
  }

  // ================================================================= mining
  private inReach(tx: number, ty: number) {
    const cx = this.px + PW / 2, cy = this.py + PH / 2;
    return Math.hypot(tx * TILE + TILE / 2 - cx, ty * TILE + TILE / 2 - cy) <= REACH;
  }

  private canMine(tx: number, ty: number, toast: boolean) {
    if (!this.tool) return false;
    const t = this.world.get(tx, ty);
    const info = TILES[t];
    const tool = TOOLS[this.tool];
    if (!info.tool || !this.world.inside(tx, ty)) return false;
    if (info.tool !== tool.kind) {
      if (toast) bus.emit('toast', { text: info.tool === 'axe' ? 'Trees need an axe.' : 'You need a pickaxe for that.' });
      return false;
    }
    if (info.tier > tool.power) {
      if (toast) bus.emit('toast', { text: `${info.name} is too hard — grab the Gold Pickaxe.` });
      return false;
    }
    if (t !== T.TRUNK && this.world.isProtected(tx, ty)) return false;
    if (this.world.trees.some((tr) => tr.alive && tr.x === tx && tr.base === ty)) {
      if (toast) bus.emit('toast', { text: 'Chop the tree down first.' });
      return false;
    }
    return true;
  }

  private updateMining(dt: number) {
    this.swinging = false;
    if (!this.mouseDown || !this.tool || this.modalOpen || this.route) return;
    const p = this.input.activePointer;
    const wp = this.cameras.main.getWorldPoint(p.x, p.y);
    const tx = Math.floor(wp.x / TILE), ty = Math.floor(wp.y / TILE);
    this.swinging = true;
    this.facing = wp.x >= this.px + PW / 2 ? 1 : -1;
    if (!this.inReach(tx, ty) || !TILES[this.world.get(tx, ty)].tool) {
      this.mining = null;
      this.crack.setVisible(false);
      return;
    }
    if (!this.mining || this.mining.x !== tx || this.mining.y !== ty) {
      if (!this.canMine(tx, ty, true)) {
        this.mining = null;
        this.crack.setVisible(false);
        this.mouseDown = false;
        return;
      }
      this.mining = { x: tx, y: ty, t: 0 };
    }
    const info = TILES[this.world.get(tx, ty)];
    const total = info.hardness / TOOLS[this.tool].speed;
    const before = this.mining.t;
    this.mining.t += dt;
    if (Math.floor(before / 0.2) !== Math.floor(this.mining.t / 0.2)) {
      this.burst(tx, ty, info.colors, 2);
      sound.sfx('mine');
    }
    const prog = this.mining.t / total;
    this.crack.setVisible(true).setPosition(tx * TILE, ty * TILE).setFrame(Math.min(3, Math.floor(prog * 4)));
    if (prog >= 1) {
      this.breakTile(tx, ty);
      this.mining = null;
      this.crack.setVisible(false);
    }
  }

  private breakTile(tx: number, ty: number) {
    const w = this.world;
    const t = w.get(tx, ty);
    const info = TILES[t];
    sound.sfx('break');
    if (t === T.TRUNK) {
      const tree = w.trees.find((tr) => tr.x === tx && ty < tr.base && ty >= tr.base - tr.height);
      let y = ty;
      let count = 0;
      while (w.get(tx, y) === T.TRUNK) {
        w.set(tx, y, T.AIR);
        this.refreshAround(tx, y);
        this.burst(tx, y, info.colors, 4);
        y--;
        count++;
      }
      if (tree) {
        tree.alive = false;
        const can = this.treeCanopies.get(tree);
        if (can) {
          const snow = can.getData('snow') as Phaser.GameObjects.Image;
          const branches = can.getData('branches') as Phaser.GameObjects.Image[];
          this.tweens.add({ targets: [can, snow, ...branches], alpha: 0, y: '+=20', angle: this.facing * 12, duration: 450, onComplete: () => [can, snow, ...branches].forEach((o) => o.destroy()) });
          this.treeCanopies.delete(tree);
          for (let i = 0; i < 18; i++) this.leaf(can.x + (Math.random() - 0.5) * 80, can.y - Math.random() * 100);
        }
        this.critters.unperch(tree);
        this.time.delayedCall(40000, () => this.regrow(tree));
      }
      this.pickup('wood', 'Wood', count);
      return;
    }
    w.set(tx, ty, T.AIR);
    this.refreshAround(tx, ty);
    this.updateSkyTop(tx);
    this.burst(tx, ty, info.colors, 10);
    const above = w.idx(tx, ty - 1);
    const plant = this.plantSprites.get(above);
    if (plant) {
      plant.destroy();
      this.plantSprites.delete(above);
      w.plants.delete(above);
    }
    this.torchSprites = this.torchSprites.filter((tr) => {
      if (tr.x === tx && tr.y === ty - 1) {
        tr.sprite.destroy();
        tr.glow.destroy();
        this.glows = this.glows.filter((g) => g.img !== tr.glow);
        w.torches = w.torches.filter((wt) => !(wt.x === tx && wt.y === ty - 1));
        return false;
      }
      return true;
    });
    const item = { [T.DIRT]: 'dirt', [T.GRASS]: 'dirt', [T.STONE]: 'stone', [T.COPPER]: 'copper', [T.IRON]: 'iron', [T.GOLD]: 'gold', [T.CRYSTAL]: 'crystal' }[t];
    if (item) this.pickup(item, info.name, 1);
  }

  private regrow(tree: Tree) {
    const w = this.world;
    if (tree.alive || w.get(tree.x, tree.base) === T.AIR) return;
    const pxL = tree.x * TILE, pxR = pxL + TILE;
    if (this.px + PW > pxL && this.px < pxR) {
      this.time.delayedCall(5000, () => this.regrow(tree));
      return;
    }
    for (let i = 1; i <= tree.height; i++) if (w.get(tree.x, tree.base - i) === T.AIR) w.set(tree.x, tree.base - i, T.TRUNK);
    for (let i = 0; i <= tree.height + 1; i++) this.refreshAround(tree.x, tree.base - i);
    tree.alive = true;
    this.spawnCanopy(tree);
    const c = this.treeCanopies.get(tree)!;
    const snow = c.getData('snow') as Phaser.GameObjects.Image;
    c.setScale(0.2);
    snow.setScale(0.2);
    this.tweens.add({ targets: [c, snow], scale: 1, duration: 600, ease: 'Back.Out' });
  }

  private pickup(item: string, label: string, count: number) {
    sound.sfx('pickup');
    for (let i = 0; i < count; i++) bus.emit('pickup', { item, label, icon: `item_${item}` });
  }

  // ================================================================= particles
  private burst(tx: number, ty: number, colors: string[], n: number) {
    for (let i = 0; i < n; i++) {
      const c = Phaser.Display.Color.HexStringToColor(colors[i % colors.length] ?? '#ffffff').color;
      const o = this.add.rectangle(tx * TILE + 8 + Math.random() * 16, ty * TILE + 8 + Math.random() * 16, 3, 3, c).setDepth(5.5);
      this.particles.push({ o, vx: (Math.random() - 0.5) * 180, vy: -80 - Math.random() * 160, life: 0.5 + Math.random() * 0.4, grav: 1000 });
    }
  }

  private footstepSound(): 'stepWood' | 'stepStone' | 'stepGrass' {
    const t = this.world.get(Math.floor((this.px + PW / 2) / TILE), Math.floor((this.py + PH + 1) / TILE));
    if (t === T.PLANK || t === T.PLATFORM || isStairType(t)) return 'stepWood';
    if (t === T.GRASS || t === T.DIRT) return 'stepGrass';
    return 'stepStone';
  }

  /** Grey puffs drifting up from the chimney, leaning with the wind when it storms. */
  private chimneySmoke(dt: number) {
    this.smokeT -= dt;
    if (this.smokeT > 0 || !this.fires.fireplace.on) return;
    this.smokeT = 0.45 + Math.random() * 0.3;
    const x = (HX0 + 22) * TILE + (Math.random() - 0.5) * 12, y = (CEIL - 11) * TILE;
    const shade = this.day ? 0xd8d4cc : 0x8a8a96;
    const o = this.add.rectangle(x, y, 8, 8, shade).setDepth(3.4).setAlpha(0.55);
    this.particles.push({ o, vx: 6 + this.stormT * 40 + Math.random() * 8, vy: -26 - Math.random() * 10, life: 3.2, grav: 0, grow: 1.6 });
  }

  private dust(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const o = this.add.rectangle(x + (Math.random() - 0.5) * 15, y - 2, 3, 3, 0xb59a7a).setDepth(5.5).setAlpha(0.8);
      this.particles.push({ o, vx: (Math.random() - 0.5) * 100, vy: -20 - Math.random() * 40, life: 0.35, grav: 120 });
    }
  }

  private leaf(x: number, y: number) {
    const o = this.add.rectangle(x, y, 3, 3, Math.random() < 0.5 ? 0x3f8a33 : 0x5aa83f).setDepth(5.5);
    this.particles.push({ o, vx: (Math.random() - 0.5) * 80, vy: -40 - Math.random() * 60, life: 1 + Math.random(), grav: 120 });
  }

  private sparkle(x: number, y: number, n: number) {
    for (let i = 0; i < n; i++) {
      const o = this.add.rectangle(x + (Math.random() - 0.5) * 28, y - Math.random() * 48, 3, 3, Math.random() < 0.5 ? 0x9fd8ff : 0xfff1a0).setDepth(8);
      this.particles.push({ o, vx: (Math.random() - 0.5) * 60, vy: -60 - Math.random() * 80, life: 0.6 + Math.random() * 0.4, grav: -20 });
    }
  }

  private updateParticles(dt: number) {
    this.particles = this.particles.filter((p) => {
      p.life -= dt;
      if (p.life <= 0) {
        p.o.destroy();
        return false;
      }
      p.vy += p.grav * dt;
      p.o.x += p.vx * dt;
      p.o.y += p.vy * dt;
      if (p.grow) {
        p.o.setScale(p.o.scaleX + p.grow * dt * 0.5);
        if (p.life < 1.5) p.o.setAlpha((p.life / 1.5) * 0.55);
      } else if (p.life < 0.25) p.o.setAlpha(p.life / 0.25);
      return true;
    });
  }

  // ================================================================= doors
  private setDoor(d: Door, open: boolean) {
    if (d.open === open) return;
    if (!open) {
      const px0 = this.px, px1 = this.px + PW, py0 = this.py, py1 = this.py + PH;
      if (px1 > d.x * TILE && px0 < (d.x + 1) * TILE && py1 > d.y * TILE && py0 < (d.y + 3) * TILE) return;
    }
    d.open = open;
    d.openedAt = this.time_;
    this.doorSprites[this.world.doors.indexOf(d)].setFrame(open ? 1 : 0);
    sound.sfx('door');
  }

  private useDoor(d: Door) {
    const cx = d.x * TILE + TILE / 2;
    if (Math.abs(cx - (this.px + PW / 2)) > USE_REACH * 1.5) {
      this.planRoute(cx + (this.px + PW / 2 < cx ? -45 : 45), 0, () => this.setDoor(d, !d.open));
      return;
    }
    this.setDoor(d, !d.open);
  }

  private updateDoors() {
    for (const d of this.world.doors) {
      if (!d.open || this.time_ - d.openedAt < 1.4) continue;
      if (Math.abs(d.x * TILE + TILE / 2 - (this.px + PW / 2)) > 60) this.setDoor(d, false);
    }
  }

  // ================================================================= interaction & navigation
  /** Which floor the player stands on; 'up' / 'down' while on a stairwell; null when lost (caves). */
  private floorOfPlayer(): FloorId | 'up' | 'down' | null {
    const cx = (this.px + PW / 2) / TILE;
    const feet = this.py + PH;
    const inside = cx >= HX0 && cx <= HX1 + 1;
    if (inside && this.onStair) return feet < F0 * TILE - 2 ? 'up' : 'down';
    if (inside) {
      for (const f of [1, 0, -1] as FloorId[]) if (Math.abs(feet - floorY(f) * TILE) < 6) return f;
      return null;
    }
    if (Math.abs(feet - F0 * TILE) < TILE * 3 && cx > HX0 - 40 && cx < HX1 + 40) return 0;
    return null;
  }

  private floorAtPoint(wx: number, wy: number): FloorId | null {
    const tx = wx / TILE, ty = wy / TILE;
    if (tx > HX0 && tx < HX1 + 1) {
      if (ty > CEIL && ty <= F1 + 0.5) return 1;
      if (ty > F1 + 0.5 && ty <= F0 + 0.5) return 0;
      if (ty > F0 + 0.5 && ty <= FB + 0.5) return -1;
    }
    return null;
  }

  /** Waypoints to move one floor up or down through the stairwells. */
  private transition(from: FloorId, to: FloorId): Step[] {
    const at = (tx: number) => tx * TILE;
    const walk = (tx: number, stairs: boolean): Step => ({ kind: 'walk', x: at(tx), stairs });
    if (from === 0 && to === 1) return [walk(UP0 - 1.5, false), walk(UP0 + 5.5, true)];
    if (from === 1 && to === 0) return [walk(UP0 + 1.5, false), { kind: 'drop' }, walk(UP0 - 1.5, true)];
    if (from === 0 && to === -1) return [walk(DN0 + 1.5, false), { kind: 'drop' }, walk(DN0 - 1.5, true)];
    return [walk(DN0 - 1.5, false), walk(DN0 + 5.4, true)]; // basement -> ground
  }

  private planRoute(x: number, floor: FloorId | null, onArrive?: () => void, station?: StationId) {
    if (this.sleepBed) return;
    this.standUp();
    const steps: Step[] = [];
    let cur = this.floorOfPlayer();
    const clampX = Phaser.Math.Clamp(x, BX0 * TILE + PW, (BX1 + 1) * TILE - PW);
    if (floor !== null) {
      if (cur === null) {
        this.route = null;
        this.recallThen(() => this.planRoute(x, floor, onArrive, station));
        return;
      }
      // finish the stairwell we're standing on first
      if (cur === 'up') {
        cur = floor >= 1 ? 1 : 0;
        steps.push({ kind: 'walk', x: (cur === 1 ? UP0 + 5.5 : UP0 - 1.5) * TILE, stairs: true });
      } else if (cur === 'down') {
        cur = floor >= 0 ? 0 : -1;
        steps.push({ kind: 'walk', x: (cur === 0 ? DN0 + 5.4 : DN0 - 1.5) * TILE, stairs: true });
      }
      while (cur !== floor) {
        const next = (cur < floor ? cur + 1 : cur - 1) as FloorId;
        steps.push(...this.transition(cur, next));
        cur = next;
      }
    }
    const onStairs = cur === 'up' || cur === 'down';
    steps.push({ kind: 'walk', x: clampX, stairs: onStairs });
    this.route = { steps, onArrive, station, stuck: 0, lastX: this.px };
  }

  goToStation(id: StationId) {
    const st = STATIONS[id];
    bus.emit('target', { station: id });
    this.setHighlight(id);
    this.planRoute(st.x * TILE, st.floor, () => {
      bus.emit('target', { station: null });
      const f = this.highlight?.targets[0];
      if (f) this.facing = f.sprite.x + f.sprite.displayWidth / 2 >= this.px + PW / 2 ? 1 : -1;
      bus.emit('open', { modal: id });
    }, id);
  }

  /** Finds the usable item within reach on the player's level, outlines it and tells the UI where it is. */
  private updateNearby() {
    let best: FurnitureObj | null = null;
    if (!this.modalOpen && !this.sitting && !this.sleepBed) {
      const pcx = this.px + PW / 2, feet = this.py + PH;
      const level = (y: number) => (y <= F1 * TILE + 6 ? 1 : y <= F0 * TILE + 6 ? 0 : -1);
      const pl = level(feet);
      let bestGap = 1.5 * TILE;
      for (const f of this.furniture) {
        const d = f.def;
        if (!d.interact || f.sprite.alpha < 0.5) continue;
        if (level((d.y + d.h) * TILE) !== pl || Math.abs((d.y + d.h) * TILE - feet) > 4.2 * TILE) continue;
        const gap = Math.max(0, Math.abs((d.x + d.w / 2) * TILE - pcx) - (d.w * TILE) / 2);
        if (gap < bestGap || (gap === bestGap && best && Math.abs((d.x + d.w / 2) * TILE - pcx) < Math.abs((best.def.x + best.def.w / 2) * TILE - pcx))) {
          best = f;
          bestGap = gap;
        }
      }
    }
    this.nearby = best;
    if (!this.outline.length)
      for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2]])
        this.outline.push(this.add.sprite(0, 0, '__WHITE').setTint(0xfff3b0).setTintMode(Phaser.TintModes.FILL).setData('d', [dx, dy]).setVisible(false));
    const s = best?.sprite;
    const pulse = 0.65 + 0.35 * Math.sin(this.time_ * 6);
    for (const o of this.outline) {
      if (!s) {
        o.setVisible(false);
        continue;
      }
      const [dx, dy] = o.getData('d') as number[];
      o.setTexture(s.texture.key, s.frame.name).setOrigin(s.originX, s.originY).setFlipX(s.flipX).setAngle(s.angle);
      o.setDisplaySize(s.displayWidth, s.displayHeight).setPosition(s.x + dx, s.y + dy).setDepth(s.depth - 0.01).setAlpha(pulse).setVisible(true);
    }
    // hint box position on screen (the canvas fills the window)
    let msg = '';
    let x = 0, y = 0;
    if (best) {
      const z = this.zoomLevel;
      msg = this.labelFor(best.def.interact!) || 'Use';
      x = Math.round(((best.def.x + best.def.w / 2) * TILE - this.camL) * z);
      y = Math.round((best.def.y * TILE - this.camT) * z);
    }
    const key = `${msg}|${x}|${y}`;
    if (key !== this.nearSent) {
      this.nearSent = key;
      bus.emit('near', { text: msg || null, x, y });
    }
  }

  private useNearby() {
    if (this.nearby && !this.modalOpen) this.useFurniture(this.nearby);
  }

  private setHighlight(id: StationId) {
    this.clearHighlight();
    const targets = this.furniture
      .filter((f) => f.def.station === id && f.def.interact)
      .sort((a, b) => Number(!!b.def.primary) - Number(!!a.def.primary));
    if (!targets.length) return;
    const arrow = this.add.image(0, 0, 'arrow').setDepth(9).setOrigin(0.5, 1);
    this.highlight = { arrow, targets, until: this.time_ + 6 };
  }

  private clearHighlight() {
    if (!this.highlight) return;
    this.highlight.arrow.destroy();
    for (const f of this.highlight.targets) f.sprite.clearTint();
    this.highlight = null;
  }

  private useFurniture(f: FurnitureObj) {
    const def = f.def;
    const i = def.interact!;
    const cx = (def.x + def.w / 2) * TILE;
    const cy = (def.y + def.h / 2) * TILE;
    const pcx = this.px + PW / 2, pcy = this.py + PH / 2;
    const bottom = def.y + def.h;
    const floor: FloorId = bottom <= F1 + 0.01 ? 1 : bottom <= F0 + 0.01 ? 0 : -1;
    const near = Math.abs(cx - pcx) <= USE_REACH && Math.abs(cy - pcy) <= 3 * TILE && this.floorOfPlayer() === floor;
    const act = () => {
      this.facing = cx >= this.px + PW / 2 ? 1 : -1;
      this.doInteract(f, i);
    };
    if (near) act();
    else {
      const side = pcx < cx ? -1 : 1;
      let standX = cx + side * (def.w * TILE * 0.5 + 14);
      if (def.x >= HX0 && def.x <= HX1) standX = Phaser.Math.Clamp(standX, (HX0 + 1) * TILE + PW, HX1 * TILE - PW);
      this.planRoute(standX, floor, act);
    }
  }

  private doInteract(f: FurnitureObj, i: Interact) {
    switch (i.kind) {
      case 'station':
        this.setHighlight(i.station);
        bus.emit('open', { modal: i.station });
        break;
      case 'chest':
        if (f.def.key.startsWith('chest')) f.sprite.setFrame(1);
        this.sparkle(f.sprite.x + f.sprite.displayWidth / 2, f.sprite.y - 15, 12);
        sound.sfx('chest');
        bus.emit('open', { modal: 'project', projectId: i.projectId });
        break;
      case 'tool':
        this.equip(i.tool);
        f.sprite.setAlpha(0);
        this.tweens.add({ targets: f.sprite, alpha: 1, delay: 250, duration: 600 });
        break;
      case 'toggle':
        this.toggle(i.toggle);
        break;
      case 'modal':
        bus.emit('open', { modal: i.modal });
        break;
      case 'switch':
        this.setLights(i.area, !this.roomLights[i.area]);
        break;
      case 'sit':
        this.sitOn(f);
        break;
      case 'sleep':
        this.sleepIn(f);
        break;
      case 'fire':
        this.setFire(i.fire, !this.fires[i.fire].on);
        break;
    }
  }

  private raining() {
    return this.weather === 1 || this.weather === 2;
  }

  /** Light or put out a fire. The campfire won't light in the rain (snow is fine). */
  private setFire(id: FireId, on: boolean, why?: string) {
    const fire = this.fires[id], name = id === 'fireplace' ? 'Fireplace' : 'Campfire';
    if (on && id === 'campfire' && this.raining()) {
      bus.emit('toast', { text: 'Too wet to light the campfire while it rains' });
      return;
    }
    fire.on = on;
    fire.k = on ? 0 : 1;
    const f = this.furniture.find((o) => o.def.key === id);
    if (!f) return;
    const cx = f.sprite.x + f.sprite.displayWidth / 2, by = f.sprite.y - (id === 'fireplace' ? 20 : 8);
    sound.fireSfx(on ? 'ignite' : 'douse', this.hear(cx, by, id === 'campfire' ? 18 : 14));
    if (on) this.sparkle(cx, by, 10);
    else
      for (let i = 0; i < 10; i++) {
        // steam / smoke puff as it goes out
        const o = this.add.rectangle(cx + (Math.random() - 0.5) * 30, by, 6, 6, 0xc8c8cc).setDepth(5.5).setAlpha(0.6);
        this.particles.push({ o, vx: (Math.random() - 0.5) * 20, vy: -30 - Math.random() * 25, life: 1.2 + Math.random(), grav: 0, grow: 1.5 });
      }
    bus.emit('toast', { text: why ?? `${name} ${on ? 'lit' : 'put out'}` });
  }

  /** Flames catch over IGNITE seconds; rain puts the campfire out. */
  private updateFires(dt: number) {
    const IGNITE = 1.4;
    for (const id of ['fireplace', 'campfire'] as const) {
      const fire = this.fires[id];
      if (fire.on && fire.k < 1) fire.k = Math.min(1, fire.k + dt / IGNITE);
      const f = this.furniture.find((o) => o.def.key === id);
      if (f?.glow) f.glow.base = fire.on ? 0.3 * fire.k : 0;
    }
    if (this.fires.campfire.on && this.raining()) this.setFire('campfire', false, 'The rain put out the campfire');
  }

  /** Flip a room's switch: its lamps, chandeliers and switch plate all follow. */
  private setLights(area: LightArea, on: boolean) {
    this.roomLights[area] = on;
    sound.sfx('click');
    this.syncLights();
    this.lightTimer = 0;
    bus.emit('toast', { text: `${LIGHT_AREAS[area]} lights ${on ? 'on' : 'off'}` });
  }

  private syncLights() {
    for (const f of this.furniture) {
      const a = f.def.area;
      if (!a) continue;
      const on = this.roomLights[a];
      if (['lamp', 'chandelier', 'switch'].includes(f.def.key)) f.sprite.setFrame(on ? 1 : 0);
      if (f.glow) f.glow.base = on ? 0.3 : 0;
    }
  }

  private sitOn(f: FurnitureObj) {
    const seat = f.def.seat!;
    this.route = null;
    this.sitting = f;
    this.facing = seat.facing;
    this.vx = this.vy = 0;
    const centre = (f.def.x + (f.def.flip ? f.def.w - seat.dx : seat.dx)) * TILE;
    this.px = centre - PW / 2;
    this.py = (f.def.y + f.def.h) * TILE - seat.lift - PH;
    this.onGround = true;
  }

  /** Lie down, let the screen fade through the night (or day), then get up beside the bed. */
  private sleepIn(f: FurnitureObj) {
    if (this.sleepBed) return;
    this.standUp();
    this.route = null;
    this.sleepBed = f;
    this.vx = this.vy = 0;
    this.equip(null);
    const MS = 3600;
    bus.emit('sleep', { toNight: this.day, ms: MS });
    this.time.delayedCall(MS * 0.5, () => {
      this.day = !this.day;
      this.syncEnvObjects();
      this.emitEnv();
      this.lightTimer = 0;
    });
    this.time.delayedCall(MS, () => {
      const d = f.def;
      this.sleepBed = null;
      this.facing = 1;
      this.px = (d.x + d.w) * TILE + 6;
      this.py = (d.y + d.h) * TILE - PH - 0.001;
      this.onGround = true;
      bus.emit('toast', { text: this.day ? 'Good morning!' : 'Good evening!' });
    });
  }

  private standUp() {
    const f = this.sitting;
    if (!f) return;
    this.sitting = null;
    this.py = (f.def.y + f.def.h) * TILE - PH - 0.001;
    this.vy = 0;
    this.onGround = true;
  }

  equip(tool: ToolId | null) {
    if (this.tool === tool) return;
    this.tool = tool;
    if (tool) {
      this.heldTool.setTexture(`tool_${tool}`);
      sound.sfx('click');
      bus.emit('toast', { text: `Equipped ${TOOLS[tool].name} — hold on ${tool === 'axe' ? 'a tree' : 'blocks'} to use it.` });
    }
    bus.emit('equip', { tool });
  }

  private recallThen(next: () => void) {
    const cx = this.px + PW / 2, cy = this.py + PH;
    this.sparkle(cx, cy, 24);
    this.rig.setAlpha(0.2);
    this.time.delayedCall(350, () => {
      this.px = STATIONS.home.x * TILE - PW / 2;
      this.py = F0 * TILE - PH - 0.01;
      this.vx = this.vy = 0;
      this.snapCamera();
      this.sparkle(this.px + PW / 2, this.py + PH, 24);
      this.tweens.add({ targets: this.rig, alpha: 1, duration: 300 });
      bus.emit('toast', { text: 'Recalled home.' });
      next();
    });
  }

  // ================================================================= lighting
  private computeLight() {
    const w = this.world;
    const { vw, vh } = this.viewSize();
    const marginX = Math.max(0, Math.floor((LW - Math.ceil(vw / TILE)) / 2));
    const marginY = Math.max(0, Math.floor((LH - Math.ceil(vh / TILE)) / 2));
    const x0 = Math.floor(this.camL / TILE) - marginX;
    const y0 = Math.floor(this.camT / TILE) - marginY;
    const L = this.L, decay = this.decay;
    const amb = this.ambient();
    const sunIn = 0.9 * this.dayT * (1 - this.stormT * 0.4); // daylight through windows

    for (let j = 0; j < LH; j++) {
      const y = y0 + j;
      for (let i = 0; i < LW; i++) {
        const x = x0 + i;
        const k = j * LW + i;
        decay[k] = w.isOpaque(x, y) ? 0.2 : 0.075;
        let v = 0;
        if (y < 0 || (x >= 0 && x < w.w && y < (this.skyTop[x] ?? 0))) v = amb;
        if (w.get(x, y) === T.CRYSTAL) v = Math.max(v, 0.45);
        else if (sunIn > 0.05 && w.getBg(x, y) === W.WINDOW && !w.isOpaque(x, y)) v = Math.max(v, sunIn);
        L[k] = v;
      }
    }
    const src = (x: number, y: number, s: number) => {
      const i = Math.floor(x) - x0, j = Math.floor(y) - y0;
      if (i >= 0 && j >= 0 && i < LW && j < LH) L[j * LW + i] = Math.max(L[j * LW + i], s);
    };
    for (const t of w.torches) src(t.x + 0.5, t.y + 0.5, 1.05);
    for (const f of w.furniture) {
      if (!f.light) continue;
      if (f.area && !this.roomLights[f.area]) continue;
      const fire = f.key === 'fireplace' || f.key === 'campfire' ? this.fires[f.key] : null;
      if (fire && !fire.on) continue;
      src(f.x + (f.light.dx ?? 0), f.y + (f.light.dy ?? 0), f.light.strength * 1.1 * (fire ? 0.4 + 0.6 * fire.k : 1));
    }
    src((this.px + PW / 2) / TILE, (this.py + PH / 2) / TILE, 0.62);

    for (let pass = 0; pass < 2; pass++) {
      for (let j = 0; j < LH; j++) {
        const row = j * LW;
        for (let i = 1; i < LW; i++) L[row + i] = Math.max(L[row + i], L[row + i - 1] - decay[row + i]);
        for (let i = LW - 2; i >= 0; i--) L[row + i] = Math.max(L[row + i], L[row + i + 1] - decay[row + i]);
      }
      for (let i = 0; i < LW; i++) {
        for (let j = 1; j < LH; j++) L[j * LW + i] = Math.max(L[j * LW + i], L[(j - 1) * LW + i] - decay[j * LW + i]);
        for (let j = LH - 2; j >= 0; j--) L[j * LW + i] = Math.max(L[j * LW + i], L[(j + 1) * LW + i] - decay[j * LW + i]);
      }
    }

    const d = this.lightData.data;
    for (let k = 0; k < LW * LH; k++) {
      const a = Math.max(0, Math.min(0.96, 1 - L[k] * 1.05));
      const o = k * 4;
      d[o] = 8;
      d[o + 1] = 5;
      d[o + 2] = 14;
      d[o + 3] = Math.round(a * 255);
    }
    this.lightTex.context.putImageData(this.lightData, 0, 0);
    this.lightTex.refresh();
    this.lightImg.setPosition(x0 * TILE, y0 * TILE);
  }
}
