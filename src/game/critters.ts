// Ambient wildlife: chickens and birds in the yard (and birds perched in the trees), mice and hanging spiders in the basement,
// geckos crawling on the walls. Purely decorative; they shy away from the player.
import * as Phaser from 'phaser';
import type { CallKind } from './audio';
import { BX0, BX1, F0, F1, FB, HX0, HX1, TILE, World } from './world';

type Kind = 'chicken' | 'bird' | 'mouse' | 'spider' | 'lizard';

interface Critter {
  kind: Kind;
  sprite: Phaser.GameObjects.Sprite;
  x: number; // feet centre (walkers), body centre (lizard), thread top (spider)
  y: number;
  vx: number;
  vy: number;
  dir: 1 | -1;
  timer: number;
  state: 'idle' | 'walk' | 'peck' | 'fly' | 'flee';
  min: number; // roaming range (px)
  max: number;
  top?: number; // lizard / spider vertical range (px)
  bottom?: number;
  home: [number, number];
  tx?: number; // lizard target
  ty?: number;
  len?: number; // spider thread length
  phase: number;
  callT?: number;
  /** Perched birds sit still (no gravity) on a crown or branch; owner is what they sit on. */
  perched?: boolean;
  owner?: unknown;
}

const GRAV = 1300;
const rnd = (a: number, b: number) => a + Math.random() * (b - a);

export class Critters {
  private list: Critter[] = [];
  /** Calls made this frame (the scene plays them where they happened). */
  calls: { kind: CallKind; x: number; y: number }[] = [];
  private thread: Phaser.GameObjects.Graphics;
  private night = false;
  private flies: { o: Phaser.GameObjects.Rectangle; x: number; y: number; phase: number; speed: number }[] = [];

