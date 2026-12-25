'use strict';
const $ = (id) => document.getElementById(id),
  clamp = (n, a, b) => Math.min(b, Math.max(a, n)),
  rand = (n) => Math.floor(Math.random() * n),
  pick = (a) => a[rand(a.length)],
  zeros = (n) => Array(n).fill(0),
  fmt = (n) => Math.floor(n).toLocaleString('en-US'),
  clock = (t) =>
    [Math.floor(t / 60), Math.floor(t % 60)].map((v) => String(v).padStart(2, '0')).join(':'),
  str = (s) => s.split(' '),
  PI = Math.PI,
  TAU = 2 * PI,
  dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y),
  ang = (a, b) => Math.atan2(b.y - a.y, b.x - a.x);
const names = str('骑士 法师 游侠 刺客 圣骑士 亡灵法师'),
  weapons = str('双手大剑 火焰法杖 精灵长弓 暗影双刃 神圣战锤 骷髅法杖'),
  prices = [0, 1500, 2500, 4000, 6000, 8000],
  features = [
    '剑气横扫近身敌人，重甲额外抵挡伤害',
    '发射爆裂火球，持续灼烧敌人',
    '齐射穿透箭矢，移速更快',
    '暴击率提高，分身追击附近目标',
    '重锤轰击大地，定期回复生命与护盾',
    '召唤骷髅军团，自动追击并挥砍',
  ],
  baseHp = [150, 110, 120, 115, 170, 125],
  baseAtk = [24, 28, 21, 22, 25, 22],
  skinNames = str('远征原色 翡翠秘境 星夜幻彩'),
  chapters = str(
    '金叶森林 丰收农场 哥布林营地 废弃矿洞 黄昏墓园 赤金沙漠 熔岩山谷 冰封古堡 黑暗王城 巨龙巢穴',
  ),
  chinese = '一二三四五六七八九十',
  bosses = str(
    '巨型史莱姆王 疯狂稻草人 哥布林酋长 水晶巨人 骷髅领主 巨型沙蝎 熔岩巨兽 冰霜女王 堕落骑士 远古红龙',
  ),
  limits = [
    [0, 0],
    [650, 720],
    [360, 405],
    [178, 1100],
    [0, 0],
    [0, 0],
    [320, 420],
    [550, 600],
    [620, 800],
    [490, 580],
  ],
  monsters = str(
    '草地史莱姆 红帽菇 暮色蝠 橡果精 南瓜怪 哥布林 碎岩怪 银鬃狼 幽灵 金甲虫 响尾蛇 火灵 冰史莱姆 雪怪 独眼魔 幼龙 骷髅兵 小恶魔',
  ),
  roster = [
    [0, 1, 2, 3],
    [4, 0, 7, 3],
    [5, 7, 2, 17],
    [6, 2, 9, 5],
    [8, 16, 2, 14],
    [9, 10, 17, 6],
    [11, 17, 14, 15],
    [12, 13, 7, 8],
    [16, 14, 17, 8],
    [15, 11, 14, 17],
  ],
  skills = str(
    '环绕飞刀 火焰弹 闪电链 冰霜领域 回旋镖 陨石术 自动炮台 落雷术 毒液瓶 圣光柱 魔法箭 黑暗漩涡 攻击速度 攻击力 暴击率 技能范围 移动速度 冷却缩减 持续时间 暴击伤害 生命恢复 最大生命 投射物数量 拾取范围',
  ),
  supers = str(
    '万刃风暴 地狱烈焰 雷神之怒 永冻领域 死亡轮舞 末日天灾 魔能要塞 天罚之雷 瘟疫之海 神圣审判 万箭齐发 混沌黑洞',
  ),
  skillInfo = [
    '召唤飞刀持续环绕，切割近身目标',
    '发射爆炸火球，点燃一群敌人',
    '电流在多个目标间连续跳跃',
    '周期性冻结并伤害身边的敌人',
    '投掷贯穿敌人并折返的飞镖',
    '陨石坠落，造成大范围爆炸',
    '部署追踪你的魔能炮台，自动开火',
    '从天降下数道雷击，优先攻击强敌',
    '向目标投掷持续腐蚀的毒雾',
    '召唤圣光轰击敌人，恢复生命',
    '向前方齐射高速穿透箭',
    '产生漩涡，吸引并撕裂附近敌人',
    '普攻速度 +18%',
    '全伤害 +15%',
    '暴击率 +8%',
    '技能范围 +12%',
    '移动速度 +9%',
    '技能冷却时间 -8%',
    '持续效果时长 +25%',
    '暴击伤害 +35%',
    '每秒恢复 1 点生命',
    '最大生命 +20%，立即回复增量',
    '弹道武器投射物 +1',
    '拾取半径增加 40',
  ],
  colors = str(
    '#e4faff #ff691d #f9dc49 #5bf6ff #ffb142 #ff5528 #87ccff #e7a4ff #9cff3a #ffe776 #79ecfc #bf72ff',
  ),
  slots = str('武器 头盔 衣服 鞋子 项链 戒指'),
  gearIcons = [6, 7, 13, 14, 15, 16],
  rarity = str('普通 优秀 稀有 史诗 传说 神话'),
  quality = str('#c6b7a1 #73da6e #54bbff #da98ff #ffab41 #ff6357'),
  stats = str('攻击 防御 生命 移速 冷却 暴击'),
  affix = str('攻击 生命 暴伤'),
  talents = str('强击 坚韧 迅捷 鹰眼 灵巧 丰收 嗜血 箭雨'),
  talentsInfo = [
    '攻击 +3',
    '生命 +15',
    '攻速 +5%',
    '暴击 +2%',
    '移速 +3%',
    '金币 +8%',
    '每击杀 20 个敌人恢复 2 点生命',
    '额外投射物 +1',
  ],
  talentIcons = [13, 21, 12, 14, 16, 23, 20, 22],
  pre = [-1, -1, 0, 1, 2, 3, 4, 5];
