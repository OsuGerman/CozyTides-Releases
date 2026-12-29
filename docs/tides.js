'use strict';
const byId=id=>document.getElementById(id);
const one=(selector,root=document)=>root.querySelector(selector);
const all=(selector,root=document)=>[...root.querySelectorAll(selector)];
// Markup buttons are inert until this deferred script can bind them.
// Navigation, downloads and the field guide are native links and details.
all('button[disabled]').forEach(button=>{button.disabled=false});
document.documentElement.classList.remove('plain');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const motion=(el,frames,options)=>{
    if(!reduced.matches && el.animate)return el.animate(frames,options);
};
// Slow connections get the small lighthouse illustration and a typeset
// title until the actual artwork is complete. Keep both when a request fails.
all('.landscape.waiting,.wordmark.waiting').forEach(wrapper=>{
    const first=one('img',wrapper);
    const reveal=()=>{
        if(first.naturalWidth)wrapper.classList.remove('waiting');
    };
    if(first.complete)reveal();
    else first.addEventListener('load',reveal,{once:true});
});
const menu=byId('menuButton');
function setMenu(open){
    menu.setAttribute('aria-expanded',String(open));
    byId('links').classList.toggle('open',open);
    one('use',menu).setAttribute('href',open?'#cross':'#menu');
}
menu.addEventListener('click',event=>{
    const open=menu.getAttribute('aria-expanded')!=='true';
    setMenu(open);
    if(open && !event.detail)one('#links a').focus();
});
document.addEventListener('click',event=>{if(!menu.contains(event.target)) setMenu(false)});
document.addEventListener('focusin',event=>{if(!event.target.closest('nav')) setMenu(false)});
document.addEventListener('keydown',event=>{
    if(event.key==='Escape' && byId('links').classList.contains('open')){
        setMenu(false);
        menu.focus();
    }
});
const islands=[
 ['Clover Bay','Kleebucht','Meet Minze by the pier. Three letters lead to the lighthouse in the village.','Roach|Rotauge','River perch|Flussbarsch','Rainbow trout|Regenbogenforelle','Sun king|Sonnenkönig'],
 ['Blossom Harbor','Blütenhafen','Follow the red bridge under the cherry trees. When petals land on the water, watch for the koi.','Blossom barb|Blütenbarbe','Cherry salmon|Kirschlachs','Moonfin koi|Mondflossen-Koi','Dream carp|Traumkarpfen'],
 ['Coral Reef','Korallenriff','Take the long way around the reef. Look through the old stone arch to the islands beyond.','Parrotfish|Papageifisch','Mandarinfish|Mandarinfisch','Crystalfin|Kristallflosse','Star whale|Sternenwal'],
 ['Frost Fjord','Frostfjord','Leave a trail of footprints in the snow. Stay out past sunset for a glimpse of the northern lights.','Silver smelt|Silberstint','Arctic char|Saibling','Ice ray|Eisrochen','Aurora narwhal|Nordlicht-Narwal'],
 ['Honeymead','Honigau','Walk past the clock tower to the orchards. Even on a grey day, the trees hold on to their gold.','Honey loach|Honigschmerle','Apple carp|Apfelkarpfen','Amber pike|Bernsteinhecht','Dragon sturgeon|Drachenstör'],
 ['Moonwood','Mondhain','The path runs between giant mushrooms. Follow the glow down to the crescent at the water’s edge.','Mushroom goby|Pilzgrundel','Mothfish|Nachtfalterfisch','Crescent eel|Mondsichel-Aal','Forest leviathan|Waldleviathan']
];
const connection=navigator.connection;
const conserve=connection?.saveData||/^(slow-2g|2g|3g)$/.test(connection?.effectiveType)||connection?.downlink<1.6;
const audioMix=createHarbor();
if(byId('islands')){
    setUpBay();
    setUpFishing();
    setUpGuide();
    evening();
}
setUpGallery();

