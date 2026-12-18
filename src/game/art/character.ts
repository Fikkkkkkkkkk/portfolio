import { type ArtSheet, type Ctx, capsule, disc, ellipse, hash, pixelSheet, mk, poly, r, single } from './util';

// The player is drawn at double detail and halved to game resolution (32px blocks),
// like every other sprite. Defaults are Fikri: dark wavy hair, black rectangular glasses,
// mustache, navy tee with a royal-blue collar, dark jeans, white sneakers.

const SKIN = { skin: '#c98652', skinD: '#a96a3c', skinL: '#dc9d68' };
const GLASS = { glass: '#0b0b0e', lens: '#7d97ad', eye: '#1a1210' };

// ---------------------------------------------------------------- wardrobe options
export const HAIR_STYLES = ['Wavy', 'Short', 'Long', 'Spiky', 'Afro', 'Buzz cut', 'Bun'] as const;
export const HAIR_COLORS: { name: string; c: [string, string, string] }[] = [
  { name: 'Black', c: ['#17100d', '#261a15', '#3e2d24'] },
  { name: 'Dark brown', c: ['#3a2418', '#4e3222', '#6a4630'] },
  { name: 'Chestnut', c: ['#6e3a1e', '#86492a', '#a8603a'] },
  { name: 'Blonde', c: ['#c9a24a', '#dcb860', '#f0d68a'] },
  { name: 'Ginger', c: ['#b5541e', '#cc6a2c', '#e48a4a'] },
  { name: 'Silver', c: ['#9a9aa6', '#b4b4c0', '#d8d8e2'] },
  { name: 'Blue', c: ['#2a4aa8', '#3a5fc8', '#5a80e0'] },
];
export const HATS = ['None', 'Cap', 'Beanie', 'Mining helmet', 'Wizard hat', 'Top hat', 'Headband'] as const;

type ShirtKind = 'tee' | 'hoodie' | 'flannel' | 'jacket' | 'coat' | 'armor';
interface Shirt { name: string; base: string; dark: string; light: string; trim: string; kind: ShirtKind }
export const SHIRTS: Shirt[] = [
  { name: 'Navy tee', base: '#1c2142', dark: '#131730', light: '#2a3260', trim: '#2f5bea', kind: 'tee' },
  { name: 'Red hoodie', base: '#a8323a', dark: '#7d222a', light: '#c4454c', trim: '#e6e1d6', kind: 'hoodie' },
  { name: 'Green flannel', base: '#3f7a3a', dark: '#2b5528', light: '#57964f', trim: '#1f3d1c', kind: 'flannel' },
  { name: 'Leather jacket', base: '#3a2a22', dark: '#261a15', light: '#54402f', trim: '#e6e7ea', kind: 'jacket' },
  { name: 'White tee', base: '#e2e3e8', dark: '#b9bcc6', light: '#ffffff', trim: '#2f5bea', kind: 'tee' },
  { name: 'Lab coat', base: '#eeeef2', dark: '#c4c6ce', light: '#ffffff', trim: '#4b6fa8', kind: 'coat' },
  { name: 'Gold armour', base: '#e8b93a', dark: '#a87a1e', light: '#ffe58a', trim: '#7a5a1a', kind: 'armor' },
];

interface Pants { name: string; base: string; dark: string; light: string; shorts?: boolean }
export const PANTS: Pants[] = [
  { name: 'Dark jeans', base: '#2b3140', dark: '#1d2230', light: '#3b4357' },
  { name: 'Blue jeans', base: '#3f5f9a', dark: '#2c4474', light: '#5a7cba' },
  { name: 'Khaki', base: '#a8916a', dark: '#85714f', light: '#c4ad84' },
  { name: 'Black', base: '#1e1e24', dark: '#121216', light: '#33333c' },
  { name: 'Green cargo', base: '#4f5a34', dark: '#3a4325', light: '#67744a' },
  { name: 'Shorts', base: '#3f5f9a', dark: '#2c4474', light: '#5a7cba', shorts: true },
];

