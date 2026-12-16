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

// Each layer moves a different distance over the same four encounters.
function forest(ctx: Context, p: number, time: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, 535);
  sky.addColorStop(0, '#102048');
  sky.addColorStop(0.52, '#387e94');
  sky.addColorStop(1, '#f9d988');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, 1000, 620);
  const moon = 455 - 168 * p;
  glow(ctx, moon, 146, 280, '#fff5ad85');
  dot(ctx, moon, 146, 66, '#fffbd7');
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
  // The wolf crosses at nightfall. Warm light returns with the village.
  ctx.fillStyle = '#492278';
  ctx.globalAlpha = 0.48 * (ease((p - 0.37) / 0.16) - ease((p - 0.605) / 0.12));
  ctx.fillRect(0, 0, 1000, 515);
  ctx.fillStyle = '#ffba61';
  ctx.globalAlpha = 0.4 * ease((p - 0.7) / 0.3);
  ctx.fillRect(0, 0, 1000, 515);
  ctx.globalAlpha = 1;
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
    const x = i * 690 - 1350 * p,
      y = (i % 2) * 28;
    if (x < -360 || x > 1360) continue;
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
      dot(ctx, x + k * 49, y + 16 * cos(k * 6.9) + sin(time + k) * 4, 83 + sin(k * 20) * 31, '#092c38');
    }
  }
  // Aldea Alba, lit windows beyond the last trees.
  for (let i = 0; i < 3; i++) {
    const x = 763 + i * 106 + (1 - p) * 1450;
    if (x > 1100) break;
    const y = 384 - (i % 2) * 53;
    ctx.fillStyle = '#123042';
    ctx.fillRect(x - 51, y, 102, 160);
    ctx.fillStyle = '#824849';
    path(ctx, [
      [x - 74, y],
      [x, y - 68],
      [x + 74, y],
    ]);
    ctx.fill();
    ctx.fillStyle = '#ffe095';
    for (const dx of [-26, 16]) ctx.fillRect(x + dx, y + 18, 13, 24);
    glow(ctx, x, y + 26, 70, '#ffad433f');
  }
  for (let i = 0; i < 76; i++) {
    const x = ((i * 219 + 2200 - 1550 * p) % 1100) - 50 + 15 * sin(time + i),
      y = 136 + ((i * 119) % 354) + sin(p * 20 + i + time * 1.3) * 17;
    dot(ctx, x, y, 1.6 + sin(time * 2 + i) * 1.3, '#e7ffa7ba');
    if (i % 5 === 0) glow(ctx, x, y, 17, '#f2ff9559');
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
    const wind = sin(time * 2.5 + i) * 5;
    path(ctx, [
      [x, y],
      [x - 8 + wind, y - 14],
      [x + 9, y - 3],
      [x + 18 + wind, y - 21],
      [x + 18, y],
    ]);
    ctx.fill();
    if (i % 7 === 1 || i % 7 === 2) {
      const h = i % 7 === 1 ? 32 : 18;
      ctx.fillStyle = '#78bca8';
      ctx.fillRect(x + 13, y - h, 6, h);
      glow(ctx, x + 16, y - h, h * 1.6, '#35f3ef5c');
      ctx.fillStyle = '#65e5dc';
      ctx.beginPath();
      ctx.ellipse(x + 16, y - h, h * 0.7, h * 0.48, 0, PI, 2 * PI);
      ctx.fill();
      dot(ctx, x + 11, y - h * 1.21, h * 0.11, '#e4ffff');
    }
  }
  for (let i = 0; i < 30; i++) {
    const x = ((i * 191 + 3000 - p * 2480) % 1100) - 50;
    dot(ctx, x, 628 + cos(i) * 22, 31, '#061920');
  }
}

// Sprite sheet coordinates and combat values from Crónicas del Slime.
const frames = [0, 444, 901, 1276, 1700, 2172];
const feet = [609, 635, 623, 630, 635];
const encounters = [
  { hit: 0.175, name: 'Jabalí Musgoso', hp: 42, xp: 25, width: 208, leap: 74, color: '#c9ff7c' },
  { hit: 0.39, name: 'Diablillo Ígneo', hp: 32, xp: 36, width: 177, leap: 167, color: '#ff9655' },
  { hit: 0.605, name: 'Lobo Umbrío', hp: 55, xp: 42, width: 206, leap: 88, color: '#c39aff' },
  { hit: 0.82, name: 'Gólem del Alba', hp: 140, xp: 90, width: 256, leap: 117, color: '#ffda68' },
];

