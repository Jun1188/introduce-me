const $ = selector => document.querySelector(selector);
const motion = $('#motion');
const back = $('#back');
const pages = [...document.querySelectorAll('main > section')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.18,.76,.22,1)';
let current = $('#about');
let moving;
let origin;

// Use the same annual totals as the calendar refreshed by GitHub Actions.
const totals=$('#totals');
const years = [...document.querySelectorAll('.activity-years > details')];
const picks=element('div');
picks.className='year-picks';
const line=element('p');
const period=element('small');
const chart=element('ol');
chart.className='chart';
const monthReadout=element('output');
function selectYear(year) {
  const summary=year.querySelector('summary').textContent;
  line.textContent=summary;
  period.textContent=year.querySelector('.note').textContent;
  const months=[...year.querySelectorAll('.year-months li')];
  const counts=months.map(row=>Number(row.querySelector('strong').textContent.replace(/[^0-9]/g,'')));
  const peak=Math.max(1,...counts);
  chart.replaceChildren();
  monthReadout.textContent=months.length?'':'해당 기간에 기록된 기여가 없습니다.';
  chart.setAttribute('aria-label',summary.slice(0,5)+' 기여가 있는 달');
  [...picks.children].forEach((b,i)=>b.setAttribute('aria-pressed',years[i]===year));
  function highlight(item) {
    monthReadout.textContent=item.title;
    for (const bar of chart.children) bar.classList.toggle('picked',bar===item);
  }
  months.forEach((row,index)=>{
    const item=element('li');
    item.title=row.textContent;
    item.style.setProperty('--bar',100*counts[index]/peak+'%');
    const button=element('button');
    button.setAttribute('aria-label',item.title);
    button.append(element('strong',counts[index]),row.textContent.split(' ')[0]);
    button.onpointerenter=button.onfocus=button.onclick=()=>highlight(item);
    item.append(button);
    chart.append(item);
  });
  if (chart.lastChild) highlight(chart.lastChild);
}
if (years.length) {
  for (const year of years) {
    const button=element('button',year.querySelector('summary').textContent.split(' · ')[0]);
    button.onclick=()=>selectYear(year);
    picks.append(button);
  }
  totals.append(picks,line,period,chart,monthReadout);
  selectYear(years[0]);
}

const canvas = $('canvas');
const ctx = canvas.getContext('2d');
let w, h, dust, frame, drag, lastWave = 0;
const waves = [];
const trail = [];
function resize() {
  const ratio = Math.min(devicePixelRatio || 1, 2);
  w = innerWidth;
  h = innerHeight;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  dust = Array.from({length: Math.min(500, Math.round(w*h/2500))}, () =>
    [Math.random()*w, Math.random()*h, Math.random()**4 + .32, Math.random()*6.28]);
  draw(performance.now());
}
function draw(now) {
  cancelAnimationFrame(frame);
  ctx.clearRect(0,0,w,h);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#cae7ff';
  for (const [x,y,r,phase] of dust) {
    ctx.globalAlpha = .46 + .28*Math.sin(phase + (moving ? now*.001 : 0));
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
  }
  ctx.strokeStyle = '#a7dcff';
  for (let i=waves.length-1; i>=0; --i) {
    const {x,y,start,big} = waves[i];
    const t = (now-start)/(big ? 1700 : 850);
    if (t>=1) { waves.splice(i,1); continue; }
    const radius = (big ? Math.hypot(w,h)*.85 : 94)*(1-(1-t)**3);
    ctx.globalAlpha = (big ? .64 : .19)*(1-t)**2;
    ctx.lineWidth = big ? 2 : 1;
    ctx.beginPath();
    ctx.arc(x,y,Math.max(0,radius),0,Math.PI*2);
    ctx.stroke();
    if (big && radius>1) {
      const glow = ctx.createRadialGradient(x,y,0,x,y,radius);
      glow.addColorStop(0,'#7faaff30');
      glow.addColorStop(.84,'#92bdff09');
      glow.addColorStop(.98,'#9ad6ff55');
      glow.addColorStop(1,'#92bdff00');
      ctx.fillStyle=glow;
      ctx.fill();
    }
  }
  while (trail.length && now-trail[0].time>540) trail.shift();
  for (let i=1;i<trail.length;i++) {
    const a=trail[i-1], b=trail[i];
    ctx.globalAlpha = .8*(1-(now-b.time)/540);
    ctx.lineWidth = 2.5*ctx.globalAlpha;
    ctx.beginPath();
    ctx.moveTo(a.x,a.y);
    ctx.lineTo(b.x,b.y);
    ctx.stroke();
  }
  if (moving && !document.hidden) frame=requestAnimationFrame(draw);
}
function setMotion(enabled) {
  moving=enabled;
  if (!enabled) {
    document.querySelectorAll('.burst').forEach(node=>node.remove());
    for (const effect of current.getAnimations({subtree:true})) effect.cancel();
  }
  document.body.classList.toggle('motion-off',!enabled);
  document.body.classList.toggle('motion-on',enabled);
  motion.textContent=enabled ? '모션 끄기' : '모션 켜기';
  waves.length=trail.length=0;
  draw(performance.now());
}
resize();
setMotion(!reduced.matches);
motion.onclick=()=>setMotion(!moving);
reduced.onchange=()=>setMotion(!reduced.matches);
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>draw(performance.now()));
addEventListener('pointerdown',e=>{
  if (e.target.closest('nav,.profile') && !e.target.closest('a')) {
    drag=e.pointerId;
    trail.length=0;
  }
});
for (const type of ['pointerup','pointercancel','blur']) addEventListener(type,()=>{drag=null;});
addEventListener('pointermove',e=>{
  if (!moving || !(current.matches('.map,.profile'))) return;
  const time=performance.now(), x=e.clientX, y=e.clientY;
  const held=drag===e.pointerId;
  const field=current.querySelector('nav') || current;
  field.style.setProperty('--dx',(x/w-.5)*24+'px');
  field.style.setProperty('--dy',(y/h-.5)*20+'px');
  if (held) {
    trail.push({x,y,time});
    if (trail.length>100) trail.shift();
  }
  if (time-lastWave > (held ? 76 : 180)) {
    waves.push({x,y,start:time});
    lastWave=time;
  }
});

