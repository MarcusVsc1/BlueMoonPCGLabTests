'use strict';
/* Onde Lyra ainda pode estar, instante a instante, andando só em quatro direções na velocidade básica (135 px/s) pela colisão real da arena.
 * Limite inferior do que ela consegue: sem diagonais, sem Passos ligeiros, com folga na caixa. */
const S=require('../../model/AdventureBalthorArena'),G=require('../../model/AdventureBalthorAttacks'),A=S.arena,CELL=4.5,H=S.hall,W=Math.floor(H.w/CELL)+1,L=Math.floor(H.h/CELL)+1,at=i=>({x:H.x+i%W*CELL,y:H.y+Math.floor(i/W)*CELL});
const open=new Uint8Array(W*L).map((_,i)=>{const p=at(i);return S.free(A,p.x,p.y)?1:0;}),floor=[...open.keys()].filter(i=>open[i]);
const steps=i=>[i-1,i+1,i-W,i+W].filter(j=>open[j]&&(Math.abs(j-i)>1||Math.floor(i/W)===Math.floor(j/W))),near=floor.length?new Map(floor.map(i=>[i,steps(i)])):null;
/* De trás para frente: em cada instante, de quais lugares ainda há saída até o fim. danger(t): perigos como os da batalha. Uma passada vale para todas as partidas. */
function viable(time,danger,{box=14}={}){const dt=CELL/135,n=Math.ceil(time/dt),sets=Array(n+1);let after=Uint8Array.from(open);
 for(let k=n;k>=0;k--){const now=new Uint8Array(W*L),list=danger(k*dt);for(const i of floor){if(k<n&&!after[i]&&!near.get(i).some(j=>after[j]))continue;const p=at(i);if(!list.some(d=>G.meets(d,{...p,w:box,h:box})))now[i]=1;}sets[k]=now;after=now;}
 return {dt,sets,/* parada até `late` e só então andando */from:late=>floor.filter(i=>{const k=Math.round(late/dt);for(let q=0;q<=k;q++)if(!sets[q][i])return false;return true;})};}
/* Lugares a que se chega a partir de um conjunto, em t segundos sem perigo. */
const reach=(from,t)=>{let set=new Set(from),edge=[...set];for(let k=0;k<Math.floor(t/(CELL/135));k++){const next=[];for(const i of edge)for(const j of near.get(i))if(!set.has(j)){set.add(j);next.push(j);}edge=next;}return set;};
const cell=(x,y)=>Math.round((y-H.y)/CELL)*W+Math.round((x-H.x)/CELL);
module.exports={S,G,A,CELL,W,L,at,open,floor,cell,viable,reach};
