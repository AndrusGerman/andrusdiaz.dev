const root = document.documentElement;
const scenes = document.querySelectorAll<HTMLElement>('.product-scene[data-product]');

function prepareScene(scene: HTMLElement) {
  const steps = Array.from(scene.querySelectorAll<HTMLButtonElement>('[data-flow-step]'));
  let current = steps.length - 1;
  let manual = false;
  let inView = false;
  let timer: number | undefined;
  const stage = scene.closest<HTMLElement>('[data-exhibit-stage]');
  const exhibit = scene.closest<HTMLElement>('[data-work-exhibit]');
  let scrollStep = -1;

  function show(index: number) {
    current = index;
    scene.dataset.step = String(index);
    steps.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
  }
  function choose(index: number) {
    manual = true;
    window.clearTimeout(timer);
    show(index);
  }
  steps.forEach((button, index) => {
    button.disabled = false;
    button.addEventListener('click', () => choose(index));
    button.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      let next: number;
      switch (event.key) {
        case 'ArrowRight':
          next = (index + 1) % steps.length;
          break;
        case 'ArrowLeft':
          next = (index + steps.length - 1) % steps.length;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = steps.length - 1;
          break;
        default:
          return;
      }
      event.preventDefault();
      choose(next);
      steps[next].focus({ preventScroll: true });
    });
  });

  // An entrance runs only while visible. A selection always wins over replay.
  function sync(visible = inView) {
    inView = visible;
    window.clearTimeout(timer);
    if (!visible) {
      manual = false;
      scrollStep = -1;
    }
    if (manual) return;
    if (root.dataset.motion !== 'full') {
      show(steps.length - 1);
      return;
    }
    if (!inView) {
      show(0);
      return;
    }
    if (document.hidden || current >= steps.length - 1) return;
    timer = window.setTimeout(() => {
      show(current + 1);
      sync();
    }, 1700);
  }
  // Pinned exhibits move along their own track. The compact scenes follow
  // their position in the viewport. Only crossing a step restarts the clock.
  function followScroll() {
    if (!inView || manual || root.dataset.motion !== 'full') return;
    const rect = scene.getBoundingClientRect();
    const pinned = exhibit && stage?.classList.contains('is-pinned');
    const fraction = pinned
      ? -exhibit.getBoundingClientRect().top / (innerHeight * 0.75)
      : (innerHeight - rect.top) / (innerHeight + rect.height);
    const index = fraction < 0.3 ? 0 : fraction < 0.6 ? 1 : 2;
    if (index === scrollStep) return;
    scrollStep = index;
    if (current !== index) {
      show(index);
      sync();
    }
  }
  return { sync, followScroll };
}

const updates = new Map(Array.from(scenes, (scene) => [scene, prepareScene(scene)]));
const syncAll = () => updates.forEach((scene) => scene.sync());
syncAll();
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      const scene = updates.get(entry.target as HTMLElement);
      scene?.sync(entry.intersectionRatio >= 0.35);
      scene?.followScroll();
    }
  },
  { threshold: 0.35 },
);
scenes.forEach((scene) => observer.observe(scene));
let frame = 0;
window.addEventListener(
  'scroll',
  () => {
    if (!frame)
      frame = requestAnimationFrame(() => {
        frame = 0;
        updates.forEach((scene) => scene.followScroll());
      });
  },
  { passive: true },
);
new MutationObserver(syncAll).observe(root, { attributes: true, attributeFilter: ['data-motion'] });
document.addEventListener('visibilitychange', syncAll);
