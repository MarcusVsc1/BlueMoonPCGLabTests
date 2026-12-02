/* Blue Moon 2C — lower bounds over cardinal solutions; contact policy explicit per metric. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./MimicSolver'));else root.BMMimicDifficulty=factory(root.BMMimicSolver);})(globalThis,function(S){
'use strict';
const profiles=Object.freeze([null,{moves:4,turns:1,episodes:1,each:0,alternations:0,detours:0},{moves:7,turns:2,episodes:2,each:0,alternations:0,detours:0},{moves:11,turns:4,episodes:3,each:1,alternations:0,detours:1},{moves:16,turns:6,episodes:4,each:1,alternations:2,detours:1}].map(p=>p&&Object.freeze(p)));
// 0 = both move, 1 = Lyra moves alone, 2 = mimic moves alone. Both blocked is ignored.
function role(l,m,nl,nm){return l===nl?(m===nm?-1:2):(m===nm?1:0);}
function metrics(actions){let turns=0,episodes=0,lyra=0,mimic=0,alternations=0,prevDir=-1,prevEpisode=0,lastRole=0;const eq=(a,b)=>a[0]===b[0]&&a[1]===b[1];for(const a of actions){const d=S.dirs.findIndex(v=>eq(v,a.input)),r=role(0,0,eq(a.from.player,a.to.player)?0:1,eq(a.from.mimic,a.to.mimic)?0:1);if(r<0)continue;if(prevDir>=0&&d!==prevDir)turns++;prevDir=d;const ep=r?1+(r-1)*4+d:0;if(ep&&ep!==prevEpisode){episodes++;if(r===1)lyra++;else mimic++;if(lastRole&&lastRole!==r)alternations++;lastRole=r;}prevEpisode=ep;}return {moves:actions.length,turns,episodes,lyra,mimic,alternations};}
// 0-1 BFS with a small history automaton; default relaxes contact to detect simpler routes.
// For non-simultaneous role/alternation requirements, use the no-contact model.
// A bounded query returns a certified lower bound, not an exact minimum above the limit.
function lowerBound(a,metric,threshold,{avoidContact=false}={}){if(!Number.isInteger(threshold)||threshold<0)throw Error('limite inválido');if(!threshold)return {atLeast:0,exact:false,states:0};
 const {n,next,transform,targets,kind}=a,K=targets.length, H=metric==='turns'?5:metric==='alternations'?3: ['episodes','lyra','mimic'].includes(metric)?9:1;
 const size=(K+1)*n*n*H,dist=new Int16Array(size);dist.fill(32767);const start=((a.t*n+a.m)*H);dist[start]=0;
 // Fixed-capacity circular deque grows when necessary. Duplicate relaxations are safe.
 let q=new Int32Array(1024),head=0,len=0;const push=(id,front)=>{if(len===q.length){const b=new Int32Array(q.length*2);for(let i=0;i<len;i++)b[i]=q[(head+i)%q.length];q=b;head=0;}if(front){head=(head+q.length-1)%q.length;q[head]=id;}else q[(head+len)%q.length]=id;len++;};push(start,false);
 let states=0;const md=(i,j)=>Math.abs(i%a.room.w-j%a.room.w)+Math.abs(Math.floor(i/a.room.w)-Math.floor(j/a.room.w));
 while(len){const id=q[head];head=(head+1)%q.length;len--;const cost=dist[id];if(cost>=threshold)continue;states++;const h=id%H,base=Math.floor(id/H),m=base%n,l=Math.floor(base/n)%n,k=Math.floor(base/(n*n));if(k===K)return {atLeast:cost,exact:true,states};
 for(let d=0;d<4;d++){const nl=next[l][d],nm=next[m][transform[d]],r=role(l,m,nl,nm);if(r<0||avoidContact&&(nl===nm||nl===m&&nm===l))continue;let nk=k;if(nm===targets[k]&&(kind!=='simultaneous'||nl===a.p))nk++;
 let nh=0,inc=0;if(metric==='moves')inc=1;else if(metric==='turns'){nh=d+1;inc=Number(h!==0&&h!==nh);}else if(metric==='alternations'){nh=r||h;inc=Number(r!==0&&h!==0&&h!==r);}else if(metric==='detours'){inc=Number(md(nm,targets[k])>md(m,targets[k])||(kind==='simultaneous'&&md(nl,a.p)>md(l,a.p)));}else{nh=r?1+(r-1)*4+d:0;inc=Number(nh!==0&&nh!==h&&(metric==='episodes'||metric==='lyra'&&r===1||metric==='mimic'&&r===2));}
 const c=cost+inc;if(c>=threshold)continue;const to=(((nk*n+nl)*n+nm)*H+nh);if(c<dist[to]){dist[to]=c;push(to,!inc);}}
 }
 return {atLeast:threshold,exact:false,states};}
function certify(layout,level,logical){const p=profiles[level];if(!p)throw Error('Nível inválido');const a=S.normalize(layout),w=logical?metrics(logical.actions):null,requirements={moves:p.moves,turns:p.turns,episodes:p.episodes,lyra:p.each,mimic:p.each,alternations:p.alternations,detours:p.detours},bounds={};
 for(const [metric,min] of Object.entries(requirements)){if(!min)continue;if(w&&metric in w&&w[metric]<min)return {passed:false,reason:metric,witness:w,bounds};const safe=a.kind!=='simultaneous'&&['lyra','mimic','alternations'].includes(metric);const b={...lowerBound(a,metric,min,{avoidContact:safe}),avoidContact:safe};bounds[metric]=b;if(b.atLeast<min)return {passed:false,reason:metric,witness:w,bounds};}
 return {passed:true,level,requirements,bounds,witness:w,model:'cardinal-tile; role/alternation for non-simultaneous exclude contact'};}
return Object.freeze({profiles,metrics,lowerBound,certify,role});});
