/* 4B: one native ticket, deterministic passage routing and shared bonus budget. */
(function(root){'use strict';
const settings=Object.freeze({chance:1,factor:.5,pathShare:.4,rewardChance:.25,maxBonusRewards:1,maxPathCandidates:4});
function hash(s){let h=2166136261;for(const c of String(s))h=Math.imul(h^c.charCodeAt(0),16777619);h^=h>>>16;h=Math.imul(h,0x7feb352d);h^=h>>>15;h=Math.imul(h,0x846ca68b);return (h^(h>>>16))>>>0;}
const roll=s=>hash(s)/4294967296;
function config(search=root.location?.search||''){const q=new URLSearchParams(search),lab=q.has('bmMagicLab')||q.has('bmProjectileLab'),legacy=['bmBarrierNatural','bmBarrierPath','bmBarrierCombat'].some(k=>q.has(k));return {natural:!lab&&!legacy,aux:!lab&&(!legacy||q.get('bmBarrierNatural')==='1'),path:!lab&&(!legacy||q.get('bmBarrierPath')==='1'),combat:!lab&&(!legacy||q.get('bmBarrierCombat')==='1'),reward:q.get('bmBarrierReward')};}
class Budget{
 constructor(manager,ordered,seed){this.seed=seed;this.reward=null;this.tickets=[];this.rewardAttempts=[];}
 propose(room){if(this.reward||config().reward==='off'||roll(`${this.seed}:barrier-reward:${room.roomId}`)>=settings.rewardChance)return null;const type=roll(`${this.seed}:barrier-reward-type:${room.roomId}`)<.5?'heart':'manaHeart';this.rewardAttempts.push({roomId:room.roomId,type});return {room,type};}
 commit(slot,room){if(!slot||this.reward||slot.room!==room||!['heart','manaHeart'].includes(slot.type))throw Error('Invalid barrier bonus');this.reward={roomId:room.roomId,type:slot.type};}
 report(){return {settings,reward:this.reward,rewardAttempts:this.rewardAttempts,tickets:this.tickets};}
}
const api={settings,hash,roll,config,Budget};if(typeof module==='object'&&module.exports)module.exports=api;else root.BarrierPuzzlePolicy=api;
})(globalThis);
