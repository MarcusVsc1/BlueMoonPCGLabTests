/* Pure damage policy; actual defense and invulnerability remain owned by combat runtime. */
(function(root,f){const a=f();if(typeof module==='object'&&module.exports)module.exports=a;else root.BMAdventureSpikeDamage=a;})(globalThis,function(){'use strict';
function raw(level,difficulty){if(!Number.isInteger(level)||level<1||level>4||!Number.isInteger(difficulty)||difficulty<1||difficulty>5)throw Error('Nivel ou dificuldade invalidos');return Math.round((15+3*(level-1))*(1+.08*(difficulty-1)));}return Object.freeze({raw});});
