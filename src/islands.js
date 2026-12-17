/* Optional short crossings. Keep the five-wave campaign and its saved bank separate.
   Each entry is [seconds, zero-based lane, spirit, speed multiplier, flag]. */
(function (AG) {
  "use strict";
  const params = new URLSearchParams(location.search);
  const key = params.get("island");
  const K = "kuda_fureytha", F = "fihunu_kuda", M = "masveri_fureytha";
  const S = "santhi_mariyambu", H = "foolhu_dhigu_handi";
  const names = {garden:"Goathi", dawn:"First Light", reef:"Reef Run", moon:"Moon Tide"};
  const initial = params.has("reef") ? "reef" : Object.hasOwnProperty.call(names,key) ? key : "garden";
  const bestKey = id => "ag-crossing-1-" + id;
  const routes = document.querySelector(".island-routes");
  const start = document.getElementById("btn-start-game");
  for (const [id, name] of Object.entries(names)) {
    const active = initial === id;
    const el = active ? start : document.createElement("a");
    el.classList.add("plank");
    el.dataset.island = id;
    el.dataset.label = id === "garden" ? "Play Goathi" : name;
    if (!active) {
      el.href = id === "garden" ? "index.html" : "?island=" + id;
      el.textContent = el.dataset.label;
      routes.append(el);
    }
    try {
      const score = localStorage.getItem(bestKey(id));
      if (score !== null) {
        el.dataset.best = score + "/5";
        el.setAttribute("aria-label", el.dataset.label + ", best " + score + " of 5 carts");
      }
    } catch (_) {}
  }
  for (const name of ["pause","win","lose"]) {
    const back = document.createElement("a");
    back.className = "island-back";
    back.href = "index.html";
    back.textContent = "Title screen";
    document.querySelector("#overlay-" + name + " .overlay-actions").append(back);
  }
  AG.recordCrossing = function (state) {
    const mode = AG.island;
    const carts = state.gaadiyaas.filter(g => g.active && !g.rolling).length;
    try {
      const best = Math.max(carts, Number(localStorage.getItem(bestKey(mode))) || 0);
      localStorage.setItem(bestKey(mode), String(best));
    } catch (_) {}
    if (mode !== "garden") {
      document.querySelector(".win-heading").textContent = names[mode] + " cleared!";
      document.querySelector("#overlay-win .overlay-copy").textContent =
        "You saved " + carts + " of 5 Gaadiyaa. " + (carts === 5 ? "A perfect crossing!" : "Try to keep all five on your next run.");
    }
  };
  // Keep the original schedule pristine when launching a different crossing from a deep link.
  const campaign = AG.WAVES;
  const initialIru = AG.CONFIG.STARTING_IRU;
  const cast = AG.SPIRIT_ORDER.slice();
  AG.selectCrossing = function (mode) {
    if (AG.island === mode) return;
    AG.island = mode;
    AG.CONFIG.STARTING_IRU = initialIru;
    AG.fixedBank = null;
    AG.WAVES = campaign;
    const reef = mode === "reef" || mode === "moon";
    const sand = reef ? "art/ground/kashiveli.webp" : null;
    if (reef) AG.loadReefCast();
    AG.SPIRIT_ORDER = reef ? [...cast,F,M] : cast;
    if (AG.reefSand !== sand) {
      AG.reefSand = sand;
      if (AG.loadGroundTexture) AG.loadGroundTexture();
    }
    document.getElementById("btn-win-endless").hidden = mode === "moon" || mode === "dawn";
    function wave(number, stage, tip, entries, rules) {
      return {number, stage, intro:stage, tip, palette:mode === "moon" ? "handhuvaru" : "hendhunu",
        prepTime:number === 1 ? 16 : 10, bonus:50, ...rules,
        spawns:entries.map(([t,row,type=K,speedMul=1,flag=false])=>({t,row,type,speedMul,flag}))};
    }
    if (mode === "reef") {
      AG.WAVES = campaign.map(w => ({...w, spawns:w.spawns.map(e => ({...e}))}));
      AG.CONFIG.STARTING_IRU = 100;
      // Keep the campaign's timing and boss entrances. Swap only ordinary Kuda.
      // The final nights put the shield and vaulter on opposite flanks.
      const visits = [
        [[2,F],[4,M]], [[1,F],[4,M]], [[2,F],[5,M]],
        [[1,M],[2,F]], [[0,F],[1,M],[13,M],[14,F]]
      ];
      visits.forEach((pairs,index) => {
        for (const [slot,type] of pairs) {
          const spawn = AG.WAVES[index].spawns[slot];
          if (spawn?.type !== K || spawn.flag || spawn.boss) continue;
          spawn.type = type;
          spawn.speedMul = 1;
          if (index === 0) spawn.announce = type === F
            ? "Heavy coconuts crack the fish shield." : "Masveri vaults one low plant. A tall Ruh stops him.";
        }
      });
    }
    if (mode === "dawn") {
      AG.fixedBank = ["mirihi","ruh","kashikeyo"];
      AG.CONFIG.STARTING_IRU = 150;
      AG.WAVES = [
        wave(1,"First Light","Plant " + AG.PLANT_DEFS.mirihi.name + " for Iru, then a Ruh in the same lane.",
          [[3,2,K,.64],[12,2,K,.78],[19,2,K,.87],[23,2]],{openRadius:0}),
        wave(2,"Shore Break","Two new lanes! Put one Ruh in each bright lane.",
          [[2,1,K,.67],[9,3,K,.72],[15,2],[20,1],[25,3,K,1,true],[27,2],[29,1]],{openRadius:1}),
        wave(3,"Open Sands","Cover the outside lanes. Put Kashikeyo in front of your palms.",
          [[2,0,K,.7],[8,4,K,.7],[13,1],[16,3],[21,2],[26,4,K,1,true],[27,0],[29,1],[31,3],[33,2]],{openRadius:2})
      ];
    }
    if (mode === "moon") {
      AG.CONFIG.STARTING_IRU = 100;
      AG.WAVES = [
        wave(1,"Moonrise","Blue pools give Iru. Plant on dry sand.",
          [[3,2,K,.68],[10,1,K,.78],[16,3,K,.82],[23,0],[28,4],[32,2,F,.82,true],[35,1],[37,3]],
          {pools:[[2,4],[1,3],[3,5]],interval:6}),
        wave(2,"High Water","Masveri vaults low plants. A tall Ruh stops him.",
          [[2,0,M,.74],[7,4,F],[12,1],[14,3],[19,2,S],[23,1,M],[27,3,F],[33,0,F,1,true],[34,4,M],[36,2],[38,1],[39,3]],
          {pools:[[0,4],[4,3],[1,6],[3,5],[2,2]],interval:7}),
        wave(3,"Last Ferry","Foolhu strikes from two plots away. Save a Mirus for the middle lane.",
          [[2,2,F],[5,1,M],[8,3,M],[12,0,S],[16,4,F],[20,1,F],[24,3,S],[29,2,H],[34,0,M],[37,4,M],[43,2,F,1,true],[44,3,F],[45,1,F],[47,4],[49,0],[50,1,M],[51,3,M],[53,2,H]],
          {pools:[[2,3],[1,4],[3,4],[0,5],[4,5]],interval:8})
      ];
      const lastWave = AG.WAVES[2].spawns;
      Object.assign(lastWave[lastWave.length - 1], {
        boss:true, announce:"Foolhu is coming down the middle. Plant Mirus once she’s in range!"
      });
    }
  };
  AG.selectCrossing(initial);
})(window.AtollGarden);