let run = null,
  mode = 'home',
  panel = '',
  hoverId = 0,
  filterSlot = -1,
  sortGear = 0,
  noticeTimer;
const storageKey = 'expedition-save-v1';
function day() {
  let d = new Date();
  return Math.floor((+d - d.getTimezoneOffset() * 60000) / 86400000);
}
function blank() {
  return {
    gold: 1000,
    hero: 0,
    levels: [1, 0, 0, 0, 0, 0],
    skin: zeros(6),
    skins: zeros(6),
    tal: zeros(8),
    last: Date.now(),
    rest: 0,
    chapter: 0,
    open: 0,
    cleared: [],
    pace: 0,
    stars: zeros(10),
    best: zeros(30),
    journal: [],
    trail: 0,
    sign: 0,
    streak: 0,
    free: 0,
    today: day(),
    done: [],
    daily: [0, 0, 0],
    medals: [],
    kills: 0,
    games: 0,
    evolves: 0,
    found: [],
    arsenal: [],
    items: [],
    equipped: zeros(6),
    next: 1,
    settings: {
      autoPick: false,
      music: true,
      sfx: true,
      buzz: true,
      shake: true,
      numbers: true,
      low: false,
    },
    run: null,
  };
}
// Never feed unchecked save fields to DOM templates or the simulation.
const backupKey = storageKey + '-backup';
const int = (n, min = 0, max = Number.MAX_SAFE_INTEGER) =>
  Number.isSafeInteger(n) && n >= min && n <= max;
const arrayOf = (a, n, fn) => Array.isArray(a) && a.length === n && a.every(fn);
const numeric = (...ns) => ns.every((n) => Number.isFinite(n) && Math.abs(n) <= 1e9);
const object = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
const positions = (a) =>
  Array.isArray(a) && a.length <= 2500 && a.every((o) => object(o) && numeric(o.x, o.y));