function flash(point) {
  const fx=document.createElement('div');
  fx.className='burst';
  fx.setAttribute('aria-hidden','true');
  fx.style.left=point.x+'px';
  fx.style.top=point.y+'px';
  document.body.append(fx);
  for (const angle of [0,45]) {
    const square=fx.appendChild(document.createElement('b'));
    square.animate([
      {transform:'rotate('+angle+'deg) scale(.25)',opacity:0},
      {opacity:1,offset:.16},
      {transform:'rotate('+(angle+34)+'deg) scale(4)',opacity:0}
    ],{duration:1050,easing:'cubic-bezier(.23,.65,.28,1)',fill:'forwards'});
  }
  fx.animate([{opacity:1,scale:'.55'},{opacity:1,scale:'1.65',offset:.3},{opacity:0,scale:'2'}],
    {duration:1100,easing:ease}).onfinish=()=>fx.remove();
  waves.push({...point,big:true,start:performance.now()});
}
document.addEventListener('click',e=>{
  const star=e.target.closest('.star,.north');
  if (!star || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented || !moving) return;
  if (!star.hash || star.hash===location.hash || star.target==='_blank') return;
  const rect=(star.querySelector('.beacon') || star).getBoundingClientRect();
  origin={hash:star.hash,x:rect.left+rect.width/2,y:rect.top+rect.height/2};
  flash(origin);
});
$('.skip').onclick=e=>{
  e.preventDefault();
  $('#main').focus();
};
// Each preview reads its targets from the same map as the full navigation.
const hints = {
  work:'게임 4 · 도구 2', lead:'IDIOTS · 멘토링', about:'경험 · 학력 · GitHub',
  games:'제작한 게임 4편', tools:'개발 도구 2개', record:'2024 — 2026',
  coredawn:'Unity · 채굴과 새벽 방어', cafe:'AI 해커톤 · 주문 대화 로직',
  yutochess:'Pico2D · 보드 전투와 덱 구성', 'chaos-tank-arena':'OpenGL · 강체 물리와 적 AI',
  hub:'로컬 소스 분석과 디버깅', queue:'여러 PC의 작업 분배와 인계',
  community:'창립 20명 → 회원 약 50명', creating:'C++ · 수학 · AI 활용',
  foundation:'2024 · IDIOTS', network:'2025 · UNIDEV', events:'2026 · ID_con과 Unicon',
  contact:'GitHub · 동아리 · 공개 소스'
};
const icons = {
  work:'M4 6h16v12H4z M10 9l-3 3 3 3 M14 9l3 3-3 3',
  lead:'M12 3l8 14H4z M12 2v3 M3 17h2 M19 17h2 M12 8v5 M9 13h6',
  about:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0 M4 20c0-9 16-9 16 0',
  games:'M7 6h10Q21 6 22 17Q22 21 16 16H8Q2 21 2 17Q3 6 7 6Z M6 11h4 M8 9v4 M15 12h.2 M18 10h.2',
  tools:'M6 6h12v12H6z M10 10h4v4h-4z M9 3v3 M15 3v3 M9 18v3 M15 18v3 M3 9h3 M3 15h3 M18 9h3 M18 15h3',
  activity:'M4 20V12 M10 20V7 M16 20V14 M22 20V3',
  contact:'M9 15l6-6 M7 10l-2 2a5 5 0 0 0 7 7l2-2 M17 14l2-2a5 5 0 0 0-7-7l-2 2',
  record:'M4 12a8 8 0 1 1 8 8 M12 7v5l4 2 M2 8l2 4 4-2',
  creating:'M2 5q5-2 10 1 5-3 10-1v13q-5-2-10 1-5-3-10-1z M12 6v13',
  community:'M2 19q0-8 7-8t7 8 M12 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0 M16 4q6 3 0 6 M17 12q5 1 5 7'
};
const targetOf = link => document.getElementById(link.hash.slice(1));
function leaves(page) {
  if (page.classList.contains('detail')) return [page];
  return [...page.querySelectorAll('.star')].flatMap(link=>leaves(targetOf(link)));
}
function element(tag,text) {
  const node=document.createElement(tag);
  node.textContent=text || '';
  return node;
}
function artwork(page) {
  const source=page.querySelector(':scope > img, :scope > figure > img');
  if (source) {
    const img=element('img');
    img.src=source.src;
    img.alt='';
    return img;
  }
  const mark=element('b');
  mark.setAttribute('aria-hidden','true');
  if (icons[page.id]) {
    mark.innerHTML='<svg viewBox="0 0 24 24"><path d="'+icons[page.id]+'"/></svg>';
  } else {
    mark.textContent=hints[page.id]?.slice(2,4);
  }
  return mark;
}
function previewFor(page) {
  const block=element('div');
  const title=page.querySelector('h2').textContent;
  if (page.id==='about') {
    block.append(element('h3','변준영'),element('p','게임 클라이언트 개발 · 한국공학대학교 게임공학과'));
    for (const [name,key] of [['대표 프로젝트와 담당 업무','about'],['활동 이력','record'],['GitHub 개발 기록','activity']]) {
      const link=element('a',name);
      link.href='#'+key;
      block.append(link);
    }
    return block;
  }
  const items=leaves(page);
  if (items.length>1) {
    block.append(element('h3',title));
    for (const item of items) {
      const link=element('a');
      link.href='#'+item.id;
      const text=element('span',item.querySelector('h2').textContent);
      text.append(element('small',hints[item.id] || (item.id==='activity' ? $('#totals p')?.textContent : '')));
      link.append(artwork(item),text);
      block.append(link);
    }
  } else {
    const photo=page.querySelector(':scope > img, :scope > figure > img');
    if (photo) block.append(artwork(page));
    const summary=page.id==='activity' ? $('#totals p')?.textContent :
      page.querySelector('.role, p')?.textContent || hints[page.id];
    block.append(element('h3',title),element('p',summary));
    const more=element('a','자세히 보기');
    more.href='#'+page.id;
    block.append(more);
  }
  return block;
}

