// A self-contained drawing for each leaf. The technical pages use the same models.
function storyFigure(id,rows,animate) {
  const ns='http://www.w3.org/2000/svg';
  const holder=document.createElement('figure');
  holder.className='story-image lab';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 440 260');
  svg.setAttribute('aria-hidden','true');
  const caption=document.createElement('figcaption');
  holder.append(svg,caption);
  const text=(x,y,label,cls='')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'">'+label+'</text>';
  const circle=(x,y,r,c='wire')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+c+'"/>';
  const path=(d,c='wire')=>'<path d="'+d+'" class="'+c+'"/>';
  const many=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('');
  const compare=(count,after,beforeTitle,afterTitle,grid=false)=>{
    const dots=(n,cx)=>many(n,i=>{
      const angle=i*2.4;
      const r=9.6*Math.sqrt(i);
      const x=grid?cx-64+i%17*8:cx+r*Math.cos(angle);
      const y=grid?58+Math.floor(i/17)*8:105+r*Math.sin(angle);
      return circle(x.toFixed(2),y.toFixed(2),grid?2.6:4,i<count?'hot':'shine');
    });
    return dots(count,102)+path('M190 104H248l-10 -8m10 8-10 8','flux')+
      (grid?'<path d="M271 75l70 -27 65 26-70 31Z M271 75v53l65 30 70-31V74M336 105v53" class="hot"/>':dots(after,338))+
      text(102,203,beforeTitle,'big')+text(338,203,afterTitle,'big')+
      text(102,233,grid?'개별 바닥 모델':'창립 회원')+text(338,233,grid?'통합 평면':'현재 회원');
  };
  const stock={
    cafe:['cafe',1,'재료보다 질문의 속성을 먼저 확인한 결과'],
    orders:['orders',1,'주문 단어가 있어도 질문에 맞는 답은 아닐 수 있습니다.'],
    enemy:['enemy',1,'25m · 오른쪽 정면에서 60°인 표적을 경계 상태에서 감지',60,25],
    flow:['flow',1,'소지품 창이 열린 동안 이동 입력은 차단됩니다.']
  };
  const names={
    cup:['ID CUP','분야별 초청 연사'],conference:['ID_con','온라인 컨퍼런스 주요 연사'],
    creating:['멘토링','C++와 수학 세 과목'],events:['현장 운영','게임잼 · 전시 · 인솔'],
    network:['UNIDEV','대학 교류에서 연합 행사로'],foundation:['IDIOTS','스터디에서 시작한 게임 개발 동아리'],
    profile:['변준영','게임 개발과 동아리 활동'],contact:['Jun1188','프로젝트와 활동 아카이브'],
    handoff:['인계 문서','기존 문서에서 최신 판단 근거로 연결']
  };
  let body='',note='';
  if(id==='coredawn'){
    const field=many(9,i=>{
      const x=46+i%3*44,y=84+Math.floor(i/3)*34;
      return path('M'+(x-10)+' '+y+'h18m-5 -4l5 4-5 4','wire');
    });
    const herd=[[54,99],[76,136],[112,98],[124,138]].map(([x,y])=>circle(x,y,4.5,'hot')).join('');
    body='<rect x="18" y="56" width="144" height="124" rx="10" class="dim"/>'+field+herd+
      path('M162 118h26m-6 -5l6 5-6 5','wire')+
      circle(206,138,16,'wire')+circle(206,138,5.5,'shine')+
      '<rect x="242" y="102" width="24" height="52" rx="4" class="dim"/>'+
      path('M246 108l16 40M262 108l-16 40','wire')+
      path('M212 138H228V82H290V118H344m-8 -6l8 6-8 6','flux')+
      circle(228,82,3,'shine')+circle(290,82,3,'shine')+circle(290,118,3,'shine')+
      circle(378,118,28,'wire')+circle(378,118,14,'hot')+circle(378,118,5,'shine')+
      path('M378 86v8m0 48v8M346 118h8m48 0h8','hot')+
      text(90,34,'Flow Field')+text(254,34,'감지 · A*')+text(378,34,'공격','correct')+
      text(90,214,'공유 진격')+text(254,214,'개별 추격')+text(378,214,'표적 교전','correct');
    note='추격 경로는 0.5초마다 갱신합니다.';
  } else if(id==='yutochess'){
    const sticks=many(4,i=>{
      const x=26+i*26,flat=i<3;
      return '<rect x="'+x+'" y="72" width="18" height="84" rx="9" class="'+(flat?'hot':'dim')+'"/>'+
        (flat?path('M'+(x+5)+' 96l8 8m0-8-8 8M'+(x+5)+' 124l8 8m0-8-8 8','wire'):'');
    });
    const cards=[[184,74,68,100,'dim','카드 1','M206 108l24 24m0-24-24 24'],
      [268,56,72,108,'hot','선택','M304 90l14 16-14 16-14-16Z'],
      [356,74,68,100,'dim','카드 3','M378 106h24v16q-12 12-24 0Z']].map(([x,y,w,h,c,label,icon],i)=>{
      const cx=x+w/2,pick=i===1;
      return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="9" class="'+c+'"/>'+
        (pick?circle(cx,y+18,4.5,'shine'):'')+
        path(icon,pick?'hot':'wire')+
        text(cx,y+h-16,label,pick?'reply correct':'minor');
    }).join('');
    body=sticks+path('M132 114H174l-8 -7m8 7-8 7','flux')+cards+
      path('M304 170v20','flux')+circle(304,193,4,'shine')+
      text(74,34,'윷 확정')+text(304,34,'스킬 카드 3장')+
      text(74,222,'걸 확정')+text(304,222,'1장 선택','correct');
    note='족보와 맞는 기술은 선택 전에 효과를 표시합니다.';
  } else if(id==='hub'){
    const nodes=[
      [82,46,112,'REA',133,59],
      [358,46,112,'RSI',307,59],
      [68,130,112,'디버깅',124,130],
      [372,130,112,'스킬',316,130],
      [82,214,134,'공유 메모리',144,201],
      [358,214,134,'리소스 작업실',296,201]
    ];
    const spokes=nodes.map(([,,,,ax,ay])=>path('M220 130L'+ax+' '+ay,'flux')).join('');
    const pills=nodes.map(([x,y,w,label,ax,ay])=>
      '<rect x="'+(x-w/2)+'" y="'+(y-18)+'" width="'+w+'" height="36" rx="18" class="dim"/>'+
      circle(ax,ay,3.5,'shine')+text(x,y+5,label)
    ).join('');
    body=path('M82 46L358 46L372 130L358 214L82 214L68 130Z','wire')+spokes+
      circle(220,130,44,'wire')+circle(220,130,36,'hot')+text(220,136,'AI Hub','reply correct')+pills;
    note='분석 결과와 제작 기록을 다음 작업에서 다시 씁니다.';
  } else if(stock[id]){
    const [model,phase,label,...args]=stock[id];
    body=window.studyModels[model].draw(phase,...args)[0];
    note=label;
  } else if(id==='review'){
    body=text(220,37,'“이 커피 달아요?”','big')+
      path('M220 59V87H105V112')+path('M220 59V87H335V112','flux')+
      circle(105,121,6,'dim')+circle(335,121,6,'shine')+
      text(105,157,'수정 전 · 재료명')+text(335,157,'수정 후 · 속성')+
      text(105,201,'“커피가 들어가요.”','reply')+text(335,201,'“살짝 달아요.”','reply correct');
    note='같은 질문과 같은 주문 · 당도 1인 커피 예시';
  } else if(id==='community'||id==='chaos-tank-arena'){
    const tile=id==='chaos-tank-arena';
    body=tile?compare(204,1,'204개','1개',true):compare(20,50,'약 20명','약 50명');
    note=tile?'바닥 통합과 그림자 패스 제외 · 408 → 1회 (−99.75%)':'창립 대비 약 2.5배 · 점 하나당 회원 한 명';
  } else if(id==='devlog'){
    body=path('M18 223H420M20 223Q163 -38 310 223','flux')+
      path('M20 223Q178 -114 367 223','wire')+
      '<rect x="380" y="15" width="24" height="208" class="hot"/>'+
      text(186,46,'경사로 10.6m')+text(147,119,'일반 8.1m')+text(320,21,'외벽 13m');
    note='최대 높이 비교 · 실제 탄도와 이동 거리는 생략';
  } else if(id==='activity'){
    const max=Math.max(1,...rows.map(r=>+r[2]));
    body=rows.map(([year,count,value],i)=>{
      const x=220+(i-(rows.length-1)/2)*120,h=145*value/max;
      return '<rect x="'+(x-28)+'" y="'+(198-h)+'" width="56" height="'+h+'" class="hot"/>'+
        text(x,180-h,count)+text(x,230,year);
    }).join('');
    note='GitHub 공개 프로필 · 연도별 기여 수';
  } else {
    const [name,sub]=names[id]||['활동','활동 기록'];
    const pos=rows.length===4?[[91,48],[349,48],[91,205],[349,205]]:[[75,68],[365,68],[220,213]];
    body=circle(220,117,75)+circle(220,117,64,'dim')+text(220,123,name,'reply');
    rows.forEach(([label,value],i)=>{
      const [x,y]=pos[i];
      const endY=y>117?y-27:y+34;
      body+=path('M220 117L'+x+' '+endY,'flux')+circle(x,endY,4,'shine')+
        text(x,y-7,label)+text(x,y+16,value,'reply');
    });
    body+=circle(220,117,60,'hot')+text(220,123,name,'reply');
    note=sub;
  }
  svg.innerHTML=body;
  caption.textContent=note;
  if(animate) {
    const points=svg.querySelectorAll('circle,rect');
    points.forEach((pt,i)=>pt.animate([{opacity:0},{opacity:1}],{
      duration:390,delay:230+i*610/Math.max(1,points.length-1),fill:'backwards'
    }));
  }
  return holder;
}
