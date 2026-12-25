'use strict';
// Sprite atlas coordinates. Keep the originals intact, only choose source rectangles.
const sheets = {},
  boxes = {};
for (const [key, w, h, cols, rows] of [
  ['heroes', 1536, 1024, 3, 2],
  ['jade', 1536, 1024, 3, 2],
  ['astral', 1536, 1024, 3, 2],
  ['icons', 1254, 1254, 4, 4],
  ['skills', 1024, 1536, 4, 6],
  ['props', 1254, 1254, 4, 4],
  ['mob', 1254, 1254, 4, 4],
  ['boss', 1448, 1086, 4, 3],
]) {
  const img = new Image();
  img.src = 'media/' + key + '.webp';
  sheets[key] = img;
  boxes[key] = Array.from({ length: cols * rows }, (_, i) => [
    ((i % cols) * w) / cols,
    (Math.floor(i / cols) * h) / rows,
    w / cols,
    h / rows,
    w,
    h,
  ]);
}
boxes.icons = [
  [31, 34, 286, 286],
  [330, 40, 298, 275],
  [630, 35, 302, 287],
  [952, 35, 285, 290],
  [26, 340, 295, 291],
  [330, 343, 293, 292],
  [630, 341, 291, 290],
  [936, 328, 299, 305],
  [20, 638, 308, 282],
  [332, 648, 285, 285],
  [629, 644, 291, 284],
  [924, 632, 314, 304],
  [8, 942, 238, 266],
  [245, 945, 265, 277],
  [505, 948, 246, 277],
  [761, 931, 203, 295],
  [970, 938, 276, 296],
].map((b) => b.concat(1254, 1254));
boxes.heroes = [
  [4, 1, 484, 486],
  [522, 0, 486, 487],
  [1030, 0, 495, 487],
  [3, 520, 464, 492],
  [509, 520, 506, 492],
  [1037, 520, 496, 498],
].map((b) => b.concat(1536, 1024));
boxes.mob[7] = [954, 338, 293, 286, 1254, 1254];
boxes.mob[13] = [308, 938, 278, 300, 1254, 1254];
boxes.mob[14] = [587, 937, 335, 308, 1254, 1254];
const costumes = ['heroes', 'jade', 'astral'];
boxes.jade = boxes.astral = boxes.heroes.map((b, i) =>
  i === 4 ? [495, 516, 529, 495, 1536, 1024] : i === 1 ? [518, 0, 498, 493, 1536, 1024] : b,
);
function icon(i, s = '1.45em', k = 'icons') {
  let [x, y, w, h, W, H] = boxes[k][i];
  return (
    '<i aria-hidden="true" class="icon" style="--s:' +
    s +
    ';background:url(' +
    sheets[k].getAttribute('src') +
    ') ' +
    (100 * x) / (W - w) +
    '% ' +
    (100 * y) / (H - h) +
    '% / ' +
    (100 * W) / w +
    '% ' +
    (100 * H) / h +
    '% no-repeat;"></i>'
  );
}
const heroArt = (h, s, skin = P.skin[h]) => icon(h, s, costumes[skin]),
  skillArt = (i, s) => icon(i, s, 'skills'),
  mobArt = (i, s) => (i < 16 ? icon(i, s, 'mob') : icon(i - 6, s, 'boss'));
function canvas(w, h = w) {
  let c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}
