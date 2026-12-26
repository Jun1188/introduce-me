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
    cafe:['assets/cafe-mainmenu.png','모두의 카페 시작 화면','모두의 카페'],
    hub:['assets/ai-hub-icon.png','AI Hub 앱 아이콘','AI Hub']
  };
  if(projectImages[id]){
    const [src,alt,label]=projectImages[id];
    const img=document.createElement('img');
    img.src=src; img.alt=alt; img.loading='eager';
    holder.classList.add('project-visual');
    if(id==='coredawn'||id==='hub') holder.classList.add('icon-visual');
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
  } else if(id==='devlog'){
    // Heights on one scale make the design constraint legible without an ornamental trajectory.
    const labels=['일반 점프','경사로 점프','외벽'], values=[8.1,10.6,13];
    body=line(20,214,420,214)+values.map((value,i)=>{
      const x=40+i*135,h=value*12;
      return rect(x,214-h,90,h,i===2?'hot':'dim')+
        text(x+45,202-h,value+'m','reply')+text(x+45,244,labels[i]);
    }).join('');
    note='최대 점프 높이보다 외벽을 높게 설계했습니다.';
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
