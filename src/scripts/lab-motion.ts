import { drawAura, drawEncounter } from './lab-canvas';

const clamp = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (n: number) => {
  const t = clamp(n);
  return t * t * (3 - 2 * t);
};
const root = document.documentElement;
const header = document.querySelector('header')!;
const reduce = () => root.dataset.motion === 'reduced';

function makeRenderer(panel: HTMLElement) {
  const type = panel.dataset.reel;
  if (type === 'poker') {
    const cards = panel.querySelectorAll<HTMLElement>('.deal-card');
    const label = panel.querySelector<HTMLElement>('[data-deal]')!;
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
        card.style.transform =
          'translate(' + x + '%,' + y + '%) rotateZ(' + angle + 'deg) rotateY(' + (1 - flip) * 180 + 'deg)';
      });
      const state = p < 0.38 ? 'REPARTO' : p < 0.9 ? 'REVELANDO VOTOS' : '1 · 2 · 3 · 5 · 8';
      if (label.textContent !== state) label.textContent = state;
    };
  }
  const canvas = panel.querySelector('canvas')!;
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  if (type === 'aura') {
    canvas.parentElement!.classList.add('is-ready');
    return (p: number) => drawAura(ctx, p);
  }
  const image = new Image();
  const score = panel.querySelector<HTMLElement>('[data-kills]')!;
  let last = 0;
  image.onload = () => drawEncounter(ctx, last, image);
  const observer = new IntersectionObserver(
    ([entry], io) => {
      if (!entry.isIntersecting) return;
      image.src = canvas.dataset.sprites!;
      io.disconnect();
    },
    { rootMargin: '700px' },
  );
  observer.observe(panel);
  return (p: number) => {
    last = p;
    const defeated = drawEncounter(ctx, p, image);
    const status = defeated === 4 ? 'VICTORIA · 4 / 4' : defeated + ' / 4';
    if (score.textContent !== status) score.textContent = status;
  };
}

function makeReel(panel: HTMLElement) {
  const frame = panel.querySelector<HTMLElement>('.reel-frame')!;
  const render = makeRenderer(panel);
  let progress = -1,
    start = 0,
    travel = 0,
    lastHeight = 0;
  function measure() {
    const available = innerHeight - header.offsetHeight;
    // Keep the copy beside the animation. On short screens let the heading
    // scroll past before pinning the remaining text and artwork together.
    const spare = available - frame.offsetHeight;
    const top = header.offsetHeight + Math.min(spare / 2, spare - 16);
    const pad = parseFloat(getComputedStyle(panel).paddingTop);
    travel = Math.round(Math.max(460, available) * (panel.dataset.reel === 'slime' ? 1.6 : 1));
    panel.style.setProperty('--travel', travel + 'px');
    panel.style.setProperty('--hold', top + 'px');
    start = pad - top;
    lastHeight = innerHeight;
    progress = -1;
  }
  function update(blend: number) {
    if (lastHeight !== innerHeight) measure();
    const rect = panel.getBoundingClientRect();
    if (rect.top > innerHeight + 100 || rect.bottom < -100) {
      progress = -1;
      return false;
    }
    const target = reduce()
      ? panel.dataset.reel === 'slime'
        ? 0
        : 1
      : clamp((-rect.top - start + 60) / (travel + 45));
    if (progress === target) return false;
    progress =
      progress < 0 || reduce() || Math.abs(progress - target) < 0.0006
        ? target
        : progress + (target - progress) * blend;
    panel.style.setProperty('--progress', String(progress));
    render(progress);
    return progress !== target;
  }
  return { measure, update };
}

const reels = Array.from(document.querySelectorAll<HTMLElement>('[data-reel]'), makeReel);
let raf = 0,
  previous = 0;
function tick(time: number) {
  const blend = 1 - Math.exp(-Math.min(100, time - previous) / 62);
  previous = time;
  raf = 0;
  let active = false;
  for (const reel of reels) if (reel.update(blend)) active = true;
  if (active) requestUpdate();
  else previous = 0;
}
function requestUpdate() {
  if (!raf) raf = requestAnimationFrame(tick);
}
function measureAll() {
  for (const reel of reels) reel.measure();
  requestUpdate();
}
new MutationObserver(measureAll).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
window.addEventListener('scroll', requestUpdate, { passive: true });
window.addEventListener('resize', measureAll, { passive: true });
window.addEventListener('pageshow', measureAll);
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