interface Shoes { name: string; main: string; dark: string; sole: string; accent?: string; boot?: boolean }
export const SHOES: Shoes[] = [
  { name: 'White sneakers', main: '#ececf0', dark: '#b4b4c0', sole: '#7c7c88', accent: '#2f5bea' },
  { name: 'Red sneakers', main: '#c4454c', dark: '#8a2a30', sole: '#ececf0', accent: '#ffffff' },
  { name: 'Brown boots', main: '#6e4a2e', dark: '#4a301d', sole: '#2b1d16', boot: true },
  { name: 'Black shoes', main: '#26262c', dark: '#16161a', sole: '#3a3a42' },
  { name: 'Gold boots', main: '#e8b93a', dark: '#a87a1e', sole: '#7a5a1a', accent: '#ffe58a', boot: true },
];

export interface Style { hair: number; hairColor: number; hat: number; shirt: number; pants: number; shoes: number }
export const DEFAULT_STYLE: Style = { hair: 0, hairColor: 0, hat: 0, shirt: 0, pants: 0, shoes: 0 };
export const STYLE_PARTS: { key: keyof Style; label: string; names: readonly string[] }[] = [
  { key: 'hair', label: 'Hair', names: HAIR_STYLES },
  { key: 'hairColor', label: 'Hair colour', names: HAIR_COLORS.map((h) => h.name) },
  { key: 'hat', label: 'Headwear', names: HATS },
  { key: 'shirt', label: 'Clothes', names: SHIRTS.map((s) => s.name) },
  { key: 'pants', label: 'Pants', names: PANTS.map((p) => p.name) },
  { key: 'shoes', label: 'Shoes', names: SHOES.map((s) => s.name) },
];

const STORE = 'fikri-portfolio-style';
export function loadStyle(): Style {
  try {
    const s = JSON.parse(localStorage.getItem(STORE) ?? 'null');
    if (s && typeof s === 'object') {
      const out = { ...DEFAULT_STYLE };
      for (const p of STYLE_PARTS) {
        const v = Number(s[p.key]);
        if (Number.isInteger(v) && v >= 0 && v < p.names.length) out[p.key] = v;
      }
      return out;
    }
  } catch {
    /* storage unavailable */
  }
  return { ...DEFAULT_STYLE };
}
export function saveStyle(s: Style) {
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    /* storage unavailable */
  }
}

// ---------------------------------------------------------------- sizes (game resolution)
export const PW = 18; // hitbox width
export const PH = 74; // hitbox height
const FRAME_W = 64; // drawing resolution (halved for the game)
const FRAME_H = 160;
export const SHOULDER_Y = -49; // shoulder pivot relative to the feet
export const PLAYER_FRAMES = { idle: 0, walk: [1, 2, 3, 4, 5, 6], jump: 7, sit: 8 };
/** Sitting frame: the body is drawn this many game px back and lower than standing (the arm follows). */
export const SIT = { back: 6, down: 12 };



interface Pose {
  legs: [number, number][]; // [thigh angle, knee bend] for back, front (degrees)
  backArm: number; // degrees from straight down
}

const HIP_Y = 100;
const THIGH = 26;
const SHIN = 25;

function legPoints(a: number, bend: number, dy: number) {
  const ra = (a * Math.PI) / 180, rb = ((a - bend) * Math.PI) / 180;
  const hip = [32, HIP_Y + dy];
  const knee = [hip[0] + Math.sin(ra) * THIGH, hip[1] + Math.cos(ra) * THIGH];
  const foot = [knee[0] + Math.sin(rb) * SHIN, knee[1] + Math.cos(rb) * SHIN];
  return { hip, knee, foot };
}