function isPlayable(r) {
  if (!object(r) || r.version !== 1 || !int(r.h, 0, 5) || !int(r.skin, 0, 2) || !int(r.ch, 0, 9))
    return false;
  if (
    !numeric(
      r.x,
      r.y,
      r.t,
      r.hp,
      r.max,
      r.xp,
      r.spawn,
      r.uid,
      r.atk,
      r.grace,
      r.pulse,
      r.swing,
      r.magnet,
      r.warnUntil,
      r.shield,
    ) ||
    r.t < 0 ||
    r.max <= 0 ||
    r.xp < 0 ||
    r.t > 86400 ||
    Math.abs(r.x) > 1e8 ||
    Math.abs(r.y) > 1e8 ||
    !int(r.phase, 0, 3) ||
    !int(r.coins) ||
    !int(r.kills) ||
    !int(r.lv, 1)
  )
    return false;
  if (
    !object(r.st) ||
    !['hp', 'atk', 'def', 'speed', 'crit', 'cd', 'critD', 'extra'].every(
      (k) => numeric(r.st[k]) && r.st[k] >= 0 && r.st[k] < 1e6,
    )
  )
    return false;
  if (
    !arrayOf(r.level, 24, (n) => int(n, 0, 5)) ||
    !arrayOf(r.tal, 8, (n) => int(n, 0, 5)) ||
    !arrayOf(r.cd, 12, Number.isFinite) ||
    !arrayOf(r.damage, 14, (n) => Number.isFinite(n) && n >= 0)
  )
    return false;
  if (
    !Array.isArray(r.evo) ||
    !r.evo.every((n) => int(n, 0, 11)) ||
    (r.choice !== null && !arrayOf(r.choice, 3, (i) => int(i, 0, 26)))
  )
    return false;
  if (![r.en, r.shots, r.objects, r.areas, r.pets, r.threats].every(positions)) return false;
  if (
    !r.en.every(
      (e) =>
        int(e.kind, 0, 27) &&
        int(e.rank, 0, 4) &&
        e.rad > 0 &&
        e.max > 0 &&
        numeric(e.max, e.hp, e.rad, e.walk, e.spd, e.flash, e.frozen, e.knock) &&
        (!e.boss || numeric(e.charge, e.chargedAt, e.alert)) &&
        (!e.dash || numeric(e.dash.t, e.dash.angle)),
    )
  )
    return false;
  if (
    !r.shots.every(
      (s) =>
        Array.isArray(s.hit) &&
        int(s.k, 0, 12) &&
        numeric(s.vx, s.vy, s.pow, s.a, s.life) &&
        (!s.blast || (numeric(s.blast) && s.blast > 0 && s.blast < 1000)),
    ) ||
    !r.areas.every(
      (z) => int(z.k, 0, 11) && numeric(z.rad, z.pow, z.life, z.timer) && z.rad >= 0 && z.rad < 1000,
    ) ||
    !r.threats.every(
      (z) =>
        numeric(z.life, z.rad) &&
        z.rad > 0 &&
        (z.mark ? numeric(z.max) && z.max > 0 && z.max >= z.life : numeric(z.vx, z.vy)),
    ) ||
    !r.objects.every((o) => int(o.n) && numeric(o.age)) ||
    !r.pets.every((p) => numeric(p.cd))
  )
    return false;
  return [r.rewards, r.pending].every(
    (a, i) =>
      Array.isArray(a) &&
      a.every(
        (z) =>
          object(z) &&
          int(z.q, 0, 5) &&
          int(z.s, 0, 5) &&
          (!i || int(z.n)) &&
          (z.evo === undefined || int(z.evo, 0, 11)),
      ),
  );
}
function readSave(raw) {
  if (!raw) return null;
  try {
    const src = JSON.parse(raw),
      p = blank();
    if (
      !object(src) ||
      !Array.isArray(src.items) ||
      src.items.length > 20000 ||
      !arrayOf(src.levels, 6, (n) => int(n, 0, 50)) ||
      !int(src.gold)
    )
      return null;
    for (let k of [
      'gold',
      'next',
      'last',
      'rest',
      'free',
      'sign',
      'streak',
      'today',
      'games',
      'kills',
      'evolves',
    ])
      if (int(src[k])) p[k] = src[k];
    for (let [k, cap] of [
      ['levels', 50],
      ['skin', 2],
      ['skins', 6],
      ['tal', 5],
      ['daily', Number.MAX_SAFE_INTEGER],
    ])
      p[k] = p[k].map((n, i) => (int(src[k]?.[i], 0, k === 'tal' && i === 7 ? 2 : cap) ? src[k][i] : n));
    p.pace = int(src.pace, 0, 2) ? src.pace : 0;
    if (arrayOf(src.stars, 10, (n) => int(n, 0, 3))) p.stars = src.stars;
    if (arrayOf(src.best, 30, (n) => int(n, 0, 1e8))) p.best = src.best;
    if (Array.isArray(src.journal))
      p.journal = src.journal
        .filter(
          (a) =>
            arrayOf(a, 10, (n) => int(n)) &&
            a[0] < 10 &&
            a[1] < 6 &&
            a[2] < 3 &&
            a[3] < 4 &&
            a[9] < 3 &&
            a[4] <= 86400,
        )
        .slice(0, 12);
    p.levels[0] = Math.max(1, p.levels[0]);
    p.hero = int(src.hero, 0, 5) && p.levels[src.hero] ? src.hero : 0;
    p.open = int(src.open, 0, 9) ? src.open : 0;
    p.chapter = int(src.chapter, 0, p.open) ? src.chapter : p.open;
    for (let [k, cap] of [
      ['done', 2],
      ['medals', 6],
      ['cleared', 9],
      ['found', 27],
      ['arsenal', 23],
    ])
      if (Array.isArray(src[k])) p[k] = [...new Set(src[k].filter((n) => int(n, 0, cap)))];
    for (let i of p.cleared) p.stars[i] = Math.max(1, p.stars[i]);
    p.trail = int(src.trail, 0, 3) && src.trail * 5 <= p.stars.reduce((a, b) => a + b, 0) ? src.trail : 0;
    if (p.pace === 2 && !p.cleared.includes(p.chapter)) p.pace = 0;
    for (let k in p.settings) if (typeof src.settings?.[k] === 'boolean') p.settings[k] = src.settings[k];
    const ids = new Map();
    for (let it of src.items) {
      if (
        !object(it) ||
        !int(it.id, 1) ||
        ids.has(it.id) ||
        !int(it.s, 0, 5) ||
        !int(it.q, 0, 5) ||
        !int(it.a, 0, 2) ||
        !int(it.l, 1, 15)
      )
        continue;
      ids.set(it.id, it.s);
      p.items.push(it);
      p.next = Math.max(p.next, it.id + 1);
    }
    p.equipped = p.equipped.map((_, s) => (ids.get(src.equipped?.[s]) === s ? src.equipped[s] : 0));
    if (src.run && isPlayable(src.run) && src.run.ch <= p.open && p.levels[src.run.h]) {
      p.run = src.run;
      if (!numeric(p.run.bearing)) p.run.bearing = 0;
      p.run.facing = p.run.facing === -1 ? -1 : 1;
      if (!int(p.run.pace, 0, 2)) p.run.pace = 0;
      if (!int(p.run.hits)) p.run.hits = 0;
      if (!int(p.run.danger, 0, 4) || !numeric(p.run.lastDanger)) {
        p.run.danger = 0;
        p.run.lastDanger = -100;
      }
      if (!numeric(p.run.nextHunt)) p.run.nextHunt = p.run.t + 20;
      if (!numeric(p.run.nextHazard)) p.run.nextHazard = p.run.t + 6;
      if (!int(p.run.rerolls, 0, 3)) p.run.rerolls = 3;
      if (typeof p.run.warning !== 'string') p.run.warning = '';
    }
    return { p, lostRun: !!src.run && !p.run };
  } catch {
    return null;
  }
}
let P = blank(),
  canSave = true,
  previousRaw = null,
  storageConflict = false,
  saveNotice = '',
  lastHidden = 0,
  recovering = false;
