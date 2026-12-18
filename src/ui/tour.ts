// First-visit onboarding: a short spotlight tour of the hotbar, movement, furniture and the help panel.
// Shown once per device (localStorage), and can be replayed from the help panel.
import { bus } from '../bus';

const KEY = 'fikri-tour-done';

interface Step {
  target?: string; // element id to spotlight
  title: string;
  body: string;
}

export function setupTour(root: HTMLElement, touch: () => boolean) {
  const steps = (): Step[] => [
    {
      title: "Welcome to Fikri's house!",
      body: 'This portfolio is a small 2D world you can walk around. Take a 20-second tour?',
    },
    {
      target: 'hotbar',
      title: 'The hotbar',
      body: 'The quickest way around: press <b class="font-pixel text-gold">1–5</b> or tap a slot and Fikri walks to Home, Skills, Projects, Achievements or Contact, then opens it.',
    },
    {
      target: touch() ? 'touch' : undefined,
      title: 'Moving',
      body: touch()
        ? 'Use <b class="text-gold">◀ ▶</b> to walk and <b class="text-gold">▲</b> to jump. Walk into stairs to go up; hold <b class="text-gold">▼</b> while walking to pass them. Tap the ground to walk there.'
        : 'Walk with <b class="font-pixel text-gold">A/D</b> or the arrow keys, jump with <b class="font-pixel text-gold">Space</b>. Walk into stairs to go up; hold <b class="font-pixel text-gold">S</b> to pass them. Or just click the ground.',
    },
    {
      title: 'Everything is clickable',
      body: 'Furniture does things: the <b class="text-gold">mailbox</b> has contact details, the <b class="text-gold">chests</b> hold projects, the <b class="text-gold">bed</b> lets you sleep, and you can sit on chairs, flip light switches or grab a pickaxe and dig.',
    },
    {
      target: 'help',
      title: 'If you get lost',
      body: 'This panel lists the controls and has the day/night and weather buttons, and the speaker button opens the sound settings (all sound starts off). You can replay this tour from here too. Enjoy!',
    },
  ];

  const css = document.createElement('style');
  css.textContent = `#tour-spot { transition: all .25s ease; box-shadow: 0 0 0 9999px rgba(5,6,16,.62); }`;
  document.head.appendChild(css);

  const layer = document.createElement('div');
  layer.className = 'fixed inset-0 z-[55] hidden';
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-modal', 'true');
  layer.setAttribute('aria-label', 'Tour');
  layer.innerHTML = `
    <div id="tour-spot" class="pointer-events-none fixed rounded-md border-2 border-gold"></div>
    <div id="tour-card" class="pixel-frame fixed w-[min(22rem,calc(100vw-1.5rem))] bg-panel p-4 text-sm text-parch">
      <p id="tour-count" class="text-xs text-muted"></p>
      <p id="tour-title" class="mt-1 font-pixel text-lg text-ember"></p>
      <p id="tour-body" class="mt-2 leading-relaxed"></p>
      <div class="mt-4 flex items-center justify-between gap-2">
        <button id="tour-skip" class="btn bg-panel2 px-3 py-1.5 text-xs text-muted">Skip</button>
        <button id="tour-next" class="btn bg-wood px-4 py-1.5 font-pixel text-sm text-parch">Next</button>
      </div>
    </div>`;
  root.appendChild(layer);
  const $ = (id: string) => layer.querySelector<HTMLElement>(`#${id}`)!;
  const spot = $('tour-spot'), card = $('tour-card');

  let list: Step[] = [];
  let i = 0;

  const place = () => {
    const s = list[i];
    const el = s.target ? document.getElementById(s.target) : null;
    const box = el?.getBoundingClientRect();
    const r = box && box.width > 0 && box.height > 0 ? box : null; // hidden targets (e.g. touch controls on desktop) have no box
    const vw = window.innerWidth, vh = window.innerHeight;
    const cw = card.offsetWidth, ch = card.offsetHeight;
    if (r) {
      const pad = 6;
      Object.assign(spot.style, { left: `${r.left - pad}px`, top: `${r.top - pad}px`, width: `${r.width + pad * 2}px`, height: `${r.height + pad * 2}px` });
      // card goes on whichever side of the target has more room
      const below = r.bottom + 14 + ch < vh;
      const top = below ? r.bottom + 14 : Math.max(8, r.top - ch - 14);
      const left = Math.min(vw - cw - 8, Math.max(8, r.left + r.width / 2 - cw / 2));
      Object.assign(card.style, { left: `${left}px`, top: `${top}px` });
    } else {
      Object.assign(spot.style, { left: `${vw / 2}px`, top: `${vh / 2}px`, width: '0px', height: '0px' });
      Object.assign(card.style, { left: `${(vw - cw) / 2}px`, top: `${(vh - ch) / 2}px` });
    }
  };

  const render = () => {
    const s = list[i];
    $('tour-count').textContent = `${i + 1} / ${list.length}`;
    $('tour-title').textContent = s.title;
    $('tour-body').innerHTML = s.body;
    $('tour-next').textContent = i === 0 ? 'Start tour' : i === list.length - 1 ? 'Done' : 'Next';
    $('tour-skip').classList.toggle('invisible', i === list.length - 1);
    place();
    $('tour-next').focus();
  };

  const close = () => {
    layer.classList.add('hidden');
    localStorage.setItem(KEY, '1');
    bus.emit('modal', { open: false });
    window.removeEventListener('resize', place);
  };

  const start = () => {
    list = steps();
    i = 0;
    // the help panel must be open to be pointed at
    const body = document.getElementById('help-body');
    if (body?.classList.contains('hidden')) document.getElementById('help-toggle')?.click();
    layer.classList.remove('hidden');
    bus.emit('modal', { open: true });
    window.addEventListener('resize', place);
    render();
  };

  $('tour-next').onclick = () => (i < list.length - 1 ? (i++, render()) : close());
  $('tour-skip').onclick = close;
  layer.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowRight' || e.key === 'Enter') e.preventDefault(), $('tour-next').click();
  });

  if (!localStorage.getItem(KEY)) window.setTimeout(start, 900);
  return start;
}
