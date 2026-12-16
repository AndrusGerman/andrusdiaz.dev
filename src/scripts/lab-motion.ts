import { drawAura, type AuraPointer } from './aura-scene';
import { drawEncounter, nextEncounter } from './lab-canvas';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};
const root = document.documentElement;
const header = document.querySelector('header')!;
const reduce = () => root.dataset.motion === 'reduced';

type Seek = (progress: number, instant?: boolean) => void;

function poker(panel: HTMLElement, seek: Seek) {
  const cards = panel.querySelectorAll<HTMLButtonElement>('.deal-card');
  const label = panel.querySelector<HTMLElement>('[data-deal]')!;
  let vote: string | undefined;
  const reset = () => {
    vote = undefined;
    cards.forEach((card) => card.setAttribute('aria-pressed', 'false'));
  };
  cards.forEach((card) => {
    card.addEventListener('click', () => {
      const selected = vote === card.dataset.vote;
      reset();
      if (!selected) {
        vote = card.dataset.vote;
        card.setAttribute('aria-pressed', 'true');
      }
      seek(1);
    });
  });
  panel.querySelector('[data-redeal]')!.addEventListener('click', () => {
    reset();
    seek(0, true);
    seek(1);
  });
  return (p: number) => {
    const fan = smooth(p / 0.44);
    const line = smooth((p - 0.44) / 0.52);
    cards.forEach((card, i) => {
      const offset = i - 2;
      const dealt = smooth((p - i * 0.046) / 0.4);
      const flip = smooth((p - 0.33 - i * 0.072) / 0.29);
      const x = offset * (-110 * (1 - dealt) - 34 * dealt * (1 - line));
      const y = (offset * offset * 5 - 11) * fan * (1 - line) - 18 * Math.sin(flip * Math.PI);
      const angle = offset * (3 + 10 * dealt) * (1 - line);
      card.style.transform = `translate(${x}%, ${y}%) rotateZ(${angle}deg) rotateY(${(1 - flip) * 180}deg)`;
    });
    const state = vote
      ? 'TU VOTO · ' + vote
      : p < 0.38
        ? 'REPARTO'
        : p < 0.9
          ? 'REVELANDO VOTOS'
          : 'ELIGE TU CARTA';
    if (label.textContent !== state) label.textContent = state;
  };
}

