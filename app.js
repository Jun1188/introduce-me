const $ = selector => document.querySelector(selector);
const motion = $('#motion');
const back = $('#back');

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.18,.76,.22,1)';
const current=$('.journey');
let moving, finishArrival=null;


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
  dust = Array.from({length: Math.min(160, Math.round(w*h/7500))}, () =>
    [Math.random()*w, Math.random()*h, Math.random()**4 + .32, Math.random()*6.28]);
  draw(performance.now());
}
function draw(now) {
  cancelAnimationFrame(frame);
  ctx.clearRect(0,0,w,h);
  ctx.globalCompositeOperation = 'lighter';
  ctx.fillStyle = '#cae7ff';
  for (const [x,y,r,phase] of dust) {
    ctx.globalAlpha = .22 + .13*Math.sin(phase + (moving ? now*.0005 : 0));
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
    ctx.fill();
  }
  ctx.strokeStyle = '#a7dcff';
  for (let i=waves.length-1; i>=0; --i) {
    const {x,y,start,big,arrival} = waves[i];
    const t = (now-start)/(arrival ? 520 : big ? 1100 : 780);
    if (t>=1) { waves.splice(i,1); continue; }
    if(arrival){
      // A single local ring follows the star, rather than a large wave from
      // the arbitrary point inside its generous invisible hit area.
      ctx.globalAlpha=.28*(1-t)**1.6;
      ctx.lineWidth=1.4;
      ctx.strokeStyle='#c5eaff';
      ctx.beginPath();
      ctx.arc(x,y,arrival*(.48+.52*(1-(1-t)**2)),0,Math.PI*2);
      ctx.stroke();
      ctx.strokeStyle='#a7dcff';
      continue;
    }
    const radius = (big ? Math.min(380,Math.hypot(w,h)*.58) : 125)*(1-(1-t)**3);
    ctx.globalAlpha = (big ? .78 : .42)*(1-t)**1.55;
    ctx.lineWidth = big ? 2.1 : 1.4;
    ctx.beginPath();
    ctx.arc(x,y,Math.max(0,radius),0,Math.PI*2);
    ctx.stroke();
    if(big && t>.1){
      ctx.globalAlpha=.35*(1-t)**1.7;
      ctx.lineWidth=1.1;
      ctx.beginPath();ctx.arc(x,y,radius*.73,0,Math.PI*2);ctx.stroke();
    }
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
    finishArrival?.();
    document.querySelectorAll('.burst').forEach(node=>node.remove());
    for (const effect of current.getAnimations({subtree:true})) effect.cancel();
  }
  document.body.classList.toggle('motion-off',!enabled);
  document.body.classList.toggle('motion-on',enabled);
  motion.textContent=enabled ? '모션 끄기' : '모션 켜기';
  motion.setAttribute('aria-pressed',String(enabled));
  waves.length=trail.length=0;
  draw(performance.now());
}
resize();
setMotion(true);
motion.onclick=()=>setMotion(!moving);
reduced.onchange=()=>setMotion(!reduced.matches);

