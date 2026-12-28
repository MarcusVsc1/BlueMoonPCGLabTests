'use strict';
// Moldura das mensagens: o trecho repetido de cada lado é madeira lisa, sem ornamento, contorno ou emenda (hud.png real).
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib');
const W=require('../../utils/MessageWindow'),T=require('../../utils/UIThemes');
const b=fs.readFileSync(path.resolve(__dirname,'../../assets/hud.png')),width=b.readUInt32BE(16),height=b.readUInt32BE(20),data=[];
assert.deepEqual([b[24],b[25],b[28]],[8,6,0],'PNG RGBA de 8 bits, sem entrelaçamento');
for(let i=8;i<b.length;){const n=b.readUInt32BE(i);if(b.toString('latin1',i+4,i+8)==='IDAT')data.push(b.subarray(i+8,i+8+n));i+=12+n;}
const raw=zlib.inflateSync(Buffer.concat(data)),row=width*4,px=Buffer.alloc(row*height);
for(let y=0;y<height;y++)for(let x=0,t=raw[y*(row+1)];x<row;x++){const a=x>3?px[y*row+x-4]:0,u=y?px[(y-1)*row+x]:0,c=x>3&&y?px[(y-1)*row+x-4]:0,p=a+u-c,pa=Math.abs(p-a),pu=Math.abs(p-u),pc=Math.abs(p-c);
 px[y*row+x]=raw[y*(row+1)+1+x]+[0,a,u,a+u>>1,pa<=pu&&pa<=pc?a:pu<=pc?u:c][t];}
const f=T.frames[W.STYLE.frame],E=W.EDGE,at=(x,y)=>[...px.subarray(((f.y+y)*width+f.x+x)*4,((f.y+y)*width+f.x+x)*4+4)];
// along = posição no lado; depth = distância da borda externa.
const pixel={top:(i,d)=>at(i,d),bottom:(i,d)=>at(i,95-d),left:(i,d)=>at(d,i),right:(i,d)=>at(95-d,i)};
const flaws=(side,from,to)=>{let n=0;for(let d=0;d<E;d++){const line=[];for(let i=from;i<to;i++)line.push(pixel[side](i,d));
 const solid=line.filter(p=>p[3]>127);if(solid.length&&solid.length<line.length)n++;
 const light=solid.map(p=>p[0]+p[1]+p[2]),mean=light.reduce((a,v)=>a+v,0)/light.length;if(light.some(v=>Math.abs(v-mean)>150))n++;}return n;};
for(const [side,s] of Object.entries(W.SIDES)){assert.equal(flaws(side,s.from,s.to),0,side);assert(s.to-s.from>=16,side+' longo o bastante');}
// O recorte antigo (44–52) apanhava o ornamento ou a emenda.
assert(['bottom','left','right'].some(side=>flaws(side,43,53)>0));
console.log('OK message-frame');
