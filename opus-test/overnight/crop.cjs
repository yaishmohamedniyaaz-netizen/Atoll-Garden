// node crop.cjs in.png out.png x y w h scale
const path=require("path"),fs=require("fs");
const root=path.resolve(__dirname,"../..");
const {createCanvas,loadImage}=require(path.resolve(root,"../AG-pipeline/tools/paint2rig/node_modules/@napi-rs/canvas"));
(async()=>{const [i,o,x,y,w,h,s]=process.argv.slice(2);const im=await loadImage(path.resolve(i));const S=+s||2;const c=createCanvas(w*S,h*S);const g=c.getContext("2d");g.imageSmoothingEnabled=false;g.drawImage(im,+x,+y,+w,+h,0,0,w*S,h*S);fs.writeFileSync(path.resolve(o),c.toBuffer("image/png"));})();
