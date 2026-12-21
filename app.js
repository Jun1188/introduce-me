const $ = selector => document.querySelector(selector);
const motion = $('#motion');
const back = $('#back');

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.18,.76,.22,1)';
const current=$('.journey');
let moving;


// Use the same annual totals as the calendar refreshed by GitHub Actions.
const years=[...document.querySelectorAll('.activity-years > details')];
function element(tag,text='') {
  const node=document.createElement(tag);
  node.textContent=text;
  return node;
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
  if (!moving || current.hidden) return;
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
// A single orbit stays on screen. Only its focus, nearby stars and caption change.
const orbit=$('.sky-wheel');
const caption=$('.reading-light');
const demo=$('.orbit-demo');
const tree={
  about:['변준영','게임 클라이언트 개발 · 한국공학대학교 게임공학과','atlas'],
  atlas:['경험','게임 개발과 AI 도구, 개발자 교류','work','ai','lead'],
  work:['게임 개발','탱크의 공중 조준부터 윷으로 싸우는 보드게임까지, 조작과 전투 규칙을 설계하고 구현했습니다.','chaos-tank-arena','coredawn','yutochess'],
  ai:['AI 활용','게임 캐릭터의 엉뚱한 답변을 고치고, 여러 PC에서 AI 작업이 겹치지 않도록 도구를 만들었습니다.','cafe','hub','queue'],
  lead:['개발자 교류','학생들이 제작 팀을 꾸릴 수 있도록 게임 개발 동아리를 세웠습니다. 스터디를 운영하고 현업 개발자를 연사로 초청했습니다.','community','events','creating'],
  'chaos-tank-arena':['Chaos Tank Arena','발사 반동으로 떠오른 탱크가 공중에서 다음 표적을 조준합니다. 마우스 위치를 3D 공간의 조준점으로 변환했습니다.'],
  coredawn:['CoreDawn','낮에 광물을 캐고 새벽까지 공장을 지키는 게임입니다. 채굴과 전투를 구현하고 두 달간 팀을 이끌어 Unicon에 출품했습니다.'],
  yutochess:['윷토체스','윷을 던져 이동한 뒤 스킬 세 장 중 하나를 골라 싸웁니다. 전투 규칙과 덱 편집 기능을 설계했습니다.'],
  cafe:['모두의 카페','“이 커피 달아요?”에 커피가 들어 있다고 답하던 손님이 이제 주문한 음료의 단맛을 알려 줍니다.'],
  hub:['AI Hub Lite','게임이 멈춘 원인을 찾을 때 오류 덤프와 프레임별 렌더링 기록을 한 앱에서 살펴볼 수 있게 했습니다.'],
  queue:['Queue Core','여러 PC가 같은 작업을 맡지 않도록 담당자와 만료 시각을 기록합니다. 인계할 때는 마지막 완료 기록을 대조합니다.'],
  community:['동아리 운영','약 20명으로 시작해 회원 약 50명 규모로 키웠습니다. 동아리원들이 개발 현장을 볼 수 있도록 네오플과 NC 탐방을 주선했습니다.'],
  events:['현업 교류','학생들이 현업 개발자에게 게임 제작 경험을 직접 들을 수 있도록 연사를 섭외하고 온라인 컨퍼런스 ID_con을 열었습니다.'],
  creating:['멘토링','C++ 멘토링에서는 짧은 코드를 함께 읽고 실행 결과를 먼저 예측한 뒤, 실제로 값이 어떻게 바뀌는지 확인합니다.'],
  foundation:['동아리 창립','함께 게임을 만들 동료를 찾던 학생 약 20명과 게임 개발 동아리 IDIOTS를 세웠습니다.'],
  network:['대학 연합','IDIOTS의 UNIDEV 합류를 주선했습니다. 학교 대표와 행사팀 임원으로 대학 연합 게임잼 UniJam과 전시회 Unicon을 기획했습니다.'],
  record:['활동 이력','동아리 창립과 대학 연합 활동, 행사 운영','foundation','network','events'],
  activity:['GitHub 개발 기록','공개 프로필 기여 수 · 커밋, PR, 이슈 등'],
  contact:['링크','게임과 도구의 소스는 GitHub에, 동아리의 작품과 행사는 IDIOTS에 모았습니다.']
};
// Keep the role separate from the one example in the reading area.
const context={
  work:'클라이언트 프로그래밍 · 게임 기획',
  ai:'게임 대화 · AI 개발 도구',
  lead:'DevRel · IDIOTS 창립자·회장',
  'chaos-tank-arena':'C++ · OpenGL · 120Hz 물리 시뮬레이션',
  coredawn:'Unity · C# · 팀장 겸 개발자',
  yutochess:'Python · Pico2D · 게임 기획',
  cafe:'게임인재원 AI 해커톤 · 캐릭터 대화 구현',
  hub:'Windows · Electron · 디버깅 도구',
  queue:'Python · 분산 작업 관리',
  community:'IDIOTS · 게임 개발 동아리 창립자·회장',
  events:'IDIOTS · 컨퍼런스 기획 및 연사 섭외',
  creating:'C++ · 수학 멘토',
  foundation:'2024 · 한국공학대학교',
  network:'2025 · UNIDEV'
};
const details={
  'chaos-tank-arena':'물리 연산을 초당 120번으로 고정했습니다. 회전한 두 물체의 충돌은 15개 축에 투영해 판정하고, 마우스 좌표를 역투영해 조준점을 구했습니다.',
  cafe:'“이 커피 달아요?”에 “커피가 들어가요”라고 답하던 오류를 고쳤습니다. 재료명보다 ‘달아요’를 먼저 감지해 주문한 음료의 당도를 조회합니다.',
  community:'약 50명의 회원이 활동하는 게임 개발 동아리입니다. 졸업생을 포함한 약 80명이 Discord에서 교류하고, 대학 연합 UNIDEV에도 합류했습니다.',
  coredawn:'낮에 캔 광물로 공장을 확장하고 방어선을 세웁니다. 채굴과 전투를 구현하면서 팀 일정과 회의를 맡아 두 달 만에 Unicon 시연까지 진행했습니다.',
  yutochess:'말의 위치와 스킬 덱, 라운드 보상을 데이터로 분리했습니다. Python 게임과 HTML 버전이 같은 규칙을 읽도록 구현했습니다.',
  queue:'작업을 진행하는 PC만 점유 기한을 연장합니다. 다른 PC가 이어받을 때 인계 버전과 완료 기록을 대조해 이미 끝낸 일을 걸러 냅니다.',
  creating:'매 학기 C++ 멘토로 참여했습니다. AI가 작성한 코드도 학생이 직접 오류를 찾고 검토할 수 있도록 실습 자료를 만들었습니다.',
  events:'게임 개발자들을 연사로 초청해 온라인 컨퍼런스 ID_con을 열었습니다. UniJam과 PlayX4에서는 스태프로, GXG에서는 인솔과 안내를 맡았습니다.',
  hub:'RenderDoc으로 한 프레임이 그려진 과정을 확인하고, PresentMon으로 프레임 사이의 지연을 찾습니다. AI 작업도 대기 중인지 완료됐는지 구분해 표시합니다.'
};
const source={
  'chaos-tank-arena':'Chaos_Tank_Arena_OpenGL/commit/d75890aef',
  coredawn:'CoreDawn',yutochess:'2DGP26_TermProj-Yutochess/commit/6d5df6f47',
  cafe:'ai-hack-gameJam/commit/96c373f4e',hub:'ai-hub-public',queue:'shared-context-public'
};
const parent={activity:'contact',record:'activity',contact:'about'};
for(const [id,row] of Object.entries(tree)) {
  for(const child of row.slice(2)) parent[child]??=id;
}
const hubPoint=$('.focus-star');
// Line marks stay legible when the star behind them dims.
const marks={
  work:'M2 16 16 2 30 16 16 30Z M8 16h5m-2.5-2.5v5 M21 14v1m2 2v1',
  ai:'M16 2 29 24H3Z M16 29 3 8h26Z',
  lead:'M16 3 3 16 16 29 29 16Z M9 17l7-7 7 7-7 6Z',
  'chaos-tank-arena':'M4 16a12 12 0 1 0 24 0 12 12 0 1 0-24 0 M16 1v9m0 12v9M1 16h9m12 0h9',
  coredawn:'M2 21h28M7 18a9 9 0 0 1 18 0M10 25h12M16 2v4M4 7l3 3m21-3-3 3',
  yutochess:'M2 16 16 2 30 16 16 30Z M9 9l14 14m0-14L9 23',
  cafe:'M4 13h20v5a10 9 0 0 1-20 0Z M24 14h2a4 4 0 0 1-3 8 M10 9q4-2 0-6m7 6q4-2 0-6',
  hub:'M5 16 16 5l11 11-11 11Z M2 12V4h8m12 0h8v8M2 20v8h8m12 0h8v-8',
  queue:'M2 10 16 3 30 10 16 17Z M2 16l14 7 14-7M2 22l14 7 14-7',
  community:'M16 3 3 24h26Z M16 3v13L3 24m13-8 13 8',
  events:'M3 13h7l14-9v24l-14-9H3Z M10 13v6l3 8H8l-3-8m23-8q4 5 0 10',
  creating:'M16 10Q9 5 2 7v17q7-2 14 3 7-5 14-3V7q-7-2-14 3v17'
};
function emblem(id){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  const icon=document.createElementNS(svg.namespaceURI,'path');
  svg.setAttribute('viewBox','0 0 32 32');
  svg.setAttribute('aria-hidden','true');
  icon.setAttribute('d',marks[id]||'M2 16 16 2 30 16 16 30Z');
  svg.append(icon);
  return svg;
}
const plane=$('.orbit-plane');
const rings=$('.orbit-rings');
const path=$('.orbit-path');
// One square viewBox. All positions and both ends of the arc share its radius.
const radius=Number($('.orbit-track').getAttribute('r'));
function layout(id,count) {
  const upper=id==='atlas'||id==='record';
  const [cx,cy]=count<2?[50,50]:upper?[18,17]:[18,83];
  const pointAt=angle=>{
    const rad=angle*Math.PI/180;
    return [cx+radius*Math.cos(rad),cy+radius*Math.sin(rad)];
  };
  const first=upper?17:-77;
  const positions=count<2?[[cx,cy]]:Array.from({length:count},(_,i)=>pointAt(first+i*60/(count-1)));
  plane.style.setProperty('--cx',cx+'%');
  plane.style.setProperty('--cy',cy+'%');
  rings.setAttribute('transform','translate('+cx+' '+cy+')');
  if(count>1){
    const start=pointAt(first-14), end=pointAt(first+74);
    path.setAttribute('d','M'+start.join(' ')+' A'+radius+' '+radius+' 0 0 1 '+end.join(' '));
  }
  return positions;
}
let key, cards=[], chosen, expandedDemo, revision=0;
const figures=new Map([...document.querySelectorAll('main section.scene')].map(page=>[page.id,page.querySelector('figure')]));
function putLink(text,url) {
  const a=element('a',text);
  a.href=url;
  caption.append(a);
}
function describe(id) {
  if(chosen===id) return;
  chosen=id;
  const [name,summary]=tree[id];
  for(const card of cards) {
    const active=card.dataset.key===id;
    card.classList.toggle('chosen',active);
    if(active) card.setAttribute('aria-current','true');
    else card.removeAttribute('aria-current');
  }
  const title=element('h1',name);
  const copy=element('p',id===key ? details[id]??summary : summary);
  caption.replaceChildren(title,copy);
  if(context[id]) caption.prepend(element('small',context[id]));
  if (key==='about') {
    caption.append(element('small','별을 눌러 시작'));
  } else if(!cards.length) {
    if(source[id]) putLink('구현 코드 ↗','https://github.com/Jun1188/'+source[id]);
    if(id==='chaos-tank-arena') putLink('기술 문서','projects/chaos-tank-arena.html');
    if(id==='activity') {
      putLink('활동 이력','#record');
      let index=0;
      const switchYear=element('button');
      function changeYear(){
        const year=years[index];
        copy.textContent=year.querySelector('summary').textContent+' · '+year.querySelector('.note').textContent;
        index=(index+1)%years.length;
        switchYear.textContent=years[index].querySelector('summary').textContent.slice(0,5)+' 보기';
      }
      if(years.length) changeYear();
      if(years.length>1) {
        switchYear.onclick=changeYear;
        caption.append(switchYear);
      }
      putLink('GitHub ↗','https://github.com/Jun1188');
    }
    if(id==='contact') {
      putLink('GitHub ↗','https://github.com/Jun1188');
      putLink('IDIOTS ↗','https://jun1188.github.io/idiots/');
      putLink('GitHub 기여','#activity');
    }
    if(id==='community') putLink('대학 연합 활동','#network');
    if(['events','network','foundation','community'].includes(id)) putLink('동아리 기록 ↗','https://jun1188.github.io/idiots/');
  }
  if (moving) caption.animate([{opacity:.15,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:320,easing:ease});
}
function point(node) {
  const rect=node.getBoundingClientRect();
  return {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
}
function renderOrbit(initial=false) {
  if(location.hash==='#main' && key) return;
  const [hash,previewKey]=location.hash.slice(1).split('/');
  const next=Object.hasOwn(tree,hash)?hash:(['games','knowledge'].includes(hash)?'work':hash==='tools'?'ai':'about');
  const previous=key;
  const incoming=cards.find(b=>b.dataset.key===next);
  const start=point(incoming||hubPoint);
  const startSize=(incoming||hubPoint).getBoundingClientRect().width;
  const tick=++revision;
  if (!initial && moving && !caption.hidden) {
    const ghost=caption.cloneNode(true);
    ghost.classList.add('fading-copy');
    ghost.inert=true;
    ghost.setAttribute('aria-hidden','true');
    ghost.style.cssText='position:absolute;pointer-events:none;left:'+caption.offsetLeft+'px;top:'+caption.offsetTop+'px;width:'+caption.offsetWidth+'px';
    current.append(ghost);
    ghost.animate([{opacity:1},{opacity:0,transform:'translateY(-8px)'}],{duration:180,easing:ease}).finished.then(()=>ghost.remove(),()=>ghost.remove());
  }
  if(incoming && moving && !initial) flash(start);
  for(const card of cards) {
    if(!moving || card===incoming || previous==='about') card.remove();
    else {
      orbit.append(card);
      card.inert=true;
      card.removeAttribute('href');
      card.animate([{opacity:1},{opacity:0,scale:.75}],{duration:230,easing:ease,fill:'forwards'}).finished.then(()=>card.remove(),()=>card.remove());
    }
  }
  cards=[];
  key=next;
  chosen=null;
  expandedDemo=false;
  demo.replaceChildren();
  demo.hidden=true;
  const branches=tree[key].slice(2);
  const entry=key==='about';
  document.body.dataset.view=entry?'arrival':branches.length?'selection':'detail';
  orbit.dataset.layout=entry?'start':branches.length?'branch':'end';
  back.hidden=entry;
  if(previous && (tree[previous].slice(2).includes(key) || (previous==='community'&&key==='network'))) parent[key]=previous;
  back.href='#'+(parent[key]||'about');
  $('.fast-about').hidden=entry||key==='contact';
  const label=tree[key][0];
  const oldPhoto=hubPoint.querySelector('img');
  if(oldPhoto) oldPhoto.remove();
  const photo=figures.get(key)?.querySelector('img');
  if(photo) {
    const img=photo.cloneNode();
    img.loading='eager';
    img.alt='';
    hubPoint.append(img);
    if(moving) img.animate([{opacity:0,scale:.72},{opacity:1,scale:1}],{duration:560,delay:120,fill:'backwards',easing:ease});
  }
  document.title=label+' · Jun1188';
  hubPoint.disabled=entry;
  hubPoint.setAttribute('aria-label','이전 단계로 돌아가기');
  hubPoint.onclick=()=>back.click();
  for(const animation of plane.getAnimations()) animation.cancel();
  const positions=layout(key,branches.length);
  caption.hidden=false;
  for(const animation of path.getAnimations()) animation.cancel();
  if(moving && !entry && branches.length) {
    path.animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:780,delay:initial?0:160,easing:'ease-in-out',fill:'backwards'});
  }
  for(const [i,child] of branches.entries()){
    const [x,y]=positions[i];
    const star=element('a');
    star.className='orbit-choice';
    star.dataset.key=child;
    star.href='#'+child;
    star.style.left=x+'%';
    star.style.top=y+'%';
    star.style.setProperty('--phase',(-1.2*i)+'s');
    star.append(element('i'),element('span',entry?'시작':tree[child][0]));
    if(!entry) star.prepend(emblem(child));
    plane.append(star);
    cards.push(star);
    const preview=()=>{if(revision===tick&&!entry) describe(child);};
    star.onpointermove=e=>{if(e.pointerType!=='touch')preview();};
    star.onfocus=preview;
    if(moving&&!entry) {
      star.animate([
        {opacity:0,transform:'scale(.42)'},{opacity:1,transform:'scale(1.06)',offset:.72},
        {opacity:1,transform:'scale(1)'}
      ],{delay:(initial?0:160)+130+i*245,duration:380,easing:ease,fill:'backwards'});
    }
  }
  const selected=[previewKey,previous].find(id=>branches.includes(id));
  describe(entry?key:selected||branches[0]||key);
  if(!branches.length && figures.get(key)) {
    const fig=figures.get(key);
    const trigger=element('button',key==='cafe'?'수정 전후 비교':'시연 보기');
    trigger.onclick=()=>{
      expandedDemo=true;
      caption.hidden=true;
      demo.hidden=false;
      demo.replaceChildren(fig);
      trigger.hidden=true;
      if(moving) demo.animate([{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:400,easing:ease});
      demo.focus({preventScroll:true});
    };
    caption.append(trigger);
  }
  // Measure after the caption and links settle into their grid rows.
  if(moving&&!initial) {
    const end=point(hubPoint);
    // Convert viewport measurements to local coordinates, including an in-flight demo zoom.
    const zoom=orbit.getBoundingClientRect().width/orbit.offsetWidth;
    const dx=(start.x-end.x)/zoom, dy=(start.y-end.y)/zoom;
    const scale=startSize/hubPoint.getBoundingClientRect().width;
    plane.animate([
      {transform:'translate('+dx+'px,'+dy+'px) scale('+scale+')'},
      {transform:'none'}
    ],{duration:720,easing:ease});
  }
  if(moving&&!initial) caption.animate([{opacity:0},{opacity:1}],{duration:300,delay:165,fill:'backwards'});
  if(initial && moving) {
    orbit.animate([{opacity:.4,transform:'scale(.88)'},{opacity:1,transform:'scale(1)'}],{duration:960,easing:ease});
  }
  if(!initial) {
    current.focus({preventScroll:true});
    scrollTo(0,0);
  }
}
function closeDemo(){
  if(!expandedDemo)return;
  expandedDemo=false;
  demo.hidden=true;
  caption.hidden=false;
  const trigger=caption.querySelector('button');
  trigger.hidden=false;
  trigger.focus();
}
back.onclick=event=>{if(expandedDemo){event.preventDefault();closeDemo();}};
addEventListener('keydown',event=>{
  if(event.key==='Escape'&&!back.hidden)back.click();
});
addEventListener('hashchange',()=>renderOrbit());
$('#main').hidden=true;
current.hidden=false;
$('.skip').onclick=e=>{e.preventDefault();current.focus();};
renderOrbit(true);
