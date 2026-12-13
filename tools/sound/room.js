(function (AG) {
  'use strict';
  const $ = id => document.getElementById(id);
  const catalog = [...AG.Sounds.rows.values()], audio = AG.Audio;
  const storage = 'atoll-room-v2', sides = ['A','B'];
  const decoder = new OfflineAudioContext(1,1,44100);
  let edits = {}, selected = catalog[0], visible, buffers = {}, session = 0, active, generation = 0;
  const soft = 'V2 · Scenes use game levels. Undecided sounds use B.';
  const state = r => edits[r.id] || {};
  const take = (id,side) => AG.take(decoder,id,side);
  function read(data) {
    if (!data || data.format !== storage || !data.edits || typeof data.edits !== 'object') throw Error('Select an Atoll Sound Room JSON file.');
    const clean = {};
    for (const r of catalog) {
      const e = data.edits[r.id];
      if (!e) continue;
      clean[r.id] = {choice:sides.includes(e.choice)?e.choice:'',fix:e.fix===true,note:typeof e.note==='string'?e.note:''};
    }
    return clean;
  }
  try { edits = read(JSON.parse(localStorage.getItem(storage))); } catch (_) {}
  const serialize = () => JSON.stringify({format:storage,edits},null,2);
  function save() {
    try { localStorage.setItem(storage,serialize()); $('saveState').textContent='Saved in this browser · Export in My mix'; }
    catch (_) { $('saveState').textContent='Temporary session · Save JSON in My mix before closing'; }
    refresh();
  }
  const fmt = i => String(i).padStart(2,'0');
  function refresh() {
    const total = catalog.filter(r=>state(r).choice).length;
    $('count').textContent=total+' / '+catalog.length+' picked';
    $('progress').firstElementChild.style.width=100*total/catalog.length+'%';
    const curr=state(selected);
    for (const side of sides) $('keep'+side).setAttribute('aria-pressed',curr.choice===side);
    $('fix').setAttribute('aria-pressed',!!curr.fix);
    $('undo').disabled=!curr.choice;
    const query=$('search').value.toLowerCase().trim(), group=$('group').value, filter=$('filter').value;
    visible=catalog.filter(r=>{
      const e=state(r);
      return (!group || r.group===group) && (r.name+' '+r.id+' '+r.detail).toLowerCase().includes(query)
        && (!filter || (filter==='fix'?e.fix:filter===(e.choice||'open')));
    });
    const list=$('list'), top=list.scrollTop;
    list.replaceChildren();
    for (const r of visible) {
      const btn=document.createElement('button'), e=state(r);
      btn.className='entry';
      btn.setAttribute('aria-current',r===selected);
      btn.innerHTML='<span class="num">'+fmt(catalog.indexOf(r)+1)+'</span><span class="text">'+r.name+'</span>'+
        (e.fix?'<em>⚑</em>':'')+(e.note?'<span class="num">✎</span>':'')+
        (e.choice==='B'?'<i>B</i>':e.choice==='A'?'<b>A</b>':'<span class="num">·</span>');
      btn.onclick=()=>{ select(r); if (matchMedia('(max-width:740px)').matches) window.scrollTo(0,0); };
      list.append(btn);
    }
    if (!visible.length) list.textContent='No matching cues';
    list.scrollTop=top;
    $('prev').disabled=$('next').disabled=!visible.length;
    $('game').href='../index.html?study=both&previous='+encodeURIComponent(catalog.filter(r=>state(r).choice==='A').map(r=>r.id).join(','));
  }
  function change(partial) { edits[selected.id]={...state(selected),...partial}; save(); }
  function select(r) {
    stop();
    selected=r;
    const ticket=++generation;
    $('category').textContent=r.group+'  /  '+fmt(catalog.indexOf(r)+1);
    $('title').textContent=r.name;
    $('detail').textContent=r.detail;
    $('note').value=state(r).note||'';
    refresh();
    buffers={};
    for(const side of sides) {
      $('dur'+side).textContent='…';
      paint(side);
      take(r.id,side).then(b=>{
        if(ticket!==generation) return;
        buffers[side]=b;
        $('dur'+side).textContent=b.duration.toFixed(2)+' s';
        paint(side);
      }).catch(fail);
    }
  }
  function move(direction) {
    if (!visible.length) return;
    const index=visible.indexOf(selected);
    const next=index===-1 ? (direction===1?visible.find(r=>catalog.indexOf(r)>catalog.indexOf(selected))||visible[0]:visible.at(-1))
      :visible[(index+direction+visible.length)%visible.length];
    select(next);
    const el=$('list').querySelector('[aria-current=true]');
    if(el) $('list').scrollTop+=el.getBoundingClientRect().top-$('list').getBoundingClientRect().top-$('list').clientHeight/2+el.clientHeight/2;
  }
  const cache = new WeakMap();
  function paint(side,fraction=0) {
    const c=$('wave'+side), w=c.clientWidth, h=c.clientHeight, ctx=c.getContext('2d'), scale=window.devicePixelRatio||1;
    c.width=Math.round(w*scale);c.height=Math.round(h*scale);ctx.scale(scale,scale);
    const b=buffers[side];
    if(!b || !w) return;
    const bars=Math.max(1,Math.floor(w/4));
    let peaks=cache.get(b);
    if(!peaks || peaks.length!==bars) {
      const data=b.getChannelData(0);
      peaks=new Float32Array(bars);
      for(let i=0;i<data.length;i++) {
        const j=Math.floor(i*bars/data.length);
        peaks[j]=Math.max(peaks[j],Math.abs(data[i]));
      }
      const max=Math.max(...peaks)||1;
      peaks=peaks.map(x=>Math.pow(x/max,.61));
      cache.set(b,peaks);
    }
    for(let i=0;i<bars;i++) {
      ctx.fillStyle=i/bars<fraction?'#fffce9':side==='A'?'#ffc080':'#64dfc4';
      const y=Math.max(2,peaks[i]*(h-2));
      ctx.fillRect(i*w/bars,(h-y)/2,2.45,y);
    }
    if(fraction) {ctx.fillStyle='white';ctx.fillRect(fraction*w,0,1.5,h);}
  }
  const power = new WeakMap();
  function strength(buffer) {
    if(!power.has(buffer)) {
      const data=buffer.getChannelData(0), n=Math.round(.1*buffer.sampleRate);
      let peak=0, sum=0;
      for(let i=0;i<data.length;i++) {
        sum+=data[i]**2-(i>=n?data[i-n]**2:0);
        peak=Math.max(peak,sum);
      }
      power.set(buffer,Math.sqrt(peak/n));
    }
    return power.get(buffer);
  }
  function stop() {
    session++;
    if(active) {
      const t=audio.ctx.currentTime;
      active.bus.gain.setTargetAtTime(0,t,.004);
      for(const src of active.sources) { try{src.stop(t+.025);}catch(_){} }
      active=null;
    }
    for(const side of sides) { $('track'+side).classList.remove('active'); paint(side); }
    $('sceneStatus').textContent=soft;
    $('playing').textContent='A / B to listen · Arrow keys to browse · Space to compare';
  }
  function fail(e) { stop(); $('sceneStatus').textContent='Could not play audio. Open in a browser with sound enabled. '+e.message; }
  function bus() {
    stop();
    audio.unlock();
    if(!audio.ctx) throw Error('Web Audio unavailable');
    const node=audio.ctx.createGain();
    node.gain.value=+$('volume').value;
    node.connect(audio.out());
    const rhythm=audio.ctx.createGain();
    rhythm.connect(node);
    active={bus:node,rhythm,sources:[]};
    return session;
  }
  function schedule(buffer,start,offset,seconds,level,id,side) {
    const ac=audio.ctx, src=ac.createBufferSource(), gain=ac.createGain();
    src.buffer=buffer;
    gain.gain.setValueAtTime(0,start);
    gain.gain.linearRampToValueAtTime(level,start+Math.min(.001,seconds*.3));
    gain.gain.setValueAtTime(level,start+Math.max(seconds*.5,seconds-.025));
    gain.gain.linearRampToValueAtTime(0,start+seconds);
    src.connect(gain);
    if(id==='ChiliBlast' && side==='B' && ac.createStereoPanner) {
      const pan=ac.createStereoPanner();
      pan.pan.setValueAtTime(-.38,start);
      pan.pan.linearRampToValueAtTime(.38,start+.48);
      pan.pan.linearRampToValueAtTime(0,start+1.24);
      gain.connect(pan).connect(active.bus);
    } else gain.connect(side==='B' && id.startsWith('Groove-') ? active.rhythm : active.bus);
    if (side==='B') AG.Sounds.duck(active.rhythm.gain,id,start);
    src.start(start,offset,seconds);
    active.sources.push(src);
  }
  function watch(ticket,end,current) {
    if(ticket!==session) return;
    const t=audio.ctx.currentTime;
    if(t>=end) return stop();
    current(t);
    requestAnimationFrame(()=>watch(ticket,end,current));
  }
  async function listen(sequence,seek=0) {
    const ticket=bus(), id=selected.id;
    const [a,b]=await Promise.all(sides.map(s=>take(id,s)));
    if(ticket!==session) return;
    const level=Math.min(.12,Math.sqrt(strength(a)*strength(b)));
    let time=audio.ctx.currentTime+.025;
    const parts=sequence.map(side=>{
      const buffer=side==='A'?a:b, offset=buffer.duration*seek, seconds=buffer.duration-offset;
      const amp=$('match').checked?Math.min(7,level/strength(buffer)):1;
      const start=time,end=time+seconds;
      schedule(buffer,start,offset,seconds,amp,id,side);
      time=end+.47;
      return {side,start,end,offset,buffer};
    });
    watch(ticket,parts.at(-1).end,t=>{
      for(const part of parts) {
        const on=t>=part.start && t<part.end;
        $('track'+part.side).classList.toggle('active',on);
        if(on) {
          const at=t-part.start+part.offset;
          paint(part.side,at/part.buffer.duration);
          $('playing').textContent=part.side+'   '+at.toFixed(2)+' / '+part.buffer.duration.toFixed(2)+' s';
        }
      }
    });
  }
  async function playScene(mode) {
    const ticket=bus(), [title,events,length]=AG.scenes[+$('scene').value];
    $('sceneStatus').textContent='Preparing '+title+'…';
    const clips=await Promise.all(events.map(async ([at,id])=>{
      const side=mode==='Mix'?state(AG.Sounds.rows.get(id)).choice||'B':mode;
      return {at,id,side,buf:await take(id,side)};
    }));
    if(ticket!==session)return;
    const start=audio.ctx.currentTime+.04;
    for(const {at,id,side,buf} of clips) schedule(buf,start+at,0,Math.min(length-at,buf.duration),1,id,side);
    watch(ticket,start+length,t=>{
      const elapsed=Math.max(0,t-start);
      const last=clips.filter(c=>c.at<=elapsed).at(-1);
      $('sceneStatus').textContent=(mode==='Mix'?'My mix':mode==='A'?'Original':'New')+' · '+elapsed.toFixed(1)+' / '+length+' s · '+AG.Sounds.rows.get(last.id).name;
    });
  }
  for (const s of sides) {
    $('listen'+s).onclick=()=>listen([s]).catch(fail);
    $('wave'+s).onclick=e=>listen([s],Math.min(.985,Math.max(0,e.offsetX/e.target.clientWidth))).catch(fail);
    $('keep'+s).onclick=()=>change({choice:s});
  }
  for(const mode of ['A','B','Mix']) $('scene'+mode).onclick=()=>playScene(mode).catch(fail);
  for(const g of new Set(catalog.map(r=>r.group))) $('group').add(new Option(g,g));
  AG.scenes.forEach(([name],i)=>$('scene').add(new Option(name,i)));
  $('scene').selectedIndex=1;
  $('scene').onchange=stop;
  $('volume').oninput=()=>{if(active) active.bus.gain.setTargetAtTime(+$('volume').value,audio.ctx.currentTime,.015);};
  $('fix').onclick=()=>change({fix:!state(selected).fix});
  $('note').oninput=e=>change({note:e.target.value});
  $('undo').onclick=()=>change({choice:''});
  $('browse').onclick=()=>$('library').scrollIntoView();
  $('prev').onclick=()=>move(-1);
  $('next').onclick=()=>move(1);
  $('pair').onclick=()=>listen(sides).catch(fail);
  $('stop').onclick=stop;
  for(const id of ['filter','group','search']) $(id).oninput=refresh;
  window.addEventListener('resize',()=>sides.forEach(s=>paint(s)));
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  document.addEventListener('keydown',e=>{
    if($('mix').open || e.metaKey || e.altKey || e.ctrlKey || e.target.matches('input,textarea,select')) return;
    if(e.key==='ArrowLeft'||e.key==='ArrowRight') move(e.key==='ArrowLeft'?-1:1);
    else if(e.key===' ') {e.preventDefault(); if(active)stop();else $('pair').click();}
    else if(sides.includes(e.key.toUpperCase())) $('listen'+e.key.toUpperCase()).click();
    else if(e.key==='Escape') stop();
  });
  function report() {
    const count=key=>catalog.filter(r=>state(r).choice===key).length;
    $('summary').textContent=count('A')+' original · '+count('B')+' new · '+(catalog.length-count('A')-count('B'))+' undecided · '+catalog.filter(r=>state(r).fix).length+' flagged';
    $('report').value=['Atoll Garden sound review', $('summary').textContent, ...catalog.flatMap(r=>{
      const e=state(r);
      if(!e.choice && !e.fix && !e.note)return [];
      return [[r.name+' ('+r.id+')',e.choice==='A'?'keep original':e.choice==='B'?'keep new':'undecided',e.fix?'needs work':'',e.note].filter(Boolean).join(' — ')];
    })].join('\n');
  }
  $('review').onclick=()=>{stop();report();$('message').textContent='';$('mix').showModal();};
  $('close').onclick=()=>$('mix').close();
  $('copy').onclick=async()=>{
    try {await navigator.clipboard.writeText($('report').value);$('message').textContent='Review copied.';}
    catch(_){$('report').focus();$('report').select();$('message').textContent='Use Copy on the selected review.';}
  };
  $('export').onclick=()=>{
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([serialize()],{type:'application/json'}));
    a.download='Atoll-Garden-mix.json'; a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
  };
  $('import').onclick=()=>$('file').click();
  $('file').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try {
      const next=read(JSON.parse(await file.text()));
      if(confirm('Replace current choices and notes with this review?')) {
        edits=next;save();select(selected);report();$('message').textContent='Review loaded.';
      }
    } catch(err) { $('message').textContent=err.message; }
    e.target.value='';
  };
  for(const id of ['allA','allB','reset']) $(id).onclick=()=>{
    if(!confirm($(id).textContent+' for every sound? Notes and flags stay.'))return;
    for(const r of catalog) edits[r.id]={...state(r),choice:id==='reset'?'':id.at(-1)};
    save();report();
  };
  $('game').hidden=!location.pathname.endsWith('/tools/sound-room.html');
  select(selected);save();
})(AtollGarden);
