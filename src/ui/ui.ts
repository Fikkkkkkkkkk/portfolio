import { bus, isTyping, type ToolId } from '../bus';
import { setupTour } from './tour';
import { sound, type SoundPref } from '../game/audio';
import { DEFAULT_STYLE, STYLE_PARTS, type Style, loadStyle, saveStyle, stylePreview } from '../game/art/character';
import { type Achievement, achievements, contact, education, experience, profile, projects, skills, stations, type StationId } from '../data/portfolio';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

export function initUI(root: HTMLElement, icons: Record<string, string>) {
  root.innerHTML = `
    <div id="loading" class="fixed inset-0 z-50 grid place-items-center bg-night">
      <p class="font-pixel text-2xl text-ember animate-pulse">Generating world…</p>
    </div>

    <div id="help" class="pixel-frame fixed left-3 top-3 z-20 max-w-[22rem] bg-panel/90 p-3 text-sm text-parch backdrop-blur-sm">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="whitespace-nowrap font-pixel text-lg leading-tight text-ember">${esc(profile.short)}'s House</p>
          <p class="text-xs text-muted">${esc(profile.tagline)}</p>
        </div>
        <div class="flex items-center gap-1">
          <button id="env-day" class="btn grid h-8 w-8 place-items-center bg-panel2" title="Day / night (bed)" aria-label="Switch day or night"><img alt="" class="h-6 w-6"/></button>
          <button id="env-weather" class="btn grid h-8 w-8 place-items-center bg-panel2" title="Weather (weather station)" aria-label="Change the weather"><img alt="" class="h-6 w-6"/></button>
          <button id="snd-btn" class="btn grid h-8 w-8 place-items-center bg-panel2" title="Sound settings" aria-label="Sound settings" aria-expanded="false" aria-controls="snd-panel"><img alt="" class="h-6 w-6"/></button>
          <button id="help-toggle" class="btn h-8 bg-panel2 px-2 text-xs text-parch" aria-expanded="true" aria-controls="help-body">Hide</button>
        </div>
      </div>
      <div id="snd-panel" class="mt-2 hidden space-y-1.5 rounded border-2 border-[#2a1c12] bg-panel2 p-2 text-xs">
        <p class="font-pixel text-sm text-gold">Sound settings</p>
        <label class="flex items-center gap-2 font-semibold"><input type="checkbox" id="snd-master" class="h-3.5 w-3.5 accent-[#e0a040]"/>Sound — everything below</label>
        <div id="snd-list" class="space-y-1.5 border-l-2 border-[#2a1c12] pl-3">
        <label class="flex items-center gap-2"><input type="checkbox" data-snd="music" class="h-3.5 w-3.5 accent-[#e0a040]"/>Music — jukebox</label>
        <label class="flex items-center gap-2"><input type="checkbox" data-snd="fire" class="h-3.5 w-3.5 accent-[#e0a040]"/>Fire — fireplace &amp; campfire</label>
        <label class="flex items-center gap-2"><input type="checkbox" data-snd="clock" class="h-3.5 w-3.5 accent-[#e0a040]"/>Clock ticking</label>
        <label class="flex items-center gap-2"><input type="checkbox" data-snd="weather" class="h-3.5 w-3.5 accent-[#e0a040]"/>Weather — rain, wind &amp; thunder</label>
        <details class="group">
          <summary class="flex cursor-pointer list-none items-center gap-2">
            <input type="checkbox" id="snd-creatures" class="h-3.5 w-3.5 accent-[#e0a040]"/>Living creatures
            <span class="ml-auto text-muted transition group-open:rotate-90">▸</span>
          </summary>
          <div class="mt-1 space-y-1 border-l-2 border-[#2a1c12] pl-3">
            <label class="flex items-center gap-2"><input type="checkbox" data-snd="chicken" class="h-3.5 w-3.5 accent-[#e0a040]"/>Chickens</label>
            <label class="flex items-center gap-2"><input type="checkbox" data-snd="bird" class="h-3.5 w-3.5 accent-[#e0a040]"/>Birds</label>
            <label class="flex items-center gap-2"><input type="checkbox" data-snd="mouse" class="h-3.5 w-3.5 accent-[#e0a040]"/>Mice</label>
          </div>
        </details>
        </div>
      </div>
      <ul id="help-body" class="mt-2 space-y-1 text-xs text-parch/90">
        <li><b class="font-pixel text-gold">1–5</b> or the hotbar — walk to a station</li>
        <li><b class="font-pixel text-gold">Click</b> furniture to interact, or the ground to walk</li>
        <li><b class="font-pixel text-gold">A/D</b> or arrows — move · <b class="font-pixel text-gold">Space/W</b> — jump</li>
        <li>Walk into <b class="text-gold">stairs</b> to go up · hold <b class="font-pixel text-gold">S</b> while walking to pass them · <b class="font-pixel text-gold">S</b> standing still — drop down</li>
        <li>Grab a tool from the <b class="text-gold">rack</b>, then <b class="font-pixel text-gold">hold click</b> to mine · <b class="font-pixel text-gold">Q</b> stows it</li>
        <li>The <b class="text-gold">bed</b> (day/night), <b class="text-gold">weather station</b> and <b class="text-gold">jukebox</b> change the world · click the <b class="text-gold">clock</b> to hear it tick</li>
        <li>Click a <b class="text-gold">chair</b> or the <b class="text-gold">sofa</b> to sit · each room's <b class="text-gold">light switch</b> turns its lamps on and off</li>
        <li><button id="tour-btn" class="text-gold underline underline-offset-2">Replay the tour</button></li>
      </ul>
    </div>

    <div id="inventory" class="pixel-frame fixed right-3 top-3 z-20 hidden bg-panel/90 p-2 backdrop-blur-sm">
      <p class="mb-1 px-1 font-pixel text-xs text-muted">Inventory</p>
      <div id="inv-grid" class="grid grid-cols-4 gap-1"></div>
    </div>

    <div id="toasts" class="pointer-events-none fixed bottom-28 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2"></div>
    <div id="pickups" class="pointer-events-none fixed bottom-28 right-4 z-30 flex flex-col items-end gap-1"></div>

    <nav id="hotbar" aria-label="Stations" class="fixed bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-end gap-1.5 sm:gap-2">
      ${stations
        .map(
          (s, i) => `
        <button class="slot group relative grid h-12 w-12 place-items-center bg-panel/90 sm:h-16 sm:w-16" data-station="${s.id}" aria-label="${s.label} (${i + 1})">
          <span class="absolute left-1 top-0.5 font-pixel text-xs text-parch/80">${i + 1}</span>
          <img src="${icons[s.id]}" alt="" class="h-7 w-7 sm:h-9 sm:w-9" />
          <span class="pointer-events-none absolute -top-8 whitespace-nowrap rounded bg-black/80 px-2 py-0.5 font-pixel text-xs text-parch opacity-0 transition group-hover:opacity-100 group-focus-visible:opacity-100 [@media(pointer:coarse)]:hidden">${s.label}</span>
        </button>`,
        )
        .join('')}
      <div class="h-10 w-[3px] self-center rounded bg-wood-d/80 sm:mx-1 sm:h-12"></div>
      <button id="hand" class="slot group relative grid h-12 w-12 place-items-center bg-panel2/90 sm:h-16 sm:w-16" aria-label="Equipped tool">
        <span class="absolute left-1 top-0.5 font-pixel text-[10px] text-parch/70">Q</span>
        <img id="hand-img" alt="" class="hidden h-7 w-7 sm:h-9 sm:w-9" />
        <span id="hand-empty" class="font-pixel text-[10px] text-muted">hand</span>
        <span id="hand-label" class="pointer-events-none absolute -top-8 whitespace-nowrap rounded bg-black/80 px-2 py-0.5 font-pixel text-xs text-parch opacity-0 transition group-hover:opacity-100 [@media(pointer:coarse)]:hidden">Empty hand</span>
      </button>
    </nav>

    <div id="touch" class="pointer-events-none fixed inset-x-0 bottom-[4.25rem] z-20 hidden justify-between px-3">
      <div class="pointer-events-auto flex gap-1.5">
        <button data-touch="left" class="btn grid h-10 w-10 select-none place-items-center bg-panel/70 font-pixel text-base text-parch" aria-label="Move left">◀</button>
        <button data-touch="right" class="btn grid h-10 w-10 select-none place-items-center bg-panel/70 font-pixel text-base text-parch" aria-label="Move right">▶</button>
      </div>
      <div class="pointer-events-auto flex gap-1.5">
        <button data-touch="down" class="btn grid h-10 w-10 select-none place-items-center bg-panel/70 font-pixel text-base text-parch" aria-label="Drop down, or hold while walking to pass stairs">▼</button>
        <button data-touch="jump" class="btn grid h-10 w-10 select-none place-items-center bg-wood/80 font-pixel text-base text-parch" aria-label="Jump">▲</button>
      </div>
    </div>

    <div id="rotate" class="fixed inset-0 z-[60] hidden flex-col items-center justify-center gap-5 bg-night/95 p-8 text-center">
      <div class="h-20 w-12 animate-[spin_2.4s_ease-in-out_infinite] rounded-lg border-4 border-ember"></div>
      <p class="font-pixel text-2xl text-ember">Turn your phone sideways</p>
      <p class="max-w-xs text-sm text-parch/80">This portfolio is a little game, and it plays best in landscape.</p>
      <button id="rotate-play" class="btn hidden bg-wood px-4 py-2 text-parch">Play in landscape</button>
      <button id="rotate-skip" class="text-xs text-muted underline">Continue in portrait</button>
    </div>

    <button id="near-hint" type="button" class="fixed z-30 hidden -translate-x-1/2 -translate-y-full items-center gap-1.5 whitespace-nowrap rounded border-2 border-[#2a1c12] bg-black/80 px-2 py-1 font-pixel text-xs text-parch shadow-lg hover:border-gold">
      <kbd class="near-key rounded border border-parch/60 bg-panel2 px-1 text-[0.7rem] leading-4 text-gold">E</kbd><span id="near-text"></span>
    </button>
    <button id="use-btn" type="button" class="btn fixed bottom-[7.6rem] right-3 z-30 hidden h-14 min-w-14 max-w-[9rem] flex-col items-center justify-center rounded-full bg-gold/90 px-2 font-pixel text-[0.65rem] leading-tight text-[#2a1c12] shadow-lg" aria-label="Use the highlighted item">
      <span class="text-base leading-none">✋</span><span id="use-text" class="truncate"></span>
    </button>
        <div id="tooltip" class="pointer-events-none fixed z-40 hidden rounded border-2 border-[#2a1c12] bg-black/85 px-2 py-1 font-pixel text-sm text-parch shadow-lg"></div>

    <div id="modal-wrap" class="fixed inset-0 z-40 hidden items-center justify-center bg-black/55 p-3 backdrop-blur-[2px]">
      <div id="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title" class="pixel-frame modal-enter relative flex max-h-[86vh] w-full max-w-2xl flex-col bg-panel text-parch">
        <header class="flex items-center gap-3 border-b-2 border-[#2a1c12] bg-panel2 px-4 py-3">
          <img id="modal-icon" alt="" class="h-8 w-8" />
          <h2 id="modal-title" class="flex-1 font-pixel text-xl text-ember sm:text-2xl"></h2>
          <button id="modal-close" class="btn bg-[#a8323a] px-3 py-1 text-sm text-parch" aria-label="Close">Close ✕</button>
        </header>
        <div id="modal-body" class="scroll-thin overflow-y-auto px-4 py-4 sm:px-6"></div>
      </div>
    </div>
  `;

  const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
  const wrap = $('modal-wrap');
  const body = $('modal-body');
  const title = $('modal-title');
  const micon = $<HTMLImageElement>('modal-icon');
  const tooltip = $('tooltip');
  let modalOpen = false;
  let lastFocus: HTMLElement | null = null;

  // ---------------------------------------------------------------- help
  const helpBody = $('help-body');
  const helpToggle = $('help-toggle');
  const setHelp = (open: boolean) => {
    helpBody.classList.toggle('hidden', !open);
    helpToggle.textContent = open ? 'Hide' : 'Help';
    helpToggle.setAttribute('aria-expanded', String(open));
  };
  helpToggle.onclick = () => {
    const open = helpBody.classList.contains('hidden');
    setHelp(open);
    localStorage.setItem('help', open ? '1' : '0');
  };
  const savedHelp = localStorage.getItem('help');
  if (savedHelp === '0' || (savedHelp === null && (window.innerWidth < 640 || window.innerHeight < 500))) setHelp(false);

  // ---------------------------------------------------------------- hotbar
  const slots = [...document.querySelectorAll<HTMLButtonElement>('[data-station]')];
  const nav = (id: StationId) => {
    if (modalOpen) closeModal();
    bus.emit('nav', { station: id });
  };
  slots.forEach((b) => (b.onclick = () => nav(b.dataset.station as StationId)));
  bus.on('target', ({ station }) => {
    if (station) slots.forEach((b) => (b.dataset.active = String(b.dataset.station === station)));
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && modalOpen) {
      closeModal();
      return;
    }
    if (isTyping(e.target as Element)) return; // typing in a form
    const n = Number(e.key);
    if (n >= 1 && n <= stations.length && !e.ctrlKey && !e.metaKey && !e.altKey) nav(stations[n - 1].id);
  });

  // ---------------------------------------------------------------- hand slot
  const handImg = $<HTMLImageElement>('hand-img');
  const handEmpty = $('hand-empty');
  const handLabel = $('hand-label');
  const toolNames: Record<ToolId, string> = { pickaxe: 'Copper Pickaxe', axe: 'Iron Axe', goldpick: 'Gold Pickaxe' };
  bus.on('equip', ({ tool }) => {
    handImg.classList.toggle('hidden', !tool);
    handEmpty.classList.toggle('hidden', !!tool);
    if (tool) handImg.src = icons[`tool_${tool}`];
    handLabel.textContent = tool ? `${toolNames[tool]} — click or Q to stow` : 'Empty hand — grab a tool from the rack';
    $('hand').dataset.active = String(!!tool);
  });
  $('hand').onclick = () => bus.emit('stow', {});

  // ---------------------------------------------------------------- tooltip
  bus.on('hover', ({ text, x, y }) => {
    if (!text || modalOpen) {
      tooltip.classList.add('hidden');
      return;
    }
    tooltip.textContent = text;
    tooltip.classList.remove('hidden');
    const w = tooltip.offsetWidth;
    tooltip.style.left = `${Math.min(window.innerWidth - w - 8, x + 14)}px`;
    tooltip.style.top = `${Math.max(8, y - 34)}px`;
  });

  // ---------------------------------------------------------------- toasts & pickups
  const toasts = $('toasts');
  let lastToast = '';
  bus.on('toast', ({ text }) => {
    if (text === lastToast && toasts.childElementCount) return;
    lastToast = text;
    const el = document.createElement('div');
    el.className = 'toast-enter rounded border-2 border-[#2a1c12] bg-black/80 px-3 py-1.5 font-pixel text-sm text-parch shadow';
    el.textContent = text;
    toasts.appendChild(el);
    while (toasts.childElementCount > 3) toasts.firstElementChild!.remove();
    setTimeout(() => {
      el.style.transition = 'opacity 300ms';
      el.style.opacity = '0';
      setTimeout(() => el.remove(), 320);
    }, 2600);
  });

  const inv = new Map<string, { label: string; icon: string; count: number }>();
  const invGrid = $('inv-grid');
  const pickups = $('pickups');
  const pending = new Map<string, { el: HTMLElement; n: number; timer: number }>();
  bus.on('pickup', ({ item, label, icon }) => {
    const e = inv.get(item) ?? { label, icon, count: 0 };
    e.count++;
    inv.set(item, e);
    $('inventory').classList.remove('hidden');
    invGrid.innerHTML = [...inv.values()]
      .map(
        (v) => `<div class="slot relative grid h-10 w-10 place-items-center bg-panel2/90" title="${esc(v.label)}">
          <img src="${icons[v.icon]}" alt="${esc(v.label)}" class="h-6 w-6"/>
          <span class="absolute bottom-0 right-1 font-pixel text-[11px] text-parch">${v.count}</span></div>`,
      )
      .join('');
    // stacked pickup popup
    const p = pending.get(item);
    if (p) {
      p.n++;
      p.el.querySelector('span')!.textContent = `+${p.n} ${label}`;
      clearTimeout(p.timer);
      p.timer = window.setTimeout(() => fade(item), 1400);
    } else {
      const el = document.createElement('div');
      el.className = 'toast-enter flex items-center gap-2 rounded bg-black/70 px-2 py-1 font-pixel text-sm text-parch';
      el.innerHTML = `<img src="${icons[icon]}" class="h-5 w-5" alt=""/><span>+1 ${esc(label)}</span>`;
      pickups.appendChild(el);
      pending.set(item, { el, n: 1, timer: window.setTimeout(() => fade(item), 1400) });
    }
  });
  const fade = (item: string) => {
    const p = pending.get(item);
    if (!p) return;
    pending.delete(item);
    p.el.style.transition = 'opacity 300ms';
    p.el.style.opacity = '0';
    setTimeout(() => p.el.remove(), 320);
  };

  // ---------------------------------------------------------------- modals
  const chip = (t: string) => `<span class="rounded border border-wood/60 bg-panel2 px-2 py-0.5 font-pixel text-xs text-parch">${esc(t)}</span>`;
  const linkBtn = (href: string, label: string, cls = 'bg-wood') =>
    `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="btn inline-flex items-center gap-2 ${cls} px-3 py-1.5 text-sm text-parch no-underline">${esc(label)}</a>`;
  const navBtn = (id: StationId, label: string) =>
    `<button data-go="${id}" class="btn inline-flex items-center gap-2 bg-panel2 px-3 py-1.5 text-sm text-parch"><img src="${icons[id]}" class="h-5 w-5" alt=""/>${esc(label)}</button>`;

  const trophyCard = (a: Achievement) =>
    `<article class="flex items-start gap-4 rounded border-2 border-[#2a1c12] bg-panel2 p-4">
      <img src="${icons.achievements}" alt="" class="h-14 w-14 shrink-0"/>
      <div>
        <p class="font-pixel text-2xl text-gold">${esc(a.place)}</p>
        <h3 class="font-pixel text-lg text-parch">${esc(a.title)}</h3>
        ${a.detail ? `<p class="mt-1 text-sm text-parch/90">${esc(a.detail)}</p>` : ''}
        <p class="text-sm text-muted">${[a.team, a.year].filter(Boolean).map((v) => esc(String(v))).join(' · ')}</p>
      </div>
    </article>`;

  const views: Record<StationId, () => { title: string; html: string }> = {
    home: () => ({
      title: profile.name,
      html: `
        <div class="flex flex-col gap-5 sm:flex-row sm:items-start">
          <img src="${esc(profile.avatar)}" alt="Cartoon portrait of ${esc(profile.short)}" class="mx-auto h-36 w-36 shrink-0 rounded-md border-2 border-[#2a1c12] bg-panel2 object-cover sm:mx-0" />
          <div class="space-y-3">
            <p class="font-pixel text-lg text-gold">${esc(profile.tagline)}</p>
            <p class="leading-relaxed text-parch/90">${esc(profile.intro)}</p>
            <div class="flex flex-wrap gap-2 pt-1">${navBtn('projects', 'See projects')}${navBtn('skills', 'Skills')}${navBtn('contact', 'Contact')}</div>
          </div>
        </div>`,
    }),
    skills: () => ({
      title: 'Workshop — Skills',
      html: `
        <p class="mb-4 text-sm text-muted">The tools I craft with.</p>
        <div class="grid gap-4 sm:grid-cols-3">
          ${skills
            .map(
              (g) => `<section class="rounded border-2 border-[#2a1c12] bg-panel2 p-3">
                <h3 class="mb-2 font-pixel text-base text-ember">${esc(g.title)}</h3>
                <div class="flex flex-wrap gap-1.5">${g.items.map(chip).join('')}</div>
              </section>`,
            )
            .join('')}
        </div>`,
    }),
    projects: () => ({
      title: 'Storage Chests — Projects',
      html: `
        <p class="mb-4 text-sm text-muted">Each chest holds a project. Pick one to open it.</p>
        <div class="grid gap-3 sm:grid-cols-2">
          ${projects
            .map(
              (p) => `<button data-project="${p.id}" class="card slot flex items-start gap-3 bg-panel2 p-3 text-left">
                <img src="${p.chest === 'gold' ? icons.projects : icons.chest_wood ?? icons.projects}" alt="" class="mt-0.5 h-9 w-9 shrink-0"/>
                <span>
                  <span class="block font-pixel text-base text-parch">${esc(p.title)}</span>
                  <span class="mt-0.5 block text-xs text-muted">${esc(p.stack.join(' · '))}</span>
                </span>
              </button>`,
            )
            .join('')}
        </div>`,
    }),
    achievements: () => ({
      title: 'Trophy Shelf — Achievements',
      html: achievements.map(trophyCard).join(''),
    }),
    contact: () => ({
      title: 'Mailbox — Contact & CV',
      html: `
        <div class="space-y-4">
          <div class="flex flex-wrap gap-2">
            ${linkBtn(contact.github, `GitHub · ${contact.githubHandle}`, 'bg-[#2b2f3a]')}
            ${linkBtn(contact.linkedin, 'LinkedIn', 'bg-[#2f5d8a]')}
            ${contact.email ? linkBtn(`mailto:${contact.email}`, `Email · ${contact.email}`, 'bg-wood') : ''}
            ${contact.cv ? linkBtn(contact.cv, 'Download CV', 'bg-[#4e7a3c]') : ''}
          </div>
          <form id="contact-form" class="space-y-3 rounded border-2 border-[#2a1c12] bg-panel2 p-4">
            <p class="font-pixel text-base text-ember">Leave me a message</p>
            <label class="block text-xs text-muted">Your name
              <input name="name" required maxlength="100" autocomplete="name" class="mt-1 w-full rounded border-2 border-[#2a1c12] bg-panel px-2 py-1.5 text-sm text-parch focus:border-gold focus:outline-none"/></label>
            <label class="block text-xs text-muted">Your email (so I can reply)
              <input name="email" type="email" required maxlength="200" autocomplete="email" class="mt-1 w-full rounded border-2 border-[#2a1c12] bg-panel px-2 py-1.5 text-sm text-parch focus:border-gold focus:outline-none"/></label>
            <label class="block text-xs text-muted">Message
              <textarea name="message" required minlength="10" maxlength="4000" rows="4" class="mt-1 w-full rounded border-2 border-[#2a1c12] bg-panel px-2 py-1.5 text-sm text-parch focus:border-gold focus:outline-none"></textarea></label>
            <input name="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="hidden"/>
            <div class="flex flex-wrap items-center gap-3">
              <button type="submit" class="btn bg-wood px-4 py-1.5 font-pixel text-sm text-parch">Post it</button>
              <p id="contact-status" role="status" class="text-xs text-parch/90"></p>
            </div>
          </form>
        </div>`,
    }),
  };

  /** The mailbox form posts to the Pages Function in functions/api/contact.ts, which emails it on. */
  function wireContactForm() {
    const form = document.getElementById('contact-form') as HTMLFormElement | null;
    if (!form) return;
    const status = form.querySelector<HTMLElement>('#contact-status')!;
    const btn = form.querySelector<HTMLButtonElement>('button[type=submit]')!;
    form.onsubmit = async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      btn.disabled = true;
      status.textContent = 'Sending…';
      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        });
        const body = (await res.json().catch(() => ({}))) as { error?: string };
        if (!res.ok) throw new Error(body.error);
        form.reset();
        status.textContent = "Posted! Thanks — I'll reply by email.";
      } catch (err) {
        const fallback = "Couldn't send right now — try GitHub or LinkedIn above.";
        status.textContent = err instanceof TypeError ? fallback : (err as Error).message || fallback; // TypeError = offline
      } finally {
        btn.disabled = false;
      }
    };
  }

  const entry = (e: { title: string; place: string; period: string; notes: string[] }) =>
    `<article class="rounded border-2 border-[#2a1c12] bg-panel2 p-4">
      <h3 class="font-pixel text-lg text-ember">${esc(e.title)}</h3>
      <p class="text-parch/90">${esc(e.place)}</p>
      ${e.period ? `<p class="text-sm text-muted">${esc(e.period)}</p>` : ''}
      ${e.notes.length ? `<ul class="mt-2 list-inside list-[square] text-sm text-parch/85 marker:text-ember">${e.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    </article>`;
  const educationView = () => ({ title: 'Bookshelf — Education', html: education.map(entry).join('') });
  const experienceView = () => ({ title: 'Bookshelf — Experience', html: experience.map(entry).join('') });
  // the humanoid robot in the trophy room: just the robotics award
  const robotView = () => ({ title: 'Humanoid Robot — ARC 2026', html: achievements.filter((a) => a.robot).map(trophyCard).join('') });

  const projectView = (id: string) => {
    const p = projects.find((x) => x.id === id)!;
    return {
      title: p.title,
      html: `
        ${p.image ? `<img src="${esc(p.image)}" alt="Screenshot of ${esc(p.title)}" class="mb-4 w-full rounded border-2 border-[#2a1c12]" loading="lazy"/>` : ''}
        ${p.period ? `<p class="mb-1 text-sm text-muted">${esc(p.period)}</p>` : ''}
        <p class="mb-3 leading-relaxed text-parch/90">${esc(p.summary)}</p>
        <ul class="mb-4 list-inside list-[square] space-y-1 text-sm text-parch/85 marker:text-ember">${p.details.map((d) => `<li>${esc(d)}</li>`).join('')}</ul>
        <div class="mb-4 flex flex-wrap gap-1.5">${p.stack.map(chip).join('')}</div>
        <div class="flex flex-wrap gap-2">
          ${p.repo ? linkBtn(p.repo, 'Source code', 'bg-[#2b2f3a]') : ''}
          ${p.live ? linkBtn(p.live, 'Live demo', 'bg-[#4e7a3c]') : ''}
          <button data-view="projects" class="btn bg-panel2 px-3 py-1.5 text-sm text-parch">← All projects</button>
        </div>`,
    };
  };

  function openModal(view: { title: string; html: string }, icon: string) {
    if (!modalOpen) lastFocus = document.activeElement as HTMLElement;
    title.textContent = view.title;
    body.innerHTML = view.html;
    micon.src = icon;
    tooltip.classList.add('hidden');
    wrap.classList.remove('hidden');
    wrap.classList.add('flex');
    const m = $('modal');
    m.classList.remove('modal-enter');
    void m.offsetWidth;
    m.classList.add('modal-enter');
    modalOpen = true;
    bus.emit('modal', { open: true });
    $('modal-close').focus();

    body.querySelectorAll<HTMLButtonElement>('[data-project]').forEach(
      (b) => (b.onclick = () => openModal(projectView(b.dataset.project!), icons.projects)),
    );
    body.querySelectorAll<HTMLButtonElement>('[data-go]').forEach((b) => (b.onclick = () => nav(b.dataset.go as StationId)));
    body.querySelectorAll<HTMLButtonElement>('[data-view]').forEach((b) => {
      const id = b.dataset.view as StationId;
      b.onclick = () => openModal(views[id](), icons[id]);
    });
  }

  function closeModal() {
    wrap.classList.add('hidden');
    wrap.classList.remove('flex');
    modalOpen = false;
    bus.emit('modal', { open: false });
    slots.forEach((b) => (b.dataset.active = 'false'));
    lastFocus?.focus?.();
    (document.querySelector('#game canvas') as HTMLElement | null)?.focus?.();
  }

  $('modal-close').onclick = closeModal;
  wrap.addEventListener('mousedown', (e) => {
    if (e.target === wrap) closeModal();
  });

  // ---------------------------------------------------------------- wardrobe (outfit picker)
  let style: Style = loadStyle();
  function openWardrobe() {
    const rows = STYLE_PARTS.map(
      (p) => `<div class="flex items-center gap-2">
        <span class="w-24 shrink-0 text-sm text-muted">${p.label}</span>
        <button data-wd="${p.key}" data-d="-1" class="btn grid h-8 w-8 place-items-center bg-panel2 text-parch" aria-label="Previous ${p.label.toLowerCase()}">◀</button>
        <span data-wd-name="${p.key}" class="flex-1 text-center font-pixel text-parch"></span>
        <button data-wd="${p.key}" data-d="1" class="btn grid h-8 w-8 place-items-center bg-panel2 text-parch" aria-label="Next ${p.label.toLowerCase()}">▶</button>
      </div>`,
    );
    openModal(
      {
        title: 'Wardrobe — Your style',
        html: `<div class="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
          <div class="grid shrink-0 place-items-center rounded border-2 border-[#2a1c12] bg-panel2 px-6 py-4">
            <img id="wd-preview" alt="Preview of your character" style="width:80px;height:200px;image-rendering:pixelated" />
          </div>
          <div class="w-full space-y-2">
            ${rows.join('')}
            <div class="flex flex-wrap items-center gap-3 pt-3">
              <button id="wd-reset" class="btn bg-wood px-3 py-1.5 text-sm text-parch">Reset to default</button>
              <span class="text-xs text-muted">Saved on this device. Glasses and face stay the same.</span>
            </div>
          </div>
        </div>`,
      },
      icons.wardrobe,
    );
    const render = () => {
      ($('wd-preview') as HTMLImageElement).src = stylePreview(style);
      for (const p of STYLE_PARTS) body.querySelector(`[data-wd-name="${p.key}"]`)!.textContent = p.names[style[p.key]];
    };
    const commit = () => {
      saveStyle(style);
      bus.emit('style', { style });
      render();
    };
    body.querySelectorAll<HTMLButtonElement>('[data-wd]').forEach((b) => {
      b.onclick = () => {
        const part = STYLE_PARTS.find((p) => p.key === b.dataset.wd)!;
        const n = part.names.length;
        style = { ...style, [part.key]: (style[part.key] + Number(b.dataset.d) + n) % n };
        commit();
      };
    });
    $('wd-reset').onclick = () => {
      style = { ...DEFAULT_STYLE };
      commit();
    };
    render();
  }

  bus.on('open', ({ modal, projectId }) => {
    if (modal === 'project') openModal(projectView(projectId!), icons.projects);
    else if (modal === 'education') openModal(educationView(), icons.education);
    else if (modal === 'experience') openModal(experienceView(), icons.education);
    else if (modal === 'robot') openModal(robotView(), icons.achievements);
    else if (modal === 'wardrobe') openWardrobe();
    else {
      // already showing (e.g. opened by a click, then again when the walk arrives): keep what was typed
      if (modalOpen && title.textContent === views[modal]().title) return;
      openModal(views[modal](), icons[modal]);
      if (modal === 'contact') wireContactForm();
      slots.forEach((b) => (b.dataset.active = String(b.dataset.station === modal)));
    }
  });

  // ---------------------------------------------------------------- sleep transition
  const sleepCss = document.createElement('style');
  sleepCss.textContent = `
    @keyframes sl-fade { 0% { opacity: 0 } 22% { opacity: 1 } 78% { opacity: 1 } 100% { opacity: 0 } }
    @keyframes sl-dawn { 0%, 45% { opacity: 0 } 70%, 100% { opacity: 1 } }
    @keyframes sl-arc { 0% { transform: translate(-90px, 40px) } 50% { transform: translate(0, -24px) } 100% { transform: translate(90px, 40px) } }
    @keyframes sl-z { 0% { opacity: 0; transform: translate(0, 0) scale(.7) } 30% { opacity: 1 } 100% { opacity: 0; transform: translate(26px, -60px) scale(1.2) } }
    @keyframes sl-stars { 0%, 45% { opacity: 1 } 70%, 100% { opacity: 0 } }
    @keyframes sl-twinkle { 0%, 100% { opacity: .2 } 50% { opacity: 1 } }
  `;
  document.head.appendChild(sleepCss);
  const sleepEl = document.createElement('div');
  sleepEl.className = 'pointer-events-auto fixed inset-0 z-[60] hidden select-none overflow-hidden';
  sleepEl.setAttribute('aria-live', 'polite');
  root.appendChild(sleepEl);
  bus.on('sleep', ({ toNight, ms }) => {
    const stars = Array.from({ length: 40 }, (_, i) => {
      const x = (i * 37.3) % 100, y = (i * 53.7) % 70, d = (i % 5) * 0.3;
      return `<i style="position:absolute;left:${x}%;top:${y}%;width:3px;height:3px;background:#fff;animation:sl-twinkle 1.4s ${d}s infinite"></i>`;
    }).join('');
    const zs = [0, 1, 2]
      .map((i) => `<span class="font-pixel text-parch" style="position:absolute;left:${i * 14}px;bottom:0;font-size:${16 + i * 6}px;animation:sl-z 1.2s ${i * 0.35}s infinite both">Z</span>`)
      .join('');
    // falling asleep at night ends in a sunrise; napping by day ends in a dusky evening
    const dawn = toNight ? 'linear-gradient(#2a1d4a, #b0507a 70%, #f0a060)' : 'linear-gradient(#3a6fb0, #f2b36a 75%, #ffd88a)';
    sleepEl.innerHTML = `
      <div style="position:absolute;inset:0;background:linear-gradient(#05071a,#141a44 70%,#23285a)"></div>
      <div style="position:absolute;inset:0;background:${dawn};animation:sl-dawn ${ms}ms both"></div>
      <div style="position:absolute;inset:0;animation:sl-stars ${ms}ms both">${stars}</div>
      <div style="position:absolute;left:calc(50% - 28px);top:calc(42% - 28px);width:56px;height:56px;animation:sl-arc ${ms}ms ease-in-out both">
        <img src="${toNight ? icons.moon : icons.sun}" alt="" style="width:56px;height:56px;max-width:none;image-rendering:pixelated"/>
      </div>
      <div style="position:absolute;left:calc(50% + 40px);top:58%;width:60px;height:70px">${zs}</div>
      <p class="font-pixel text-parch" style="position:absolute;left:0;right:0;top:66%;text-align:center;font-size:14px;letter-spacing:.05em">
        ${toNight ? 'Sleeping until night…' : 'Sleeping until morning…'}
      </p>`;
    sleepEl.style.animation = `sl-fade ${ms}ms ease-in-out both`;
    sleepEl.classList.remove('hidden');
    window.setTimeout(() => sleepEl.classList.add('hidden'), ms);
  });

  // ---------------------------------------------------------------- environment toggles
  const envDay = $('env-day'), envWeather = $('env-weather');
  envDay.onclick = () => bus.emit('toggle', { toggle: 'daynight' });
  envWeather.onclick = () => bus.emit('toggle', { toggle: 'weather' });
  // ---------------------------------------------------------------- sound settings
  const sndBtn = $('snd-btn'), sndPanel = $('snd-panel'), creaturesBox = $<HTMLInputElement>('snd-creatures');
  const sndBoxes = [...sndPanel.querySelectorAll<HTMLInputElement>('[data-snd]')];
  const CREATURES: SoundPref[] = ['chicken', 'bird', 'mouse'];
  sndBtn.onclick = () => {
    const open = sndPanel.classList.toggle('hidden') === false;
    sndBtn.setAttribute('aria-expanded', String(open));
  };
  const syncCreatures = () => {
    const on = CREATURES.filter((k) => sound.prefs[k]).length;
    creaturesBox.checked = on === CREATURES.length;
    creaturesBox.indeterminate = on > 0 && on < CREATURES.length;
  };
  for (const b of sndBoxes) {
    const k = b.dataset.snd!;
    b.checked = sound.prefs[k as SoundPref];
    b.onchange = () => {
      if (k === 'clock') bus.emit('toggle', { toggle: 'clock' }); // also flips the in-world clock
      else sound.setPref(k as SoundPref, b.checked);
      syncCreatures();
    };
  }
  const master = $<HTMLInputElement>('snd-master');
  master.onchange = () => bus.emit('toggle', { toggle: 'sound' });
  creaturesBox.onclick = (e) => e.stopPropagation(); // ticking the box must not open/close the dropdown
  creaturesBox.onchange = () => {
    for (const k of CREATURES) sound.setPref(k, creaturesBox.checked);
    for (const b of sndBoxes) if (CREATURES.includes(b.dataset.snd as SoundPref)) b.checked = creaturesBox.checked;
  };
  syncCreatures();

  const weatherNames = ['Clear', 'Rain', 'Storm', 'Snow', 'Windy'];
  bus.on('env', ({ day, weather, sound: soundOn, music, clock }) => {
    sndPanel.querySelector<HTMLInputElement>('[data-snd=clock]')!.checked = clock;
    sndPanel.querySelector<HTMLInputElement>('[data-snd=music]')!.checked = music;
    master.checked = soundOn;
    $('snd-list').style.opacity = soundOn ? '1' : '0.5';
    sndBtn.querySelector('img')!.src = soundOn ? icons.sound_on : icons.sound_off;
    sndBtn.title = soundOn ? 'Sound on — click for sound settings' : 'Sound off — click to turn it on or pick sounds';
    envDay.querySelector('img')!.src = day ? icons.sun : icons.moon;
    envDay.title = day ? 'Daytime — click for night' : 'Night — click for day';
    envWeather.querySelector('img')!.src = icons[`weather${weather}`];
    envWeather.title = `Weather: ${weatherNames[weather]} — click to change`;
  });

  // ---------------------------------------------------------------- touch controls
  const coarse = window.matchMedia('(pointer: coarse)');
  const touchBar = $('touch');
  const showTouch = () => {
    touchBar.classList.toggle('hidden', !coarse.matches);
    touchBar.classList.toggle('flex', coarse.matches);
  };
  showTouch();
  coarse.addEventListener('change', showTouch);
  document.querySelectorAll<HTMLButtonElement>('[data-touch]').forEach((b) => {
    const key = b.dataset.touch as 'left' | 'right' | 'jump' | 'down';
    const set = (down: boolean) => (e: Event) => {
      e.preventDefault();
      b.dataset.active = String(down);
      bus.emit('touch', { key, down });
    };
    b.addEventListener('pointerdown', set(true));
    for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(ev, set(false));
    b.addEventListener('contextmenu', (e) => e.preventDefault());
  });

  // ---------------------------------------------------------------- the usable item next to the player
  const nearHint = $('near-hint'), nearText = $('near-text'), useBtn = $('use-btn'), useText = $('use-text');
  nearHint.onclick = useBtn.onclick = () => bus.emit('use', {});
  bus.on('near', ({ text, x, y }) => {
    const show = !!text && !modalOpen;
    const touch = coarse.matches;
    nearHint.classList.toggle('hidden', !show);
    nearHint.classList.toggle('flex', show);
    nearHint.querySelector('.near-key')!.classList.toggle('hidden', touch);
    useBtn.classList.toggle('hidden', !show || !touch);
    useBtn.classList.toggle('flex', show && touch);
    if (!show) return;
    nearText.textContent = text;
    useText.textContent = text!.split(' — ')[0];
    nearHint.style.left = `${Math.max(nearHint.offsetWidth / 2 + 6, Math.min(window.innerWidth - nearHint.offsetWidth / 2 - 6, x))}px`;
    nearHint.style.top = `${Math.max(nearHint.offsetHeight + 6, y - 8)}px`;
  });

  // ---------------------------------------------------------------- landscape on phones
  const rotate = $('rotate');
  const portrait = window.matchMedia('(orientation: portrait)');
  let skipRotate = false;
  const orientationApi = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  const canLock = !!document.documentElement.requestFullscreen && typeof orientationApi?.lock === 'function';
  const playBtn = $('rotate-play');
  playBtn.classList.toggle('hidden', !canLock);
  const checkRotate = () => {
    const show = coarse.matches && portrait.matches && !skipRotate;
    rotate.classList.toggle('hidden', !show);
    rotate.classList.toggle('flex', show);
  };
  checkRotate();
  portrait.addEventListener('change', checkRotate);
  playBtn.onclick = async () => {
    try {
      await document.documentElement.requestFullscreen();
      await orientationApi.lock?.('landscape');
    } catch {
      /* not supported (e.g. iPhone Safari): the message stays until the phone is turned */
    }
    checkRotate();
  };
  $('rotate-skip').onclick = () => {
    skipRotate = true;
    checkRotate();
  };

  bus.on('ready', () => {
    const l = $('loading');
    l.style.transition = 'opacity 400ms';
    l.style.opacity = '0';
    setTimeout(() => l.remove(), 420);
  });

  // ---------------------------------------------------------------- first-visit tour
  const startTour = setupTour(root, () => coarse.matches);
  $('tour-btn').onclick = () => startTour();
}
