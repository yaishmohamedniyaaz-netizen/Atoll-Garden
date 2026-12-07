/* Lacquer & Ink character atlas. All coordinates below use a 100 x 100
   illustration space; the original gameplay anchors and frame slots survive. */
(function (AG) {
  "use strict";
  const ink="#251b22", cream="#ffdf9f", lo="#28403a", leaf="#547b49", light="#a6ab61";
  function draw(ctx,id,frame,isSpirit) {
    const pose=isSpirit?frame%((id==="santhi_mariyambu"||id==="bodu_fureytha")?3:4):frame;
    const step=pose===1?4:0, action=pose>1;
    const shape=(d,c,o=ink,w=3.4)=>{const p=new Path2D(d);if(c){ctx.fillStyle=c;ctx.fill(p)}if(o){ctx.strokeStyle=o;ctx.lineWidth=w;ctx.stroke(p)}};
    const line=(d,c=ink,w=2)=>shape(d,null,c,w);
    const dot=(x,y,rx,ry,c,o=ink,w=2.5)=>{ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();if(o){ctx.strokeStyle=o;ctx.lineWidth=w;ctx.stroke()}};
    const blade=(x,y,a,len,w,c=leaf)=>{ctx.save();ctx.translate(x,y);ctx.rotate(a);shape("M0 0 Q"+len*.52+" "+(-w)+" "+len+" 0 Q"+len*.49+" "+w+" 0 0Z",c);line("M2 0 Q"+len*.55+" 2 "+len*.88+" 0",light,1.4);ctx.restore()};
    const face=(x,y,c=cream)=>{dot(x,y,2.2,2.8,c,null);dot(x+8,y-1,2.2,2.8,c,null)};
    const ember=(x,y,s=1)=>{ctx.save();ctx.translate(x,y);ctx.scale(s,s);shape("M0 13 Q-10 8 1 -10 Q1 1 9 -2 Q11 9 0 13Z","#d95932",ink,2.1);shape("M0 9 Q-3 5 2 0 Q8 7 0 9Z","#ffca63",null);ctx.restore()};
    const pod=(x,y,a,c,hi)=>{ctx.save();ctx.translate(x,y);ctx.rotate(a);shape("M0 -10 C-11 -12 -13 -4 -11 4 Q-10 14 -3 15 Q1 20 5 14 Q13 9 12 0 Q10 -12 3 -10Z",c);line("M-6 -5 Q-9 5 -3 12 M3 -6 Q8 0 5 10",hi,1.9);line("M0 -10 Q1 -17 7 -19","#617d46",3.6);ctx.restore()};
    const seedRoots=()=>{shape("M20 93 Q30 84 44 86 Q56 80 74 88 L82 94 Q74 96 63 93 Q56 97 47 94 Q37 98 34 94Z","#506044");};
    if(!isSpirit){
      const bend=pose===1?3:action?5:-2;
      if(id!=="dhunburi")seedRoots();
      switch(id){
        case "mirihi":
          blade(49,89,-2.61,31,12,lo);blade(50,87,-.43,34,15,leaf);
          line("M50 90 Q46 63 "+(51+bend)+" 45","#263d30",7);line("M51 87 Q48 64 53 47",light,1.8);
          ctx.save();ctx.translate(51+bend,36);
          for(let i=0;i<10;i++){ctx.save();ctx.rotate(i*Math.PI/5);shape("M-5 -8 C-13 -24 -7 -30 0 -31 C8 -30 13 -23 6 -9Z",action?"#ffe178":"#eab54b");ctx.restore()}
          dot(0,0,15,15,"#a95c32");dot(-2,-3,11,10,"#d98b40",null);face(-5,-2,"#332322");line("M-3 6 Q1 9 5 5","#332322",1.7);ctx.restore();
          if(action){line("M13 38 l-6 -4 M79 19 l5 -6 M83 59 l7 3","#fed774",3)}
          break;
        case "ruh": {
          const x=action?(pose===2?63:39):53+bend;
          shape("M38 93 Q52 64 "+(x-7)+" 36 L"+(x+4)+" 35 Q67 58 62 92 Q49 96 38 93Z","#a6734b");
          line("M46 82 l12 -2 M49 74 l12 -3 M51 63 l12 -3 M51 54 l11 -4","#553733",2.4);
          [[-2.82,41,12],[-2.34,38,10],[-1.76,32,9],[-1.05,38,9],[-.26,43,12],[.37,32,11]].forEach(([a,l,w],i)=>blade(x,34,a,l,w,i%2?leaf:lo));
          dot(x+2,37,9,9,"#8c9f4f");dot(x+12,42,7,8,"#657e46");face(x-2,42,cream);break;
        }
        case "kashikeyo":
          [[-2.92,40],[-2.57,45],[-2.18,52],[-1.76,55],[-1.27,56],[-.86,53],[-.45,43],[-.15,36]].slice(pose===2?1:0).forEach(([a,l],i)=>{
            ctx.save();ctx.translate(50,79);ctx.rotate(a+(action?.15:0));shape("M0 0 L12 -6 L17 -4 L22 -8 L27 -4 L"+l+" 0 L22 7 L14 4Z",i%2?leaf:lo);line("M8 0 L"+(l-5)+" 0",light,1.4);ctx.restore();
          });
          shape("M27 92 L42 66 L63 65 L77 94 L59 88 L54 77 L46 91Z","#8f6746");
          dot(52,66,14,14,pose>0?"#aa5931":"#d98a3e");line("M44 56 l3 17 M52 54 l2 19 M60 55 l-1 18","#e4ae5c",2);face(47,68,"#382427");
          if(pose===1||pose===2)line("M63 56 l-9 6 6 4 -4 9",ink,3);
          if(action)line("M75 54 l15 -6 m-12 14 12 -2",cream,2.4);
          break;
        case "bilamagu":
          shape("M34 93 Q43 78 44 31 L55 29 Q54 68 65 89 L68 95 L52 91 L46 96Z","#956748");
          [[-2.79,37],[-2.38,30],[-1.60,26],[-.83,31],[-.16,37]].forEach(([a,l],i)=>blade(51+bend,38,a,l,12,i%2?lo:leaf));
          [[45,56,-.35],[58,61,.3],[42,72,-.45],[60,76,.45]].slice(0,action?3:4).forEach(([x,y,a])=>{ctx.save();ctx.translate(x,y);ctx.rotate(a);shape("M-4 -9 Q3 -12 6 -5 Q8 7 1 10 Q-6 10 -7 4 Q-9 -3 -4 -9Z","#b5b65a");line("M-2 -6 Q-5 0 -2 6","#e9d98b",1.7);ctx.restore()});
          face(47,50);if(action)blade(76,55,.2,16,6,"#bfbd75");break;
        case "mirus":
          blade(48,75,-2.9,35,16,lo);blade(47,68,-2.1,32,14,leaf);blade(52,74,-.85,35,16,leaf);blade(52,86,-.18,31,11,lo);
          line("M49 88 Q42 65 52 40","#365744",5);
          pod(34+bend,64,-.42,"#b83f2f","#f3804f");pod(57+bend,56,.4,"#dd5b35","#ffb05d");pod(57+bend,77,-.15,"#a9352d","#f17446");
          face(51+bend,54,"#3c2329");if(action)ember(82,42,.81);break;
        case "banbukeyo":
          shape("M37 92 Q43 74 43 45 L57 44 Q56 76 70 91 L60 95 L49 90 L42 95Z","#916141");
          [[-2.66,42],[-2.1,47],[-1.54,42],[-.88,46],[-.29,43]].forEach(([a,l],i)=>{blade(50+bend,58,a,l,18,i%2?leaf:lo)});
          dot(action?64:51,58,15,18,"#8a994d");[[0,-11],[7,-3],[-7,-3],[0,5],[6,9],[-6,9]].forEach(([x,y])=>dot((action?64:51)+x,58+y,2.8,2.3,"#c5bd70",null));
          face(47,80);break;
        case "dhunburi":
          blade(47,84,-2.32,40,16,"#6a6744");blade(56,85,-.88,45,17,"#9a7e48");
          shape("M27 87 L18 65 Q32 65 40 74 Q54 63 70 60 L79 84 L65 93 L41 95Z","#835534");
          line("M25 81 Q47 90 70 78 M28 86 Q49 94 72 83","#e1ad66",3.5);
          ember(52,62-pose*7,1.05+pose*.17);if(pose>0){ember(27,48,.49);ember(73,47,.55)}break;
      }
      return;
    }
    const cliff="#364250", smoke="#48516a", shy="#746d81", sea="#557378", ash="#b08e78", hand="#a5a09a";
    const ghostLine="#272333", oldRed="#8d4747", violet="#51415a";
    const cloak=(d,c)=>shape(d,c,ghostLine,3.5);
    switch(id){
      case "kuda_fureytha":
        cloak("M29 63 Q27 53 36 47 L68 47 Q78 61 68 77 L66 "+(92-step)+" L57 93 L51 81 L47 "+(92-step)+" L32 93 L37 74 Q24 81 22 73Z",sea);
        cloak("M26 50 Q14 31 30 24 L27 13 L41 20 L49 9 L56 20 L70 12 L71 24 Q83 25 76 48 Q66 61 47 57Z",cliff);
        shape("M28 40 Q23 29 37 28 Q53 19 69 32 Q63 48 52 50 Q37 55 28 40Z","#78877a",null);
        face(34-(action?4:0),39,"#edd7a2");line("M44 49 l-6 -2","#24212b",2.2);break;
      case "santhi_mariyambu":
        cloak("M34 43 Q44 23 62 29 Q74 42 73 62 L78 89 Q53 97 25 89 L34 76 L34 62 L19 67 L15 62Z",violet);
        if(frame<3){cloak("M63 45 Q75 42 75 32 L86 36 L86 45 Q95 54 93 70 Q89 83 74 86 L65 68Z","#b17c4d");line("M76 49 l15 8 M73 58 l18 8 M73 68 l14 9 M80 49 l-5 28 M86 53 l-5 24","#ddae74",1.7);dot(82,42,4,4,cream,null)}
        cloak("M20 46 Q20 23 44 20 Q60 23 58 40 Q51 57 31 59 L18 55Z",oldRed);
        shape("M21 43 Q25 33 39 34 Q46 37 44 45 L38 53 L24 52 L14 50Z",ash,ghostLine,2.5);
        line("M27 40 l7 0 M22 48 l9 1 M53 50 Q60 61 62 77","#52394e",2.5);
        dot(action?12:17,65-step,4,4,ash);break;
      case "kashi_handi":
        cloak("M27 91 L33 71 Q29 62 41 48 L58 40 Q70 54 70 70 L78 89 L66 91 L57 75 L51 "+(93-step)+" L42 94 L41 78 L36 93Z",cliff);
        shape("M44 85 l-8 6 6 2 8 -5 M71 87 l9 5 -10 2Z",cream,ink,2.3);
        cloak("M44 31 Q68 23 70 40 Q80 44 91 44 Q82 54 64 51 Q57 71 45 61 L34 48Z",oldRed);
        cloak("M27 26 Q38 14 53 22 Q61 28 55 39 Q49 48 38 44 L27 40 L21 35Z",shy);
        line("M29 31 l6 0",cream,2.7);if(action)line("M30 81 l-15 -1 M29 88 l-19 2","#c4aaa0",2.2);break;
      case "vigani":{
        const dx=pose===2?-10:pose===3?-5:0;
        ctx.save();ctx.translate(dx,0);
        cloak("M49 24 Q60 15 67 31 L66 46 Q75 53 73 67 L78 88 L71 87 L66 "+(94-step)+" L54 90 L49 94 L39 90 L27 93 L32 74 L28 59 L35 49 L33 38Z","#323747");
        shape("M45 38 Q53 34 57 39 Q49 58 56 67 L61 87 L54 85 L47 90 L48 72 L41 63Z","#505369",null);
        line("M46 45 Q36 51 36 65 L30 70 M63 48 Q59 61 64 75 M40 77 l-4 11","#868099",2);
        line("M43 39 l5 -1",cream,2.6);
        ember(52,17,.76);ctx.restore();
        if(pose===2)line("M69 69 l18 1 M70 77 l19 0","#9d7866",2);break;
      }
      case "foolhu_dhigu_handi":
        cloak("M37 36 Q45 23 61 28 Q71 39 68 54 L75 67 Q69 76 78 88 Q66 96 47 91 L30 96 L33 79 L25 72 L34 57Z","#49465f");
        cloak("M27 30 Q25 12 43 8 Q59 10 63 26 L59 52 L50 43 L43 47 L30 53Z","#373040");
        shape("M28 27 Q29 18 42 21 Q48 23 47 36 L37 43 L27 38 L22 34Z",hand,ink,2.1);
        line("M29 28 l6 0","#2f2737",2.4);
        {const tether=action?"M53 66 Q36 63 29 67 Q19 75 6 67":"M53 66 Q79 59 80 75 Q77 93 60 80 Q55 72 65 71 Q71 73 66 77";line(tether,ink,7);line(tether,"#b284a2",4);line(tether,"#e2b6b2",1.1)}break;
      case "safaru_kaiydha":
        cloak("M40 27 Q48 10 66 22 L80 35 L77 57 Q87 73 87 90 L73 88 L63 95 L50 85 L31 93 L20 82 L30 64 L17 63 L13 57 L28 51Z","#485c65");
        shape("M38 33 Q47 22 61 25 Q65 35 58 45 L50 57 L33 57 Q27 53 30 41Z","#859190",ink,2.5);
        line("M34 40 l8 -3 M41 49 l9 -2 M57 58 Q62 71 64 86 M48 60 Q44 75 42 85",cream,1.9);
        line("M24 58 L"+(action?8:14)+" "+(action?38:70),"#b18461",4);dot(action?10:14,action?36:73,7,5,"#b18461");break;
      case "bodu_fureytha":
        cloak("M17 88 L22 66 L11 72 L9 57 L21 51 L23 34 L36 20 L64 20 L78 35 L83 53 L92 62 L84 79 L77 73 L80 92 L65 94 L57 81 L45 82 L39 "+(94-step)+" L23 94Z","#516065");
        if(frame<3){cloak("M18 53 L18 33 L27 21 L39 14 L42 24 L29 38 L28 57Z","#c4ae8b");cloak("M66 20 L80 24 L89 44 L83 57 L72 46 L67 34Z","#c4ae8b");cloak("M34 64 L48 58 L60 58 L72 68 L65 80 L40 80Z","#ad9d81");line("M26 31 l5 6 -7 7 M79 30 l-6 8 7 8 M45 64 l8 5 -6 8","#7c715e",2);}
        dot(49,41,16,14,"#b66c49");dot(48-action*4,41,10,8,cream);dot(45-action*4,41,4,6,"#392536",null);line("M43 56 l14 0","#312a34",3);break;
    }
  }
  function poster(template,id,f,isSpirit) {
    const s=3, canvas=document.createElement("canvas"), ctx=canvas.getContext("2d");
    const {w,h,ax,ay}=template;
    canvas.width=w*s;canvas.height=h*s;
    canvas.inkLogicalWidth=w;canvas.inkLogicalHeight=h;
    ctx.save();
    ctx.scale(w*s/100,ay*s/94);
    ctx.lineCap="round";ctx.lineJoin="round";
    draw(ctx,id,f,isSpirit);
    ctx.restore();
    const tint=(r,g,b,amount)=>{
      const c=document.createElement("canvas");c.width=canvas.width;c.height=canvas.height;
      c.inkLogicalWidth=w;c.inkLogicalHeight=h;
      const p=c.getContext("2d");p.drawImage(canvas,0,0);p.globalCompositeOperation="source-atop";
      p.fillStyle="rgba("+r+","+g+","+b+","+amount+")";p.fillRect(0,0,c.width,c.height);return c;
    };
    const result={canvas,w,h,ax,ay,flash:tint(255,250,225,isSpirit?.72:.55)};
    if(isSpirit){result.chill=tint(125,230,145,.44);result.burn=tint(255,110,42,.45);}
    return result;
  }
  AG.applyInkCharacters=function (plants,spirits) {
    for(const [table,isSpirit] of [[plants,false],[spirits,true]]){
      for(const id of Object.keys(table)) table[id]=table[id].map((template,i)=>poster(template,id,i,isSpirit));
    }
  };
})(window.AtollGarden);