const atlas = new Map();
function sprite(ctx, k, i, x, y, w, flip = false, skin = 0, flash = false) {
  if (k === 'heroes') k = costumes[skin];
  const key = k + i + ':' + skin + ':' + flash;
  let c = atlas.get(key);
  if (!c) {
    const img = sheets[k];
    if (!img.naturalWidth) return;
    let size = k === 'boss' || costumes.includes(k) ? 144 : k === 'props' ? 136 : 80;
    c = canvas(size);
    let g = c.getContext('2d');
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, ...boxes[k][i].slice(0, 4), 0, 0, size, size);
    if (flash) {
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = k === 'boss' ? '#fffff535' : '#fffff593';
      g.fillRect(0, 0, size, size);
    }
    atlas.set(key, c);
  }
  if (flip) {
    ctx.save();
    ctx.scale(-1, 1);
    x = -x;
  }
  ctx.drawImage(c, Math.round(x - w / 2), Math.round(y - w / 2), w, w);
  if (flip) ctx.restore();
}
function ellipse(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, w, h, 0, 0, TAU);
  ctx.fill();
}
function bonfire(g, x, y, u, t) {
  g.save();
  g.translate(Math.floor(x), Math.floor(y));
  g.scale(u, u);
  let grad = g.createRadialGradient(0, -6, 1, 0, -6, 23);
  grad.addColorStop(0, '#ffdc38b3');
  grad.addColorStop(1, '#ffa90000');
  g.fillStyle = grad;
  g.fillRect(-24, -31, 48, 48);
  ellipse(g, 0, 0, 14, 4, '#63263775');
  function block(x, y, w, h, col) {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  }
  for (let a = 0; a < 12; a++) {
    let X = Math.round(10 * Math.cos(a * 0.5236)),
      Y = Math.round(3 * Math.sin(a * 0.5236)) - 2;
    block(X - 3, Y - 1, 6, 4, '#41202c');
    block(X - 2, Y - 2, 4, 3, '#765061');
    block(X - 2, Y - 2, 3, 1, '#ffc77d');
  }
  for (let q of [1, -1]) {
    g.save();
    g.rotate(q * 0.31);
    block(-9, -4, 18, 5, '#3b1924');
    block(-8, -3, 16, 2, '#9f4624');
    block(5, -3, 2, 2, '#ff9e52');
    g.restore();
  }
  for (let i = 0; i < 3; i++)
    for (let j = -6 + i * 2; j <= 6 - i * 2; j++) {
      let h = Math.floor(
        (1 - Math.abs(j) / 8) *
          (13 - i * 4 + 3 * Math.sin(j * 2 + t * 8) + 2 * Math.sin(t * 15 + j * 0.7)),
      );
      block(j, -h - 3, 1, h + 1, ['#ec361b', '#ff941e', '#fff692'][i]);
    }
  for (let i = 0; i < 6; i++)
    block(Math.round(4 * Math.sin(t + i)), Math.round(-9 - ((i * 5 + t * 8) % 18)), 1, 1, '#fff9b2');
  g.restore();
}
let lastCamp = 0;
function paintCamp(t) {
  if (t - lastCamp < 1 / (P.settings.low ? 15 : 30)) return;
  lastCamp = t;
  let c = $('scenery'),
    w = innerWidth,
    h = innerHeight,
    g = c.getContext('2d');
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  g.clearRect(0, 0, w, h);
  let tall = w / h < 0.9,
    u = Math.min(w / 410, h / 690),
    y = h * (tall ? 0.585 : 0.614);
  bonfire(g, w * (tall ? 0.216 : 0.335), y, 2.6 * u, t);
  // A small fluttering pennant above the camp gate.
  if (w / h < 2) {
    let X = w * (tall ? 0.14 : 0.147),
      Y = h * (tall ? 0.424 : 0.235),
      length = (tall ? 26 : 56) * u;
    for (let j = 0; j < length; j += 2) {
      let a = j / length,
        offset = Math.round(Math.sin(t * 4 - a * 6.5) * 3 * u * a),
        height = (tall ? 9 : 15) * u * (1 - a * 0.77);
      g.fillStyle = a > 0.8 ? '#ffc144' : '#a8261c';
      g.fillRect(X + j, Y + offset, 2, height);
      g.fillStyle = '#ff5d20';
      g.fillRect(X + j, Y + offset + 1, 2, height * 0.47);
    }
  }
  let left = 0.18 + 0.068 * Math.sin(t * 0.45);
  if (!tall) {
    for (let a = 0; a < 2; a++) {
      let x = w * (a ? 1 - left : left),
        z = h * (0.527 + a * 0.028) + Math.abs(Math.sin(t * 5)) * -3;
      ellipse(g, x, z + 16 * u, 14 * u, 3 * u, '#54212470');
      sprite(g, 'heroes', a ? 2 : 1, x, z, 37 * u, Math.cos(t * 0.45) * (a ? -1 : 1) < 0);
    }
  } else {
    let x = w * (0.74 + 0.044 * Math.sin(t * 0.52)),
      z = h * 0.537 - Math.abs(Math.sin(t * 4)) * 2;
    ellipse(g, x, z + 11 * u, 11 * u, 3 * u, '#54212470');
    sprite(g, 'heroes', 2, x, z, 25 * u, Math.cos(t * 0.52) < 0);
  }
  for (let i = 0; i < (P.settings.low ? 14 : 44); i++) {
    let a = (i * 97 + t * (12 + (i % 5) * 5)) % (h * 0.95),
      b = (i * 313 + Math.sin(t + i) * 22 + t * (7 + (i % 8))) % w;
    g.fillStyle = ['#fffbd2', '#f88317', '#ffca41', '#fff6aa'][i % 4];
    g.globalAlpha = 0.54 + 0.37 * Math.sin(i + t * 2);
    let s = (i % 3 ? 2 : 4) * u;
    g.fillRect(b, a, s * 1.5, s);
    if (i % 3 === 0) g.fillRect(b + s, a - s * 0.6, s, s);
  }
  g.globalAlpha = 1;
}
// Real decoded sounds only. Resume the AudioContext on the first user interaction.
const sound = {
  ctx: null,
  bank: {},
  last: {},
  track: '',
  bg: null,
  load() {
    if (this.ctx) {
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
      return;
    }
    let A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    try {
      this.ctx = new A();
    } catch {
      return;
    }
    this.ctx.resume().catch(() => {});
    for (const k of str('tap camp road up slash pop hit coin boom chest spell rush boss win loss')) {
      const path = 'audio/' + k + '.mp3';
      fetch(path)
        .then((r) => r.arrayBuffer())
        .then((b) => this.ctx.decodeAudioData(b))
        .then((buf) => {
          this.bank[k] = buf;
          if (k === this.track) this.music(k);
        })
        .catch(() => {});
    }
  },
  play(k, amount, loop = false) {
    if (!this.bank[k] || document.hidden || storageConflict) return;
    const a = this.ctx.createBufferSource(),
      v = this.ctx.createGain();
    a.buffer = this.bank[k];
    a.loop = loop;
    v.gain.value = amount;
    a.connect(v).connect(this.ctx.destination);
    a.start();
    return a;
  },
  music(k) {
    if (this.bg && (this.track !== k || !P.settings.music || document.hidden)) {
      this.bg.stop();
      this.bg = null;
    }
    this.track = k;
    if (!this.bg && P.settings.music)
      this.bg = this.play(
        k,
        { camp: 0.61, road: 0.37, boss: 0.22, rush: 0.22, win: 0.75, loss: 0.75 }[k],
        !['win', 'loss'].includes(k),
      );
  },
};
function sfx(k, vol = 0.48, interval = 65) {
  if (!P.settings.sfx || !sound.ctx) return;
  let now = performance.now();
  if (now - (sound.last[k] || 0) < interval) return;
  sound.last[k] = now;
  sound.play(k, vol);
}
function vibrate(n) {
  if (P.settings.buzz && navigator.vibrate && !document.hidden) {
    try {
      navigator.vibrate(n);
    } catch {}
  }
}