function drawLeg(x: Ctx, ox: number, a: number, bend: number, dy: number, back: boolean, st: Style) {
  const { hip, knee, foot } = legPoints(a, bend, dy);
  const pants = PANTS[st.pants], shoe = SHOES[st.shoes];
  const base = back ? pants.dark : pants.base;
  capsule(x, base, ox + hip[0], hip[1], ox + knee[0], knee[1], 7);
  if (pants.shorts) {
    capsule(x, back ? SKIN.skinD : SKIN.skin, ox + knee[0], knee[1], ox + foot[0], foot[1], 5);
  } else {
    capsule(x, base, ox + knee[0], knee[1], ox + foot[0], foot[1], 6.5);
    if (!back) capsule(x, pants.light, ox + hip[0] + 3, hip[1] + 2, ox + knee[0] + 3, knee[1], 1.5);
  }
  const fx = ox + foot[0], fy = foot[1];
  if (shoe.boot) {
    const mx = knee[0] + (foot[0] - knee[0]) * 0.45, my = knee[1] + (foot[1] - knee[1]) * 0.45;
    capsule(x, back ? shoe.dark : shoe.main, ox + mx, my, fx, fy, 7);
    if (shoe.accent && !back) r(x, shoe.accent, ox + mx - 6, my, 12, 2);
  }
  ellipse(x, back ? shoe.dark : shoe.main, fx + 5, fy + 3, 11, 5);
  r(x, shoe.sole, fx - 6, fy + 6, 22, 3);
  if (!back && shoe.accent && !shoe.boot) r(x, shoe.accent, fx + 2, fy, 6, 2);
}

function torso(x: Ctx, ox: number, ty: number, sh: Shirt, pants: Pants) {
  poly(x, sh.base, [[ox + 19, ty + 6], [ox + 24, ty], [ox + 42, ty], [ox + 46, ty + 7], [ox + 45, ty + 48], [ox + 19, ty + 48]]);
  r(x, sh.dark, ox + 19, ty + 8, 5, 40);
  r(x, sh.light, ox + 38, ty + 8, 4, 34);
  r(x, sh.dark, ox + 19, ty + 42, 27, 6);
  switch (sh.kind) {
    case 'tee':
      ellipse(x, sh.trim, ox + 33, ty + 2, 9, 4);
      ellipse(x, sh.dark, ox + 34, ty + 1, 7, 2.5);
      break;
    case 'hoodie':
      r(x, sh.trim, ox + 37, ty + 3, 1, 12);
      r(x, sh.trim, ox + 41, ty + 3, 1, 10);
      r(x, sh.dark, ox + 26, ty + 28, 18, 10);
      r(x, sh.base, ox + 28, ty + 30, 14, 6);
      break;
    case 'flannel':
      for (let i = ox + 21; i < ox + 45; i += 6) r(x, sh.trim, i, ty + 2, 2, 44);
      for (let j = ty + 6; j < ty + 46; j += 8) r(x, sh.trim, ox + 20, j, 25, 2);
      poly(x, sh.dark, [[ox + 30, ty], [ox + 36, ty + 8], [ox + 42, ty]]);
      break;
    case 'jacket':
      r(x, sh.trim, ox + 36, ty + 2, 6, 44);
      r(x, '#9aa0ad', ox + 35, ty + 4, 1, 42);
      poly(x, sh.light, [[ox + 30, ty], [ox + 36, ty + 14], [ox + 33, ty + 2]]);
      poly(x, sh.light, [[ox + 44, ty + 1], [ox + 42, ty + 14], [ox + 45, ty + 6]]);
      break;
    case 'coat':
      r(x, sh.trim, ox + 36, ty + 2, 5, 22);
      poly(x, sh.dark, [[ox + 32, ty], [ox + 37, ty + 16], [ox + 35, ty]]);
      r(x, '#4b6fa8', ox + 24, ty + 14, 6, 2); // pen in the pocket
      r(x, sh.dark, ox + 22, ty + 16, 10, 10);
      break;
    case 'armor':
      for (let j = ty + 10; j < ty + 44; j += 10) r(x, sh.light, ox + 21, j, 23, 2);
      ellipse(x, sh.light, ox + 38, ty + 4, 9, 5);
      r(x, sh.trim, ox + 32, ty + 2, 2, 42);
      break;
  }
  r(x, pants.dark, ox + 20, ty + 47, 25, 4); // waistband
  r(x, '#5a4a3a', ox + 22, ty + 47, 21, 2); // belt
}

