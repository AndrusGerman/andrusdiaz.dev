type Point = [number, number];
type Context = CanvasRenderingContext2D;
const { cos, sin, PI } = Math;
const tips = [4, 8, 12, 16, 20];
const hues = ['#29eaff', '#ff54bc'];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// Wrist separation, height, lift, inward roll, finger spread, pinch and palm yaw.
const poses = [
  [218, 646, 15, 0.14, 0.44, 0.94, 0.38],
  [300, 595, 76, -0.04, 1, 0, 0.1],
  [222, 580, -112, 0.51, 0.57, 0.14, 0.68],
  [236, 600, 84, -0.21, 0.79, 0.83, -0.32],
  [288, 660, 0, 0.32, 1, 0, 0.23],
];
export type AuraPointer = { x: number; y: number; strength: number };

function hand(p: number, side: number, time: number, pointer: AuraPointer): Point[] {
  const i = Math.min(3, Math.floor(p * 4));
  const blend = (1 - cos((p * 4 - i) * PI)) * 0.5;
  const [distance, height, lift, roll, spread, pinch, yaw] = poses[i].map((value, n) =>
    mix(value, poses[i + 1][n], blend),
  );
  const phase = time * 1.25 + side * 1.5 + p * 11;
  const pull = pointer.strength * clamp(0.5 + (side * (pointer.x - 490)) / 320);
  const wristX =
    490 + side * (distance + 23 * sin(phase)) + pull * (pointer.x - 490 - side * distance) * 0.52;
  const wristY = height + side * lift + 24 * cos(phase * 0.86) + pull * (pointer.y - 400) * 0.32;
  const rotation =
    roll +
    0.081 * sin(phase * 1.3) -
    side * 0.18 * sin(p * PI * 3) -
    pull * side * (pointer.x - wristX) * 0.0018;
  const swivel = yaw + 0.17 * cos(phase);
  const points: Point[] = [[wristX, wristY]];
  function joint(x: number, y: number, z: number) {
    // Perspective foreshortening keeps the phalanges connected as the palm turns.
    const dx = x * cos(swivel) + z * sin(swivel);
    const scale = (1.08 * 1024) / (1024 - z * cos(swivel) + x * sin(swivel));
    points.push([
      wristX - side * (dx * cos(rotation) - y * sin(rotation)) * scale,
      wristY + (dx * sin(rotation) + y * cos(rotation)) * scale,
    ]);
  }
  joint(56, -56, 10);
  joint(112 + 17 * spread, -97, 23);
  joint(150 + 22 * spread, -141 - 12 * pinch, 30);
  joint(183 + 22 * spread - 29 * pinch, -183 - 22 * pinch + 9 * sin(phase), 43);

  const lengths = [
    [96, 62, 46],
    [106, 73, 53],
    [97, 65, 46],
    [78, 48, 40],
  ];
  for (let finger = 0; finger < 4; finger++) {
    let x = [74, 20, -36, -84][finger];
    let y = [-165, -180, -170, -139][finger];
    let z = 0;
    joint(x, y, z);
    const index = finger === 0;
    const wave = sin(phase * 1.5 + finger * 0.91);
    const splay = [0.32, 0.043, -0.24, -0.52][finger] * spread + wave * 0.06;
    const curl = (index ? 0.03 : 0.12) + 0.09 * wave + 0.26 * (1 - spread);
    for (let segment = 0; segment < 3; segment++) {
      const len = lengths[finger][segment];
      const flex = curl * (segment + 0.45) + (index ? pinch * [0.25, 1.29, 2.32][segment] : 0);
      const angle = splay + (index ? 0.72 * pinch : 0);
      x += len * sin(angle) * cos(flex);
      y -= len * cos(angle) * cos(flex);
      z += len * sin(flex);
      joint(x, y, z);
    }
  }
  // Move the whole hand back inside the canvas, even at extreme pointer positions.
  let left = 980,
    top = 800,
    right = 0,
    bottom = 0;
  for (const [x, y] of points) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x);
    bottom = Math.max(bottom, y);
  }
  const dx = Math.max(0, 28 - left) - Math.max(0, right - 952);
  const dy = Math.max(0, 28 - top) - Math.max(0, bottom - 772);
  for (const pt of points) {
    pt[0] += dx;
    pt[1] += dy;
  }
  return points;
}

function dot(ctx: Context, [x, y]: Point, r: number, color: string | CanvasGradient) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * PI);
  ctx.fill();
}
function halo(ctx: Context, center: Point, size: number, color: string) {
  const light = ctx.createRadialGradient(...center, 0, ...center, size);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + '00');
  dot(ctx, center, size, light);
}

