'use strict';
// Fixed-timestep combat. The run is a JSON snapshot, visual effects are transient.
let particles = [],
  fx = [],
  floats = [],
  shake = 0,
  tipTimer;
function freshRun() {
  let st = getStats(),
    h = P.hero;
  return {
    version: 1,
    pace: P.pace === 2 && !P.cleared.includes(P.chapter) ? 0 : P.pace,
    danger: 0,
    lastDanger: -100,
    nextHunt: P.pace === 1 ? 40 : P.pace === 2 ? 20 : 88,
    nextHazard: P.pace === 1 ? 22 : P.pace === 2 ? 12 : 55,
    h,
    skin: P.skin[h],
    ch: P.chapter,
    st,
    tal: P.tal.slice(),
    x: 0,
    y: 0,
    hp: st.hp,
    max: st.hp,
    t: 0,
    lv: 1,
    xp: 0,
    level: zeros(24),
    cd: zeros(12),
    evo: [],
    en: [],
    objects: [],
    shots: [],
    areas: [],
    threats: [],
    pets: [],
    damage: zeros(14),
    hits: 0,
    kills: 0,
    coins: 0,
    rewards: [],
    revived: false,
    atk: 0,
    grace: 2,
    swing: 0,
    phase: 0,
    spawn: 0,
    uid: 0,
    shield: 0,
    pulse: 0,
    magnet: 0,
    facing: 1,
    walking: false,
    choice: null,
    rerolls: 3,
    pending: [],
    warning: '',
    warnUntil: 0,
    dead: false,
  };
}
function enterGame(r) {
  clearControl();
  hidePanel();
  mode = 'play';
  $('toast').classList.remove('show');
  run = P.run = r;
  $('camp').hidden = true;
  $('battle').hidden = false;
  particles = [];
  fx = [];
  floats = [];
  shake = 0;
  accum = 0;
  resizeField();
  makeGround(r.ch);
  if (!r.en.length && !r.t) for (let j = 0; j < 11; j++) spawn(0, 127 + rand(107), j * 2.4);
  if (r.t && (!r.lastRestore || r.t - r.lastRestore >= 6)) {
    r.grace = Math.max(r.grace, 1.1);
    r.lastRestore = r.t;
  }
  hud(true);
  paintBattle();
  selectMusic();
  save();
  if (r.dead) death();
  else if (r.choice) choicePanel();
  else if (r.pending.length) treasure();
  else tip(r.t ? '已恢复远征进度' : '拖动屏幕移动 · 自动攻击', 3400);
}
function tip(txt, time = 1700) {
  $('tip').textContent = txt;
  $('tip').classList.add('show');
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => $('tip').classList.remove('show'), time);
}
function selectMusic() {
  if (mode !== 'play') return;
  sound.music(
    run.en.some((e) => e.boss)
      ? 'boss'
      : worldTime(run) >= 840 || (worldTime(run) >= 180 && worldTime(run) < 300)
        ? 'rush'
        : 'road',
  );
}
function warning(msg) {
  run.warning = msg;
  run.warnUntil = run.t + 2.75;
  sfx('boom', 0.55);
  vibrate([60, 60, 100]);
  shake = 0.22;
}
function inside(a, gap = 0) {
  const [w, h] = limits[run.ch];
  if (w) {
    a.x = clamp(a.x, -w + gap, w - gap);
    a.y = clamp(a.y, -h + gap, h - gap);
  }
  return a;
}
function locationNear(r, len, angle) {
  let p = {};
  for (let j = 0; j < 8; j++) {
    p = inside({ x: r.x + Math.cos(angle) * len, y: r.y + Math.sin(angle) * len }, 10);
    if (dist(r, p) > len * 0.72) return p;
    angle += 0.89;
  }
  return p;
}
function spawn(rank = 0, len = 248 + rand(86), angle = Math.random() * TAU) {
  let r = run,
    p = locationNear(r, len, angle),
    boss = rank >= 2,
    final = rank === 4;
  let species = final
    ? 18 + r.ch
    : rank === 3
      ? 17
      : rank === 2
        ? 16
        : pick(roster[r.ch].slice(0, Math.min(4, 2 + Math.floor(worldTime(r) / 38))));
  const age = worldTime(r),
    heat = clamp((age - 40) / 530, 0, 1);
  let health =
    (boss
      ? [0, 0, 2020, 5950, 15500][rank]
      : (16 + age * 0.096 + age * age * 0.000125) * (rank ? 4 : 1) * (0.89 + Math.random() * 0.22)) *
    (1 + r.ch * 0.36) *
    (r.pace === 2 ? (boss ? 2 : 1.7) : r.pace === 1 ? 0.98 : 1) *
    (boss ? 1 : 1 + heat * 0.65 + Math.min(0.25, r.ch * 0.04));
  let e = {
    ...p,
    id: ++r.uid,
    rank,
    boss,
    kind: species,
    rad: final ? 34 : boss ? 26 : rank ? 19 : 13,
    charge: 0.135 * health,
    chargedAt: r.t,
    hp: health,
    max: health,
    spd: boss
      ? 45 + r.ch * 1.6
      : (30 + rand(14) + age * 0.023 + r.ch * 0.6) *
        (rank ? 1.35 : [2, 7, 14].includes(species) ? 1.28 : 1) *
        (1 + heat * 0.28 + (r.pace === 2 ? 0.22 : 0)),
    flash: 0,
    fire: 0,
    frozen: 0,
    alert: 2,
    act: 0,
    knock: 0,
    walk: Math.random() * TAU,
  };
  r.en.push(e);
  unique(P.found, species);
  if (boss) {
    warning((final ? '最终首领 · ' + bosses[r.ch] : rank === 2 ? '骷髅先锋' : '恶魔统领') + ' 来袭');
    selectMusic();
  }
}
function nearest(origin, d = Infinity, list = run.en) {
  let min = d * d,
    n = null;
  for (let m of list) {
    if (m.hp <= 0) continue;
    let ds = (origin.x - m.x) ** 2 + (origin.y - m.y) ** 2;
    if (ds < min) {
      min = ds;
      n = m;
    }
  }
  return n;
}
function effect(type, o, col, rad, life = 0.28, data = {}) {
  if (fx.length > (P.settings.low ? 38 : 95)) return;
  fx.push({ type, x: o.x, y: o.y, col, rad, life, max: life, ...data });
}
function particle(o, col, n = 5) {
  for (
    let j = 0;
    j < (P.settings.low ? Math.ceil(n / 3) : n) && particles.length < (P.settings.low ? 75 : 250);
    j++
  ) {
    let a = Math.random() * TAU,
      s = 18 + rand(84);
    particles.push({
      x: o.x,
      y: o.y,
      vx: Math.cos(a) * s,
      vy: Math.sin(a) * s - 27,
      life: 0.2 + Math.random() * 0.26,
      col,
      size: 2 + rand(3),
    });
  }
}
function textAt(o, txt, col, big = false) {
  if (!P.settings.numbers || floats.length > (P.settings.low ? 15 : 48)) return;
  floats.push({ x: o.x + rand(16) - 8, y: o.y - (o.rad || 18), txt, col, big, life: 0.52 });
}
function damage(e, power, k, knock = 0) {
  if (e.hp <= 0) return;
  let r = run,
    l = r.level,
    st = r.st;
  let crit = Math.random() * 100 < st.crit + l[14] * 8;
  let dmg = Math.ceil(
    st.atk * power * (1 + l[13] * 0.15 + st.extra * 0.08) * (crit ? st.critD + l[19] * 0.35 : 1),
  );
  // Boss armor absorbs sustained burst damage, with a short initial window for big hits.
  if (e.boss) {
    let charge = Math.min(
      0.135 * e.max,
      e.charge + (e.max * (r.t - e.chargedAt)) / ([1, 1, 12, 18, 27][e.rank] * (r.pace === 2 ? 1.35 : 1)),
    );
    dmg = Math.min(dmg, Math.max(0, Math.ceil(charge)));
    e.charge = charge - dmg;
    e.chargedAt = r.t;
    if (!dmg) return;
  }
  r.damage[k] += Math.min(dmg, e.hp);
  e.hp -= dmg;
  e.flash = 0.067;
  if (knock && !e.boss) e.knock = knock;
  textAt(e, dmg, crit ? '#ffdd24' : '#fffce1', crit);
  if (e.hp <= 0) kill(e);
}
function heal(n) {
  let r = run;
  r.hp = Math.min(r.max, r.hp + n);
}
function hurt(amount) {
  let r = run;
  if (r.grace > 0 || r.hp <= 0) return;
  let dmg = Math.max(
    1,
    Math.round((amount + r.ch * 1.4) * (r.pace === 2 ? 1.4 : 1) * (100 / (100 + 4 * r.st.def))),
  );
  if (r.shield > 0) {
    r.shield--;
    dmg = 0;
  }
  r.hp -= dmg;
  r.grace = 0.76;
  r.hits++;
  shake = 0.17;
  sfx('hit', 0.52);
  vibrate(26);
  textAt(r, dmg ? '-' + dmg : '格挡', '#ff6554', true);
  particle(r, '#fc5a39');
}
function drop(e, type, n = 1) {
  run.objects.push({ x: e.x + rand(11) - 5, y: e.y + rand(9) - 4, type, n, age: 0 });
}
function kill(e) {
  let r = run;
  r.kills++;
  P.kills++;
  P.daily[0]++;
  particle(e, e.rank ? '#ffe165' : '#fff4bf', e.rank ? 16 : 5);
  effect('puff', e, '#fffae7', e.rad, 0.24);
  sfx('pop', 0.15, 140);
  if (e.rank === 4) {
    r.won = true;
    return;
  }
  if (e.boss) {
    r.pending.push({ q: qualityRoll(1), s: rand(6), n: 120 + 50 * r.ch });
    r.magnet = 4;
    r.threats = [];
    heal(r.max * 0.22);
    shake = 0.3;
  } else if (e.rank === 1) {
    if (Math.random() < (e.hunter ? 0.032 : 0.087)) drop(e, 'chest');
    else if (!e.hunter || rand(5) === 0) drop(e, pick(['heart', 'magnet', 'bomb', 'coin']), 8);
  }
  if (r.kills % 20 === 0) heal(r.tal[6] * 2);
  if (e.boss || e.rank || r.t < 8 || Math.random() < 0.34) drop(e, 'xp', e.boss ? 12 : e.rank ? 2 : 1);
  if (rand(13) === 0) drop(e, 'coin', 1 + Math.floor(r.ch / 3));
  if (rand(510) === 0) drop(e, pick(['heart', 'magnet', 'bomb']));
}
function areaHit(p, radius, pow, k, special) {
  for (let e of run.en) {
    if (e.hp <= 0 || (p.x - e.x) ** 2 + (p.y - e.y) ** 2 > (radius + e.rad) ** 2) continue;
    damage(e, pow, k, k === 12 ? 0.09 : 0);
    if (special) special(e);
  }
}
function shot(p, a, speed, pow, k, life = 0.97, pierce = 0, extra = {}) {
  if (run.shots.length > 140) return;
  run.shots.push({
    x: p.x,
    y: p.y,
    vx: Math.cos(a) * speed,
    vy: Math.sin(a) * speed,
    k,
    pow,
    pierce,
    life,
    color: colors[k] || '#fff799',
    a,
    hit: [],
    ...extra,
  });
}
function volley(p, e, n, pow, k, pierce, speed, ex = {}) {
  let a = ang(p, e);
  for (let j = 0; j < n; j++) shot(p, a + (j - (n - 1) * 0.5) * 0.15, speed, pow, k, 1.22, pierce, ex);
}
const heroTint = (r) => ['#ffe476', '#69ffb3', '#e394ff'][r.skin],
  extraShots = (r) => r.level[22] + r.tal[7],
  areaScale = (r) => 1 + r.level[15] * 0.12,
  duration = (r) => 1 + r.level[18] * 0.25;