function hairBack(x: Ctx, ox: number, hy: number, style: number, c: [string, string, string]) {
  if (style === 2) poly(x, c[0], [[ox + 17, hy - 10], [ox + 32, hy - 12], [ox + 31, hy + 26], [ox + 15, hy + 28]]);
  if (style === 4) disc(x, c[0], ox + 30, hy - 9, 21);
  if (style === 6) {
    disc(x, c[0], ox + 15, hy - 15, 7);
    disc(x, c[1], ox + 14, hy - 16, 3);
  }
}

function hairFront(x: Ctx, ox: number, hy: number, style: number, c: [string, string, string]) {
  const [base, mid, light] = c;
  const sides = () => {
    poly(x, base, [[ox + 19, hy - 8], [ox + 29, hy - 6], [ox + 28, hy - 1], [ox + 23, hy + 3], [ox + 20, hy]]);
    r(x, mid, ox + 21, hy, 5, 4);
  };
  switch (style) {
    case 0: // wavy (Fikri)
      ellipse(x, base, ox + 30, hy - 12, 17, 10);
      for (let i = 0; i < 11; i++) {
        const a = Math.PI * (0.95 + (i / 10) * 1.1);
        disc(x, base, ox + 31 + Math.cos(a) * 15, hy - 12 + Math.sin(a) * 9, 5 + hash(i, 1, 2) * 2);
      }
      poly(x, base, [[ox + 36, hy - 18], [ox + 48, hy - 12], [ox + 46, hy - 6], [ox + 42, hy - 4], [ox + 40, hy - 8], [ox + 36, hy - 4]]);
      poly(x, base, [[ox + 18, hy - 10], [ox + 30, hy - 8], [ox + 30, hy - 3], [ox + 24, hy + 1], [ox + 21, hy + 8], [ox + 19, hy + 2]]);
      r(x, mid, ox + 20, hy + 2, 6, 6);
      for (let i = 0; i < 7; i++) {
        const cx = ox + 18 + i * 4.5, cy = hy - 18 + Math.sin(i * 1.7) * 3;
        capsule(x, i % 2 ? light : mid, cx, cy, cx + 3, cy - 2, 1.2);
      }
      r(x, light, ox + 40, hy - 14, 5, 1);
      break;
    case 1: // short
    case 6: // bun (short in front)
      ellipse(x, base, ox + 31, hy - 10, 16, 9);
      poly(x, base, [[ox + 36, hy - 16], [ox + 47, hy - 10], [ox + 45, hy - 6], [ox + 37, hy - 7]]);
      sides();
      r(x, light, ox + 30, hy - 16, 8, 2);
      break;
    case 2: // long
      ellipse(x, base, ox + 31, hy - 10, 17, 10);
      poly(x, base, [[ox + 35, hy - 17], [ox + 48, hy - 9], [ox + 46, hy - 3], [ox + 38, hy - 6]]);
      sides();
      for (let i = 0; i < 4; i++) r(x, i % 2 ? light : mid, ox + 18 + i * 3, hy - 2 + i * 6, 2, 10);
      break;
    case 3: // spiky
      ellipse(x, base, ox + 31, hy - 9, 15, 8);
      for (let i = 0; i < 6; i++) {
        const sx = ox + 18 + i * 5.5;
        poly(x, i % 2 ? base : mid, [[sx - 3, hy - 10], [sx + 2 + i, hy - 25 - (i % 2) * 4], [sx + 6, hy - 10]]);
      }
      sides();
      break;
    case 4: // afro
      for (let i = 0; i < 9; i++) {
        const a = Math.PI * (1 + i / 8);
        disc(x, i % 2 ? mid : base, ox + 31 + Math.cos(a) * 17, hy - 9 + Math.sin(a) * 15, 6);
      }
      ellipse(x, base, ox + 38, hy - 12, 10, 6);
      for (let i = 0; i < 6; i++) disc(x, light, ox + 22 + i * 4, hy - 22 + Math.sin(i * 2) * 3, 1.5);
      break;
    case 5: // buzz cut
      ellipse(x, mid, ox + 31, hy - 8, 15, 7);
      r(x, mid, ox + 20, hy - 6, 8, 6);
      r(x, base, ox + 24, hy - 12, 2, 2);
      r(x, base, ox + 34, hy - 13, 2, 2);
      break;
  }
}

