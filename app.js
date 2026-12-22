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
  profile:['변준영','한국공학대학교 게임공학과에 재학 중입니다. C++와 Unity로 게임을 만들고 IDIOTS를 창립했습니다.'],
  atlas:['경험','게임 개발과 AI 활용, 기획과 섭외','work','ai','lead'],
  work:['게임 개발','게임 네 편의 전투와 대화 시스템을 만들었습니다.','action','cafe','yutochess'],
  action:['3D 전투','조준과 보급 규칙이 전투를 바꿉니다.','chaos-tank-arena','coredawn'],
  ai:['AI 활용','게임 AI부터 협업 도구까지 만들었습니다.','tech','collab','hub'],
  tech:['게임 속 AI','같은 입력도 상황에 따라 다르게 처리합니다.','orders','enemy','flow'],
  orders:['주문 대화','재료명과 속성이 겹치는 네 조건에서 분기 순서를 비교했습니다.'],
  enemy:['적 전차','옆에서 쏜 상대를 찾도록 피격 후 시야를 110° 넓혔습니다.'],
  flow:['입력 우선순위','UI 네 곳에서 같은 입력 판정을 공유합니다.'],
  collab:['AI 협업','반례를 찾고 수정 이유까지 기록했습니다.','review','devlog','handoff'],
  review:['교차 검토','“이 커피 달아요?”라는 반례로 답변 순서를 고쳤습니다.'],
  devlog:['개발 로그','전차가 맵 밖으로 넘어가지 않도록 높이 기준을 남겼습니다.'],
  handoff:['작업 인계','AI끼리 전투 규칙과 미확인 항목을 문서로 공유했습니다.'],
  lead:['기획·섭외','IDIOTS를 창립하고 연사를 섭외했습니다.','programs','community','creating'],
  programs:['행사 기획','두 행사 모두 연사를 직접 섭외했습니다.','cup','conference'],
  conference:['ID_con','대형 게임사와 인디 팀 개발자를 직접 섭외했습니다.'],
  cup:['ID CUP','네 분야의 전문가를 직접 초빙했습니다.'],
  'chaos-tank-arena':['Chaos Tank Arena','바닥 타일을 한 장으로 합쳐 드로우 콜을 99.75% 줄였습니다.'],
  coredawn:['CoreDawn','무리는 경로를 공유하고 플레이어를 발견한 적만 따로 추격합니다.'],
  yutochess:['윷토체스','윷을 던진 뒤에도 카드로 전투 전략을 바꿀 수 있습니다.'],
  cafe:['모두의 카페','단맛을 물으면 재료 대신 맛을 답하도록 고쳤습니다.'],
  hub:['AI Hub','게임 제작에 쓰는 AI 도구와 작업 기록을 한 앱에 연결했습니다.'],
  community:['동아리 운영','회원 수가 창립 당시의 약 2.5배입니다.'],
  events:['행사 운영','게임잼 진행부터 전시 부스와 스태프 운영까지 맡았습니다.'],
  creating:['멘토링','C++와 수학을 가르치고 AI 코드 리뷰 자료를 만들었습니다.'],
  foundation:['동아리 창립','함께 게임을 만들 동료를 모아 IDIOTS를 시작했습니다.'],
  network:['대학 연합','대학 간 교류를 연합 행사 기획으로 이어 갔습니다.'],
  record:['활동 이력','동아리 창립과 대학 연합 활동, 행사 운영','foundation','network','events'],
  activity:['GitHub 개발 기록','GitHub 공개 프로필 기준 연간 기여 기록입니다.'],
  contact:['링크','프로젝트 코드와 동아리 활동 기록을 모았습니다.']
};
// Keep the role separate from the one example in the reading area.
const context={
  profile:'게임 클라이언트 개발',
  cup:'초빙 연사',
  orders:'모두의 카페',
  enemy:'Chaos Tank Arena',
  flow:'윷토체스',
  review:'모두의 카페',
  devlog:'Chaos Tank Arena',
  handoff:'윷토체스',
  'chaos-tank-arena':'C++ · OpenGL · 120Hz 물리',
  coredawn:'Unity · C# · 팀장',
  yutochess:'1인 제작 100% · AI 협업',
  cafe:'게임인재원 AI 해커톤',
  hub:'개인 도구 · Electron · MCP',
  community:'게임 개발 동아리 창립자·회장',
  programs:'IDIOTS',
  conference:'온라인 컨퍼런스',
  foundation:'2024 · 한국공학대학교',
  network:'2025 · UNIDEV'
};
const details={
  cup:'기획부터 주최까지 맡아 게임 업계와 대학의 전문가를 직접 초빙했습니다.',
  conference:'2026년 여름 온라인 컨퍼런스를 기획하고 대형 게임사와 인디 팀의 개발 경험을 들려줄 연사를 직접 섭외했습니다.',
  foundation:'게임을 함께 만들 동료를 찾는 학생 약 20명과 IDIOTS를 세우고 스터디에서 제작 팀으로 이어지는 활동을 기획했습니다.',
  network:'IDIOTS의 UNIDEV 합류를 주선했습니다. 학교 대표와 행사팀 임원으로 게임잼 UniJam과 전시회 Unicon 기획에 참여했습니다.',
  profile:'한국공학대학교 게임공학과에 재학 중입니다. C++와 Unity로 게임을 만들고 IDIOTS를 창립해 회장을 맡았습니다.',
  orders:'단맛과 탄산을 먼저 확인해 질문과 다른 속성을 고르는 분기를 막았습니다. 대체 답변 코드만 대조한 예시입니다.',
  enemy:'피격 후 탐지 거리를 35% 늘리고 벽 뒤의 표적은 선분 검사로 걸러냈습니다.',
  flow:'행동 트리가 잠금과 팝업을 먼저 검사해 한 번의 클릭이 두 곳에 전달되지 않도록 했습니다.',
  review:'“이 커피 달아요?”에 재료로 답하던 오류를 고치고 재현 문장과 수정 이유를 커밋에 남겼습니다.',
  devlog:'최대 점프 높이를 근거로 외벽 높이를 정하고 Codex의 맵 생성 작업과 미해결 경고를 기록했습니다.',
  handoff:'이전 인계서에 최신 문서를 연결해 다음 AI가 변경된 규칙과 확인할 장면을 찾게 했습니다.',
  'chaos-tank-arena':'교전 중 물리 계산이 밀려 입력까지 늦어지는 문제를 줄이기 위해 한 프레임의 물리 처리 상한을 80% 낮췄습니다.',
  cafe:'“이 커피 달아요?”에 재료로 답하던 오류를 고쳤습니다. 손님이 레시피 단서를 주도록 음료 이름보다 질문 속성을 먼저 읽습니다.',
  community:'스터디에서 만난 동료들이 게임 제작 팀을 꾸리도록 도왔습니다. 졸업생을 포함한 Discord 인원은 약 80명입니다.',
  coredawn:'100마리 중 10마리만 추격하면 정기 A* 호출이 90% 줄어듭니다. 나머지 90마리는 방향 지도를 공유합니다.',
  yutochess:'도착 가능한 길을 검증한 보드를 만들고, 이동 경로에 맞춰 이벤트를 배치했습니다. 전투에서는 윷 결과에 따른 카드 효과를 미리 보여줍니다.',
  creating:'매 학기 C++과 매년 수학 멘토링에 참여했습니다. AI가 작성한 코드의 오류를 찾는 실습 자료도 만들었습니다.',
  events:'UniJam에서는 게임잼을 진행하고 PlayX4에서는 연합 부스를 운영했습니다. GXG에서는 스태프 인솔과 현장 안내를 맡았습니다.',
  hub:'AI 모델이 바뀌면 기존 도구 선택 규칙도 낡습니다. RSI는 반복 실패를 모아 수정 후보의 품질과 비용을 기존 방식과 비교합니다.',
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
  devlog:[['개발 로그 ↗','Chaos_Tank_Arena_OpenGL/blob/main/docs/junDevLog-2026-12-05.md'],['구현 커밋 ↗','Chaos_Tank_Arena_OpenGL/commit/fa2277d80']],
  handoff:[['인계 문서 ↗','2DGP26_TermProj-Yutochess/blob/8d3e1b00a/docs/handoff-codex-2026-12-07.md'],['작성 커밋 ↗','2DGP26_TermProj-Yutochess/commit/8d3e1b00a']],
  profile:[['활동 이력','#record'],['개발 기록','#activity'],['관련 링크','#contact']],
  cafe:[['기술 문서','projects/cafe.html'],['AI 설계','#orders']],
  conference:[['행사 운영 기록','#events']],
  community:[['대학 연합 활동','#network']],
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
const radius=Number($('.orbit-track').getAttribute('r'));
function layout(id,count) {
  const upper=['atlas','record','action','tech','collab','programs'].includes(id);
  const [cx,cy]=count===0?[50,17]:count===1?[50,50]:upper?[18,17]:[18,83];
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
// Compare like units only. Other models show a sequence or parallel roles.
const graphics={"work":["route","3D 전투|2편","주문 대화|1편","보드게임|1편"],
  "action":["route","공중 조준|C++","거점 방어|Unity"],
  "ai":["path","게임 속 판단|설계","코드 검토|협업","작업 인계|AI Hub"],
  "lead":["path","창립|약 20명","운영|약 50명","행사 기획|2개 행사"],
  "tech":["route","카페|대화","적 전차|시야","보드게임|입력"],
  "collab":["path","Claude|공동 구현","Codex|교차 검토","개발 로그|수정 기록"],
  "programs":["route","기획·주최|ID CUP","온라인 강연|ID_con"],
  "orders":['bars', '코드 대조 · 잘못된 응답|4개|4', '수정 후|0개|0'],
  "enemy":["bars","순찰 시야|90°|90","경계 시야|200°|200"],
  "flow":['path', '프레임마다|판정 1회', '결과 공유|UI 4곳'],
  "review":["path","수정 전 · 재료|커피가 들어가요","수정 후 · 맛|살짝 달아요"],
  "devlog":["bars","경사로 점프|약 10.6m|10.6","외곽 벽|13m|13"],
  "handoff":["path","전투 규칙|변경점","인계 문서|코드 위치","다음 AI|확인 목록"],
  "cup":["route","블루 아카이브|총괄 PD","2K|서버 프로그래머","인디 게임 개발사|대표","대학|게임 기획 교수"],
  "conference":["route","2K|개발자","넥슨|프로그래머","중력미로|대표"],
  "chaos-tank-arena":["bars","바닥 · 타일 204개|408회|408","평면 1개|1회|1"],
  "coredawn":['path','집단 진격|Flow Field','개별 추격|A*'],
  "yutochess":['path','보드 생성|3라운드','윷 확정|카드 3장','전투|1장 선택'],
  "cafe":['path', '이전 답변|커피 함유', '수정 후|단맛 안내'],
  "hub":['route','분석|REA·진단','개선|RSI·스킬','제작|작업실'],
  "community":["bars","창립 당시|약 20명|20","현재 회원|약 50명|50"],
  "creating":["route","매 학기|C++","수학|3과목","실습|AI 리뷰"],
  "foundation":["path","2024년|약 20명","스터디|동료 찾기","팀 결성|게임 제작"],
  "network":["path","교류|연세대·KAIST","합류|UNIDEV","기획|UniJam"],
  "events":["route","UniJam|게임잼","PlayX4|부스 운영","GXG|현장 인솔"],
  "profile":["path","2024|창립","2025|연합 합류","2026|행사 주최"],
  "contact":["route","게임|4편","개인 도구|AI Hub","동아리|IDIOTS"],
  "activity":["bars"]};
const expandedGraphics={
  handoff:['path','Claude|변경 기록','인계 문서|규칙과 코드','Codex|작업 재개'],
  review:['path','Claude|공동 구현','Codex|반례 발견','조건 수정|단맛 우선'],
  community:['bars','창립 당시|약 20명|20','현재 회원|약 50명|50'],
  creating:['route','전공|C++','수학|선형대수학','수학|이산수학','수학|대학수학'],
  coredawn:['bars','계산 예시 · 전원 A*|초당 200회|200','10마리만 추격|초당 20회|20'],
  yutochess:['path','맵 생성|0-1 BFS','상황 판정|행동 트리','전투 선택|스킬 덱'],
  enemy:['bars','순찰 거리 · 시야 90°|30m|30','경계 거리 · 시야 200°|40.5m|40.5'],
  flow:['path','이동|경로 선택','소지품 열기|이동 차단','창 닫기|선택 재개'],
  hub:['route','RSI|3단계 검토','공유 메모리|4종 검색','작업실|12개 분류'],
  cafe:['path','질문|달아요?','당도 확인|값 1','예시 답변|살짝 달아요'],
  'chaos-tank-arena':['bars','프레임당 물리 상한 · 이전|30회|30','변경 후|6회|6'],
  devlog:['bars','일반 점프|약 8.1m|8.1','경사로 점프|약 10.6m|10.6','외곽 벽|13m|13'],
};
function addGraphic(id,full){
  const data=(full&&expandedGraphics[id])||graphics[id];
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
  chart.style.setProperty('--cols',rows.length===4?2:rows.length);
  const max=style==='bars'?Math.max(1,...rows.map(row=>Number(row[2]))):1;
  rows.forEach(([term,value,size],i)=>{
    const group=element('div');
    group.style.setProperty('--lag',(80*i)+'ms');
    if(style==='bars'){
      group.classList.toggle('zero',Number(size)===0);
      group.style.setProperty('--extent',100*Number(size)/max+'%');
    }
    group.append(element('dt',term),element('dd',value));
    chart.append(group);
  });
  caption.append(chart);
  if(full) plane.append(storyFigure(id,rows,moving));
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
    if(entry) star.setAttribute('aria-label','프로젝트와 활동 보기');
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
    if(moving&&branches.length>1) {
      star.animate([
        {opacity:0,transform:'scale(.42)'},{opacity:1,transform:'scale(1.06)',offset:.72},
        {opacity:1,transform:'scale(1)'}
      ],{delay:(initial?0:160)+130+i*490/(branches.length-1),duration:380,easing:ease,fill:'backwards'});
    }
  }
  const selected=[previewKey,previous].find(id=>branches.includes(id));
  describe(entry?key:selected||branches[0]||key);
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
