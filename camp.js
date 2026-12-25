'use strict';
const btn = (a, t, c = 'action', disabled = false, attr = '') =>
    `<button class="${c}" data-do="${a}" ${disabled ? 'disabled' : ''} ${attr}>${t}</button>`,
  meter = (p) => `<span class="meter"><i style="width:${clamp(100 * p, 0, 100)}%"></i></span>`,
  wallet = (n = P.gold) => `<span class="wallet">${icon(9)} ${fmt(n)}</span>`,
  grid = (n, arr) => `<div class="grid" style="--n:${n}">${arr.join('')}</div>`,
  tabs = (key, arr, at) =>
    `<div class="flex">${arr.map((s, i) => btn(key + ' ' + i, s, 'tab ' + (i === at ? 'now' : ''))).join('')}</div>`,
  small = (s) => '<small>' + s + '</small>',
  row = (a, b, c = '') => `<div class="row box ${c}"><div class="grow">${a}</div>${b}</div>`,
  mainBtn = (a, s, dis = false) => btn(a, s, 'action main', dis),
  price = (n) => icon(9, '1.22rem') + ' ' + fmt(n),
  chapterName = (i) => '第' + chinese[i] + '章 · ' + chapters[i],
  dailyGold = () => Math.floor(P.rest / 60000) * 2;
function home() {
  mode = 'home';
  $('camp').hidden = false;
  $('battle').hidden = true;
  const h = P.hero,
    c = P.run ? P.run.ch : P.chapter,
    stat = getStats();
  $('top').innerHTML =
    btn(
      'roles',
      `<span class="portrait">${heroArt(h, '100%')}</span><span class="nameplate wood"><small>Lv.${P.levels[h]}</small>${names[h]}<span class="hpText">生命 ${fmt(stat.hp)}</span></span>`,
      'profile',
    ) +
    btn(
      'shop',
      icon(9, '1.8rem') + fmt(P.gold) + '<span class="plus">+</span>',
      'coin',
      false,
      'aria-label="金币商店"',
    ) +
    btn('settings', icon(10, '1.95rem'), 'mini', false, 'aria-label="设置"');
  let side = (a, s, i, flag) =>
    btn(a, icon(i, '3.12rem') + '<span>' + s + '</span>', 'shortcut' + (flag ? ' dot' : ''));
  $('left').innerHTML =
    side('sign', '签到', 0, P.sign < day() || dailyGold() >= 10) +
    side('medals', '成就', 1, canClaim(false)) +
    side('journal', '手记', 12, false);
  $('right').innerHTML =
    side('daily', '任务', 2, canClaim(true)) +
    side('book', '图鉴', 3, false) +
    side('paceView', '模式', 16, false);
  $('hero').innerHTML = heroArt(h, '100%');
  $('hero').setAttribute('data-trail', activeTrail());
  $('power').innerHTML = icon(6, '1.66rem') + '战力 <b>' + fmt(stat.power) + '</b>';
  $('route').innerHTML = P.run
    ? btn(
        'saved',
        chapterName(c) + '　' + clock(P.run.t) + small(paceNames[P.run.pace || 0] + ' · 查看进度'),
        'chapter',
      )
    : btn('arrow -1', '<i></i>', 'arrow', c <= 0, 'aria-label="上一章"') +
      btn(
        'map',
        chapterName(c) + small(paceNames[P.pace] + ' · ' + (P.pace === 1 ? '5' : '15') + ' 分钟'),
        'chapter',
      ) +
      btn('arrow 1', '<i></i>', 'arrow', c >= P.open, 'aria-label="下一章"');
  $('start').setAttribute('data-do', P.run ? 'restore' : c > P.open ? 'map' : 'begin');
  $('start').innerHTML =
    icon(P.run ? 12 : 6, '2.12rem') + (P.run ? '继续远征' : c > P.open ? '尚未解锁' : '开始远征');
  $('nav').innerHTML = str('商店 装备 冒险 角色 天赋')
    .map((label, i) =>
      btn(
        str('shop bag map roles talents')[i],
        icon(4 + i, i === 2 ? '3.05rem' : '2.42rem') + label,
        i === 2 ? 'here' : i === 0 && P.free <= Date.now() ? 'dot' : '',
      ),
    )
    .join('');
  sound.music('camp');
}
function hidePanel() {
  panel = '';
  $('shade').hidden = true;
  $('camp').inert = false;
  $('battle').inert = false;
  $('panel').innerHTML = '';
}
function dialog(key, title, body, close = 'close', cash = true, retain = false) {
  let y = retain && panel === key ? document.querySelector('.paper')?.scrollTop || 0 : 0;
  panel = key;
  $('panel').innerHTML =
    `<div class="panelTitle"><strong>${title}</strong>${cash ? wallet() : ''}${close ? btn(close, '✕', 'wood close', false, 'aria-label="关闭"') : ''}</div><div class="paper stack">${body}</div>`;
  $('shade').hidden = false;
  $('camp').inert = true;
  $('battle').inert = true;
  $('panel').setAttribute('aria-label', title);
  document.querySelector('.paper').scrollTop = y;
}
let selectedHero = 0,
  viewSkin = 0,
  shopPage = 0,
  bookPage = 0;