function hat(x: Ctx, ox: number, hy: number, h: number) {
  switch (h) {
    case 1: // cap
      ellipse(x, '#c4454c', ox + 31, hy - 12, 16, 10);
      r(x, '#8a2a30', ox + 15, hy - 6, 32, 3);
      poly(x, '#a8323a', [[ox + 40, hy - 8], [ox + 57, hy - 6], [ox + 55, hy - 2], [ox + 40, hy - 4]]);
      r(x, '#ffffff', ox + 30, hy - 16, 6, 4);
      break;
    case 2: // beanie
      ellipse(x, '#2f6a8a', ox + 31, hy - 12, 17, 11);
      r(x, '#1f4a62', ox + 14, hy - 7, 34, 6);
      for (let i = ox + 16; i < ox + 46; i += 4) r(x, '#3f86aa', i, hy - 20, 2, 12);
      disc(x, '#f4efe6', ox + 31, hy - 24, 5);
      break;
    case 3: // mining helmet
      ellipse(x, '#e8b93a', ox + 31, hy - 11, 17, 11);
      r(x, '#a87a1e', ox + 13, hy - 4, 38, 3);
      r(x, '#ffe58a', ox + 22, hy - 19, 10, 2);
      r(x, '#5b5f6b', ox + 43, hy - 15, 8, 8);
      disc(x, '#fff1a0', ox + 50, hy - 11, 3);
      break;
    case 4: // wizard hat
      ellipse(x, '#4a2f86', ox + 31, hy - 6, 23, 4);
      poly(x, '#5a3a9a', [[ox + 17, hy - 7], [ox + 45, hy - 7], [ox + 37, hy - 28], [ox + 24, hy - 44], [ox + 25, hy - 28]]);
      r(x, '#e8b93a', ox + 19, hy - 12, 25, 3);
      disc(x, '#ffe58a', ox + 33, hy - 22, 2.5);
      break;
    case 5: // top hat
      r(x, '#16161a', ox + 13, hy - 8, 38, 4);
      r(x, '#1e1e24', ox + 19, hy - 34, 26, 27);
      r(x, '#33333c', ox + 21, hy - 32, 3, 22);
      r(x, '#a8323a', ox + 19, hy - 14, 26, 5);
      break;
    case 6: // headband
      r(x, '#c4454c', ox + 18, hy - 9, 31, 5);
      capsule(x, '#c4454c', ox + 19, hy - 7, ox + 9, hy + 2, 2);
      capsule(x, '#a8323a', ox + 19, hy - 6, ox + 11, hy + 8, 2);
      break;
  }
}

const longSleeves = (sh: Shirt) => sh.kind !== 'tee';