function startProgress() {
  let fresh = true;
  try {
    previousRaw = localStorage.getItem(storageKey);
    let valid = readSave(previousRaw);
    if (!valid || valid.lostRun) {
      const copy = readSave(localStorage.getItem(backupKey));
      if (copy && (!valid || (copy.p.run && copy.p.run.ch === valid.p.chapter))) {
        valid = copy;
        saveNotice = '存档异常，已从上次备份恢复';
      } else if (valid?.lostRun) saveNotice = '本局数据不完整，已保留营地进度';
      else if (previousRaw !== null) {
        canSave = false;
        saveNotice = '未能读取存档，原记录已保留。本次为临时游玩。';
      }
    }
    if (valid) {
      P = valid.p;
      fresh = false;
      P.rest = clamp(P.rest + Math.max(0, Date.now() - P.last), 0, 28800000);
    }
  } catch {
    canSave = false;
  }
  if (fresh) for (let i = 0; i < 6; i++) P.equipped[i] = addGear(i, i === 0 ? 1 : 0).id;
}
startProgress();
recovering = !!saveNotice;
// Keep one previous good checkpoint. A stale tab must never replace a newer run.
function save() {
  if (!canSave || storageConflict) return false;
  try {
    if (localStorage.getItem(storageKey) !== previousRaw) {
      storageConflict = true;
      return false;
    }
    P.last = lastHidden || Date.now();
    const next = JSON.stringify(P);
    try {
      localStorage.setItem(storageKey, next);
    } catch {
      // Make room for a primary write first on quota-limited devices.
      if (recovering) throw new Error('Insufficient space for recovered progress');
      localStorage.removeItem(backupKey);
      localStorage.setItem(storageKey, next);
    }
    const prior = previousRaw;
    previousRaw = next;
    try {
      localStorage.setItem(backupKey, prior && !recovering ? prior : next);
    } catch {}
    recovering = false;
    return true;
  } catch {
    canSave = false;
    toast('无法保存，请检查浏览器存储空间');
    return false;
  }
}
function logTime() {
  const today = day();
  if (today > P.today) {
    P.today = today;
    P.daily = zeros(3);
    P.done = [];
  }
}

