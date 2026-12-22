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
    coredawn:['coredawn',1,'보급이 끊긴 포탑은 즉시 공격 대신 대기합니다.'],
    yutochess:['yutochess',1,'공격력 40 · 레벨 0인 카드의 피해 예시',40],
    hub:['hub',2,'PC A가 점유를 반납한 뒤 PC B가 작업을 인계받습니다.'],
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
  if(stock[id]){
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
