/* Portfolio Tino — ONE living grounded companion using authentic IDIOTS scroll-tino
   sprites (384% 256%), breathing, drag & gravity, rail walk, idle tip bubble, and
   anchored speech dialog. Lives on the sky horizon in Overview and hops seamlessly
   to the opened chapter header shelf in Focused Mode (zero cloned chapter Tinos). */
(function (root) {
  'use strict';
  const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
  const finite = (n, fallback = 0) => Number.isFinite(n) ? n : fallback;
  const FRAME_SELECTOR = '#home, #focus-stage, #work, #knowledge, #creating, #community, #record, #activity, #contact, .foot-inner';
  const DRAG_THRESHOLD = 6, WALK_SPEED = 14, WALK_DURATION = 1600, IDLE_DELAY = 7000;
  const GRAVITY = 1800, IDLE_TIP_DELAY = 2200;

  const CHAPTER_META = {
    home: {
      pose: 'wave',
      intro: '안녕! 변준영의 포트폴리오를 안내하는 티노야. 별자리에서 별을 눌러 챕터를 펼치거나, 나를 끌어다 아래에 내려놓을 수 있어!'
    },
    work: {
      pose: 'jump',
      intro: '게임 4개(CoreDawn · 모두의 카페 · 윷토체스 · Chaos Tank Arena)와 개발 도구 2개(Shared Context · AI-All-In-One Hub)를 정리한 챕터야!'
    },
    knowledge: {
      pose: 'think',
      intro: 'CS·메모리 모델, 자료구조, OpenGL 실시간 렌더링 파이프라인 기초 정리가 모여 있는 챕터야.'
    },
    creating: {
      pose: 'wave',
      intro: '학과 C++·수학 멘토링과 AI 개발 도구 활용 흐름을 정리한 챕터야.'
    },
    community: {
      pose: 'jump',
      intro: '2024년 20명에서 50여 명(Discord 80여 명)으로 성장한 IDIOTS 소모임과 UNIDEV 연합 활동 이야기야!'
    },
    record: {
      pose: 'idle',
      intro: '2024년부터 이어진 학력·개발·현장 운영 타임라인을 시간순으로 살펴볼 수 있어.'
    },
    activity: {
      pose: 'think',
      intro: 'GitHub 공개 기여 스냅샷과 월별 막대 그래프, 시간순 재생 패널을 확인할 수 있는 챕터야!'
    },
    contact: {
      pose: 'wave',
      intro: 'GitHub 프로필과 IDIOTS 홈페이지 링크, 이 페이지의 기록 기준을 모아둔 마지막 챕터야.'
    }
  };

  function railBounds(rect, size, viewport) {
    if (!rect || rect.width < size + 40 || rect.height < 1) return null;
    const low = Math.max(8, rect.left + 16), high = Math.min(viewport.width - size - 8, rect.right - size - 8);
    if (high < low) return null;
    const y = rect.top - size * .92;
    return { low, high, y, top: rect.top, bottom: rect.bottom, visible: y >= 0 && y + size <= viewport.height };
  }
  function petSize(width) { return width <= 600 ? 52 : 60; }
  function railPoint(rail, ratio) { return { x: rail.low + (rail.high - rail.low) * clamp(finite(ratio, .78), 0, 1), y: rail.y }; }
  function ratioAt(rail, x) { return clamp((x - rail.low) / Math.max(1, rail.high - rail.low), 0, 1); }

  function fallTarget(frames, point, size, scroll = 0) {
    const center = point.x + size / 2, candidates = [];
    for (const item of frames) {
      const rail = item.rail; if (!rail || item.floor) continue;
      const left = item.box?.left ?? rail.low, right = item.box?.right ?? rail.high + size;
      const y = rail.y + scroll;
      if (center < left || center > right || y < point.y - .02) continue;
      candidates.push({ frame: item, rail, x: point.x, y: Math.max(point.y, y), vertical: true });
    }
    candidates.sort((a, b) => a.y - b.y);
    const floor = frames.find(item => item.floor && item.rail);
    if (floor) {
      candidates.push({ frame: floor, rail: floor.rail, x: point.x, y: Math.max(point.y, floor.rail.y + scroll), vertical: true });
      candidates.sort((a, b) => a.y - b.y);
    }
    return candidates[0] || null;
  }

  function dialogArea(viewport) {
    const width = Math.max(0, finite(viewport.width)), height = Math.max(0, finite(viewport.height));
    const top = 12, bottom = height - 12, available = bottom - top;
    if (available < 144 || width < 96) return null;
    return { left: 12, right: width - 12, top, bottom, height: available };
  }
  function placeDialog(anchor, box, area) {
    if (!area) return null;
    const width = Math.min(box.width, area.right - area.left), height = Math.min(box.height, area.height);
    const left = clamp(anchor.left - 18, area.left, Math.max(area.left, area.right - width));
    const below = Math.max(area.top, anchor.bottom + 10);
    const top = below + height <= area.bottom ? below : clamp(anchor.top - height - 10, area.top, Math.max(area.top, area.bottom - height));
    return { left, top, width, height, maxHeight: area.height };
  }
  function placeIdleTip(anchor, box, viewport) {
    const margin = 12, gap = 10, tailInset = 16;
    const viewRight = viewport.left + viewport.width, viewBottom = viewport.top + viewport.height;
    if (anchor.left < viewport.left || anchor.right > viewRight || anchor.top < viewport.top || anchor.bottom > viewBottom) return null;
    if (box.width < tailInset * 2 || box.height <= 0 || box.width + margin * 2 > viewport.width) return null;
    const center = (anchor.left + anchor.right) / 2;
    const left = clamp(center - box.width / 2, viewport.left + margin, viewRight - margin - box.width);
    if (center < left + 8 || center > left + box.width - 8) return null;
    for (const [side, top] of [['above', anchor.top - gap - box.height], ['below', anchor.bottom + gap]]) {
      const bottom = top + box.height;
      if (top < viewport.top + margin || bottom > viewBottom - margin) continue;
      return { left, top, side, tailX: clamp(center - left, tailInset, box.width - tailInset) };
    }
    return null;
  }

  function setupSettings(onVisibilityChange) {
    const toggle = document.getElementById('settings-toggle');
    const panel = document.getElementById('settings-panel');
    const tinoToggle = document.getElementById('tino-toggle');
    if (!toggle || !panel) return;
    function setOpen(open) {
      panel.hidden = !open;
      toggle.setAttribute('aria-expanded', String(open));
    }
    toggle.addEventListener('click', e => { e.stopPropagation(); setOpen(panel.hidden); });
    document.addEventListener('pointerdown', e => {
      if (!panel.hidden && !panel.contains(e.target) && e.target !== toggle) setOpen(false);
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !panel.hidden) { setOpen(false); toggle.focus(); }
    });
    if (tinoToggle) {
      let hidden = false;
      tinoToggle.addEventListener('click', () => {
        hidden = !hidden;
        document.body.classList.toggle('tino-hidden', hidden);
        tinoToggle.setAttribute('aria-pressed', String(hidden));
        tinoToggle.textContent = hidden ? '티노 보이기' : '티노 숨기기';
        onVisibilityChange?.(hidden);
      });
    }
  }

  function mount(window) {
    const document = window.document, main = document.getElementById('main');
    const skyDock = document.getElementById('sky-tino-dock');
    const focusDock = document.getElementById('focus-tino-dock');
    if (!main || !skyDock || !window.requestAnimationFrame || document.getElementById('tino-companions')) return null;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const create = (tag, className, text) => { const n = document.createElement(tag); if (className) n.className = className; if (text) n.textContent = text; return n; };
    const floorNode = create('div', 'tino-floor'); floorNode.id = 'tino-floor'; document.body.appendChild(floorNode);

    const frames = [];
    for (const node of [...document.querySelectorAll(FRAME_SELECTOR), floorNode]) {
      const key = node.id || 'foot';
      node.dataset.tinoFrame = key;
      frames.push({ key, node, floor: node === floorNode, box: null, rail: null });
    }

    const layer = create('div', 'scroll-tino-layer'); layer.id = 'tino-companions'; document.body.appendChild(layer);
    const status = create('p', 'sr-only'); status.id = 'tino-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite'); document.body.appendChild(status);

    const dialog = create('section', 'tino-dialog'); dialog.id = 'tino-dialog'; dialog.hidden = true;
    dialog.setAttribute('role', 'dialog'); dialog.setAttribute('aria-modal', 'false');
    dialog.setAttribute('aria-labelledby', 'tino-dialog-title'); dialog.setAttribute('aria-describedby', 'tino-dialog-text tino-dialog-note');
    const heading = create('div', 'tino-dialog__heading');
    const title = create('strong', '', 'TINO / 작은 안내원'); title.id = 'tino-dialog-title';
    const close = create('button', 'tino-dialog__close', '닫기 ×'); close.id = 'tino-dialog-close'; close.type = 'button';
    heading.append(title, close);
    const answer = create('p', 'tino-dialog__text'); answer.id = 'tino-dialog-text'; answer.setAttribute('aria-live', 'polite');
    const choices = create('div', 'tino-dialog__choices'); choices.id = 'tino-dialog-choices';
    const navBar = create('nav', 'tino-dialog__navigation'); navBar.setAttribute('aria-label', '대화 경로');
    const note = create('small', 'tino-dialog__note', '이 페이지에 공개된 기록과 정해진 선택지로만 동작해요.'); note.id = 'tino-dialog-note';
    dialog.append(heading, answer, choices, navBar, note);
    document.body.appendChild(dialog);

    const cleanup = [];
    let pointer = null, size = 60, raf = null, dirty = true, disposed = false, suspended = false, hiddenByUser = false;
    let motionAllowed = !document.body.classList.contains('motion-off'), returnFocus = null, dialogSource = null, dialogScrollX = 0, dialogScrollY = 0;
    const listen = (node, type, fn, opts) => { node?.addEventListener(type, fn, opts); cleanup.push(() => node?.removeEventListener(type, fn, opts)); };
    const announce = text => { status.textContent = text; };

    const actor = create('button', 'scroll-tino');
    actor.id = 'scroll-tino';
    actor.type = 'button'; actor.hidden = true;
    actor.dataset.tinoPet = 'tino-companion';
    actor.title = '티노 · 클릭해서 안내 보기 · 끌어서 옮기기';
    actor.setAttribute('aria-label', '티노와 대화. 클릭해서 챕터 안내를 열거나 끌어서 옮길 수 있어요.');
    actor.setAttribute('aria-haspopup', 'dialog'); actor.setAttribute('aria-controls', 'tino-dialog'); actor.setAttribute('aria-expanded', 'false');
    const sprite = create('span', 'scroll-tino__sprite'); sprite.setAttribute('aria-hidden', 'true'); actor.appendChild(sprite);
    layer.appendChild(actor);

    const homeFrame = frames.find(f => f.key === 'home') || frames[0];
    const focusFrame = frames.find(f => f.key === 'focus-stage') || homeFrame;

    const pet = {
      chapterKey: 'home',
      homeDock: skyDock,
      homeFrame,
      dock: skyDock,
      dockBox: null,
      dockPose: skyDock.dataset.tinoPose || 'wave',
      actor, sprite,
      current: homeFrame,
      ratio: .82,
      point: { x: 0, y: 0 },
      facing: 1,
      timer: null, walk: null, reaction: null, fall: null, gravitySeat: null,
      hover: false, quiet: false, suppressClick: false,
      rest: 'idle', pose: skyDock.dataset.tinoPose || 'wave'
    };

    const canAnimate = () => motionAllowed && !document.body.classList.contains('motion-off') && !reduced?.matches && !pet.quiet;
    const sizeOf = () => pet.dockBox?.width || petSize(document.documentElement.clientWidth || window.innerWidth);

    function activeTargetDock() {
      const focused = document.body.classList.contains('is-focused');
      return focused && focusDock ? focusDock : skyDock;
    }

    function dockPosition() {
      const node = pet.dock;
      if (!node?.isConnected || !node.getClientRects().length) return null;
      const rect = node.getBoundingClientRect();
      return rect.width >= 34 && rect.height >= 34 ? rect : null;
    }

    function leaveDock() {
      if (!pet.dock) return;
      delete pet.dock.dataset.tinoAdopted;
      pet.dock = null; pet.dockBox = null;
      delete pet.actor.dataset.dock;
      pet.pose = 'idle';
      dirty = true;
    }

    function dockAt(targetDock, chapterKey, playHop = false) {
      if (pet.dock && pet.dock !== targetDock) delete pet.dock.dataset.tinoAdopted;
      stopMotion();
      pet.fall = null;
      pet.gravitySeat = null;
      pet.dock = targetDock;
      pet.homeDock = targetDock;
      pet.current = targetDock === focusDock ? focusFrame : homeFrame;
      pet.chapterKey = chapterKey || 'home';
      pet.dockPose = targetDock?.dataset.tinoPose || (CHAPTER_META[pet.chapterKey]?.pose || 'wave');
      pet.rest = 'idle';
      pet.pose = pet.dockPose;
      dirty = true;
      if (playHop && canAnimate()) react('land', 420);
      invalidate();
    }

    const sizedRail = item => {
      if (!item?.rail) return null;
      const delta = sizeOf() - size;
      const y = item.rail.y - delta * .92, high = item.rail.high - delta;
      return high < item.rail.low ? null : { ...item.rail, y, high, visible: y >= 0 && y + sizeOf() <= window.innerHeight };
    };
    const railOf = () => sizedRail(pet.current);
    const targetFor = point => {
      const adjusted = frames.map(item => ({ ...item, original: item, rail: sizedRail(item) }));
      const target = fallTarget(adjusted, point, sizeOf(), finite(window.scrollY));
      return target ? { ...target, frame: target.frame.original } : null;
    };
    const setState = (name, pose = 'idle') => {
      const vals = { state: name, pose, frame: pet.current?.key || '', paused: String(!canAnimate()), selected: 'true' };
      for (const [k, v] of Object.entries(vals)) if (pet.actor.dataset[k] !== v) pet.actor.dataset[k] = v;
    };
    function clearTimer() { if (pet.timer !== null) window.clearTimeout(pet.timer); pet.timer = null; }
    function stopMotion() { clearTimer(); if (pet.walk || pet.reaction) { pet.rest = 'idle'; pet.pose = pet.dock ? pet.dockPose : 'idle'; } pet.walk = null; pet.reaction = null; }
    function cancelFrame() { if (raf !== null) window.cancelAnimationFrame(raf); raf = null; }
    function request() { if (!disposed && !suspended && !hiddenByUser && !document.hidden && raf === null) raf = window.requestAnimationFrame(paint); }
    function invalidate() { dirty = true; request(); }

    function adaptGroundedSeat() {
      const sz = sizeOf(), seat = pet.gravitySeat, rail = railOf();
      if (!seat || pet.fall || !rail) return;
      if (seat.low !== rail.low || seat.high !== rail.high) {
        seat.x = pet.current.floor ? clamp(seat.x, 0, Math.max(0, (document.documentElement.clientWidth || window.innerWidth) - sz)) : clamp(seat.x, rail.low, rail.high);
        pet.ratio = ratioAt(rail, seat.x);
      }
      seat.low = rail.low; seat.high = rail.high;
    }

    function measure() {
      const viewport = { width: document.documentElement.clientWidth || window.innerWidth, height: window.innerHeight };
      size = petSize(viewport.width);
      for (const item of frames) {
        item.box = item.node.isConnected && item.node.getClientRects().length ? item.node.getBoundingClientRect() : null;
        item.rail = item.box ? railBounds(item.box, size, viewport) : null;
      }
      if (pet.dock) pet.dockBox = dockPosition();
      pet.actor.style.setProperty('--tino-size', sizeOf() + 'px');
      if (!pet.dock && !railOf() && !pet.fall) {
        pet.current = frames.find(item => item.rail) || frames[0];
        pet.ratio = .78;
        stopMotion();
      }
      if (!pointer) adaptGroundedSeat();
      dirty = false;
    }

    function scheduleIdle() {
      if (pet.dock || pet.timer !== null || pet.walk || pet.reaction || pet.fall || pointer || !dialog.hidden || pet.actor.hidden || pet.hover || document.activeElement === pet.actor || !canAnimate() || !railOf()) return;
      pet.timer = window.setTimeout(() => {
        pet.timer = null;
        if (!canAnimate() || suspended || document.hidden || pet.actor.hidden || pointer || !dialog.hidden || pet.hover || document.activeElement === pet.actor) return;
        const rail = railOf(), start = pet.gravitySeat?.x ?? railPoint(rail, pet.ratio).x;
        if (start < rail.low || start > rail.high || pet.gravitySeat?.offsetY > 0) return;
        pet.gravitySeat = null;
        if (rail.high - rail.low < 12) return;
        pet.facing = start + 22.4 > rail.high ? -1 : start - 22.4 < rail.low ? 1 : -pet.facing;
        const end = clamp(start + pet.facing * WALK_SPEED * WALK_DURATION / 1000, rail.low, rail.high);
        pet.walk = { start: null, x: start, end }; request();
      }, IDLE_DELAY);
    }

    function react(name, duration = 600) {
      stopMotion();
      pet.rest = name;
      pet.pose = name === 'think' ? 'think' : name === 'land' ? 'jump' : 'wave';
      if (canAnimate()) pet.reaction = { name, duration, start: null };
      else setState(pet.rest, pet.dock ? pet.dockPose : pet.pose);
      request();
    }

    function seat(target, x, animate = true) {
      pet.fall = null;
      pet.current = target.frame; pet.ratio = ratioAt(target.rail, x);
      pet.gravitySeat = { x, low: target.rail.low, high: target.rail.high, offsetY: Math.max(0, target.y - target.rail.y - finite(window.scrollY)) };
      if (animate) react('land', 420); else { stopMotion(); pet.rest = 'idle'; pet.pose = 'idle'; setState('idle'); }
    }

    function startFall(point) {
      stopMotion(); pet.gravitySeat = null;
      const start = { x: point.x, y: point.y + finite(window.scrollY) };
      const target = targetFor(start);
      if (target && (!canAnimate() || target.y <= start.y)) { seat(target, target.x, canAnimate() && target.y === start.y); return; }
      pet.fall = { from: start, point: { ...start }, target, elapsed: 0, previous: null, velocity: 0 };
      setState('fall', 'jump'); request();
    }

    function settleFall() {
      if (!pet.fall) return;
      if (dirty) measure();
      const target = targetFor(pet.fall.point);
      if (target) seat(target, pet.fall.point.x, false);
    }

    function paint(now = 0) {
      raf = null; if (document.hidden || disposed || suspended || hiddenByUser) return;
      if (dirty) measure();
      let moving = false;
      const sz = sizeOf();
      const rail = railOf();

      if (!rail && !pet.dock && !pet.fall) {
        pet.actor.hidden = true; stopMotion(); return;
      }

      if (pointer && pointer.dragging) {
        pet.point = { x: clamp(pointer.x - pointer.dx, 0, window.innerWidth - sz), y: clamp(pointer.y - pointer.dy, 0, window.innerHeight - sz) };
        pet.actor.hidden = false; setState('drag', 'jump');
      } else if (pointer) {
        pet.actor.hidden = false; setState('idle', pointer.wasFalling ? 'jump' : pet.pose);
      } else if (pet.fall) {
        if (!canAnimate()) {
          settleFall();
          if (pet.fall) { pet.actor.hidden = true; return; }
        } else {
          const fall = pet.fall, dt = fall.previous === null ? 0 : clamp((now - fall.previous) / 1000, 0, .05); fall.previous = now; fall.elapsed += dt * 1000;
          const target = targetFor(fall.point);
          if (target) {
            fall.target = target;
            fall.velocity = Math.min(1400, fall.velocity + GRAVITY * dt);
            fall.point.y = Math.min(target.y, fall.point.y + fall.velocity * dt);
            pet.point = { x: fall.point.x, y: fall.point.y - finite(window.scrollY) };
            if (fall.point.y >= target.y) seat(target, fall.point.x, pet.point.y >= -sz && pet.point.y <= window.innerHeight);
            else { pet.actor.hidden = pet.point.y + sz < 0 || pet.point.y > window.innerHeight; setState('fall', 'jump'); moving = true; }
          } else { pet.actor.hidden = true; setState('fall', 'jump'); return; }
        }
      }

      if (pet.dock && !pointer) {
        const box = pet.dockBox;
        if (!box) {
          pet.actor.hidden = true; setState(pet.rest, pet.dockPose);
        } else {
          pet.dock.dataset.tinoAdopted = 'true';
          pet.point = { x: box.left, y: box.top };
          pet.actor.hidden = box.bottom <= 0 || box.top >= window.innerHeight;
          pet.actor.dataset.dock = pet.dock.dataset.tinoDock || 'home';
          if (pet.reaction && canAnimate()) {
            const reaction = pet.reaction;
            if (reaction.start === null) reaction.start = now;
            const elapsed = now - reaction.start;
            if (elapsed >= reaction.duration) { pet.reaction = null; pet.rest = 'idle'; pet.pose = pet.dockPose; }
            else {
              pet.pose = reaction.name === 'land' && elapsed < 190 ? 'jump' : (reaction.name === 'wave' ? 'wave' : pet.dockPose);
              moving = true;
            }
          }
          setState(pet.rest, pet.rest === 'idle' ? pet.dockPose : pet.pose);
        }
      } else if (!pet.fall && !pointer) {
        const currentRail = railOf();
        if (!currentRail) { pet.actor.hidden = true; stopMotion(); }
        else {
          const resting = pet.gravitySeat ? { x: pet.gravitySeat.x, y: currentRail.y + pet.gravitySeat.offsetY } : railPoint(currentRail, pet.ratio);
          pet.actor.hidden = resting.y + sz < 0 || resting.y > window.innerHeight;
          if (pet.actor.hidden) { stopMotion(); setState(pet.rest, pet.pose); }
          else {
            if (!canAnimate()) stopMotion();
            if (pet.walk) {
              const walk = pet.walk; if (walk.start === null) walk.start = now;
              const elapsed = clamp(now - walk.start, 0, WALK_DURATION), progress = elapsed / WALK_DURATION;
              pet.ratio = ratioAt(currentRail, walk.x + (walk.end - walk.x) * progress);
              setState('walk', Math.floor(elapsed / 220) % 2 ? 'run2' : 'run1');
              if (progress === 1) { pet.walk = null; pet.rest = 'idle'; pet.pose = 'idle'; setState('idle'); }
            } else if (pet.reaction) {
              const reaction = pet.reaction; if (reaction.start === null) reaction.start = now;
              const elapsed = now - reaction.start;
              setState(reaction.name, reaction.name === 'think' ? 'think' : reaction.name === 'land' && elapsed < 160 ? 'jump' : 'wave');
              if (elapsed >= reaction.duration) { pet.reaction = null; pet.rest = 'idle'; pet.pose = 'idle'; setState('idle'); }
            } else setState(pet.rest, pet.pose);
            pet.point = pet.gravitySeat ? resting : railPoint(currentRail, pet.ratio);
          }
        }
      }

      pet.actor.style.transform = `translate3d(${pet.point.x.toFixed(2)}px,${pet.point.y.toFixed(2)}px,0)`;
      pet.sprite.style.transform = `scaleX(${pet.facing})`;
      if (pet.walk || pet.reaction || pet.fall) moving = true; else scheduleIdle();
      if (!tip.hidden && !positionTip()) hideTip();
      if (!dialog.hidden) positionDialog();
      if (moving) request();
    }

    function releaseCapture(id) { try { if (pet.actor.hasPointerCapture?.(id)) pet.actor.releasePointerCapture(id); } catch (_) {} }
    function endPointer(cancelled) {
      if (!pointer) return;
      const prev = pointer, sz = sizeOf(); pointer = null; releaseCapture(prev.id);
      if (cancelled && prev.interruptedFall) {
        stopMotion(); pet.gravitySeat = null;
        pet.fall = { ...prev.interruptedFall, previous: null };
        pet.point = { x: pet.fall.point.x, y: pet.fall.point.y - finite(window.scrollY) };
        pet.suppressClick = prev.dragging; setState('fall', 'jump'); request(); return;
      }
      if (!prev.dragging) { if (prev.wasFalling && !cancelled) startFall(pet.point); request(); return; }
      pet.suppressClick = true; dirty = true; measure();
      const point = { x: clamp(prev.x - prev.dx, 0, window.innerWidth - sz), y: clamp(prev.y - prev.dy, 0, window.innerHeight - sz) };
      if (cancelled) {
        pet.current = prev.home; pet.ratio = prev.ratio; pet.gravitySeat = prev.gravitySeat; adaptGroundedSeat(); react('land', 420);
      } else {
        if (pet.dock) {
          leaveDock();
          const inset = (sz - sizeOf()) / 2;
          point.x += inset; point.y += inset;
          pet.actor.style.setProperty('--tino-size', sizeOf() + 'px');
        }
        startFall(point);
      }
      request();
    }

    actor.addEventListener('pointerdown', event => {
      if (pointer || event.isPrimary === false || (event.button !== undefined && event.button !== 0) || !dialog.hidden) return;
      const wasFalling = Boolean(pet.fall);
      const interruptedFall = pet.fall && { ...pet.fall, from: { ...pet.fall.from }, point: { ...pet.fall.point } };
      if (dirty) measure(); if (!pet.dock && !railOf() && !interruptedFall) return;
      stopMotion(); pet.fall = null; pet.suppressClick = false;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, startX: event.clientX, startY: event.clientY,
        dx: event.clientX - pet.point.x, dy: event.clientY - pet.point.y,
        home: pet.current, ratio: pet.ratio, gravitySeat: pet.gravitySeat && { ...pet.gravitySeat }, wasFalling, interruptedFall, dragging: false };
      try { actor.setPointerCapture(event.pointerId); } catch (_) {} request();
    });
    actor.addEventListener('lostpointercapture', event => { if (pointer && pointer.id === event.pointerId) endPointer(true); });
    actor.addEventListener('dragstart', e => e.preventDefault());
    actor.addEventListener('pointerenter', () => { pet.hover = true; stopMotion(); request(); });
    actor.addEventListener('pointerleave', () => { pet.hover = false; request(); });
    actor.addEventListener('focus', () => { stopMotion(); request(); });
    actor.addEventListener('blur', request);
    actor.addEventListener('click', event => {
      if (pet.suppressClick && event.detail !== 0) { pet.suppressClick = false; event.preventDefault(); return; }
      if (!dialog.hidden) closeDialog(); else openDialog(actor);
    });

    listen(window, 'pointermove', event => {
      if (!pointer || event.pointerId !== pointer.id) return;
      if (event.pointerType === 'mouse' && event.buttons === 0) { endPointer(true); return; }
      pointer.x = event.clientX; pointer.y = event.clientY;
      if (!pointer.dragging && Math.hypot(pointer.x - pointer.startX, pointer.y - pointer.startY) >= DRAG_THRESHOLD) {
        pointer.dragging = true; delete pet.actor.dataset.dock;
      }
      if (pointer.dragging) { event.preventDefault(); request(); }
    }, { passive: false });
    listen(window, 'pointerup', event => { if (!pointer || event.pointerId !== pointer.id) return; pointer.x = event.clientX; pointer.y = event.clientY; endPointer(false); });
    listen(window, 'pointercancel', event => { if (pointer?.id === event.pointerId) endPointer(true); });

    function positionDialog() {
      const area = dialogArea({ width: document.documentElement.clientWidth || window.innerWidth, height: window.innerHeight });
      if (!area) { closeDialog(false); return false; }
      dialog.style.maxHeight = area.height + 'px';
      const anchor = dialogSource === pet.actor ? { left: pet.point.x, top: pet.point.y, bottom: pet.point.y + sizeOf() } : dialogSource.getBoundingClientRect();
      const pos = placeDialog(anchor, dialog.getBoundingClientRect(), area);
      dialog.style.left = pos.left + 'px'; dialog.style.top = pos.top + 'px';
      return true;
    }
    function closeDialog(restore = true) {
      if (dialog.hidden) return; dialog.hidden = true;
      if (pet.dock) { stopMotion(); pet.rest = 'idle'; pet.pose = pet.dockPose; }
      pet.actor.setAttribute('aria-expanded', 'false');
      if (restore && returnFocus?.isConnected && !returnFocus.hidden) returnFocus.focus({ preventScroll: true });
      request();
    }
    function jumpTo(selector) {
      closeDialog(false);
      const id = selector.startsWith('#') ? selector.slice(1) : null;
      if (id && typeof window.openPortfolioStar === 'function' && CHAPTER_META[id] && id !== 'home') {
        window.openPortfolioStar(id);
        return;
      }
      const node = document.querySelector(selector);
      if (node) {
        const parentSection = node.closest('section.section');
        if (parentSection && typeof window.openPortfolioStar === 'function' && CHAPTER_META[parentSection.id]) {
          window.openPortfolioStar(parentSection.id);
          window.setTimeout(() => {
            node.scrollIntoView({ behavior: document.body.classList.contains('motion-off') ? 'instant' : 'smooth', block: 'center' });
          }, 120);
          return;
        }
        node.scrollIntoView({ behavior: document.body.classList.contains('motion-off') ? 'instant' : 'smooth', block: 'start' });
      }
      invalidate();
    }
    function addChoice(label, action) {
      const btn = create('button', '', label); btn.type = 'button';
      btn.addEventListener('click', action); choices.appendChild(btn); return btn;
    }

    function renderDialog(branch = 'home', focus = true) {
      const effectiveKey = pet.dock?.dataset?.tinoChapter || pet.chapterKey || 'home';
      const meta = CHAPTER_META[effectiveKey] || CHAPTER_META.home;
      pet.actor.setAttribute('aria-expanded', String(!dialog.hidden));
      title.textContent = 'TINO / 포트폴리오 안내원';
      choices.replaceChildren(); navBar.replaceChildren(); dialog.scrollTop = 0;

      if (branch === 'work') {
        answer.textContent = '게임 4개(CoreDawn · 모두의 카페 · 윷토체스 · Chaos Tank Arena)와 개발 도구 2개(Shared Context · Queue Core, AI-All-In-One Hub)를 볼 수 있어.';
        addChoice('전체 프로젝트 펼쳐보기', () => jumpTo('#work'));
        addChoice('Chaos Tank Arena 보기', () => jumpTo('#chaos-tank-arena'));
        addChoice('윷토체스 보기', () => jumpTo('#yutochess'));
      } else if (branch === 'about') {
        answer.textContent = 'CS·메모리, 자료구조, OpenGL 실시간 렌더링 기초 정리와 2024년부터 이어진 학력·개발·운영 이력을 정리해 두었어.';
        addChoice('개발 기초 펼쳐보기', () => jumpTo('#knowledge'));
        addChoice('활동 이력 펼쳐보기', () => jumpTo('#record'));
        addChoice('GitHub · 외부 링크 보기', () => jumpTo('#contact'));
      } else if (branch === 'community') {
        answer.textContent = '2024년 20명으로 창립해 50여 명(Discord 80여 명)으로 성장한 IDIOTS 운영, C++·수학 멘토링, GitHub 공개 기여 기록이 모여 있어.';
        addChoice('IDIOTS 이야기 보기', () => jumpTo('#community'));
        addChoice('멘토링 · 콘텐츠 보기', () => jumpTo('#creating'));
        addChoice('GitHub 활동 그래프 보기', () => jumpTo('#activity'));
      } else {
        answer.textContent = meta.intro;
        addChoice('게임 · 개발 도구 프로젝트 (4+2)', () => renderDialog('work'));
        addChoice('개발 기초 · 활동 이력', () => renderDialog('about'));
        addChoice('IDIOTS · 멘토링 · GitHub', () => renderDialog('community'));
      }

      const nav = (label, fn) => { const b = create('button', '', label); b.type = 'button'; b.addEventListener('click', fn); navBar.appendChild(b); };
      if (branch !== 'home') nav('처음으로', () => renderDialog('home'));
      nav('손 흔들어 줘', () => { closeDialog(); react('wave', 900); announce('티노가 손을 흔들어요.'); });
      if (!pet.dock) nav('제자리로 돌아가기', () => { closeDialog(); dockAt(activeTargetDock(), pet.chapterKey, true); });
      if (positionDialog() && focus) choices.firstElementChild?.focus();
    }

    function openDialog(source) {
      hideTip();
      if (pointer?.dragging) return;
      if (pointer) { endPointer(true); pet.suppressClick = true; }
      if (!dialog.hidden) closeDialog(false);
      stopMotion(); settleFall();
      returnFocus = source; dialogSource = source; dialog.hidden = false;
      dialogScrollX = finite(window.scrollX); dialogScrollY = finite(window.scrollY);
      pet.actor.setAttribute('aria-expanded', 'true');
      renderDialog('home', false);
      if (dialog.hidden) return;
      close.focus({ preventScroll: true });
      pet.rest = 'wave'; pet.pose = 'wave'; setState('wave', 'wave');
    }

    /* Club-identical idle tip speech bubble */
    const tip = create('button', 'tino-idle-tip', '별을 눌러보거나 나를 눌러 안내를 받아봐!');
    tip.type = 'button'; tip.hidden = true; tip.setAttribute('aria-controls', 'tino-dialog'); document.body.appendChild(tip);
    let tipTimer = null, tipShownAt = 0;
    function hideTip() { tip.hidden = true; if (tipTimer !== null) window.clearTimeout(tipTimer); tipTimer = null; }
    function tipViewport() {
      const v = window.visualViewport;
      return { left: finite(v?.offsetLeft), top: finite(v?.offsetTop),
        width: finite(v?.width, document.documentElement.clientWidth || window.innerWidth),
        height: finite(v?.height, window.innerHeight) };
    }
    function tipAnchor() {
      if (!pet.actor.isConnected || pet.actor.hidden || pet.fall || pointer || !dialog.hidden || hiddenByUser) return null;
      const r = pet.sprite.getBoundingClientRect();
      return r.width > 0 && r.height > 0 ? r : null;
    }
    function positionTip(anchor = tipAnchor(), viewport = tipViewport()) {
      if (!anchor || viewport.width < 120) return false;
      tip.style.maxWidth = Math.min(220, viewport.width - 24) + 'px';
      const pos = placeIdleTip(anchor, tip.getBoundingClientRect(), viewport);
      if (!pos) return false;
      tip.style.left = pos.left + 'px'; tip.style.top = pos.top + 'px';
      tip.style.setProperty('--tino-tip-tail-x', pos.tailX + 'px');
      tip.dataset.side = pos.side;
      return true;
    }
    function scheduleTip() {
      hideTip();
      if (disposed || suspended || hiddenByUser || document.hidden || !dialog.hidden || pointer) return;
      tipTimer = window.setTimeout(() => {
        tipTimer = null;
        if (disposed || suspended || hiddenByUser || document.hidden || !dialog.hidden || pointer || Date.now() - tipShownAt < 35000) return;
        const viewport = tipViewport();
        const anchor = tipAnchor();
        if (!anchor) return;
        tip.hidden = false;
        if (!positionTip(anchor, viewport)) { hideTip(); return; }
        tipShownAt = Date.now();
        tipTimer = window.setTimeout(hideTip, 6500);
      }, IDLE_TIP_DELAY);
    }
    listen(tip, 'click', () => { hideTip(); if (tipAnchor()) openDialog(pet.actor); });
    listen(window, 'scroll', scheduleTip, { passive: true });
    listen(document, 'pointerdown', e => { if (e.target !== tip) hideTip(); });
    listen(document, 'keydown', hideTip);

    setupSettings(hidden => {
      hiddenByUser = hidden;
      hideTip();
      if (hidden) { closeDialog(false); stopMotion(); pet.actor.hidden = true; cancelFrame(); }
      else { invalidate(); scheduleTip(); }
    });

    listen(close, 'click', () => closeDialog());
    listen(document, 'pointerdown', e => { if (!dialog.hidden && !dialog.contains(e.target) && !pet.actor.contains(e.target)) closeDialog(false); });
    listen(document, 'keydown', e => {
      if (e.key === 'Escape') {
        if (pointer) { e.preventDefault(); endPointer(true); }
        if (!dialog.hidden) { e.preventDefault(); closeDialog(); }
      }
    });
    function changeMotion(e) {
      motionAllowed = typeof e?.detail?.enabled === 'boolean' ? e.detail.enabled : !document.body.classList.contains('motion-off');
      stopMotion(); if (!canAnimate()) settleFall();
      request();
    }
    listen(window, 'scroll', () => {
      if (!dialog.hidden && (Math.abs(finite(window.scrollY) - dialogScrollY) > .5 || Math.abs(finite(window.scrollX) - dialogScrollX) > .5)) closeDialog(false);
      invalidate();
    }, { passive: true });
    listen(window, 'resize', () => { endPointer(true); dirty = true; measure(); stopMotion(); invalidate(); if (!dialog.hidden) positionDialog(); }, { passive: true });
    listen(window, 'portfolio-motion-change', changeMotion);
    listen(window, 'pageshow', () => { suspended = false; invalidate(); });
    listen(window, 'focus', () => { suspended = false; invalidate(); });
    function suspend(hide) { hideTip(); suspended = true; endPointer(true); closeDialog(false); stopMotion(); settleFall(); if (hide) pet.actor.hidden = true; cancelFrame(); }
    listen(window, 'pagehide', () => suspend(true));
    listen(window, 'blur', () => suspend(false));
    listen(document, 'visibilitychange', () => { if (document.hidden) suspend(true); else { suspended = false; invalidate(); } });
    if (reduced?.addEventListener) listen(reduced, 'change', changeMotion);

    /* Seamlessly transfer the ONE living Tino between the sky horizon and the opened chapter shelf */
    listen(window, 'portfolio-focus-change', e => {
      closeDialog(false);
      hideTip();
      const focused = Boolean(e.detail?.focused);
      const id = e.detail?.id || 'home';
      const targetDock = focused && focusDock ? focusDock : skyDock;
      dockAt(targetDock, focused ? id : 'home', true);
      // Track layout settle while the constellation morphs (~560ms)
      let framesLeft = 36;
      const follow = () => {
        if (disposed || suspended) return;
        dirty = true;
        measure();
        paint(performance.now());
        if (--framesLeft > 0) window.requestAnimationFrame(follow);
      };
      window.requestAnimationFrame(follow);
    });

    for (const detail of document.querySelectorAll('details.chapter-details')) {
      listen(detail, 'toggle', () => { dirty = true; invalidate(); });
    }
    if (window.ResizeObserver) {
      const ro = new window.ResizeObserver(invalidate);
      ro.observe(main);
      for (const item of frames) ro.observe(item.node);
    }
    document.fonts?.ready.then(invalidate);
    measure();
    request(); scheduleTip();
    return { pet, dialog, invalidate };
  }

  if (typeof module === 'object' && module.exports) module.exports = { mount };
  else if (root?.document) {
    if (root.document.readyState === 'loading') root.document.addEventListener('DOMContentLoaded', () => mount(root), { once: true });
    else mount(root);
  }
})(typeof window !== 'undefined' ? window : null);
