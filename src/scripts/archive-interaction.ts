const root = document.documentElement;
const motion = () => root.dataset.motion === 'full';

function route(scene: HTMLElement) {
  const button = scene.querySelector('button')!;
  const status = scene.querySelector('[role=status]')!;
  const houses = Array.from(scene.querySelectorAll<SVGGElement>('.route-house'));
  const tanks = scene.querySelectorAll('.route-tank');
  let served = 0;
  let progress = 0;
  function drive() {
    const x = served ? houses[served - 1].dataset.stop : 12 + progress * 92;
    scene.style.setProperty('--truck', x + 'px');
  }
  button.addEventListener('click', () => {
    served = (served + 1) % (houses.length + 1);
    houses.forEach((house, i) => {
      house.classList.toggle('delivered', i < served);
      tanks[i].classList.toggle('delivered', i < served);
    });
    drive();
    button.textContent = served === houses.length ? 'Otra ronda ↺' : 'Entregar bombona →';
    status.textContent = served + ' de ' + houses.length + ' casas atendidas';
  });
  return (p: number) => {
    progress = p;
    scene.style.setProperty('--progress', String(p));
    if (!served) drive();
  };
}

function chart(scene: HTMLElement) {
  const input = scene.querySelector('input')!;
  const series = scene.querySelector<SVGPolylineElement>('[data-values]')!;
  const values = series.dataset.values!.split(',');
  const area = scene.querySelector('clipPath rect')!;
  const marker = scene.querySelector('[data-probe]')!;
  const reading = scene.querySelector('[data-reading]')!;
  let manual = false;
  function sample(hour: number) {
    const { x, y } = series.points.getItem(hour);
    const label = String(hour).padStart(2, '0') + ':00 · ' + values[hour] + ' pts';
    marker.setAttribute('transform', 'translate(' + x + ' ' + y + ')');
    area.setAttribute('width', String(x));
    reading.textContent = label;
    input.value = String(hour);
    input.setAttribute('aria-valuetext', label);
  }
  input.addEventListener('input', () => {
    manual = true;
    sample(input.valueAsNumber);
  });
  return (p: number) => {
    if (!manual && document.activeElement !== input) sample(Math.round(p * (values.length - 1)));
  };
}

function fly(scene: HTMLElement) {
  const buttons = scene.querySelectorAll<HTMLButtonElement>('button');
  let pulse: Animation | undefined;
  buttons.forEach((button) =>
    button.addEventListener('click', () => {
      scene.dataset.sense = button.dataset.stimulus;
      buttons.forEach((item) => item.setAttribute('aria-pressed', String(item === button)));
      pulse?.cancel();
      scene.style.setProperty('--progress', '1');
      if (!motion()) return;
      const trace = scene.querySelector('[data-circuit="' + scene.dataset.sense + '"] .fly-trace')!;
      pulse = trace.animate(
        [
          { strokeDashoffset: 1, strokeWidth: 5 },
          { strokeDashoffset: 0, strokeWidth: 2 },
        ],
        { duration: 540, easing: 'ease-out' },
      );
    }),
  );
  return (p: number) => {
    if (!motion() || !scene.classList.contains('is-visible')) pulse?.cancel();
    scene.style.setProperty('--progress', String(Math.min(1, 0.15 + p * 1.6)));
  };
}

const demos = Array.from(document.querySelectorAll<HTMLElement>('[data-archive-demo]'), (scene) => {
  const name = scene.dataset.archiveDemo;
  const render = name === 'bombona' ? route(scene) : name === 'kazumi' ? chart(scene) : fly(scene);
  scene
    .querySelectorAll<HTMLInputElement | HTMLButtonElement>('button,input')
    .forEach((el) => (el.disabled = false));
  let previous = -1;
  return () => {
    const { top, bottom, height } = scene.getBoundingClientRect();
    const visible = bottom > 0 && top < innerHeight && !document.hidden;
    if (!visible && previous < 0) return;
    scene.classList.toggle('is-visible', visible);
    const p = motion() ? Math.min(1, Math.max(0, (innerHeight - top) / (innerHeight + height))) : 0.5;
    if (p !== previous || !visible || !motion()) render(p);
    previous = visible ? p : -1;
  };
});
let pending = false;
function update() {
  if (pending) return;
  pending = true;
  requestAnimationFrame(() => {
    pending = false;
    demos.forEach((draw) => draw());
  });
}
new MutationObserver(update).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
window.addEventListener('scroll', update, { passive: true });
window.addEventListener('resize', update);
window.addEventListener('pageshow', update);
document.addEventListener('visibilitychange', update);
document.fonts.ready.then(update);
update();

export {};
