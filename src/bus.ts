import type { StationId } from './data/portfolio';
import type { Style } from './game/art/character';

export type ToolId = 'pickaxe' | 'axe' | 'goldpick';

export interface BusEvents {
  /** UI -> game: walk to a station (hotbar). */
  nav: { station: StationId };
  /** game -> UI: open a modal. */
  open: { modal: StationId | 'project' | 'education' | 'experience' | 'robot' | 'wardrobe'; projectId?: string };
  /** game -> UI: hover tooltip text (null hides). */
  hover: { text: string | null; x: number; y: number };
  /** game -> UI: the usable item next to the player (screen position of its top centre); null text hides. */
  near: { text: string | null; x: number; y: number };
  /** UI -> game: use the item next to the player (hint box or the touch action button). */
  use: Record<string, never>;
  /** game -> UI: equipped tool changed. */
  equip: { tool: ToolId | null };
  /** UI -> game: stow tool. */
  stow: Record<string, never>;
  /** game -> UI: picked up a block item. */
  pickup: { item: string; label: string; icon: string };
  /** game -> UI: short message. */
  toast: { text: string };
  /** game -> UI: station the player is walking to / reached (null = none). */
  target: { station: StationId | null };
  /** UI -> game: a modal opened or closed (pauses keyboard). */
  modal: { open: boolean };
  /** UI -> game: flip an environment toggle. */
  toggle: { toggle: 'daynight' | 'weather' | 'sound' | 'music' | 'clock' };
  /** game -> UI: current environment. weather: 0 clear, 1 rain, 2 storm, 3 snow, 4 windy. */
  /** game -> UI: the player lay down in bed; show the sleep transition. */
  sleep: { toNight: boolean; ms: number };
  env: { day: boolean; weather: number; sound: boolean; music: boolean; clock: boolean };
  /** UI -> game: on-screen touch buttons. */
  touch: { key: 'left' | 'right' | 'jump' | 'down'; down: boolean };
  /** UI -> game: the player picked a new outfit in the wardrobe. */
  style: { style: Style };
  /** game -> UI: world finished loading. */
  ready: Record<string, never>;
}

type Handler<T> = (payload: T) => void;

class Bus {
  private handlers = new Map<string, Handler<any>[]>();

  on<K extends keyof BusEvents>(event: K, fn: Handler<BusEvents[K]>) {
    const list = this.handlers.get(event) ?? [];
    list.push(fn);
    this.handlers.set(event, list);
  }

  emit<K extends keyof BusEvents>(event: K, payload: BusEvents[K]) {
    this.handlers.get(event)?.forEach((fn) => fn(payload));
  }
}

export const bus = new Bus();

/**
 * True when keys pressed now should type text rather than play: a text-like <input>, a <textarea> or an
 * editable area has focus. Tick boxes, buttons and the like don't count, so E, Q and 1-5 still work after
 * clicking one (e.g. in Sound settings).
 */
export function isTyping(el: Element | null = document.activeElement): boolean {
  if (!el) return false;
  if (el instanceof HTMLTextAreaElement || (el as HTMLElement).isContentEditable) return true;
  return el instanceof HTMLInputElement && !NOT_TEXT.has(el.type);
}
const NOT_TEXT = new Set(['checkbox', 'radio', 'button', 'submit', 'reset', 'range', 'color', 'file', 'image', 'hidden']);