// On a slow connection native lazy loading can fetch several screens at
// once. Give the first view and explicit choices priority over distant
// thumbnails. Without JS or an observer each original src still works.

if(('IntersectionObserver' in window) && conserve){
    const ashore=new IntersectionObserver(entries=>{
        for(const entry of entries){
            const photo=entry.target;
            if(!entry.isIntersecting)continue;
            if(!photo.hasAttribute('src'))photo.src=photo.dataset.onshore;
            delete photo.dataset.onshore;
            ashore.unobserve(photo);
        }
    },{rootMargin:'170px 0px'});
    all('img[loading=lazy]').forEach(photo=>{
        if(!photo.hasAttribute('src') || photo.complete)return;
        photo.dataset.onshore=photo.getAttribute('src');
        photo.removeAttribute('src');
        ashore.observe(photo);
    });
}

// Keep the last complete photograph in view while the new weather loads.
function setUpBay(){
    const scene=one('.hero'), landscape=one('.landscape');
    const dial=all('[data-scene]');
    const status=byId('time');
    const showPending=active=>{
        for(const t of dial) t.toggleAttribute('data-pending',t===active);
        status.setAttribute('aria-busy',String(!!active));
    };
    let requested=0;
    dial.forEach(button=>button.addEventListener('click',async()=>{
        const n=++requested;
        const key=button.dataset.scene;
        const label=button.getAttribute('aria-label');
        if(scene.dataset.time===key && !landscape.classList.contains('waiting')){
            showPending(null);
            status.textContent=label;
            return;
        }
        showPending(button);
        const next=new Image();
        next.alt='';
        next.fetchPriority='high';
        next.sizes='(max-width: 800px) 100vw, max(100vw, 145vh, 1180px)';
        next.srcset='images/compact-'+key+'.webp 1440w, images/'+key+'.webp 2560w';
        next.src='images/'+key+'.webp';
        try{await next.decode()}catch{
            if(n===requested){
                showPending(null);
                status.textContent='Try again';
                button.dataset.failed='true';
            }
            return;
        }
        if(n!==requested) return;
        showPending(null);
        status.textContent=label;
        delete button.dataset.failed;
        scene.dataset.time=key;
        audioMix.mix(key);
        for(const t of dial) t.setAttribute('aria-pressed',String(t===button));
        const old=all('img',landscape);
        const loaded=!landscape.classList.contains('waiting');
        landscape.insertBefore(next,byId('harbor'));
        scene.dispatchEvent(new Event('weather'));
        landscape.classList.remove('waiting');
        const transition=loaded && motion(next,[{opacity:0},{opacity:1}],{duration:570,easing:'ease-in-out'});
        if(transition) await transition.finished.catch(()=>{});
        old.forEach(img=>img.remove());
    }));
}

// In-game rarity and a matching basic bait for each species (Species in Tides.h).
const grades=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Celestial'];
const baits=['worm','corn','shrimp','glowworm'];
const angling=[
    [[0,0],[1,1],[2,2],[4,3]], [[0,0],[1,1],[3,3],[5,2]],
    [[1,1],[2,2],[3,3],[6,3]], [[1,0],[2,1],[4,2],[6,3]],
    [[1,0],[2,1],[4,2],[6,3]], [[2,1],[3,2],[5,3],[6,3]]
];

