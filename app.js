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
  window.dispatchEvent(new CustomEvent('portfolio-motion-change', { detail: { enabled: !motionOff } }));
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

// Optional entrance summary counters (if present in markup).
const total = document.getElementById('total-contributions');
const period = document.getElementById('contribution-period');
const spark = document.querySelector('.spark');
if (finalStage && total && period && spark) {
  const series = activityMonths;
  const peak = Math.max(1, ...series.map(row => row.count));
  total.textContent = STORY_STAGES[finalStage].contribs.toLocaleString('ko-KR') + '회';
  period.textContent = series[0].year + '년부터 · ' + STORY_STAGES[finalStage].days + '일 활동';
  for (const {count} of series) {
    const bar = document.createElement('i');
    bar.style.height = (count ? Math.max(5,100 * count / peak) : 0) + '%';
    spark.append(bar);
  }
  total.closest('a').hidden = false;
}
const members = document.querySelector('.member-stars');
if (members) {
  for (let i = 0; i < 50; i++) members.append(document.createElement('i'));
}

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
  if (location.protocol !== 'file:') history.replaceState(null, '', url);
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
  if (a.closest('#disciplines')) return;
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

// Stars and routes live in one continuous celestial canvas.
const sky = document.querySelector('.sky');
const field = document.querySelector('.sky-field');
const back = document.querySelector('.to-map');
back.hidden = false;
const chapters = [...document.querySelectorAll('.disciplines a')].map(link => ({
  link, panel: document.querySelector(link.hash + ' .chapter-details')
}));
let frame = 0;
function followReading() {
  frame = 0;
  const focused = document.body.classList.contains('is-focused');
  const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
  const line = innerHeight * .4;
  const edge = sky.getBoundingClientRect().bottom;
  const belowMap = !focused && edge < line;
  const progress = Math.min(1, Math.max(0, scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)));
  const t = motionOff ? .4 : progress * progress * (3 - 2 * progress);
  field.style.setProperty('--mix', (.32 + .58 * t).toFixed(3));
  field.style.setProperty('--iris', (.42 + .36 * t).toFixed(3));
  field.style.setProperty('--shade', motionOff ? '.84' : String(focused ? .78 : .26 + .58 * Math.max(0, Math.min(1, 1 - edge / innerHeight))));
  if (!focused && edge < innerHeight * .35) back.classList.add('available');
  if (focused || edge > innerHeight * .5) back.classList.remove('available');
  if (focused) return;
  const rects = chapters.map(({panel}) => panel.getBoundingClientRect());
  let current = rects.findIndex(rect => rect.bottom > line);
  if (current === -1 || atEnd) current = rects.length - 1;
  chapters.forEach(({link,panel}, i) => {
    const active = belowMap && i === current;
    panel.classList.toggle('current', active);
    if (active) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
    const ratio = atEnd ? 1 : Math.min(1, Math.max(0, (line - rects[i].top) / Math.max(1, rects[i].height)));
    panel.style.setProperty('--read', ratio * 100 + '%');
  });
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
motion?.addEventListener('click', syncPosition);
reduced.addEventListener('change', syncPosition);
followReading();

