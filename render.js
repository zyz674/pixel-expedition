'use strict';
let W = 390,
  H = 760,
  gameScale = 1,
  ground,
  groundSize = 768,
  previousHud = '',
  vignette;
const palettes = [
  ['#a6b74d', '#b7c853', '#ced453', '#859948', '#efb864', '#ffdb79', '#6b833b'],
  ['#c3a347', '#d7af50', '#ddbe55', '#ae903e', '#d89047', '#ffdc86', '#907332'],
  ['#978450', '#a38f55', '#b3995b', '#867946', '#c89058', '#e9be65', '#675034'],
  ['#5b5066', '#695671', '#73617c', '#49425a', '#7a657b', '#b094b2', '#392e46'],
  ['#6c795b', '#7b8867', '#8d9067', '#5b7253', '#8b7862', '#eaa759', '#494d42'],
  ['#e6ae59', '#f4bb69', '#ffc971', '#dc9c4e', '#f3bb65', '#ffdf94', '#b56839'],
  ['#573639', '#623e41', '#754441', '#412934', '#7f4335', '#ff9632', '#311f31'],
  ['#93c2d6', '#a6d4df', '#b4e4ee', '#81acc6', '#bddde1', '#f4ffff', '#638daa'],
  ['#685468', '#756078', '#816b81', '#574961', '#884752', '#bc9a80', '#47364d'],
  ['#81605c', '#926759', '#a56c53', '#644c52', '#bb6845', '#ffbe54', '#483643'],
];
const props = [
  [0, 1, 2, 3],
  [5, 3, 4, 1],
  [6, 4, 0, 2],
  [7, 2, 14, 7],
  [8, 0, 2, 15],
  [9, 10, 9, 10],
  [11, 14, 11, 2],
  [12, 13, 15, 13],
  [15, 14, 4, 6],
  [11, 7, 14, 15],
];
function resizeField() {
  let w = innerWidth,
    h = innerHeight,
    c = $('field');
  let scale = Math.max(0.55, Math.min(w / 385, h / 595));
  W = w / scale;
  H = h / scale;
  let ratio = Math.min(devicePixelRatio, P.settings.low ? 1 : 1.75, 2050 / Math.max(w, h));
  c.width = Math.round(w * ratio);
  c.height = Math.round(h * ratio);
  gameScale = c.width / W;
  let ctx = c.getContext('2d');
  vignette = ctx.createRadialGradient(W / 2, H * 0.51, W * 0.13, W / 2, H * 0.51, Math.max(H, W) * 0.66);
  vignette.addColorStop(0, '#fff8a700');
  vignette.addColorStop(0.58, '#77291305');
  vignette.addColorStop(1, '#36132969');
}
function noise(i, j, n = 0) {
  let a = Math.sin(i * 117.713 + j * 98.782 + n * 13.778) * 39828.115;
  return a - Math.floor(a);
}
function makeGround(ch) {
  // Build one repeatable low-resolution texture per arena.
  let N = groundSize / 2,
    p = palettes[ch],
    c = canvas(N),
    g = c.getContext('2d');
  let seed = 271 + ch * 91;
  function random(n) {
    seed = (seed * 16807) % 2147483647;
    return Math.floor((seed * n) / 2147483647);
  }
  const rect = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  rect(0, 0, N, N, p[1]);
  for (let i = 0; i < 420; i++) {
    let x = random(N),
      y = random(N),
      a = random(3),
      w = 3 + random(13);
    for (let j = -w; j < w; j += 3) {
      let width = Math.round(Math.sqrt(w * w - j * j)) + random(3);
      rect(x - width, y + j, width * 2, 4, p[a]);
    }
  }
  let stone = [3, 6, 7, 8, 9].includes(ch);
  if (stone) {
    for (let j = 0; j < N / 16; j++)
      for (let i = -1; i < N / 24; i++) {
        let x = i * 24 + (j % 2) * 12,
          y = j * 16;
        rect(x, y, 24, 16, p[3]);
        rect(x + 1, y + 1, 23, 15, p[random(3)]);
        rect(x + 2, y + 1, 20, 1, p[2]);
        rect(x + 1, y + 3, 1, 11, p[2]);
      }
  }
  let path = (y) => N / 2 + Math.sin((y * TAU) / N) * 53 + Math.cos(((y * TAU) / N) * 2) * 11;
  g.globalAlpha = 0.72;
  for (let y = 0; y < N; y += 2) {
    let x = Math.round(path(y)),
      w = Math.round((ch === 8 ? 41 : 29) + Math.cos((y / N) * TAU * 3) * 7) + random(4);
    rect(x - w, y, 2 * w, 2, p[4]);
    for (let i = 0; i < 4; i++)
      rect(x + (random(2) ? 1 : -1) * (w + random(7)), y, random(7) + 1, 2, p[4]);
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 2800; i++) {
    let x = random(N),
      y = random(N),
      inPath = Math.abs(x - path(y)) < 32;
    if (stone || inPath || ch === 5) {
      g.globalAlpha = 0.42;
      rect(x, y, 1 + random(4), 1, random(2) ? p[5] : p[3]);
      if (i % 18 === 0) {
        rect(x, y, 6, 3, p[6]);
        rect(x + 1, y - 1, 5, 3, p[2]);
      }
    } else {
      g.globalAlpha = 0.58;
      let col = i % 3 ? p[3] : p[5];
      rect(x, y, 1, 2, col);
      rect(x + 1, y + 1, 2, 1, col);
      if (i % 3 === 1) {
        rect(x + 3, y - 1, 1, 2, col);
        rect(x + 4, y - 2, 1, 1, col);
      }
      if (i % 18 === 0) {
        g.globalAlpha = 1;
        rect(x, y, 1, 3, p[6]);
        rect(x - 1, y - 1, 3, 2, i % 4 ? '#fff9c7' : '#ffa23a');
        rect(x, y - 2, 1, 1, '#fff5ae');
      }
    }
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 48; i++) {
    let x = random(N),
      y = random(N);
    if (Math.abs(x - path(y)) > 37) continue;
    g.globalAlpha = 0.34;
    rect(x, y, 12, 5, p[6]);
    rect(x + 2, y + 4, 8, 2, p[6]);
    rect(x + 1, y - 1, 10, 5, p[5]);
    rect(x + 2, y - 2, 8, 1, '#fff0a6');
  }
  ground = c;
}
function landscape(g, r, cx, cy) {
  const ch = r.ch,
    n = groundSize;
  let left = cx - W / 2,
    top = cy - H / 2;
  g.imageSmoothingEnabled = false;
  for (let y = Math.floor(top / n - 0.5) * n + n / 2; y < top + H; y += n)
    for (let x = Math.floor(left / n - 0.5) * n + n / 2; x < left + W; x += n)
      g.drawImage(ground, x, y, n + 0.15, n + 0.15);
  g.imageSmoothingEnabled = true;
  const [w, h] = limits[ch];
  for (let j = Math.floor(top / 144) - 1; j <= (top + H) / 144 + 1; j++) {
    for (let i = Math.floor(left / 144) - 1; i <= (left + W) / 144 + 1; i++) {
      let a = noise(i, j, 1),
        x = Math.floor(144 * i + 44 + noise(i, j, 8) * 72),
        y = Math.floor(144 * j + 43 + noise(i, j, 5) * 68);
      if ((w && Math.abs(x) > w) || (Math.abs(y) > h && h) || a < 0.12) continue;
      let k = props[ch][Math.floor(noise(i, j, 2) * 4)],
        size = (k === 0 || k === 12 ? 90 : k === 5 || k === 6 ? 61 : 46) * (a * 0.4 + 0.82);
      if (x * x + y * y < 8800) continue;
      g.globalAlpha = dist(r, { x, y }) < size * 0.62 ? 0.38 : 0.92;
      ellipse(g, x - 6, y + size * 0.27, size * 0.48, size * 0.18, '#5636354d');
      sprite(g, 'props', k, x, y, size, a > 0.5);
      if (k === 14 && Math.sin(r.t * 3 + i) > 0) ellipse(g, x, y - size * 0.23, 11, 13, '#ffdd755d');
      g.globalAlpha = 1;
    }
  }
  if (w) {
    g.fillStyle = '#27152b95';
    g.fillRect(left - 2, top - 2, W + 4, Math.max(0, -h - top + 2));
    g.fillRect(left - 2, h, W + 4, Math.max(0, top + H - h + 2));
    g.fillRect(left - 2, -h, Math.max(0, -w - left + 2), 2 * h);
    g.fillRect(w, -h, Math.max(0, left + W - w + 2), 2 * h);
    let k = [0, 6, 6, 7, 0, 10, 11, 13, 15, 11][ch];
    for (let sign of [-1, 1]) {
      if (Math.abs(w * sign - cx) < W / 2 + 55)
        for (let y = -h; y <= h; y += 43)
          if (Math.abs(y - cy) < H / 2 + 65) sprite(g, 'props', k, sign * (w + 11), y, 57);
      if (Math.abs(h * sign - cy) < H / 2 + 55)
        for (let x = -w; x <= w; x += 49)
          if (Math.abs(x - cx) < W / 2 + 65) sprite(g, 'props', k, x, sign * (h + 13), 59);
    }
  }
}
function arc(g, x, y, r, col, line = 2, start = 0, end = TAU) {
  g.strokeStyle = col;
  g.lineWidth = line;
  g.beginPath();
  g.arc(x, y, r, start, end);
  g.stroke();
}
function miniBar(g, x, y, w, p, col) {
  g.fillStyle = '#301824';
  g.fillRect(x - w / 2, y, w, 6);
  g.fillStyle = col;
  g.fillRect(x - w / 2 + 1, y + 1, (w - 2) * clamp(p, 0, 1), 4);
  g.fillStyle = '#ffffff7a';
  g.fillRect(x - w / 2 + 1, y + 1, (w - 2) * clamp(p, 0, 1), 1);
}
function label(g, str, x, y, size, color) {
  g.font = '900 ' + size + 'px "Arial","Noto Sans CJK SC",sans-serif';
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.strokeStyle = '#401a27';
  g.lineWidth = size * 0.21;
  g.strokeText(str, x, y);
  g.fillStyle = color;
  g.fillText(str, x, y);
}
function renderFx(g, f) {
  let p = 1 - f.life / f.max,
    x = f.x,
    y = f.y,
    r = f.rad,
    col = f.col;
  g.save();
  g.globalAlpha = Math.min(1, 2 - 2 * p) * (P.settings.low ? 0.45 : f.type === 'beam' ? 0.55 : 0.88);
  switch (f.type) {
    case 'slash': {
      let a = f.a + (p - 0.5) * 3.4;
      for (let j = 0; j < 4; j++)
        arc(
          g,
          x,
          y,
          r * (0.83 + p * 0.17) - j * 4,
          j === 0 ? '#ffffdd' : col,
          5 - j * 0.7,
          a - 2 + j * 0.45,
          a + 1.5 - j * 0.36,
        );
      g.globalAlpha *= 0.17;
      ellipse(g, x, y, r, r, col);
      break;
    }
    case 'clone':
      sprite(g, 'heroes', 3, x - 22, y, 42, false, run.skin);
      break;
    case 'zap': {
      let t = f.end,
        d = dist(f, t),
        n = Math.ceil(d / 16);
      g.beginPath();
      g.moveTo(x, y);
      for (let i = 1; i < n; i++)
        g.lineTo(x + ((t.x - x) * i) / n + rand(13) - 6, y + ((t.y - y) * i) / n + rand(11) - 5);
      g.lineTo(t.x, t.y);
      g.strokeStyle = col;
      g.lineWidth = 6;
      g.stroke();
      g.strokeStyle = '#fff';
      g.lineWidth = 2.6;
      g.stroke();
      break;
    }
    case 'beam':
      g.fillStyle = col;
      g.fillRect(x - r * 0.4, y - H, 0.8 * r, H);
      g.fillStyle = '#fffde5';
      g.fillRect(x - r * 0.17, y - H, 0.34 * r, H);
      break;
    case 'meteor':
      sprite(g, 'skills', 5, x - 80 * (1 - p), y - 209 * (1 - p), 47);
      break;
    case 'puff':
      for (let i = 0; i < 5; i++)
        ellipse(
          g,
          x + Math.cos(1.26 * i) * p * r,
          y + Math.sin(1.26 * i) * p * r,
          r * 0.5 * (1 - p),
          r * 0.5 * (1 - p),
          col,
        );
      break;
    default:
      let radius = r * (0.25 + 0.75 * Math.sqrt(p));
      arc(g, x, y, radius, col, 5);
      arc(g, x, y, radius * 0.94, '#fff5cc', 2);
      if (f.type === 'frost')
        for (let j = 0; j < 7; j++)
          sprite(
            g,
            'skills',
            3,
            x + Math.cos(j * 0.897) * radius * 0.73,
            y + Math.sin(j * 0.897) * radius * 0.73,
            24,
          );
      g.globalAlpha *= 0.24;
      ellipse(g, x, y, radius, radius, col);
  }
  g.restore();
}
function paintBattle() {
  let g = $('field').getContext('2d'),
    r = run;
  g.setTransform(gameScale, 0, 0, gameScale, 0, 0);
  let power = P.settings.shake ? shake * 23 : 0,
    cx = Math.round(r.x + power * (Math.random() - 0.5)),
    cy = Math.round(r.y - H * 0.036 + power * (Math.random() - 0.5));
  g.save();
  g.translate(W / 2 - cx, H / 2 - cy);
  landscape(g, r, cx, cy);
  for (let z of r.areas) {
    if (z.k === 6) {
      sprite(g, 'skills', 6, z.x, z.y, 34);
      continue;
    }
    if (z.k === 1) {
      ellipse(g, z.x, z.y, z.rad, z.rad, '#ff562543');
      continue;
    }
    if (z.k !== 11 && z.k !== 8) continue;
    ellipse(g, z.x, z.y, z.rad, z.rad, z.col + '5e');
    arc(g, z.x, z.y, z.rad, z.col);
    if (z.k === 11) {
      g.save();
      g.translate(z.x, z.y);
      g.rotate(-r.t * 4);
      sprite(g, 'skills', 11, 0, 0, z.rad * 1.3);
      g.restore();
    } else
      for (let j = 0; j < 10; j++)
        ellipse(
          g,
          z.x + Math.sin(j * 3) * z.rad * 0.6,
          z.y + Math.cos(j * 3.8 + r.t) * z.rad * 0.6,
          4,
          4,
          '#dcff96',
        );
  }
  for (let o of r.objects) {
    let y = o.y + Math.sin(o.age * 5) * 2;
    if (o.type === 'xp') {
      g.save();
      g.translate(o.x, y);
      g.scale(0.78, 1);
      g.rotate(0.785);
      g.fillStyle = '#183a6c';
      g.fillRect(-6, -6, 12, 12);
      g.fillStyle = '#269dff';
      g.fillRect(-5, -5, 10, 10);
      g.fillStyle = '#63fbff';
      g.fillRect(-5, -5, 6, 7);
      g.fillStyle = 'white';
      g.fillRect(-5, -4, 3, 4);
      g.restore();
    } else if (o.type === 'coin') sprite(g, 'icons', 9, o.x, y, 17);
    else if (o.type === 'chest') sprite(g, 'icons', 11, o.x, y, 32);
    else sprite(g, 'skills', o.type === 'heart' ? 20 : o.type === 'magnet' ? 23 : 19, o.x, y, 26);
  }
  for (let z of r.threats) {
    if (z.mark) {
      ellipse(g, z.x, z.y, z.rad, z.rad, '#eb241448');
      ellipse(g, z.x, z.y, z.rad * (1 - z.life / z.max), z.rad * (1 - z.life / z.max), '#ed202271');
    }
  }
  for (let e of r.en) {
    if (Math.abs(e.x - cx) > W / 2 + 65 || Math.abs(e.y - cy) > H / 2 + 70) continue;
    let big = e.boss,
      m = e.kind,
      size = e.rad * (big ? 2.85 : 2.54),
      y = e.y - 3 - Math.abs(Math.sin(e.walk)) * 3;
    ellipse(g, e.x, e.y + e.rad * 0.72, e.rad * 1.12, e.rad * 0.4, '#51213766');
    if (e.rank > 0) ellipse(g, e.x, e.y + 5, e.rad * 1.29, e.rad * 1.05, big ? '#ff413254' : '#f3733295');
    if (e.dash && e.dash.t > 0.36) {
      g.strokeStyle = '#ff3739aa';
      g.lineWidth = 28;
      g.beginPath();
      g.moveTo(e.x, e.y);
      g.lineTo(e.x + Math.cos(e.dash.angle) * 150, e.y + Math.sin(e.dash.angle) * 150);
      g.stroke();
    }
    sprite(
      g,
      m > 15 ? 'boss' : 'mob',
      m >= 18 ? m - 18 : m >= 16 ? m - 6 : m,
      e.x,
      y,
      size,
      e.x > r.x,
      0,
      e.flash > 0,
    );
    if (e.rank === 1) sprite(g, 'icons', 12, e.x, y - e.rad * 1.4, 16);
    if (e.frozen > 0) ellipse(g, e.x, e.y, e.rad * 1.2, e.rad * 1.2, '#84e8ff88');
    if (e.fire > 0) sprite(g, 'skills', 1, e.x + 6, y - 8, 17);
    if (e.hp < e.max || big) miniBar(g, e.x, y - size * 0.54, big ? 78 : 25, e.hp / e.max, '#ff5945');
  }
  for (let p of r.pets) {
    sprite(g, 'boss', 10, p.x, p.y, 34, p.x < r.x);
  }
  let x = r.x,
    y = r.y - 5,
    stepY = Math.abs(Math.sin(r.t * (r.walking ? 12 : 3))) * (r.walking ? 4 : 1.8);
  ellipse(g, x, r.y + 14, 20, 7, '#4e263772');
  paintTrail(g, x, y + 14, r.t, activeTrail());
  if (r.shield) ellipse(g, x, y, 32, 32, '#90fbff99');
  if (r.grace > 0) arc(g, x, y, 31, '#fff6b9be', 2.5);
  g.save();
  g.translate(x, y - stepY);
  g.rotate(
    r.swing > 0
      ? Math.sin((r.swing / 0.24) * PI) * 0.19 * r.facing
      : r.walking
        ? Math.sin(r.t * 12) * 0.06
        : 0,
  );
  sprite(g, 'heroes', r.h, 0, 0, 52, r.facing < 0, r.skin, r.grace > 0.6 && r.grace < 0.76);
  g.restore();
  for (let p of orbiters(r)) {
    g.save();
    g.translate(p.x, p.y);
    g.rotate(p.a + 1);
    sprite(g, 'skills', 0, 0, 0, 30);
    g.restore();
  }
  for (let s of r.shots) {
    g.save();
    g.translate(s.x, s.y);
    g.rotate(s.a);
    g.fillStyle = s.color + '7a';
    g.fillRect(-22, -3, 21, 6);
    if (s.boomerang || s.arrow || s.knife) {
      g.rotate(s.boomerang ? r.t * 14 : 0.785);
      sprite(g, 'skills', s.boomerang ? 4 : s.arrow ? 10 : 0, 0, 0, 24);
    } else {
      ellipse(g, 0, 0, 9, 7, s.color);
      ellipse(g, 1, 0, 5, 4, '#fffbc2');
    }
    g.restore();
  }
  for (let f of fx) renderFx(g, f);
  for (let o of particles) {
    g.fillStyle = o.col;
    g.fillRect(o.x, o.y, o.size, o.size);
  }
  for (let f of floats) {
    g.globalAlpha = clamp(f.life * 5, 0, 1);
    label(g, f.txt, f.x, f.y, f.big ? 20 : 14, f.col);
  }
  // Keep attack warnings and the player's health above large spell effects.
  g.globalAlpha = 1;
  for (let z of r.threats) {
    if (z.mark) {
      arc(g, z.x, z.y, z.rad, '#631226', 5);
      arc(g, z.x, z.y, z.rad, '#ff4136', 3);
      arc(g, z.x, z.y, z.rad, '#ffed8e', 3, -PI / 2, TAU * (1 - z.life / z.max) - PI / 2);
    } else {
      ellipse(g, z.x, z.y, 10, 10, '#631226');
      ellipse(g, z.x, z.y, 8, 8, '#ff4216');
      ellipse(g, z.x, z.y, 5, 5, '#ffeb86');
    }
  }
  miniBar(g, x, y + 30, 50, r.hp / r.max, r.hp < r.max * 0.3 ? '#ff684a' : '#70f458');
  g.restore();
  g.fillStyle = vignette;
  g.fillRect(0, 0, W, H);
  if (!P.settings.low)
    for (let i = 0; i < 22; i++) {
      g.fillStyle = ['#fff8bdaa', '#ffb330c2', '#fff8dbb9'][i % 3];
      g.fillRect(
        (i * 227 + r.t * 16 + Math.sin(r.t + i) * 21) % W,
        (i * 77 + r.t * ((i % 4) + 1) * 11) % H,
        (i % 3) + 2,
        2,
      );
    }
  if (r.warnUntil > r.t) {
    label(g, r.warning, W / 2, H * 0.33, 22, '#ffe083');
  }
}
function hud(force = false) {
  let r = run,
    bar = $('hud');
  if (!r || mode !== 'play') return;
  let key = r.lv + '-' + r.level.join('') + '-' + r.evo.join() + '-' + P.settings.autoPick;
  if (force || key !== previousHud) {
    previousHud = key;
    bar.innerHTML = `<div class="line"><b class="lvl">Lv.${r.lv}</b><div class="grow vitality"><div><span id="lifeValue"></span>${P.settings.autoPick ? '<span class="autoMark">自动选择</span>' : ''}</div>${meter(0)}</div>${btn('pause', '<i></i><i></i>', 'mini pause', false, 'aria-label="暂停"')}</div>
  <div class="line"><span>${icon(6, '1.52rem')} <b id="kills"></b></span><strong id="clock"></strong><span>${icon(9, '1.58rem')} <b id="gold"></b></span></div>
  <div class="line" id="equips">${[0, 12].map((start) => '<div>' + r.level.map((l, i) => (l && i >= start && i < start + 12 ? '<div class="badge">' + skillArt(i, '1.48rem') + '<b>' + (r.evo.includes(i) ? '★' : l) + '</b></div>' : '')).join('') + '</div>').join('')}</div><div id="boss"></div>`;
  }
  $('lifeValue').textContent = '生命 ' + fmt(Math.max(0, Math.ceil(r.hp))) + ' / ' + fmt(r.max);
  $('lifeValue').classList.toggle('danger', r.hp < r.max * 0.3);
  $('kills').textContent = fmt(r.kills);
  $('clock').textContent = clock(r.t);
  $('gold').textContent = fmt(r.coins);
  bar.querySelector('.meter i').style.width = 100 * clamp(r.xp / required(r), 0, 1) + '%';
  let e = r.en.find((e) => e.boss);
  const bossMarkup = e
    ? '<div class="bossName">' +
      (e.furious ? '狂暴 · ' : '') +
      (e.rank === 4 ? bosses[r.ch] : e.rank === 2 ? '骷髅先锋' : '恶魔统领') +
      '　' +
      Math.ceil((e.hp / e.max) * 100) +
      '%' +
      meter(e.hp / e.max) +
      '</div>'
    : '<div class="boss-clock">' +
      (r.phase === 2 ? '最终首领' : '首领 ' + (r.phase + 1) + '/3') +
      '　' +
      clock(Math.max(0, Math.ceil((r.phase + 1) * phaseTime(r) - r.t))) +
      '</div>';
  if ($('boss')._markup !== bossMarkup) {
    $('boss').innerHTML = bossMarkup;
    $('boss')._markup = bossMarkup;
  }
}
