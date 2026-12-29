// Contextual visuals: actual project images for introductions, simple comparisons for technical cases.
function storyFigure(id, rows, animate) {
  const holder=document.createElement('figure');
  holder.className='story-image lab';
  holder.dataset.key=id;
  const caption=document.createElement('figcaption');
  const projectImages={
    coredawn:['assets/coredawn-icon.png','CoreDawn 게임 아이콘','CoreDawn'],
    'chaos-tank-arena':['assets/chaos-tank-arena.jpg','Chaos Tank Arena 대표 아트','Chaos Tank Arena'],
    yutochess:['assets/yutochess-combat.png','윷토체스 전투 화면','윷토체스'],
    cafe:['assets/cafe-mainmenu.png','모두의 카페 시작 화면','모두의 카페']
  };
  if(projectImages[id]){
    const [src,alt,label]=projectImages[id];
    const img=document.createElement('img');
    img.src=src; img.alt=alt; img.loading='eager';
    holder.classList.add('project-visual');
    if(id==='coredawn') holder.classList.add('icon-visual');
    caption.textContent=label;
    holder.append(img,caption);
    return holder;
  }
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg');
  svg.setAttribute('viewBox','0 0 440 260');
  svg.setAttribute('aria-hidden','true');
  holder.append(svg,caption);
  const text=(x,y,label,cls='')=>'<text x="'+x+'" y="'+y+'" class="'+cls+'">'+label+'</text>';
  const rect=(x,y,w,h,cls='dim')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="8" class="'+cls+'"/>';
  const line=(x1,y1,x2,y2,cls='wire')=>'<path d="M'+x1+' '+y1+'L'+x2+' '+y2+'" class="'+cls+'"/>';
  const stock={
    orders:['orders',1,'재료명만 확인하면 단맛 질문에 답하지 못합니다.'],
    enemy:['enemy',1,'거리와 시야각을 확인한 뒤 장애물에 가려지는지 검사합니다.',60,25],
    flow:['flow',1,'소지품 창이 열리면 보드 입력을 막습니다.']
  };
  let body='',note='';
  if(stock[id]){
    const [model,phase,label,...args]=stock[id];
    body=window.studyModels[model].draw(phase,...args)[0];
    note=label;
  } else if(id==='collaboration-case'){
    holder.classList.add('workflow-visual');
    svg.setAttribute('role','img');
    svg.removeAttribute('aria-hidden');
    svg.setAttribute('aria-label','AI 교차 검토로 코드 오류와 원인을 찾고, 발생 상황과 해결 방법을 개발 로그에 기록하면 다음 AI가 그 기록을 읽고 개발을 이어가는 과정');
    const stage=(x,step,label,icon,lines)=>`<g class="work-step" style="--step:${step}"><rect class="work-frame" x="${x}" y="43" width="126" height="174" rx="12"/>
      <text class="work-number" x="${x+63}" y="69">0${step+1}</text><g transform="translate(${x+33} 81)">${icon}</g>
      <text class="work-title" x="${x+63}" y="158">${label}</text><text class="work-detail" x="${x+63}" y="181">${lines[0]}</text><text class="work-detail" x="${x+63}" y="201">${lines[1]}</text></g>`;
    const review='<rect x="4" y="4" width="49" height="40" rx="5"/><path d="M14 17l-6 5 6 5m15-10 6 5-6 5M24 15l-6 16"/><circle cx="44" cy="36" r="9" class="work-badge work-check"/><path class="work-check" d="M51 43l7 7"/>';
    const log='<path d="M11 2h30l10 10v40H11zM41 2v10h10"/><path class="work-check" d="M17 21l2 2 4-5m-6 13 2 2 4-5m-6 13 2 2 4-5"/><path d="M28 21h15m-15 10h15m-15 10h11"/>';
    const handoff='<rect x="2" y="2" width="34" height="24" rx="4"/><path d="M10 10h17m-17 7h10"/><rect x="24" y="30" width="34" height="24" rx="4"/><path class="work-check" d="M19 29v12h-7m2-4-5 4 5 4M43 18h11v9m-4-4 4 4 4-4M34 41l5 5 10-12"/>';
    body='<path class="work-track" d="M134 131H157M283 131H306 M151 127l5 4-5 4M300 127l5 4-5 4"/><path class="work-signal" pathLength="1" d="M134 131H157"/><path class="work-signal" style="--step:1" pathLength="1" d="M283 131H306"/>'+
      stage(8,0,'교차 검토',review,['코드 오류 발견','원인 확인'])+stage(157,1,'개발 로그',log,['오류 발생 상황','해결 방법 기록'])+stage(306,2,'작업 인계',handoff,['다음 AI가','바로 개발 재개']);
    note='같은 오류를 다시 조사하지 않고 이전 작업부터 개발을 이어갈 수 있습니다.';
  } else if(id==='hub'){
    holder.classList.add('workflow-visual','hub-visual');
    svg.setAttribute('role','img');svg.removeAttribute('aria-hidden');
    svg.setAttribute('aria-label','Codex와 Claude가 AI Hub에 연결되고 공유 기록, 작업 큐, 디버깅 기능을 통해 PC 간 작업을 이어가는 구조');
    const hubRow=(y,i,label,mark)=>`<g class="hub-row" style="--step:${i}"><rect class="work-frame" x="148" y="${y}" width="144" height="32" rx="5"/><g transform="translate(158 ${y+8})">${mark}</g><text class="work-title" x="229" y="${y+21}">${label}</text></g>`;
    body='<g class="hub-device"><rect class="work-frame" x="5" y="61" width="100" height="52" rx="8"/><rect class="work-frame" x="5" y="146" width="100" height="52" rx="8"/><text class="work-title" x="55" y="92">Codex</text><text class="work-title" x="55" y="177">Claude</text></g>'+
      '<path class="work-track" d="M105 87H118V102H136 M105 172H118V153H136 M304 102H322V87H335 M304 153H322V172H335"/>'+
      '<rect class="hub-shell" x="136" y="42" width="168" height="169" rx="11"/><path class="work-track" d="M136 77H304"/><circle cx="149" cy="60" r="2.5" class="hub-dot"/><circle cx="158" cy="60" r="2.5" class="hub-dot"/><text class="hub-title" x="220" y="65">AI Hub</text>'+
      hubRow(88,0,'공유 기록','<path d="M2 1h12v16H2zM5 6h6m-6 4h6m-6 4h4"/>')+
      hubRow(126,1,'작업 큐','<path d="M2 3h12M2 8h12M2 13h7m1 1 2 2 4-5"/>')+
      hubRow(164,2,'디버깅','<path d="M1 14l4-6 3 3 4-8 4 5"/>')+
      '<g class="hub-device"><rect class="work-frame" x="335" y="61" width="100" height="52" rx="8"/><rect class="work-frame" x="335" y="146" width="100" height="52" rx="8"/><path d="M351 74h19v14h-19zM355 92h11m-5-4v4 M351 159h19v14h-19zM355 177h11m-5-4v4"/><text class="work-title" x="400" y="92">PC A</text><text class="work-title" x="400" y="177">PC B</text></g>'+
      '<path class="work-signal" pathLength="1" d="M105 87H118V102H136"/><path class="work-signal" style="--step:1" pathLength="1" d="M105 172H118V153H136"/><path class="work-signal" style="--step:2" pathLength="1" d="M304 102H322V87H335"/><path class="work-signal" style="--step:3" pathLength="1" d="M304 153H322V172H335"/>';
    note='AI와 PC가 바뀌어도 기록과 작업 상태를 공유합니다.';
  } else if(id==='creating'){
    // Two substantive subjects, not a decorative network of spokes.
    body=rect(12,25,200,180)+rect(228,25,200,180)+
      text(112,58,'전공 멘토링','minor')+text(112,109,'C++','big')+
      text(112,147,'코드 설명')+text(112,173,'문제 풀이')+
      text(328,58,'수학 멘토링','minor')+text(328,103,'선형대수학')+
      text(328,137,'이산수학')+text(328,171,'대학수학')+
      text(220,244,'멘티에 맞춰 설명하고 함께 문제를 해결했습니다.','minor');
  } else if(id==='community'){
    holder.classList.add('community-growth');
    // The bars use the same scale: 30 and 80 Discord members, with alumni included in the latter.
    const memberCounts=[30,80];
    body=text(220,18,'IDIOTS Discord 구성원 변화','minor')+
      line(36,216,404,216)+memberCounts.map((value,i)=>{
        const x=i===0?65:270, h=value/80*142;
        return '<rect x="'+x+'" y="'+(216-h)+'" width="105" height="'+h+'" rx="5" class="growth-bar '+(i?'hot':'dim')+'"/>'+
          text(x+52.5,205-h,'약 '+value+'명','growth-label')+
          text(x+52.5,242,i?'현재':'초기','reply');
      }).join('')+
      '<path d="M190 136h60m-12-9 12 9-12 9" class="growth-arrow" fill="none"/>';
    note='현재 수치에는 졸업생이 포함됩니다.';
  } else if(id==='activity'){
    const max=Math.max(1,...rows.map(r=>+r[2]));
    body=rows.map(([year,count,value],i)=>{
      const x=220+(i-(rows.length-1)/2)*120,h=145*value/max;
      return rect(x-28,198-h,56,h,'hot')+text(x,180-h,count)+text(x,230,year);
    }).join('');
    note='GitHub 공개 프로필 기준 연도별 기여 수';
  } else {
    // Labels describe real roles or compare actual before/after states; avoid spokes, duplicate circles and pulsing dots.
    const h=Math.min(72, Math.floor(210/rows.length));
    body=rows.map(([label,value],i)=>{
      const y=16+i*(h+8);
      return rect(15,y,410,h,(id==='cup'?i===0:i===rows.length-1)?'hot':'dim')+
        text(220,y+22,label,'minor')+text(220,y+46,value,'reply');
    }).join('');
  }
  svg.innerHTML=body;
  caption.textContent=note;
  if(!note) caption.hidden=true;
  if(animate) svg.animate([{opacity:0,transform:'translateY(4px)'},{opacity:1,transform:'none'}],
    {duration:360,easing:'ease-out',fill:'backwards'});
  return holder;
}
