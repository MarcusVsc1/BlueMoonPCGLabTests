/* Shared optical rules, independent of the game runtime. */
(function(root){'use strict';
const LIMIT={age:15,reflections:64,steps:66};
const PORTS=[[1,0],[3,1],[2,3],[0,2]],OPP=[3,2,1,0];
function reflected(orientation,incoming){const ports=PORTS[orientation],from=OPP[incoming];if(!ports)return null;return ports[0]===from?ports[1]:ports[1]===from?ports[0]:null;}
const api={LIMIT,reflected};
if(typeof module==='object'&&module.exports)module.exports=api;else root.MirrorOptics=api;
})(globalThis);
