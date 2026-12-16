'use strict';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let motionOff = reduced.matches;
const motion = document.querySelector('#motion');

function applyMotion() {
  document.documentElement.classList.toggle('motion-off', motionOff);
  document.documentElement.classList.toggle('motion-on', !motionOff);
  document.body.classList.toggle('motion-off', motionOff);
  if (motion) {
    motion.setAttribute('aria-pressed', String(motionOff));
    motion.textContent = motionOff ? '모션 켜기' : '모션 끄기';
  }
}
applyMotion();
if (motion) {
  motion.addEventListener('click', () => {
    motionOff = !motionOff;
    applyMotion();
    if (motionOff) stopStoryPlayback();
  });
}
reduced.addEventListener('change', (e) => {
  motionOff = e.matches;
  applyMotion();
  if (motionOff) stopStoryPlayback();
});

/* Community growth 80-dot field */
const dotField = document.querySelector('.dot-field');
if (dotField && !dotField.children.length) {
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 80; i += 1) frag.append(document.createElement('i'));
  dotField.append(frag);
}

// Read the same server-rendered monthly data for both activity views.
const activityMonths = [];
for (const year of document.querySelectorAll('.activity-years details')) {
  const yearNumber = Number(year.querySelector('summary').textContent.match(/\d{4}/)?.[0]);
  if (!yearNumber) continue;
  for (const row of year.querySelectorAll('.year-months li')) {
    const values = row.textContent.replaceAll(',', '').match(/\d+/g);
    if (values?.length !== 3) continue;
    const [month, count, days] = values.map(Number);
    activityMonths.push({ year:yearNumber, month, count, days });
  }
}
activityMonths.sort((a,b) => a.year - b.year || a.month - b.month);
const STORY_STAGES = [{label:'시작 전',days:0,contribs:0,caption:'누적 기여'}];
for (const {year,month,count,days} of activityMonths) {
  const last = STORY_STAGES.at(-1);
  const total = last.contribs + count;
  const active = last.days + days;
  STORY_STAGES.push({label:year+'년 '+month+'월', days:active, contribs:total,
    caption:'이달 '+days+'일 · '+count.toLocaleString()+'회 기여'});
}
const finalStage = STORY_STAGES.length - 1;
const recentStart = STORY_STAGES[Math.max(0, finalStage - 3)].days;

const storyPixels = document.getElementById('story-pixels');
const storyRange = document.getElementById('story-range');
const storyPlay = document.getElementById('story-play');
const storyDate = document.getElementById('story-date');
const storyCaption = document.getElementById('story-caption');
const storyDayCount = document.getElementById('story-day-count');
const storyContribCount = document.getElementById('story-contrib-count');
let storyTimer = null;
let lastStoryDays = STORY_STAGES[finalStage].days;

function buildStoryPixels() {
  if (!storyPixels) return;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < STORY_STAGES[finalStage].days; i += 1) {
    const dot = document.createElement('span');
    dot.className = 'pixel-dot is-active';
    dot.dataset.tier = i >= recentStart ? 'peak' : 'base';
    frag.append(dot);
  }
  storyPixels.replaceChildren(frag);
}

function renderStoryStage(stageIndex, animateNew = false) {
  const idx = Math.max(0, Math.min(STORY_STAGES.length - 1, Number(stageIndex) || 0));
  const stage = STORY_STAGES[idx];
  if (!storyPixels || !stage) return;
  const dots = storyPixels.children;
  for (let i = 0; i < dots.length; i += 1) {
    const active = i < stage.days;
    dots[i].classList.toggle('is-active', active);
    dots[i].classList.toggle('is-new', animateNew && !motionOff && active && i >= lastStoryDays);
  }
  lastStoryDays = stage.days;
  if (storyRange) {
    storyRange.value = String(idx);
    storyRange.setAttribute('aria-valuetext',stage.label);
  }
  if (storyDate) storyDate.textContent = stage.label;
  if (storyCaption) storyCaption.textContent = stage.caption;
  if (storyDayCount) storyDayCount.textContent = String(stage.days);
  if (storyContribCount) storyContribCount.textContent = stage.contribs.toLocaleString();
}

function stopStoryPlayback() {
  if (storyTimer !== null) {
    clearInterval(storyTimer);
    storyTimer = null;
  }
  if (storyPlay) storyPlay.textContent = '▶ 시간순 재생';
}