function roles(h = selectedHero, s = viewSkin) {
  selectedHero = h;
  viewSkin = s;
  let st = getStats(h),
    l = P.levels[h],
    cost = 120 + (l - 1) * 60,
    owned = !s || P.skins[h] & (1 << s);
  dialog(
    'roles',
    '远征小队',
    grid(
      3,
      names.map((n, i) =>
        btn(
          'role ' + i,
          heroArt(i, '3.1rem') +
            '<br>' +
            n +
            small(P.levels[i] ? (P.hero === i ? '出战中' : 'Lv.' + P.levels[i]) : '未解锁'),
          'box ' + (i === h ? 'selected' : ''),
        ),
      ),
    ) +
      `<div class="row box soft">${heroArt(h, '5.5rem', s)}<div class="grow"><b>${names[h]} · ${weapons[h]}</b>${small(features[h])}<p>攻击 ${st.atk}　生命 ${st.hp}</p></div></div>` +
      tabs('skin', skinNames, s) +
      small('皮肤只改变外观和配色。升级可增加 3 攻击、12 生命。') +
      (l
        ? `<div class="flex">${btn('train', l >= 50 ? '等级已满' : '升级 ' + price(cost), 'action', l >= 50)}${btn('choose', !owned ? '解锁 ' + price(s * 800) : P.hero === h && P.skin[h] === s ? '出战中' : '选择出战', 'action green', owned && P.hero === h && P.skin[h] === s)}</div>`
        : mainBtn('hire', '招募 ' + names[h] + '　' + price(prices[h]))),
  );
}
function talentsView() {
  dialog(
    'talents',
    '永久天赋',
    small('每条支线从上往下学习。前一项达到 2 级后解锁下一项，所有角色共享。') +
      grid(
        2,
        talents.map((n, i) => {
          const l = P.tal[i],
            cost = talentCost(i),
            locked = pre[i] >= 0 && P.tal[pre[i]] < 2,
            full = l >= talentMax(i);
          return `<div class="box tItem">${skillArt(talentIcons[i], '2.5rem')}<div>${n}　${l}/${talentMax(i)}</div>${small(talentsInfo[i])}${meter(l / talentMax(i))}<p></p>${btn('learn ' + i, locked ? talents[pre[i]] + ' 2 级' : full ? '已满级' : price(cost), 'action', locked || full)}</div>`;
        }),
      ),
    'close',
    true,
    true,
  );
}
const talentCost = (i) => (i === 7 ? 1500 : 100 + 60 * i) * (P.tal[i] + 1),
  talentMax = (i) => (i === 7 ? 2 : 5);
