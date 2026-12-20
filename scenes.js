// Small interactive diagrams. Only the GitHub chart uses measured monthly counts.
(() => {
  const find = id => document.getElementById(id);
  const node = (tag,text='') => Object.assign(document.createElement(tag),{textContent:text});
  const dot = (x,y,r=5,active=true) =>
    '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+(active?'hot':'dim')+'"/>';
  const label = (x,y,text) => '<text x="'+x+'" y="'+y+'">'+text+'</text>';
  const path = (d,active=false) =>
    '<path d="'+d+'" pathLength="100" class="'+(active?'signal':'wire')+'"/>';
  const series = (count,fn) => Array.from({length:count},(_,i)=>fn(i)).join('');
  function paint(view,body) {
    view.innerHTML='<svg viewBox="0 0 400 116" aria-hidden="true">'+body+'</svg>';
  }
  function stage(id,title) {
    const page=find(id);
    const figure=node('figure');
    const photo=page.querySelector(':scope > img');
    if (photo) figure.append(photo);
    const view=node('div');
    view.className='illustration';
    const controls=node('div');
    controls.className='choices';
    controls.setAttribute('role','group');
    controls.setAttribute('aria-label',title);
    const note=node('output');
    note.setAttribute('aria-live','polite');
    figure.append(node('figcaption',title),view,controls,note);
    page.append(figure);
    page.classList.add('scene');
    return {view,controls,note};
  }
  function choices(id,title,steps,render) {
    const {view,controls,note}=stage(id,title);
    function select(index) {
      [...controls.children].forEach((button,i)=>button.setAttribute('aria-pressed',i===index));
      render(view,index);
      note.textContent=steps[index][1];
    }
    steps.forEach(([name],i)=>{
      const button=node('button',name);
      button.type='button';
      button.onclick=()=>select(i);
      controls.append(button);
    });
    controls.addEventListener('keydown',event=>{
      if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      const i=[...controls.children].indexOf(event.target);
      const next=(i+(event.key==='ArrowRight'?1:-1)+steps.length)%steps.length;
      controls.children[next].focus();
      select(next);
    });
    select(0);
  }

  choices('coredawn','낮에서 새벽까지',[
    ['채굴','광물을 캐서 공장에 쓸 자원을 모읍니다.'],
    ['공장','모은 자원으로 생산 시설을 확장합니다.'],
    ['방어','새벽까지 방어선을 지키며 전투를 이어갑니다.']
  ],(view,i)=>{
    const sky=path('M15 90 Q200 -78 385 90')+dot([62,200,338][i],[53,6,53][i],6);
    const mine='M32 88L54 49L77 88Z M54 49L50 88 M43 69H65';
    const mill='M169 88V61L190 49V61L209 49V61H216V35H227V88Z M183 72V81M197 72V81M211 72V81';
    const shield='M320 55L343 46L366 55Q365 84 343 94Q321 84 320 55Z M332 69L340 77L354 61';
    paint(view,sky+path('M10 95H390')+[mine,mill,shield].map((d,j)=>path(d,i===j)).join(''));
  });

  choices('cafe','이틀간의 협업 흐름',[
    ['기능 개발','기능별 브랜치에서 각자 맡은 부분을 작업합니다.'],
    ['통합','dev에 변경 사항을 모아 프로토타입을 맞춰 봅니다.'],
    ['안정 버전','main은 시연할 수 있는 안정 버전으로 관리합니다.']
  ],(view,i)=>{
    const branches=['M78 89H165Q190 89 204 57','M78 57H258Q280 57 302 24','M78 24H370'];
    paint(view,branches.map((d,j)=>path(d,j===i)).join('')+
      label(37,94,'feature')+label(37,62,'dev')+label(37,29,'main')+
      [[140,89],[204,57],[302,24]].map(([x,y],j)=>dot(x,y,6,j<=i)).join(''));
  });

  choices('yutochess','말 이동 · 규칙 예시',[
    ['도','한 칸 전진합니다.'],['개','두 칸 전진합니다.'],['걸','세 칸 전진합니다.'],
    ['윷','네 칸 전진합니다.'],['모','다섯 칸 전진합니다.']
  ],(view,i)=>{
    const pos=[28,97,166,235,304,373];
    if (!view.firstChild) paint(view,path('M28 73H373')+pos.map((x,j)=>dot(x,73,9,false)+label(x,105,j||'출발')).join('')+
      '<g class="piece"><path d="M-12 -5H12V-13H8V-22H4V-34H-4V-22H-8V-13H-12Z"/></g>');
    view.querySelector('.piece').style.transform='translate('+pos[i+1]+'px,73px)';
  });

  const tank=stage('chaos-tank-arena','포탄 궤적 · 같은 속도에서 각도 조절');
  const angle=node('input');
  Object.assign(angle,{type:'range',min:15,max:75,value:36});
  angle.setAttribute('aria-label','발사 각도');
  tank.controls.append(angle);
  function aim() {
    const a=Number(angle.value)*Math.PI/180;
    // Ideal trajectory: range = v²sin(2a)/g, maximum height = v²sin²(a)/(2g).
    const distance=352*Math.sin(2*a), height=176*Math.sin(a)**2;
    const arc='M24 99q'+distance/2+' '+(-height)+' '+distance+' 0';
    paint(tank.view,path('M8 100H391')+path(arc)+path(arc,true)+dot(24,99)+dot(24+distance,99,7));
    tank.note.textContent=angle.value+'° · 최대 사거리의 '+Math.round(100*distance/352)+'%  (공기 저항을 제외한 예시)';
  }
  angle.oninput=aim;
  aim();

  choices('hub','디버깅 도구별 입력',[
    ['덤프','하드 폴트 덤프에서 오류가 발생한 시점의 상태를 읽습니다.'],
    ['RenderDoc','캡처한 프레임의 렌더링 기록을 살핍니다.'],
    ['PresentMon','프레임 간격을 비교해 지연이 큰 구간을 찾습니다.']
  ],(view,i)=>{
    const memory=series(32,j=>dot(46+j%16*20,41+Math.floor(j/16)*26,j===22?8:4,j===22));
    const frame=series(3,j=>path('M'+(110+j*28)+' '+(84-j*13)+'l55 -44 120 0 -55 44Z',j===2));
    const trace=path('M20 82H380 M20 48H380')+path('M20 70L85 66 110 68 126 21 139 77 194 66 226 72 280 60 356 68',true);
    paint(view,[memory,frame,trace][i]+label(200,110,['메모리 위치','프레임 구성','프레임 간격'][i]) );
  });

  choices('queue','작업 하나와 두 PC · 인계 예시',[
    ['점유','PC A가 작업을 맡아 중복 처리를 막습니다.'],
    ['갱신','PC A의 작업이 계속되면 점유 기한을 연장합니다.'],
    ['인계','PC A가 작업을 넘긴 뒤 PC B가 인계 버전을 확인하고 이어받습니다.']
  ],(view,i)=>{
    const a='M90 58Q160 58 200 27H304',b='M90 58Q160 58 200 88H304';
    paint(view,label(42,63,'작업 큐')+path(a,i!==2)+path(b,i===2)+dot(304,27,7,i!==2)+dot(304,88,7,i===2)+
      label(351,32,'PC A')+label(351,93,'PC B')+(i===1?path('M283 22a21 21 0 1 0 10 -13',true):''));
  });

  choices('creating','C++ · 호출 후 원본 값 비교',[
    ['값 전달','복사본만 바뀝니다. 원본 n은 3입니다.'],
    ['참조 전달','매개변수가 원본을 가리키므로 n이 4가 됩니다.']
  ],(view,i)=>{
    const code=node('pre');
    code.append('void add(int'+(i?'&':'')+' x) { ++x; }\nint n = 3;\nadd(n);  ',node('strong','// n = '+(i?4:3)));
    view.replaceChildren(code);
  });

  choices('foundation','창립 멤버 약 20명 · 활동 구성 예시',[
    ['한 동아리','한 점은 한 명을 뜻합니다. 약 20명이 함께 시작했습니다.'],
    ['소규모 팀','스터디에서 만난 학생들이 제작 팀을 만드는 과정을 표현한 예시입니다.']
  ],(view,i)=>{
    if (!view.firstChild) paint(view,series(20,()=>dot(0,0,5)));
    [...view.querySelectorAll('circle')].forEach((p,j)=>{
      const t=2*Math.PI*j/(i?5:20);
      const x=i?65+90*Math.floor(j/5):200;
      p.style.transform='translate('+(x+Math.cos(t)*(i?26:116))+'px,'+(57+Math.sin(t)*(i?26:43))+'px)';
    });
  });

  choices('network','대학 간 교류에서 연합 활동까지',[
    ['교류','연세대·KAIST와 교류하며 동아리 밖으로 접점을 넓혔습니다.'],
    ['연합','IDIOTS의 UNIDEV 합류를 주선했습니다.'],
    ['운영','학교 대표자와 행사팀 임원으로 Unicon과 UniJam 기획에 참여했습니다.']
  ],(view,i)=>{
    paint(view,label(54,60,'IDIOTS')+label(203,24,'교류')+label(203,105,'UNIDEV')+label(356,60,'행사팀')+
      path('M90 54L180 20',i===0)+path('M90 54L164 99',i===1)+path('M242 99L322 54',i===2));
  });

  choices('events','2026 · 무대별 역할',[
    ['ID_con','온라인 컨퍼런스를 기획하고 현업 개발자를 연사로 섭외했습니다.'],
    ['Unicon','팀 프로젝트 CoreDawn의 채굴·전투 시스템을 구현하고 전시했습니다.'],
    ['AI 해커톤','11월 5~6일 게임인재원에서 팀원들과 모두의 카페를 제작했습니다.']
  ],(view,i)=>{
    const wave=series(32,j=>{
      const h=5+Math.sin(j*.5)**2*32;
      return path('M'+(45+10*j)+' '+(58-h)+'v'+(2*h),j%3===0);
    });
    const screen=path('M120 15H280V93H120Z M200 93V105M163 105H237')+path('M184 35L221 54L184 73Z',true);
    const timer=path('M200 10a48 48 0 1 0 .1 0',true)+label(200,64,'2일');
    paint(view,[wave,screen,timer][i]);
  });

  const club=find('community');
  const count=node('output');
  count.setAttribute('aria-live','polite');
  const groups=[...club.querySelectorAll('dl > div')];
  const captions=['2024년 창립 당시 함께한 인원입니다.','동아리 규모는 창립 당시의 약 2.5배입니다.','졸업생까지 포함한 Discord 규모로, 회원 수와 중복됩니다.'];
  groups.forEach((group,i)=>{
    const button=node('button',group.querySelector('dt').textContent);
    const amount=group.querySelector('dd');
    const n=parseInt(amount.textContent.replace(/[^0-9]/g,''),10);
    button.style.setProperty('--extent',n/80*100+'%');
    button.setAttribute('aria-label',button.textContent+' '+amount.textContent);
    button.onclick=()=>{
      groups.forEach((g,j)=>g.querySelector('button').setAttribute('aria-pressed',i===j));
      count.textContent=captions[i];
    };
    group.querySelector('dt').replaceChildren(button);
  });
  club.querySelector('dl').after(count);
  if (groups.length) groups[0].querySelector('button').click();

  const chart=find('totals').querySelector('.chart');
  if (chart) {
    const month=node('output');
    chart.after(month);
    const bars=[...chart.children];
    function highlight(item) {
      month.textContent=item.title;
      bars.forEach(bar=>bar.classList.toggle('picked',bar===item));
    }
    for (const bar of bars) {
      const button=node('button');
      button.append(...bar.childNodes);
      button.setAttribute('aria-label',bar.title);
      bar.append(button);
      button.onpointerenter=button.onfocus=button.onclick=()=>highlight(bar);
    }
    if (bars.length) highlight(bars[bars.length-1]);
  }

  const contact=find('contact');
  for (const link of contact.querySelectorAll('a')) {
    const url=new URL(link.href);
    const address=node('small',url.hostname+url.pathname);
    link.append(address);
  }
})();