const fullscreenButton=$('#fullscreen');
const fullscreenHint=$('#fullscreen-hint');
let autoFullscreenAttempted=false, fullscreenPending=false, fullscreenHintTimer, lastFullscreenExit=-Infinity;
const fullscreenSupported=Boolean(document.fullscreenEnabled && document.documentElement.requestFullscreen);
fullscreenButton.hidden=!fullscreenSupported;
function syncFullscreen(){
  const active=Boolean(document.fullscreenElement);
  fullscreenButton.textContent=active?'전체화면 끄기':'전체화면으로 보기';
  fullscreenButton.setAttribute('aria-pressed',String(active));
  clearTimeout(fullscreenHintTimer);
  fullscreenHint.hidden=!active;
  if(active){
    fullscreenHint.textContent=matchMedia('(pointer:coarse)').matches?'전체화면 끄기 버튼으로 종료할 수 있습니다.':'ESC를 누르면 전체화면을 종료할 수 있습니다.';
    fullscreenHintTimer=setTimeout(()=>{fullscreenHint.hidden=true;},3200);
  }else{
    lastFullscreenExit=performance.now();
  }
}
function enterFullscreen(){
  if(!fullscreenSupported||document.fullscreenElement||fullscreenPending)return;
  fullscreenPending=true;
  // Native fullscreen must be requested synchronously from a trusted gesture.
  try {
    Promise.resolve(document.documentElement.requestFullscreen()).catch(()=>{}).finally(()=>{fullscreenPending=false;});
  } catch {
    fullscreenPending=false;
  }
}
function startFullscreen(event){
  if(autoFullscreenAttempted||!event.isTrusted||event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  autoFullscreenAttempted=true;
  enterFullscreen();
}
fullscreenButton.onclick=()=>{
  autoFullscreenAttempted=true;
  if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
  else enterFullscreen();
};
document.addEventListener('fullscreenchange',syncFullscreen);
// The first star's existing click animation runs in the same user gesture;
// the capture phase requests fullscreen before that animation or hash change.
document.addEventListener('click',event=>{
  if(event.button===0&&event.target.closest?.('.sky-wheel[data-layout=start] .orbit-choice'))startFullscreen(event);
},true);
addEventListener('resize',resize);
document.addEventListener('visibilitychange',()=>draw(performance.now()));
addEventListener('pointerdown',e=>{
  if(moving&&!current.hidden&&e.isPrimary&&e.button===0){
    const star=e.target.closest('.orbit-choice,.focus-star');
    const firstStar=star?.matches('.sky-wheel[data-layout=start] .orbit-choice');
    if(!firstStar){
      waves.push({x:e.clientX,y:e.clientY,start:performance.now(),big:Boolean(star)});
      if(waves.length>20)waves.shift();
    }
    if(star&&!firstStar){
      const light=star.querySelector('i');
      light?.animate([{scale:'.9',opacity:.8},{scale:'1.3',opacity:1,offset:.32},{scale:'1',opacity:.8}],{duration:550,easing:ease});
    }
  }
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
  if (held && time-lastWave > 180) {
    waves.push({x,y,start:time});
    lastWave=time;
  }
});

// A single orbit stays on screen. Only its focus, nearby stars and caption change.
const orbit=$('.sky-wheel');
const caption=$('.reading-light');
const demo=$('.orbit-demo');
const tree={
  about:['변준영','UX가 좋은 게임을 기획하고 개발합니다','atlas'],
  profile:['변준영','한국공학대학교 게임공학과에 재학 중이며 C++와 Unity로 게임을 개발합니다.'],
  atlas:['경험','게임 개발, AI 협업과 기획 경험을 소개합니다.','work','ai','lead'],
  work:['게임 개발','직접 개발한 게임 네 편을 소개합니다.','coredawn','chaos-tank-arena','yutochess','cafe'],
  ai:['AI 활용','로그 기반 협업과 직접 만든 개발 도구를 소개합니다.','collaboration-case','hub'],
  'collaboration-case':['로그 기반 협업','여러 AI가 코드를 교차 검토해 오류를 찾고, 발생 상황과 해결 방법을 개발 로그에 남겨 다음 AI가 같은 문제를 다시 조사하지 않고 작업을 이어가도록 했습니다.'],
  lead:['기획·협업 능력','IDIOTS를 창립하고 행사 기획과 멘토링을 맡았습니다.','programs','community','creating'],
  programs:['행사 기획','ID CUP을 기획하고 온라인 컨퍼런스 ID_con을 개최했습니다.','cup','conference'],
  conference:['ID_con','2026년 여름 현업 개발자를 직접 섭외해 온라인 컨퍼런스를 개최했습니다.'],
  cup:['ID CUP','동아리 구성원이 개발한 게임을 출품하고 현업자의 피드백을 받을 수 있도록 내부 공모전을 기획했습니다.'],
  'chaos-tank-arena':['Chaos Tank Arena','탱크를 조종해 아레나에서 적과 전투하는 3D 액션 게임입니다.'],
  coredawn:['CoreDawn','낮에는 광물을 채굴하고 기지를 확장하며 밤에는 적의 공격을 막는 1인칭 디펜스 게임입니다.'],
  yutochess:['윷토체스','윷놀이에 덱빌딩과 보드 전투를 결합한 2D 전략 게임입니다.'],
  cafe:['모두의 카페','카페 직원이 되어 손님과 대화하고, 주문한 음료를 추리해 만드는 게임입니다.'],
  hub:['AI Hub','여러 AI 개발 도구와 작업 기록을 한곳에서 관리하고 PC나 AI가 바뀌어도 개발을 이어갈 수 있도록 만든 Windows 앱입니다.'],
  community:['동아리 운영','2024년 게임 개발 동아리 IDIOTS를 창립하고 회장을 맡았습니다. Discord 구성원을 약 30명에서 약 80명으로 늘렸습니다.'],
  events:['행사 운영','기업 탐방과 현업자 교류를 주선하고 연합 행사에서 운영과 스태프 인솔을 맡았습니다.'],
  creating:['멘토링','C++와 수학을 지도하며 어려운 개념을 이해하기 쉽게 전달하는 역량을 길렀습니다.'],
  foundation:['동아리 창립','2024년 게임을 함께 만들고 공부할 동료를 모아 IDIOTS를 창립했습니다.'],
  network:['대학 연합','다른 대학의 게임개발 동아리와 교류하여 UNIDEV 합류를 주선했습니다.'],
  record:['활동 이력','동아리와 연합 활동의 주요 이력입니다.','foundation','network','events'],
  activity:['GitHub 개발 기록','GitHub 공개 프로필에 기록된 연도별 기여 수입니다.'],
  contact:['링크','프로젝트 저장소와 동아리 홈페이지를 확인할 수 있습니다.']
};
// Keep the role separate from the one example in the reading area.
const context={
  about:'게임개발자',
  profile:'게임 클라이언트 개발',
  cup:'섭외 대상',
  'chaos-tank-arena':'C++ · OpenGL · 120Hz 물리',
  coredawn:'Unity · C# · 팀장',
  yutochess:'1인 개발 · AI 활용',
  cafe:'게임인재원 AI 해커톤',
  hub:'개인 도구 · Electron · MCP',
  community:'게임 개발 동아리 창립자·회장',
  programs:'IDIOTS',
  conference:'온라인 컨퍼런스',
  foundation:'2024 · 한국공학대학교',
  network:'2025 · UNIDEV'
};
const details={
  cup:'게임 공모전을 기획하고 블루 아카이브 총괄 PD, 2K 서버 개발자, 인디게임 ‘중력미로’ 대표, 게임 기획 교수님께 직접 섭외를 요청했습니다.',
  conference:'2026년 여름 2K·넥슨 개발자와 인디게임 ‘중력미로’ 대표를 직접 섭외해 온라인 컨퍼런스를 주관했습니다.',
  foundation:'2024년 게임개발 동아리 IDIOTS를 설립했습니다. 회장으로 팀 프로젝트와 교류 활동을 주관하고 기업 탐방과 자체 행사를 기획했습니다.',
  network:'IDIOTS의 UNIDEV 합류를 주선했습니다. 학교 대표자와 행사팀 임원으로 게임잼 UniJam과 전시회 UNICON 기획에 참여했습니다.',
  profile:'한국공학대학교 게임공학과에 재학 중입니다. 게임을 개발하고, AI 개발 도구를 만들며, 게임개발 동아리 IDIOTS를 운영해 왔습니다.',
  'chaos-tank-arena':'탱크를 조종해 적과 교전하는 3D 액션 게임입니다. 회전 점프와 공중 슬로 모션 조준이 특징이며, C++와 OpenGL로 팀 개발했습니다. 저는 게임 로직과 물리, 적 AI를 담당했습니다.',
  cafe:'카페 직원이 되어 손님과 대화하고 필요한 단서를 모아 음료를 만드는 게임입니다. Unity로 4명이 개발했으며, 저는 주문 정보를 대화와 연결하는 AI 로직을 담당했습니다.',
  community:'2024년 IDIOTS를 창립하고 회장으로 동아리의 운영 기반을 만들었습니다. Discord 구성원은 약 30명에서 졸업생을 포함해 약 80명으로 늘었습니다.',
  coredawn:'낮에 광물을 채굴하고 생산 시설과 방어선을 구축한 뒤 밤마다 몰려오는 적을 막는 1인칭 디펜스 게임입니다. 팀장으로 두 달간 개발을 이끌고 채굴과 전투 시스템을 구현했습니다.',
  yutochess:'윷을 던져 보드를 이동하고, 적을 만나면 덱으로 전투하는 2D 전략 게임입니다. 라운드 보상으로 덱을 강화합니다. 행동 트리로 UI 입력을 제어하고, 게임마스터가 진행 상황에 맞춰 적 배치나 회복 등을 결정하도록 했습니다.',
  creating:'2025~2026년 매 학기 C++ 전공 멘토링과 매년 선형대수학, 이산수학, 대학수학 멘토링을 진행했습니다. 멘티의 이해 수준에 맞게 설명하고, 어려운 문제를 단계별로 풀어가는 소통 역량을 길렀습니다.',
  events:'네오플·NC 기업 탐방과 현업자 네트워킹을 주선했습니다. UniJam 게임잼과 PlayX4 연합 부스를 운영했고, GXG에서는 스태프를 인솔하고 현장 안내를 맡았습니다.',
  hub:'AI마다 작업 기록이 나뉘어 개발 맥락을 반복해서 전달해야 하는 문제를 해결하고자 Windows용 AI Hub를 만들었습니다. 여러 AI 도구를 연동해 작업 인계, 공유 메모리 검색, 시스템 디버깅과 리소스 관리를 한곳에서 수행할 수 있습니다.',
};
const source={
  'chaos-tank-arena':'Chaos_Tank_Arena_OpenGL',
  coredawn:'CoreDawn',yutochess:'2DGP26_TermProj-Yutochess'
};
const caseLinks={
  'collaboration-case':[['모두의 카페 · 교차 검토','projects/cafe.html#ai-dialogue'],['Chaos Tank Arena · 개발 로그','projects/chaos-tank-arena.html#jump-wall-case'],['윷토체스 · 작업 인계','projects/yutochess.html#handoff-case']],
  profile:[['활동 이력','#record'],['개발 기록','#activity'],['관련 링크','#contact']],
  cafe:[['기술 문서','projects/cafe.html'],['GitHub ↗','ai-hack-gameJam']],
  conference:[['행사 운영 기록','#events']],
  community:[['행사 운영','#events'],['대학 연합 활동','#network']],
  hub:[['기술 문서','projects/ai-hub.html'],['GitHub (공개판) ↗','ai-hub-public']]
};
const parent={profile:'about',activity:'contact',record:'activity',contact:'about'};
const trailKeys=[];
for(const [id,row] of Object.entries(tree)) {
  for(const child of row.slice(2)) parent[child]??=id;
}
const hubPoint=$('.focus-star');
// Line marks stay legible when the star behind them dims.
const marks={
  action:'M16 3 28 10v12l-12 7-12-7V10Z M4 10l12 7 12-7M16 17v12',
  programs:'M4 7h24v21H4Z M4 13h24M10 4v6m12-6v6M10 19h4m4 0h4m-12 5h4',
  conference:'M5 6h22v16H5Z M12 27h8m-4-5v5M13 10l7 4-7 4Z',
  cup:'M8 4h16v7a8 9 0 0 1-16 0Z M8 7H3q0 10 8 10m13-10h5q0 10-8 10M16 20v7m-6 1h12',
  'collaboration-case':'M5 6h22v20H5Z M10 12h12m-12 5h6m-5 5 3 3 9-9',
  work:'M2 16 16 2 30 16 16 30Z M8 16h5m-2.5-2.5v5 M21 14v1m2 2v1',
  ai:'M16 2 29 24H3Z M16 29 3 8h26Z',
  lead:'M16 3 3 16 16 29 29 16Z M9 17l7-7 7 7-7 6Z',
  'chaos-tank-arena':'M4 16a12 12 0 1 0 24 0 12 12 0 1 0-24 0 M16 1v9m0 12v9M1 16h9m12 0h9',
  coredawn:'M2 21h28M7 18a9 9 0 0 1 18 0M10 25h12M16 2v4M4 7l3 3m21-3-3 3',
  yutochess:'M2 16 16 2 30 16 16 30Z M9 9l14 14m0-14L9 23',
  cafe:'M4 13h20v5a10 9 0 0 1-20 0Z M24 14h2a4 4 0 0 1-3 8 M10 9q4-2 0-6m7 6q4-2 0-6',
  hub:'M5 16 16 5l11 11-11 11Z M2 12V4h8m12 0h8v8M2 20v8h8m12 0h8v-8',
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
const track=$('.orbit-track');
const compact=matchMedia('(max-width:820px)');
function layout(id,count) {
  // A branch opens outward in the direction of its root star:
  // games above, AI to the lower right, leadership to the lower left.
  // Its descendants keep that direction, including when reached by a direct link.
  const radial=id==='atlas'&&count===3;
  const direction=radial?'triangle':count<2?'none':
    id==='work'?'up':['lead','programs'].includes(id)?'down-left':'down-right';
  const radius=radial?33:direction==='up'?59:64;
  const [cx,cy]=count===0?[50,17]:count===1?[50,50]:radial?[50,44]:
    direction==='up'?[50,83]:direction==='down-left'?[82,17]:[18,17];
  const pointAt=angle=>{
    const rad=angle*Math.PI/180;
    return [cx+radius*Math.cos(rad),cy+radius*Math.sin(rad)];
  };
  const first=radial?-90:direction==='up'?-131:direction==='down-left'?163:17;
  const span=radial?240:direction==='up'?82:direction==='down-left'?-60:60;
  const angles=count<2?[]:Array.from({length:count},(_,i)=>first+i*span/(count-1));
  const positions=count<2?[[cx,cy]]:angles.map(pointAt);
  orbit.dataset.distribution=radial?'radial':'arc';
  orbit.dataset.count=String(count);
  orbit.dataset.direction=direction;
  orbit.dataset.root=id==='atlas'?'true':'false';
  plane.style.setProperty('--cx',cx+'%');
  plane.style.setProperty('--cy',cy+'%');
  track.setAttribute('r',String(radius));
  rings.setAttribute('transform','translate('+cx+' '+cy+')');
  if(count>1){
    const sign=Math.sign(span);
    const start=pointAt(first-sign*6), end=pointAt(first+span+sign*6);
    path.setAttribute('d','M'+start.join(' ')+' A'+radius+' '+radius+' 0 '+(Math.abs(span)+12>180?1:0)+' '+(sign>0?1:0)+' '+end.join(' '));
  }
  // All menus enter from the left of their own ring/visible arc. The opening
  // triangle makes one clockwise sweep; later arcs preserve their layout.
  const sweepAngles=radial?angles.map(angle=>angle<180?angle+360:angle):angles;
  const leftIndex=radial?0:positions[0][0]<=positions.at(-1)[0]?0:positions.length-1;
  const sweepSign=radial?1:count>1?Math.sign(sweepAngles.at(-1)-sweepAngles[0])*(leftIndex===0?1:-1):0;
  const startAngle=radial?180:count>1?sweepAngles[leftIndex]-sweepSign*9:0;
  return {positions,pointAt,sweepAngles,sweepSign,startAngle,radial,center:[cx,cy]};
}
function sweepIn(star,i,geometry,initial){
  const {pointAt,sweepAngles,startAngle,radial,sweepSign}=geometry;
  const target=sweepAngles[i], distance=Math.abs(target-startAngle);
  // Start the farthest traveler first so stars don't rush through settled
  // neighbors. Keep icons upright and read labels as each star comes to rest.
  const order=sweepAngles.map((angle,index)=>({index,distance:(angle-startAngle)*sweepSign}))
    .sort((a,b)=>b.distance-a.distance).findIndex(node=>node.index===i);
  const delay=(radial?35:initial?35:100)+order*90;
  const duration=radial?520+distance*.38:520+distance*.7;
  const lead=radial?0:.16;
  const [sx,sy]=pointAt(startAngle);
  const at=(x,y,offset,opacity,scale)=>({left:x+'%',top:y+'%',offset,opacity,transform:'scale('+scale+')'});
  const frames=[];
  if(lead) frames.push(at(Math.max(2,sx-11),sy,0,0,.44));
  const steps=Math.max(8,Math.ceil(distance/5));
  for(let step=0;step<=steps;step++){
    const t=step/steps;
    const [x,y]=pointAt(startAngle+(target-startAngle)*t);
    frames.push(at(x,y,lead+(1-lead)*t,
      lead?Math.min(1,.65+t*2):Math.min(1,t*8),
      .55+.45*Math.min(1,t*1.5)));
  }
  star.dataset.sweeping='true';
  const flight=star.animate(frames,{id:'orbit-sweep',delay,duration,easing:'cubic-bezier(.23,.72,.22,1)',fill:'backwards'});
  const label=star.querySelector('span').animate([{opacity:0},{opacity:1}],{
    id:'orbit-label',delay:delay+duration*.68,duration:duration*.32,easing:'ease-out',fill:'backwards'
  });
  const enableHit=()=>delete star.dataset.sweeping;
  flight.finished.then(enableHit,enableHit);
  // Keyboard focus must not wait for the animation; the underlying left/top
  // declarations already store the exact final coordinates.
  return ()=>{
    for(const animation of [flight,label]) {
      if(animation.playState!=='finished'&&animation.playState!=='idle') animation.finish();
    }
    enableHit();
  };
}
let key, cards=[], chosen, expandedDemo, revision=0, hitGeometry;
function addOrbitHit(control){
  const hit=element('b');
  hit.className='orbit-hit';
  hit.setAttribute('aria-hidden','true');
  control.append(hit);
  control.draggable=false;
  return hit;
}
addOrbitHit(hubPoint);
// Size the invisible hit circles from final node positions, not animated boxes.
// Each circle stops before the midpoint to every neighbour and its label.
function updateOrbitHits(geometry=hitGeometry){
  if(!geometry || !plane.offsetWidth || !plane.offsetHeight)return;
  hitGeometry=geometry;
  const w=plane.offsetWidth,h=plane.offsetHeight;
  const at=([x,y])=>[w*x/100,h*y/100];
  const nodes=cards.map((node,i)=>({node,p:at(geometry.positions[i]),label:node.querySelector('span')}));
  if(key==='about'){
    nodes[0]?.node.style.setProperty('--hit-diameter',Math.min(w,h)*.80+'px');
    return;
  }
  nodes.push({node:hubPoint,p:at(geometry.center),label:null});
  for(const target of nodes){
    const {node,p:[x,y]}=target;
    const desired=Math.max(32,node.offsetWidth/2+14);
    let radius=desired;
    for(const other of nodes){
      if(other===target)continue;
      const [ox,oy]=other.p;
      radius=Math.min(radius,Math.max(0,Math.hypot(x-ox,y-oy)/2-3));
      if(other.label){
        const left=ox-other.node.offsetWidth/2+other.label.offsetLeft;
        const top=oy-other.node.offsetHeight/2+other.label.offsetTop;
        const right=left+other.label.offsetWidth,bottom=top+other.label.offsetHeight;
        const distance=Math.hypot(Math.max(left-x,0,x-right),Math.max(top-y,0,y-bottom));
        radius=Math.min(radius,Math.max(0,distance-3));
      }
    }
    node.style.setProperty('--hit-diameter',2*radius+'px');
  }
}
new ResizeObserver(()=>updateOrbitHits()).observe(plane);
orbit.addEventListener('dragstart',event=>event.preventDefault());
const figures=new Map([...document.querySelectorAll('main section.scene')].map(page=>[page.id,page.querySelector('figure')]));
function putLink(text,url) {
  const a=element('a',text);
  a.href=url;
  caption.append(a);
}
// Compare like units only. Other models show a sequence or parallel roles.
const graphics={
  atlas:['route','개발|게임 4편','AI|협업 사례','기획·협업|동아리·멘토링'],
  work:['route','CoreDawn|1인칭 디펜스','Chaos Tank Arena|3D 액션','윷토체스|2D 전략','모두의 카페|AI 추리'],
  ai:['route','로그 기반 협업|검토·개발 기록','AI Hub|협업 도구'],
  lead:['route','동아리|창립·회장','행사|기획과 운영','멘토링|C++·수학'],
  programs:['route','ID CUP|게임 공모전','ID_con|온라인 컨퍼런스'],
  'collaboration-case':['route','오류 발견|AI 교차 검토','해결 과정|발생 상황과 해결 방법','개발 재개|이전 작업부터 이어서'],
  cup:['route','블루 아카이브|총괄 PD','2K|서버 프로그래머','인디게임 ‘중력미로’|대표','대학|게임 기획 교수'],
  conference:['route','2K|개발자','넥슨|프로그래머','중력미로|대표'],
  'chaos-tank-arena':['route','장르|3D 탱크 액션','개발|C++23 · OpenGL · 120Hz','담당|게임 로직·물리·AI'],
  coredawn:['route','장르|1인칭 디펜스','개발|Unity 6 · C#','담당|팀장·채굴·전투'],
  yutochess:['route','장르|보드게임·덱빌딩','개발|Python · Pico2D','담당|1인 기획·개발'],
  cafe:['route','장르|대화형 추리','개발|Unity · C#','담당|주문·AI 대화'],
  hub:['route','환경|Windows · Electron','협업|공유 메모리·작업 인계','개발 지원|디버깅·리소스'],
  community:['route','창립|2024년','역할|창립자·회장'],
  creating:['route','C++|매 학기','수학|매년'],
  foundation:['route','창립|2024년','역할|창립자·회장'],
  network:['route','합류 주선|IDIOTS → UNIDEV','학교 대표|동아리 간 협업','행사팀 임원|행사 기획'],
  events:['route','네오플·NC|기업 탐방','UniJam|게임잼','PlayX4|연합 부스 운영','GXG|스태프 인솔'],
  profile:['route','2024|창립','2025|연합 합류','2026|행사 주최'],
  record:['route','2024|동아리 창립','2025|UNIDEV 합류','2026|기획·운영'],
  contact:['route','게임|4개 프로젝트','개인 도구|AI Hub','동아리|IDIOTS'],
  activity:['bars']
};
function addGraphic(id,full){
  const data=graphics[id];
  if(!data) return null;
  const [style,...values]=data;
  const rows=values.map(row=>row.split('|'));
  if(id==='activity'){
    for(const year of years){
      const matches=year.querySelector('summary').textContent.match(/([0-9]{4})년.*?([0-9,]+)회/);
      if(matches) rows.unshift([matches[1]+'년',matches[2]+'회',Number(matches[2].replaceAll(',',''))]);
    }
  }
  if(!rows.length)return null;
  const chart=element('dl');
  chart.className='insight '+style;
  chart.dataset.key=id;
  chart.style.setProperty('--cols',rows.length>=4?2:rows.length);
  const max=style==='bars'?Math.max(1,...rows.map(row=>Number(row[2]))):1;
  rows.forEach(([term,value,size],i)=>{
    const group=element('div');
    group.style.setProperty('--lag',(80*i)+'ms');
    if(id==='cup' && i===0) group.classList.add('featured');
    if(style==='bars'){
      group.classList.toggle('zero',Number(size)===0);
      group.style.setProperty('--extent',100*Number(size)/max+'%');
    }
    group.append(element('dt',term),element('dd',value));
    chart.append(group);
  });
  caption.append(chart);
  if(full&&!cards.length) plane.append(storyFigure(id,rows,moving));
  return chart;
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
  caption.classList.toggle('peek-copy',cards.length>0&&key!=='about');
  caption.replaceChildren(title,copy);
  if(context[id]) caption.prepend(element('small',context[id]));
  const chart=key==='about'?null:addGraphic(id,id===key);
  if (key==='about') {
    caption.append(element('small','별을 누르거나 Enter로 시작'));
    putLink('프로필 보기','#profile');
    putLink('GitHub ↗','https://github.com/Jun1188');
  } else if(!cards.length) {
    if(source[id]){
      putLink('기술 문서','projects/'+id+'.html');
      putLink('GitHub ↗','https://github.com/Jun1188/'+source[id]);
    }
    if(id==='activity') {
      putLink('활동 이력','#record');
      let index=0;
      const switchYear=element('button');
      function changeYear(){
        const year=years[index];
        copy.textContent=year.querySelector('summary').textContent+' · '+year.querySelector('.note').textContent;
        const label=year.querySelector('summary').textContent.slice(0,5);
        for(const row of chart?.children||[]) row.classList.toggle('current',row.querySelector('dt').textContent===label);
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
    for(const [label,target] of caseLinks[id]||[]) {
      putLink(label,target.startsWith('#')||target.startsWith('projects/')?target:'https://github.com/Jun1188/'+target);
    }
    if(['events','network','foundation','community'].includes(id)) putLink('동아리 기록 ↗','https://jun1188.github.io/idiots/');
  }
  if (moving) caption.animate([{opacity:.15,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:320,easing:ease});
}
function point(node) {
  const rect=node.getBoundingClientRect();
  return {x:rect.left+rect.width/2,y:rect.top+rect.height/2};
}
function playArrivalZoom(tick){
  const rect=hubPoint.getBoundingClientRect();
  const layer=element('div');
  layer.className='arrival-transit';
  layer.setAttribute('aria-hidden','true');
  const ambient=element('div');
  ambient.className='arrival-ambient-light';
  const flare=element('div');
  flare.className='arrival-transit-star';
  const radiance=element('span');
  radiance.className='arrival-radiance';
  flare.append(element('i'),radiance);
  layer.append(ambient,flare);
  document.body.append(layer);
  hubPoint.classList.add('arrival-origin-hidden');
  flare.style.width=rect.width+'px';
  const dx=rect.left+rect.width/2-innerWidth/2;
  const dy=rect.top+rect.height/2-innerHeight/2;
  // Account for fullscreen increasing the viewport; use a composited transform
  // rather than resizing a large element on every animation frame.
  const coverScale=Math.max(1,2.4*Math.max(innerWidth,innerHeight,screen.width,screen.height)/Math.max(1,rect.width));
  const start={transform:'translate(calc(-50% + '+dx+'px), calc(-50% + '+dy+'px)) scale(1)'};
  const end={transform:'translate(-50%,-50%) scale('+coverScale+')'};
  const duration=960;
  // Expand the real star silhouette to beyond the viewport; the new scene
  // becomes visible beneath it before the alpha fade has finished.
  const zoom=flare.animate([start,end],{id:'arrival-zoom',duration,easing:'cubic-bezier(.38,.04,.18,1)',fill:'both'});
  zoom.finished.catch(()=>{});
  // The star brightens from its core; independent soft light layers swell
  // before the crossfade, rather than flashing the whole viewport white.
  const bloom=radiance.animate([
    {opacity:.12,transform:'scale(.52)'},
    {opacity:.94,transform:'scale(.92)',offset:.33},
    {opacity:.60,transform:'scale(1.18)',offset:.62},
    {opacity:0,transform:'scale(1.33)'}
  ],{id:'arrival-radiance',duration,easing:'ease-in-out',fill:'both'});
  const lightSpill=ambient.animate([
    {opacity:0},{opacity:.82,offset:.38},{opacity:.34,offset:.69},{opacity:0}
  ],{id:'arrival-light-spill',duration,easing:'ease-in-out',fill:'both'});
  bloom.finished.catch(()=>{});
  lightSpill.finished.catch(()=>{});
  const fade=layer.animate([{opacity:1},{opacity:.88,offset:.28},{opacity:.54,offset:.56},{opacity:0}],{duration,easing:'linear',fill:'both'});
  let advanced=false;
  const advance=()=>{
    if(advanced)return;
    advanced=true;
    if(revision===tick)location.hash='#atlas';
  };
  const reveal=setTimeout(advance,430);
  let finished=false;
  function finish(){
    if(finished)return;
    finished=true;
    clearTimeout(reveal);
    advance();
    layer.remove();
    hubPoint.classList.remove('arrival-origin-hidden');
    if(finishArrival===finish)finishArrival=null;
    zoom.cancel();
    bloom.cancel();
    lightSpill.cancel();
    fade.cancel();
  }
  finishArrival=finish;
  // Use the completion of the fade, including cancellation, to free the overlay.
  fade.finished.then(finish,finish);
}
function renderOrbit(initial=false) {
  if(location.hash==='#main' && key) return;
  const [hash,previewKey]=location.hash.slice(1).split('/');
  if(hash==='queue') {
    location.replace('projects/ai-hub.html#queue');
    return;
  }
  // Preserve shared old URLs but route the technical cases to their owning game documents.
  const legacyCase={orders:'cafe.html#ai-dialogue',enemy:'chaos-tank-arena.html#enemy-ai',flow:'yutochess.html#input-ai'};
  const caseKey=hash==='tech'?previewKey:hash;
  if(Object.hasOwn(legacyCase,caseKey)){
    location.replace('projects/'+legacyCase[caseKey]);
    return;
  }
  const oldCollaboration=['review','devlog','handoff'].includes(hash);
  const next=oldCollaboration?'collaboration-case':Object.hasOwn(tree,hash)?hash:(['games','knowledge','action','tech'].includes(hash)?'work':['tools','collab'].includes(hash)?'ai':'about');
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
  // The orbit transition is the only selection animation.
  for(const card of cards) {
    if(!moving || card===incoming || previous==='about' || card.getAnimations().some(animation=>animation.id==='orbit-sweep'&&animation.playState==='running')) card.remove();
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
  // Cross-links return to the actual entry point without changing the canonical tree.
  const index=trailKeys.indexOf(key);
  if(entry) trailKeys.length=0;
  else if(index>=0) trailKeys.length=index;
  else if(previous && previous!==key && key!==parent[previous]) trailKeys.push(previous);
  back.href='#'+(trailKeys.at(-1)||parent[key]||'about');
  $('.fast-about').hidden=entry||key==='contact';
  const label=tree[key][0];
  plane.querySelector('.story-image')?.remove();
  const oldPhoto=hubPoint.querySelector('img');
  if(oldPhoto) oldPhoto.remove();
  const photo=figures.get(key)?.querySelector('img');
  if(photo && !['coredawn','chaos-tank-arena','yutochess','cafe','hub'].includes(key)) {
    const img=photo.cloneNode();
    img.loading='eager';
    img.draggable=false;
    img.alt='';
    hubPoint.append(img);
    if(moving) img.animate([{opacity:0,scale:.72},{opacity:1,scale:1}],{duration:560,delay:120,fill:'backwards',easing:ease});
  }
  document.title=label+' · Jun1188';
  hubPoint.disabled=entry;
  hubPoint.setAttribute('aria-label','이전 단계로 돌아가기');
  hubPoint.onclick=()=>back.click();
  const enteringAtlas=previous==='about'&&key==='atlas';
  if(enteringAtlas&&moving)hubPoint.animate([{opacity:0,scale:'.96'},{opacity:1,scale:'1'}],{duration:460,easing:ease});
  for(const animation of plane.getAnimations()) animation.cancel();
  const geometry=layout(key,branches.length);
  const {positions}=geometry;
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
    if(entry) {
      star.setAttribute('aria-label','프로젝트와 활동 보기');
      star.setAttribute('aria-keyshortcuts','Enter');
      let opening=false;
      star.onclick=e=>{
        if(!moving||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        e.preventDefault();
        if(opening)return;
        opening=true;
        const rect=hubPoint.getBoundingClientRect();
        waves.push({x:rect.left+rect.width/2,y:rect.top+rect.height/2,start:performance.now(),arrival:rect.width*.60});
        if(waves.length>20)waves.shift();
        playArrivalZoom(tick);
      };
    }
    star.style.left=x+'%';
    star.style.top=y+'%';
    star.style.setProperty('--phase',(-1.2*i)+'s');
    star.append(element('i'),element('span',entry?'시작':tree[child][0]));
    if(!entry) star.prepend(emblem(child));
    addOrbitHit(star);
    plane.append(star);
    cards.push(star);
    let settle=null;
    const preview=()=>{if(revision===tick&&!entry) describe(child);};
    star.onpointermove=e=>{if(e.pointerType!=='touch'&&!touching&&!star.getAnimations().some(animation=>animation.id==='orbit-sweep'&&animation.playState==='running'))preview();};
    // A pointer-generated focus must not reflow the caption during a press.
    let touching=false;
    star.onpointerdown=()=>{touching=true;};
    star.onpointerup=star.onpointercancel=star.onblur=()=>{touching=false;};
    star.onfocus=()=>{if(star.matches(':focus-visible'))settle?.();if(!touching)preview();};
    if(moving&&branches.length>1) settle=sweepIn(star,i,geometry,initial);
  }
  const selected=branches.includes(previewKey)?previewKey:null;
  describe(entry?key:selected||key);
  updateOrbitHits(geometry);
  if(!branches.length && !['chaos-tank-arena','coredawn','yutochess'].includes(key) && figures.get(key)) {
    const fig=figures.get(key);
    const trigger=element('button',key==='cafe'?'수정 전후 비교':key==='hub'?'디버깅 예시':'시연 보기');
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
  if(moving&&!initial&&!enteringAtlas) {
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
  if(event.key==='Escape'&&!back.hidden&&!document.fullscreenElement&&performance.now()-lastFullscreenExit>500)back.click();
  if(key==='about'&&event.key==='Enter'&&!event.repeat&&!event.altKey&&!event.ctrlKey&&!event.metaKey&&!event.shiftKey&&
     !event.target.closest?.('a,button,input,textarea,select,[contenteditable]')){
    event.preventDefault();
    startFullscreen(event);
    cards[0]?.click();
  }
});
compact.addEventListener('change',()=>{
  if(!key)return;
  const geometry=layout(key,cards.length);
  const {positions}=geometry;
  cards.forEach((card,i)=>{card.style.left=positions[i][0]+'%';card.style.top=positions[i][1]+'%';});
  updateOrbitHits(geometry);
});
addEventListener('hashchange',()=>renderOrbit());
$('#main').hidden=true;
current.hidden=false;
$('.skip').onclick=e=>{e.preventDefault();current.focus();};
renderOrbit(true);
