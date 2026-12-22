// Compare operation counts under an explicitly stated scenario.
for(const panel of document.querySelectorAll('.impact')){
  const slider=panel.querySelector('input');
  if(!slider)continue;
  const rows=panel.querySelectorAll('.rate-row');
  const {base,after,edit,unit}=panel.dataset;
  function paint(){
    const n=Number(slider.value);
    const beforeCount=edit==='base'?n:Number(base);
    const afterCount=edit==='after'?n:Number(after);
    const pct=(beforeCount-afterCount)*100/beforeCount;
    const label=Math.abs(pct).toLocaleString('ko-KR',{maximumFractionDigits:1});
    panel.querySelector('output').textContent=n;
    panel.querySelector('.delta').textContent=pct===0?'변화 없음':label+'% '+(pct>0?'감소':'증가');
    [beforeCount,afterCount].forEach((count,i)=>{
      rows[i].querySelector('b').textContent=count+unit;
      rows[i].querySelector('i').style.width=100*count/Math.max(beforeCount,afterCount)+'%';
    });
  }
  slider.addEventListener('input',paint);
  paint();
}