function qualityRoll(floor = 0) {
  let x = Math.random();
  return Math.max(floor, x < 0.003 ? 4 : x < 0.055 ? 3 : x < 0.23 ? 2 : x < 0.56 ? 1 : 0);
}
function updateChestClock() {
  const b = document.querySelector('#panel [data-do="chest 0"]');
  if (!b) return;
  const sec = Math.max(0, Math.ceil((P.free - Date.now()) / 1000));
  b.disabled = !!sec;
  b.textContent = sec ? '剩余 ' + Math.floor(sec / 3600) + ':' + clock(sec % 3600) : '免费开启';
}
function shop(n = shopPage) {
  shopPage = n;
  let wait = Math.max(0, Math.ceil((P.free - Date.now()) / 60000));
  dialog(
    'shop',
    '营地商店',
    tabs('sTab', ['宝箱', '装备', '皮肤'], n) +
      (window.stellar?.enabled
        ? btn('shopCosmetics', '✦ 星晶外观　·　余额与订单', 'action main green')
        : btn('records 1', '★ 星级外观　·　通关免费解锁', 'action main green')) +
      [
        `<div class="box" style="text-align:center">${icon(11, '6rem')}<h3>旅行宝箱</h3>${small('随机获得一件装备，每 4 小时免费领取一次。')}<p>${btn('chest 0', wait ? '剩余 ' + Math.floor(wait / 60) + ' 时 ' + (wait % 60) + ' 分' : '免费开启', 'action green', !!wait)}</p></div>` +
          row('精制宝箱' + small('至少获得优秀品质装备'), btn('chest 1', price(280))) +
          row('王室宝箱' + small('至少获得稀有品质装备'), btn('chest 2', price(650))) +
          small('三件同部位、同品质的装备可以合成更高品质。'),
        grid(
          2,
          slots.map(
            (s, i) =>
              `<div class="box">${icon(gearIcons[i], '3.2rem')}<p>优秀 · ${s}</p>${btn('buy ' + i, price(200))}</div>`,
          ),
        ),
        grid(
          2,
          names.map((s, i) =>
            btn(
              'role ' + i + ' 1',
              heroArt(i, '4.2rem', 1) + heroArt(i, '4.2rem', 2) + '<p>' + s + ' · 查看外观</p>',
              'box',
            ),
          ),
        ),
      ][n],
  );
  if (n === 0) updateChestClock();
}
function itemLabel(it) {
  return rarity[it.q] + slots[it.s] + ' +' + it.l;
}
function itemTile(it, s) {
  if (!it) return btn('slot ' + s, icon(gearIcons[s], '1.7rem') + slots[s], 'tile blank');
  return btn(
    'detail ' + it.id,
    icon(gearIcons[it.s], '2.15rem') +
      `<span class="tag">+${it.l}</span>${it.locked ? '◆ ' : ''}${rarity[it.q]}${slots[it.s]}`,
    'tile',
    false,
    'style="--q:' + quality[it.q] + '"',
  );
}
function showPrize(it, title = '宝箱开启') {
  sfx('chest');
  vibrate(28);
  dialog(
    'prize',
    title,
    `<div class="center chest">${icon(11, '5rem')}${icon(gearIcons[it.s], '4rem')}</div><div class="tagline lg">${itemLabel(it)}</div><div class="tagline">${prop(it)}　已放入背包</div><div class="flex">${btn('sTab ' + shopPage, '返回商店', 'tab')}${btn('detail ' + it.id, '查看装备')}</div>`,
  );
}
function bestEquipment() {
  const outfit = P.equipped.map(gear);
  // Score before rounding so fractional life bonuses across slots add up.
  const power = () => getStats(P.hero, outfit, (n) => n).power;
  let score = power();
  for (const candidate of P.items) {
    let idx = candidate.s,
      previous = outfit[idx];
    outfit[idx] = candidate;
    let next = power();
    if (next <= score) outfit[idx] = previous;
    else score = next;
  }
  return outfit.map((i) => i?.id || 0);
}
function gearDelta(it) {
  const outfit = P.equipped.map(gear);
  outfit[it.s] = it;
  return getStats(P.hero, outfit).power - getStats().power;
}
const spare = () => P.items.filter((it) => !P.equipped.includes(it.id)),
  grade = (i) => i.q * 1000 + i.l * 10 + i.a,
  same = (a, b) => a.q === b.q && a.s === b.s;