function prepareCanvas(panel: HTMLElement, seek: Seek) {
  const canvas = panel.querySelector('canvas')!;
  const ctx = canvas.getContext('2d');
  const range = panel.querySelector<HTMLInputElement>('[data-scrub]')!;
  const action = panel.querySelector<HTMLButtonElement>('[data-step]')!;
  if (!ctx) {
    range.parentElement!.hidden = true;
    return () => {};
  }
  const isAura = panel.dataset.reel === 'aura';
  let at = 0;
  const next = () => {
    at = isAura ? ([0.25, 0.5, 0.75, 1].find((stop) => stop > at + 0.01) ?? 0) : nextEncounter(at);
    seek(at, !isAura && at === 0);
  };
  range.addEventListener('input', () => {
    at = range.valueAsNumber / 1000;
    seek(at, true);
  });
  action.addEventListener('click', next);
  canvas.addEventListener('click', next);
  const pointer: AuraPointer = { x: 490, y: 400, strength: 0 };
  const target = { ...pointer };
  const score = panel.querySelector<HTMLElement>('[data-kills]');
  const sprites = new Image();
  if (isAura) {
    canvas.parentElement!.classList.add('is-ready');
    const point = (e: PointerEvent) => {
      if (!e.isPrimary || reduce()) return;
      const rect = canvas.getBoundingClientRect();
      target.x = clamp((e.clientX - rect.left) / rect.width) * canvas.width;
      target.y = clamp((e.clientY - rect.top) / rect.height) * canvas.height;
      target.strength = 1;
    };
    canvas.addEventListener('pointerdown', point);
    canvas.addEventListener('pointermove', point);
    for (const event of ['pointerleave', 'pointercancel', 'pointerup']) {
      canvas.addEventListener(event, () => {
        target.strength = 0;
      });
    }
  } else {
    const observer = new IntersectionObserver(
      ([entry], io) => {
        if (!entry.isIntersecting) return;
        sprites.src = canvas.dataset.sprites!;
        io.disconnect();
      },
      { rootMargin: '750px' },
    );
    sprites.onload = () => {
      drawEncounter(ctx, at, sprites);
    };
    sprites.onerror = () => {
      range.parentElement!.hidden = true;
      canvas.hidden = true;
      const fallback = new Image();
      fallback.src = '/projects/cronicas-slime.png';
      fallback.alt = 'Vista de la partida de Crónicas del Slime';
      canvas.after(fallback);
    };
    observer.observe(panel);
  }
  return (p: number, time: number, blend: number, playing: boolean) => {
    if (!playing) at = p;
    const value = Math.round(p * 1000);
    if (range.valueAsNumber !== value) range.valueAsNumber = value;
    const percent = Math.round(p * 100) + ' %';
    let description = percent;
    if (isAura) {
      pointer.x += (target.x - pointer.x) * blend;
      pointer.y += (target.y - pointer.y) * blend;
      pointer.strength = reduce() ? 0 : pointer.strength + (target.strength - pointer.strength) * blend;
      drawAura(ctx, p, time, pointer);
    } else if (score) {
      const count = drawEncounter(ctx, p, sprites, time);
      const status = count === 4 ? 'VICTORIA · 4 / 4' : count + ' / 4';
      description = percent + ', criaturas derrotadas: ' + count + ' de 4';
      if (score.textContent !== status) score.textContent = status;
      const caption = p >= 0.99 ? 'Reiniciar ↻' : count === 4 ? 'Avanzar →' : 'Atacar →';
      if (action.textContent !== caption) action.textContent = caption;
    }
    if (range.getAttribute('aria-valuetext') !== description) range.setAttribute('aria-valuetext', description);
  };
}

