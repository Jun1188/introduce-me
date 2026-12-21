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
  atlas:['경험','게임 개발부터 커뮤니티 운영까지.','work','ai','lead'],
  work:['게임 개발','C++로 충돌과 조준을 구현하고 Unity 프로젝트를 이끌었습니다.','chaos-tank-arena','coredawn','yutochess'],
  ai:['AI 활용','게임 속 대화와 개발 도구에 AI를 적용했습니다.','cafe','hub','queue'],
  lead:['커뮤니티','약 20명과 IDIOTS를 창립하고 현업 개발자를 초청해 ID_con을 열었습니다.','community','events','creating'],
  'chaos-tank-arena':['Chaos Tank Arena','C++ · OpenGL  /  120Hz 물리와 15축 충돌 판정, 역투영 조준을 구현했습니다.'],
  coredawn:['CoreDawn','Unity · C#  /  채굴과 전투를 구현하고 두 달간 팀을 이끌어 Unicon에서 시연했습니다.'],
  yutochess:['윷토체스','Python · Pico2D  /  윷으로 움직인 뒤 세 장 중 한 스킬을 고르는 전투와 덱 편집을 설계했습니다.'],
  cafe:['모두의 카페','게임인재원 AI 해커톤에서 손님의 질문에 주문과 음료 속성을 근거로 답하도록 대화 로직을 고쳤습니다.'],
  hub:['AI Hub Lite','선택한 소스와 오류 덤프를 분석하고 AI 작업의 대기·완료 상태를 구분하는 Windows 도구입니다.'],
  queue:['Queue Core','여러 PC에서 같은 일을 가져가지 않도록 Python으로 작업 점유와 인계 기록을 관리합니다.'],
  community:['IDIOTS','창립자·회장으로 회원 약 50명의 동아리를 운영하고 UNIDEV 합류와 네오플·NC 탐방을 주선했습니다.','foundation','network'],
  events:['행사 운영','ID_con 연사를 직접 섭외했습니다. UniJam·PlayX4 스태프와 GXG 인솔·안내도 맡았습니다.'],
  creating:['멘토링','C++와 수학 멘토로 활동하며 AI 개발 도구와 코드 리뷰 교육 자료를 만들었습니다.'],
  foundation:['2024 · 창립','스터디에서 만난 동료가 제작 팀을 꾸릴 수 있도록 게임 개발 동아리를 설립했습니다.'],
  network:['2025 · UNIDEV','학교 대표자와 행사팀 임원으로 UniJam과 Unicon을 함께 기획했습니다.'],
  record:['활동 이력','동아리 창립에서 대학 연합과 행사 운영까지.','foundation','network','events'],
  activity:['GitHub 개발 기록','공개 프로필 기여 수 · 커밋, PR, 이슈 등'],
  contact:['링크','소스와 활동 아카이브를 확인할 수 있습니다.']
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
const positions={1:[[50,50]],2:[[67,20],[65,78]],3:[[49,13],[78,44],[61,83]]};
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
  for(const card of cards) card.classList.toggle('chosen',card.dataset.key===id);
  const title=element('h1',name);
  const copy=element('p',summary);
  caption.replaceChildren(title,copy);
  if (key==='about') {
    caption.append(element('small','별을 눌러 시작'));
  } else if (cards.length && id!==key) {
    caption.append(element('small',tree[key][0]+'  ·  '+(tree[key].indexOf(id)-1)+' / '+cards.length));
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
    if(id==='events'||id==='network'||id==='foundation') putLink('동아리 기록 ↗','https://jun1188.github.io/idiots/');
  }
  if (moving) caption.animate([{opacity:.15,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:320,easing:ease});
}
function point(node) {
  const rect=node.getBoundingClientRect();
  return {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
}
function renderOrbit(initial=false) {
  if(location.hash==='#main' && key) return;
  const hash=location.hash.slice(1).split('/')[0];
  const next=Object.hasOwn(tree,hash)?hash:(['games','knowledge'].includes(hash)?'work':hash==='tools'?'ai':'about');
  const previous=key;
  const incoming=cards.find(b=>b.dataset.key===next);
  const start=point(incoming||hubPoint);
  const startSize=(incoming||hubPoint).getBoundingClientRect().width;
  const tick=++revision;
  const returning=tree[next].slice(2).includes(previous);
  const oldCenter=point(hubPoint);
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
    if(!moving || card===incoming) card.remove();
    else {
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
  if(previous && tree[previous].slice(2).includes(key)) parent[key]=previous;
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
  for(const animation of hubPoint.getAnimations()) animation.cancel();
  const end=point(hubPoint);
  if(moving&&!initial) {
    hubPoint.animate([
      {transform:'translate('+(start.x-end.x)+'px,'+(start.y-end.y)+'px) scale('+(startSize/hubPoint.offsetWidth)+')'},
      {transform:'none'}
    ],{duration:700,easing:ease});
  }
  for(const [i,child] of branches.entries()){
    const [x,y]=positions[branches.length][i];
    const star=element('a');
    star.className='orbit-choice';
    star.dataset.key=child;
    star.href='#'+child;
    star.style.left=x+'%';
    star.style.top=y+'%';
    star.style.setProperty('--phase',(-1.2*i)+'s');
    star.append(element('i'),element('span',entry?'시작':tree[child][0]));
    orbit.append(star);
    cards.push(star);
    const preview=()=>{if(revision===tick&&!entry) describe(child);};
    star.onpointermove=e=>{if(e.pointerType!=='touch')preview();};
    star.onfocus=preview;
    const stop=point(star);
    const from=returning&&child===previous?oldCenter:end;
    if(moving&&!entry) star.animate([
      {opacity:0,transform:'translate('+(from.x-stop.x)+'px,'+(from.y-stop.y)+'px) scale(.35)'},
      {opacity:1,transform:'none'}
    ],{delay:initial?0:240+i*95,duration:640,easing:ease,fill:'backwards'});
  }
  const path=$('.orbit-path');
  path.setAttribute('d',entry?'M50 50':branches.length===3?'M28 46 Q25 11 49 13 Q75 14 78 44 Q81 67 61 83':branches.length===2?'M28 46 Q36 16 67 20 Q88 54 65 78':'M28 46 Q49 22 68 46');
  if(moving) path.animate([{strokeDashoffset:100},{strokeDashoffset:0}],{duration:970,easing:ease});
  describe(entry?key:branches.includes(previous)?previous:branches[0]||key);
  if(!branches.length && figures.get(key)) {
    const fig=figures.get(key);
    const trigger=element('button','시연 보기');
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
  caption.hidden=false;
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