let bagScroll = 0;
function bag(keep = false) {
  let items = spare()
    .filter((it) => filterSlot < 0 || it.s === filterSlot)
    .sort((a, b) => (sortGear ? b.id - a.id : grade(b) - grade(a)));
  let st = getStats();
  dialog(
    'bag',
    '装备背包',
    `<div class="row">${heroArt(P.hero, '2.5rem')}<div class="grow">${names[P.hero]}　战力 <b class="num">${st.power}</b>${small('攻击 ' + st.atk + '　生命 ' + st.hp + '　防御 ' + st.def)}</div>${btn('auto', '一键穿戴')}</div>` +
      grid(
        3,
        P.equipped.map((id, i) => itemTile(gear(id), i)),
      ) +
      `<div class="row"><b>背包 (${items.length})</b>${btn('sort', sortGear ? '按时间' : '按品质', 'tab')}${btn('mergeAll', '一键合成')}</div>` +
      grid(
        7,
        ['全部', ...slots].map((s, i) =>
          btn('slot ' + (i - 1), s, 'box ' + (filterSlot === i - 1 ? 'selected' : '')),
        ),
      ) +
      (items.length
        ? grid(
            3,
            items.map((it) => itemTile(it, it.s)),
          )
        : '<p class="tagline">此分类下没有闲置装备</p>') +
      small('◆ 代表已锁定，不能被分解或用作合成材料。一键穿戴按总战力选择。'),
    'close',
    true,
    keep,
  );
  if (!keep) document.querySelector('.paper').scrollTop = bagScroll;
}
function mergeParts(it) {
  return spare()
    .filter((j) => !j.locked && j.id !== it.id && same(j, it))
    .sort((a, b) => a.l - b.l)
    .slice(0, 2);
}
function itemDetail(id) {
  let it = gear(id);
  if (!it) return bag();
  if (panel === 'bag') bagScroll = document.querySelector('.paper').scrollTop;
  hoverId = it.id;
  let e = gear(P.equipped[it.s]),
    worn = e === it,
    diff = gearDelta(it),
    cnt = mergeParts(it).length;
  dialog(
    'detail',
    '装备详情',
    `<div class="tagline">${icon(gearIcons[it.s], '5rem')}<div class="lg">${itemLabel(it)}</div>${worn ? '已穿戴' : '在背包中'}　${btn('lock', it.locked ? '◆ 已锁定 · 解锁' : '锁定装备', 'tab')}</div>
 <div class="box">${prop(it)}　${!worn ? '战力 <b class="' + (diff >= 0 ? 'good' : 'bad') + '">' + (diff >= 0 ? '+' : '') + diff + '</b>' : ''}
 <p>额外${affix[it.a]} +${bonus(it)}${it.a === 2 ? '%' : ''}</p>${it.q >= 3 ? '<p class="good">魔力共鸣 · 全伤害 +8%</p>' : ''}${e && !worn ? small('当前穿戴 ' + itemLabel(e) + '，' + prop(e)) : ''}</div>
 <div class="flex">${btn('wear', worn ? '卸下' : '穿戴', 'action green')}${btn('enhance', it.l >= 15 ? '强化已满' : '强化 ' + price(50 * it.l), 'action', it.l >= 15)}</div>
 ${small('合成消耗另外两件同部位同品质的闲置装备，保留最高强化等级和主件附加属性。')}
 <div class="flex">${btn('merge', it.q === 5 ? '最高品质' : '合成 ' + cnt + '/2', 'action', cnt < 2 || it.q === 5)}${btn('scrap', it.locked ? '已锁定' : '分解', 'action red', worn || it.locked)}</div>${mainBtn('bag', '返回背包')}`,
    'bag',
  );
}
function fuse(it) {
  const parts = mergeParts(it);
  if (parts.length < 2 || it.q === 5) return false;
  it.l = Math.max(it.l, ...parts.map((p) => p.l));
  it.q++;
  P.items = P.items.filter((j) => !parts.includes(j));
  return true;
}
function confirmView(title, txt, yes, label, no = 'close') {
  dialog(
    'confirm',
    title,
    '<p>' +
      txt +
      '</p><div class="flex">' +
      btn(no, '取消', 'tab') +
      btn(yes, label, 'action red') +
      '</div>',
    no,
    false,
  );
}
function setView() {
  const labels = {
    autoPick: '自动选技能',
    music: '背景音乐',
    sfx: '游戏音效',
    buzz: '手机振动',
    shake: '画面震动',
    numbers: '伤害数字',
    low: '精简特效',
  };
  dialog(
    'settings',
    '游戏设置',
    Object.entries(labels)
      .map(([k, n]) =>
        row(
          n +
            (k === 'autoPick'
              ? small('优先凑齐进化组合并自动领取宝箱，可随时关闭')
              : k === 'buzz' && !navigator.vibrate
                ? small('当前浏览器不支持振动')
                : ''),
          btn(
            'toggle ' + k,
            P.settings[k] && (k !== 'buzz' || navigator.vibrate) ? '开启' : '关闭',
            'action ' + (P.settings[k] && (k !== 'buzz' || navigator.vibrate) ? 'green' : 'dim'),
            k === 'buzz' && !navigator.vibrate,
          ),
        ),
      )
      .join('') +
      small(
        canSave ? '进度自动保存到此浏览器，清除网站数据会丢失进度。' : '当前浏览器无法写入本地存档。',
      ) +
      mainBtn('guide', '冒险指南') +
      (mode === 'home' ? btn('transfer', '存档迁移', 'action main green') : '') +
      small('像素远征 · 2.0'),
    mode === 'home' ? 'close' : 'pause',
    false,
    true,
  );
}
function guide() {
  dialog(
    'guide',
    '冒险指南',
    [
      '按住屏幕任意空白处拖动摇杆，松手停止。角色自动攻击，电脑也可使用方向键或 WASD。',
      '靠近水晶拾取经验。升级三选一，主动和被动各有 6 个栏位。技能满 5 级再配上对应被动，击败强敌开箱即可进化。',
      '连续踩中地面陷阱会提高所受伤害。尽快离开红圈。经典与炼狱模式每 5 分钟出现首领，闪击模式每 100 秒出现首领。击败第 3 位首领获胜。每局可免费复活一次。',
      '每章通关、无复活通关、至少两次技能进化后通关各得一星。在「手记」中查看战绩、分享分数和兑换免费外观。',
      '宝箱、金币、装备在结算时带回营地。使用金币升级角色，学习天赋或购买装备。营地中点击头像可换人。',
      '切到后台会自动暂停。未结算的冒险可以在此浏览器内继续。',
      '首领在半血时狂暴，出现密集弹幕。精英夹击时寻找缺口突围。炼狱模式中，技能与圣骑士的每秒自然恢复效果减半。',
      '每局可以免费换牌三次。在暂停菜单开启自动选择后，升级时会优先搭配技能并自动领取宝箱。',
      '已锁定的装备不会被分解，也不会用作材料。背包有分类筛选时，一键合成只处理当前部位。',
    ]
      .map((s, i) => '<div class="box">' + (i + 1) + '．' + s + '</div>')
      .join(''),
    'settings',
    false,
  );
}
function mapView() {
  dialog(
    'map',
    '选择章节',
    '<div class="folio">' +
      icon(3, '2.65rem') +
      '<div class="grow">远征进度　' +
      P.cleared.length +
      ' / 10 章' +
      meter(chapterStarTotal() / 30) +
      '</div><b>★ ' +
      chapterStarTotal() +
      '/30</b></div>' +
      btn('paceView', paceNames[P.pace] + '　·　切换模式', 'action main') +
      chapters
        .map((s, i) =>
          btn(
            'visit ' + i,
            icon(i, '3.2rem', 'boss') +
              '<div class="grow">' +
              chapterName(i) +
              small(
                bosses[i] +
                  ' · ' +
                  [
                    '原野',
                    '农场',
                    '竞技场',
                    '狭长矿道',
                    '原野',
                    '原野',
                    '竞技场',
                    '大厅',
                    '王城',
                    '竞技场',
                  ][i],
              ) +
              '</div>' +
              (i > P.open
                ? '未解锁'
                : P.cleared.includes(i)
                  ? '<div>' +
                    inkStars(P.stars[i]) +
                    small(P.best[i * 3 + P.pace] ? fmt(P.best[i * 3 + P.pace]) + ' 分' : '已通关') +
                    '</div>'
                  : '选择'),
            'option ' + (P.chapter === i ? 'selected' : ''),
          ),
        )
        .join(''),
    'close',
    false,
  );
  document.querySelector('#panel .selected')?.scrollIntoView({ block: 'nearest' });
}
function signView() {
  const signed = day() <= P.sign,
    st = P.sign < day() - 1 ? 0 : P.streak;
  dialog(
    'sign',
    '每日奖励',
    `<div class="tagline">连续签到 ${st} 天 · 每七天循环</div>` +
      grid(
        4,
        [100, 150, 200, 250, 300, 350, 600].map(
          (n, i) =>
            `<div class="box ${i === (st - (signed ? 1 : 0)) % 7 ? 'selected' : ''}">第${i + 1}天<br>${icon(i === 6 ? 11 : 9, '2.25rem')}<div>${i < ((st - (signed ? 1 : 0)) % 7) + (signed ? 1 : 0) ? '已领' : n}</div></div>`,
        ),
      ) +
      mainBtn('check', signed ? '今日已签到' : '领取今日奖励', signed) +
      row(
        '离线收益' + small('每分钟 2 金币，最多累计 8 小时'),
        btn('rest', price(dailyGold()), 'action', !dailyGold()),
      ),
  );
}
function quests(d) {
  const rewards = checkQuests(d);
  const total = rewards.reduce(
    (sum, [, v, n, m], i) => sum + (v >= n && !(d ? P.done : P.medals).includes(i) ? m : 0),
    0,
  );
  dialog(
    d ? 'daily' : 'medals',
    d ? '每日任务' : '远征成就',
    small(d ? '每天零点更新任务。' : '每项成就只能领取一次奖励。') +
      (total ? mainBtn('claimAll', '一键领取　' + price(total)) : '') +
      rewards
        .map(([t, v, n, m], i) => {
          let got = (d ? P.done : P.medals).includes(i);
          return row(
            t + small(Math.min(n, v) + ' / ' + n) + meter(v / n),
            btn('claim ' + i, got ? '已领取' : price(m), 'action', got || v < n),
          );
        })
        .join(''),
    'close',
    true,
    true,
  );
}
function book(n = bookPage) {
  bookPage = n;
  const list = [...monsters, ...bosses];
  dialog(
    'book',
    '冒险图鉴',
    tabs('bookTab', ['怪物', '武器与进化'], n) +
      (n
        ? small('主动技能升至 5 级，搭配同一行的被动技能，即可通过宝箱进化。') +
          skills
            .slice(0, 12)
            .map(
              (s, i) =>
                `<div class="box row">${skillArt(i, '2.5rem')}<div class="grow">${s} + ${skills[i + 12]}${small(skillInfo[i])}<div class="bad">→ ${supers[i]}</div></div>${skillArt(i + 12, '1.7rem')}</div>`,
            )
            .join('')
        : small('已遭遇 ' + P.found.length + ' / ' + list.length) +
          grid(
            3,
            list.map((s, i) => {
              let known = P.found.includes(i);
              return `<div class="box"><div class="${known ? '' : 'unknown'}">${i < 18 ? mobArt(i, '3.3rem') : icon(i - 18, '3.3rem', 'boss')}</div>${known ? s : '未遇见'}</div>`;
            }),
          )),
    'close',
    false,
  );
}
function campAction(a, i, j) {
  let h = selectedHero,
    l = P.levels[h],
    it = gear(hoverId);
  switch (a) {
    case 'close':
      hidePanel();
      break;
    case 'settings':
      setView();
      break;
    case 'guide':
      guide();
      break;
    case 'toggle':
      P.settings[i] = !P.settings[i];
      if (i === 'low' && mode === 'play') {
        resizeField();
        paintBattle();
      }
      if (i === 'buzz') vibrate(35);
      sound.music(sound.track);
      setView();
      break;
    case 'roles':
      roles(P.hero, P.skin[P.hero]);
      break;
    case 'role':
      roles(i, j ?? P.skin[i]);
      break;
    case 'skin':
      roles(h, i);
      break;
    case 'hire':
      if (!l && wealth(prices[h])) {
        P.levels[h] = 1;
        sfx('up');
        roles();
        toast('已招募' + names[h]);
      }
      break;
    case 'train':
      if (l && l < 50 && wealth(120 + (l - 1) * 60)) {
        P.levels[h]++;
        sfx('up');
        roles();
      }
      break;
    case 'buySkin':
    case 'choose': {
      const s = viewSkin;
      if (!l) break;
      if (s && !(P.skins[h] & (1 << s))) {
        if (a !== 'buySkin') {
          confirmView(
            '解锁外观',
            '使用 ' + price(s * 800) + ' 为' + names[h] + '解锁「' + skinNames[s] + '」并出战？',
            'buySkin',
            '确认解锁',
            'role ' + h + ' ' + s,
          );
          break;
        }
        if (!wealth(800 * s)) break;
        P.skins[h] |= 1 << s;
        sfx('chest');
      }
      P.hero = h;
      P.skin[h] = s;
      hidePanel();
      toast(names[h] + '已出战');
      break;
    }
    case 'talents':
      talentsView();
      break;
    case 'learn':
      if (P.tal[i] < talentMax(i) && (pre[i] < 0 || P.tal[pre[i]] >= 2) && wealth(talentCost(i))) {
        P.tal[i]++;
        sfx('up');
        talentsView();
      }
      break;
    case 'shop':
      shop(0);
      break;
    case 'sTab':
      shop(i);
      break;
    case 'chest':
      if (i === 0) {
        if (Date.now() < P.free) return;
        P.free = Date.now() + 14400000;
      } else if (!wealth(i === 1 ? 280 : 650)) return;
      showPrize(addGear(rand(6), qualityRoll(i)));
      break;
    case 'buy':
      if (wealth(200)) showPrize(addGear(i, 1), '获得装备');
      break;
    case 'bag':
      if (!['confirm', 'detail'].includes(panel)) {
        filterSlot = -1;
        bagScroll = 0;
      }
      bag();
      break;
    case 'slot':
      filterSlot = i;
      bag(true);
      break;
    case 'sort':
      sortGear = 1 - sortGear;
      bag(true);
      break;
    case 'auto':
      {
        const before = getStats().power;
        const suggested = bestEquipment();
        const delta = getStats(P.hero, suggested.map(gear)).power - before;
        if (delta > 0) P.equipped = suggested;
        bag(true);
        toast(delta ? '穿戴完成，战力 +' + delta : '当前已是最高战力组合');
      }
      break;
    case 'detail':
      itemDetail(i);
      break;
    case 'lock':
      if (it) {
        it.locked = !it.locked;
        itemDetail(it.id);
      }
      break;
    case 'wear':
      P.equipped[it.s] = P.equipped[it.s] === it.id ? 0 : it.id;
      bag();
      break;
    case 'enhance':
      if (it.l < 15 && wealth(50 * it.l)) {
        it.l++;
        sfx('coin');
        itemDetail(it.id);
      }
      break;
    case 'merge': {
      const materials = mergeParts(it);
      if (materials.length === 2)
        confirmView(
          '合成确认',
          '将消耗两件材料，保留最高强化等级。' +
            materials
              .map((m) => '<p>' + itemLabel(m) + ' · ' + affix[m.a] + ' +' + bonus(m) + '</p>')
              .join(''),
          'mergeYes',
          '确认合成',
          'detail ' + it.id,
        );
      break;
    }
    case 'mergeYes':
      if (fuse(it)) {
        sfx('up');
        itemDetail(it.id);
      }
      break;
    case 'mergeAll':
      confirmView(
        '一键合成',
        '合成背包中' +
          (filterSlot >= 0 ? slots[filterSlot] : '所有部位的闲置装备') +
          '，保留最高强化等级。已锁定和已穿戴装备不参与。',
        'fuseAll',
        '确认合成',
        'bag',
      );
      break;
    case 'fuseAll': {
      let count = 0;
      for (let q = 0; q < 5; q++)
        for (let s = 0; s < 6; s++) {
          if (filterSlot >= 0 && filterSlot !== s) continue;
          let list = spare().filter((x) => !x.locked && x.q === q && s === x.s);
          while (list.length >= 3) {
            let first = list[0];
            if (!fuse(first)) break;
            count++;
            list = spare().filter((x) => !x.locked && x.q === q && s === x.s);
          }
        }
      bag();
      toast(count ? '合成成功 × ' + count : '需要三件同部位同品质的闲置装备');
      break;
    }
    case 'scrap':
      if (it && !it.locked && !P.equipped.includes(it.id))
        confirmView(
          '分解装备',
          '分解 ' + itemLabel(it) + ' 可获得 ' + (it.q + 1) * it.l * 25 + ' 金币，分解后无法恢复。',
          'scrapYes',
          '确认分解',
          'detail ' + it.id,
        );
      break;
    case 'scrapYes':
      if (it && !it.locked && !P.equipped.includes(it.id)) {
        P.gold += (it.q + 1) * it.l * 25;
        P.items = P.items.filter((x) => x !== it);
        bag();
        sfx('coin');
      }
      break;
    case 'sign':
      signView();
      break;
    case 'check':
      if (P.sign < day()) {
        P.streak = P.sign === day() - 1 ? P.streak + 1 : 1;
        P.sign = day();
        let amount = [100, 150, 200, 250, 300, 350, 600][(P.streak - 1) % 7];
        P.gold += amount;
        signView();
        toast('签到成功　+' + amount + ' 金币');
        sfx('coin');
      }
      break;
    case 'rest':
      if (dailyGold()) {
        P.gold += dailyGold();
        P.rest %= 60000;
        sfx('coin');
        signView();
      }
      break;
    case 'daily':
      quests(true);
      break;
    case 'medals':
      quests(false);
      break;
    case 'claimAll':
    case 'claim': {
      if (panel !== 'daily' && panel !== 'medals') return true;
      const d = panel === 'daily',
        dest = d ? P.done : P.medals;
      let total = 0;
      checkQuests(d).forEach(([, v, n, m], id) => {
        if ((a === 'claimAll' || id === i) && v >= n && !dest.includes(id)) {
          dest.push(id);
          total += m;
        }
      });
      if (total) {
        P.gold += total;
        sfx('coin');
        toast('已领取　+' + fmt(total) + ' 金币');
      }
      quests(d);
      break;
    }
    case 'book':
      book(0);
      break;
    case 'bookTab':
      book(i);
      break;
    case 'saved': {
      let r = P.run;
      dialog(
        'saved',
        '未完成的远征',
        '<div class="center">' +
          heroArt(r.h, '4rem', r.skin) +
          '<div>' +
          chapterName(r.ch) +
          small(names[r.h] + ' · Lv.' + r.lv + ' · ' + clock(r.t)) +
          '</div></div>' +
          small('继续时会使用开局的角色与装备。新的养成和选关将在下一局生效。') +
          mainBtn('restore', '继续远征') +
          btn('savedQuit', '提前结算', 'action main dim'),
        'close',
        false,
      );
      break;
    }
    case 'savedQuit':
      confirmView(
        '提前结算',
        '结束已保存的远征，带回本局奖励。此操作无法撤销。',
        'savedDone',
        '确认结算',
        'saved',
      );
      break;
    case 'paceView':
      if (P.run) return campAction('saved');
      paceView();
      break;
    case 'pace':
      if (P.run || !int(i, 0, 2) || (i === 2 && !P.cleared.includes(P.chapter))) return true;
      P.pace = i;
      hidePanel();
      toast(paceNames[i] + ' · ' + (i === 1 ? '5' : '15') + ' 分钟');
      break;
    case 'journal':
      journalView();
      break;
    case 'records':
      if (i === 0) journalView();
      else trailView();
      break;
    case 'trail':
      if (int(i, 0, 3)) trailView(i);
      break;
    case 'equipTrail':
      if (int(i, 0, 3) && chapterStarTotal() >= 5 * i) {
        P.trail = i;
        if (window.stellar) window.stellar.disableTrail();
        trailView(i);
        toast('外观已切换');
      }
      break;
    case 'shareScore':
      shareScore(P.journal[i]);
      return true;
    case 'transfer':
      transferView();
      return true;
    case 'exportSave':
      downloadSave();
      return true;
    case 'importSave':
      $('loadFile').click();
      return true;
    case 'importYes':
      installSave();
      return true;
    case 'arrow':
      P.chapter = clamp(P.chapter + i, 0, P.open);
      break;
    case 'map':
      if (P.run) return campAction('saved');
      mapView();
      break;
    case 'visit':
      if (i <= P.open) {
        P.chapter = i;
        hidePanel();
      } else toast('通关' + chapters[i - 1] + '后解锁');
      break;
    default:
      return false;
  }
  if (P.pace === 2 && !P.cleared.includes(P.chapter)) P.pace = 0;
  if (mode === 'home') home();
  save();
  return true;
}
