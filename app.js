const $ = selector => document.querySelector(selector);
const motion = $('#motion');
const back = $('#back');
const pages = [...document.querySelectorAll('main > section')];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const ease = 'cubic-bezier(.18,.76,.22,1)';
let current = $('#home');
let moving;
let origin;

// Use the same annual totals as the calendar refreshed by GitHub Actions.
const years = [...document.querySelectorAll('.activity-years > details')];
for (const year of years) {
  const line = document.createElement('p');
  line.textContent = year.querySelector('summary').textContent;
  $('#totals').append(line);
}
if (years.length) {
  const months = [...years[0].querySelectorAll('.year-months li')];
  const counts = months.map(row => Number(row.querySelector('strong').textContent.replace(/[^0-9]/g,'')));
  const peak = Math.max(1,...counts);
  const chart = document.createElement('ol');
  chart.className = 'chart';
  chart.setAttribute('aria-label',years[0].querySelector('summary').textContent.slice(0,5)+' 월별 기여 수');
  months.forEach((row,index)=>{
    const item = document.createElement('li');
    item.title = row.textContent;
    item.style.setProperty('--bar',100*counts[index]/peak+'%');
    const number = document.createElement('strong');
    number.textContent = counts[index];
    item.append(number,row.textContent.split(' ')[0]);
    chart.append(item);
  });
  $('#totals').append(chart);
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
  if (e.target.closest('nav') && !e.target.closest('a')) {
    drag=e.pointerId;
    trail.length=0;
  }
});
for (const type of ['pointerup','pointercancel','blur']) addEventListener(type,()=>{drag=null;});
addEventListener('pointermove',e=>{
  if (!moving || !current.classList.contains('map')) return;
  const time=performance.now(), x=e.clientX, y=e.clientY;
  const held=drag===e.pointerId;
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
document.addEventListener('click',e=>{
  const star=e.target.closest('.star');
  if (!star || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || e.defaultPrevented || !moving) return;
  if (!star.hash || star.hash===location.hash || star.target==='_blank') return;
  const rect=star.getBoundingClientRect();
  origin={hash:star.hash,x:rect.left+rect.width/2,y:rect.top+rect.height/2};
  flash(origin);
});
$('.skip').onclick=e=>{
  e.preventDefault();
  $('#main').focus();
};
function show(initial=false) {
  if (location.hash==='#main') { $('#main').focus(); return; }
  const key=location.hash==='#knowledge' ? 'work' : location.hash.slice(1);
  const next=pages.find(p=>p.id===key) || $('#home');
  const from=origin?.hash===location.hash ? origin : {x:w/2,y:h/2};
  origin=null;
  for (const effect of current.getAnimations({subtree:true})) {
    if (effect instanceof Animation && effect.effect?.getTiming().iterations !== Infinity) effect.cancel();
  }
  current.hidden=true;
  current=next;
  current.hidden=false;
  back.hidden=!next.dataset.parent;
  back.href='#'+(next.dataset.parent || 'home');
  document.title=next.querySelector('h1,h2').textContent+' · Jun1188';
  scrollTo(0,0);
  if (!initial) {
    next.tabIndex=-1;
    next.focus({preventScroll:true});
  }
  if (!moving || initial) return;
  next.animate([{opacity:0,transform:'translateY(9px)'},{opacity:1,transform:'none'}],
    {duration:620,easing:ease});
  for (const star of next.querySelectorAll('.star')) {
    const rect=star.getBoundingClientRect();
    const dx=from.x-rect.left-rect.width/2, dy=from.y-rect.top-rect.height/2+9;
    star.animate([{transform:'translate('+dx+'px,'+dy+'px) scale(.52)',filter:'brightness(3)'},
      {transform:'none',filter:'brightness(1)'}],{duration:920,easing:ease});
    star.querySelector('span').animate([{opacity:0},{opacity:1}],{duration:450,delay:320,fill:'backwards'});
  }
  next.querySelector('svg')?.animate([{opacity:0},{opacity:1}],{duration:680,delay:310,fill:'backwards'});
}
addEventListener('hashchange',()=>show());
addEventListener('keydown',e=>{
  if (e.key==='Escape' && !back.hidden) back.click();
});
show(true);