let shortcut;
function addPreviews(map) {
  const nav=map.querySelector('nav');
  const pane=element('aside');
  pane.className='peek';
  pane.id='peek-'+map.id;
  pane.setAttribute('aria-label','미리보기와 바로가기');
  map.append(pane);
  map.classList.add('explore');
  let active, timer;
  function activate(star) {
    clearTimeout(timer);
    if (active===star) return;
    active?.classList.remove('lit');
    active=star;
    map.style.setProperty('--trace',getComputedStyle(star).getPropertyValue('--tone'));
    map.dataset.preview=star.hash.slice(1);
    active.classList.add('lit');
    const block=previewFor(targetOf(star));
    pane.replaceChildren(block);
    if (moving && !map.hidden) {
      block.animate([{opacity:.15,transform:'translateY(7px)'},{opacity:1,transform:'none'}],
        {duration:300,easing:ease});
    }
  }
  for (const star of nav.querySelectorAll('.star')) {
    const page=targetOf(star);
    const badge=element('em');
    badge.className='badge';
    badge.append(artwork(page));
    star.append(badge);
    if (page.classList.contains('map')) star.querySelector('span').append(element('small',hints[page.id]));
    star.setAttribute('aria-controls',pane.id);
    star.setAttribute('aria-keyshortcuts','ArrowRight');
    star.setAttribute('aria-description','오른쪽 방향키로 미리보기의 바로가기에 진입합니다.');
    // Entering under a stationary cursor during the opening animation is not a selection.
    star.addEventListener('pointermove',event=>{
      if (event.pointerType==='touch' || pane.contains(document.activeElement)) return;
      clearTimeout(timer);
      timer=setTimeout(()=>{ if (!map.hidden) activate(star); },120);
    });
    star.addEventListener('pointerleave',()=>clearTimeout(timer));
    star.addEventListener('focus',()=>activate(star));
    star.addEventListener('keydown',event=>{
      if (event.key==='ArrowRight') {
        event.preventDefault();
        activate(star);
        pane.querySelector('a').focus();
      }
    });
  }
  pane.addEventListener('keydown',event=>{
    if (event.key==='ArrowLeft') {
      event.preventDefault();
      active.focus();
    }
  });
  pane.addEventListener('click',event=>{
    const link=event.target.closest('a');
    if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
      shortcut={from:map.id,to:link.hash};
    }
  });
  activate(nav.querySelector('.star'));
}
const profile=$('#about');
const routes=profile.querySelector('.routes');
const beacons=[...profile.querySelectorAll('.beacon')];
// Connect actual label positions after wrapping, disclosure changes and font loading.
function traceProfile() {
  if (profile.hidden) return;
  const base=profile.getBoundingClientRect();
  const points=beacons.map(mark=>{
    const box=mark.getBoundingClientRect();
    return [box.left-base.left+box.width/2,box.top-base.top+box.height/2];
  });
  const [sun,first,second,third]=points;
  const mobile=matchMedia('(max-width:820px)').matches;
  const bend=([x,y],offset,dy)=>[x+offset,y+dy];
  const elbow=mobile ? bend(sun,13,76) : [first[0]-68,sun[1]-40];
  const joint=mobile ? bend(second,-12,-60) : [first[0]-40,second[1]-76];
  const lines=[
    [sun,elbow,first],
    [first,joint,second],
    [second,bend(third,mobile?10:-26,-42),third]
  ];
  if (!mobile) lines.push([sun,[elbow[0]-25,sun[1]+64],elbow]);
  const svgNS='http://www.w3.org/2000/svg';
  lines.forEach((line,i)=>{
    let path=routes.children[i];
    if (!path) {
      path=document.createElementNS(svgNS,'polyline');
      path.setAttribute('pathLength','100');
      path.dataset.path=i;
      routes.append(path);
    }
    path.setAttribute('points',line.join(' '));
  });
  while (routes.children.length>lines.length) routes.lastChild.remove();
}
// Keep all three summaries readable. Opening one makes its successor available.
const steps=[...profile.querySelectorAll('.milestone')];
let unlocked=0;
function syncSteps() {
  steps.forEach((step,i)=>{
    const summary=step.querySelector('summary');
    const locked=i>unlocked;
    summary.setAttribute('aria-disabled',String(locked));
    summary.tabIndex=locked ? -1 : 0;
    step.classList.toggle('waiting',locked);
    step.classList.toggle('ready',i===unlocked && !step.open);
    step.querySelector('.action').textContent=step.open ? '접기' :
      locked ? '0'+i+' 열람 후' : '펼치기';
  });
  profile.dataset.stage=unlocked;
}
steps.forEach((step,index)=>{
  const summary=step.querySelector('summary');
  summary.addEventListener('click',event=>{
    event.preventDefault();
    if (index>unlocked) return;
    const opening=!step.open;
    const previous=unlocked;
    steps.forEach((item,i)=>item.open=opening && i===index);
    if (opening) unlocked=Math.max(unlocked,Math.min(index+1,steps.length-1));
    syncSteps();
    traceProfile();
    if (!opening) return;
    const rect=summary.getBoundingClientRect();
    if (rect.top<0 || rect.bottom>innerHeight*.72) {
      summary.scrollIntoView({behavior:moving?'smooth':'instant',block:'start'});
    }
    if (!moving) return;
    step.querySelector('.evidence').animate(
      [{opacity:0,transform:'translateY(-8px)'},{opacity:1,transform:'none'}],
      {duration:380,easing:ease});
    if (unlocked>previous) {
      routes.children[unlocked].animate(
        [{strokeDashoffset:100,strokeDasharray:'100 100'},{strokeDashoffset:0,strokeDasharray:'100 100'}],
        {duration:680,easing:ease});
      steps[unlocked].querySelector('.beacon').animate(
        [{scale:.65,opacity:.35},{scale:1.38,filter:'brightness(1.7)'},{scale:1,opacity:1}],
        {duration:650,delay:280,fill:'backwards',easing:ease});
    }
  });
});
syncSteps();
const routeObserver=new ResizeObserver(traceProfile);
routeObserver.observe(profile);
for (const mark of beacons) {
  const item=mark.closest('article,details,.identity');
  routeObserver.observe(item);
  const light=()=>profile.dataset.lit=beacons.indexOf(mark);
  const dim=()=>delete profile.dataset.lit;
  item.addEventListener('pointerenter',light);
  item.addEventListener('pointerleave',dim);
  item.addEventListener('focusin',light);
  item.addEventListener('focusout',dim);
}
document.fonts.ready.then(traceProfile);

