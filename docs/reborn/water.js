'use strict';
const by=id=>document.getElementById(id);
const show=by('film'),play=by('play');
play.onclick=()=>show.play().catch(()=>play.hidden=true);
show.onplay=()=>{play.hidden=true;by('study').pause()};
show.onended=()=>play.hidden=false;
const lessons=[
['Fly casting in Clover Bay',by('tip').textContent,2],
['A shark turns on Coral Reef','When the shark banks, hold the right mouse button or LT to brake. Release as it turns back, then reel with the left button or RT.',3],
['A ripple trails a diving trout in Moonwood','When the trout slips below the surface, follow the ripples. Use the mouse or left stick to lead the tip. Release both controls to give it line.',4]
];
const study=by('study');
study.onplay=()=>show.pause();
document.querySelectorAll('[data-show]').forEach(button=>button.onclick=()=>{
 const n=Number(button.dataset.show),[label,note,image]=lessons[n];
 document.querySelectorAll('[data-show]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 by('tip').textContent=note;study.setAttribute('aria-label',label);
 study.poster='still-'+image+'.webp';study.src='study-'+n+'.mp4';study.play().catch(()=>{});
});
const rod=by('rod'),aim=by('aim'),pin=by('pin'),gold=rod.querySelector('.gold');
const marks=[[0,-62,'Lift the tip. Let the line unroll.'],[50,32,'Sweep down and out to the right.'],[-47,16,'Follow the turn to the left.']];
let x=0,y=0,i=0,timer=0;
function move(px,py){
 const d=Math.max(1,Math.hypot(px,py)/96);
 x=px/d;y=py/d;
 pin.setAttribute('cx',x);pin.setAttribute('cy',y);
 by('line').setAttribute('d','M0 100 Q'+(x*.25)+' '+(y+32)+' '+x+' '+y);
 if(i>=3)return;
 if(Math.hypot(x-marks[i][0],y-marks[i][1])<=23){
   if(!timer)timer=setTimeout(()=>{timer=0;i++;go()},380);
 }else{clearTimeout(timer);timer=0}
}
function go(){
 gold.setAttribute('stroke-dasharray',100*i/3+' 100');
 by('score').textContent=i===3?'Well played':'0'+(i+1)+' / 03';
 aim.style.display=i===3?'none':'';
 if(i<3)aim.setAttribute('transform','translate('+marks[i][0]+','+marks[i][1]+')');
 by('cue').textContent=i<3?marks[i][2]:'You’ve got it. See you at the pier!';
}
function point(e){
 if(e.type==='pointermove' && e.pointerType==='touch' && !rod.hasPointerCapture(e.pointerId))return;
 const b=rod.getBoundingClientRect();move((e.clientX-b.left)*250/b.width-125,(e.clientY-b.top)*250/b.height-125);
}
rod.onpointerdown=e=>{rod.setPointerCapture(e.pointerId);point(e)};
rod.onpointermove=point;
rod.onkeydown=e=>{
 const dir={ArrowUp:[0,-10],ArrowDown:[0,10],ArrowLeft:[-10,0],ArrowRight:[10,0]}[e.key];
 if(dir){e.preventDefault();move(x+dir[0],y+dir[1])}
};
by('reset').onclick=()=>{clearTimeout(timer);timer=0;i=0;go();move(0,0);rod.focus({preventScroll:true})};
go();
