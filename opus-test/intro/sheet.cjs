const {createRequire}=require("module");const r=createRequire(process.argv[2]+"/package.json");const {loadImage,createCanvas}=r("@napi-rs/canvas");
(async()=>{const files=process.argv.slice(4);const ims=await Promise.all(files.map(f=>loadImage(f)));const sc=0.5,cols=2;const w=ims[0].width*sc,h=ims[0].height*sc;
const c=createCanvas(w*cols,h*Math.ceil(ims.length/cols));const g=c.getContext("2d");ims.forEach((im,i)=>g.drawImage(im,(i%cols)*w,Math.floor(i/cols)*h,w,h));require("fs").writeFileSync(process.argv[3],c.toBuffer("image/png"));})();
