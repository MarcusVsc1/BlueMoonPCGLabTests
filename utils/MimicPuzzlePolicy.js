/* Shared native lottery ticket for the mimic puzzle family. No extra rewards. */
(function(root){'use strict';
 const settings=Object.freeze({chance:1,factor:.5,pathShare:.4,maxPathCandidates:4,maxAttemptsPerRoom:48});
 function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return (h^(h>>>16))>>>0;}
 const roll=s=>hash(s)/4294967296;
 function config(search=root.location?.search||''){
  const q=new URLSearchParams(search),lab=q.has('bmMagicLab')||q.has('bmProjectileLab'),legacy=q.has('bmMimicAux')||q.has('bmMimicPath'),natural=!lab&&!legacy&&q.get('bmMimicNatural')!=='0';
  return {natural,aux:!lab&&(natural||q.get('bmMimicAux')==='1'),path:!lab&&(natural||q.get('bmMimicPath')==='1')};
 }
 class Budget{
  constructor(seed,aux,ordered){this.seed=seed;this.aux=aux;this.tickets=[];const donors=[...new Set(ordered)].filter(r=>r.tag?.auxiliar==='MimicPuzzleAgent');this.donors=donors;
   for(const room of donors)this.tickets.push({donorId:room.roomId,requested:roll(`${seed}:mimic-mode:${room.roomId}`)<settings.pathShare,outcome:'corner'});
   this.cancelled=[...(aux?.reservations||[])].filter(id=>!donors.some(r=>r.roomId===id)).map(donorId=>({donorId,outcome:'cancelled-before-population'}));
  }
  report(){const aux=this.aux?.rooms||[],fallbacks=this.aux?.fallbacks||[];return {settings,tickets:this.tickets.map(t=>t.outcome==='path'?{...t}:{...t,outcome:aux.some(r=>r.roomId===t.donorId)?'aux':fallbacks.some(r=>r.roomId===t.donorId)?'refused':'pending',...(fallbacks.some(r=>r.roomId===t.donorId)?{replacement:fallbacks.find(r=>r.roomId===t.donorId).replacement}:{})}),cancelled:this.cancelled};}
 }
 const api=Object.freeze({settings,hash,roll,config,Budget});if(typeof module==='object'&&module.exports)module.exports=api;else root.MimicPuzzlePolicy=api;
})(globalThis);