function drawBody(x: Ctx, ox: number, p: Pose, st: Style) {
  const sh = SHIRTS[st.shirt], pants = PANTS[st.pants], hc = HAIR_COLORS[st.hairColor].c;
  let maxFoot = 0;
  for (const [a, b] of p.legs) maxFoot = Math.max(maxFoot, legPoints(a, b, 0).foot[1] + 9);
  // whole art pixels only, so the face grid lines up
  const dy = Math.round((FRAME_H - 1 - maxFoot) / 4) * 4;

  // back arm (behind the torso)
  const ra = (p.backArm * Math.PI) / 180;
  const sx = ox + 30, sy = 64 + dy;
  const ex = sx + Math.sin(ra) * 20, ey = sy + Math.cos(ra) * 20;
  capsule(x, sh.dark, sx, sy, ex, ey, 6.5);
  const hx = ex + Math.sin(ra) * 18, hy0 = ey + Math.cos(ra) * 18;
  capsule(x, longSleeves(sh) ? sh.dark : SKIN.skinD, ex, ey, hx, hy0, 4.5);
  disc(x, SKIN.skinD, hx, hy0, 5);

  drawLeg(x, ox, p.legs[0][0], p.legs[0][1], dy, true, st);
  drawLeg(x, ox, p.legs[1][0], p.legs[1][1], dy, false, st);

  const ty = 56 + dy;
  const hy = 34 + dy;
  if (sh.kind === 'hoodie') ellipse(x, sh.dark, ox + 25, ty + 1, 10, 7); // hood behind the neck
  hairBack(x, ox, hy, st.hair, hc);
  torso(x, ox, ty, sh, pants);
  if (sh.kind === 'coat') {
    // coat tails over the thighs
    poly(x, sh.base, [[ox + 19, ty + 44], [ox + 45, ty + 44], [ox + 46, ty + 66], [ox + 18, ty + 66]]);
    r(x, sh.dark, ox + 19, ty + 44, 4, 22);
    r(x, sh.dark, ox + 33, ty + 46, 1, 20);
  }

  // neck
  r(x, SKIN.skinD, ox + 29, ty - 8, 9, 9);
  r(x, SKIN.skin, ox + 32, ty - 8, 6, 8);

  // head
  ellipse(x, SKIN.skin, ox + 33, hy + 2, 13, 15);
  // Face features sit on the 16px art grid (4 drawing px = 1 art px) so each one survives as a clean pixel.
  const fy = hy - 2;
  const P = (c: string, col: number, row: number, w = 1, h = 1) => r(x, c, ox + col * 4, fy + row * 4, w * 4, h * 4);
  P(SKIN.skin, 8, 1, 4, 4); // face
  P(SKIN.skin, 12, 1, 1, 2); // nose
  P(SKIN.skinL, 10, -1, 2, 1); // forehead light
  P(SKIN.skinD, 7, 1, 1, 2); // ear
  P(SKIN.skinD, 8, 4, 3, 1); // jaw shadow (clean-shaven)
  hairFront(x, ox, hy, st.hair, hc);
  // glasses: frame across the top, white lens + dark pupil, arm back to the ear
  P(GLASS.glass, 7, 0, 5, 1);
  P('#eef4f8', 10, 1);
  P(GLASS.eye, 11, 1);
  P('#5a3626', 11, 3, 2, 1); // thin mustache only, no beard

  hat(x, ox, hy, st.hat);
}

function playerSheet(st: Style): ArtSheet {
  const poses: Pose[] = [{ legs: [[-4, 0], [4, 0]], backArm: 6 }];
  for (let i = 0; i < 6; i++) {
    const ph = (i / 6) * Math.PI * 2;
    const leg = (p: number): [number, number] => [Math.sin(p) * 30, Math.max(0, Math.cos(p)) * 45];
    poses.push({ legs: [leg(ph + Math.PI), leg(ph)], backArm: Math.sin(ph) * 28 });
  }
  poses.push({ legs: [[-14, 20], [34, 70]], backArm: -40 }); // jump
  poses.push({ legs: [[88, 88], [92, 92]], backArm: 34 }); // sit: thighs level on the seat, shins straight down
  const [c, x] = mk(FRAME_W * poses.length, FRAME_H);
  poses.forEach((p, i) => {
    // each pose is clipped to its own frame; the sitting pose is nudged back so the feet fit
    x.save();
    x.beginPath();
    x.rect(i * FRAME_W, 0, FRAME_W, FRAME_H);
    x.clip();
    drawBody(x, i * FRAME_W - (i === 8 ? SIT.back * 2 : 0), p, st);
    x.restore();
  });
  return { canvas: c, frameW: FRAME_W, frameH: FRAME_H, frames: poses.length, outlined: true };
}

/** Front arm: pivot at (9,6), hangs straight down. */
function armSheet(st: Style): ArtSheet {
  const sh = SHIRTS[st.shirt];
  return single(18, 50, (x) => {
    if (longSleeves(sh)) {
      capsule(x, sh.base, 9, 6, 9, 36, 6.5);
      r(x, sh.light, 11, 4, 2, 28);
      r(x, sh.dark, 4, 34, 11, 4);
    } else {
      capsule(x, sh.base, 9, 6, 9, 22, 6.5);
      r(x, sh.light, 11, 4, 2, 16);
      capsule(x, SKIN.skin, 9, 22, 9, 40, 4.5);
      r(x, SKIN.skinL, 10, 24, 2, 12);
    }
    disc(x, SKIN.skin, 9, 42, 5.5);
    r(x, SKIN.skinD, 6, 44, 6, 2);
  });
}

