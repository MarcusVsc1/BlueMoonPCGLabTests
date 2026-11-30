'use strict';
const {loadScripts}=require('./core/isolated-loader');
module.exports=function load(){return loadScripts(['tests/SeedGenerator.js','tests/fixtures.js','datastructures/Graph.js','DungeonGenerator.js','puzzleagents/auxagents/AuxAgent.js','utils/EnemyFactory.js','puzzleagents/auxagents/MazeAgent.js']).run;};