function creature(
  ctx: Context,
  image: HTMLImageElement,
  col: number,
  x: number,
  y: number,
  width: number,
  angle: number,
  stretch: number,
  alpha = 1,
) {
  if (!image.naturalWidth || !image.complete || alpha <= 0) return;
  const scale = image.naturalWidth / frames[5];
  const sw = frames[col + 1] - frames[col];
  const unit = width / sw;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#051122b5';
  ctx.beginPath();
  ctx.ellipse(x, 519, width * 0.48 * (y / 520), 12, 0, 0, 2 * PI);
  ctx.fill();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale((col <= 2 ? -1 : 1) / stretch, stretch);
  ctx.drawImage(
    image,
    frames[col] * scale,
    0,
    sw * scale,
    image.naturalHeight,
    -width / 2,
    -feet[col] * unit,
    width,
    (image.naturalHeight * unit) / scale,
  );
  ctx.restore();
}

function caption(ctx: Context, text: string, x: number, y: number, size: number, color: string) {
  ctx.textAlign = 'center';
  ctx.font = '900 ' + size + 'px "Segoe UI", system-ui, sans-serif';
  ctx.lineJoin = 'round';
  ctx.lineWidth = Math.max(7, size / 6);
  ctx.strokeStyle = '#081626';
  ctx.strokeText(text, x, y);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function slash(ctx: Context, x: number, y: number, t: number) {
  if (t <= 0 || t >= 1) return;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-1.1 + 2.1 * ease(t));
  ctx.globalAlpha = sin(t * PI);
  for (const color of ['#31aaff', '#86fcff', '#ffffff']) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(0, 0, 167, -1.42, 1.25);
    ctx.bezierCurveTo(149, 85, 203, -60, 25, -165);
    ctx.fill();
    ctx.scale(1.046, 1.046);
  }
  ctx.restore();
}

function impact(ctx: Context, x: number, y: number, t: number, color: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = 1 - ease(t);
  glow(ctx, 0, 0, 184, color + 'c4');
  const radius = Math.sqrt(t);
  ctx.lineWidth = 9 * (1 - t);
  ctx.strokeStyle = '#fffede';
  ctx.beginPath();
  ctx.arc(0, 0, 34 + 196 * radius, 0, PI * 2);
  ctx.stroke();
  for (let i = 0; i < 18; i++) {
    ctx.rotate(PI / 9);
    const r = 37 + (111 + ((i * 43) % 120)) * radius;
    ctx.fillStyle = i % 2 ? color : '#ffffff';
    path(ctx, [
      [r - 66 * (1 - t), 0],
      [r, 8],
      [r + 31, 0],
      [r, -8],
    ]);
    ctx.fill();
  }
  ctx.restore();
}

// Crystals follow separate arcs from the point of impact into the slime.
function reward(ctx: Context, x: number, y: number, player: number, dt: number, time: number, xp: number) {
  const shown = ease((dt - 0.018) / 0.018) * (1 - ease((dt - 0.081) / 0.024));
  if (!shown) return;
  ctx.save();
  for (let i = 0; i < 5; i++) {
    const t = clamp((dt - 0.015 - i * 0.005) / 0.065);
    const arc = 4 * t * (1 - t);
    const cx = x + (player - x) * t + arc * 11 * i;
    const cy = y + (428 - y) * t - arc * (106 + 23 * i) + 6 * sin(time * 4 + i);
    ctx.globalAlpha = shown * sin(t * PI);
    glow(ctx, cx, cy, 36, '#5afaffbc');
    ctx.fillStyle = '#68ecff';
    path(ctx, [
      [cx - 12, cy],
      [cx, cy - 22],
      [cx + 12, cy],
      [cx, cy + 22],
    ]);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    path(ctx, [
      [cx - 12, cy],
      [cx, cy - 22],
      [cx, cy + 7],
    ]);
    ctx.fill();
  }
  ctx.globalAlpha = shown;
  caption(ctx, '+' + xp + ' XP', player, 244 - 370 * dt, 46, '#9dffdf');
  ctx.restore();
}

function victory(ctx: Context, t: number, time: number) {
  ctx.save();
  ctx.globalAlpha = t;
  glow(ctx, 500, 385, 350, '#ffc14c77');
  for (let i = 0; i < 46; i++) {
    const a = i * 2.4 + time * 0.19;
    const x = 500 + cos(a) * (115 + ((i * 131) % 370));
    const y = 530 - ((i * 173 + time * 64) % 510);
    ctx.globalAlpha = t * sin(((530 - y) / 510) * PI);
    ctx.fillStyle = i % 2 ? '#ffda68' : '#9bffff';
    ctx.fillRect(x, y, 8, 12);
  }
  ctx.globalAlpha = t;
  caption(ctx, '¡Aldea Alba a salvo!', 500, 119 - 18 * t, 62, '#ffdc74');
  caption(ctx, 'NIVEL 2', 500, 168, 39, '#cdfffe');
  ctx.restore();
}

export function nextEncounter(progress: number) {
  const index = encounters.findIndex((foe) => foe.hit > progress);
  if (index < 0) return progress >= 0.99 ? 0 : 1;
  return index === encounters.length - 1 ? 1 : encounters[index].hit + 0.073;
}

