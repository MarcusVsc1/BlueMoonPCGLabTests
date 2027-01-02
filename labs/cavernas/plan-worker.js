/* Laboratory of the caverns — the Worker of the planner with the adapter around it. The options come in its address; the script of the game is loaded whole. */
'use strict';
{const native=self.importScripts.bind(self),model=new URL('../../model/',self.location.href);self.importScripts=(...urls)=>native(...urls.map(u=>new URL(u,model).href));
 importScripts('../labs/cavernas/plan.js?v=5');BMCavernasPlan.install();importScripts('AdventurePlanningWorker.js?bmRecovery=1',...BMCavernasPlan.scripts.map(s=>'../'+s+'?v=4'));
 BMCavernasPlan.configure(JSON.parse(new URLSearchParams(self.location.search).get('opcoes')));}
