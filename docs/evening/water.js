(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const pictures = [
    ['crate', 'A duckling peeking out beside a coil of rope', 'Stay a moment by the crate. Someone’s hiding behind the rope.'],
    ['stairs', 'Two ducklings testing the new wooden steps', 'Each of the three letters you find along the shore adds a step down to the water.'],
    ['bench', 'A little duck family painted on the back of a green bench', 'Come back to the bench after helping the family. Look closely at the new plaque.']
  ];
  const steps = [...document.querySelectorAll('.steps button')];
  let page = 0;
  function show(next) {
    page = (next + pictures.length) % pictures.length;
    const [file, alt, line] = pictures[page];
    steps.forEach((b, i) => b.setAttribute('aria-pressed', String(i === page)));
    by('duckshot').alt = alt;
    by('duckshot').src = 'evening/' + file + '.webp';
    by('story').textContent = line;
  }
  steps.forEach((button, index) => {
    button.addEventListener('click', () => show(index));
    button.addEventListener('keydown', e => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      show(e.key === 'Home' ? 0 : e.key === 'End' ? 2 : page + (e.key === 'ArrowRight' ? 1 : -1));
      steps[page].focus();
    });
  });
  const knob = by('weather'), glass = by('glass'), play = by('listen');
  const label = play.querySelector('span');
  const Context = window.AudioContext || window.webkitAudioContext;
  let ctx, layers, master, busy = false, on = false, idle;
  function volume(node, target, time = .13) {
    node.gain.setTargetAtTime(target, ctx.currentTime, time);
  }
  function change() {
    const n = Number(knob.value);
    glass.style.setProperty('--pct', n + '%');
    const rain = n / 100;
    knob.setAttribute('aria-valuetext', n + '% rain, ' + (100 - n) + '% clear');
    glass.querySelector('.early').hidden = n < 22;
    glass.querySelector('.late').hidden = n > 72;
    if (layers) {
      volume(layers[0], .68 * Math.sin(rain * Math.PI / 2));
      volume(layers[1], .64 * Math.cos(rain * Math.PI / 2));
    }
  }
  function mute() {
    on = false;
    play.setAttribute('aria-pressed', 'false');
    label.textContent = 'Listen to the pier';
    if (!master) return;
    volume(master, 0, .04);
    clearTimeout(idle);
    idle = setTimeout(() => { if (!on) ctx.suspend().catch(() => {}); }, 260);
  }
  async function load() {
    const clips = await Promise.all(['rain', 'shore'].map(async name => {
      const file = await fetch('sounds/' + name + '.mp3');
      if (!file.ok) throw Error('Recording unavailable');
      return ctx.decodeAudioData(await file.arrayBuffer());
    }));
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    layers = clips.map(clip => {
      const source = ctx.createBufferSource(), gain = ctx.createGain();
      source.buffer = clip;
      source.loop = true;
      gain.gain.value = 0;
      source.connect(gain).connect(master);
      source.start();
      return gain;
    });
  }
  knob.addEventListener('input', change);
  change();
  play.disabled = !Context;
  if (!Context) label.textContent = 'Audio unavailable';
  play.addEventListener('click', async () => {
    if (busy) return;
    if (on) return mute();
    clearTimeout(idle);
    busy = true;
    label.textContent = 'Listening…';
    play.setAttribute('aria-busy','true');
    try {
      if (!ctx) ctx = new Context();
      await ctx.resume();
      if (!layers) await load();
      if (document.hidden) return mute();
      on = true;
      change();
      volume(master, .62);
      play.setAttribute('aria-pressed','true');
      label.textContent = 'Mute the pier';
    } catch {
      mute();
      label.textContent = 'Try sound again';
    } finally {
      busy = false;
      play.removeAttribute('aria-busy');
    }
  });
  window.addEventListener('pagehide', mute);
  document.addEventListener('visibilitychange', () => { if (document.hidden) mute(); });
})();