// Scroll drives every combat state. Time only animates the idle loops.
export function drawEncounter(ctx: Context, p: number, image: HTMLImageElement, time = 0) {
  ctx.save();
  forest(ctx, p, time);
  const finish = ease((p - 0.903) / 0.097);
  const base = 192 + 87 * p + 221 * finish;
  const walk = Math.abs(sin(p * PI * 16));
  const idle = sin(time * 4.7 + p * 70);
  let player = base,
    feetY = 516 - walk * 27,
    stretch = 0.96 + walk * 0.085 + idle * 0.042;
  let tilt = 0.07 * sin(p * PI * 32),
    cut = 0,
    count = 0;
  let damage: { hp: number; x: number; y: number; alpha: number } | undefined;
  for (const [i, foe] of encounters.entries()) {
    const dt = p - foe.hit;
    if (dt >= 0) count++;
    if (dt < -0.225 || dt > 0.106) continue;

    if (dt >= -0.09 && dt < 0.07) {
      const load = sin(PI * clamp((dt + 0.09) / 0.035));
      const jump = clamp((dt + 0.055) / 0.11);
      const air = 4 * jump * (1 - jump);
      const land = sin(PI * clamp((dt - 0.055) / 0.015));
      const attack = ease((dt + 0.055) / 0.055) - ease(dt / 0.055);
      player = base - 31 * load + 201 * attack;
      feetY = 516 - foe.leap * air - walk * 27 * (1 - ease((dt + 0.09) / 0.02) + ease((dt - 0.055) / 0.015));
      stretch += 0.075 * air - 0.17 * load - 0.13 * land;
      tilt += -0.2 * load + 0.24 * air - 0.38 * sin(PI * clamp(dt / 0.055));
      cut = clamp((dt + 0.026) / 0.057);
    }

    const phase = p * 68 + time * 3.7 + i;
    const recoil = clamp(dt / 0.075);
    const approach = ease(-dt / 0.125);
    const entry = (i === 0 ? 82 : 440) * ease((-dt - 0.135) / 0.045);
    const x = base + 377 + 132 * approach + entry;
    const y = i === 1 ? 398 + 22 * sin(phase) : 516 - 10 * approach * Math.abs(sin(phase));
    const center = y - foe.width * 0.52;

    if (dt < 0.075 && x < 1150) {
      const fly = 1 - (1 - recoil) ** 2;
      const opacity = 1 - ease((recoil - 0.27) / 0.73);
      ctx.globalAlpha = opacity;
      glow(ctx, x + fly * 236, center - sin(PI * recoil) * 95, 182, foe.color + '42');
      ctx.globalAlpha = 1;
      creature(
        ctx,
        image,
        i + 1,
        x + fly * 236,
        y - sin(PI * recoil) * 95,
        foe.width * (1 - 0.55 * recoil ** 2),
        1.2 * fly + 0.035 * sin(phase),
        1 + 0.032 * cos(phase) - 0.17 * sin(PI * clamp(recoil * 3)),
        opacity,
      );
      const bar = y - foe.width * 1.2 - 31;
      if (dt < 0.026) {
        ctx.globalAlpha = ease((952 - x) / 105) * (1 - ease((dt - 0.012) / 0.014));
        if (dt < 0) caption(ctx, foe.name, Math.min(x, 843), bar - 16, 34, '#fff7e6');
        ctx.fillStyle = '#0a1622';
        ctx.fillRect(x - 98, bar, 196, 21);
        ctx.fillStyle = '#ff535f';
        ctx.fillRect(x - 94, bar + 4, 188 * (1 - ease(dt / 0.015)), 13);
        ctx.globalAlpha = 1;
      }
      if (dt >= 0) {
        impact(ctx, x - 31, center, recoil, foe.color);
        damage = {
          hp: foe.hp,
          x: x + 60 * fly,
          y: Math.max(78, bar - 26 - 64 * fly),
          alpha: 1 - ease((recoil - 0.57) / 0.43),
        };
      }
    }
    if (dt > 0) reward(ctx, x, center, player, dt, time, foe.xp);
  }
  if (finish) {
    victory(ctx, finish, time);
    feetY -= 46 * finish * Math.abs(sin(time * 3));
    tilt += finish * 0.075 * sin(time * 3);
  }
  glow(ctx, player, feetY - 86, 168, '#42e3ff69');
  creature(ctx, image, 0, player, feetY, 186 + 48 * finish, tilt, stretch);
  slash(ctx, player + 22, feetY - 99, cut);
  if (damage) {
    ctx.globalAlpha = damage.alpha;
    caption(ctx, '−' + damage.hp, damage.x, damage.y, 62, '#ffdc77');
  }
  ctx.restore();
  return count;
}
