const root = document.querySelector('main');
const canvas = root.querySelector('canvas');
const ctx = canvas.getContext('2d', { alpha: false });
const status = document.querySelector('#status');
const loading = document.querySelector('#loading');
const progress = loading.querySelector('progress');
const retry = loading.querySelector('button');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const storageKey = 'paper-foldeluna:progress';
const buttons = new Map();
const visibleButtons = new Set();
let game;
let frame = 0;
let pointer = null;
let density = 1;

const font = (size, weight) => `${weight} ${size}px "Microsoft YaHei", "PingFang SC", system-ui, sans-serif`;
const color = (value, alpha = (value >>> 24) / 255) =>
  `rgba(${(value >>> 16) & 255},${(value >>> 8) & 255},${value & 255},${alpha})`;

function invalidate() {
  if (game && !frame && !document.hidden) frame = requestAnimationFrame(draw);
}

function draw() {
  frame = 0;
  ctx.setTransform(density, 0, 0, density, 0, 0);
  try {
    game.draw(ctx);
  } catch (error) {
    showError(error);
  }
}

function resize() {
  const width = Math.max(1, root.clientWidth);
  const height = Math.max(1, root.clientHeight);
  density = Math.min(devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  game?.resize(width, height);
  invalidate();
}

function showError(error) {
  console.error(error);
  game = null;
  loading.hidden = false;
  loading.querySelector('p').textContent = '游戏资源加载失败，请重试。';
  retry.hidden = false;
}

const host = {
  assets: Object.create(null),
  now: () => performance.now(),
  invalidate,
  reducedMotion: () => reducedMotion.matches,
  status(text) { if (status.textContent !== text) status.textContent = text; },
  read() { try { return localStorage.getItem(storageKey); } catch { return null; } },
  save(value) { try { localStorage.setItem(storageKey, value); } catch {} },
  haptic(complete) { navigator.vibrate?.(complete ? 20 : 8); },
  path: () => new Path2D(),
  font,
  measure(text, size, weight) {
    ctx.font = font(size, weight);
    return ctx.measureText(text).width;
  },
  linear: (x, y, endX, endY, colors, stops) => [[x, y, endX, endY], colors, stops],
  pen(context, tint, opacity, spec, width, cap, join, dash, phase) {
    let paint = color(tint, 1);
    if (spec) {
      const [points, colors, stops] = spec;
      paint = context.createLinearGradient(...points);
      colors.forEach((stop, i) => paint.addColorStop(stops?.[i] ?? i / (colors.length - 1), color(stop)));
    }
    context.globalAlpha = opacity / 255;
    context.fillStyle = context.strokeStyle = paint;
    context.lineWidth = Math.max(.001, width);
    context.lineCap = cap;
    context.lineJoin = join;
    context.setLineDash(dash ?? []);
    context.lineDashOffset = phase;
  },
  beginButtons() { visibleButtons.clear(); },
  button(id, label, x, y, width, height, enabled) {
    visibleButtons.add(id);
    let button = buttons.get(id);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', label);
      button.addEventListener('click', () => game?.press(id));
      button.addEventListener('focus', invalidate);
      button.addEventListener('blur', invalidate);
      buttons.set(id, button);
      root.append(button);
    }
    button.hidden = false;
    button.disabled = !enabled;
    Object.assign(button.style, { left: x + 'px', top: y + 'px', width: width + 'px', height: height + 'px' });
    return button.matches(':focus-visible');
  },
  endButtons() { for (const [id, button] of buttons) button.hidden = !visibleButtons.has(id); },
};

function touch(phase, event) {
  const rect = canvas.getBoundingClientRect();
  return game?.touch(phase, event.pointerId, event.clientX - rect.left, event.clientY - rect.top);
}

canvas.addEventListener('pointerdown', event => {
  if (pointer !== null || event.button !== 0 || !touch(0, event)) return;
  pointer = event.pointerId;
  canvas.setPointerCapture(pointer);
});
canvas.addEventListener('pointermove', event => { if (event.pointerId === pointer) touch(2, event); });
for (const [type, phase] of [['pointerup', 1], ['pointercancel', 3], ['lostpointercapture', 3]]) {
  canvas.addEventListener(type, event => {
    if (event.pointerId !== pointer) return;
    pointer = null;
    touch(phase, event);
  });
}
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && game?.back()) event.preventDefault();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    pointer = null;
    game?.suspend();
  } else invalidate();
});
retry.onclick = () => location.reload();

const images = ['paper_logo', 'craft_desk', 'paper_button_honey', 'paper_button_lavender', 'paper_button_mint',
  'paper_button_sky', 'prize_card', 'record_card', 'target_card'];
try {
  const engine = import('./engine.mjs').then(module => { progress.value++; return module; });
  const [{ setup }] = await Promise.all([engine, ...images.map(async name => {
    const image = new Image();
    const file = name + '.webp';
    image.src = './assets/' + file;
    await image.decode();
    host.assets[file] = image;
    progress.value++;
  })]);
  game = setup(host);
  resize();
  new ResizeObserver(resize).observe(root);
  loading.hidden = true;
} catch (error) {
  showError(error);
}
