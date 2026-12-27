'use strict';
const byId=id=>document.getElementById(id);
const islands=[
 ['Clover Bay','Kleebucht','Meet Minze by the lanterns and look for the lighthouse across the water.','Roach|Rotauge','River perch|Flussbarsch','Rainbow trout|Regenbogenforelle','Sun king|Sonnenkönig'],
 ['Blossom Harbor','Blütenhafen','Follow the red bridge under the cherry trees. When petals land on the water, watch for the koi.','Blossom barb|Blütenbarbe','Cherry salmon|Kirschlachs','Moonfin koi|Mondflossen-Koi','Dream carp|Traumkarpfen'],
 ['Coral Reef','Korallenriff','Take the long way around the reef. Look through the old stone arch to the islands beyond.','Parrotfish|Papageifisch','Mandarinfish|Mandarinfisch','Crystalfin|Kristallflosse','Star whale|Sternenwal'],
 ['Frost Fjord','Frostfjord','Leave a trail of footprints in the snow. Stay out past sunset for a glimpse of the northern lights.','Silver smelt|Silberstint','Arctic char|Saibling','Ice ray|Eisrochen','Aurora narwhal|Nordlicht-Narwal'],
 ['Honeymead','Honigau','Walk past the clock tower to the orchards. Even on a grey day, the trees hold on to their gold.','Honey loach|Honigschmerle','Apple carp|Apfelkarpfen','Amber pike|Bernsteinhecht','Dragon sturgeon|Drachenstör'],
 ['Moonwood','Mondhain','The path runs between giant mushrooms. Follow the glow down to the crescent at the water’s edge.','Mushroom goby|Pilzgrundel','Mothfish|Nachtfalterfisch','Crescent eel|Mondsichel-Aal','Forest leviathan|Waldleviathan']
];
let island=0;
function visit(where){
    island=(where+6)%6;
    const [name,local,tip,...species]=islands[island];
    byId('scene').src='images/island-'+island+'.webp';
    byId('scene').alt=name+' in Cozy Tides';
    byId('map').src='images/map-'+island+'.webp';
    byId('port').textContent=name;
    byId('note').textContent=tip;
    byId('counter').textContent='0'+(island+1)+' / 06';
    byId('local').textContent='Fish of '+name;
    const note=byId('fishnote');
    note.textContent='Pick a fish to learn its name in the game.';
    note.setAttribute('aria-live','polite');
    const strip=document.querySelector('.fish');strip.replaceChildren();
    species.forEach((s,j)=>{
        const [title,german]=s.split('|');
        const b=document.createElement('button'),pic=new Image();
        pic.src='images/fish-'+(island*4+j)+'.webp';pic.alt='';pic.loading='lazy';
        b.append(pic,title);b.setAttribute('aria-pressed','false');
        b.onclick=()=>{
            for(const fish of strip.children)fish.setAttribute('aria-pressed',String(fish===b));
            note.textContent='Look for “'+german+'” in the Fangbuch under “'+local+'”.';
        };
        strip.append(b);
    });
}
visit(0);
byId('prev').onclick=()=>visit(island-1);
byId('next').onclick=()=>visit(island+1);
const film=byId('film'),video=film.querySelector('video');
if(film.showModal){
    byId('watch').onclick=event=>{
        event.preventDefault();film.showModal();
        video.play().catch(()=>{});
    };
    film.querySelector('button').onclick=()=>film.close();
    film.onclick=e=>{if(e.target===film)film.close()};
    film.onclose=()=>video.pause();
}
document.querySelector('[href="#two"]').onclick=()=>byId('two').open=true;
if(location.hash==='#two')byId('two').open=true;