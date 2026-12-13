/* Optional studies. No changes to the ordinary garden or the generated Mirihi rig. */
(function (AG) {
  "use strict";
  /* On in the normal game since Dec 13 (Yaish). ?study=off shows the old Mirihi without Kattala. */
  const mode = new URLSearchParams(location.search).get("study") || document.currentScript.dataset.study || "both";
  if (!["dhiggaa", "kattala", "both"].includes(mode)) return;
  const ink = "#3d210c";
  function shape(c, d, fill, width = 0, edge = ink) {
    const p = new Path2D(d);
    c.fillStyle = fill;
    c.fill(p);
    if (width) {
      c.strokeStyle = edge;
      c.lineWidth = width;
      c.lineJoin = "round";
      c.stroke(p);
    }
  }
  function oval(c,x,y,w,h,color,angle=0) {
    c.beginPath();
    c.ellipse(x,y,w,h,angle,0,Math.PI*2);
    c.fillStyle=color;
    c.fill();
  }
  // One heart-shaped leaf in local coordinates, with the stalk at the notch.
  function leaf(c,x,y,size,angle,light) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale(size,size);
    const blade="M0 0 C-15 37 -65 26 -61 -18 C-58 -60 -15 -70 0 -103 C13 -74 58 -62 61 -16 C65 23 21 36 0 0Z";
    shape(c,blade,light?"#709012":"#526604",8);
    shape(c,"M0 -4 Q-37 22 -56 -9 C-63 -54 -16 -67 0 -98 Q42 -57 53 -25 Q29 -43 0 -4",light?"#a8c62a":"#829906");
    shape(c,"M-2 0 Q-11 -17 -43 -25 Q-17 -25 -5 -18 L0 -81 L4 -22 Q25 -42 42 -39 Q18 -30 0 0","#4d6206");
    oval(c,-31,-47,17,5,"#fffbd0",-0.8);
    c.restore();
  }
  function flower(c,x,y,r,turn,stem) {
    c.save();
    c.lineCap="round";
    for (const [w,col] of [[26,ink],[14,"#678108"],[5,"#bad135"]]) {
      c.lineWidth=w;
      c.strokeStyle=col;
      c.stroke(new Path2D(stem));
    }
    c.translate(x,y);
    c.scale(r/100,r/100);
    c.rotate(turn);
    // Five broad overlapping fans. Keep their shared outline outside the throat.
    const fan="M0 6 C-18 -9 -76 -42 -52 -80 C-37 -101 -6 -98 8 -101 Q35 -105 45 -82 Q61 -49 0 6Z";
    for (let pass=0;pass<2;pass++) for(let i=0;i<5;i++) {
      c.save();
      c.rotate(i*2*Math.PI/5);
      if(!pass) shape(c,fan,ink,17);
      else {
        shape(c,fan,"#ef960d");
        shape(c,"M-3 1 C-19 -15 -68 -47 -50 -78 Q-37 -94 9 -98 Q37 -100 40 -81 Q42 -52 -3 1","#ffda22");
        shape(c,"M-40 -79 Q-22 -93 9 -90 Q-18 -83 -26 -68 Q-50 -59 -40 -79","#fff8ac");
        shape(c,"M-23 -12 L-23 -51 L0 -26 L17 -51 L14 -9","#ffb419");
      }
      c.restore();
    }
    for(let i=0;i<5;i++){
      c.rotate(2*Math.PI/5);
      oval(c,0,-18,15,24,"#a6261c");
    }
    oval(c,0,0,29,28,"#621421");
    shape(c,"M-3 5 Q14 -4 28 -30 L35 -22 Q24 1 0 10Z","#ffb01b",4,"#892019");
    for(const [a,b] of [[21,-17],[27,-29],[38,-23],[34,-36]]) oval(c,a,b,6,6,"#fff5a1");
    c.restore();
  }

  if (mode !== "kattala") {
    Object.assign(AG.PLANT_DEFS.mirihi,{
      name:"Dhiggaa", thaana:"ދިއްގާ", english:"Sea hibiscus",
      hint:"Dhiggaa (50 Iru) — gather 25 Iru when the yellow flowers open.",
      loreFact:"Dhiggaa is the sea hibiscus. Look for yellow flowers with a dark centre and heart-shaped leaves.",
      loreAdapt:"The three flowers lean back together before releasing a ball of Iru."
    });
    const safaru = AG.SPIRIT_DEFS.safaru_kaiydha;
    safaru.loreAdapt = safaru.loreAdapt.replaceAll("Mirihi","Dhiggaa");
    for(const wave of AG.WAVES) wave.tip = wave.tip?.replaceAll("Mirihi","Dhiggaa");
    document.querySelectorAll("#modal-help li").forEach(el => {
      if(el.textContent.includes("Mirihi")) el.innerHTML=el.innerHTML.replaceAll("Mirihi","Dhiggaa");
    });
    const blossoms = {
      "tall-daisy":[257,139,87,-0.22,"M269 385 Q241 225 257 139"],
      "right-daisy":[469,192,77,0.4,"M417 350 Q452 271 466 194"],
      "low-daisy":[336,298,67,0.1,"M331 366 L336 299"]
    };
    AG.paintVariants = { mirihi(art) {
      const layers = art.layers.map(layer => {
        if (layer.id==="body") {
          // Crop only the isolated flecks left above the crown by the old trace.
          return {...layer,bounds:[29,272,649,644], decorate(c) {
            leaf(c,268,360,1.26,-0.74,true);
            leaf(c,404,372,1.16,0.88,false);
          }};
        }
        const f=blossoms[layer.id];
        if(!f) return layer;
        const [x,y,r]=f;
        return {...layer,paths:[],bounds:[x-r-22,y-r-22,x+r+22,layer.pivot[1]+20],
          decorate(c){flower(c,...f);}};
      });
      return {...art,layers};
    }};
  }
  if (mode==="dhiggaa") return;
  document.documentElement.classList.add("study-kattala");
  AG.PLANT_ORDER.push("kattala");
  AG.DEFAULT_LOADOUT.splice(3,0,"kattala");
  AG.PLANT_DEFS.kattala = {
    id:"kattala", name:"Kattala", thaana:"ކައްޓަލަ", english:"Sweet potato", hotkey:"9",
    role:"Buried ambush", cost:25, recharge:25, hp:100, initialCooldown:12,
    triggerRange:0.46, blastRadiusX:0.83, blastRadiusZ:0.55, blastDamage:300, tagColor:"#b14365",
    brief:"Burrows for 12 seconds. Pops when a spirit steps close.",
    hint:"Kattala (25 Iru) — plant ahead of a spirit. After 12s it rises and pops on contact in its lane.",
    loreFact:"Kattala is sweet potato. Its colourful roots grow below the soil.",
    loreAdapt:"A crown of leaves gives away its hiding place. When the root peeks out, the trap is ready."
  };
  // Sweet potato leaves have a pointed, folded tip and purple branching veins.
  // Keep their palette independent of the approved Dhiggaa leaves.
  function vineLeaf(c,x,y,size,angle,flip) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale(flip*size,size);
    const edge="#462037";
    shape(c,"M0 0 C-25 30 -63 10 -54 -31 C-46 -61 -8 -70 14 -111 C15 -81 53 -63 56 -26 C60 13 21 29 0 0Z","#547335",9,edge);
    shape(c,"M0 -2 C-26 16 -57 -2 -47 -34 Q-40 -52 -15 -70 Q4 -87 12 -103 Q1 -52 0 -2Z","#a9c949");
    shape(c,"M2 -4 Q1 -46 13 -97 Q21 -74 41 -50 Q55 -29 44 -12 Q28 -32 2 -4Z","#82a83b");
    shape(c,"M-5 1 Q-18 -16 -43 -22 Q-20 -22 -5 -12 Q-6 -31 -26 -44 Q-14 -42 -4 -34 Q-2 -53 10 -86 Q3 -53 4 -32 Q14 -45 34 -49 Q9 -36 4 -15 Q21 -29 43 -21 Q20 -20 3 3Z","#70254a");
    shape(c,"M-41 -33 Q-38 -47 -12 -63 L-26 -42 Q-34 -29 -41 -33Z","#f1f3a5");
    c.restore();
  }
  function sprout(c,x,y,angle,size) {
    c.save();
    c.translate(x,y);
    c.rotate(angle);
    c.scale(size,size);
    shape(c,"M-3 1 Q-35 -23 -15 -56 Q-4 -71 -9 -89 Q17 -64 19 -40 Q23 -15 -3 1Z","#803055",8,"#451938");
    shape(c,"M-3 -7 Q-25 -35 -9 -59 L-5 -71 Q6 -49 -3 -7","#d87891");
    shape(c,"M3 -19 Q11 -43 2 -60 Q24 -37 3 -19","#b0c651");
    c.restore();
  }
  const signal = new URLSearchParams(location.search).get("signal") || "cap";
  AG.PLANT_DEFS.kattala.reefCap = signal === "cap";
  function beacon(c,x,y,cap,ready,t,quiet) {
    const pulse=ready ? (quiet ? 1 : (0.5+0.5*Math.cos(t*7))**2) : 0;
    c.save();
    c.translate(x,y);
    if(ready){
      const glow=c.createRadialGradient(0,0,12,0,0,79);
      glow.addColorStop(0,"rgba(255,177,34,"+(0.24+0.66*pulse)+")");
      glow.addColorStop(1,"rgba(255,119,20,0)");
      oval(c,0,0,79,79,glow);
    }
    if(cap)c.scale(1.38,0.83);
    oval(c,0,9,42,41,"#371824");
    oval(c,0,9,34,32,"#d79240");
    oval(c,0,0,40,39,"#391529");
    oval(c,0,0,32,31,ready?"#ed2919":"#71364c");
    oval(c,-2,-5,25,21,ready?"#ff5941":"#995769");
    if(ready){
      c.save();c.globalAlpha*=pulse;
      oval(c,-1,-4,25,23,"#ffdf59");oval(c,-2,-5,16,15,"#fff9bb");
      c.restore();
    }
    oval(c,-12,-14,10,6,ready?"#fffad8":"#d8979b",-0.54);
    c.restore();
  }
  AG.RigKit.register("kattala",{
    name:"Kattala", height:42, box:{w:50,h:53,ax:25,ay:47},
    loop:t=>({cooldown:Math.max(0,1.25-t)}),
    demo:[{label:"Buried",pose:{cooldown:7},t:0.6},{label:"Ready",pose:{cooldown:0},t:1.4}],
    draw(c,x,y,scale,pl,t,quiet,hit){
      const style=pl.signal || signal;
      const cap=style==="cap", bud=style==="bud";
      const ready=!(pl.cooldown>0);
      const rise=AG.Motion.smooth(1-(pl.cooldown||0)/0.48);
      const phase=t*3+(pl.bobPhase||0);
      const sway=quiet?0:Math.sin(phase);
      c.save();
      c.translate(x,y);
      c.scale(scale/10,scale/10);
      // The root travels behind a fixed sand line. The petioles flex from
      // the crown, with a small delayed flick as the root reaches full height.
      c.save();
      c.scale(0.77,1);
      oval(c,0,-17,203,41,"#885128");
      c.restore();
      c.save();
      c.beginPath(); c.rect(-260,-490,520,460); c.clip();
      if(cap) {
        c.translate(0, (1-rise)*122 + 5 + sway*1.5);
        c.scale(1.37,0.69);
      } else c.translate(0,(1-rise)*216 + sway*2);
      const flex=quiet?0:Math.sin(Math.PI*rise)*0.16;
      // Branches originate at different points along the shoulder.
      c.save();
      c.translate(-27,-269);
      if(cap)c.scale(0.68,1.22);
      c.rotate(0.045*sway-flex);
      shape(c,"M-10 14 Q-15 -42 -77 -57 L-70 -70 Q-37 -66 -18 -44 Q-25 -74 -10 -110 L4 -104 Q-10 -63 1 -40 Q28 -83 86 -67 L83 -54 Q23 -64 12 13Z","#743051",9,"#401b32");
      shape(c,"M-12 -18 Q-36 -56 -69 -62 Q-39 -60 -22 -41 L-16 -36 Q-23 -71 -8 -97 Q-17 -52 -12 -18","#d27895");
      sprout(c,-14,-56,-0.55+sway*0.09,0.87);
      vineLeaf(c,-69,-63,0.96,-1.38+0.08*sway-flex,-1);
      vineLeaf(c,80,-60,1.05,1.21+0.055*sway+flex,1);
      vineLeaf(c,-6,-89,0.68,0.49+0.11*sway,1);
      c.restore();
      const root="M-44 -281 C-19 -293 2 -254 37 -232 C76 -208 98 -172 95 -127 C92 -97 74 -90 74 -72 C73 -40 36 -18 12 7 Q-2 31 -17 33 C-8 -4 -55 -17 -65 -53 C-74 -85 -96 -93 -101 -157 C-105 -199 -80 -229 -72 -245 Q-65 -269 -44 -281Z";
      shape(c,root,"#88354d",13);
      shape(c,"M-48 -272 Q-27 -281 -1 -253 Q21 -234 44 -217 C86 -180 99 -132 64 -90 Q53 -77 48 -64 Q39 -39 -11 -27 Q-42 -33 -57 -67 C-79 -108 -100 -163 -82 -205 Q-65 -256 -48 -272Z","#c85b6b");
      shape(c,"M-61 -241 Q-60 -259 -40 -270 Q-21 -270 3 -244 Q-42 -238 -49 -208 Q-58 -186 -57 -169 L-68 -158 Q-72 -135 -55 -104 Q-82 -126 -87 -162 Q-91 -205 -61 -241Z","#ef9686");
      shape(c,"M-17 -236 Q15 -242 51 -203 Q64 -191 68 -179 Q29 -188 5 -183 Q0 -202 -31 -197Z","#dc7279");
      shape(c,"M-65 -249 Q-52 -280 -32 -274 L-11 -256 Q-36 -260 -42 -243 L-54 -237Z","#9a4254");
      oval(c,-61,-209,20,7,"#ffe4ba",-1.02);
      oval(c,-74,-181,5,7,"#ffd9a4",0.23);
      // Sparse lenticels and two root hairs, kept outside the expression.
      for(const [u,v,a] of [[-34,-216,-0.31],[31,-207,0.25],[-60,-107,-0.17],[-42,-69,0.27],[40,-74,-0.32]]){
        c.save();
        c.translate(u,v); c.rotate(a);
        shape(c,"M-15 0 Q0 7 13 1 Q2 12 -15 0","#f69585");
        shape(c,"M-14 0 Q-4 -5 2 -4 L17 -1 Q5 1 -2 3Z","#853043");
        oval(c,18,-4,2,2,"#933847");
        c.restore();
      }
      shape(c,"M-62 -108 Q-83 -102 -86 -78 Q-88 -68 -100 -63 Q-91 -70 -90 -81 Q-89 -104 -62 -108Z","#9d5155");
      shape(c,"M41 -74 Q71 -88 80 -69 Q83 -63 92 -59 Q79 -60 76 -68 Q69 -82 41 -74Z","#9d5155");
      sprout(c,-70,-214,-0.7+0.06*sway,0.49);
      for(const [u,v,r] of [[-38,-250,5],[-28,-244,3],[-48,-240,2],[55,-191,3],[-73,-128,4],[-67,-136,2],[15,-63,3],[6,-57,2]]){
        oval(c,u,v,r,r*0.78,"#a04745");
      }
      if(bud){
        c.save(); c.clip(new Path2D(root));
        for(const y of [-235,-196,-105,-65]){
          c.save();c.translate(0,y);
          shape(c,"M-110 -14 Q-3 8 110 -21 L110 -10 Q-3 21 -110 -3Z","#84334a");
          shape(c,"M-100 -2 Q-5 20 100 -6 Q-2 31 -100 4Z","#f69378");
          c.restore();
        }
        shape(c,"M-52 -256 Q-80 -169 -38 -35 L-28 -31 Q-67 -158 -42 -256Z","#8f3447");
        c.restore();
      }
      c.save();
      if(cap){c.translate(7,-145);c.scale(0.78,1.34);c.translate(-7,145);}
      const open=AG.RigKit.blink(t,pl,3.7,quiet);
      for(const u of [-20,57]){
        oval(c,u,-154,16,22*open,"#301413");
        if(open>0.4) oval(c,u-4,-162,5,6,"#fffbea");
      }
      shape(c,"M2 -127 Q22 -118 36 -133 Q25 -106 2 -127","#3a1616",4);
      c.restore();
      if(bud){
        shape(c,"M-33 -253 Q38 -269 87 -329 L99 -310 Q55 -245 -16 -236Z","#713050",9);
        beacon(c,91,-324,false,ready,t,quiet);
      }
      if(cap){
        c.save();
        c.translate(0,-229);
        c.scale(0.73,1.45);
        shape(c,"M-131 2 Q-112 -24 0 -22 Q118 -22 130 2 L122 26 Q0 6 -124 26Z","#492034",8);
        for(let i=-2;i<=2;i++){
          c.save(); c.translate(i*45,i*i*2);
          shape(c,"M-9 -12 L11 -12 L-3 11 L-22 12Z","#ffd253"); c.restore();
        }
        const press = quiet ? 0 : (pl.capPress || 0);
        c.translate(0,-24-rise*26+12*press);
        shape(c,"M-17 46 L-17 0 L17 0 L17 46Z","#a74844",9);
        beacon(c,0,-7,true,ready,t,quiet);
        c.restore();
      }
      if(hit){c.globalAlpha*=hit;shape(c,root,"#fff");}
      c.restore();
      c.scale(0.77,1);
      shape(c,"M-206 -14 Q-183 -58 -135 -44 Q-94 -73 -52 -42 Q1 -61 43 -35 Q109 -63 146 -44 Q180 -49 208 -11 Q124 14 0 5 Q-114 17 -206 -14Z","#c9823d",10,"#623516");
      shape(c,"M-191 -19 Q-169 -53 -134 -37 Q-89 -65 -57 -33 Q-1 -49 41 -28 Q109 -56 139 -37 Q180 -42 193 -19 Q155 -30 127 -13 Q86 -25 22 -11 Q-31 -28 -75 -13 Q-131 -30 -191 -19","#ffcd72");
      for(const u of [-130,-98,77,141]) oval(c,u,-23,9,5,"#a85c27");
      c.restore();
    }
  });
})(window.AtollGarden);
