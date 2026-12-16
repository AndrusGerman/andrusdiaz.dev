// Superficies paramétricas de Rosa Eterna, adaptadas a una vista previa de partículas.
import { Vector3 } from 'three';

const { PI, sin, cos, max, abs, sqrt } = Math;
const TAU = 2 * PI;
const point = (x: number, y: number, z: number) => new Vector3(x, y, z);
const up = point(0, 1, 0);
const right = point(1, 0, 0);
const forward = point(0, 0, 1);
const mix = (a: number, b: number, t: number) => a + t * (b - a);
const head = (p: Vector3) =>
  p
    .applyAxisAngle(right, 0.68)
    .applyAxisAngle(forward, -0.16)
    .add(point(0, 0.2, 0));

function randomSource(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

type Surface = {
  sample: (u: number, v: number, closed: boolean) => Vector3;
  color: (u: number, v: number) => Vector3;
  green: boolean;
  order: number;
};

function petal(index: number, layer: number): Surface {
  const angle = index * 2.399963 + 2.64;
  const span = 3.95 - 1.91 * sqrt(layer);
  const radius = 0.095 + 2.04 * layer ** 1.18;
  const height = 1.97 - 0.96 * layer ** 2.3 + 0.07 * sin(11 * index);
  const scallop = (u: number) =>
    0.058 * sin(7 * u + angle) + 0.032 * cos(13 * u + index) + 0.013 * sin(24 * u + index);
  return {
    green: false,
    order: layer,
    sample(x, v, closed) {
      const u = x * 2 - 1;
      const edge = abs(u);
      const wave = scallop(u) * (0.1 + layer * 0.65);
      const roll = v ** 7;
      const curl = 0.2 * layer * sin(PI * v) + roll * (0.012 + 0.23 * layer);
      const a = angle + u * (span * 0.5 + 0.25 * (1 - v)) + 0.32 * v;
      const rim = radius * (1 - 0.17 * u ** 2 - 0.2 * u ** 8) + u * (0.07 + 0.13 * layer);
      const r = closed
        ? (0.12 + layer * 0.86) * (0.16 + 0.84 * sin(v * 2.75)) + 0.07 * v * u
        : (0.04 + 0.96 * sin(1.4 * v)) * rim + curl * (1 - edge ** 3) + wave * v ** 4;
      const y = closed
        ? v * (2.18 - 0.55 * edge ** 2 - layer * 0.15)
        : v * (height + 0.09 + 0.06 * sin(a * 3) - (0.1 + 0.42 * layer) * edge ** 2.5 + 0.11 * u) +
          (0.1 + layer * 0.17) * sin(PI * v) +
          roll * (wave - 0.085 - layer * 0.09);
      return head(point(r * sin(a), y, r * cos(a)));
    },
    color(x, v) {
      const edge = abs(2 * x - 1);
      const light = 0.76 + 0.16 * sin(index * 4 + 3 * x) + 0.06 * sin(18 * x + index);
      const glow = 0.09 + v ** 1.65 * light + 0.16 * edge ** 3;
      const rim = v ** 12 + edge ** 22 * v * 0.5;
      return point(
        1.09 * glow + 0.62 * rim,
        0.166 * glow + 0.56 * rim + 0.085 * layer * v,
        0.39 * glow + 0.5 * rim + 0.08 * layer * v,
      );
    },
  };
}

function stemCenter(t: number) {
  return point(-0.28 * sin(t * 4.5) - 0.36 * t, -2.41 + 2.58 * t, -0.19 * sin(t * PI));
}

function stem(): Surface {
  return {
    green: true,
    order: -0.4,
    sample(v, u) {
      const r = 0.056 * (0.56 + 0.44 * Math.min(1, 10 * v)) + v ** 14 * 0.09;
      return stemCenter(v).add(point(sin(u * TAU) * r, 0, cos(u * TAU) * r));
    },
    color(v, u) {
      return point(0.29, 0.95, 0.7).multiplyScalar(
        (0.72 + 0.43 * sin(TAU * u + 1)) * (0.54 + 0.46 * v ** 0.45),
      );
    },
  };
}

function leaf(side: number, start: number, length: number, depth: number): Surface {
  const base = stemCenter(start);
  return {
    green: true,
    order: -0.2,
    sample(v, x, closed) {
      const u = x * 2 - 1;
      const s = 0.355 * sin(v * PI) ** 1.18 * (0.97 + 0.035 * cos(v * 26 * PI));
      const w = length * u * s;
      const bend = 0.68 - v * 0.9;
      const y = length * (0.49 * v + 0.126 * sin(v * PI) - 0.056 * sin(v * 2 * PI));
      const p = point(
        side * length * v,
        y + w * cos(bend) * 0.73 + 0.24 * abs(w),
        depth * v + w * sin(bend + 0.65),
      );
      if (closed) p.applyAxisAngle(forward, side * 0.37);
      return p.add(base);
    },
    color(v, x) {
      const d = abs(2 * x - 1);
      const vein = max(0, cos((v - d * 0.23) * TAU * 8)) ** 10;
      return point(0.34, 0.96, 0.75).multiplyScalar(
        0.25 + 0.68 * (1 - d) ** 25 + 0.52 * d ** 6 + 0.23 * vein + 0.16 * sin(PI * v),
      );
    },
  };
}

function sepal(index: number): Surface {
  const a = (TAU * index) / 6;
  return {
    green: true,
    order: 0,
    sample(x, v, closed) {
      const r = 0.05 + (closed ? 0.6 : 0.78) * v;
      return head(
        point(
          (x - 0.5) * 0.31 * sin(PI * v) ** 0.7,
          0.05 * sin(PI * v) - 0.06 * v + (closed ? 0.6 * v : 0),
          r,
        ).applyAxisAngle(up, a),
      );
    },
    color(x, v) {
      return point(0.12, 0.46, 0.32).multiplyScalar(0.65 + 0.35 * v + 0.15 * sin(PI * x));
    },
  };
}

function sampleFlower() {
  const random = randomSource(65);
  const layers = [
    stem(),
    leaf(1, 0.19, 1.89, 0.44),
    leaf(-1, 0.38, 1.48, -0.14),
    ...Array.from({ length: 6 }, (_, i) => sepal(i)),
    ...Array.from({ length: 28 }, (_, i) => petal(i, i / 27)),
  ];
  const colors = [
    '#62082d',
    '#ae1245',
    '#f82056',
    '#ff5680',
    '#ffacc0',
    '#fff1dc',
    '#084344',
    '#127567',
    '#31e4a8',
    '#ceffe4',
  ];
  const bins = colors.map((color) => ({ color, dots: [] as number[] }));
  for (const layer of layers) {
    const count = layer.green ? (layer.order < 0 ? 1350 : 135) : 380 + layer.order * 550;
    for (let i = 0; i < count; i++) {
      const u = random(),
        v = i % 7 === 0 ? 1 : random();
      const open = layer.sample(u, v, false),
        bud = layer.sample(u, v, true);
      const c = layer.color(u, v);
      const shade = layer.green ? 6 + Math.min(3, Math.floor(c.y * 3.3)) : Math.min(5, Math.floor(c.x * 3.6));
      bins[shade].dots.push(
        open.x,
        open.y,
        open.z,
        bud.x,
        bud.y,
        bud.z,
        random() - 0.5,
        random() - 0.5,
        random() - 0.5,
        random() * 0.14 + layer.order * 0.23,
      );
    }
  }
  return bins;
}

const clamp = (n: number) => Math.max(0, Math.min(1, n));
export function previewRose(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};
  const bins = sampleFlower();
  const section = canvas.closest('.rose-feature')!;
  const motion = () => document.documentElement.dataset.motion !== 'reduced';
  const button = section.querySelector<HTMLButtonElement>('[data-bloom]')!;
  const phrase = section.querySelector<HTMLElement>('[data-phrase]')!;
  const messages = [
    ['es', 'Te amo'],
    ['fr', 'Je t’aime'],
    ['it', 'Ti amo'],
    ['eu', 'Maite zaitut'],
    ['pt', 'Eu te amo'],
    ['ca', 'T’estimo'],
    ['en', 'I love you'],
    ['gl', 'Ámote'],
  ];
  let message = 0,
    restart = -1,
    last = 0,
    elapsed = 0,
    spin = 0;
  let drag: { id: number; x: number; angle: number } | undefined;
  let frame = 0,
    angle = 0,
    target = 0,
    progress = 0,
    visible = false;
  function draw(now: number) {
    frame = 0;
    if (!visible || document.hidden) return;
    const moving = motion();
    if (moving && now - last < (drag ? 15 : 38)) {
      schedule();
      return;
    }
    elapsed += Math.min(0.08, (now - last) / 1000);
    last = now;
    const rect = canvas.getBoundingClientRect();
    const natural = clamp((innerHeight - rect.top) / Math.min(innerHeight * 0.78, rect.height * 0.8));
    if (!moving || now - restart > 2250) restart = -1;
    const amount = restart < 0 ? natural : clamp((now - restart) / 1730);
    progress = moving ? progress + (amount - progress) * 0.24 : 1;
    angle = moving ? angle + (target - angle) * (drag ? 0.55 : 0.2) : 0;
    const w = canvas.width,
      h = canvas.height;
    const scale = Math.min(w / 4.85, h / 6.1);
    const pass = clamp((innerHeight - rect.top) / (innerHeight + rect.height));
    const a =
      spin + angle + (progress - 1) * 2.65 + (moving ? (pass - 0.5) * 1.8 + 0.35 * sin(elapsed * 0.72) : 0);
    const sa = sin(a),
      ca = cos(a);
    ctx!.clearRect(0, 0, w, h);
    ctx!.globalCompositeOperation = 'lighter';
    for (const { color, dots } of bins) {
      ctx!.fillStyle = color;
      for (let i = 0; i < dots.length; i += 10) {
        const f = clamp((progress - dots[i + 9] - 0.16) * 2.16);
        const bloom = f * f * (3 - 2 * f);
        const scatter = (1 - clamp((progress - dots[i + 9] * 0.6) * 1.94)) ** 2 * 9;
        const x = mix(dots[i + 3], dots[i], bloom) + scatter * dots[i + 6];
        const y = mix(dots[i + 4], dots[i + 1], bloom) + scatter * dots[i + 7];
        const z = mix(dots[i + 5], dots[i + 2], bloom) + scatter * dots[i + 8];
        const depth = z * ca - x * sa;
        const size = scale * (0.009 + 0.011 * (dots[i + 6] + 0.5)) * (1 + depth * 0.09);
        const sx = w * 0.5 + scale * (x * ca + z * sa),
          sy = h * 0.46 - scale * y;
        ctx!.globalAlpha = clamp(0.53 + depth * 0.23);
        ctx!.fillRect(sx, sy, size, size);
        if (i % 170 === 0) {
          ctx!.globalAlpha = 0.065;
          ctx!.fillRect(sx - size, sy - size, size * 3, size * 3);
        }
      }
    }
    if (moving) schedule();
  }
  function schedule() {
    if (visible && !frame) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const ratio = Math.min(devicePixelRatio, 1.7);
    canvas.width = Math.round(canvas.clientWidth * ratio);
    canvas.height = Math.round(canvas.clientHeight * ratio);
    schedule();
  }
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    schedule();
  });
  observer.observe(canvas);
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);
  const input = new AbortController();
  const { signal } = input;
  function bloom() {
    message = (message + 1) % messages.length;
    const [lang, text] = messages[message];
    phrase.lang = lang;
    phrase.textContent = text;
    if (motion()) {
      progress = 0;
      restart = performance.now();
    }
    schedule();
  }
  button.disabled = false;
  button.addEventListener('click', bloom, { signal });
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (!e.isPrimary || e.button !== 0) return;
      drag = { id: e.pointerId, x: e.clientX, angle: spin + angle };
      target = 0;
      canvas.setPointerCapture(e.pointerId);
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (drag?.id === e.pointerId && Math.abs(e.clientX - drag.x) < 5) bloom();
      drag = undefined;
    },
    { signal },
  );
  canvas.addEventListener(
    'lostpointercapture',
    () => {
      drag = undefined;
    },
    { signal },
  );
  window.addEventListener('scroll', schedule, { passive: true, signal });
  document.addEventListener('visibilitychange', schedule, { signal });
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!e.isPrimary) return;
      if (drag?.id === e.pointerId) {
        spin = drag.angle + ((e.clientX - drag.x) * TAU) / canvas.clientWidth;
        angle = 0;
      } else if (motion()) target = (e.offsetX / canvas.clientWidth - 0.5) * 1.1;
      schedule();
    },
    { signal },
  );
  canvas.addEventListener(
    'pointerleave',
    () => {
      target = 0;
      schedule();
    },
    { signal },
  );
  const preference = new MutationObserver(schedule);
  preference.observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion'] });
  return () => {
    observer.disconnect();
    resizeObserver.disconnect();
    preference.disconnect();
    input.abort();
    cancelAnimationFrame(frame);
  };
}