/** Player body + front arm at game resolution. */
export function buildPlayerSheets(st: Style) {
  return { player: pixelSheet(playerSheet(st)), arm: pixelSheet(armSheet(st)) };
}

/** Idle pose with the arm, at game resolution, as a data URL for the wardrobe preview. */
export function stylePreview(st: Style) {
  const [c, x] = mk(FRAME_W, FRAME_H);
  drawBody(x, 0, { legs: [[-4, 0], [4, 0]], backArm: 6 }, st);
  x.drawImage(armSheet(st).canvas, FRAME_W / 2 - 9, FRAME_H - 98 - 6);
  const small = pixelSheet({ canvas: c, outlined: true });
  return small.canvas.toDataURL();
}

// ============================================================== Booster-K1-style humanoid figure
export function buildRobot(): ArtSheet {
  return single(96, 128, (x) => {
    // display base
    r(x, '#4a3324', 8, 112, 80, 14);
    r(x, '#6e4a2e', 8, 112, 80, 3);
    r(x, '#e8b93a', 38, 117, 20, 5);
    const dark = '#2b2d33', darkL = '#43464f', white = '#e6e7ea', whiteD = '#c4c6cc';
    // legs
    capsule(x, dark, 41, 86, 39, 98, 5.5);
    capsule(x, dark, 39, 98, 40, 108, 5);
    capsule(x, darkL, 55, 86, 57, 98, 5.5);
    capsule(x, darkL, 57, 98, 56, 108, 5);
    disc(x, '#5a5e68', 39, 98, 3);
    disc(x, '#6a6e78', 57, 98, 3);
    r(x, dark, 32, 107, 15, 5);
    r(x, darkL, 50, 107, 15, 5);
    // pelvis
    r(x, dark, 36, 78, 24, 10);
    // back arm
    capsule(x, dark, 64, 54, 68, 70, 4.5);
    capsule(x, dark, 68, 70, 66, 84, 4);
    disc(x, darkL, 65, 52, 7.5);
    // torso (white shell)
    r(x, white, 34, 46, 28, 34);
    r(x, whiteD, 34, 70, 28, 10);
    r(x, '#f4f5f7', 36, 48, 6, 20);
    r(x, '#9a9da6', 54, 64, 5, 2);
    r(x, '#9a9da6', 54, 68, 5, 2);
    // carry handle + cyan light strip
    capsule(x, '#1f2126', 37, 44, 37, 50, 2.2);
    capsule(x, '#1f2126', 59, 44, 59, 50, 2.2);
    capsule(x, '#1f2126', 37, 44, 59, 44, 2.2);
    r(x, '#4fe3ff', 41, 52, 14, 3);
    // neck + head (dark rounded helmet with orange camera ring)
    r(x, dark, 44, 38, 8, 8);
    ellipse(x, dark, 48, 28, 14, 11);
    ellipse(x, darkL, 44, 24, 7, 4);
    disc(x, '#ff7a1a', 58, 28, 5);
    disc(x, '#1a1b1f', 58, 28, 3);
    // front arm (waving)
    disc(x, dark, 31, 52, 7.5);
    disc(x, '#5a5e68', 31, 52, 3.5);
    capsule(x, darkL, 29, 56, 22, 68, 4.5);
    capsule(x, darkL, 22, 68, 20, 54, 4);
    disc(x, dark, 20, 52, 4);
    // football
    disc(x, '#f4efe6', 74, 104, 7);
    poly(x, '#1a1a1a', [[72, 101], [76, 101], [77, 104], [74, 107], [71, 104]]);
    r(x, '#1a1a1a', 67, 103, 2, 2);
    r(x, '#1a1a1a', 79, 101, 2, 3);
  });
}

