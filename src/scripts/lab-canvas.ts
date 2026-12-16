type Context = CanvasRenderingContext2D;
type Point = [number, number];
const { sin, cos, PI } = Math;
const clamp = (v: number) => Math.max(0, Math.min(1, v));
function ease(v: number) {
  const t = clamp(v);
  return t * t * (3 - 2 * t);
}

function dot(ctx: Context, x: number, y: number, r: number, color: string | CanvasGradient) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, PI * 2);
  ctx.fill();
}
function glow(ctx: Context, x: number, y: number, r: number, color: string) {
  const fade = ctx.createRadialGradient(x, y, 0, x, y, r);
  fade.addColorStop(0, color);
  fade.addColorStop(1, color.slice(0, 7) + '00');
  dot(ctx, x, y, r, fade);
}
function path(ctx: Context, points: Point[]) {
  ctx.beginPath();
  for (const pt of points) ctx.lineTo(...pt);
}

// The same wrist + five chains of four landmarks used by the AuraMesh demo.
// The thumb and index pinch first. The other fingers fan out as the palms lift.
function hand(p: number, side: number): Point[] {
  const spread = ease(p * 1.22);
  const wave = sin(p * PI * 2);
  const wristX = 490 + side * (236 + 65 * spread);
  const wristY = 660 + side * wave * 45;
  const bases: Point[] = [
    [69, -67],
    [77, -171],
    [17, -193],
    [-39, -184],
    [-91, -152],
  ];
  const tips: Point[] = [
    [218 - 27 * spread, -221 + 25 * spread],
    [214 - 80 * spread, -251 - 185 * spread],
    [65 - 14 * spread, -367 - 120 * spread],
    [-24 - 35 * spread, -349 - 94 * spread],
    [-91 - 41 * spread, -279 - 72 * spread],
  ];
  const points: Point[] = [[wristX, wristY]];
  bases.forEach(([bx, by], i) => {
    const [tx, ty] = tips[i];
    const curl = sin(p * 8 + i + side) * 9;
    for (const t of [0, 0.44, 0.76, 1]) {
      const bend = sin(t * PI);
      const x = bx + (tx - bx) * t + bend * (i === 0 ? 6 : -14) + t * curl;
      const y = by + (ty - by) * t + bend * (i === 0 ? -15 : -9);
      points.push([wristX - side * x, wristY + y + t * side * wave * 35]);
    }
  });
  return points;
}

export function drawAura(ctx: Context, p: number) {
  ctx.clearRect(0, 0, 980, 800);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const left = hand(p, -1),
    right = hand(p, 1);
  const tips = [4, 8, 12, 16, 20];
  const gradient = ctx.createLinearGradient(180, 0, 800, 0);
  gradient.addColorStop(0, '#22ecff');
  gradient.addColorStop(0.5, '#8062ff');
  gradient.addColorStop(1, '#ff37bb');
  glow(ctx, 490, 340, 185 + p * 190, '#704eff45');
  for (let i = 0; i < 110; i++) {
    const a = i * 2.4 + p * 0.85,
      r = ((i * 67) % 360) * (0.48 + 0.52 * p);
    dot(ctx, 490 + cos(a) * r, 359 + sin(a) * r, 1.1 + (i % 3) * 0.55, '#cde2ff60');
  }
  ctx.strokeStyle = gradient;
  // Bundles of refracted light converge at the moving tips.
  for (let i = 0; i < 5; i++) {
    const [ax, ay] = left[tips[i]];
    const [bx, by] = right[tips[(6 - i) % 5]];
    const power = i < 2 ? 1 : ease((p - 0.12 * (i - 1)) / 0.32);
    if (!power) continue;
    for (let k = -10; k <= 10; k++) {
      const arc = (56 + 7 * k) * sin(i * 1.52 + p * 6 + k * 0.095);
      const a = ay + arc,
        b = by - arc + cos(p * 7 + i) * 67;
      ctx.globalAlpha = power * (k === 0 ? 0.84 : 0.15);
      ctx.lineWidth = k === 0 ? 3 : 1.5;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.bezierCurveTo(ax + (bx - ax) * 0.34, a, bx - (bx - ax) * 0.34, b, bx, by);
      ctx.stroke();
      if (k === 0) {
        const t = (p * 2.7 + i * 0.31) % 1,
          u = 1 - t;
        dot(
          ctx,
          ax + (bx - ax) * t,
          ay * u ** 3 + 3 * a * t * u * u + 3 * b * u * t * t + by * t ** 3,
          4,
          '#fff',
        );
      }
    }
  }
  ctx.globalAlpha = 1;
  ctx.lineJoin = 'round';
  for (const points of [left, right]) {
    const color = points === left ? '#23e7ff' : '#ff52b0';
    glow(ctx, points[9][0], points[9][1], 245, color + '20');
    path(
      ctx,
      [0, 1, 5, 9, 13, 17].map((i) => points[i]),
    );
    ctx.fillStyle = color + '13';
    ctx.fill();
    ctx.strokeStyle = color + '95';
    ctx.lineWidth = 2.8;
    ctx.stroke();
    for (const tip of tips) {
      path(ctx, [points[0], ...points.slice(tip - 3, tip + 1)]);
      ctx.stroke();
      const [x, y] = points[tip];
      glow(ctx, x, y, 43, color + '9a');
      dot(ctx, x, y, 8, color);
      dot(ctx, x, y, 5, '#ffffff');
    }
    for (const [x, y] of points) dot(ctx, x, y, 4, color + 'b5');
  }
  ctx.restore();
}

