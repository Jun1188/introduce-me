// Small explanatory models of the linked revisions. They never call a game or an AI service.
(()=>{
const lab=document.querySelector('[data-lab]');
const text=(x,y,t,c='')=>'<text x="'+x+'" y="'+y+'" class="'+c+'">'+t+'</text>';
const circle=(x,y,r,c='wire')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" class="'+c+'"/>';
const path=(d,c='wire')=>'<path d="'+d+'" class="'+c+'"/>';
const map=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const pin=(x,y,t,on)=>circle(x,y,34,on?'hot':'dim')+text(x,y+5,t);
const modes={
  coredawn:{
    options:['탄약 있음','보급 고갈','기본 탄 없음'],
    draw(i){
      const supplied=i!==2, fire=i===0;
      const ammo=map(3,j=>'<g transform="translate('+(32+j*17)+' 120)">'+path('M0 20V0L5 -9L10 0V20Z',fire?'hot':'dim')+'</g>');
      const tower=path('M160 172L172 146H240L252 172ZM179 146V106L190 96H222L234 107V146Z','hot')+
        path('M214 109H282V122H214Z','hot')+circle(202,117,14,'dim')+circle(202,117,5,'shine');
      const svg=text(55,80,supplied?'보급 모듈':'직접 배치')+ammo+path('M92 129H173',fire?'flux':'wire')+tower+
        path('M283 115H358',i===1?'wire':'flux')+circle(380,115,22,'dim')+circle(380,115,10,i===1?'wire':'hot')+
        (fire?circle(322,115,5,'shine'):i===1?path('M309 106l18 18m0-18-18 18','hot'):circle(380,115,31,'hot'))+
        text(207,51,['발사','보급 대기','즉시 공격'][i],'big')+text(220,215,['HasAmmo + TryConsumeRound','TowerState.Starved','combat.TryAttack(target)'][i],'minor');
      return [svg,['탄 한 발을 소비한 뒤 발사','보급이 없으면 발사를 중지','직접 배치한 타워의 예외'][i],
        ['탄약량 확인과 실제 소모가 모두 성공한 경우입니다. 이 예시에서는 정상 탄과 발사체가 준비돼 있습니다.','기존에는 탄 정의가 없는 경우와 섞여 공격이 가능했습니다. 수정 후에는 탄 확보에 실패하면 대기 상태로 전환합니다.','보급 모듈이 없는 장면에서 기본 탄도 없으면 기존 즉시 공격 처리를 유지합니다. 탄약 고갈과 다른 경우입니다.'][i]];
    }
  },
  cafe:{
    options:['수정 전','수정 후'],initial:1,
    draw(i){
      const svg=text(220,29,'“이 커피 달아요?”')+path('M220 43V65H100V95',i?'wire':'flux')+
        path('M220 43V65H340V95',i?'flux':'wire')+pin(100,126,'커피',!i)+pin(340,126,'달아요',i)+
        text(100,188,'재료 포함 여부')+text(340,188,'주문한 음료의 당도')+
        text(220,235,i?'“살짝 달아요.”':'“네, 커피가 들어가요.”','big');
      return [svg,i?'맛을 먼저 확인':'재료를 먼저 확인',i?'단맛 표현이 있으면 sweetness를 읽습니다. 여기서는 당도가 1인 커피를 예로 들었습니다.':'커피가 들어가는지 먼저 확인하고 바로 반환하므로 단맛을 묻는 부분까지 도달하지 못합니다.'];
    }
  },
  yutochess:{
    options:['일반','족보 일치','꽝'],initial:1,ranges:[['기본 공격력',10,90,40,'']],
    draw(i,base){
      const hit=i===2?0:Math.floor(base*(i===1?1.25:1)+.5);
      const svg=map(3,j=>'<g transform="translate('+(103+j*117)+' '+(j===i?86:100)+') rotate('+((j-1)*8)+')">'+
        '<rect x="-44" y="-59" width="88" height="118" rx="10" class="'+(i===j?'hot':'dim')+'"/>'+
        path(['M-18 -4L18 -38M-18 -38L18 -4','M0 -47L16 -21L0 -6L-16 -21Z','M-15 -24H15'][j],'hot')+
        text(0,26,['×1','×1.25','0'][j],j===i?'big':'')+'</g>')+
        path('M57 196H387')+'<rect x="57" y="192" width="'+(hit*2.88)+'" height="8" rx="4" class="shine"/>'+
        text(220,239,'예상 피해  '+hit,'big');
      return [svg,'공격력 '+base+' → 피해 '+hit,
        ['족보 조건을 만족하지 않으면 기본 피해를 사용합니다.','카드의 발동 조건과 족보가 일치하면 1.25배를 적용하고 가장 가까운 정수로 반올림합니다.','꽝일 때는 공명 보너스를 적용하지 않고 이 공격 카드의 피해가 0이 됩니다.'][i]];
    }
  },
  hub:{
    options:['작업 시작','중복 요청','인계 완료'],
    draw(i){
      const svg=path('M112 180L220 65L328 180Z')+path(i===2?'M112 180L220 65L328 180':'M220 65L112 180','flux')+
        (i===1?path('M328 180L267 115','flux')+path('M254 111l18-15','hot'):'')+
        pin(220,65,'작업 큐',true)+pin(112,180,'PC A',i!==2)+pin(328,180,'PC B',i===2)+
        text(112,238,i===2?'인계 기록 저장':'담당 중')+text(328,238,['대기','점유 불가','새 담당자'][i]);
      return [svg,['PC A가 작업을 맡습니다','PC B는 기다립니다','PC B가 이어받습니다'][i],
        ['작업을 가져갈 때 담당자와 기한을 기록합니다. 처리 중에는 담당자가 기한을 갱신합니다.','A의 점유가 유효하면 B가 같은 작업을 시작할 수 없습니다. 작업 목록을 읽는 것만으로는 실행 권한이 생기지 않습니다.','A가 상태를 기록하고 점유를 반납한 뒤 B가 인계 버전과 완료 기록을 확인해 남은 작업을 맡는 예시입니다.'][i]];
    }
  },
  orders:{
    options:['주제 이탈','단어만 일치','당도 설명'],
    draw(i){
      const answer=['오늘 날씨가 좋네요.','커피가 들어가요.','살짝 달아요.'][i];
      const svg=text(220,27,'“이 커피 달아요?”')+text(220,70,answer,'big')+
        path('M220 84V107H112V132',i?'wire':'flux')+path('M220 84V107H328V132',i?'flux':'wire')+
        pin(112,163,'대체',!i)+pin(328,163,'통과',i)+text(112,224,'메뉴 데이터')+text(328,224,'생성 답변 후보');
      return [svg,['주문 단서 없음','주제는 맞지만 질문과 어긋남','단맛을 언급한 답변'][i],
        ['이 예문에는 주문 관련 단어가 없습니다. 다른 답이 없으면 메뉴 데이터에서 당도에 맞는 대사를 고릅니다.','‘커피’가 포함돼 관련성 검사는 통과합니다. 하지만 플레이어가 물어본 맛에는 답하지 않았습니다.','‘달아’가 주문 단서에 포함됩니다. 이 검사는 당도의 실제 값까지 대조하지 않으므로 별도의 사실 확인이 필요합니다.'][i]];
    }
  },
  flow:{
    options:['이동 중','소지품 열기','카드 배분 중'],
    draw(i){
      const step=2-i;
      const svg=map(3,j=>{
        const y=43+j*81;
        return (j<2?path('M62 '+(y+23)+'v35',j<step?'flux':'wire'):'')+
          circle(62,y,22,j===step?'hot':'dim')+text(62,y+5,'0'+(j+1))+
          text(162,y+5,['입력 잠금','차단 창','이동 단계'][j])+
          path('M225 '+y+'h58',j===step?'flux':'wire')+
          text(352,y+5,j>step?'건너뜀':j===step?['locked','modal_block','move_routes'][j]:'통과','minor');
      });
      return [svg,['이동 경로 선택','보드 입력 차단','배분 완료까지 대기'][i],
        ['MOVE 단계이고 잠금과 팝업이 모두 없으면 보드 클릭을 이동으로 처리합니다.','소지품 창이 열리면 이동 단계여도 modal_block에서 멈춥니다. 배경에 있는 이동 경로는 선택되지 않습니다.','소지품 창이 열린 상태에서 카드 배분까지 겹친 예시입니다. dealing이 먼저 판정돼 locked로 끝납니다.'][i]];
    }
  },
  enemy:{
    options:['순찰','경계','경계 + 벽'],ranges:[['표적 방향',-135,135,60,'°'],['거리',1,46,25,'m']],
    draw(i,angle,dist){
      const half=i?100:45, range=i?40.5:30;
      const rad=a=>a*Math.PI/180;
      const at=(a,d)=>[218+3.3*d*Math.cos(rad(a)),126+3.3*d*Math.sin(rad(a))];
      const [x,y]=at(angle,dist);
      const arc='M218 126 L'+at(-half,range).join(' ')+' A'+range*3.3+' '+range*3.3+' 0 '+(i?1:0)+' 1 '+at(half,range).join(' ')+'Z';
      const fail=dist>range?1:dist>3.5&&Math.abs(angle)>half?2:i===2?3:0;
      const svg=map(4,j=>circle(218,126,33*(j+1)))+
        '<path d="'+arc+'" stroke="currentColor" fill="currentColor" fill-opacity=".14"/>'+
        path('M218 126L'+x+' '+y,fail?'wire':'flux')+circle(218,126,11.55,'hot')+
        path('M216 125h23v2h-23Z','hot')+
        (i===2?'<g transform="translate(218 126) rotate('+angle+')"><path d="M'+dist*1.65+' -22v44" stroke="#ff9f7d" stroke-width="6"/></g>':'')+
        circle(x,y,9,fail?'dim':'hot')+circle(x,y,4,'shine')+
        text(63,35,half*2+'°','big')+text(63,59,range+' m','minor')+
        text(363,239,fail?'미감지':'감지');
      return [svg,['시야 판정 통과','탐지 거리 밖','시야각 밖','벽에 가려짐'][fail],
        [dist<=3.5?'3.5m 이내라 각도 검사를 생략합니다. 벽 검사는 그대로 진행합니다.':'표적이 탐지 거리와 시야각 안에 있고 시선도 막히지 않았습니다. 마지막 위치를 7.5초간 기억합니다.',
        '현재 탐지 한계는 '+range+'m입니다. 거리에서 탈락하면 각도와 벽은 검사하지 않습니다.',
        '포신의 정면에서 좌우 '+half+'°까지 볼 수 있습니다. 경계 상태나 거리를 바꿔 보세요.',
        '거리와 각도를 통과해도 시선이 벽에 막히면 보이지 않습니다. 기억하고 있는 위치는 별도로 추적할 수 있습니다.'][fail]];
    }
  }
};
if(!lab){window.studyModels=modes;return;}
const mode=modes[lab.dataset.lab];
const controls=lab.querySelector('.controls');
const graphic=lab.querySelector('svg');
let current=mode.initial||0;
const buttons=mode.options.map((name,i)=>{
  const b=document.createElement('button');
  b.type='button';
  b.textContent=name;
  b.onclick=()=>{current=i;update(true);};
  controls.append(b);
  return b;
});
const sliders=(mode.ranges||[]).map(([name,min,max,value,unit])=>{
  const label=document.createElement('label');
  const range=document.createElement('input');
  const valueText=document.createElement('span');
  Object.assign(range,{type:'range',min,max,value});
  range.setAttribute('aria-label',name);
  const sync=()=>{
    range.setAttribute('aria-valuetext',range.value+unit);
    valueText.textContent=range.value+unit;
  };
  range.oninput=()=>{sync();update(false);};
  sync();
  label.append(name,valueText,range);
  controls.append(label);
  return range;
});
function update(animate){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===current)));
  const [drawing,title,note]=mode.draw(current,...sliders.map(el=>el.valueAsNumber));
  graphic.innerHTML=drawing;
  lab.querySelector('strong').textContent=title;
  lab.querySelector('.finding p').textContent=note;
  if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
    graphic.animate([{opacity:.55,transform:'translateY(3px)'},{opacity:1,transform:'none'}],{duration:280,easing:'ease-out'});
  }
}
update(false);
lab.hidden=false;
})();