if (storyPixels && storyRange && finalStage) {
  document.getElementById('story-panel').hidden = false;
  storyRange.max = String(finalStage);
  buildStoryPixels();
  renderStoryStage(finalStage, false);
  if (storyRange) {
    storyRange.addEventListener('input', () => {
      stopStoryPlayback();
      renderStoryStage(Number(storyRange.value), true);
    });
  }
  if (storyPlay) {
    storyPlay.addEventListener('click', () => {
      if (storyTimer !== null) {
        stopStoryPlayback();
        return;
      }
      let step = Number(storyRange?.value ?? finalStage);
      if (step >= STORY_STAGES.length - 1) {
        step = 0;
        lastStoryDays = 0;
        renderStoryStage(0, false);
      }
      storyPlay.textContent = '❚❚ 일시정지';
      storyTimer = setInterval(() => {
        step += 1;
        renderStoryStage(step, true);
        if (step >= STORY_STAGES.length - 1) stopStoryPlayback();
      }, motionOff ? 350 : 850);
    });
  }
}

/* Chapter 06: 2026 Monthly Bar Chart synced with .activity-years DOM */
(function initActivityChart() {
  const chart = document.getElementById('month-chart');
  const summary = document.getElementById('chart-summary');
  const clearBtn = document.getElementById('clear-month');
  if (!chart || !summary) return;

  const months = activityMonths.filter(row => row.year === 2026);
  if (!months.length) return;
  document.getElementById('activity-chart-card').hidden = false;
  const monthMap = new Map(months.map(row => [row.month,row]));
  const totalContribs = months.reduce((sum,row) => sum + row.count,0);
  const totalDays = months.reduce((sum,row) => sum + row.days,0);

  const maxCount = Math.max(1, ...[...monthMap.values()].map((v) => v.count));
  const bars = [...chart.querySelectorAll('.chart-bar')];

  if (monthMap.size > 0) {
    bars.forEach((bar) => {
      const m = Number(bar.dataset.month);
      const entry = monthMap.get(m) || { count: 0, days: 0 };
      const pct = entry.count > 0 ? Math.max(2, Math.round((entry.count / maxCount) * 100)) : 0;
      const valEl = bar.querySelector('.value');
      const fillEl = bar.querySelector('.plot i');
      if (valEl) valEl.textContent = String(entry.count);
      if (fillEl) fillEl.style.setProperty('--height', `${pct}%`);
      bar.setAttribute('aria-label',m+'월 '+entry.count.toLocaleString()+'회 기여');
      bar.dataset.count = String(entry.count);
      bar.dataset.days = String(entry.days);
      bar.disabled = entry.count === 0;
    });
  }

  const defaultText = totalContribs > 0
    ? `2026년 ${totalContribs.toLocaleString()}회 · ${totalDays}일 (월 막대 클릭 시 상세)`
    : summary.textContent;
  summary.textContent = defaultText;

  let selectedMonth = null;
  function selectMonth(month) {
    selectedMonth = selectedMonth === month ? null : month;
    bars.forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.month) === selectedMonth)));
    if (clearBtn) clearBtn.disabled = selectedMonth === null;
    if (selectedMonth === null) {
      summary.textContent = defaultText;
      return;
    }
    const bar = bars.find((b) => Number(b.dataset.month) === selectedMonth);
    const count = Number(bar?.dataset.count ?? bar?.querySelector('.value')?.textContent ?? 0);
    const days = Number(bar?.dataset.days ?? 0);
    const share = totalContribs > 0 ? Math.round((count / totalContribs) * 100) : 0;
    summary.textContent = `2026년 ${selectedMonth}월: ${count.toLocaleString()}회 기여${days ? ` · 활동 ${days}일` : ''}${totalContribs > 0 ? ` (연간 ${share}%)` : ''}`;
  }

  bars.forEach((bar) => bar.addEventListener('click', () => selectMonth(Number(bar.dataset.month))));
  if (clearBtn) clearBtn.addEventListener('click', () => {
    bars.find(b => Number(b.dataset.month) === selectedMonth)?.focus({preventScroll:true});
    selectMonth(selectedMonth);
  });
})();

/* Project filters */
const projects = [...document.querySelectorAll('[data-kind]')];
function selectFilter(button) {
  document.querySelectorAll('[data-filter]').forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
  let visible = 0;
  projects.forEach((p) => {
    p.hidden = button.dataset.filter !== 'all' && p.dataset.kind !== button.dataset.filter;
    if (!p.hidden) visible += 1;
  });
  const filterStatus = document.querySelector('#filter-status');
  if (filterStatus) filterStatus.textContent = `프로젝트 ${visible}개 표시`;
  const url = new URL(location.href);
  if (button.dataset.filter === 'all') url.searchParams.delete('category');
  else url.searchParams.set('category', button.dataset.filter);
  history.replaceState(null, '', url);
}
document.querySelectorAll('[data-filter]').forEach((button) => button.addEventListener('click', () => selectFilter(button)));
const initialCategory = new URLSearchParams(location.search).get('category');
const initialButton = [...document.querySelectorAll('[data-filter]')].find((b) => b.dataset.filter === initialCategory);
if (initialButton) selectFilter(initialButton);

const printBtn = document.querySelector('#print');
if (printBtn) printBtn.addEventListener('click', () => window.print());