  constructor(private scene: Phaser.Scene, private world: World) {
    this.thread = scene.add.graphics().setDepth(2.05);
    const T = TILE;
    const ground = (kind: Kind, tx: number, min: number, max: number) =>
      this.add(kind, tx * T, this.groundBelow(tx * T, (F0 - 6) * T), min * T, max * T);
    // yard
    ground('chicken', HX0 - 9, HX0 - 15, HX0 - 1.5);
    ground('chicken', HX0 - 5, HX0 - 15, HX0 - 1.5);
    ground('bird', HX1 + 7, HX1 + 2, HX1 + 16);
    ground('bird', HX1 + 12, HX1 + 2, HX1 + 16);
    ground('bird', HX0 - 19, HX0 - 23, HX0 - 15);
    // basement
    this.add('mouse', (HX0 + 12) * T, FB * T, (HX0 + 9) * T, (HX0 + 31) * T);
    this.add('mouse', (HX0 + 26) * T, FB * T, (HX0 + 9) * T, (HX0 + 31) * T);
    this.addSpider(HX0 + 9.5, F0 + 1, 2.2);
    this.addSpider(HX0 + 28.5, F0 + 1, 1.6);
    // geckos on the back walls
    this.addLizard(HX0 + 24, HX0 + 29, F0 - 4, F0 - 3); // dining room
    this.addLizard(HX0 + 11, HX0 + 17, F1 - 4, F1 - 3); // study
    this.addLizard(HX0 + 20, HX0 + 30, F0 + 1, F0 + 2); // basement
    // fireflies drift over the yard after dark (drawn above the light map so they glow)
    for (let i = 0; i < 14; i++) {
      const left = i % 2 === 0;
      const x = (left ? rnd(BX0 + 1, HX0 - 2) : rnd(HX1 + 2, BX1)) * T;
      const y = (F0 - rnd(1, 4)) * T;
      const o = scene.add.rectangle(x, y, 3, 3, 0xd8ff6a).setDepth(7.6).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0);
      this.flies.push({ o, x, y, phase: Math.random() * 10, speed: rnd(0.3, 0.7) });
    }
  }

  private add(kind: Kind, x: number, y: number, min: number, max: number) {
    const sprite = this.scene.add.sprite(x, y, kind, 0).setOrigin(0.5, 1).setDepth(kind === 'lizard' ? 1.5 : 4.2);
    const c: Critter = { kind, sprite, x, y, vx: 0, vy: 0, dir: Math.random() < 0.5 ? 1 : -1, timer: rnd(0.5, 3), state: 'idle', min, max, home: [x, y], phase: Math.random() * 10 };
    this.list.push(c);
    return c;
  }

  /** A bird sitting at (x, y) on something (a tree): it stays put, and comes back here after flying off. */
  perch(x: number, y: number, owner: unknown) {
    const c = this.add('bird', x, y, x, x);
    c.perched = true;
    c.owner = owner;
    c.callT = rnd(5, 40);
    return c;
  }

  /** Whatever these birds sat on is gone (a chopped tree): they fly off and live on the ground below instead. */
  unperch(owner: unknown) {
    for (const c of this.list) {
      if (!c.perched || c.owner !== owner) continue;
      c.perched = false;
      c.home = [c.home[0], this.groundBelow(c.home[0], c.home[1])];
      c.min = c.home[0] - 3 * TILE;
      c.max = c.home[0] + 3 * TILE;
      c.state = 'fly';
      c.vx = (Math.random() < 0.5 ? -1 : 1) * 170;
      c.vy = -90;
      c.timer = 4;
    }
  }

  private addSpider(tx: number, ty: number, len: number) {
    const c = this.add('spider', tx * TILE, ty * TILE, 0, 0);
    c.sprite.setOrigin(0.5, 0.2);
    c.len = len * TILE;
  }

  private addLizard(x0: number, x1: number, y0: number, y1: number) {
    const c = this.add('lizard', rnd(x0, x1) * TILE, rnd(y0, y1) * TILE, x0 * TILE, x1 * TILE);
    c.sprite.setOrigin(0.5, 0.5);
    c.top = y0 * TILE;
    c.bottom = (y1 + 0.6) * TILE;
  }

  private supports(x: number, y: number) {
    const tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
    return this.world.isSolid(tx, ty) || this.world.isPlatform(tx, ty);
  }

  private groundBelow(x: number, y: number) {
    let ty = Math.floor(y / TILE);
    while (ty < this.world.h && !this.supports(x, ty * TILE + 1)) ty++;
    return ty * TILE;
  }

  update(dt: number, px: number, py: number, time: number, night: boolean) {
    this.night = night;
    for (const f of this.flies) {
      const t = time * f.speed + f.phase;
      f.o.setPosition(f.x + Math.sin(t * 1.3) * 40 + Math.sin(t * 0.37) * 60, f.y + Math.sin(t * 1.7) * 14);
      const blink = 0.5 + 0.5 * Math.sin(time * 3 + f.phase * 2);
      const target = night ? 0.25 + 0.75 * blink * blink : 0;
      f.o.setAlpha(f.o.alpha + (target - f.o.alpha) * Math.min(1, dt * 3));
    }
    this.thread.clear();
    this.thread.lineStyle(1, 0xd8d8e0, 0.6);
    for (const c of this.list) {
      const dist = Math.hypot(c.x - px, c.y - py) / TILE;
      if (c.kind === 'spider') this.spider(c, dt, dist, time);
      else if (c.kind === 'lizard') this.lizard(c, dt, dist, px, py, time);
      else this.walker(c, dt, dist, px, time);
    }
  }

  // ------------------------------------------------------------- ground animals
  private walker(c: Critter, dt: number, dist: number, px: number, time: number) {
    // now and then: a cluck, a chirp (birds and chickens keep quiet at night) or a squeak
    c.callT = (c.callT ?? rnd(2, 10)) - dt;
    if (c.callT <= 0) {
      // perched birds chirp less often, so a treeful of them isn't a racket
      c.callT = c.kind === 'mouse' ? rnd(10, 22) : c.perched ? rnd(18, 45) : rnd(5, 14);
      if (c.kind === 'mouse' || !this.night) this.calls.push({ kind: c.kind as CallKind, x: c.x, y: c.y });
    }
    const speed = { chicken: 30, bird: 40, mouse: 70 }[c.kind as 'chicken' | 'bird' | 'mouse'];
    c.timer -= dt;

    if (c.kind === 'bird' && c.state === 'fly') {
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.vy = Math.max(-140, c.vy - 20 * dt);
      c.sprite.setFrame(2 + (Math.floor(time * 12) % 2));
      if (c.timer <= 0 && Math.abs(c.home[0] - px) > 10 * TILE) {
        // land back home once the player has moved on
        [c.x, c.y] = c.home;
        c.vx = c.vy = 0;
        c.state = 'idle';
        c.timer = rnd(1, 3);
      }
      c.sprite.setPosition(Math.round(c.x), Math.round(c.y)).setFlipX(c.vx < 0);
      return;
    }

    // at night the birds roost and the chickens doze, unless you walk right up to them
    if (this.night && (c.kind === 'bird' || c.kind === 'chicken') && dist > 2) {
      c.vx = 0;
      c.state = 'idle';
      c.sprite.setFrame(0).setPosition(Math.round(c.x), Math.round(c.y));
      return;
    }
    // startled?
    if (c.kind === 'bird' && dist < 4.5) {
      if (c.perched) c.sprite.setDepth(4.2); // in front of the leaves while flying
      c.state = 'fly';
      c.vx = (c.x < px ? -1 : 1) * 170;
      c.vy = -90;
      c.timer = 4;
      return;
    }
    if (c.perched) {
      // sit still on the branch; now and then look the other way
      if (c.timer <= 0) {
        if (Math.random() < 0.5) c.dir = c.dir === 1 ? -1 : 1;
        c.timer = rnd(1.5, 5);
      }
      [c.x, c.y] = c.home;
      c.sprite.setDepth(3.52).setFrame(0).setPosition(Math.round(c.x), Math.round(c.y)).setFlipX(c.dir < 0);
      return;
    }
    if ((c.kind === 'mouse' && dist < 3.5) || (c.kind === 'chicken' && dist < 2)) {
      c.state = 'flee';
      c.dir = c.x < px ? -1 : 1;
      c.timer = 0.6;
    }

    if (c.timer <= 0) {
      const r = Math.random();
      if (c.kind === 'chicken' && r < 0.3) c.state = 'peck';
      else if (r < 0.6) c.state = 'walk';
      else c.state = 'idle';
      if (Math.random() < 0.5) c.dir = c.dir === 1 ? -1 : 1;
      c.timer = c.state === 'peck' ? rnd(0.6, 1.4) : rnd(0.8, 3);
    }

    const moving = c.state === 'walk' || c.state === 'flee';
    c.vx = moving ? c.dir * speed * (c.state === 'flee' ? 2.2 : 1) : 0;
    if (c.kind === 'bird' && moving) {
      // birds hop instead of walking
      if (c.vy === 0 && this.supports(c.x, c.y + 1)) c.vy = -160;
    }

    // turn at walls, ledges and the edge of the roaming range
    const nx = c.x + c.vx * dt;
    const ahead = nx + c.dir * 6;
    const wall = this.world.isSolid(Math.floor(ahead / TILE), Math.floor((c.y - 4) / TILE));
    const ledge = !this.supports(ahead, c.y + 1) && !this.supports(ahead, c.y + TILE + 1);
    if (moving && (wall || ledge || nx < c.min || nx > c.max)) {
      c.dir = c.dir === 1 ? -1 : 1;
      c.vx = 0;
      if (c.state === 'flee') c.state = 'idle';
    } else c.x = nx;

    // gravity and landing
    if (!this.supports(c.x, c.y + 1) || c.vy < 0) {
      const prev = c.y;
      c.vy += GRAV * dt;
      c.y += c.vy * dt;
      const ty = Math.floor(c.y / TILE);
      if (c.vy > 0 && this.supports(c.x, c.y) && prev <= ty * TILE + 1) {
        c.y = ty * TILE;
        c.vy = 0;
      }
    } else c.vy = 0;

    const step = Math.floor(time * (c.kind === 'mouse' ? 14 : 6)) % 2;
    if (c.kind === 'chicken') c.sprite.setFrame(c.state === 'peck' ? (Math.floor(time * 3) % 2 ? 2 : 0) : moving ? step : 0);
    else if (c.kind === 'bird') c.sprite.setFrame(c.vy !== 0 ? 1 : 0);
    else c.sprite.setFrame(moving ? step : 0);
    c.sprite.setPosition(Math.round(c.x), Math.round(c.y)).setFlipX(c.dir < 0);
  }

  // ------------------------------------------------------------- spiders bob on a thread
  private spider(c: Critter, dt: number, dist: number, time: number) {
    const want = dist < 3 ? 0.3 * TILE : (0.55 + 0.45 * Math.sin(time * 0.5 + c.phase)) * c.len!;
    c.vy += (want - c.vy) * Math.min(1, dt * (dist < 3 ? 6 : 1.5)); // vy holds the current drop
    const y = c.y + c.vy;
    this.thread.lineBetween(c.x, c.y, c.x, y);
    c.sprite.setPosition(Math.round(c.x), Math.round(y)).setFrame(Math.floor(time * 3 + c.phase) % 2);
  }

  // ------------------------------------------------------------- geckos wander the wall
  private lizard(c: Critter, dt: number, dist: number, px: number, py: number, time: number) {
    c.timer -= dt;
    if (dist < 2.5 && c.state !== 'flee') {
      c.state = 'flee';
      c.tx = px < c.x ? c.max : c.min;
      c.ty = py < c.y ? c.bottom! : c.top!;
    } else if (c.timer <= 0 && c.state !== 'flee') {
      c.state = c.state === 'walk' ? 'idle' : 'walk';
      c.timer = c.state === 'walk' ? rnd(1, 2.5) : rnd(1.5, 4);
      c.tx = rnd(c.min, c.max);
      c.ty = rnd(c.top!, c.bottom!);
    }
    if (c.state !== 'idle') {
      const dx = c.tx! - c.x, dy = c.ty! - c.y, d = Math.hypot(dx, dy);
      const sp = c.state === 'flee' ? 110 : 22;
      if (d < 2) {
        c.state = 'idle';
        c.timer = rnd(1, 3);
      } else {
        c.x += (dx / d) * sp * dt;
        c.y += (dy / d) * sp * dt;
        c.sprite.setAngle((Math.atan2(dy, dx) * 180) / Math.PI);
      }
      c.sprite.setFrame(Math.floor(time * (c.state === 'flee' ? 16 : 6)) % 2);
    }
    c.sprite.setPosition(Math.round(c.x), Math.round(c.y));
  }
}
