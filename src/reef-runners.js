// A preview cast with GPT Images animation cels. No equipment overlays.
(function(AG){
  if (!new URLSearchParams(location.search).has("reef")) return;
  AG.reefSand = "art/ground/kashiveli.webp";
  const K="kuda_fureytha", F="fihunu_kuda", M="masveri_fureytha";
  const base=AG.SPIRIT_RIGS[K];
  const common={...AG.SPIRIT_DEFS[K],baseRig:K};
  AG.SPIRIT_DEFS[F]={...common,id:F,name:"Fihunu Mas Kuda",subtitle:"Roast fish shield",
    scale:1.13,armor:135,speed:.37,threat:"Fish-bone armor",loreAdapt:"The shield cracks under heavy coconuts. Once it breaks, the little Kuda runs free."};
  AG.SPIRIT_DEFS[M]={...common,id:M,name:"Masveri Fureytha",subtitle:"Lagoon fisherman",
    hp:154,speed:.74,scale:1.51,height:1.52,canVault:true,vaultDuration:.64,vaultSpeed:2.13,
    vaultHeight:1.27,postVaultSpeed:.42,threat:"Vaults one low plant",
    loreAdapt:"This fisherman uses his bamboo pole to clear one low defender. A tall Ruh stops the jump."};
  // Atlas rows have different gutters. Use a separate foot anchor for every
  // drawing so their steps stay on the board. Anchors are absolute atlas pixels.
  function cel(x,y,w,h,footX,footY,unit) {
    return { x,y,w,h, left:(x-footX)*unit, top:(y-footY)*unit,
      width:w*unit, height:h*unit, cache:new Map() };
  }
  const fish = [0,627].flatMap(y => [0,627].map(x =>
    cel(x+28,y+4,610,606,x+431,y+580,38/556)));
  const runner = [
    cel(25,1,469,319,280,299,38/286),
    cel(514,1,465,319,760,308,38/286),
    cel(1026,1,480,319,1272,310,38/286),
    cel(25,329,469,357,277,676,38/308),   // plant the pole
    cel(532,329,465,246,760,570,38/300),  // knees tucked
    cel(1026,329,369,270,1250,570,38/300),// release
    cel(28,691,460,332,256,1005,38/309),  // landing
    cel(526,691,460,332,783,1005,38/309), // pursue
    cel(1028,691,479,332,1284,1005,38/309)// grab
  ];

  // The lower shaft and released pole occupy clear areas of the painted sheet.
  // Keep the bobber attached to the sand while the hand travels above it.
  const shaft=cel(630,570,67,112,680,676,38/300);
  const loosePole=cel(1356,342,76,340,1393,676,38/300);
  const walkingImage=new Image();
  walkingImage.src="art/paintings/masveri-walk.webp";
  const walking=[0,627].flatMap(y=>[0,600].map(x=>({
    ...cel(x+44,y+35,580,560,x+354,y+565,38/500), sheet:walkingImage
  })));

  // Reuse the painted runner's own limbs. Coordinates are in the first
  // running cel. The overlapping cuts leave the knee and ankle covered.
  const cuts={
    torso:"M0 0H500V210L415 210L384 225L364 241L351 253L326 247L316 254L311 270L263 264L266 241L250 234L252 222L237 202L224 189L218 187L186 186L115 220H0Z",
    thigh:"M337 267L357 250L368 240L405 217L418 220L420 232L405 244L353 284L337 280Z",
    shin:"M150 270L177 220L199 198Q223 186 216 215L222 232L177 284L163 287Z",
    foot:"M110 232L148 244L160 261L169 258L175 271L179 287L173 305H111Z"
  };
  const phaseCount=32;
  const stride=.65;
  const contact=.39;
  const unit=.122;
  function runCel(index){
    const f=cel(0,0,500,375,285,355,unit);
    f.index=index;
    return f;
  }
  const runFrames=Array.from({length:phaseCount},(_,i)=>runCel(i));
  function paintStride(g,sheet,index) {
    const u=index/phaseCount, tau=Math.PI*2;
    const reach=stride*AG.World3D.CAM.refScale/(AG.SPIRIT_DEFS[M].scale*1.10*unit);
    const load=Math.cos((u-.19)*tau*2);
    const hipY=197+5.5*load;
    function piece(name,x,y,a,px,py){
      g.save();
      g.translate(x,y);g.rotate(a);g.translate(-px,-py);
      g.clip(new Path2D(cuts[name]));
      g.drawImage(sheet,0,0);
      g.restore();
    }
    function leg(phase,hipX,far){
      const t=Math.max(0,(phase-contact)/(1-contact));
      // Match forward yard travel throughout stance. The heel kicks back
      // before the knee drives forward, with a short reach into touchdown.
      const sweep=Math.sin(Math.PI*t);
      const x=287+reach*(phase-contact/2-AG.Motion.smooth(t))
        +39*Math.sin(tau*t)*sweep;
      const heel=56*sweep*sweep*(1+.42*Math.cos(Math.PI*t));
      const roll=-.72-1.20*sweep*sweep+.26*Math.sin(tau*phase+.7)*sweep;
      const y=355-Math.max(7*Math.sin(roll)+25*Math.cos(roll),
        -46*Math.sin(roll)-9*Math.cos(roll))-heel;
      const dx=x-hipX,dy=y-hipY;
      const a=65,b=85;
      const dist=Math.max(Math.abs(a-b)+.01,Math.min(a+b-.01,Math.hypot(dx,dy)));
      const bend=Math.atan2(dy,dx)+Math.acos((dist*dist+a*a-b*b)/(2*a*dist));
      const kx=hipX+a*Math.cos(bend),ky=hipY+a*Math.sin(bend);
      g.save();
      if(far)g.filter="brightness(0.76)";
      piece("thigh",hipX,hipY,bend-Math.atan2(36,-56),405,230);
      piece("shin",kx,ky,Math.atan2(y-ky,x-kx)-Math.atan2(67,-41),205,205);
      piece("foot",x,y,roll,164,272);
      g.restore();
    }
    leg((u+.5)%1,307,true);
    leg(u,277,false);
    piece("torso",297+2.1*Math.sin(tau*u),hipY,
      -.035+.035*Math.sin(u*tau-.65)+.018*Math.sin(u*tau*2),297,197);
  }

  const shades={flash:"#fff6d598",chill:"#75d9ff66",burn:"#ff6a304f",ash:"#302733"};
  // The same small cached frames are used by live play and the almanac.
  function tile(sheet,frame,tint,large) {
    const key=(tint||"base")+(large?"-large":"");
    if(frame.cache.has(key)) return frame.cache.get(key);
    const c=document.createElement("canvas");
    c.width=large ? frame.w : Math.ceil(frame.width*4);
    c.height=large ? frame.h : Math.ceil(frame.height*4);
    const g=c.getContext("2d");
    g.imageSmoothingQuality="high";
    // The trailing scarf and dropped pole share an atlas column. Split at
    // the transparent gutter so the tip of the scarf stays with Masveri.
    if(frame.index!==undefined){
      g.save();
      g.scale(c.width/frame.w,c.height/frame.h);
      paintStride(g,sheet,frame.index);
      g.restore();
    }else if(frame===loosePole || frame===runner[5]){
      const split=440-frame.y;
      const edge=frame===loosePole ? 1395-frame.x : 357;
      const top=frame===loosePole ? edge : 0;
      const bottom=frame===loosePole ? frame.w : edge;
      g.save();
      g.scale(c.width/frame.w,c.height/frame.h);
      g.drawImage(sheet,frame.x+top,frame.y,frame.w-top,split,top,0,frame.w-top,split);
      g.drawImage(sheet,frame.x,440,bottom,frame.h-split,0,split,bottom,frame.h-split);
      g.restore();
    }else{
      g.drawImage(sheet,frame.x,frame.y,frame.w,frame.h,0,0,c.width,c.height);
    }
    if(shades[tint]){
      g.globalCompositeOperation="source-atop";
      g.fillStyle=shades[tint];g.fillRect(0,0,c.width,c.height);
    }
    frame.cache.set(key,c);
    return c;
  }

  function fishFrame(e,step) {
    const broken=!e.paintRest && e.armor<=e.maxArmor*.5;
    return fish[(broken?2:0)+(step%2)];
  }
  function runnerFrame(e,step,contact) {
    if(e.vaultTimer>0){
      const fraction=1-e.vaultTimer/AG.SPIRIT_DEFS[M].vaultDuration;
      return runner[fraction<.2 ? 3 : fraction<.65 ? 4 : 5];
    }
    if(!e.hasVaulted) return runner[[0,1,2,1][step%4]];
    if(e.landingTime>0 || e.stunTimer>0) return runner[6];
    if (contact>.44) return runner[8];
    if (!walkingImage.naturalWidth || e.contactIn>0 || e.attackAnim>0) return runner[7];
    return walking[step%4];
  }

  function vaultArt(ctx,image,frame,e,size,shade) {
    const def=AG.SPIRIT_DEFS[M], left=e.vaultTimer/def.vaultDuration;
    const height=Math.sin(Math.PI*left)*def.vaultHeight;
    const project=AG.World3D.project;
    const p=project(e.wx,height,e.wz);
    const anchor=project(e.wx+def.vaultSpeed*def.vaultDuration*(1-left)-.77,0,e.wz);
    const ax=(anchor.x-p.x)/size, ay=(anchor.y-p.y)/size;
    if(frame===runner[3]){
      // The first pose is a push from the planted foot.
      ctx.translate(ax+27.9,ay);
    }else if(frame===runner[4]){
      const handX=-10.5;
      const length=Math.hypot(ax-handX,ay);
      ctx.save();
      ctx.translate(ax,ay);
      ctx.rotate(Math.atan2(handX-ax,ay));
      ctx.drawImage(tile(image,shaft,shade,false),shaft.left,-length-.8,shaft.width,length+1.2);
      ctx.restore();
    }else{
      ctx.save();
      ctx.translate(ax,ay);
      const release=AG.Motion.clamp(1-left/.35);
      ctx.rotate(release*release*1.15);
      ctx.globalAlpha*=1-AG.Motion.smooth((release-.45)/.55);
      ctx.drawImage(tile(image,loosePole,shade,false),loosePole.left,loosePole.top,loosePole.width,loosePole.height);
      ctx.restore();
    }
  }

  function register(id,file,box,select,stepLength) {
    AG.SPIRIT_ORDER.push(id);
    AG.registerSpiritDriver(id,{stepLen:stepLength,bob:1.45,lean:.09,tilt:.025,lunge:2.2,walkBody:false});
    const image=new Image();
    image.src="art/paintings/"+file+".webp";
    AG.SPIRIT_RIGS[id]={
      id,box,image,height:38,
      draw(ctx,x,y,size,e,t,quiet,tint){
        if((id===F && !e.paintRest && e.armor<=0) || !image.naturalWidth){
          base.draw(ctx,x,y,size,e,t,quiet,tint);
          return;
        }
        const motion=AG.SPIRIT_DRIVERS[id].pose(e,t,quiet);
        const body=motion.body;
        const distance=e.walkDist ?? t*(e.speed||AG.SPIRIT_DEFS[id].speed);
        const step=quiet||e.paintRest||e.dying ? 0 : Math.floor(distance/stepLength*2);
        const running=id===M && !e.hasVaulted && !e.dying && !quiet && !e.paintRest;
        const frame=running ? runFrames[Math.floor(distance/stride*phaseCount)%phaseCount]
          : select(e,step,AG.Motion.contact(e,AG.Motion.profile(id)));
        const shade=tint || (e.hitFlash>0 ? "flash" : e.burnTimer>0 ? "burn" : e.slowTimer>0 ? "chill" : "");
        const art=tile(frame.sheet||image,frame,shade,size>4);
        ctx.save();
        ctx.globalAlpha*=motion.alpha;
        ctx.translate(x,y);
        ctx.scale(size,size);
        if (id===M && e.vaultTimer>0 && Number.isFinite(e.wx)) {
          vaultArt(ctx,image,frame,e,size,shade);
        } else {
          ctx.translate(body.x||0,running ? 0 : body.y||0);
          if(!running || e.hitFlash>0) ctx.rotate(body.angle||0);
        }
        ctx.imageSmoothingEnabled=true;
        ctx.imageSmoothingQuality="high";
        ctx.drawImage(art,frame.left,frame.top,frame.width,frame.height);
        ctx.restore();
      }
    };
  }
  register(F,"fihunu-walk",{w:44,h:42,ax:28,ay:39},fishFrame,.27);
  register(M,"masveri-action",{w:65,h:44,ax:34,ay:40},runnerFrame,.32);
  // Leave the shipped roster and schedules alone outside this preview.
  for (const [wave,index,type] of [[0,2,F],[0,4,M],[1,1,F],[1,4,M],[2,2,F],[2,5,M]]){
    const s=AG.WAVES[wave].spawns[index];
    s.type=type;s.speedMul=1;
    s.announce=type===F?"Fihunu Mas! Heavy coconuts crack the fish shield.":"Masveri vaults one low plant. A tall Ruh stops him.";
  }
})(window.AtollGarden);
