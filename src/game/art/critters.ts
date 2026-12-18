// Small ambient critters, all original. Drawn facing right at 4 drawing px per art pixel
// (sizes are multiples of 4 so they land cleanly on the 16px art grid).
import { type ArtSheet, disc, ellipse, poly, r, sheet } from './util';

export function buildCritters(): Record<string, ArtSheet> {
  const a: Record<string, ArtSheet> = {};

  // chicken: frames 0-1 walk, 2 peck
  a.chicken = sheet(48, 48, 3, (x, ox, f) => {
    const peck = f === 2;
    const hx = ox + (peck ? 38 : 32), hy = peck ? 30 : 14;
    // tail + body
    poly(x, '#e9e4da', [[ox + 4, 14], [ox + 14, 22], [ox + 10, 30]]);
    ellipse(x, '#f4f0e8', ox + 20, 28, 14, 10);
    ellipse(x, '#d8d0c2', ox + 18, 32, 9, 5); // wing
    // neck + head
    poly(x, '#f4f0e8', [[ox + 24, 22], [hx - 4, hy + 4], [hx + 4, hy + 6], [ox + 32, 28]]);
    disc(x, '#f4f0e8', hx, hy, 6);
    r(x, '#d8342c', hx - 4, hy - 10, 8, 4); // comb
    r(x, '#d8342c', hx + 2, hy + 4, 4, 4); // wattle
    poly(x, '#f2b62a', [[hx + 4, hy - 2], [hx + 12, hy], [hx + 4, hy + 2]]);
    r(x, '#1a1210', hx, hy - 2, 2, 2);
    // legs
    const s = f === 1 ? 4 : 0;
    r(x, '#e8a22a', ox + 16 + s, 36, 2, 10);
    r(x, '#e8a22a', ox + 24 - s, 36, 2, 10);
    r(x, '#e8a22a', ox + 16 + s, 44, 6, 2);
    r(x, '#e8a22a', ox + 24 - s, 44, 6, 2);
  });

  // small songbird: 0 stand, 1 hop, 2-3 flap
  a.bird = sheet(32, 32, 4, (x, ox, f) => {
    const y = f === 1 ? -4 : 0;
    ellipse(x, '#4a78b8', ox + 14, 20 + y, 9, 6);
    poly(x, '#3a5f94', [[ox + 2, 14 + y], [ox + 8, 18 + y], [ox + 6, 24 + y]]); // tail
    disc(x, '#4a78b8', ox + 22, 14 + y, 5);
    ellipse(x, '#e8784a', ox + 18, 23 + y, 5, 3); // breast
    poly(x, '#f2c23a', [[ox + 26, 12 + y], [ox + 31, 14 + y], [ox + 26, 16 + y]]);
    r(x, '#111', ox + 23, 12 + y, 2, 2);
    if (f >= 2) {
      const up = f === 2;
      poly(x, '#2e4d7c', up ? [[ox + 10, 18], [ox + 18, 18], [ox + 12, 4]] : [[ox + 10, 20], [ox + 18, 20], [ox + 12, 30]]);
    } else {
      ellipse(x, '#3a5f94', ox + 13, 19 + y, 5, 3);
      r(x, '#6a4a2a', ox + 13, 26 + y, 2, 4 - y);
      r(x, '#6a4a2a', ox + 17, 26 + y, 2, 4 - y);
    }
  });

  // mouse: 2 scurry frames
  a.mouse = sheet(40, 24, 2, (x, ox, f) => {
    poly(x, '#b88a8a', [[ox + 2, 14 + f * 2], [ox + 10, 16], [ox + 10, 18], [ox, 18 - f * 2]]); // tail
    ellipse(x, '#8a7c74', ox + 18, 16, 10, 6);
    poly(x, '#8a7c74', [[ox + 24, 10], [ox + 36, 16], [ox + 24, 20]]);
    disc(x, '#c8a0a0', ox + 24, 9, 3); // ear
    r(x, '#1a1210', ox + 30, 13, 2, 2);
    r(x, '#e0a0a8', ox + 36, 15, 2, 2);
    r(x, '#5a4e48', ox + 12 + f * 4, 20, 3, 4);
    r(x, '#5a4e48', ox + 22 - f * 4, 20, 3, 4);
  });

  // spider on a thread: 2 leg frames
  a.spider = sheet(32, 32, 2, (x, ox, f) => {
    for (let i = 0; i < 4; i++) {
      const lx = 6 + i * 6, k = (i + f) % 2 ? 2 : -2;
      poly(x, '#1a1418', [[ox + 16, 16], [ox + lx - 6, 10 + k], [ox + lx - 8, 24 + k], [ox + lx - 6, 12 + k]]);
      poly(x, '#1a1418', [[ox + 16, 16], [ox + 38 - lx, 10 - k], [ox + 40 - lx, 24 - k], [ox + 38 - lx, 12 - k]]);
    }
    ellipse(x, '#2a2228', ox + 16, 18, 7, 8);
    disc(x, '#2a2228', ox + 16, 10, 5);
    r(x, '#c8342c', ox + 14, 18, 4, 4);
    r(x, '#e8e0d0', ox + 13, 9, 2, 2);
    r(x, '#e8e0d0', ox + 17, 9, 2, 2);
  });

  // gecko seen from above, crawling on a wall: 2 frames
  a.lizard = sheet(48, 24, 2, (x, ox, f) => {
    const s = f ? 3 : -3;
    poly(x, '#5f9a3a', [[ox + 2, 12 + s], [ox + 14, 10], [ox + 14, 14]]); // tail
    ellipse(x, '#6fae44', ox + 22, 12, 10, 4);
    ellipse(x, '#6fae44', ox + 36, 12, 6, 4);
    r(x, '#8ccc5a', ox + 16, 11, 14, 2);
    r(x, '#1a1210', ox + 38, 9, 2, 2);
    r(x, '#1a1210', ox + 38, 14, 2, 2);
    for (const [lx, side] of [[16, -1], [28, 1]] as const) {
      r(x, '#4f8a30', ox + lx + s * side, 2, 3, 6);
      r(x, '#4f8a30', ox + lx - s * side, 16, 3, 6);
    }
  });

  return a;
}