// The website catch book never talks to a game save. It also works without storage.
function setUpFishing(){
    const ports=all('[data-port]');
    const fish=one('.fish');
    const status=byId('status');
    const cast=byId('cast');
    const ledger='cozy-tides.fish.v1';
    const caught=new Set();
    try{
        const saved=JSON.parse(localStorage.getItem(ledger));
        if(Array.isArray(saved)) saved.filter(n=>Number.isInteger(n)&&n>=0&&n<24).forEach(n=>caught.add(n));
    }catch{}
    let island=0,biteTimer;
    const setState=(state,call,text)=>{
        byId('fishing').dataset.game=state;
        cast.setAttribute('aria-disabled',String(state==='wait'));
        one('span',cast).textContent=call;
        status.textContent=text;
    };
    function updateScore(){
        byId('score').textContent=caught.size+' of 24 caught';
        byId('ledger').setAttribute('aria-label','Open your pocket logbook. '+caught.size+' of 24 caught.');
        all('button',fish).forEach((btn,j)=>{
            const landed=caught.has(island*4+j);
            btn.classList.toggle('caught',landed);
            btn.setAttribute('aria-label',btn.textContent+(landed?', caught':''));
        });
    }
    function inspect(idx){
        const [englishPort,local,,...species]=islands[island];
        all('button',fish).forEach((el,j)=>el.setAttribute('aria-pressed',String(j===idx)));
        const german=species[idx].split('|')[1];
        const [rarity,bait]=angling[island][idx];
        const info=document.createElement('strong');
        const gameText=value=>{
            const text=document.createElement('span');
            text.lang='de';
            text.textContent=value;
            return text;
        };
        info.append(gameText(german),' · '+grades[rarity]+' · Try '+baits[bait]+'.');
        byId('fishnote').replaceChildren(info,document.createElement('br'),'Find it in the Catch Book under “'+englishPort+'” (',gameText(local),').');
    }
    function visit(where){
        clearTimeout(biteTimer);
        island=(where+ports.length)%ports.length;
        const [name,local,tip,...species]=islands[island];
        byId('fishing').dataset.place=island;
        const src='images/island-'+island+'.webp';
        ports.forEach((b,i)=>b.setAttribute('aria-pressed',String(island===i)));
        delete byId('scene').dataset.onshore;
        if(byId('scene').getAttribute('src')!==src){
            byId('scene').src=src;
            motion(one('.print'),[{transform:'translateY(7px) rotate(0deg)'},{transform:'translateY(-3px) rotate(-3deg)'},{}],{duration:460,easing:'ease-out'});
        }
        byId('scene').alt=name+' in Cozy Tides';
        one('.zoom').dataset.gallery=island;
        byId('port').textContent=name;
        byId('note').textContent=tip;
        byId('counter').textContent='0'+(island+1)+' / 06';
        byId('local').textContent=local;
        byId('fishnote').textContent='Pick a fish for its German name, rarity and bait.';
        fish.replaceChildren();
        species.forEach((s,j)=>{
            const b=document.createElement('button'),pic=new Image();
            pic.src='images/fish-'+(island*4+j)+'.webp';
            pic.alt='';pic.loading='lazy';pic.fetchPriority='low';
            b.append(pic,s.split('|')[0]);
            b.setAttribute('aria-pressed','false');
            b.onclick=()=>inspect(j);
            fish.append(b);
        });
        const box=one('.route');
        const boat=one('.sailing');
        const heading=ports[island];
        function dock(){
            const w=heading.offsetWidth;
            const x=heading.offsetLeft+w*(island%3===2 ? .08 : .92)-boat.offsetWidth*.5;
            const y=heading.offsetTop+one('i',heading).offsetHeight*.53;
            boat.style.transform='translate('+x+'px,'+y+'px)';
        }
        dock();
        box.dock=dock;
        setState('idle','Cast a line','Try fishing right here in your browser.');
        updateScore();
    }
    ports.forEach((p,i)=>p.addEventListener('click',()=>visit(i)));
    byId('prev').onclick=()=>visit(island-1);
    byId('next').onclick=()=>visit(island+1);
    cast.onclick=()=>{
        const state=byId('fishing').dataset.game;
        if(state==='wait')return;
        if(state==='idle'){
            const options=[0,1,2,3];
            const fresh=options.filter(i=>!caught.has(island*4+i));
            const pool=fresh.length?fresh:options;
            const idx=pool[Math.floor(Math.random()*pool.length)];
            const swimmer=byId('swimmer');
            swimmer.dataset.index=idx;
            swimmer.src='images/fish-'+(island*4+idx)+'.webp';
            audioMix.effect('cast');
            setState('wait','Waiting…','Keep an eye on the float.');
            biteTimer=setTimeout(()=>{
                audioMix.effect('bite');
                setState('bite','Reel in!','The float dipped! Reel in your fish.');
            },1100+Math.random()*1100);
            return;
        }
        audioMix.effect('land');
        const allLocal=[0,1,2,3],missing=allLocal.filter(i=>!caught.has(island*4+i));
        const idx=Number(byId('swimmer').dataset.index);
        caught.add(island*4+idx);
        try{localStorage.setItem(ledger,JSON.stringify([...caught]))}catch{}
        updateScore();
        inspect(idx);
        const choice=fish.children[idx];
        motion(one('img',choice),[
            {transform:'translateY(0) scale(.8) rotate(-4deg)'},
            {transform:'translateY(-23px) scale(1.17) rotate(8deg)'},
            {transform:'translateY(-5px) rotate(-6deg)'}
        ],{duration:560,easing:'ease-out'});
        const fishName=choice.textContent.toLowerCase();
        const article=/^[aeiou]/.test(fishName)?'an':'a';
        const phrase=caught.size===24?'All 24 fish caught!':missing.length===1?'All four here! Try another island.':'You landed '+article+' '+fishName+'!';
        setState('idle','Cast again',phrase);
    };
    visit(0);
    const route=one('.route');
    if('ResizeObserver' in window)new ResizeObserver(()=>route.dock()).observe(route);
    else addEventListener('resize',()=>route.dock());

    // Show two facing pages on wide screens, or one thumb-friendly page on a phone.
    const book=byId('pocketbook');
    const small=matchMedia('(max-width:740px)');
    const pageMode=()=>small.matches?1:2;
    let first=0;
    function openBook(where){
        const pages=pageMode();
        first=Math.floor(((where+6)%6)/pages)*pages;
        const spread=one('.spread',book);
        const turnWithFocus=spread.contains(document.activeElement);
        spread.replaceChildren();
        for(let i=first;i<first+pages;i++){
            const [name,local,,...species]=islands[i];
            const page=document.createElement('section');
            const title=document.createElement('h3');
            title.textContent=name;
            const port=document.createElement('small');
            port.textContent=local;
            port.lang='de';
            title.append(port);
            page.append(title);
            species.forEach((s,j)=>{
                const [english,german]=s.split('|');
                const b=document.createElement('button'),pic=new Image();
                const row=document.createElement('span');
                const translation=document.createElement('small');
                const check=document.createElement('i');
                pic.src='images/fish-'+(i*4+j)+'.webp';
                pic.alt='';
                translation.textContent=german;
                translation.lang='de';
                row.append(english,translation);
                check.setAttribute('aria-hidden','true');
                const known=caught.has(i*4+j);
                if(known)check.textContent='✓';
                b.append(pic,row,check);
                b.setAttribute('aria-label',english+' · '+german+(known?', caught':', not caught')+'. Fish in '+name);
                b.onclick=()=>{
                    book.close();
                    visit(i);
                    inspect(j);
                    byId('fishing').scrollIntoView({block:'center'});
                    cast.focus({preventScroll:true});
                };
                page.append(b);
            });
            spread.append(page);
        }
        const count=pages===1?String(first+1):String(first+1)+'–'+(first+2);
        byId('total').textContent=(pages===1?'Island ':'Islands ')+count+' of 6  ·  '+caught.size+' caught in this browser';
        if(!book.open)book.showModal();
        if(turnWithFocus)one('button',spread).focus({preventScroll:true});
        motion(spread,[{opacity:.6,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:270,easing:'ease-out'});
    }
    const turn=direction=>openBook(first+direction*pageMode());
    if(book.showModal){
        byId('ledger').onclick=()=>openBook(island);
        book.onclick=event=>{if(event.target===book)book.close()};
        one('.toolbar button',book).onclick=()=>book.close();
        one('.back',book).onclick=()=>turn(-1);
        one('.forward',book).onclick=()=>turn(1);
        book.onkeydown=e=>{
            if(e.key==='ArrowRight')turn(1);
            if(e.key==='ArrowLeft')turn(-1);
        };
        small.addEventListener('change',()=>{if(book.open)openBook(first)});
    }else byId('ledger').disabled=true;
}

function setUpGallery(){
    const film=byId('film'),album=byId('album'),video=film?.querySelector('video');
    let slide=0;
    const photos=islands.map(([name],i)=>['island-'+i,name]);
    photos.push(['friends','Fishing together in Clover Bay'],['house','The fisher’s cottage'],
        ['../fangwind/rowboat','Rowing out into the turquoise shallows'],
        ['../fangwind/swordfish','A swordfish leaps into the sunlight at Coral Reef'],
        ['../fangwind/home','Carved records on a shelf overlooking the bay'],
        ['../fangwind/fire','Two friends warming up by a campfire in the snow']);
    if(!film){
        photos.length=0;
        all('[data-photo]').forEach(button=>photos.push([button.dataset.photo,one('img',button).alt]));
    }
    function show(i){
        slide=(i+photos.length)%photos.length;
        const [file,name]=photos[slide];
        const photo=byId('photo'),caption=byId('caption');
        const index=String(slide+1).padStart(2,'0')+' / '+String(photos.length).padStart(2,'0');
        photo.setAttribute('aria-busy','true');
        photo.onload=()=>{
            photo.setAttribute('aria-busy','false');
            caption.textContent=index+'  ·  '+name;
        };
        photo.onerror=()=>{
            photo.setAttribute('aria-busy','false');
            caption.textContent=index+'  ·  Photo unavailable. Try another.';
        };
        photo.src='images/'+file+'.webp';
        photo.alt=name+' in Cozy Tides';
        caption.textContent=index+'  ·  Loading photo…';
        if(!album.open)album.showModal();
    }
    if(!album.showModal){
        all('[data-gallery]').forEach(b=>b.onclick=()=>location.assign('images/'+photos[+b.dataset.gallery][0]+'.webp'));
        return;
    }
    if(film){
        const message=byId('movie-error');
        video.onerror=()=>{video.hidden=true;message.hidden=false};
        let take=0;
        const description=byId('film-description');
        const trailer=description.textContent;
        const direct=one('a',message);
        const title=one('.toolbar span',film);
        all('[data-film],[data-tour]').forEach(link=>link.addEventListener('click',event=>{
            if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
            event.preventDefault();
            const tour=link.hasAttribute('data-tour');
            const label=tour?'Heimathafen · Island tour':'The long way home · Gameplay trailer';
            title.textContent=label;
            description.textContent=tour?'A view from the pier on each of the six islands. Natural sounds, no speech.':trailer;
            video.setAttribute('aria-label',label);
            const clip=new URL(link.href);
            direct.href=clip.href;
            clip.hash='';
            // Keep the original link and error fallback in full HD.
            if(!tour && (conserve || innerWidth<830)){
                clip.pathname=clip.pathname.replace(/the-long-way-home\.mp4$/, 'the-long-way-home-720.mp4');
            }
            message.hidden=true;
            video.hidden=false;
            film.showModal();
            audioMix.film(true);
            one('.hero').dispatchEvent(new Event('weather'));
            const id=++take;
            if(video.src!==clip.href || video.error)video.src=clip.href;
            video.currentTime=Number(link.dataset.film)||0;
            video.play().catch(()=>{if(id===take && video.error)video.onerror()});
        }));
        film.onclose=()=>{
            take++;
            video.pause();
            audioMix.film(false);
            one('.hero').dispatchEvent(new Event('weather'));
        };
    }
    for(const popup of [film,album].filter(Boolean)){
        one('.toolbar button',popup).onclick=()=>popup.close();
        popup.onclick=e=>{if(e.target===popup)popup.close()};
    }
    all('[data-gallery]').forEach(b=>b.onclick=()=>show(+b.dataset.gallery));
    one('.back',album).onclick=()=>show(slide-1);
    one('.forward',album).onclick=()=>show(slide+1);
    album.onkeydown=e=>{
        if(e.key==='ArrowRight')show(slide+1);
        if(e.key==='ArrowLeft')show(slide-1);
    };
    let start;
    album.addEventListener('touchstart',e=>start=e.touches.length===1?e.touches[0]:null,{passive:true});
    album.addEventListener('touchend',e=>{
        if(!start)return;
        const dx=e.changedTouches[0].clientX-start.clientX;
        const dy=e.changedTouches[0].clientY-start.clientY;
        if(Math.abs(dx)>Math.max(Math.abs(dy)*1.5,50))show(slide+(dx<0?1:-1));
        start=null;
    });
}
function setUpGuide(){
    const ids=all('#links a');
    const anchors=ids.map(a=>byId(a.hash.slice(1)));
    const track=()=>{
        const edge=window.innerHeight*.37;
        const i=anchors.reduce((n,element,k)=>element.getBoundingClientRect().top<=edge?k:n,-1);
        ids.forEach((a,k)=>{
            if(k===i)a.setAttribute('aria-current','location');
            else a.removeAttribute('aria-current');
        });
    };
    let pending=false;
    const queue=()=>{
        if(!pending){
            pending=true;
            requestAnimationFrame(()=>{track();pending=false});
        }
    };
    addEventListener('scroll',queue,{passive:true});
    addEventListener('resize',queue);
    queue();
    const openTopic=hash=>{
        if(hash==='#two'||hash==='#de')byId(hash.slice(1)).open=true;
    };
    all('[href="#two"],[href="#de"]').forEach(a=>a.addEventListener('click',()=>openTopic(a.hash)));
    const deepLink=()=>openTopic(location.hash);
    addEventListener('hashchange',deepLink);
    deepLink();
}

// The only audio context is created by a deliberate click. There are no
// background requests for the recordings while the harbor is muted.
function createHarbor(){
    const toggle=byId('sound');
    const Source=window.AudioContext||window.webkitAudioContext;
    if(!Source){
        toggle.hidden=true;
        return {mix(){},effect(){},film(){}};
    }
    const files=new Map(),layers=new Map();
    let ctx,master,enabled=false,trailer=false,preset='sunset',hibernate;
    const audible=()=>enabled && !document.hidden && !trailer;
    function reflect(){
        toggle.setAttribute('aria-pressed',String(enabled));
        toggle.setAttribute('aria-label',(enabled?'Sound on':'Sound off')+' · Harbor sounds');
        toggle.title=enabled?'Mute harbor sounds':'Play harbor sounds';
        one('use',toggle).setAttribute('href',enabled?'#volume':'#mute');
        one('span',toggle).textContent=enabled?'Sound on':'Sound off';
    }
    function getTake(key){
        if(!files.has(key)){
            files.set(key,fetch('sounds/'+key+'.mp3').then(response=>{
                if(!response.ok)throw Error('Missing recording');
                return response.arrayBuffer();
            }).then(data=>ctx.decodeAudioData(data)).catch(error=>{
                files.delete(key);
                throw error;
            }));
        }
        return files.get(key);
    }
    function toggleMixer(){
        if(!ctx)return;
        clearTimeout(hibernate);
        if(audible()){
            ctx.resume().catch(()=>{enabled=false;reflect()});
            master.gain.setTargetAtTime(1,ctx.currentTime,.12);
        }else{
            master.gain.setTargetAtTime(0,ctx.currentTime,.035);
            hibernate=setTimeout(()=>{if(!audible())ctx.suspend().catch(()=>{})},240);
        }
    }
    function gain(key){
        if(key==='shore')return preset==='rain'? .44 : .89;
        if(key!==preset)return 0;
        return ({day:.24,night:.67,rain:.72})[key];
    }
    async function loop(key){
        if(layers.has(key))return;
        try{
            const take=await getTake(key);
            if(layers.has(key))return;
            const source=ctx.createBufferSource(),volume=ctx.createGain();
            source.buffer=take;
            source.loop=true;
            source.connect(volume).connect(master);
            volume.gain.value=0;
            layers.set(key,volume);
            source.start();
            volume.gain.setTargetAtTime(gain(key),ctx.currentTime,.45);
        }catch{
            if(key==='shore'){
                enabled=false;
                toggleMixer();
                reflect();
                one('span',toggle).textContent='Try sound';
                toggle.setAttribute('aria-label','Try sound · Retry loading harbor sounds');
                toggle.title='Could not load the harbor sounds. Try again.';
            }
        }
    }
    function mix(scene){
        preset=scene;
        if(!enabled)return;
        loop('shore');
        if(preset!=='sunset')loop(preset);
        layers.forEach((v,key)=>v.gain.setTargetAtTime(gain(key),ctx.currentTime,.37));
    }
    async function effect(key){
        if(!audible())return;
        try{
            const take=await getTake(key);
            if(!audible())return;
            const hit=ctx.createBufferSource(),volume=ctx.createGain();
            volume.gain.value=key==='cast'? .44 : .9;
            hit.buffer=take;
            hit.connect(volume).connect(master);
            hit.start();
        }catch{}
    }
    toggle.onclick=()=>{
        if(!ctx){
            try{
                ctx=new Source();
                master=ctx.createGain();
                master.gain.value=0;
                master.connect(ctx.destination);
            }catch{toggle.hidden=true;return}
        }
        enabled=!enabled;
        reflect();
        toggleMixer();
        mix(preset);
    };
    document.addEventListener('visibilitychange',toggleMixer);
    return {mix,effect,film(open){trailer=open;toggleMixer()}};
}

// Brief excerpts from the island journal, translated alongside the original.
if(byId('letters')){
    audioMix.mix('night');
    const quotes=[
        ['Dad, I can see your sail from the window.','Papa, ich sehe dein Segel vom Fenster aus.'],
        ['A candle is burning on the windowsill.','Eine Kerze brennt auf dem Fensterbrett.'],
        ['A third light glides beneath the keel.','Ein drittes Licht zieht unter dem Kiel vorbei.']
    ];
    const letters=all('.letters button');
    const opened=new Set();
    letters.forEach((letter,i)=>letter.addEventListener('click',()=>{
        opened.add(i);
        letter.classList.add('read');
        letters.forEach((button,j)=>button.setAttribute('aria-pressed',String(j===i)));
        one('.line1').textContent='“'+quotes[i][0]+'”';
        one('.line2').lang='de';
        one('.line2').textContent='„'+quotes[i][1]+'“';
        byId('readout').textContent=opened.size===3?'All three open · The beacon is lit':opened.size+' of 3 opened';
        motion(one('.line1'),[{opacity:0,transform:'translateY(7px)'},{opacity:1}],{duration:380,easing:'ease-out'});
        if(opened.size===3)byId('reading').classList.add('complete');
    }));
}

// A walk from the late afternoon pier to the last light in the cottage.
// The clock belongs to this page. No web analytics, account or game-save access.
function evening(){
    const scene=one('.hero'), water=byId('harbor'), still=byId('still');
    const dial=byId('sunmark'), clock=byId('clock');
    let onPier=true,hold=reduced.matches,failed=false,ready=document.readyState==='complete';
    const wide=matchMedia('(min-width:830px)');
    water.muted=true;
    const sync=()=>{
        const animate=!hold;
        document.body.classList.toggle('at-rest',!animate);
        still.title=hold?'Play motion':'Pause motion';
        still.setAttribute('aria-label',still.title);
        const path=one('path',still);
        path.setAttribute('d',hold?'M7 5L19 12L7 19Z':'M8 5v14m8-14v14');
        path.setAttribute('stroke-width',hold?'2':'4');
        const sunny=scene.dataset.time==='sunset';
        still.hidden=reduced.matches&&(!sunny||conserve||failed);
        if(!sunny)water.classList.remove('flow');
        if(!animate||!sunny||conserve||!ready||!onPier||document.hidden||byId('film').open||failed){
            water.pause();return;
        }
        if(!water.hasAttribute('src') || (wide.matches && water.getAttribute('src')==='bay-small.mp4')){
            water.src=wide.matches?'bay.mp4':'bay-small.mp4';
        }
        water.play().catch(err=>{if(err.name!=='AbortError')water.classList.remove('flow')});
    };
    wide.addEventListener('change',sync);
    water.addEventListener('playing',()=>{if(!water.paused&&scene.dataset.time==='sunset')water.classList.add('flow')});
    water.addEventListener('error',()=>{failed=true;water.classList.remove('flow')});
    if ('IntersectionObserver' in window)new IntersectionObserver(items=>{
        onPier=items[0].isIntersecting;sync();
    }).observe(scene);
    addEventListener('load',()=>{ready=true;sync()},{once:true});
    document.addEventListener('visibilitychange',sync);
    addEventListener('pageshow',sync);
    still.onclick=()=>{hold=!hold;sync()};
    reduced.addEventListener('change',()=>{hold=reduced.matches;sync()});
    scene.addEventListener('weather',sync);
    sync();

    let frame,ambience;
    function travel(){
        frame=0;
        const u=Math.min(1,Math.max(0,scrollY/Math.max(1,document.documentElement.scrollHeight-innerHeight)));
        const minutes=330+5*Math.round(u*54);
        const mix=u<.16?scene.dataset.time:u>.66?'night':'sunset';
        if(mix!==ambience){ambience=mix;audioMix.mix(mix)}
        clock.textContent=Math.floor(minutes/60)+':'+String(minutes%60).padStart(2,'0')+' pm';
        const moon=byId('moonmark');
        const late=u>.66;
        const rad=late ? .22+(u-.66)*3.2 : 1.55+u*2.1;
        const x=32-27*Math.cos(rad),y=25-22*Math.sin(rad);
        dial.setAttribute('cx',String(x));
        dial.setAttribute('cy',String(y));
        dial.setAttribute('opacity',late?'0':'1');
        moon.setAttribute('transform','translate('+x+' '+y+')');
        moon.setAttribute('opacity',late?'1':'0');
        document.documentElement.style.setProperty('--passage',String(u));
    }
    const queue=()=>{if(!frame)frame=requestAnimationFrame(travel)};
    addEventListener('scroll',queue,{passive:true});
    addEventListener('resize',queue);
    scene.addEventListener('weather',queue);
    document.addEventListener('toggle',queue,true);
    travel();

    // The download link stays available even if release metadata is rate limited.
    const pkg=byId('package');
    fetch('https://api.github.com/repos/OsuGerman/CozyTides-Releases/releases/latest',{credentials:'omit',referrerPolicy:'no-referrer'})
        .then(reply=>{if(!reply.ok)throw Error();return reply.json()})
        .then(release=>{
            const zip=release.assets.find(asset=>asset.name==='CozyTides-Windows.zip');
            if(zip && /^v[0-9.]+$/.test(release.tag_name)&&Number.isSafeInteger(zip.size)){
                pkg.textContent=release.tag_name+' · '+Math.round(zip.size/1e6)+' MB · Windows 64-bit · English & German';
            }
        }).catch(()=>{});
}
