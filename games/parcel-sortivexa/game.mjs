const root = document.querySelector('main');
const overlay = document.querySelector('#art');
const surface = document.querySelector('#scene');
const loading = document.querySelector('#loading');
const status = loading.querySelector('p');
const ctx = overlay.getContext('2d');
const gl = surface.getContext('webgl2', { alpha: false, antialias: true, depth: true });
const gameName = document.body.dataset.game;
const assets = Object.create(null);
const buttons = new Map();
let activeButtons = new Set();
let frame = 0;
let game;
let extent = [0, 0, 0, 0];
let failed = false;
function fail(error) {
  failed = true;
  cancelAnimationFrame(frame);
  frame = 0;
  console.error(error);
  loading.hidden = false;
  status.textContent = error.message?.includes('WebGL') ? '当前浏览器无法启用 WebGL 2。' : '游戏资源加载失败，请重试。';
  loading.querySelector('button').hidden = false;
}
loading.querySelector('button').onclick = () => location.reload();

const font = (size, weight) => weight + ' ' + size + 'px "Microsoft YaHei", "PingFang SC", system-ui, sans-serif';
const rgba = (c, a = (c >>> 24) / 255) => 'rgba(' + ((c >>> 16) & 255) + ',' + ((c >>> 8) & 255) + ',' + (c & 255) + ',' + a + ')';
function gradient(c, spec) {
  const [kind, pos, colors, stops] = spec;
  const result = kind === 'linear' ? c.createLinearGradient(...pos) : c.createRadialGradient(...pos);
  colors.forEach((color, i) => result.addColorStop(stops?.[i] ?? i / Math.max(1, colors.length - 1), rgba(color)));
  return result;
}
function invalidate() {
  if (game && !frame && !failed && !document.hidden) frame = requestAnimationFrame(draw);
}
function draw(now) {
  frame = 0;
  ctx.resetTransform();
  ctx.globalAlpha = 1;
  ctx.clearRect(0, 0, overlay.width, overlay.height);
  try { game.draw(now); } catch (error) { fail(error); }
}
const host = {
  assets, gl, ctx, invalidate, font,
  now: () => performance.now(),
  number: value => new Intl.NumberFormat('zh-CN').format(BigInt(value)),
  storage: key => { try { return JSON.parse(localStorage.getItem(gameName + ':' + key)) ?? {}; } catch { return {}; } },
  save: (key, values) => { try { localStorage.setItem(gameName + ':' + key, JSON.stringify(values)); } catch {} },
  haptic: cue => navigator.vibrate?.(cue === 1 ? 20 : 8),
  warn: message => console.warn(message),
  path: () => new Path2D(),
  measure(text, size, weight) { ctx.font = font(size, weight); return ctx.measureText(text).width; },
  linear: (x, y, u, v, colors, stops) => ['linear', [x,y,u,v], colors, stops],
  radial: (x, y, r, colors, stops) => ['radial', [x,y,0,x,y,r], colors, stops],
  pen(c, color, alpha, spec, width, cap, join) {
    c.globalAlpha = alpha / 255;
    c.fillStyle = c.strokeStyle = spec ? gradient(c, spec) : rgba(color, 1);
    c.lineWidth = Math.max(.01, width);
    c.lineCap = cap;
    c.lineJoin = join;
  },
  cover(c, color) {
    c.save();
    c.resetTransform();
    c.globalAlpha = 1;
    c.fillStyle = rgba(color);
    c.fillRect(0, 0, overlay.width, overlay.height);
    c.restore();
  },
  clearRect: (x,y,w,h) => ctx.clearRect(x,y,w,h),
  hideScene() { surface.hidden = true; },
  sceneViewport(x,y,w,h) {
    surface.hidden = false;
    if (extent[0] === x && extent[1] === y && extent[2] === w && extent[3] === h) return false;
    extent = [x,y,w,h];
    Object.assign(surface.style, {left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    surface.width = w;
    surface.height = h;
    return true;
  },
  beginButtons() { activeButtons.clear(); },
  button(id, label, x, y, w, h) {
    activeButtons.add(id);
    let button = buttons.get(id);
    if (!button) {
      button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', label);
      button.addEventListener('click', () => game.press(id));
      button.addEventListener('focus', invalidate);
      button.addEventListener('blur', invalidate);
      root.append(button);
      buttons.set(id, button);
    }
    button.hidden = false;
    const bounds = [x,y,w,h].join();
    if (button.dataset.bounds !== bounds) {
      button.dataset.bounds = bounds;
      Object.assign(button.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});
    }
    return button.matches(':active,:focus-visible');
  },
  endButtons() { for (const [id, button] of buttons) if (!activeButtons.has(id)) button.hidden = true; },
};
function resize() {
  const w = Math.max(1, root.clientWidth);
  const h = Math.max(1, root.clientHeight);
  if (overlay.width === w && overlay.height === h) return;
  overlay.width = w;
  overlay.height = h;
  if (gameName === 'lucky') host.sceneViewport(0,0,w,h);
  game?.resize(w,h);
  invalidate();
}
const pointers = new Set();
const send = (type, event) => {
  if (!game) return;
  const rect = root.getBoundingClientRect();
  game.touch(type, event.pointerId, event.clientX - rect.left, event.clientY - rect.top);
};
overlay.addEventListener('pointerdown', e => {
  if (e.button !== 0 || (gameName === 'parcel' && pointers.size)) return;
  send(pointers.size ? 5 : 0, e);
  pointers.add(e.pointerId);
  overlay.setPointerCapture(e.pointerId);
});
overlay.addEventListener('pointermove', e => { if (pointers.has(e.pointerId)) send(2,e); });
overlay.addEventListener('pointerup', e => {
  if (pointers.delete(e.pointerId)) send(pointers.size ? 6 : 1,e);
});
for (const type of ['pointercancel','lostpointercapture']) {
  overlay.addEventListener(type, e => { if (pointers.delete(e.pointerId)) send(3,e); });
}
document.addEventListener('visibilitychange', () => { game?.foreground(!document.hidden); invalidate(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && game?.back()) { e.preventDefault(); invalidate(); } });
surface.addEventListener('webglcontextlost', e => { e.preventDefault(); fail(Error('WebGL 场景中断')); });

async function load(path) {
  const url = './assets/' + path;
  if (/\.(vert|frag)$/.test(path) || path.startsWith('materials/')) {
    const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
    if (!response.ok) throw Error('资源 ' + path);
    if (/\.(vert|frag)$/.test(path)) return response.text();
    const options = { premultiplyAlpha:'none', colorSpaceConversion:'none' };
    const atlas = await createImageBitmap(await response.blob(), options);
    const { width, height } = atlas;
    const layers = await Promise.all(Array.from({length:height/width}, (_, index) =>
      createImageBitmap(atlas, 0, index * width, width, width, options)));
    atlas.close();
    return { width, height, layers };
  }
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

try {
  const [{ setup }, { paths }] = await Promise.all([import('./engine.mjs'), import('./assets.mjs')]);
  await Promise.all(paths.map(async path => { assets[path] = await load(path); }));
  game = setup(host);
  resize();
  new ResizeObserver(resize).observe(root);
  loading.hidden = true;
  invalidate();
} catch (error) { fail(error); }