function toast(t) {
  $('toast').textContent = t;
  $('toast').classList.add('show');
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => $('toast').classList.remove('show'), 2100);
}
function addGear(s = rand(6), q = 0, l = 1) {
  let it = { id: P.next++, s, q, l, a: rand(3) };
  P.items.push(it);
  return it;
}
function gear(id) {
  return P.items.find((i) => i.id === id);
}
function value(it) {
  return it ? Math.round((it.q * 2 + it.l) * [3, 1, 13, 2, 1, 1][it.s]) : 0;
}
function bonus(it) {
  return (it.q + 1) * [1, 6, 5][it.a];
}
function prop(it) {
  return stats[it.s] + ' +' + value(it) + (it.s > 3 ? '%' : '');
}
function getStats(h = P.hero, outfit = P.equipped.map(gear), roundPower = Math.round) {
  let e = outfit,
    v = e.map(value),
    a = zeros(3),
    special = e.filter((i) => i && i.q >= 3).length;
  for (let it of e) if (it) a[it.a] += bonus(it);
  let l = P.levels[h] || 1,
    t = P.tal,
    atk = baseAtk[h] + 3 * (l - 1) + v[0] + a[0] + t[0] * 3,
    hp = baseHp[h] + 12 * (l - 1) + v[2] + a[1] + t[1] * 15,
    def = v[1] + (h === 0 ? 3 : 0),
    crit = (h === 3 ? 25 : 5) + t[3] * 2 + v[5];
  return {
    atk,
    hp,
    def,
    crit,
    speed: (139 + (h === 2 ? 15 : 0) + v[3]) * (1 + 0.03 * t[4]),
    cd: v[4],
    critD: 2 + a[2] / 100,
    extra: special,
    power: roundPower(
      atk * 4 +
        hp * 0.6 +
        def * 6 +
        crit * 2 +
        v[3] * 2 +
        v[4] * 4 +
        a[2] +
        t.reduce((s, n) => s + 7 * n, 0) +
        30 * special,
    ),
  };
}
function checkQuests(daily) {
  return daily
    ? ['消灭 100 个敌人', '局内提升 5 级', '完成 1 局 30 秒以上的远征'].map((t, i) => [
        t,
        P.daily[i],
        [100, 5, 1][i],
        [150, 100, 200][i],
      ])
    : [
        ['初露锋芒', P.kills, 100, 200],
        ['扫荡千军', P.kills, 3000, 500],
        ['森林守护者', P.cleared.length, 1, 800],
        ['冒险小队', P.levels.filter(Boolean).length, 3, 600],
        ['进化大师', P.evolves, 5, 1000],
        ['全副武装', P.equipped.filter(Boolean).length, 6, 300],
        ['远征之王', P.cleared.length, 10, 5000],
      ];
}
function canClaim(d) {
  return checkQuests(d).some((a, i) => a[1] >= a[2] && !(d ? P.done : P.medals).includes(i));
}
const paceNames = ['经典远征', '闪击远征', '炼狱试炼'];
const phaseTime = (r) => (r.pace === 1 ? 100 : 300);
const chapterStarTotal = () => P.stars.reduce((a, b) => a + b, 0);
const runStars = (r, win) => (win ? 1 + Number(!r.revived) + Number(r.evo.length >= 2) : 0);
const worldTime = (r) => Math.min(960, r.t * (r.pace === 1 ? 3 : 1));
function wealth(n) {
  if (P.gold < n) {
    toast('金币不足，远征可获得更多金币');
    return false;
  }
  P.gold -= n;
  return true;
}
function unique(arr, n) {
  if (!arr.includes(n)) arr.push(n);
}