/* Direct chapter links reveal their content; ordinary page entry stays collapsed. */
function revealLinkedChapter() {
  let hash = location.hash.slice(1);
  try { hash = decodeURIComponent(hash); } catch {}
  let target = hash ? document.getElementById(hash) : null;
  if (!target && new URLSearchParams(location.search).has('category')) target = document.getElementById('work');
  const disclosure = target?.closest('section.section')?.querySelector('details.chapter-details');
  if (disclosure) disclosure.open = true;
}
revealLinkedChapter();
addEventListener('hashchange', revealLinkedChapter);

document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', () => {
  const target = document.getElementById(a.getAttribute('href').slice(1));
  const detail = target?.closest('section.section')?.querySelector('details.chapter-details');
  if (detail) detail.open = true;
}));

let printDisclosureState = [];
addEventListener('beforeprint', () => {
  printDisclosureState = [...document.querySelectorAll('.chapter-details')].map((d) => [d, d.open]);
  printDisclosureState.forEach(([d]) => { d.open = true; });
});
addEventListener('afterprint', () => {
  printDisclosureState.forEach(([d, open]) => { d.open = open; });
});

// Stars and routes are static HTML. Only the reading position depends on JS.
const sky = document.querySelector('.sky');
const field = document.querySelector('.sky-field');
const back = document.querySelector('.to-map');
back.hidden = false;
const chapters = [...document.querySelectorAll('.disciplines a')].map(link => ({
  link, panel: document.querySelector(link.hash + ' .chapter-details')
}));
// Join the last star to the first chapter in page coordinates, independent of scroll.
const route = document.querySelector('.return-line');
const last = chapters[chapters.length - 1].link.querySelector('.star');
const first = chapters[0].panel.querySelector('.node');
function connectMap() {
  const origin = sky.getBoundingClientRect();
  const a = last.getBoundingClientRect(), b = first.getBoundingClientRect();
  const x = a.left + a.width / 2 - origin.left, y = a.top + a.height / 2 - origin.top;
  const endX = b.left + b.width / 2 - origin.left, endY = b.top + b.height / 2 - origin.top;
  route.style.height = (endY + 1) + 'px';
  route.querySelector('path').setAttribute('d',
    'M' + x + ' ' + y + ' C' + x + ' ' + endY + ' ' + endX + ' ' + y + ' ' + endX + ' ' + endY);
}
connectMap();
addEventListener('resize', connectMap, {passive:true});
document.fonts?.ready.then(connectMap);
let frame = 0;
function followReading() {
  frame = 0;
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const line = innerHeight * .4;
  const rects = chapters.map(({panel}) => panel.getBoundingClientRect());
  const edge = sky.getBoundingClientRect().bottom;
  const belowMap = edge < line;
  if (edge < innerHeight * .35) back.classList.add('available');
  if (edge > innerHeight * .5) back.classList.remove('available');
  let current = rects.findIndex(rect => rect.bottom > line);
  if (current === -1 || atEnd) current = rects.length - 1;
  chapters.forEach(({link,panel}, i) => {
    const active = belowMap && i === current;
    panel.classList.toggle('current', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
    const ratio = atEnd ? 1 : Math.min(1, Math.max(0, (line - rects[i].top) / rects[i].height));
    panel.style.setProperty('--read', ratio * 100 + '%');
  });
  const selected = document.querySelector('.disciplines a:focus-visible') || document.querySelector('.disciplines a:hover');
  if (!motionOff && !belowMap && selected) {
    const prefix = matchMedia('(max-width:700px)').matches ? '--m' : '--';
    field.style.setProperty('--light-x', selected.style.getPropertyValue(prefix + 'x'));
    field.style.setProperty('--light-y', selected.style.getPropertyValue(prefix + 'y'));
  } else if (!motionOff && belowMap) {
    const axis = matchMedia('(max-width:700px)').matches ? '--mx' : '--x';
    field.style.setProperty('--light-x', chapters[current].link.style.getPropertyValue(axis));
    field.style.setProperty('--light-y', '42%');
  } else if (!belowMap || motionOff) {
    field.style.removeProperty('--light-x');
    field.style.removeProperty('--light-y');
  }
}
function syncPosition() {
  if (!frame) frame = requestAnimationFrame(followReading);
}
for (const event of ['scroll','resize','pageshow']) addEventListener(event, syncPosition, {passive:true});
for (const {panel} of chapters) panel.addEventListener('toggle', () => {
  if (!panel.open && panel.id === 'activity-details') stopStoryPlayback();
  syncPosition();
});
if ('ResizeObserver' in window) new ResizeObserver(syncPosition).observe(document.body);
for (const event of ['pointerover', 'pointerout', 'focusin', 'focusout']) {
  sky.addEventListener(event, syncPosition);
}
motion?.addEventListener('click', syncPosition);
reduced.addEventListener('change', syncPosition);
followReading();
