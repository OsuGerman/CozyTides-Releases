'use strict';
const byId=id=>document.getElementById(id);
const water=byId('water'),slider=byId('slider'),past=byId('past'),now=byId('now');
const captures={
 clover:['Clover Bay · Home pier','The lighthouse and shop across Clover Bay'],
 reef:['Coral Reef · The stone arch','Turquoise shallows below the arch at Coral Reef'],
 honey:['Honeymead · Between the banks','A red boat beside the wooden steps in Honeymead'],
 lanterns:['Blossom Harbor · After dark','Lanterns along the bridge in Blossom Harbor'],
 fjord:['Frost Fjord · Northern lights','Northern lights over the two cabins in Frost Fjord']
};
function slide(){
 water.style.setProperty('--cut',slider.value+'%');
 slider.setAttribute('aria-valuetext',slider.value+'% early preview, '+(100-slider.value)+'% Evening Light');
 const labels=water.querySelectorAll('b');
 labels[0].hidden=slider.valueAsNumber<(water.offsetWidth<580?32:20);
 labels[1].hidden=slider.valueAsNumber>(water.offsetWidth<580?68:80);
}
let current=0;
document.querySelectorAll('.places button').forEach(button=>button.onclick=async()=>{
 const ticket=++current,key=button.dataset.photo;
 const paths=['-before',''].map(suffix=>'abendlicht/'+key+suffix+'.webp');
 water.setAttribute('aria-busy','true');
 try{
  await Promise.all(paths.map(src=>{const img=new Image();img.src=src;return img.decode()}));
  if(ticket!==current)return;
  past.src=paths[0];now.src=paths[1];
  past.alt=captures[key][1]+' in the earlier preview';now.alt=captures[key][1]+' in Evening Light';
  byId('caption').textContent=captures[key][0];
  document.querySelectorAll('.places button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
 }catch{if(ticket===current)byId('caption').textContent='The picture didn’t load. Try again.'}
 finally{if(ticket===current)water.removeAttribute('aria-busy')}
});
slider.addEventListener('input',slide);window.addEventListener('resize',slide);slide();