profile.addEventListener('click',event=>{
  const link=event.target.closest('a[href^="#"]');
  if (link && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
    shortcut={from:'about',to:link.hash};
  }
});

for (const map of document.querySelectorAll('.map[data-parent]')) addPreviews(map);

function show(initial=false) {
  if (location.hash==='#main') { $('#main').focus(); return; }
  const key=location.hash==='#knowledge' ? 'work' : location.hash.slice(1);
  const section=key.split('/')[0];
  const next=pages.find(p=>p.id===section) || profile;

  $('.fast-about').hidden=next===profile;
  const from=origin?.hash===location.hash ? origin : {x:w/2,y:h/2};
  origin=null;
  for (const effect of current.getAnimations({subtree:true})) {
    if (effect instanceof Animation && effect.effect?.getTiming().iterations !== Infinity) effect.cancel();
  }
  current.hidden=true;
  current=next;
  current.hidden=false;
  if (next===profile) traceProfile();
  draw(performance.now());
  back.hidden=!next.dataset.parent;
  if (shortcut?.to===location.hash) {
    history.replaceState({fromMap:shortcut.from},'');
  }
  shortcut=null;
  const fromMap=history.state?.fromMap;
  const previous=pages.find(page=>page.id===fromMap && page.classList.contains('map'));
  back.href='#'+(fromMap==='about' ? 'about' : previous?.id || next.dataset.parent || 'about');
  document.title=next===profile ? '변준영 · 게임 클라이언트 개발' : next.querySelector('h1,h2').textContent+' · Jun1188';
  scrollTo(0,0);
  if (!initial) {
    next.tabIndex=-1;
    next.focus({preventScroll:true});
  }
  if (!moving || initial) return;
  next.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
    {duration:620,easing:ease});
  for (const star of next.querySelectorAll('.star')) {
    const rect=star.getBoundingClientRect();
    const dx=from.x-rect.left-rect.width/2, dy=from.y-rect.top-rect.height/2+9;
    star.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(.52)',filter:'brightness(3)'},
      {transform:'none',filter:'brightness(1)'}],{duration:920,easing:ease});
    star.querySelector('span').animate([{opacity:0},{opacity:1}],{duration:450,delay:320,fill:'backwards'});
  }
  next.querySelector('nav > svg')?.animate([{opacity:0},{opacity:1}],{duration:680,delay:310,fill:'backwards'});
}
addEventListener('hashchange',()=>show());
addEventListener('keydown',e=>{
  if (e.key!=='Escape') return;
  if (current===profile) {
    const summary=profile.querySelector('details[open] summary');
    if (summary) { summary.click(); summary.focus(); }
    return;
  }
  if (back.hidden) return;
  back.click();
});
show(true);
