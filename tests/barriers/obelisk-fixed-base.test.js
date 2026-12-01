'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),zlib=require('node:zlib'),crypto=require('node:crypto');
// Decode the RGBA8 non-interlaced atlas with no external dependencies.
const png=fs.readFileSync(path.join(__dirname,'../../assets/barrier-obelisks.png'));
assert.equal(png.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
const w=png.readUInt32BE(16),h=png.readUInt32BE(20);assert.deepEqual([w,h,png[24],png[25],png[28]],[256,224,8,6,0]);
const chunks=[];for(let i=8;i<png.length;){const n=png.readUInt32BE(i),type=png.toString('ascii',i+4,i+8);if(type==='IDAT')chunks.push(png.subarray(i+8,i+8+n));i+=n+12;}
const raw=zlib.inflateSync(Buffer.concat(chunks)),stride=w*4,pixels=Buffer.alloc(stride*h);assert.equal(raw.length,(stride+1)*h);
function paeth(a,b,c){const p=a+b-c,pa=Math.abs(p-a),pb=Math.abs(p-b),pc=Math.abs(p-c);return pa<=pb&&pa<=pc?a:pb<=pc?b:c;}
for(let y=0;y<h;y++){const t=raw[y*(stride+1)];assert(t<=4);for(let x=0;x<stride;x++){const i=y*stride+x,a=x>=4?pixels[i-4]:0,b=y?pixels[i-stride]:0,c=y&&x>=4?pixels[i-stride-4]:0;pixels[i]=(raw[y*(stride+1)+1+x]+[0,a,b,Math.floor((a+b)/2),paeth(a,b,c)][t])&255;}}
const px=(g,f,x,y)=>pixels.subarray(((g*32+y)*w+f*32+x)*4,((g*32+y)*w+f*32+x)*4+4);
let fixedPixels=0;const groups=[];
for(let g=0;g<3;g++){
 const bounds=[],tops=[];
 for(let f=0;f<8;f++){
  let l=32,r=-1,t=32,b=-1;
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
   const p=px(g,f,x,y);if(p[3]){l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);}
   // Front lip and side edges are identical in every frame, including alpha.
   if(y>=27||(y>=16&&(x<5||x>=27))){assert(p.equals(px(g,0,x,y)),`base changed: ${g}/${f}/${x}/${y}`);fixedPixels++;}
  }
  bounds.push([l,r,b]);tops.push(t);
 }
 assert(bounds.every(b=>JSON.stringify(b)===JSON.stringify(bounds[0])));assert(tops[0]>tops[7]);assert(tops.every((t,i)=>i===0||t<=tops[i-1]));
 groups.push({group:g,baseBounds:bounds[0],topByFrame:tops});
}
// 4B.3: the entire barrier and completion rows remain byte-identical to 4B.2.
const expected={0: "992ff622377fb285bd12bd40a76531088afa300cac2e5e47562153aa1e63c0fb", 32: "fb97be46d34ca2ea5dcbd632a14b3588370e973ea6319a9927807530ee33854d", 64: "2c2fcf55a5b2ae35ec8c0fc883bba1f24fba616feb0a4947e095949592874eae", 96: "ecbc56969b5e8192e8c3979795c01873f4713b332cc9ad4c00c831d8eb431231", 128: "3d4e6fb50478c05dc5cd17f02dc8c84d59e8ec223b51734108ff64cdbdf012b5", 160: "2ef69887ae86c6e1fc9f268b4f5bb635513e0c34e6b52cb36c6c37fab12fbdbb", 192: "960a105e6c618209a18f29ec3947f44e37670606f96a541fcaeb734e090c4fe9"};
for(const [y,hash] of Object.entries(expected))assert.equal(crypto.createHash('sha256').update(pixels.subarray(+y*stride,(+y+32)*stride)).digest('hex'),hash);
const sw=(i,row,x,y)=>pixels.subarray(((row*32+y)*w+i*32+x)*4,((row*32+y)*w+i*32+x)*4+4);
let silhouetteChecks=0;const switches=[];
for(let i=0;i<7;i++){
 let count=0,colors=[0,0,0];for(let y=0;y<32;y++)for(let x=0;x<32;x++){
 const p=sw(i,3,x,y),d=sw(i,4,x,y),f=sw(i,6,x,y);assert.equal(p[3],d[3]);assert.equal(p[3],f[3]);silhouetteChecks+=2;
 if(!p[3])continue;count++;assert(x>=2&&x<30&&y>=5&&y<28);
 if(x>=5&&x<=26&&y>=12&&y<=22){const [r,g,b]=p;if(r>140&&r>g+55&&r>b+35)colors[0]++;if(b>140&&b>r+35&&b>g+15)colors[1]++;if(g>140&&g>r+25&&g>b+35)colors[2]++;}
 }
 assert(count>300);for(let g=0;g<3;g++)assert.equal(colors[g]>=3,Boolean((i+1)&(1<<g)),`mask ${i+1} group ${g}: ${colors[g]}`);
 switches.push({mask:i+1,opaquePixels:count,runePixels:colors});
}
console.log(JSON.stringify({passed:true,groups,frames:24,fixedPixelComparisons:fixedPixels,unchangedBarrierRows:4,switches,silhouetteChecks},null,2));
