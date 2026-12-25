'use strict';
const inkStars = (n) =>
  '<span class="rating" aria-label="' +
  n +
  ' 星">' +
  '★'.repeat(n) +
  '<i>' +
  '★'.repeat(3 - n) +
  '</i></span>';
const trailNames = ['朴素足迹', '金叶流光', '碧海萤火', '绯红星雨', '樱落星河', '极夜银河', '苍龙逐日'];
const trailColors = [
  [],
  ['#ffed72', '#ffe7a1', '#fffdf5'],
  ['#31ffca', '#85defa', '#cfffff'],
  ['#ff805d', '#ffd57a', '#fff8da'],
  ['#ff70a9', '#ffd3f5', '#fff8da'],
  ['#8754f2', '#8fdbff', '#f9fbff'],
  ['#18bda6', '#fff143', '#ffffdb'],
];
const activeTrail = () => window.stellar?.equipped || P.trail;
function paintTrail(g, x, y, t, n, spread = 32) {
  if (!n || !trailColors[n]) return;
  const cols = trailColors[n],
    count = P.settings.low ? 5 : 11;
  g.save();
  for (let i = 0; i < count; i++) {
    let phase = (i / count + t * 0.64) % 1,
      rot = t * 1.8 + i * 2.39996,
      a = Math.round(x + Math.cos(rot) * spread * (0.72 + phase * 0.36)),
      b = Math.round(y + Math.sin(rot) * spread * 0.25 - phase * spread);
    g.globalAlpha = Math.sin(phase * PI) * 0.97;
    g.fillStyle = cols[i % 3];
    if (n === 4) {
      g.fillRect(a, b, 4, 3);
      g.fillRect(a + 2, b - 2, 3, 3);
    } else if (n === 6) {
      g.fillRect(a, b, 5, 4);
      g.fillRect(a + 1, b + 4, 2, 6);
    } else {
      g.fillRect(a - 3, b, 8, 2);
      g.fillRect(a, b - 3, 2, 8);
    }
  }
  g.restore();
}
function trailPreview(n) {
  const sparks = trailColors[n]?.length
    ? Array.from(
        { length: 10 },
        (_, i) =>
          '<i style="--hue:' +
          trailColors[n][i % 3] +
          ';--x:' +
          Math.round(50 + 43 * Math.sin(i * 2.39)) +
          '%;--y:' +
          Math.round(52 + 39 * Math.cos(i * 2.39)) +
          '%;--t:-' +
          i * 0.18 +
          's"></i>',
      ).join('')
    : '';
  return '<div class="trail-preview glow' + n + '">' + heroArt(P.hero, '5.6rem') + sparks + '</div>';
}
function paceView() {
  let locked = !P.cleared.includes(P.chapter);
  const descriptions = [
    '第 5、10、15 分钟迎战首领，完整体验技能成长。',
    '第 100、200、300 秒迎战首领，经验获取 ×3。',
    '更密集的危机和更强的魔物，通关基础金币 ×1.5。',
  ];
  dialog(
    'pace',
    '选择模式',
    '<div class="tagline">' +
      chapterName(P.chapter) +
      '　' +
      inkStars(P.stars[P.chapter]) +
      '</div>' +
      descriptions
        .map((desc, i) =>
          btn(
            'pace ' + i,
            skillArt([4, 7, 1][i], '2.65rem') +
              '<div class="grow"><b>' +
              paceNames[i] +
              '</b>　' +
              (i === 1 ? '5 分钟' : '15 分钟') +
              small(i === 2 && locked ? '通关本章后开启' : desc) +
              '</div>' +
              (P.pace === i ? '✓' : i === 2 && locked ? '锁定' : '选择'),
            'option ' + (P.pace === i ? 'selected' : ''),
            i === 2 && locked,
          ),
        )
        .join('') +
      '<div class="box">章节星级' +
      small('通关得一星。未使用复活、完成至少两次技能进化，各加一星。三个模式共享最高星级。') +
      '</div>' +
      btn('map', '切换章节', 'action main'),
    'close',
    false,
  );
}
function resultCard(a, record, r) {
  const [, , p, stars, , , , , score] = a;
  return (
    '<div class="box summary"><div class="row">' +
    inkStars(stars) +
    '<b>' +
    paceNames[p] +
    ' · ' +
    fmt(score) +
    ' 分</b></div>' +
    small(
      (record ? '新纪录　' : '') +
        (stars
          ? '通关　' +
            (r.revived ? '○ 无复活' : '✓ 无复活') +
            '　' +
            (r.evo.length >= 2 ? '✓' : '○') +
            ' 双进化'
          : '本局未通关，最高得分保持不变'),
    ) +
    btn('shareResult', '分享战绩', 'tab') +
    '</div>'
  );
}
function journalView() {
  const stars = chapterStarTotal();
  dialog(
    'journal',
    '远征手记',
    '<div class="folio"><div>' +
      icon(1, '3.2rem') +
      '</div><div class="grow">旅途见闻 · ' +
      P.cleared.length +
      ' / 10 章' +
      small(fmt(P.games) + ' 次出征　' + fmt(P.kills) + ' 次击败') +
      meter(stars / 30) +
      '</div><b>★ ' +
      stars +
      '/30</b></div>' +
      tabs('records', ['最近战绩', '星级外观'], 0) +
      (!P.journal.length
        ? '<div class="box tagline">完成一局远征，留下第一份战报。' +
          small('这里会记录最近 12 局远征。') +
          '</div>'
        : '') +
      P.journal
        .map(
          ([ch, h, p, s, t, k, lv, g, v, skin], i) =>
            '<div class="box entry"><div class="row">' +
            heroArt(h, '2.75rem', skin) +
            '<div class="grow">' +
            chapters[ch] +
            ' · ' +
            paceNames[p] +
            small(names[h] + ' Lv.' + lv + '　' + clock(t) + '　' + fmt(k) + ' 击败') +
            '</div>' +
            inkStars(s) +
            '</div><div class="row">' +
            price(g) +
            '<b>' +
            fmt(v) +
            ' 分</b>' +
            btn('shareScore ' + i, '分享', 'tab') +
            '</div></div>',
        )
        .join('') +
      mainBtn('transfer', '导入或导出进度'),
    'close',
    false,
  );
}
function trailView(n = P.trail) {
  const stars = chapterStarTotal(),
    enabled = stars >= 5 * n;
  dialog(
    'trail',
    '远征手记',
    tabs('records', ['最近战绩', '星级外观'], 1) +
      '<div class="aurora">' +
      trailPreview(n) +
      '<strong>' +
      trailNames[n] +
      '</strong><p>收集进度　★ ' +
      stars +
      ' / 30</p></div>' +
      grid(
        2,
        trailNames
          .slice(0, 4)
          .map((t, i) =>
            btn(
              'trail ' + i,
              skillArt([4, 9, 3, 5][i], '1.8rem') +
                ' ' +
                t +
                small(!i ? '初始外观' : '★ ' + 5 * i + ' 解锁'),
              'box ' + (i === n ? 'selected' : ''),
            ),
          ),
      ) +
      mainBtn(
        'equipTrail ' + n,
        enabled ? (n === activeTrail() ? '使用中' : '使用该外观') : '还差 ' + (5 * n - stars) + ' 颗星',
        !enabled || activeTrail() === n,
      ) +
      small('战斗外观适用于全部英雄，不改变属性。通关、无复活通关、至少两次进化通关可各得一星。') +
      (window.stellar?.enabled ? btn('shopCosmetics', '星晶外观', 'action main green') : ''),
    'close',
    false,
  );
}
async function shareScore(a) {
  if (!a) return;
  const [ch, h, p, s, t, k, lv, , score] = a;
  const message =
    '《像素远征》' +
    chapters[ch] +
    ' · ' +
    paceNames[p] +
    ' ' +
    (s ? '★'.repeat(s) : '') +
    '\n' +
    names[h] +
    ' Lv.' +
    lv +
    '，' +
    clock(t) +
    ' 击败 ' +
    fmt(k) +
    ' 只魔物，得到 ' +
    fmt(score) +
    ' 分。';
  const url = new URL('./', location.href).href;
  try {
    if (navigator.share) await navigator.share({ title: '像素远征', text: message, url });
    else {
      await navigator.clipboard.writeText(message + '\n' + url);
      toast('战绩和游戏链接已复制');
    }
  } catch (e) {
    if (e.name !== 'AbortError') toast('当前环境无法分享，可使用浏览器的分享菜单');
  }
}
let incoming = null;
function transferView() {
  incoming = null;
  dialog(
    'transfer',
    '存档迁移',
    '<div class="box">本机存档 · ' +
      names[P.hero] +
      ' Lv.' +
      P.levels[P.hero] +
      small('已通关 ' + P.cleared.length + ' 章　金币 ' + fmt(P.gold)) +
      '</div>' +
      mainBtn('exportSave', '下载本机存档') +
      '<input type="file" id="loadFile" accept=".json,application/json" hidden>' +
      btn('importSave', '从文件导入', 'action main green', !canSave) +
      small('换网址或设备时，在旧页面下载存档，再到新页面选择该文件。导入前会显示进度供你确认。') +
      small(
        '仅导入自己导出的文件。文件包含单机进度和未结算的战斗，不包含付费权益。请选择可信的保存位置。',
      ) +
      (canSave ? '' : small('当前浏览器禁止保存，请先导出并妥善保管进度。')),
    'close',
    false,
  );
  $('loadFile').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 3 * 1024 * 1024) throw Error();
      const packet = JSON.parse(await file.text());
      if (panel !== 'transfer' || !checkCurrent()) return;
      if (packet.game !== 'pixel-expedition' || packet.format !== 1) throw Error();
      const checked = readSave(JSON.stringify(packet.save));
      if (!checked || checked.lostRun || checked.p.items.length !== packet.save.items.length)
        throw Error();
      incoming = checked.p;
      confirmView(
        '确认替换进度',
        '新存档为 ' +
          names[incoming.hero] +
          ' Lv.' +
          incoming.levels[incoming.hero] +
          '，已通关 ' +
          incoming.cleared.length +
          ' 章，持有 ' +
          fmt(incoming.gold) +
          ' 金币。' +
          (incoming.run ? '含一局进行中的战斗。' : '') +
          '导入会替换本机单机进度。建议先下载当前存档。',
        'importYes',
        '替换进度',
        'transfer',
      );
    } catch {
      toast('文件无效、损坏或过大，未修改进度');
    } finally {
      e.target.value = '';
    }
  });
}
function downloadSave() {
  const blob = new Blob([JSON.stringify({ game: 'pixel-expedition', format: 1, save: P })], {
    type: 'application/json',
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'pixel-expedition-' + Date.now() + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function installSave() {
  if (!incoming || panel !== 'confirm' || !checkCurrent() || !canSave) return;
  const old = P;
  P = incoming;
  incoming = null;
  logTime();
  if (!save()) {
    P = old;
    toast('未能写入存档，原进度已保留');
    return;
  }
  hidePanel();
  home();
  toast('存档已导入');
}
