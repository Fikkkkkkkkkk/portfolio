import './style.css';
import * as Phaser from 'phaser';
import { buildArt } from './game/art/index';
import { WorldScene } from './game/WorldScene';
import { initUI } from './ui/ui';

const art = buildArt();
initUI(document.getElementById('ui')!, art.icons);

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#0b0a1a',
  pixelArt: true,
  roundPixels: true,
  scale: { mode: Phaser.Scale.RESIZE, width: window.innerWidth, height: window.innerHeight },
  input: { activePointers: 3 },
  banner: false,
});
game.scene.add('world', WorldScene, true, { art: { tileset: art.tileset, wallset: art.wallset, sheets: art.sheets } });
