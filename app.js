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
    const {x,y,start,big} = waves[i];
    const t = (now-start)/(big ? 1100 : 780);
    if (t>=1) { waves.splice(i,1); continue; }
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
  if(moving&&!current.hidden&&e.isPrimary&&e.button===0){
    const star=e.target.closest('.orbit-choice,.focus-star');
    waves.push({x:e.clientX,y:e.clientY,start:performance.now(),big:Boolean(star)});
    if(waves.length>20)waves.shift();
    if(star&&!star.matches('.sky-wheel[data-layout=start] .orbit-choice')){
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
  about:['변준영','게임 클라이언트 개발 · 한국공학대학교 게임공학과','atlas'],
  profile:['변준영','한국공학대학교 게임공학과에 재학 중이며 C++와 Unity로 게임을 개발합니다.'],
  atlas:['경험','개발한 게임과 AI 도구, 그리고 동아리 운영과 멘토링 경험을 소개합니다.','work','ai','lead'],
  work:['게임 개발','C++와 Unity, Python으로 개발한 게임 네 편을 소개합니다.','coredawn','chaos-tank-arena','yutochess','cafe'],
  ai:['AI 활용','게임 속 AI를 개발하고, AI를 활용한 개발 환경도 구축했습니다.','tech','collab'],
  tech:['게임 속 AI','게임에서 대화, 적의 행동, UI 입력을 어떻게 처리했는지 정리했습니다.','orders','enemy','flow'],
  orders:['주문 대화','손님의 답변이 주문과 어긋나는 문제를 해결했습니다.'],
  enemy:['적 AI','적이 플레이어를 발견하고 추격하는 방식을 설계했습니다.'],
  flow:['입력 우선순위','팝업을 조작할 때 게임 화면까지 반응하는 문제를 해결했습니다.'],
  collab:['AI 협업','AI와 개발할 때 코드 리뷰와 작업 인계를 활용한 사례, 그리고 여러 AI 도구의 협업을 지원하는 AI Hub를 소개합니다.','review','devlog','handoff','hub'],
  review:['교차 검토','다른 AI가 코드 리뷰에서 발견한 오류를 수정한 사례입니다.'],
  devlog:['개발 로그','맵을 벗어나는 문제를 방지하기 위해 점프 높이와 벽 높이를 비교했습니다.'],
  handoff:['작업 인계','AI 세션을 바꿔도 프로젝트의 최신 규칙을 유지하도록 작업 맥락을 정리했습니다.'],
  lead:['기획·협업 능력','IDIOTS를 창립하고 운영하며 기업 탐방, 컨퍼런스 ID_con, 공모전 ID CUP을 기획했습니다. 개발자들과 협업하고 멘토링을 진행했습니다.','programs','community','creating'],
  programs:['행사 기획','현업 개발자와 학생을 연결하기 위해 공모전 ID CUP을 기획하고 온라인 컨퍼런스 ID_con을 개최했습니다.','cup','conference'],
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
  record:['활동 이력','동아리 창립부터 대학 연합 합류, 행사 개최와 현장 운영까지의 기록입니다.','foundation','network','events'],
  activity:['GitHub 개발 기록','GitHub 공개 프로필에 기록된 연도별 기여 수입니다.'],
  contact:['링크','프로젝트 저장소와 동아리 홈페이지를 확인할 수 있습니다.']
};
// Keep the role separate from the one example in the reading area.
const context={
  profile:'게임 클라이언트 개발',
  cup:'섭외 대상',
  orders:'모두의 카페',
  enemy:'Chaos Tank Arena',
  flow:'윷토체스',
  review:'모두의 카페',
  devlog:'Chaos Tank Arena',
  handoff:'윷토체스',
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
  orders:'손님에게 단맛을 물었는데 재료를 설명하는 경우가 있었습니다. 질문이 요구하는 맛과 성분을 구분해 플레이어가 필요한 정보를 얻도록 답변 방식을 수정했습니다.',
  enemy:'플레이어가 적의 시야에서 사라지면 바로 추격이 끊기는 문제가 있었습니다. 적이 마지막으로 본 위치를 기억하게 했고, 벽에 가려진 플레이어는 보이지 않도록 판정했습니다.',
  flow:'소지품 창을 클릭해도 그 뒤의 보드가 함께 반응하는 문제가 있었습니다. 행동 트리로 어떤 화면이 입력을 받을지 먼저 결정하여 원하지 않는 이동을 막았습니다.',
  review:'Claude와 구현한 주문 답변에서 Codex가 질문과 다른 답을 내는 사례를 발견했습니다. 오류를 재현한 뒤 판정 순서를 수정하고 변경 근거를 커밋에 남겼습니다.',
  devlog:'탱크가 경사로에서 높이 점프하면 외벽을 넘어 맵을 벗어날 수 있었습니다. 일반 점프 약 8.1m, 경사로 점프 약 10.6m를 기준으로 외벽을 13m로 설계했습니다.',
  handoff:'게임 규칙이 바뀔 때마다 다른 AI에 설명부터 반복하는 문제가 있었습니다. 최신 규칙과 수정 대상 코드, 직접 확인할 상황을 문서로 정리해 같은 맥락에서 개발을 이어갈 수 있도록 했습니다.',
  'chaos-tank-arena':'탱크를 조종해 적과 교전하는 3D 액션 게임입니다. 회전 점프와 공중 슬로 모션 조준이 특징이며, C++와 OpenGL로 팀 개발했습니다. 저는 게임 로직과 물리, 적 AI를 담당했습니다.',
  cafe:'카페 직원이 되어 손님과 대화하고 필요한 단서를 모아 음료를 만드는 게임입니다. Unity로 4명이 개발했으며, 저는 주문 정보를 대화와 연결하는 AI 로직을 담당했습니다.',
  community:'2024년 IDIOTS를 창립하고 회장으로 동아리의 운영 기반을 만들었습니다. Discord 구성원은 약 30명에서 졸업생을 포함해 약 80명으로 늘었습니다.',
  coredawn:'낮에 광물을 채굴하고 생산 시설과 방어선을 구축한 뒤 밤마다 몰려오는 적을 막는 1인칭 디펜스 게임입니다. 팀장으로 두 달간 개발을 이끌고 채굴과 전투 시스템을 구현했습니다.',
  yutochess:'윷을 던져 보드를 이동하고, 적을 만나면 덱으로 전투하는 2D 전략 게임입니다. 라운드 보상으로 덱을 강화하고 다음 라운드를 준비합니다. 기획부터 구현까지 혼자 맡았습니다.',
  creating:'2025~2026년 매 학기 C++ 전공 멘토링과 매년 선형대수학, 이산수학, 대학수학 멘토링을 진행했습니다. 멘티의 이해 수준에 맞게 설명하고, 어려운 문제를 단계별로 풀어가는 소통 역량을 길렀습니다.',
  events:'네오플·NC 기업 탐방과 현업자 네트워킹을 주선했습니다. UniJam 게임잼과 PlayX4 연합 부스를 운영했고, GXG에서는 스태프를 인솔하고 현장 안내를 맡았습니다.',
  hub:'AI마다 작업 기록이 나뉘어 개발 맥락을 반복해서 전달해야 하는 문제를 해결하고자 Windows용 AI Hub를 만들었습니다. 여러 AI 도구를 연동해 작업 인계, 공유 메모리 검색, 시스템 디버깅과 리소스 관리를 한곳에서 수행할 수 있습니다.',
};
const source={
  'chaos-tank-arena':'Chaos_Tank_Arena_OpenGL/commit/d75890aef',
  coredawn:'CoreDawn/tree/57999859e/Assets/Scripts/Test/Entity',yutochess:'2DGP26_TermProj-Yutochess/commit/6d5df6f47'
};
const caseLinks={
  orders:[['주문 대화 분석','projects/orders.html'],['게임 보기','#cafe']],
  enemy:[['시야 판정 분석','projects/enemy.html'],['게임 보기','#chaos-tank-arena']],
  flow:[['입력 처리 분석','projects/flow.html'],['게임 보기','#yutochess']],
  review:[['기술 문서','projects/orders.html'],['리뷰 반영 ↗','ai-hack-gameJam/commit/96c373f4e'],['게임 보기','#cafe']],
  devlog:[['기술 문서','projects/chaos-tank-arena.html#jump-wall-case'],['개발 로그 ↗','Chaos_Tank_Arena_OpenGL/blob/main/docs/junDevLog-2026-12-05.md'],['구현 커밋 ↗','Chaos_Tank_Arena_OpenGL/commit/fa2277d80']],
  handoff:[['기술 문서','projects/yutochess.html#handoff-case'],['인계 문서 ↗','2DGP26_TermProj-Yutochess/blob/8d3e1b00a/docs/handoff-codex-2026-12-07.md'],['작성 커밋 ↗','2DGP26_TermProj-Yutochess/commit/8d3e1b00a']],
  profile:[['활동 이력','#record'],['개발 기록','#activity'],['관련 링크','#contact']],
  cafe:[['기술 문서','projects/cafe.html'],['AI 설계','#orders']],
  conference:[['행사 운영 기록','#events']],
  community:[['행사 운영','#events'],['대학 연합 활동','#network']],
  hub:[['기술 문서','projects/ai-hub.html'],['협업과 인계','projects/ai-hub.html#queue']]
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
  tech:'M3 10h26v15h-9l-4-4-4 4H3Z M7 16h6m-3-3v6m12-4v1m3 2v1M16 10V4',
  collab:'M20 5H5v16l5-5h10Z M23 12h5v16l-6-5H12v-4',
  orders:'M4 4h24v18H15l-7 6v-6H4Z M10 10h12m-12 6h8',
  enemy:'M2 16Q16-4 30 16 16 36 2 16Z M10 16a6 6 0 1 0 12 0 6 6 0 1 0-12 0',
  flow:'M16 3v11H6v10m10-10h10v10m-10-7v9M3 24h6v5H3ZM23 24h6v5h-6Z',
  review:'M4 16l8 8L28 7M17 4H4v24h24V17',
  devlog:'M6 3h20v26H6Z M11 10h10m-10 6h10m-10 6h6',
  handoff:'M3 10h24l-6-6M29 22H5l6 6',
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
  // AI branches open clockwise toward the lower right, while project and leadership menus keep their upward sweep.
  const upper=['ai','record','tech','collab','programs'].includes(id);
  // Only the first menu is a triangle. Every later menu keeps a side orbit.
  const radial=id==='atlas'&&count===3;
  const wide=count===5;
  const radius=radial?33:wide?70:64;
  const [cx,cy]=count===0?[50,17]:count===1?[50,50]:radial?[50,44]:wide?[15,84]:upper?[18,17]:count===4?[25,83]:[18,83];
  const pointAt=angle=>{
    const rad=angle*Math.PI/180;
    return [cx+radius*Math.cos(rad),cy+radius*Math.sin(rad)];
  };
  const first=radial?-90:wide?-86:upper?(count===4?10:17):count===4?-99:-77;
  const span=radial?240:wide?82:count===4?(upper?70:87):60;
  const positions=count<2?[[cx,cy]]:Array.from({length:count},(_,i)=>pointAt(first+i*span/(count-1)));
  orbit.dataset.distribution=radial?'radial':'arc';
  orbit.dataset.count=String(count);
  orbit.dataset.direction=radial?'triangle':count<2?'none':upper?'down-right':'up-right';
  orbit.dataset.root=id==='atlas'?'true':'false';
  plane.style.setProperty('--cx',cx+'%');
  plane.style.setProperty('--cy',cy+'%');
  track.setAttribute('r',String(radius));
  rings.setAttribute('transform','translate('+cx+' '+cy+')');
  if(count>1){
    const start=pointAt(first-6), end=pointAt(first+span+6);
    path.setAttribute('d','M'+start.join(' ')+' A'+radius+' '+radius+' 0 '+(span+12>180?1:0)+' 1 '+end.join(' '));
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
// Compare like units only. Other models show a sequence or parallel roles.
const graphics={
  atlas:['route','개발|게임 4편','AI|게임 AI·협업 도구','기획·협업|동아리·멘토링'],
  work:['route','CoreDawn|1인칭 디펜스','Chaos Tank Arena|3D 액션','윷토체스|2D 전략','모두의 카페|AI 추리'],
  ai:['route','게임 AI|설계·구현','AI 협업|검토·인계와 도구'],
  lead:['route','동아리|창립·회장','행사|기업 탐방·컨퍼런스·공모전','멘토링|C++·수학'],
  tech:['route','대화|모두의 카페','적 AI|Chaos Tank Arena','입력|윷토체스'],
  collab:['route','교차 검토|오류 발견','개발 로그|설계 근거','인계|맥락 유지','AI Hub|협업 도구'],
  programs:['route','ID CUP|게임 공모전','ID_con|온라인 컨퍼런스'],
  orders:['route','수정 전|재료만 답변','수정 후|질문에 맞는 답변'],
  enemy:['bars','순찰 시야|90°|90','경계 시야|200°|200'],
  flow:['route','수정 전|중복 입력','수정 후|활성 UI만 반응'],
  review:['route','수정 전|커피가 들어가요','수정 후|살짝 달아요'],
  devlog:['bars','일반 점프|약 8.1m|8.1','경사로 점프|약 10.6m|10.6','외벽|13m|13'],
  handoff:['route','이전 세션|결정·변경 사항','인계 문서|규칙과 검증 항목','다음 세션|작업 재개'],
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
  network:['route','대학 교류|연세대·KAIST','합류|UNIDEV','대표·임원|행사 기획'],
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
    caption.append(element('small','별을 눌러 시작'));
    putLink('프로필 보기','#profile');
    putLink('GitHub ↗','https://github.com/Jun1188');
  } else if(!cards.length) {
    if(source[id]){
      putLink('기술 문서','projects/'+id+'.html');
      putLink('구현 코드 ↗','https://github.com/Jun1188/'+source[id]);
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
function renderOrbit(initial=false) {
  if(location.hash==='#main' && key) return;
  const [hash,previewKey]=location.hash.slice(1).split('/');
  if(hash==='queue') {
    location.replace('projects/ai-hub.html#queue');
    return;
  }
  const next=Object.hasOwn(tree,hash)?hash:(['games','knowledge','action'].includes(hash)?'work':hash==='tools'?'ai':'about');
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
  const example={orders:'cafe',review:'cafe',enemy:'chaos-tank-arena',devlog:'chaos-tank-arena',flow:'yutochess',handoff:'yutochess'};
  const photo=figures.get(example[key]||key)?.querySelector('img');
  if(photo && !['coredawn','chaos-tank-arena','yutochess','cafe','hub'].includes(key)) {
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
  const enteringAtlas=previous==='about'&&key==='atlas';
  if(enteringAtlas&&moving)hubPoint.animate([{scale:'1.08',opacity:.92},{scale:'1.18',opacity:1,offset:.3},{scale:'1',opacity:1}],{duration:570,easing:ease});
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
    if(entry) {
      star.setAttribute('aria-label','프로젝트와 활동 보기');
      let opening=false;
      star.onclick=e=>{
        if(!moving||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
        e.preventDefault();
        if(opening)return;
        opening=true;
        hubPoint.animate([{scale:'1'},{scale:'1.13',offset:.7},{scale:'1.08'}],{duration:210,easing:ease}).finished.then(()=>{
          if(revision===tick)location.hash='#atlas';
        },()=>{if(revision===tick)location.hash='#atlas';});
      };
    }
    star.style.left=x+'%';
    star.style.top=y+'%';
    star.style.setProperty('--phase',(-1.2*i)+'s');
    star.append(element('i'),element('span',entry?'시작':tree[child][0]));
    if(!entry) star.prepend(emblem(child));
    plane.append(star);
    cards.push(star);
    const preview=()=>{if(revision===tick&&!entry) describe(child);};
    star.onpointermove=e=>{if(e.pointerType!=='touch'&&!touching)preview();};
    // A touch-generated focus can reflow the caption before the browser sends click.
    let touching=false;
    star.onpointerdown=e=>{touching=e.pointerType==='touch';};
    star.onpointercancel=star.onblur=()=>{touching=false;};
    star.onfocus=()=>{if(!touching)preview();};
    if(moving&&enteringAtlas){
      const dx=(50-x)*orbit.offsetWidth/100,dy=(44-y)*orbit.offsetHeight/100;
      star.animate([{opacity:0,transform:'translate('+dx+'px,'+dy+'px) scale(.52)'},{opacity:1,transform:'translate(0,0) scale(1.05)',offset:.76},{opacity:1,transform:'none'}],{delay:90+i*90,duration:500,easing:ease,fill:'backwards'});
    } else if(moving&&branches.length>1) {
      star.animate([
        {opacity:0,transform:'scale(.42)'},{opacity:1,transform:'scale(1.06)',offset:.72},
        {opacity:1,transform:'scale(1)'}
      ],{delay:(initial?0:160)+130+i*490/(branches.length-1),duration:380,easing:ease,fill:'backwards'});
    }
  }
  const selected=branches.includes(previewKey)?previewKey:null;
  describe(entry?key:selected||key);
  if(!branches.length && figures.get(key)) {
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
  if(event.key==='Escape'&&!back.hidden)back.click();
});
compact.addEventListener('change',()=>{
  if(!key)return;
  const positions=layout(key,cards.length);
  cards.forEach((card,i)=>{card.style.left=positions[i][0]+'%';card.style.top=positions[i][1]+'%';});
});
addEventListener('hashchange',()=>renderOrbit());
$('#main').hidden=true;
current.hidden=false;
$('.skip').onclick=e=>{e.preventDefault();current.focus();};
renderOrbit(true);
