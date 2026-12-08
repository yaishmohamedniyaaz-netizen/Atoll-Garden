// Adds a soft red glow to Santhi's eye glints so they read through the hair.
const {createRequire}=require("module");const r=createRequire(process.cwd()+"/tools/paint2rig/package.json");
const {loadImage,createCanvas}=r("@napi-rs/canvas");const fs=require("fs");
(async()=>{const p="art/paintings/santhi-mariyambu-6.png";const im=await loadImage(fs.readFileSync(p));
const c=createCanvas(im.width,im.height),g=c.getContext("2d");g.drawImage(im,0,0);
const mask=g.getImageData(0,0,c.width,c.height);
const glow=createCanvas(c.width,c.height),q=glow.getContext("2d");
for(const [x,y,s] of [[357.5,198,1],[377.5,203,0.85]]){
 let gr=q.createRadialGradient(x,y,0,x,y,9*s);gr.addColorStop(0,"rgba(255,60,40,0.75)");gr.addColorStop(0.35,"rgba(220,20,20,0.35)");gr.addColorStop(1,"rgba(160,0,0,0)");
 q.fillStyle=gr;q.fillRect(x-12,y-12,24,24);
 gr=q.createRadialGradient(x,y,0,x,y,2.2*s);gr.addColorStop(0,"rgba(255,235,200,0.95)");gr.addColorStop(1,"rgba(255,80,50,0)");
 q.fillStyle=gr;q.fillRect(x-4,y-4,8,8);}
g.globalCompositeOperation="screen";g.drawImage(glow,0,0);
const out=g.getImageData(0,0,c.width,c.height);for(let i=3;i<out.data.length;i+=4)out.data[i]=mask.data[i];g.putImageData(out,0,0);
fs.writeFileSync(p,c.toBuffer("image/png"));
const z=createCanvas(316,264),zg=z.getContext("2d");zg.imageSmoothingEnabled=false;zg.drawImage(c,330,166,79,66,0,0,316,264);fs.writeFileSync("opus-test/fix2/santhi-eyes-glow.png",z.toBuffer("image/png"));})();
