/* Shared decoder and game routing. The listening room uses the decoder only. */
(function (AG, bank) {
  'use strict';
  if (!bank) return;
  const engine = AG.Audio;
  const rows = new Map(bank.rows.map(r => [r.id, r]));
  const cache = new Map();
  function load(ac, row) {
    if (!cache.has(row.id)) {
      const bytes = Uint8Array.from(atob(bank.clips[row.id]), c => c.charCodeAt(0));
      const promise = ac.decodeAudioData(bytes.buffer).then(raw => {
        const rate = raw.sampleRate;
        const n = Math.round(row.seconds * rate);
        const lead = Math.min(Math.round(rate * 1105 / 44100), Math.max(0, raw.length - n));
        const clip = ac.createBuffer(1, n, rate);
        clip.copyToChannel(raw.getChannelData(0).subarray(lead, lead+n), 0);
        return clip;
      });
      cache.set(row.id, promise);
    }
    return cache.get(row.id);
  }
  // A short dip leaves room for the body of a blast or boss entrance.
  function duck(gain, id, time) {
    if (!gain || !['ChiliBlast','DhunburiPop','ReefPop','BossRoar','BigDrumEcho','Victory','FinalWave'].includes(rows.get(id).method)) return;
    gain.cancelScheduledValues(time);
    gain.setTargetAtTime(.52,time,.025);
    gain.setTargetAtTime(1,time+.32,.19);
  }
  AG.Sounds = { rows, load, duck };
  if (document.currentScript.hasAttribute('data-preview')) return;

  const params = new URLSearchParams(location.search);
  engine.classicMix = params.get("sound") === "original";
  // Default to the live original instruments. V2 remains an explicit comparison.
  engine.refined = !engine.classicMix && params.get('sound') !== 'v2' && !params.has('previous');
  const old = new Set((params.get('previous') || '').split(','));
  const original = id => engine.refined || engine.classicMix || old.has(id);
  const voices = new Set();
  let epoch = 0, rhythm;
  function musicBus() {
    if (!rhythm) {
      rhythm = engine.ctx.createGain();
      rhythm.connect(engine.out());
    }
    return rhythm;
  }
  // Warm a few frequent transients after unlock. Keep the longer sounds lazy.
  const unlock = engine.unlock.bind(engine);
  let warmed = false;
  engine.unlock = function () {
    unlock();
    if (engine.refined || !engine.ctx || warmed || params.get('sound') === 'original') return;
    warmed = true;
    const queue = ['UiClick','Select','Plant','IruCollect','CoconutThrow-false','CoconutHit-false'];
    (async () => {
      for (const id of queue) {
        if (!original(id)) await load(engine.ctx,rows.get(id)).catch(()=>{});
      }
    })();
  };
  function play(row, delay, legacy, isBoss) {
    if (original(row.id)) return legacy();
    if (row.method==='SpiritSpawn' && (row.arg==='santhi_mariyambu' || isBoss)) return;
    if (!engine.canPlay('new-'+row.method, row.gap)) return;
    const ac = engine.ctx, ticket = epoch, when = ac.currentTime + delay;
    load(ac, row).then(buffer => {
      if (!engine.enabled || ticket !== epoch) return;
      if (voices.size >= 24) {
        const low = [...voices].find(v => !v.important);
        if (low) {
          low.gain.gain.setTargetAtTime(0, ac.currentTime, .008);
          low.src.stop(ac.currentTime+.04);
          voices.delete(low);
        } else return;
      }
      const src = ac.createBufferSource(), gain = ac.createGain();
      const important = row.group === 'Waves' || ['ChiliBlast','DhunburiPop','ReefPop','BossRoar'].includes(row.method);
      const voice = {src, gain, important};
      src.buffer = buffer;
      if (row.vary) src.playbackRate.value = 1 + (Math.random()-.5)*(important ? .025 : .085);
      src.connect(gain);
      if (row.method === 'ChiliBlast' && ac.createStereoPanner) {
        const pan = ac.createStereoPanner();
        pan.pan.setValueAtTime(-.38, when);
        pan.pan.linearRampToValueAtTime(.38, when+.48);
        pan.pan.linearRampToValueAtTime(0, when+1.24);
        gain.connect(pan).connect(engine.out());
      } else gain.connect(engine.out());
      duck(rhythm?.gain, row.id, Math.max(when,ac.currentTime));
      src.onended = () => voices.delete(voice);
      voices.add(voice);
      src.start(Math.max(when,ac.currentTime));
    }).catch(() => { if (engine.enabled && ticket === epoch) legacy(); });
  }
  const oldPop = engine.playDhunburiPop;
  for (const method of new Set(bank.rows.filter(r => !r.loop).map(r => r.method))) {
    const name = 'play'+method, oldPlay = engine[name];
    engine[name] = function (arg, isBoss) {
      if (engine.refined && method === 'SpiritSpawn' && (isBoss || arg === 'santhi_mariyambu')) return;
      if (method === 'SeedPick') arg = Math.max(0,Math.min(8,arg|0));
      if (rows.has(method+'-false')) arg = !!arg;
      const row = rows.get(method) || rows.get(method+'-'+arg);
      const legacy = () => {
        oldPlay.call(engine,arg);
        // The original lane fire stacked both blasts, independent of the user's Dhunburi pick.
        if (method === 'ChiliBlast' && !engine.refined) oldPop.call(engine);
      };
      if (!row) return legacy();
      play(row, method === 'BigDrumEcho' ? Number(arg)||0 : 0, legacy, isBoss);
    };
  }

  // Phase-lock the two eight-bar arrangements, even across a mid-bar surge.
  function layer() {
    let current, key = '', generation = 0, zero = 0, failed = false;
    return function change(id, fallback) {
      if (id === key) { if (failed) fallback(); return; }
      const token = ++generation, ac = engine.ctx;
      if (!key && id) zero = ac.currentTime;
      key = id;
      failed = false;
      function fadeOut() {
        if (!current) return;
        current.gain.gain.setTargetAtTime(0, ac.currentTime, .047);
        current.src.stop(ac.currentTime+.29);
        current = null;
      }
      if (!id) return fadeOut();
      load(ac,rows.get(id)).then(buffer => {
        if (generation !== token) return;
        fadeOut();
        const src = ac.createBufferSource(), gain = ac.createGain(), t = ac.currentTime;
        src.buffer = buffer;
        src.loop = true;
        gain.gain.value = 0;
        gain.gain.setTargetAtTime(1, t, id === 'Ambience' ? .48 : .055);
        src.connect(gain).connect(id === 'Ambience' ? engine.out() : musicBus());
        src.start(t, (t-zero)%buffer.duration);
        current = {src,gain};
      }).catch(() => { if (generation === token) { fadeOut(); failed = true; fallback(); } });
    };
  }
  const shore = layer(), music = layer();
  const start = engine.startAmbience.bind(engine), stop = engine.stopAmbience.bind(engine);
  const tick = engine.tickGroove.bind(engine);
  let requested = false;
  engine.startAmbience = function () {
    requested = true;
    if (!engine.ensure()) return;
    if (original('Ambience')) start();
    else shore('Ambience',start);
  };
  engine.stopAmbience = function () { requested = false; shore(''); stop(); };
  engine.tickGroove = function () {
    if (document.hidden || !engine.enabled || !engine.unlocked || !engine.ctx || !engine.groove.on) return music('');
    const id = 'Groove-'+(engine.groove.intensity>.5);
    if (original(id)) { music(''); tick(); }
    else music(id,tick);
  };
  document.addEventListener('visibilitychange', () => {
    if (!engine.ctx) return;
    if (document.hidden) { music(''); shore(''); stop(); }
    else if (engine.enabled && requested) engine.startAmbience();
    if (engine.master) engine.master.gain.setTargetAtTime(
      document.hidden || !engine.enabled ? 0 : .95,engine.ctx.currentTime,.016);
  });
  engine.toggle = function () {
    engine.enabled = !engine.enabled;
    epoch++;
    if (engine.enabled) {
      engine.unlock();
      if (engine.master) engine.master.gain.setTargetAtTime(.95,engine.ctx.currentTime,.008);
      if (requested) engine.startAmbience();
      engine.playIruCollect();
    } else {
      if (engine.master) engine.master.gain.setTargetAtTime(0,engine.ctx.currentTime,.006);
      for (const v of voices) v.src.stop(engine.ctx.currentTime+.04);
      voices.clear();
      music(''); shore(''); stop();
      if (engine.keepAlive) engine.keepAlive.pause();
    }
    return engine.enabled;
  };
})(window.AtollGarden,window.AtollBank);
