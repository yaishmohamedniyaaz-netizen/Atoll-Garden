const fs=require('fs');
module.exports=function edit(file,pairs){let s=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
for(const [a,b] of pairs){ if(!s.includes(a)) throw new Error('missing in '+file+': '+a.slice(0,60)); s=s.replace(a,()=>b);}
fs.writeFileSync(file,s.replace(/\n/g,'\r\n'));};