/* Unified Morphing Big Dipper Constellation & Seamless In-Place Chapter Stage */
(function mountUnifiedConstellation() {
  const nav = document.getElementById('disciplines');
  const routeSvg = document.getElementById('disciplines-route');
  const caption = document.getElementById('disciplines-caption');
  const focusStage = document.getElementById('focus-stage');
  const focusEyebrow = document.getElementById('focus-eyebrow');
  const focusTitle = document.getElementById('focus-title');
  const focusSub = document.getElementById('focus-sub');
  const focusBody = document.getElementById('focus-body');
  const focusPrev = document.getElementById('focus-prev');
  const focusNext = document.getElementById('focus-next');
  const focusReset = document.getElementById('focus-reset');
  const focusDock = document.getElementById('focus-tino-dock');
  const brandHome = document.getElementById('brand-home');
  if (!nav || !routeSvg || !focusStage || chapters.length < 2) return;

  const svgEl = tag => document.createElementNS('http://www.w3.org/2000/svg', tag);
  const defaultCaption = caption?.textContent || '';
  const EDGES = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [3, 6]];
  const COMPANION_STARS = [[18, 22], [35, 72], [49, 24], [71, 46], [92, 54], [7, 36]];
  const CONCEPTS = {
    work:      { eyebrow: '01 / PROJECTS', title: '게임 4개 · 개발 도구 2개', subtitle: 'CoreDawn, 모두의 카페, 윷토체스, Chaos Tank Arena, Shared Context, AI-All-In-One Hub', pose: 'jump' },
    knowledge: { eyebrow: '02 / FOUNDATIONS', title: '게임 개발 기초', subtitle: 'CS·메모리 모델, 자료구조·알고리즘, OpenGL 실시간 렌더링 파이프라인', pose: 'think' },
    creating:  { eyebrow: '03 / MENTORING', title: '멘토링 · 콘텐츠', subtitle: '학과 C++·수학 멘토링과 AI 개발 도구 활용 정리', pose: 'wave' },
    community: { eyebrow: '04 / IDIOTS CLUB', title: 'IDIOTS 동아리', subtitle: '2024년 20명 창립에서 50여 명(Discord 80여 명)으로 성장한 게임개발 소모임', pose: 'jump' },
    record:    { eyebrow: '05 / TIMELINE', title: '활동 이력', subtitle: '2024년부터 이어진 학력·개발·현장 운영 기록', pose: 'idle' },
    activity:  { eyebrow: '06 / GITHUB', title: 'GitHub 활동', subtitle: '공개 기여 시간순 재생, 2026 월별 그래프 및 주요 작업', pose: 'think' },
    contact:   { eyebrow: '07 / LINKS', title: '외부 링크', subtitle: 'GitHub 프로필, IDIOTS 홈페이지 및 기록 기준', pose: 'wave' }
  };

  let edgeNodes = [];
  let dustNodes = [];
  let drawnOnce = false;
  let hoverIdx = -1;
  let activeIdx = -1;
  let activeMount = null;
  let morphRaf = null;

  function buildChart() {
    routeSvg.replaceChildren();
    dustNodes = COMPANION_STARS.map(([px, py]) => {
      const dot = svgEl('circle');
      dot.setAttribute('class', 'chart-dust');
      dot.setAttribute('r', '1.1');
      dot.dataset.px = String(px);
      dot.dataset.py = String(py);
      routeSvg.append(dot);
      return dot;
    });
    edgeNodes = EDGES.map(([a, b], idx) => {
      const glow = svgEl('line');
      glow.setAttribute('class', 'chart-glow' + (a === 3 && b === 6 ? ' is-bridge' : '') + (drawnOnce ? ' is-drawn' : ''));
      const line = svgEl('line');
      line.setAttribute('class', 'chart-edge' + (a === 3 && b === 6 ? ' is-bridge' : '') + (drawnOnce ? ' is-drawn' : ''));
      line.setAttribute('pathLength', '1');
      line.style.setProperty('--edge-delay', `${idx * 65}ms`);
      const pulse = svgEl('line');
      pulse.setAttribute('class', 'chart-pulse');
      pulse.setAttribute('pathLength', '1');
      routeSvg.append(glow, line, pulse);
      return { glow, line, pulse, a, b };
    });
    updateEdgePositions();
    if (!drawnOnce) {
      drawnOnce = true;
      requestAnimationFrame(() => {
        edgeNodes.forEach(({ glow, line }) => { glow.classList.add('is-drawn'); line.classList.add('is-drawn'); });
      });
    }
  }

  function updateEdgePositions() {
    const box = nav.getBoundingClientRect();
    if (box.width < 10 || box.height < 10) return;
    routeSvg.setAttribute('viewBox', `0 0 ${box.width.toFixed(1)} ${box.height.toFixed(1)}`);
    const pts = chapters.map(({ link }) => {
      const s = link.querySelector('.star') || link;
      const r = s.getBoundingClientRect();
      return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
    });
    for (const dot of dustNodes) {
      dot.setAttribute('cx', ((box.width * Number(dot.dataset.px)) / 100).toFixed(1));
      dot.setAttribute('cy', ((box.height * Number(dot.dataset.py)) / 100).toFixed(1));
    }
    const compact = document.body.classList.contains('is-focused');
    for (const { glow, line, pulse, a, b } of edgeNodes) {
      const p1 = pts[a], p2 = pts[b];
      const coords = [p1[0].toFixed(1), p1[1].toFixed(1), p2[0].toFixed(1), p2[1].toFixed(1)];
      for (const el of [glow, line, pulse]) {
        el.setAttribute('x1', coords[0]); el.setAttribute('y1', coords[1]);
        el.setAttribute('x2', coords[2]); el.setAttribute('y2', coords[3]);
      }
      if (a === 3 && b === 6) {
        glow.style.display = compact ? 'none' : '';
        line.style.display = compact ? 'none' : '';
        pulse.style.display = compact ? 'none' : '';
      }
    }
  }

  function trackMorph(durationMs = 580) {
    if (morphRaf !== null) cancelAnimationFrame(morphRaf);
    if (motionOff) { updateEdgePositions(); return; }
    const start = performance.now();
    const tick = now => {
      updateEdgePositions();
      if (now - start < durationMs) morphRaf = requestAnimationFrame(tick);
      else morphRaf = null;
    };
    morphRaf = requestAnimationFrame(tick);
  }

  function refreshStarStates(firePulseFor = -1) {
    const focusTarget = hoverIdx >= 0 ? hoverIdx : activeIdx;
    const hasFocus = focusTarget >= 0;
    nav.classList.toggle('has-focus', hasFocus);
    const neighbors = new Set();
    if (hasFocus) {
      neighbors.add(focusTarget);
      for (const { a, b } of edgeNodes) {
        if (document.body.classList.contains('is-focused') && a === 3 && b === 6) continue;
        if (a === focusTarget) neighbors.add(b);
        if (b === focusTarget) neighbors.add(a);
      }
    }
    chapters.forEach(({ link }, i) => {
      link.classList.toggle('is-active', i === focusTarget);
      link.classList.toggle('is-selected', i === activeIdx);
      link.classList.toggle('is-neighbor', hasFocus && i !== focusTarget && neighbors.has(i));
      if (i === activeIdx) link.setAttribute('aria-current', 'page');
      else if (document.body.classList.contains('is-focused')) link.removeAttribute('aria-current');
    });
    edgeNodes.forEach(({ glow, line, pulse, a, b }) => {
      const lit = hasFocus && (a === focusTarget || b === focusTarget);
      glow.classList.toggle('is-lit', lit);
      line.classList.toggle('is-lit', lit);
      if (lit && firePulseFor === focusTarget && !motionOff) {
        pulse.classList.remove('is-firing');
        void pulse.getBoundingClientRect();
        pulse.classList.add('is-firing');
      } else if (!lit) {
        pulse.classList.remove('is-firing');
      }
    });
    if (caption) {
      caption.textContent = hasFocus ? (chapters[focusTarget].link.dataset.summary || defaultCaption) : defaultCaption;
      caption.classList.toggle('is-active', hasFocus);
    }
  }

  const fxCanvas = document.getElementById('celestial-fx');
  const fxCtx = fxCanvas?.getContext?.('2d') || null;
  let fxParticles = [];
  let fxRings = [];
  let fxRaf = null;
  const flareGoldImg = new Image();
  flareGoldImg.src = 'assets/star-flare-gold.png';

  function syncFxCanvas() {
    if (!fxCanvas || !fxCtx) return;
    const box = nav.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(box.width * dpr));
    const h = Math.max(1, Math.round(box.height * dpr));
    if (fxCanvas.width !== w || fxCanvas.height !== h) {
      fxCanvas.width = w;
      fxCanvas.height = h;
    }
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function stepFx(now) {
    fxRaf = null;
    if (!fxCtx || motionOff || document.hidden) {
      fxParticles = [];
      fxRings = [];
      if (fxCtx && fxCanvas) fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
      return;
    }
    syncFxCanvas();
    const box = nav.getBoundingClientRect();
    fxCtx.clearRect(0, 0, box.width, box.height);
    fxCtx.save();
    fxCtx.globalCompositeOperation = 'lighter';

    fxRings = fxRings.filter(r => now - r.t0 < r.dur);
    for (const r of fxRings) {
      const p = Math.min(1, (now - r.t0) / r.dur);
      const ease = 1 - Math.pow(1 - p, 3);
      const alpha = (1 - p) * (1 - p);

      // Soft optical star-flare bloom PNG
      if (flareGoldImg.complete && flareGoldImg.naturalWidth > 0) {
        const s = 44 + ease * 88;
        fxCtx.globalAlpha = Math.min(1, alpha * 1.15);
        fxCtx.drawImage(flareGoldImg, r.x - s / 2, r.y - s / 2, s, s);
      }

      // Expanding delicate celestial ring
      fxCtx.globalAlpha = alpha * 0.72;
      fxCtx.strokeStyle = '#ffe5ad';
      fxCtx.lineWidth = 1.25 * (1 - p * 0.5);
      fxCtx.beginPath();
      fxCtx.arc(r.x, r.y, 12 + ease * 58, 0, Math.PI * 2);
      fxCtx.stroke();

      // Rotating 45deg keystone diamond
      const d = 10 + ease * 32;
      fxCtx.save();
      fxCtx.translate(r.x, r.y);
      fxCtx.rotate(ease * Math.PI * 0.25);
      fxCtx.globalAlpha = alpha * 0.85;
      fxCtx.strokeStyle = '#fff5d6';
      fxCtx.lineWidth = 1.15;
      fxCtx.strokeRect(-d / 2, -d / 2, d, d);
      fxCtx.restore();
    }

    fxParticles = fxParticles.filter(pt => now - pt.t0 < pt.dur);
    for (const pt of fxParticles) {
      const p = Math.min(1, (now - pt.t0) / pt.dur);
      const ease = 1 - Math.pow(1 - p, 2.4);
      const x = pt.x + pt.vx * ease;
      const y = pt.y + pt.vy * ease;
      const alpha = (1 - p) * pt.a;
      fxCtx.globalAlpha = alpha;
      fxCtx.fillStyle = pt.color;
      fxCtx.beginPath();
      fxCtx.arc(x, y, pt.r * (1 - p * 0.55), 0, Math.PI * 2);
      fxCtx.fill();
    }
    fxCtx.restore();

    if (fxRings.length || fxParticles.length) {
      fxRaf = requestAnimationFrame(stepFx);
    }
  }

  function spawnStarRipple(link) {
    if (motionOff) return;
    const star = link?.querySelector('.star') || link;
    if (!star) return;
    const navBox = nav.getBoundingClientRect();
    const r = star.getBoundingClientRect();
    const cx = r.left + r.width / 2 - navBox.left;
    const cy = r.top + r.height / 2 - navBox.top;

    if (fxCtx) {
      const now = performance.now();
      fxRings.push({ x: cx, y: cy, t0: now, dur: 620 });
      const palette = ['#fff8e0', '#ffda99', '#a9cfff', '#dceeff'];
      for (let i = 0; i < 18; i++) {
        const ang = (Math.PI * 2 * i) / 18 + (Math.random() - 0.5) * 0.25;
        const dist = 28 + Math.random() * 64;
        fxParticles.push({
          x: cx, y: cy,
          vx: Math.cos(ang) * dist,
          vy: Math.sin(ang) * dist,
          r: 1.1 + Math.random() * 1.6,
          a: 0.65 + Math.random() * 0.35,
          color: palette[i % palette.length],
          t0: now,
          dur: 480 + Math.random() * 240
        });
      }
      if (fxRaf === null) fxRaf = requestAnimationFrame(stepFx);
    }
  }

  function restoreMountedBody() {
    if (!activeMount) return;
    const { body, placeholder } = activeMount;
    if (placeholder.parentNode) placeholder.parentNode.replaceChild(body, placeholder);
    activeMount = null;
  }

  function enterChapter(idx, triggerLink) {
    if (idx < 0 || idx >= chapters.length) return;
    const { link, panel } = chapters[idx];
    const id = link.hash.slice(1);
    const body = panel?.querySelector('.chapter-body') || (activeMount?.id === id ? activeMount.body : null);
    if (!body) return;

    const wasFocused = document.body.classList.contains('is-focused');
    spawnStarRipple(triggerLink || link);

    if (activeMount?.id !== id) {
      restoreMountedBody();
      const placeholder = document.createComment('focus-mount:' + id);
      body.parentNode.insertBefore(placeholder, body);
      focusBody.replaceChildren(body);
      activeMount = { id, body, placeholder, panel };
    }

    activeIdx = idx;
    const cfg = CONCEPTS[id] || { eyebrow: id.toUpperCase(), title: id, subtitle: '', pose: 'wave' };
    focusEyebrow.textContent = cfg.eyebrow;
    focusTitle.textContent = cfg.title;
    focusSub.textContent = cfg.subtitle;
    focusStage.dataset.concept = id;
    focusBody.dataset.concept = id;
    if (focusDock) {
      focusDock.dataset.tinoChapter = id;
      focusDock.dataset.tinoPose = cfg.pose;
    }

    document.body.classList.add('is-focused');
    focusStage.hidden = false;
    focusStage.classList.remove('is-revealing');
    void focusStage.offsetWidth;
    focusStage.classList.add('is-revealing');

    refreshStarStates(idx);
    trackMorph(wasFocused ? 240 : 600);
    if (window.scrollY > 120) window.scrollTo({ top: 0, behavior: motionOff ? 'instant' : 'smooth' });
    syncPosition();
    window.dispatchEvent(new CustomEvent('portfolio-focus-change', { detail: { focused: true, id } }));
  }

  function exitFocus() {
    if (!document.body.classList.contains('is-focused')) return;
    restoreMountedBody();
    activeIdx = -1;
    hoverIdx = -1;
    focusStage.hidden = true;
    document.body.classList.remove('is-focused');
    refreshStarStates(-1);
    trackMorph(600);
    syncPosition();
    window.dispatchEvent(new CustomEvent('portfolio-focus-change', { detail: { focused: false, id: null } }));
  }

  nav.addEventListener('pointerover', e => {
    const link = e.target.closest('.disciplines a[href^="#"]');
    if (!link) return;
    const idx = chapters.findIndex(c => c.link === link);
    if (idx !== hoverIdx) { hoverIdx = idx; refreshStarStates(idx); }
  });
  nav.addEventListener('focusin', e => {
    const link = e.target.closest('.disciplines a[href^="#"]');
    if (!link) return;
    const idx = chapters.findIndex(c => c.link === link);
    if (idx !== hoverIdx) { hoverIdx = idx; refreshStarStates(idx); }
  });
  nav.addEventListener('pointerleave', () => { hoverIdx = -1; refreshStarStates(-1); });
  nav.addEventListener('focusout', e => { if (!nav.contains(e.relatedTarget)) { hoverIdx = -1; refreshStarStates(-1); } });

  nav.addEventListener('click', e => {
    const link = e.target.closest('.disciplines a[href^="#"]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    const idx = chapters.findIndex(c => c.link === link);
    if (idx === activeIdx) exitFocus();
    else enterChapter(idx, link);
  });

  focusPrev?.addEventListener('click', () => {
    const prev = (activeIdx - 1 + chapters.length) % chapters.length;
    enterChapter(prev, chapters[prev].link);
  });
  focusNext?.addEventListener('click', () => {
    const next = (activeIdx + 1) % chapters.length;
    enterChapter(next, chapters[next].link);
  });
  focusReset?.addEventListener('click', exitFocus);
  brandHome?.addEventListener('click', e => {
    if (document.body.classList.contains('is-focused')) { e.preventDefault(); exitFocus(); }
  });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && document.body.classList.contains('is-focused')) {
      e.preventDefault();
      exitFocus();
    }
  });
  window.openPortfolioStar = (id) => {
    const idx = chapters.findIndex(c => c.link.hash.slice(1) === id);
    if (idx >= 0) enterChapter(idx, chapters[idx].link);
  };

  buildChart();
  addEventListener('resize', updateEdgePositions, { passive: true });
  document.fonts?.ready.then(updateEdgePositions);
  if ('ResizeObserver' in window) new ResizeObserver(updateEdgePositions).observe(nav);
})();