// Each layer moves a different distance over the same four encounters.
function forest(ctx: Context, p: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, 535);
  sky.addColorStop(0, '#132645');
  sky.addColorStop(0.52, '#42979d');
  sky.addColorStop(1, '#f9d988');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1000, 620);
  const moon = 710 - 220 * p;
  glow(ctx, moon, 155, 275, '#fff5ad99');
  dot(ctx, moon, 155, 78, '#fffbd7');
  for (let i = 0; i < 72; i++) {
    dot(ctx, (i * 349 + 1000 - p * 85) % 1000, (i * 67) % 280, (i % 2) + 1, '#ffffd77a');
  }
  for (let layer = 0; layer < 3; layer++) {
    ctx.fillStyle = ['#377285', '#23606c', '#103e4a'][layer];
    const offset = p * [290, 570, 945][layer];
    const step = 65 + layer * 31;
    for (let i = Math.floor(offset / step) - 2; i * step < offset + 1150; i++) {
      const x = i * step - offset;
      const y = 200 + layer * 63 + sin(i * 1.66 + layer) * 65 + cos(i * 0.56) * 44;
      const w = step * 0.85;
      path(ctx, [
        [x, y],
        [x + w * 0.46, y + 76],
        [x + w * 0.23, y + 68],
        [x + w * 0.82, y + 151],
        [x + w * 0.48, y + 140],
        [x + w, y + 222],
        [x + w, 536],
        [x - w, 536],
        [x - w, y + 222],
        [x - w * 0.52, y + 140],
        [x - w * 0.86, y + 151],
        [x - w * 0.28, y + 68],
        [x - w * 0.5, y + 76],
      ]);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#fff6bd16';
  for (let i = 0; i < 4; i++) {
    const x = moon + i * 88;
    path(ctx, [
      [x, 0],
      [x + 20 + i * 11, 0],
      [x - 190, 500],
      [x - 300, 500],
    ]);
    ctx.fill();
  }
  for (let i = -1; i < 6; i++) {
    const x = i * 550 - 1390 * p,
      y = (i % 2) * 70;
    ctx.fillStyle = '#092c38';
    path(ctx, [
      [x - 95, 530],
      [x - 31, 393],
      [x - 38, 0],
      [x + 48, 0],
      [x + 23, 190],
      [x + 169, 80],
      [x + 33, 233],
      [x + 42, 427],
      [x + 94, 530],
    ]);
    ctx.fill();
    for (let k = -4; k <= 4; k++) {
      dot(ctx, x + k * 49, y + 20 * cos(k * 6.9), 108 + sin(k * 20) * 35, '#092c38');
    }
  }
  for (let i = 0; i < 120; i++) {
    const x = (i * 219 + 2000 - 1550 * p) % 1000,
      y = 136 + ((i * 119) % 354) + sin(p * 20 + i) * 14;
    dot(ctx, x, y, (i % 3) + 1, '#e7ffa7ba');
    if (i % 5 === 0) glow(ctx, x, y, 15, '#f2ff9559');
  }
  ctx.fillStyle = '#092028';
  ctx.fillRect(0, 510, 1000, 110);
  for (let i = -1; i < 75; i++) {
    const x = i * 44 - 2000 * p;
    if (x < -70 || x > 1020) continue;
    const y = 512 + Math.round(sin(i * 3.7) * 4);
    ctx.fillStyle = '#16504a';
    ctx.fillRect(x, y, 45, 29 + (i % 4) * 8);
    ctx.fillStyle = '#408358';
    ctx.fillRect(x, y, 45, 16 + (i % 3) * 4);
    ctx.fillStyle = '#9bc769';
    ctx.fillRect(x, y, 45, 6);
    path(ctx, [
      [x, y],
      [x - 8, y - 14],
      [x + 9, y - 3],
      [x + 18, y - 21],
      [x + 18, y],
    ]);
    ctx.fill();
  }
  for (let i = 0; i < 30; i++) {
    const x = ((i * 191 + 3000 - p * 2480) % 1100) - 50;
    dot(ctx, x, 628 + cos(i) * 22, 31, '#061920');
  }
}

function burst(ctx: Context, x: number, y: number, t: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 1 - t;
  glow(ctx, 0, 0, 150, '#ffcc35c9');
  for (let j = 0; j < 16; j++) {
    ctx.rotate(PI / 8);
    const r = 10 + ((j % 3) * 45 + 130) * Math.sqrt(t);
    ctx.fillStyle = j % 2 ? '#f6c941' : '#fffee3';
    path(ctx, [
      [r - 57, 0],
      [r, 8],
      [r + 34, 0],
      [r, -8],
    ]);
    ctx.fill();
  }
  ctx.restore();
}

// Horizontal boundaries in the game's original 2170 px sprite sheet.
const frames = [0, 444, 900, 1276, 1700, 2170];
const encounters = [0.175, 0.39, 0.605, 0.82];
export function drawEncounter(ctx: Context, p: number, image: HTMLImageElement) {
  forest(ctx, p);
  function sprite(col: number, x: number, y: number, w: number, tilt: number, stretch: number, alpha = 1) {
    if (!image.naturalWidth || !image.complete) return;
    const scale = image.naturalWidth / 2170;
    const cell = image.naturalWidth / 5;
    const sx = frames[col] * scale,
      sw = (frames[col + 1] - frames[col]) * scale;
    const h = (w * image.naturalHeight) / cell;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#06181db0';
    ctx.beginPath();
    ctx.ellipse(x, 516, w * 0.51, 11, 0, 0, 2 * PI);
    ctx.fill();
    ctx.translate(x, y);
    ctx.rotate(tilt);
    ctx.scale((col < 2 ? -1 : 1) / stretch, stretch);
    ctx.drawImage(image, sx, 0, sw, image.naturalHeight, -w / 2, -h * 0.87, w, h);
    ctx.restore();
  }
  let count = 0,
    lunge = 0;
  const player = 136 + 150 * p + 458 * ease((p - 0.88) / 0.12);
  const walk = Math.abs(sin(p * PI * 15));
  for (const [i, hit] of encounters.entries()) {
    const dt = p - hit;
    if (dt >= 0) count++;
    if (dt < -0.48 || dt > 0.095) continue;
    const impact = clamp(dt / 0.088);
    const x = player + 161 - dt * 2000 + impact * 270;
    const y = i === 1 ? 407 + 32 * sin(p * 48) : 514;
    const width = [153, 157, 174, 204][i];
    lunge = Math.max(lunge, sin(PI * clamp((dt + 0.043) / 0.086)));
    sprite(i + 1, x, y - impact * 115, width, impact * 1.1, 1 + 0.025 * sin(p * 78 + i), 1 - impact);
    if (dt < 0) {
      const bar = y - width * 1.3;
      ctx.fillStyle = '#151527';
      ctx.fillRect(x - 53, bar, 106, 16);
      ctx.fillStyle = '#ff5e59';
      ctx.fillRect(x - 49, bar + 4, 98 * (1 - ease((dt + 0.019) / 0.019)), 8);
    } else burst(ctx, x, y - 98, impact);
  }
  const leap = Math.abs(p - encounters[1]) < 0.05 ? 114 : 47;
  sprite(
    0,
    player + lunge * 79,
    516 - walk * 30 - lunge * leap,
    153,
    0.09 * sin(p * PI * 30) + lunge * 0.24,
    0.93 + 0.099 * walk + 0.04 * lunge,
  );
  if (lunge > 0) {
    ctx.save();
    ctx.strokeStyle = '#fffec2';
    ctx.lineWidth = 10 * lunge;
    ctx.shadowBlur = 12;
    ctx.shadowColor = '#f4dd52';
    ctx.beginPath();
    ctx.arc(player + 55, 414 - lunge * leap, 121, -1.37, -1.37 + 2.25 * lunge);
    ctx.stroke();
    ctx.restore();
  }
  return count;
}
