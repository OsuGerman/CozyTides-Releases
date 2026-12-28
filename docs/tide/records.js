const records = ["Fenster zum Hafen","Blüten am Kai","Unter der Lagune","Schnee auf den Dielen","Schatten im Klee","Wo die Käuze wohnen"];
const buttons = [...document.querySelectorAll('.songs button')];
const audio = document.getElementById('sound');
const play = document.getElementById('play');
const toggle = () => {
    const active = !audio.paused && !audio.ended;
    document.querySelector('.player').classList.toggle('playing',active);
    play.querySelector('path').setAttribute('d',active?'M8 6h6v20H8zm10 0h6v20h-6z':'M10 5 27 16 10 27Z');
    play.setAttribute('aria-label',active?'Pause preview':'Play preview');
};
const listen=()=>audio.play().catch(toggle);
for(const event of ['play','pause','ended','error']) audio.addEventListener(event,toggle);
play.addEventListener('click',()=>audio.paused?listen():audio.pause());
buttons.forEach((button,i)=>button.addEventListener('click',()=>{
    if(button.getAttribute('aria-pressed')==='true'){if(audio.paused) listen();return}
    const playing = !audio.paused;
    buttons.forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    document.getElementById('jacket').src='tide/'+button.dataset.art+'.webp';
    document.getElementById('side').textContent=String(i+1).padStart(2,'0');
    document.getElementById('tune').textContent=records[i];
    audio.src='tide/record-'+i+'.mp3';
    if(playing)listen();
}));

const slider=document.getElementById("point");
function timeString(seconds){return "0:"+String(Math.min(30,Math.floor(seconds))).padStart(2,"0")}
function update(){
    slider.max=audio.duration||29.5;
    slider.value=audio.currentTime;
    document.getElementById("clock").textContent=timeString(audio.currentTime);
    document.getElementById("duration").textContent=timeString(Math.round(audio.duration||29.5));
}
slider.addEventListener("input",()=>{audio.currentTime=Number(slider.value)});
for(const event of ["loadedmetadata","emptied","timeupdate"])audio.addEventListener(event,update);
audio.controls=false;
document.getElementById("progress").hidden=false;