function makeReel(panel: HTMLElement) {
  const frame = panel.querySelector<HTMLElement>('.reel-frame')!;
  const art = panel.querySelector<HTMLElement>('.reel-art')!;
  const isPoker = panel.dataset.reel === 'poker';
  const render = isPoker ? poker(panel, seek) : prepareCanvas(panel, seek);
  let progress = -1,
    start = 0,
    travel = 1,
    lastHeight = 0,
    elapsed = 0,
    lastDraw = -1;
  let manual: { anchor: number; value: number } | undefined;
  let tween: { from: number; to: number; start: number; ms: number } | undefined;
  let dirty = true;
  const resting = panel.dataset.reel === 'slime' ? 0 : 1;
  const scrollPosition = () => clamp((-panel.getBoundingClientRect().top - start + 44) / (travel + 32));

  function seek(value: number, instant = false) {
    const from = Math.max(0, progress);
    manual = { anchor: scrollPosition(), value };
    tween =
      instant || reduce()
        ? undefined
        : {
            from,
            to: value,
            start: performance.now(),
            ms: isPoker ? 920 * Math.max(0.28, Math.abs(from - value)) : 870,
          };
    if (!tween) progress = value;
    dirty = true;
    requestUpdate();
  }

  function measure() {
    const available = innerHeight - header.offsetHeight;
    const spare = available - frame.offsetHeight;
    const stacked = matchMedia('(max-width: 1099px)').matches;
    let top = header.offsetHeight + spare / 2;
    // In a stacked layout let complete paragraphs scroll away before holding
    // the scene, rather than pinning a line halfway behind the fixed header.
    if (stacked && spare < 30 && frame.offsetParent) {
      top = header.offsetHeight + spare - 16;
      const blocks = frame.querySelectorAll<HTMLElement>('p,h3,h4,.lab-tech,.lab-action,.lab-code,.reel-art');
      let previousEnd = 0;
      for (const block of blocks) {
        if (!block.offsetHeight) continue;
        let y = block.offsetTop;
        for (
          let el = block.offsetParent as HTMLElement | null;
          el && el !== frame;
          el = el.offsetParent as HTMLElement | null
        )
          y += el.offsetTop;
        const gap = y - previousEnd;
        if (spare + y >= 30 && gap >= 12) {
          top = header.offsetHeight - y + Math.min(18, gap - 8);
          break;
        }
        previousEnd = Math.max(previousEnd, y + block.offsetHeight);
      }
    }
    const pad = parseFloat(getComputedStyle(panel).paddingTop);
    const length = panel.dataset.reel === 'slime' ? 1.72 : isPoker ? 0.85 : 1.28;
    travel = Math.round(Math.max(460, available) * length);
    panel.style.setProperty('--travel', travel + 'px');
    panel.style.setProperty('--hold', top + 'px');
    start = pad - top;
    lastHeight = innerHeight;
    dirty = true;
  }

  function update(now: number, delta: number) {
    if (lastHeight !== innerHeight) measure();
    const rect = art.getBoundingClientRect();
    if (rect.top > innerHeight + 50 || rect.bottom < -50) {
      progress = -1;
      tween = manual = undefined;
      return false;
    }
    const paused = reduce();
    const natural = scrollPosition();
    let target = paused ? resting : natural;
    // A tap or a scrub changes only this scene. On subsequent scroll, interpolate
    // from that point to the nearest exit so the user's gesture stays continuous.
    if (manual) {
      const { anchor, value } = manual;
      const offset = natural - anchor;
      if (paused || Math.abs(offset) < 0.003) target = value;
      else {
        tween = undefined;
        target = offset > 0 ? value + ((1 - value) * offset) / (1 - anchor) : (value * natural) / anchor;
        if (natural === 0 || natural === 1) manual = undefined;
      }
    }
    const previous = progress;
    const blend = 1 - Math.exp(-delta / 75);
    if (tween && !paused) {
      const t = clamp((now - tween.start) / tween.ms);
      progress = tween.from + (tween.to - tween.from) * smooth(t);
      if (t === 1) tween = undefined;
    } else {
      progress =
        progress < 0 || paused || Math.abs(progress - target) < 0.0004
          ? target
          : progress + (target - progress) * blend;
    }
    const running = !paused && !isPoker && rect.top < innerHeight && rect.bottom > header.offsetHeight;
    const changed = dirty || previous !== progress;
    if (running) elapsed += delta / 1000;
    if (changed || (running && now - lastDraw >= 32)) {
      if (changed) panel.style.setProperty('--progress', String(progress));
      render(progress, paused ? 0 : elapsed, 1 - Math.exp(-(now - lastDraw) / 80), !!tween);
      lastDraw = now;
      dirty = false;
    }
    return running || !!tween || progress !== target;
  }
  function reset() {
    tween = manual = undefined;
    progress = -1;
    measure();
  }
  new ResizeObserver(() => {
    measure();
    requestUpdate();
  }).observe(frame);
  return { measure, update, reset };
}

const reels = Array.from(document.querySelectorAll<HTMLElement>('[data-reel]'), makeReel);
let raf = 0,
  previous = 0;
function tick(now: number) {
  const delta = previous ? Math.min(80, now - previous) : 16;
  previous = now;
  raf = 0;
  let active = false;
  for (const reel of reels) if (reel.update(now, delta)) active = true;
  if (active) requestUpdate();
  else previous = 0;
}
function requestUpdate() {
  if (!raf && !document.hidden) raf = requestAnimationFrame(tick);
}
function measureAll() {
  for (const reel of reels) reel.measure();
  requestUpdate();
}
new MutationObserver(() => {
  for (const reel of reels) reel.reset();
  requestUpdate();
}).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
window.addEventListener('scroll', requestUpdate, { passive: true });
window.addEventListener('resize', measureAll, { passive: true });
window.addEventListener('pageshow', measureAll);
document.addEventListener('visibilitychange', requestUpdate);
document.fonts.ready.then(measureAll);
measureAll();

document.querySelectorAll<HTMLElement>('.exhibit-media').forEach((media) => {
  media.addEventListener('pointermove', (event) => {
    if (reduce() || event.pointerType !== 'mouse') return;
    const box = media.getBoundingClientRect();
    media.style.setProperty('--mx', event.clientX - box.left + 'px');
    media.style.setProperty('--my', event.clientY - box.top + 'px');
  });
});
