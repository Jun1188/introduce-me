'use strict';
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let motionOff = reduced.matches;
const motion = document.querySelector('#motion');

function applyMotion() {
  document.documentElement.classList.toggle('motion-off', motionOff);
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

/* Hero Activity-in-Motion pixel matrix (116 real GitHub active days across 2025-2026) */
const STORY_STAGES = [
  { label: '시작 전', days: 0, contribs: 0, caption: '슬라이더를 움직이거나 재생 버튼을 눌러 시기별 개발 기록을 살펴보세요.' },
  { label: '2025.08–12', days: 6, contribs: 11, tier: 'base', caption: '2025년 하반기 · 6일 활동 · 기여 11회 — Unidev 합류와 초기 공개 기록.' },
  { label: '2026.01–06', days: 40, contribs: 69, tier: 'base', caption: '2026년 상반기 누적 · 40일 활동 · 기여 69회 — 전공 멘토링과 CS·자료구조 학습.' },
  { label: '2026.07–09', days: 74, contribs: 202, tier: 'base', caption: '2026년 여름 누적 · 74일 활동 · 기여 202회 — CoreDawn 개발·UNICON 시연·ID_con 운영.' },
  { label: '2026.10–11', days: 112, contribs: 634, tier: 'peak', caption: '2026년 10–11월 누적 · 112일 활동 · 기여 634회 — AI 해커톤·OpenGL 실습·AI Hub Lite.' },
  { label: '전체 기록 (2025–2026.12)', days: 116, contribs: 723, tier: 'peak', caption: '2025–2026년 전체 활동 116일 · 기여 723회 (집계 기준 2026-12-04).' },
];

const storyPixels = document.getElementById('story-pixels');
const storyRange = document.getElementById('story-range');
const storyPlay = document.getElementById('story-play');
const storyDate = document.getElementById('story-date');
const storyCaption = document.getElementById('story-caption');
const storyDayCount = document.getElementById('story-day-count');
const storyContribCount = document.getElementById('story-contrib-count');
let storyTimer = null;
let lastStoryDays = 116;

function buildStoryPixels() {
  if (!storyPixels) return;
  const frag = document.createDocumentFragment();
  for (let i = 0; i < 116; i += 1) {
    const dot = document.createElement('span');
    dot.className = 'pixel-dot is-active';
    dot.dataset.tier = i >= 74 ? 'peak' : 'base';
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
  if (storyRange) storyRange.value = String(idx);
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

if (storyPixels) {
  buildStoryPixels();
  renderStoryStage(5, false);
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
      let step = Number(storyRange?.value ?? 5);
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

  const year2026Details = [...document.querySelectorAll('.activity-years details')]
    .find((d) => d.querySelector('summary')?.textContent?.includes('2026년'));
  const monthMap = new Map();
  let totalContribs = 0;
  let totalDays = 0;

  if (year2026Details) {
    for (const li of year2026Details.querySelectorAll('.year-months li')) {
      const mMatch = /(\d+)월/.exec(li.textContent || '');
      const cMatch = /(\d[\d,]*)회/.exec(li.textContent || '');
      const dMatch = /(\d+)일/.exec(li.textContent || '');
      if (mMatch && cMatch) {
        const m = Number(mMatch[1]);
        const count = Number(cMatch[1].replace(/,/g, ''));
        const days = dMatch ? Number(dMatch[1]) : 0;
        monthMap.set(m, { count, days });
        totalContribs += count;
        totalDays += days;
      }
    }
  }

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
      bar.dataset.count = String(entry.count);
      bar.dataset.days = String(entry.days);
      bar.disabled = entry.count === 0;
    });
  }

  const defaultText = totalContribs > 0
    ? `2026년 총 ${totalContribs.toLocaleString()}회 기여 · 활동 ${totalDays}일 · 월 막대를 눌러 수치를 확인하세요.`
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
  if (clearBtn) clearBtn.addEventListener('click', () => selectMonth(selectedMonth));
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

/* Scene observer + scroll reveal + vertical chapter label */
const SCENE_LABELS = {
  home: '00 / OVERVIEW',
  work: '01 / PROJECTS',
  knowledge: '02 / FOUNDATIONS',
  creating: '03 / COMMUNICATION',
  community: '04 / COMMUNITY',
  record: '05 / RECORD',
  activity: '06 / CODE ACTIVITY',
  contact: '07 / CONNECTION',
};
const worldChapter = document.getElementById('world-chapter');
const worldProgress = document.getElementById('world-progress');
const scrollWorld = document.getElementById('scroll-world');

if ('IntersectionObserver' in window) {
  const reveals = document.querySelectorAll(
    '.project, .knowledge-card, .creator-grid article, .impact article, .timeline article, .contribution-highlights article, .activity-month'
  );
  reveals.forEach((x) => x.classList.add('reveal'));
  document.documentElement.classList.add('js');
  const ob = new IntersectionObserver(
    (es) => es.forEach((e) => {
      if (e.isIntersecting) {
        e.target.classList.add('seen');
        ob.unobserve(e.target);
      }
    }),
    { threshold: 0.08 }
  );
  reveals.forEach((x) => ob.observe(x));

  const scenes = new IntersectionObserver(
    (es) => es.forEach((e) => {
      if (e.isIntersecting) {
        document.body.dataset.scene = e.target.id;
        if (worldChapter && SCENE_LABELS[e.target.id]) {
          worldChapter.textContent = SCENE_LABELS[e.target.id];
        }
      }
    }),
    { rootMargin: '-25% 0px -45% 0px', threshold: 0 }
  );
  document.querySelectorAll('main > section').forEach((x) => scenes.observe(x));
}

/* Progress + Scroll-Velocity driven background alpha blending (non-sinusoidal, damped) */
let rafId = null;
let lastY = Math.max(0, window.scrollY || 0);
let lastTs = performance.now();
let smoothVel = 0;
let scrollDir = 1;

function clamp(n, lo, hi) {
  return Math.max(lo, Math.min(hi, n));
}

function renderBackdrop(now) {
  rafId = null;
  const y = Math.max(0, window.scrollY || 0);
  const max = document.documentElement.scrollHeight - innerHeight;
  const ratio = max > 0 ? clamp(y / max, 0, 1) : 0;

  const bar = document.querySelector('.scroll-progress');
  if (bar) bar.style.width = `${ratio * 100}%`;
  if (scrollWorld) scrollWorld.style.setProperty('--read-progress', String(ratio));
  if (worldProgress) worldProgress.style.transform = `scaleY(${ratio})`;

  if (!scrollWorld || motionOff || document.hidden) {
    smoothVel = 0;
    lastY = y;
    lastTs = now;
    return;
  }

  const dt = Math.max(8, now - lastTs);
  const dy = y - lastY;
  if (Math.abs(dy) > 0.5) {
    scrollDir = dy >= 0 ? 1 : -1;
    const pxPerSec = (Math.abs(dy) / dt) * 1000;
    const targetVel = clamp(pxPerSec / 2400, 0, 1);
    smoothVel += (targetVel - smoothVel) * 0.28;
  } else {
    smoothVel *= 0.86;
    if (smoothVel < 0.004) smoothVel = 0;
  }
  lastY = y;
  lastTs = now;

  const progressCurve = Math.pow(ratio, 0.85);
  const bgMix = clamp(0.08 + 0.34 * progressCurve + 0.24 * smoothVel, 0.08, 0.66);
  const velAlpha = clamp(0.04 * ratio + 0.36 * smoothVel, 0, 0.42);
  const horizon = 76 - 48 * ratio - 5 * smoothVel;
  const lightX = clamp(74 - 44 * ratio + 6 * smoothVel * scrollDir, 12, 88);
  const lightY = clamp(18 + 54 * ratio, 14, 84);

  scrollWorld.style.setProperty('--scroll-vel', smoothVel.toFixed(3));
  scrollWorld.style.setProperty('--bg-mix', bgMix.toFixed(3));
  scrollWorld.style.setProperty('--bg-vel-alpha', velAlpha.toFixed(3));
  scrollWorld.style.setProperty('--bg-horizon', `${horizon.toFixed(2)}%`);
  scrollWorld.style.setProperty('--bg-light-x', `${lightX.toFixed(2)}%`);
  scrollWorld.style.setProperty('--bg-light-y', `${lightY.toFixed(2)}%`);

  if (smoothVel > 0) {
    rafId = requestAnimationFrame(renderBackdrop);
  }
}

function updateProgress() {
  if (rafId === null) {
    rafId = requestAnimationFrame(renderBackdrop);
  }
}

addEventListener('scroll', updateProgress, { passive: true });
addEventListener('resize', updateProgress, { passive: true });
document.addEventListener('visibilitychange', () => {
  if (document.hidden && rafId !== null) {
    cancelAnimationFrame(rafId);
    rafId = null;
    smoothVel = 0;
  } else {
    updateProgress();
  }
});
updateProgress();

const printBtn = document.querySelector('#print');
if (printBtn) printBtn.addEventListener('click', () => window.print());

/* Direct chapter links reveal their content; ordinary page entry stays collapsed. */
function revealLinkedChapter() {
  let hash = location.hash.slice(1);
  try { hash = decodeURIComponent(hash); } catch {}
  let target = hash ? document.getElementById(hash) : null;
  if (!target && new URLSearchParams(location.search).has('category')) target = document.getElementById('work');
  const disclosure = target?.matches('details.chapter-details')
    ? target
    : target?.querySelector('details.chapter-details');
  if (disclosure) disclosure.open = true;
}
revealLinkedChapter();
addEventListener('hashchange', revealLinkedChapter);

document.querySelectorAll('a[href^="#"]').forEach((a) => a.addEventListener('click', () => {
  const target = document.getElementById(a.getAttribute('href').slice(1));
  const detail = target?.querySelector('details.chapter-details');
  if (detail) detail.open = true;
}));

document.querySelectorAll('.chapter-details').forEach((d) => d.addEventListener('toggle', () => {
  const summaryEl = d.querySelector(':scope > summary');
  if (summaryEl) summaryEl.textContent = d.open ? '세부사항 접기' : '세부사항 보기';
  updateProgress();
}));

let printDisclosureState = [];
addEventListener('beforeprint', () => {
  printDisclosureState = [...document.querySelectorAll('.chapter-details')].map((d) => [d, d.open]);
  printDisclosureState.forEach(([d]) => { d.open = true; });
});
addEventListener('afterprint', () => {
  printDisclosureState.forEach(([d, open]) => { d.open = open; });
});
