/* Freeze one take of each procedural sound for repeatable A/B playback. */
(function (AG) {
  const {rows, load} = AG.Sounds;
  const takes = new Map();
  async function original(row, refined=false) {
    const rate = 44100;
    const ctx = new OfflineAudioContext(1, Math.ceil((row.loop ? row.seconds : 4)*rate),rate);
    const a = Object.assign(Object.create(AG.Audio), {
      ctx, refined, enabled:true, unlocked:true, bus:ctx.destination, amb:null, lastPlayed:{}, pv:1,
      ensure() { return ctx; }
    });
    if (row.method === 'Ambience') a.startAmbience();
    else if (row.method === 'Groove') {
      // The live scheduler reads ctx.currentTime, while the synth reads ensure().
      // Use one virtual transport so its lookahead schedules onto the offline clock.
      let now = 0;
      a.ctx = {get currentTime() {return now;}};
      const clock = new Proxy(ctx,{get(target,key) {
        if (key === 'currentTime') return now;
        const value = target[key];
        return typeof value === 'function' ? value.bind(target) : value;
      }});
      a.ensure = () => clock;
      a.groove = {on:true, intensity:row.arg ? 1 : .2, step:0, nextTime:0};
      for (;now<row.seconds;now+=.06) a.tickGroove();
    } else {
      a['play'+row.method](row.arg);
      if (!refined && row.method === 'ChiliBlast') a.playDhunburiPop();
    }
    const result = await ctx.startRendering();
    if (row.loop) return result;
    const data = result.getChannelData(0);
    let end = data.length-1;
    while (end>0 && Math.abs(data[end])<.00012) end--;
    if (!end) throw Error('Silent original '+row.id);
    const take = ctx.createBuffer(1,Math.min(end+1102,result.length),rate);
    take.copyToChannel(data.subarray(0,take.length),0);
    return take;
  }
  AG.take = function (ac,id,side) {
    const row = rows.get(id);
    if (side === 'C') return original(row,true);
    if (side === 'B') return load(ac,row);
    if (!takes.has(id)) takes.set(id,original(row));
    return takes.get(id);
  };
  AG.scenes = [
    ['First planting',[[0,'Ambience'],[.08,'SeedPick-0'],[.32,'SeedPick-1'],[.61,'SeedPick-2'],[1.1,'ChooserGo'],[1.85,'ReadyCall-0'],[2.44,'ReadyCall-1'],[3.06,'PlantCall'],[3.51,'Groove-false'],[4.26,'Select'],[4.57,'Plant'],[5.24,'IruFall'],[5.87,'IruCollect'],[6.08,'IruBankPop'],[6.65,'Plant']],7.8],
    ['Reef Cap ambush',[[0,'Ambience'],[0,'Groove-false'],[.16,'Plant'],[.69,'SpiritSpawn-kuda_fureytha'],[1.22,'CoconutThrow-false'],[1.57,'CoconutHit-false'],[2.05,'SpiritMoan-kuda_fureytha'],[2.68,'CoconutThrow-true'],[3.04,'CoconutHit-true'],[3.6,'Chomp-false'],[4.1,'ReefPop'],[4.21,'SpiritDefeat'],[5.47,'IruCollect']],6.5],
    ['Santhi arrival',[[0,'Groove-false'],[.3,'WitchCackle-true'],[.75,'BigDrumEcho'],[2.17,'SackRattle'],[2.86,'SpiritMoan-santhi_mariyambu']],4.2],
    ['Wave warning',[[0,'Groove-true'],[.15,'WaveBanner-true'],[.15,'HugeWaveSiren'],[.60,'BigDrumEcho'],[3.55,'FinalWave']],5.7],
    ['Mirus versus the boss',[[0,'Groove-true'],[0,'WaveBanner-true'],[.65,'BigDrumEcho'],[.89,'BossRoar-safaru_kaiydha'],[2.11,'BreadfruitLob'],[2.68,'BreadfruitSmash'],[3.08,'TetherWhip'],[3.52,'Plant'],[4.52,'ChiliBlast'],[4.65,'SpiritDefeat'],[4.91,'SpiritDefeat'],[6.28,'Victory']],9]
  ];
})(AtollGarden);
