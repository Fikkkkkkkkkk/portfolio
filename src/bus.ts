import type { StationId } from './data/portfolio';
import type { Style } from './game/art/character';

export type ToolId = 'pickaxe' | 'axe' | 'goldpick';

export interface BusEvents {
  /** UI -> game: walk to a station (hotbar). */
  nav: { station: StationId };
  /** game -> UI: open a modal. */
  open: { modal: StationId | 'project' | 'education' | 'wardrobe'; projectId?: string };
  /** game -> UI: hover tooltip text (null hides). */
  hover: { text: string | null; x: number; y: number };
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
  toggle: { toggle: 'daynight' | 'weather' | 'sound' | 'clock' };
  /** game -> UI: current environment. weather: 0 clear, 1 rain, 2 storm, 3 snow. */
  /** game -> UI: the player lay down in bed; show the sleep transition. */
  sleep: { toNight: boolean; ms: number };
  env: { day: boolean; weather: number; sound: boolean; clock: boolean };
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
