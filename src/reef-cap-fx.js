/* A single timed gag per pop. Damage and removal happen in game.js. */
(function (AG) {
  "use strict";
  const {smooth, clamp}=AG.Motion;
  const tau=Math.PI*2;
  function ellipse(c,x,y,w,h,color) {
    c.beginPath();
    c.ellipse(x,y,w,h,0,0,tau);
    c.fillStyle=color;
    c.fill();
  }
  function burst(c,r,color) {
    c.beginPath();
    for(let i=0;i<24;i++){
      const a=i*tau/24, d=r*(i%2 ? 0.54 : 1+0.12*Math.sin(i*7));
      c.lineTo(Math.cos(a)*d, Math.sin(a)*d);
    }
    c.closePath();
    c.fillStyle=color;
    c.fill();
  }
  function draw(c,t,dir,quiet){
    const spread=quiet?0.65:smooth(t/0.33);
    c.save();
    c.globalAlpha*=1-smooth((t-0.46)/0.57);
    ellipse(c,0,0,17,4,"#79352366");
    c.beginPath();
    c.ellipse(0,0,11+spread*32,3+spread*10,0,0,tau);
    c.lineWidth=2.6*(1-clamp(t/0.5));
    c.strokeStyle="#ffed9b";
    if(t<0.5)c.stroke();
    // Sand curls fan out beneath the orange and cream impact.
    for(let i=-3;i<=3;i++){
      const u=clamp(t/(0.49+0.06*Math.abs(i)));
      const x=i*(2+spread*8), y=-3-(quiet?0:Math.sin(u*Math.PI)*(17-4*Math.abs(i)));
      const r=(6+6*spread)*(1-smooth((u-0.42)/0.58));
      ellipse(c,x,y,r,r*0.79,"#ae5826");
      ellipse(c,x,y-1,r*0.92,r*0.72,"#ffc064");
      ellipse(c,x-r*0.18,y-r*0.36,r*0.65,r*0.32,"#ffe398");
    }
    c.restore();
    if(t<0.34){
      c.save();
      c.translate(0,-13);
      c.globalAlpha*=(quiet?0.45:1)*(1-smooth((t-0.13)/0.21));
      const r=quiet?19:17+19*smooth(t/0.13);
      burst(c,r,"#9a3517");burst(c,r*0.92,"#ff6415");burst(c,r*0.72,"#ffcc29");burst(c,r*0.49,"#fffad1");
      c.restore();
    }
    if(quiet)return;
    // Ballistic arc, a short second bounce and one last blink in the sand.
    const u=clamp(t/0.64), v=clamp((t-0.64)/0.24);
    const x=dir*(15*u+5*v), h=24*(1-u)+160*u*(1-u)+38*v*(1-v);
    c.save();
    c.globalAlpha*=1-smooth((t-0.98)/0.24);
    ellipse(c,x,2,7/(1+h/45),1.7,"#63241077");
    c.translate(x,-4-h);
    c.rotate(dir*(tau*u+0.48*v));
    ellipse(c,0,0,8,5.6,"#42182a");
    ellipse(c,0,-0.5,6.5,4.1,"#e43c1b");
    ellipse(c,-1,-1,4.6,2.8,t>0.77&&t<0.93?"#fff795":"#ff9530");
    ellipse(c,-2,-2,2,1,"#fff2bc");
    c.restore();
  }
  AG.ReefCapFX={
    tick(s,dt){
      for(let i=s.capPops.length-1;i>=0;i--)if((s.capPops[i].age+=dt)>=1.22)s.capPops.splice(i,1);
    },
    queue(list,c,s,project,ref,quiet){
      for(const f of s.capPops)list.push({wz:f.z+0.09,prio:6,draw(){
        const p=project(f.x,0,f.z), k=p.scale/ref;
        c.save();c.translate(p.x,p.y);c.scale(k,k);
        draw(c,f.age,f.x>6?-1:1,quiet);
        c.restore();
      }});
    }
  };
})(window.AtollGarden);