function attack() {
  let r = run,
    h = r.h,
    e = nearest(r, h === 0 ? 104 * areaScale(r) : h === 4 ? 131 * areaScale(r) : 231);
  if (!e) {
    r.atk = 0.09;
    return;
  }
  let a = ang(r, e),
    s = areaScale(r),
    extra = extraShots(r);
  r.facing = e.x < r.x ? -1 : 1;
  r.swing = 0.24;
  r.atk = [0.64, 0.88, 0.62, 0.42, 0.97, 1][h] / (1 + r.level[12] * 0.18 + r.tal[2] * 0.05);
  let tint = heroTint(r);
  sfx(h === 1 || h === 5 ? 'spell' : 'slash', 0.37, 260);
  switch (h) {
    case 0:
      effect('slash', r, tint, 104 * s, 0.25, { a });
      areaHit(r, 104 * s, 1.42, 12);
      if (extra) volley(r, e, extra, 0.7, 12, 2, 320, { color: tint });
      break;
    case 1:
      volley(r, e, 1 + extra, 1.34, 12, 0, 268, {
        blast: 62 * s,
        fire: true,
        color: r.skin ? tint : '#ff702a',
      });
      break;
    case 2:
      volley(r, e, 3 + extra, 1.15, 12, 4, 430, { arrow: true, color: tint });
      break;
    case 3:
      volley(r, e, 1 + extra, 1.24, 12, 2, 409, { knife: true, color: '#dfa8ff' });
      let target = pick(r.en.filter((m) => dist(m, r) < 210));
      if (target && target.hp > 0) {
        effect('clone', target, '#b37aff', 44, 0.32);
        effect('slash', target, r.skin ? tint : '#cf77ff', 44, 0.26, { a });
        areaHit(target, 42 * s, 0.71, 12);
      }
      break;
    case 4:
      effect('ring', r, tint, 131 * s, 0.41);
      effect('beam', e, tint, 40, 0.38);
      areaHit(r, 131 * s, 2.45 + 0.15 * extra, 12);
      break;
    case 5:
      volley(r, e, 1 + extra, 0.98, 12, 1, 290, { color: r.skin ? tint : '#45ffb2', blast: 36 * s });
      break;
  }
}
function updatePets(dt) {
  let r = run;
  if (r.h !== 5) return;
  let cap = 3 + Math.min(3, Math.floor(r.lv / 10));
  while (r.pets.length < cap) r.pets.push({ x: r.x, y: r.y, cd: 0 });
  r.pets.forEach((p, i) => {
    let e = nearest(p, 238),
      d = dist(p, r);
    let t =
      d < 265 && e
        ? e
        : {
            x: r.x + Math.sin((i * TAU) / cap + r.t) * 50,
            y: r.y + Math.cos((i * TAU) / cap + r.t) * 50,
          };
    let a = ang(p, t);
    p.cd -= dt;
    if (dist(p, t) > 20) {
      p.x += Math.cos(a) * dt * 166;
      p.y += Math.sin(a) * dt * 166;
    }
    if (p.cd <= 0 && e && dist(e, p) < 38) {
      effect('slash', p, '#82ffc7', 36, 0.27, { a });
      areaHit(p, 35, 1.08, 12);
      p.cd = 0.73;
    }
  });
}
function orbiters(r) {
  let n = r.level[0] ? r.level[0] + 1 + (r.evo.includes(0) ? 4 : 0) : 0,
    arr = [];
  for (let j = 0; j < n; j++) {
    let double = r.evo.includes(0) && j % 2 === 1;
    let a = r.t * (double ? -4.5 : 3.3) + (j * TAU) / n,
      rad = (double ? 106 : 70) * areaScale(r);
    arr.push({ x: r.x + Math.cos(a) * rad, y: r.y + Math.sin(a) * rad, a });
  }
  return arr;
}
function cast(k) {
  let r = run,
    v = r.level[k],
    ev = r.evo.includes(k),
    mul = ev ? 1.8 : 1;
  let pow = (0.81 + v * 0.235) * mul,
    s = areaScale(r) * (ev ? 1.36 : 1),
    n = extraShots(r) + (ev ? 3 : 0),
    t = duration(r),
    col = ev ? '#fff18b' : colors[k],
    e = nearest(r, 246);
  if (k !== 0 && !e) {
    r.cd[k] = 0.14;
    return;
  }
  let cd = [0.215, 2.05, 2.54, 3.05, 2.35, 3.24, 5.1, 2.99, 3.9, 4.05, 1.79, 4.82][k];
  r.cd[k] =
    cd * (1 - Math.min(0.65, r.st.cd / 100 + r.level[17] * 0.08)) * (ev ? 0.76 : 1) * (1 - v * 0.046);
  if (k === 0) {
    for (let p of orbiters(r)) areaHit(p, 18 * s, 0.43 * pow, 0);
    return;
  }
  if (ev) particle(r, col, 7);
  switch (k) {
    case 1:
      volley(r, e, 1 + n + Math.floor(v / 2), pow, k, 0, 290, {
        blast: (40 + v * 5) * s,
        fire: true,
        color: col,
      });
      break;
    case 2: {
      let last = r,
        targets = r.en.filter((a) => a.hp > 0);
      for (let j = 0; j < 2 + v + (ev ? 8 : 0); j++) {
        let m = nearest(last, j === 0 ? 390 : 155 * s, targets);
        if (!m) break;
        effect('zap', last, col, 0, 0.31, { end: { x: m.x, y: m.y } });
        damage(m, pow, k);
        if (ev) {
          effect('ring', m, col, 38, 0.27);
          areaHit(m, 38, pow * 0.21, k);
        }
        targets.splice(targets.indexOf(m), 1);
        last = m;
      }
      break;
    }
    case 3:
      effect('frost', r, col, (96 + v * 11) * s, 0.56);
      areaHit(r, (96 + v * 11) * s, pow, k, (m) => (m.frozen = (m.boss ? 0.31 : ev ? 2 : 1.21) * t));
      break;
    case 4:
      volley(r, e, 1 + n + Math.floor(v / 2), pow, k, 99, 359, { boomerang: true, color: col });
      break;
    case 5:
    case 7:
    case 9: {
      let count = (k === 9 ? 1 : k === 5 ? 1 : 2) + Math.floor(v / 2) + (ev ? 3 : 0),
        targets = r.en.filter((m) => m.hp > 0);
      if (k === 7) targets.sort((a, b) => b.rank - a.rank);
      for (let j = 0; j < count && targets.length; j++) {
        let p = j === 0 ? (k === 7 ? targets[0] : e) : pick(targets),
          rad = (k === 5 ? 68 : k === 9 ? 58 : 41) * s;
        if (k === 5) effect('meteor', p, col, rad, 0.37);
        r.areas.push({
          x: p.x,
          y: p.y,
          k,
          rad,
          pow: pow * (k === 5 ? 1.68 : 1.28),
          timer: k === 5 ? 0.29 : 0,
          life: 0.5,
          col,
        });
      }
      if (k === 9) {
        heal(v * (ev ? 1.5 : 1));
        if (ev && r.t >= (r.shieldAt || 0)) {
          r.shield = 1;
          r.shieldAt = r.t + 12;
        }
      }
      break;
    }
    case 6:
    case 8:
    case 11: {
      let p = k === 6 ? r : e;
      r.areas.push({
        x: p.x,
        y: p.y,
        k,
        rad: (k === 11 ? 115 : 68) * s,
        pow: pow * (k === 6 ? 0.8 : 0.39),
        timer: 0,
        life: (1.6 + v * 0.35) * t,
        col,
        ev,
      });
      break;
    }
    case 10:
      volley(r, e, 2 + v + n, pow * 0.95, k, 6, 416, { arrow: true, color: col });
      break;
  }
}
function updateShots(dt) {
  let r = run;
  for (let s of r.shots) {
    s.life -= dt;
    if (s.boomerang && s.life <= 0.61) {
      if (!s.back) {
        s.back = true;
        s.hit = [];
      }
      let a = ang(s, r);
      s.vx = 413 * Math.cos(a);
      s.vy = 413 * Math.sin(a);
      if (dist(s, r) < 12) s.life = 0;
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    for (let e of r.en) {
      if (e.hp <= 0 || (s.x - e.x) ** 2 + (s.y - e.y) ** 2 > (e.rad + 7) ** 2 || s.hit.includes(e.id))
        continue;
      if (s.blast) {
        effect('burn', s, s.color, s.blast, 0.28);
        particle(s, s.color);
        if (s.k === 1 && r.evo.includes(1))
          r.areas.push({
            x: s.x,
            y: s.y,
            k: 1,
            rad: 38,
            pow: 0.22,
            timer: 0.24,
            life: 1.42,
            col: '#ff6a19',
          });
        areaHit(s, s.blast, s.pow, s.k, (m) => {
          if (s.fire) {
            m.fire = duration(r) * 1.22;
            m.burnK = s.k;
          }
        });
      } else damage(e, s.pow, s.k);
      if (s.pierce-- <= 0) {
        s.life = 0;
        break;
      }
      s.hit.push(e.id);
    }
  }
  r.shots = r.shots.filter((s) => s.life > 0);
  for (let z of r.areas) {
    z.timer -= dt;
    z.life -= dt;
    if (z.k === 6) {
      z.x = r.x + 32;
      z.y = r.y - 30;
    }
    if (z.k === 11)
      for (let m of r.en)
        if (!m.boss && dist(z, m) < z.rad) {
          m.x += (z.x - m.x) * dt * 2;
          m.y += (z.y - m.y) * dt * 2;
        }
    if (z.timer > 0) continue;
    if (z.k === 11 && z.ev && z.life < 0.45) {
      effect('ring', z, '#da98ff', z.rad, 0.4);
      areaHit(z, z.rad, z.pow * 4, 11);
      z.life = 0;
      continue;
    }
    if (z.k === 8 && z.ev) {
      z.rad += 1.8;
      effect('ring', z, '#d3ff69', z.rad, 0.45);
    }
    z.timer = 0.39;
    if (z.k === 6) {
      let e = nearest(z, 245);
      if (e) volley(z, e, z.ev ? 3 : 1, z.pow, 6, 1, 347, { color: z.col, blast: z.ev ? 36 : 0 });
    } else {
      areaHit(z, z.rad, z.pow, z.k);
      particle(z, z.col, 3);
      if (z.k !== 8 && z.k !== 11 && z.k !== 1) {
        if (z.k === 7)
          effect('zap', { x: z.x + 22, y: z.y - 500 }, z.col, 0, 0.28, { end: { x: z.x, y: z.y } });
        if (z.k === 9) effect('beam', z, z.col, z.rad, 0.44);
        effect('burn', z, z.col, z.rad, 0.35);
        z.life = 0;
      }
    }
  }
  r.areas = r.areas.filter((z) => z.life > 0);
}
function bossAttack(e) {
  let r = run,
    final = e.rank === 4,
    style = final ? r.ch : e.rank;
  const furious = e.hp <= e.max * 0.5;
  e.alert = (final ? 2.75 : 3.35) * (furious ? 0.69 : 1) * (r.pace === 2 ? 0.85 : 1);
  e.act++;
  let aim = ang(e, r);
  const ball = (a, spd) =>
    r.threats.push({ x: e.x, y: e.y, rad: 7, life: 4, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd });
  const mark = (x, y, rad, delay) => r.threats.push({ x, y, rad, life: delay, mark: true, max: delay });
  if (furious && e.act % 3 === 0) {
    const count = final ? 13 : 9;
    for (let j = 1; j < count; j++) ball(aim + (TAU * j) / count, final ? 128 : 108);
    mark(r.x, r.y, 50, 1.32);
    if (r.walking)
      mark(r.x + Math.cos(r.bearing || 0) * 138, r.y + Math.sin(r.bearing || 0) * 138, 45, 1.58);
  } else if (e.act % 2) {
    mark(r.x, r.y, final ? 57 : 44, 1.28);
    if (final || furious)
      for (let i = 0; i < (style % 3) + 1 + (furious ? 2 : 0); i++) {
        let a = i * 2 + e.act;
        mark(r.x + Math.cos(a) * 99, r.y + Math.sin(a) * 99, 44, 1.56);
      }
  } else if ([0, 2, 5, 8].includes(style)) {
    e.dash = { angle: aim, t: 1.13 };
    mark(e.x + Math.cos(aim) * 150, e.y + Math.sin(aim) * 150, 52, 1.15);
  } else if ([1, 4, 9].includes(style)) {
    for (let i = 0; i < 5; i++) spawn(0, 148, i * 1.26);
    for (let i = -3; i <= 3; i++) ball(aim + i * 0.31, 90);
  } else {
    let n = final ? 14 : 7;
    for (let j = 0; j < n; j++) ball(aim + (j * TAU) / n, 85 + style * 3);
  }
}
function moveEnemies(dt) {
  let r = run;
  // Keep large groups spread out with a spatial hash.
  let space = new Map();
  for (let e of r.en) {
    if (e.hp <= 0) continue;
    e.flash -= dt;
    e.frozen -= dt;
    e.knock -= dt;
    if (e.fire > 0) {
      e.fire -= dt;
      if ((e.burnIn = (e.burnIn || 0) - dt) <= 0) {
        e.burnIn = 0.42;
        damage(e, 0.37, e.burnK);
      }
    }
    if (e.hp <= 0) continue;
    let dx = r.x - e.x,
      dy = r.y - e.y,
      d = Math.hypot(dx, dy) || 0.01;
    if (d > 605 && !e.boss) {
      Object.assign(e, locationNear(r, 323, Math.random() * TAU));
      continue;
    }
    let speed = e.knock > 0 ? -99 : e.frozen > 0 ? 0 : e.spd;
    // Keep bosses on the field without warping them onto the player.
    if (e.boss && d > 162 && e.frozen <= 0) {
      const pursuit = r.st.speed * (1 + r.level[16] * 0.09) + 68;
      speed = Math.max(speed, Math.min(420, pursuit + (d - 162) * 0.55));
    }
    if (e.boss) {
      if (!e.furious && e.hp <= e.max * 0.5) {
        e.furious = true;
        e.spd *= 1.42;
        e.alert = Math.min(1, e.alert);
        warning('首领狂暴 · 注意弹幕');
      }
      e.alert -= dt;
      if (e.alert < 0 && d < 190 && e.frozen <= 0) bossAttack(e);
      if (e.dash) {
        e.dash.t -= dt;
        if (e.dash.t <= 0.36) {
          e.x += Math.cos(e.dash.angle) * dt * 440;
          e.y += Math.sin(e.dash.angle) * dt * 440;
        }
        if (e.dash.t < 0) delete e.dash;
        speed = 0;
      }
    }
    e.walk += dt * speed * 0.21;
    e.x += (speed * dt * dx) / d;
    e.y += (speed * dt * dy) / d;
    let col = Math.floor(e.x / 24),
      line = Math.floor(e.y / 24),
      idx = line * 100000 + col;
    for (let cx = -1; cx <= 1; cx++)
      for (let cy = -1; cy <= 1; cy++) {
        let list = space.get(idx + cx + cy * 100000);
        if (!list) continue;
        for (let m of list) {
          let x = e.x - m.x,
            y = e.y - m.y,
            d2 = x * x + y * y;
          if (d2 >= 22 * 22) continue;
          let len = Math.sqrt(d2) || 0.001,
            f = ((22 - len) * 0.27) / len;
          e.x += x * f;
          e.y += y * f;
          m.x -= x * f;
          m.y -= y * f;
        }
      }
    if (!space.has(idx)) space.set(idx, []);
    space.get(idx).push(e);
    inside(e);
    if (dist(e, r) < e.rad + 10) hurt(e.boss ? 26 : e.rank ? 17 : 9 + worldTime(r) * 0.008);
  }
  for (let z of r.threats) {
    z.life -= dt;
    if (z.mark) {
      if (z.life <= 0) {
        effect('burn', z, '#ff5b32', z.rad, 0.43);
        shake = 0.14;
        if (dist(z, r) < z.rad + 6 && r.grace <= 0) {
          if (z.hazard) {
            r.danger =
              r.t - r.lastDanger < (r.pace === 2 ? 11 : r.pace === 1 ? 21 : 29)
                ? Math.min(4, r.danger + 1)
                : 1;
            r.lastDanger = r.t;
            if (r.danger >= 2) tip('连续踩中陷阱 · 伤害提高', 1150);
            hurt(16 + Math.floor(r.max * [0, 0.025, 0.11, 0.25, 0.45][r.danger]));
          } else hurt(30);
        }
      }
    } else {
      z.x += z.vx * dt;
      z.y += z.vy * dt;
      if (dist(r, z) < 20) {
        hurt(19);
        z.life = 0;
      }
    }
  }
  r.threats = r.threats.filter((z) => z.life > 0);
}
function collect(o) {
  let r = run;
  if (o.type === 'xp') r.xp += o.n * (r.pace === 1 ? 3 : 1);
  if (o.type === 'coin') {
    r.coins += o.n;
    sfx('coin', 0.13, 310);
  }
  if (o.type === 'chest') {
    r.pending.push({ s: rand(6), q: qualityRoll(), n: 50 });
  }
  if (o.type === 'heart') {
    heal(r.max * 0.32);
    textAt(r, '+生命', '#9dff72', true);
  }
  if (o.type === 'magnet') {
    r.magnet = 5;
    tip('磁铁 · 自动拾取');
  }
  if (o.type === 'bomb') {
    effect('ring', r, '#ffe37a', 461, 0.57);
    shake = 0.28;
    sfx('boom', 0.43);
    for (let e of r.en) if (e.hp > 0) damage(e, e.boss ? 5 : 1000, 13);
  }
}
function pickups(dt) {
  let r = run;
  r.magnet -= dt;
  let trigger = 98 + r.level[23] * 40;
  for (let o of r.objects) {
    o.age += dt;
    let d = dist(o, r);
    if (r.magnet > 0 || o.age > (o.type === 'xp' || o.type === 'coin' ? 6 : 23) || d < trigger)
      o.pulling = true;
    if (o.pulling) {
      if (d < 19) {
        o.got = true;
        collect(o);
      } else {
        let speed = Math.min(1, (dt * (340 + d * 1.55)) / d);
        o.x += (r.x - o.x) * speed;
        o.y += (r.y - o.y) * speed;
      }
    }
  }
  r.objects = r.objects.filter((o) => !o.got);
}
function required(r) {
  return Math.floor(4 + r.lv * 1.55 + r.lv * r.lv * 0.012);
}
function skillPool(r) {
  const L = r.level;
  const full = [0, 12].map((i) => L.slice(i, i + 12).filter(Boolean).length >= 6);
  return skills.map((_, i) => i).filter((i) => L[i] < 5 && (L[i] || !full[Math.floor(i / 12)]));
}
function skillCards(r, old = []) {
  const pool = skillPool(r),
    L = r.level;
  const ranked = pool
    .map((i) => {
      const mate = L[(i + 12) % 24];
      let weight = Math.random() * 4;
      if (L[i]) weight += 1;
      if (!L[i] && mate) weight += 1.4;
      if (i < 12 && mate && L[i] === 4) weight += 1;
      if (old.includes(i)) weight -= 10;
      return { i, weight };
    })
    .sort((a, b) => b.weight - a.weight);
  const cards = ranked.slice(0, 3).map((c) => c.i);
  // Offer an active skill on the first roll, never undo an explicit reroll.
  if (!old.length && !cards.some((i) => i < 12) && pool.some((i) => i < 12))
    cards[0] = ranked.find((c) => c.i < 12).i;
  while (cards.length && cards.length < 3) cards.push(24 + cards.length);
  return cards;
}
function recommended(r) {
  const rating = (i) => {
    if (i >= 24) return -1;
    let level = r.level[i],
      match = r.level[(i + 12) % 24];
    return (
      (i < 12 ? 6 : 0) + (match && !level ? 10 : 0) + (i < 12 && match && level === 4 ? 12 : 0) + level
    );
  };
  return r.choice.reduce((best, i) => (rating(i) > rating(best) ? i : best));
}
function levelUp() {
  const r = run;
  r.xp -= required(r);
  r.lv++;
  P.daily[1]++;
  const cards = skillCards(r);
  if (!cards.length) {
    r.coins += 35;
    heal(12);
    return;
  }
  r.choice = cards;
  if (P.settings.autoPick) {
    const i = recommended(r);
    battleAction('pick', i);
    tip(
      '自动选择 · ' + (i < 24 ? skills[i] + ' Lv.' + r.level[i] : i === 25 ? '50 金币' : '回复生命'),
      1100,
    );
    return;
  }
  sfx('up', 0.43);
  choicePanel();
}
function pairingHint(r, i) {
  const mate = (i + 12) % 24,
    active = i % 12;
  if (r.evo.includes(active)) return '已进化 · ' + supers[active];
  if (r.level[mate]) {
    if ((i < 12 && r.level[i] === 4) || (i >= 12 && r.level[mate] === 5))
      return '◆ 选后可开箱进化 · ' + supers[active];
    return '◆ 已有 ' + skills[mate] + ' → ' + supers[active];
  }
  const start = mate < 12 ? 0 : 12;
  if (r.level.slice(start, start + 12).filter(Boolean).length >= 6) return '搭配栏已满，本局无法进化';
  return '◇ 搭配 ' + skills[mate] + ' → ' + supers[active];
}
function choicePanel() {
  clearControl();
  const r = run;
  $('tip').classList.remove('show');
  const cards = r.choice.map((i) => {
    if (i >= 24)
      return btn(
        'pick ' + i,
        icon(i === 25 ? 9 : 12, '2.7rem') + (i === 25 ? '获得 50 金币' : '恢复 30% 生命'),
        'option',
      );
    const l = r.level[i];
    return btn(
      'pick ' + i,
      skillArt(i, '2.75rem') +
        `<div class="grow"><div class="row"><b>${skills[i]}</b><span class="pill ${i < 12 ? 'magic' : ''}">${i < 12 ? '主动' : '被动'} · ${l ? 'Lv.' + (l + 1) : '新'}</span></div>${small(skillInfo[i])}${small(pairingHint(r, i))}</div>`,
      'option ' + (i >= 12 ? 'passive' : ''),
    );
  });
  const hasMore = skillPool(r).length > 3;
  dialog(
    'upgrade',
    '等级提升  ·  Lv.' + r.lv,
    `<div class="tagline">选择一项能力　主动 ${r.level.slice(0, 12).filter(Boolean).length}/6　被动 ${r.level.slice(12).filter(Boolean).length}/6</div>` +
      cards.join('') +
      '<div class="flex">' +
      btn('reroll', '换一批 · ' + r.rerolls + '/3', 'tab', !hasMore || !r.rerolls) +
      btn('autoAsk', '自动选择', 'tab') +
      '</div>' +
      small('主动技能满 5 级并拥有对应被动后，可开宝箱进化。'),
    '',
    false,
  );
  save();
}
function evolutions(r) {
  return supers.map((_, i) => i).filter((i) => r.level[i] === 5 && r.level[i + 12] && !r.evo.includes(i));
}
function treasure() {
  const r = run,
    z = r.pending[0],
    ready = evolutions(r);
  delete z.evo;
  if (ready.length) z.evo = ready[0];
  sfx('chest');
  vibrate(38);
  if (P.settings.autoPick) {
    battleAction('treasureYes');
    if (!ready.length) tip('宝箱 · ' + rarity[z.q] + slots[z.s] + '　+' + z.n + ' 金币', 1400);
    return;
  }
  clearControl();
  $('tip').classList.remove('show');
  const choice = ready.length > 1 ? '选择一种技能进化' : ready.length ? '超级进化' : '冒险宝箱';
  const content = ready.length
    ? ready
        .map((i) =>
          btn(
            'treasureYes ' + i,
            skillArt(i, '2.5rem') +
              '<div class="grow">' +
              skills[i] +
              ' → <b class="bad">' +
              supers[i] +
              '</b>' +
              small('点击进化并领取奖励') +
              '</div>',
            'option',
          ),
        )
        .join('')
    : small('装备将在结算时带回营地。当前没有满足进化条件的技能。') + mainBtn('treasureYes', '领取奖励');
  dialog(
    'treasure',
    choice,
    `<div class="center chest">${icon(11, '4.6rem')}${icon(gearIcons[z.s], '3.4rem')}</div>
 <div class="tagline">${rarity[z.q]}${slots[z.s]}　${price(z.n)}</div>` + content,
    '',
    false,
  );
  save();
}
// Chapter-specific, visible warnings encourage movement without requiring a dodge button.
function fieldEvent(r) {
  const age = worldTime(r);
  const difficulty = r.pace === 2 ? 2 : 1;
  r.nextHazard = r.t + (r.pace === 2 ? 5 : r.pace === 1 ? 12 : 18) + rand(5);
  if (r.en.some((e) => e.boss) || r.t < 8 || r.threats.length > 25) return;
  const style = r.ch % 4,
    size = age < 200 ? 41 : 48;
  const mark = (dx, dy, rad, life) =>
    r.threats.push({ x: r.x + dx, y: r.y + dy, rad, life, max: life, mark: true, hazard: true });
  const a = Math.random() * TAU;
  mark(0, 0, size, 1.8 / difficulty ** 0.35);
  if (style === 1 || r.pace === 2) {
    for (const side of [-1, 1]) mark(side * 94 * Math.cos(a), side * 94 * Math.sin(a), 44, 1.95);
  }
  if (style === 2) {
    for (let j = 0; j < 6; j++) spawn(j === 0 ? 1 : 0, 172, a + (TAU * j) / 6);
  } else if (style === 3) {
    for (let j = 1; j <= 3; j++) mark(0, j * 64 * (Math.sin(a) > 0 ? 1 : -1), 36, 1.5 + j * 0.32);
  }
  if (age < 80) tip('躲开红色预警圈', 1400);
}
function step(dt) {
  let r = run;
  r.t += dt;
  r.pulse += dt;
  r.grace -= dt;
  r.swing -= dt;
  r.atk -= dt;
  r.spawn -= dt;
  let [x, y] = direction(),
    s = r.st.speed * (1 + r.level[16] * 0.09);
  r.walking = !!(x || y);
  r.x += x * dt * s;
  r.y += y * dt * s;
  inside(r, 16);
  if (x) r.facing = x > 0 ? 1 : -1;
  if (r.pulse >= 1) {
    r.pulse -= 1;
    heal((r.level[20] + (r.h === 4 ? 1 : 0)) * (r.pace === 2 ? 0.5 : 1));
    if (r.h === 4 && Math.floor(r.t) % 16 === 0) r.shield = 1;
    selectMusic();
    if ([0.6, 2.8].some((k) => Math.floor(r.t) === Math.round(phaseTime(r) * k))) warning('魔物狂潮');
  }
  if (r.walking) r.bearing = Math.atan2(y, x);
  if (r.t >= r.nextHazard) fieldEvent(r);
  if (r.t >= r.nextHunt) {
    r.nextHunt = r.t + (r.pace === 2 ? 18 : r.pace === 1 ? 29 : 49) + rand(7);
    if (!r.en.some((e) => e.boss) && r.en.length < 120) {
      let n = (r.pace === 2 ? 6 : 3) + Math.floor(worldTime(r) / 340);
      tip('精英夹击 · 从缺口突围', 1800);
      for (let j = 0; j < n; j++) {
        const angle = (r.bearing || 0) + (TAU * j) / (n + 1);
        spawn(1, 207 + rand(20), angle);
        const hunter = r.en.at(-1);
        hunter.spd *= 1.45;
        hunter.hunter = true;
        hunter.max *= 1.35;
        hunter.hp = hunter.max;
      }
    }
  }
  if (r.phase < 3 && r.t >= phaseTime(r) * (1 + r.phase)) {
    spawn(2 + r.phase, 212);
    r.phase++;
  }
  if (r.spawn <= 0 && r.en.length < 135) {
    const age = worldTime(r);
    let rush = (age >= 180 && age < 300) || age > 840;
    let rate =
      (3.4 + age * 0.0125) * (rush ? 1.6 : 1) * (r.phase === 3 ? 0.24 : 1) * (r.pace === 2 ? 1.18 : 1);
    let pack = 1 + Math.floor(Math.random() * (1.8 + age * 0.006));
    if (rush && Math.random() < 0.19) pack = 14 + rand(12);
    r.spawn = pack / rate;
    let a = Math.random() * TAU,
      rad = 275 + rand(38),
      march = pack > 11;
    for (let i = 0; i < pack; i++)
      spawn(rand(88) === 0 && r.t > 17 ? 1 : 0, rad + rand(19), a + i * (march ? TAU / pack : 0.113));
  }
  updatePets(dt);
  if (r.atk <= 0) attack();
  for (let i = 0; i < 12; i++) if (r.level[i] && (r.cd[i] -= dt) <= 0) cast(i);
  updateShots(dt);
  moveEnemies(dt);
  pickups(dt);
  r.en = r.en.filter((e) => e.hp > 0);
  for (let p of particles) {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 115 * dt;
  }
  for (let f of fx) f.life -= dt;
  for (let t of floats) {
    t.life -= dt;
    t.y -= dt * 49;
  }
  particles = particles.filter((p) => p.life > 0);
  fx = fx.filter((p) => p.life > 0);
  floats = floats.filter((p) => p.life > 0);
  shake = Math.max(0, shake - dt);
  if (r.won) {
    settle(true);
    return;
  }
  if (r.hp <= 0) {
    death();
    return;
  }
  if (r.pending.length) treasure();
  else if (r.xp >= required(r)) levelUp();
}
function death() {
  let r = run;
  r.dead = true;
  clearControl();
  $('tip').classList.remove('show');
  if (r.revived) {
    settle(false);
    return;
  }
  dialog(
    'dead',
    '勇者倒下了',
    '<div class="tagline">' +
      heroArt(r.h, '6rem', r.skin) +
      '<p>已坚持 ' +
      clock(r.t) +
      '　击杀 ' +
      fmt(r.kills) +
      '</p>每局可以免费复活一次，恢复全部生命。</div>' +
      mainBtn('revive', '免费复活') +
      btn('giveup', '带回奖励并结算', 'action main dim'),
    '',
    false,
  );
  save();
}
function statsView(r) {
  let items = r.damage
      .map((n, i) => ({ i, n }))
      .filter((a) => a.n > 0)
      .sort((a, b) => b.n - a.n),
    sum = items.reduce((s, x) => s + x.n, 0);
  return (
    `<div class="grid box" style="text-align:center"><div>${clock(r.t)}${small('生存时间')}</div><div>${fmt(r.kills)}${small('击败怪物')}</div><div>${fmt(sum)}${small('总伤害')}</div></div>` +
    (items.length ? '<h3>伤害贡献</h3>' : '') +
    items
      .map(
        ({ i, n }) =>
          `<div class="row">${i === 12 ? heroArt(r.h, '1.9rem', r.skin) : i === 13 ? icon(12, '1.9rem') : skillArt(i, '1.9rem')}<div class="grow">${i === 12 ? weapons[r.h] : i === 13 ? '清场炸弹' : r.evo.includes(i) ? supers[i] : skills[i]}${meter(n / sum)}</div>${fmt(n)}　${Math.round((n / sum) * 100)}%</div>`,
      )
      .join('')
  );
}
function pause() {
  if (mode !== 'play') return;
  clearControl();
  $('tip').classList.remove('show');
  let r = run;
  dialog(
    'pause',
    '远征暂停',
    `<div class="tagline">${chapterName(r.ch)}　Lv.${r.lv}　${price(r.coins)}</div>` +
      mainBtn('resume', '继续战斗') +
      `<div class="flex">${btn('settings', '游戏设置', 'tab')}${btn('leave', '保存并回营', 'tab')}</div>` +
      btn(
        'autoSwitch',
        '自动选择与开箱 · ' + (P.settings.autoPick ? '开启' : '关闭'),
        'action main ' + (P.settings.autoPick ? 'green' : 'dim'),
      ) +
      statsView(r) +
      r.level
        .map((v, i) =>
          v
            ? `<div class="row">${skillArt(i, '1.7rem')}<div class="grow">${skills[i]}　Lv.${v}${small(skillInfo[i])}</div>${r.evo.includes(i) ? '已进化' : ''}</div>`
            : '',
        )
        .join('') +
      btn('quit', '提前结算', 'action main red'),
    'resume',
    false,
  );
  save();
}
function settle(win) {
  if (!run || mode !== 'play') return;
  let r = run;
  mode = 'result';
  $('tip').classList.remove('show');
  clearControl();
  // If the final hit and a chest happen in the same tick, keep the loot.
  for (const o of r.objects)
    if (o.type === 'chest' && !o.got) r.pending.push({ q: qualityRoll(), s: rand(6), n: 50 });
  for (const o of r.pending.splice(0)) {
    r.coins += o.n;
    r.rewards.push({ s: o.s, q: o.q });
  }
  let first = win && !P.cleared.includes(r.ch);
  let uncollected = r.objects.filter((o) => o.type === 'coin' && !o.got).reduce((s, o) => s + o.n, 0);
  let gold = Math.round(
    (r.coins +
      uncollected +
      Math.floor(r.kills * 0.052) +
      (win ? (480 + r.ch * 160) * (r.pace === 1 ? 0.45 : r.pace === 2 ? 1.5 : 1) : 0) +
      (first ? 350 : 0)) *
      (1 + r.tal[5] * 0.08),
  );
  r.coins += uncollected;
  const stars = runStars(r, win),
    score = Math.floor(
      r.kills +
        50 * r.lv +
        150 * r.evo.length +
        stars * 500 +
        (win ? Math.max(0, Math.floor(600 - 5 * (r.t - phaseTime(r) * 3))) : 0),
    );
  const idx = r.ch * 3 + (r.pace || 0);
  const record = score > P.best[idx] && win;
  if (record) P.best[idx] = score;
  P.journal.unshift([r.ch, r.h, r.pace || 0, stars, Math.floor(r.t), r.kills, r.lv, gold, score, r.skin]);
  P.journal.length = Math.min(12, P.journal.length);
  if (win) {
    P.stars[r.ch] = Math.max(stars, P.stars[r.ch]);
    P.open = Math.max(P.open, Math.min(9, r.ch + 1));
    P.chapter = r.pace === 2 ? r.ch : Math.min(9, r.ch + 1);
    unique(P.cleared, r.ch);
    r.rewards.push({ s: rand(6), q: qualityRoll(2) });
  }
  for (let o of r.rewards) addGear(o.s, o.q);
  P.gold += gold;
  P.games++;
  if (win || r.t >= 30) P.daily[2]++;
  P.run = null;
  save();
  sound.music(win ? 'win' : 'loss');
  vibrate(win ? [40, 60, 90] : 90);
  let rewards = grid(
    3,
    r.rewards.map(
      (o) => `<div class="box">${icon(gearIcons[o.s], '2rem')}${small(rarity[o.q] + slots[o.s])}</div>`,
    ),
  );
  dialog(
    'result',
    win ? '远征胜利' : '远征结束',
    `<div class="center">${icon(win ? 1 : 11, '4.4rem')}<div>${chapterName(r.ch)}<p class="num">+ ${price(gold)}</p>${small(first ? '含首通奖励 350 金币' : '奖励已带回营地')}</div></div>` +
      `<div class="flex">${btn('camp', '返回营地', 'tab')}${win && r.ch < 9 ? btn('nextStage', '下一章') : btn('retry', '再来一次')}</div>` +
      resultCard(P.journal[0], record, r) +
      (r.rewards.length ? rewards : '') +
      statsView(r),
    'camp',
    false,
  );
}
function battleAction(a, i) {
  let r = run;
  switch (a) {
    case 'begin':
      if (P.chapter <= P.open && !P.run) enterGame(freshRun());
      return;
    case 'restore':
      if (P.run) enterGame(P.run);
      return;
    case 'pause':
      pause();
      return;
    case 'resume':
      hidePanel();
      break;
    case 'reroll': {
      if (!r.choice || r.rerolls <= 0 || skillPool(r).length <= 3) return;
      r.choice = skillCards(r, r.choice);
      r.rerolls--;
      choicePanel();
      return;
    }
    case 'autoAsk':
      confirmView(
        '自动选择',
        '将优先搭配进化组合，自动升级并领取宝箱。可在暂停菜单随时关闭。',
        'autoYes',
        '开启',
        'autoCancel',
      );
      return;
    case 'autoCancel':
      choicePanel();
      return;
    case 'autoYes':
      P.settings.autoPick = true;
      battleAction('pick', recommended(r));
      return;
    case 'autoSwitch':
      P.settings.autoPick = !P.settings.autoPick;
      pause();
      return;
    case 'pick': {
      if (!r.choice?.includes(i)) return;
      if (i === 25) r.coins += 50;
      else if (i > 23) heal(r.max * 0.3);
      else {
        r.level[i]++;
        unique(P.arsenal, i);
        if (i === 21) {
          let n = Math.round(r.st.hp * 0.2);
          r.max += n;
          heal(n);
        }
        if (i < 12) r.cd[i] = 0;
      }
      r.choice = null;
      if (panel) r.grace = Math.max(r.grace, 0.65);
      hidePanel();
      hud(true);
      sfx('coin', 0.36);
      break;
    }
    case 'treasureYes': {
      if (i !== undefined && !evolutions(r).includes(i)) return;
      let o = r.pending.shift();
      if (!o) return;
      r.coins += o.n;
      r.rewards.push({ q: o.q, s: o.s });
      if (i !== undefined) o.evo = i;
      if (o.evo !== undefined && evolutions(r).includes(o.evo)) {
        r.evo.push(o.evo);
        P.evolves++;
        sfx('up');
        warning(supers[o.evo] + ' · 进化成功');
      }
      if (panel) r.grace = Math.max(r.grace, 0.65);
      hidePanel();
      hud(true);
      break;
    }
    case 'revive':
      if (r.revived || !r.dead) return;
      r.hp = r.max;
      r.grace = 5;
      r.dead = false;
      r.revived = true;
      r.threats = [];
      for (let m of r.en) {
        let a = ang(r, m);
        m.x += 112 * Math.cos(a);
        m.y += 112 * Math.sin(a);
        inside(m);
      }
      hidePanel();
      sfx('up');
      tip('满血复活 · 5 秒无敌');
      break;
    case 'savedDone':
      if (P.run) {
        mode = 'play';
        run = P.run;
        settle(false);
      }
      return;
    case 'giveup':
      if (panel === 'dead') {
        confirmView(
          '还有一次免费复活',
          '现在结算将放弃本局的免费复活。',
          'confirmEnd',
          '结束本局',
          'backDead',
        );
        return;
      }
      settle(false);
      return;
    case 'backDead':
      death();
      return;
    case 'confirmEnd':
      settle(false);
      return;
    case 'quit':
      confirmView(
        '提前结算',
        '将带回本局获得的奖励，本次战斗将无法继续。',
        'giveup',
        '确认结算',
        'pause',
      );
      return;
    case 'leave':
    case 'camp':
      hidePanel();
      run = null;
      home();
      break;
    case 'shareResult':
      shareScore(P.journal[0]);
      return;
    case 'nextStage':
      if (mode === 'result' && r.ch < P.open) {
        P.chapter = r.ch + 1;
        if (P.pace === 2 && !P.cleared.includes(P.chapter)) P.pace = 0;
        enterGame(freshRun());
      }
      return;
    case 'retry':
      P.chapter = r.ch;
      P.pace = r.pace || 0;
      enterGame(freshRun());
      return;
  }
  tick = 0;
  save();
}
