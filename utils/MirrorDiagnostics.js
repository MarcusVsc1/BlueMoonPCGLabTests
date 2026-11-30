/* Optional inspection and teleport UI. No production dependency. */
(function(root){'use strict';
const api=root.MirrorAgentModule;
const debug={report(){const current=api.current();if(!current)return null;return {...current.report(),...(current.natural?{settings:api.settings,tickets:current.tickets,weightAfterDraw:current.weightAfterDraw}:{})};},status:(id)=>root.MirrorPuzzleRuntime.status(cena1,id),go(id){const current=api.current(),e=(id===undefined?current?.mounted:current?.rooms.find(r=>r.roomId===id))?.entry,s=cena1;if(!e||s.stageIndex!==0||s.map!==current.map||s.pc.vidas<=0||s.paused||s.theEnd>0||CombatArena.active(s))return false;s.pc.x=(e.x+.5)*32;s.pc.y=(e.y+.5)*32;s.pc.vx=s.pc.vy=0;CollisionSystem.sync(s.pc,s.map);return true;}};
if(api.mode()!=='disabled'){root.MirrorDiagnostics=debug;root.BMMirrorTest4B=debug;}
})(globalThis);