function skeleton(ctx: Context, points: Point[], color: string, time: number) {
  const trace = (chain: number[]) => {
    ctx.beginPath();
    ctx.moveTo(...points[chain[0]]);
    for (const n of chain.slice(1)) ctx.lineTo(...points[n]);
  };
  halo(ctx, points[9], 210, color + '26');
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const chain of [
    [0, 1, 5],
    [0, 5, 9],
    [0, 9, 13],
    [0, 13, 17],
  ]) {
    trace(chain);
    ctx.fillStyle = color + '0e';
    ctx.fill();
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = color + '9d';
  trace([0, 1, 5, 9, 13, 17, 0, 9]);
  ctx.stroke();
  for (const tip of tips) {
    trace([0, tip - 3, tip - 2, tip - 1, tip]);
    ctx.lineWidth = 14;
    ctx.strokeStyle = color + '0d';
    ctx.stroke();
    ctx.lineWidth = 2.7;
    ctx.strokeStyle = color + 'c6';
    ctx.stroke();
    ctx.setLineDash([36, 600]);
    ctx.lineDashOffset = -((time * 195 + tip * 18) % 640);
    ctx.strokeStyle = '#d8faff';
    ctx.stroke();
    ctx.setLineDash([]);
    halo(ctx, points[tip], 36 + sin(tip + time * 3) * 7, color + 'b6');
    dot(ctx, points[tip], 8.5, color);
    dot(ctx, points[tip], 4.8, '#ffffff');
  }
  for (const center of points) dot(ctx, center, 4.5, color);
}

export function drawAura(ctx: Context, p: number, time: number, pointer: AuraPointer) {
  const left = hand(p, -1, time, pointer);
  const right = hand(p, 1, time, pointer);
  const phase = 11 * p + time * 1.3;
  const focus: Point = [
    mix(490 + 46 * sin(phase * 0.76), pointer.x, pointer.strength * 0.68),
    mix(351 - 53 * sin(phase * 0.94), pointer.y, pointer.strength * 0.68),
  ];
  ctx.clearRect(0, 0, 980, 800);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const gradient = ctx.createLinearGradient(180, 0, 800, 0);
  gradient.addColorStop(0, '#25eaff');
  gradient.addColorStop(0.48, '#836aff');
  gradient.addColorStop(1, '#ff46b8');
  halo(ctx, focus, 312, '#663dff56');

  for (let i = 0; i < 130; i++) {
    const a = i * 2.4 + phase * (i % 2 ? 0.21 : -0.18);
    const r = 26 + ((i * 71) % 345);
    dot(ctx, [focus[0] + cos(a) * r * 1.4, focus[1] + sin(a) * r], 0.9 + (i % 3) * 0.65, '#c2d4ff67');
  }

  ctx.strokeStyle = gradient;
  for (let i = 0; i < 5; i++) {
    const [ax, ay] = left[tips[i]];
    const [bx, by] = right[tips[(6 - i) % 5]];
    const bend = sin(phase + i * 1.6) * 157;
    for (let k = -7; k <= 7; k++) {
      const twist = k * 13 * cos(phase * 0.8 + i + k * 0.09);
      const cx = mix(ax, focus[0], 0.73) + twist;
      const cy = focus[1] + bend + k * 10;
      const dx = mix(bx, focus[0], 0.73) - twist;
      const dy = focus[1] - bend + twist;
      ctx.lineWidth = k === 0 ? 3.2 : 1.45;
      ctx.globalAlpha = k === 0 ? 0.85 : 0.2;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.bezierCurveTo(cx, cy, dx, dy, bx, by);
      ctx.stroke();
      if (k === 0) {
        for (let j = 0; j < 2; j++) {
          const t = (p * 4 + time * 0.47 + i * 0.16 + j * 0.5) % 1;
          const u = 1 - t;
          const cubic = (a: number, b: number, c: number, d: number) =>
            u ** 3 * a + 3 * u * u * t * b + 3 * u * t * t * c + t ** 3 * d;
          const bead: Point = [cubic(ax, cx, dx, bx), cubic(ay, cy, dy, by)];
          halo(ctx, bead, 19, '#998fff98');
          dot(ctx, bead, 3.7, '#fff');
        }
      }
    }
  }
  ctx.globalAlpha = 1;
  skeleton(ctx, left, hues[0], time);
  skeleton(ctx, right, hues[1], time);
  ctx.restore();
}
