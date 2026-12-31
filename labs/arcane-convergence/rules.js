/* Laboratory of the Convergência arcana — rules only: clock of the salvos, fan of three shots, mana of a kill. No scene, drawing or sound.
 * APPROVED: what the user had decided before this laboratory. Everything else is an experiment. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.BMConvergenceRules=api;})(globalThis,function(){'use strict';
const EPS=1e-9;
const APPROVED=Object.freeze({duration:10,angle:20,center:1,side:1,refund:'aprovada'});
/* 15K.7.4E.1C — time between salvos = effective recharge of the common magic (equipment, global limit) × (1 − cut). `cut` belongs to the Ultimate alone.
 * stages: [until, seconds]; ramp: [first, last, seconds that it takes]. Their times are for the recharge without equipment and follow it in the same proportion. */
const CONVENTIONAL=2.5,cut=v=>Object.freeze({cut:v}),stages=(...l)=>Object.freeze({stages:Object.freeze(l)});
const RATES=Object.freeze({A:cut(.5),B:cut(.6),C:cut(.68),D:cut(.75),E:cut(.8),F:cut(.84),G:cut(.85),H:cut(.86),I:cut(.88),J:cut(.9),K:cut(.92),
 PA:stages([2,.65],[5,.5],[8,.4],[Infinity,.25]),PB:Object.freeze({ramp:Object.freeze([.65,.25,10])}),PC:stages([8,.5],[Infinity,.2]),PD:stages([3,.5],[7,.375],[Infinity,.25])});
/* Interval at instant t. pace: effective recharge ÷ recharge without equipment. */
const at=(p,t,pace=1)=>pace*(p.stages?p.stages.find(s=>t<s[0]-EPS)[1]:p.ramp?p.ramp[0]+(p.ramp[1]-p.ramp[0])*Math.min(1,t/p.ramp[2]):CONVENTIONAL*(1-p.cut));
/* When the salvo after `t` is due: the share already waited is kept across a change of pace, whatever the frame rate, because it is solved and not summed. */
function after(p,t,pace=1){if(p.stages){let left=1;for(;;){const s=p.stages.find(s=>t<s[0]-EPS),every=s[1]*pace,room=(s[0]-t)/every;if(room>=left)return t+left*every;left-=room;t=s[0];}}
 if(p.ramp){const [a,z,T]=p.ramp,b=(z-a)/T;if(t>=T)return t+z*pace;const next=((a+b*t)*Math.exp(b*pace)-a)/b;if(next<=T)return next;return T+(1-Math.log((a+b*T)/(a+b*t))/(b*pace))*z*pace;}
 return t+at(p,t,pace);}
/* Instants of every salvo of one Ultimate, in theory. */
function schedule(p,duration,pace=1){const out=[];for(let t=0;t<duration-1e-7;t=after(p,t,pace))out.push(t);return out;}
/* Percent of maximum mana, or a fixed amount, by kind of enemy. A boss and whoever gives no reward never return mana. */
const REFUNDS=Object.freeze({aprovada:{name:'Aprovada: comum 10%, elite 20%',enemy:.1,elite:.2},nenhuma:{name:'Sem recuperação'},A:{name:'A · 5% por abate',enemy:.05,elite:.05},B:{name:'B · 10% por abate',enemy:.1,elite:.1},C:{name:'C · 15% por abate',enemy:.15,elite:.15},D:{name:'D · 20% por abate',enemy:.2,elite:.2},E:{name:'E · 5 pontos por abate',fixed:5},F:{name:'F · 10 pontos por abate',fixed:10}});
const refund=(id,kind,max)=>{const r=REFUNDS[id];if(!r||kind!=='enemy'&&kind!=='elite')return 0;return r.fixed??Math.ceil(Number((max*(r[kind]??0)).toFixed(9)));};
/* What the equipment does to the time between salvos. reduction: 0 to 1, already with the global limit. */
const GEAR=Object.freeze({fixa:{name:'A · Fixa',share:0},variavel:{name:'B · Afetada pela redução',share:1},parcial:{name:'C · Afetada pela metade',share:.5}});
const interval=(base,reduction,gear)=>base*(1-Math.max(0,Math.min(1,reduction))*GEAR[gear].share);
/* The first salvo is due at zero. A salvo that could not leave waits for the end of the obstacle and counts again from there: never two at once. */
const clock=()=>({t:0,next:0,count:0,late:false});
function due(c,{interval,next=t=>t+interval,blocked=false}){if(c.t<c.next-1e-7)return false;if(blocked){c.late=true;return false;}c.next=next(c.late?c.t:c.next);c.late=false;c.count++;return true;}
const count=(duration,interval)=>Math.ceil((duration-EPS)/interval);
/* Centre, left and right of the direction, as unit vectors of the screen. */
function fan({x,y},degrees){return [0,-1,1].map(s=>{const a=s*degrees*Math.PI/180;return {side:s,x:x*Math.cos(a)-y*Math.sin(a),y:x*Math.sin(a)+y*Math.cos(a)};});}
/* Largest distance between centres at which a side shot still touches a body of w × h straight ahead. */
const reach=(degrees,half,box=6)=>(half+box)/Math.tan(degrees*Math.PI/180);
return Object.freeze({APPROVED,CONVENTIONAL,RATES,at,after,schedule,REFUNDS,GEAR,refund,interval,clock,due,count,fan,reach});});
