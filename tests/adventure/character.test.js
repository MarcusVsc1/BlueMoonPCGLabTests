'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const model=require('../../model/AdventureAttributePreview'),menu=require('../../utils/AdventureCharacterMenu');
const rootDefault=path.resolve(__dirname,'../..');
function unit(root=rootDefault){
    require('./attribute-feedback.test').unit();
    const calls=[],stack=[];
    const ctx={globalAlpha:.45,shadowBlur:8,imageSmoothingEnabled:false,save(){stack.push({...this});},restore(){Object.assign(this,stack.pop());},setTransform(...a){calls.push(['transform',...a]);},translate(){},scale(){},fillRect(){},strokeRect(){},fillText(...a){calls.push(['text',...a,this.fillStyle]);},measureText:t=>({width:String(t).length*7}),drawImage(...a){calls.push(['image',...a]);}};
    const lyra={complete:true,naturalWidth:476,naturalHeight:640},sword={complete:true,naturalWidth:133,naturalHeight:640};
    const scene={_bmMode:'adventure',stageIndex:4,_bmAdventure:{stageIndex:4,attributePointsDemo:true},w:860,h:640,ctx,assets:{img:key=>({[menu.assets.lyra]:lyra,[menu.assets.sword]:sword})[key]},pc:{vidas:7,mana:5},inventory:{consumables:{size:0}}};
    let m=menu.open(scene);assert.equal(m.tab,0);assert.equal(m.row,0);assert.equal(m.initialValues.hp,105);
    const get=id=>model.snapshot(scene).attributes.find(a=>a.id===id).value;
    assert.equal(model.snapshot(scene).points,3);assert.equal(get('hp'),105);
    assert.equal(menu.action(scene,m,'confirm'),'decision');assert.equal(get('hp'),110);
    assert.equal(menu.action(scene,m,'down'),'cursor');assert.equal(menu.action(scene,m,'confirm'),'decision');assert.equal(get('physicalAttack'),30);
    assert.equal(menu.action(scene,m,'confirm'),'decision');assert.equal(get('physicalAttack'),31);assert.equal(model.snapshot(scene).points,0);assert.equal(menu.action(scene,m,'confirm'),null);
    assert(!model.allocate(scene,'movementSpeed'));assert(!model.allocate(scene,'unknown'));
    const render=()=>{calls.length=0;assert(menu.draw(scene,m));assert.equal(stack.length,0);assert.equal(ctx.globalAlpha,.45);assert.equal(ctx.shadowBlur,8);assert.equal(ctx.imageSmoothingEnabled,false);for(const image of [lyra,sword]){const a=calls.find(a=>a[0]==='image'&&a[1]===image);assert(a);assert(Math.abs(a[4]/a[5]-image.naturalWidth/image.naturalHeight)<1e-8);assert(a[2]>=0&&a[3]>=0&&a[2]+a[4]<=860&&a[3]+a[5]<=640);}};
    const text=s=>calls.some(a=>a[0]==='text'&&a[1]===s);
    render();assert(text('Pontos disponíveis'));assert(text('110'));assert(text('31'));
    assert(text('Defesa'));assert(text('Velocidade'));assert(text('Destreza'));
    menu.action(scene,m,'down');menu.action(scene,m,'down');render();assert(text('Redução do dano recebido.'));
    assert.equal(model.definitions.find(d=>d.id==='physicalDefense').base,5);
    assert.equal(model.definitions.find(d=>d.id==='movementSpeed').base,100);
    assert.equal(model.definitions.find(d=>d.id==='attackSpeed').base,100);
    const colorOf=s=>calls.find(a=>a[0]==='text'&&a[1]===s)?.at(-1);
    assert.equal(colorOf('110'),'#95cba7');assert.equal(colorOf('31'),'#95cba7');
    // Switching tabs is not leaving the character menu.
    menu.action(scene,m,'next');menu.action(scene,m,'previous');render();assert.equal(colorOf('110'),'#95cba7');
    const beforeClose=model.snapshot(scene);assert.equal(menu.action(scene,m,'back'),'close');
    m=menu.open(scene);render();assert.deepEqual(model.snapshot(scene),beforeClose);
    assert.equal(colorOf('110'),'#e8e3dd');assert.equal(colorOf('31'),'#e8e3dd');
    // Reset is neutral; subsequent increases compare to the post-reset totals.
    menu.action(scene,m,'up');assert.equal(menu.action(scene,m,'confirm'),'decision');render();assert.equal(colorOf('105'),'#e8e3dd');
    assert.equal(model.snapshot(scene).points,3);
    assert.equal(menu.action(scene,m,'down'),'cursor');assert.equal(menu.action(scene,m,'confirm'),'decision');render();assert.equal(colorOf('110'),'#95cba7');
    menu.action(scene,m,'down');menu.action(scene,m,'confirm');menu.action(scene,m,'confirm');
    assert.equal(menu.action(scene,m,'start'),'close');m=menu.open(scene);render();assert.equal(colorOf('110'),'#e8e3dd');assert.equal(colorOf('31'),'#e8e3dd');
    assert.equal(menu.action(scene,m,'next'),'cursor');render();assert(text('Espada • Comum'));assert(text('Bracelete'));assert(text('Slot vazio'));assert(!text('Pontos disponíveis'));assert.equal(menu.action(scene,m,'confirm'),null);
    assert.equal(menu.action(scene,m,'right'),'cursor');render();assert(text('Nenhuma habilidade adquirida'));
    assert.equal(menu.action(scene,m,'next'),'cursor');assert.equal(m.tab,3);assert.equal(menu.tabs[3],'Itens');
    assert.equal(menu.action(scene,m,'next'),'cursor');assert.equal(m.tab,0);assert.equal(m.row,0);
    assert.equal(menu.action(scene,m,'up'),'cursor');assert.equal(m.row,4);assert.equal(menu.action(scene,m,'confirm'),'decision');assert.equal(model.snapshot(scene).points,3);assert.equal(get('hp'),105);assert.equal(get('physicalAttack'),29);
    assert.equal(menu.action(scene,m,'back'),'close');assert.equal(menu.action(scene,m,'start'),'close');
    assert.deepEqual(scene.pc,{vidas:7,mana:5});assert.equal(scene.inventory.consumables.size,0);
    model.allocate(scene,'hp');assert.equal(model.snapshot(scene).points,2);assert.equal(model.snapshot({...scene,_bmAdventure:{stageIndex:4,attributePointsDemo:true}}).points,3);assert.equal(model.snapshot(scene).points,2);
    scene._bmMode='traditional';assert.equal(menu.open(scene),null);assert.equal(model.snapshot(scene),null);assert(!model.allocate(scene,'hp'));assert(!menu.draw(scene,m));
    for(const name of ['lyra_adventure_full.png','lyra_adventure_sword.png']){const png=fs.readFileSync(path.join(root,'assets',name));assert.equal(png.subarray(1,4).toString(),'PNG');assert.equal(png[25],6);assert(png.readUInt32BE(20)<=640);}
    // Execute the actual pause dispatcher with isolated menu dependencies, not a duplicate implementation.
    const source=fs.readFileSync(path.join(root,'GameOver.js'),'utf8');
    const slice=(a,b)=>{const i=source.indexOf(a),j=source.indexOf(b,i+1);assert(i>=0&&j>i,'Pause source not found');return source.slice(i,j);};
    const sandbox=vm.createContext({BMAdventureCharacterMenu:{open:()=>({tab:0,row:0})},playCursor(){},playDecision(){},openSettings(p){p.screen='settings';},resumePause(){sandbox.resumed=true;},focusLost:false});
    vm.runInContext(slice('const pauseOptions=','// BM_CONTROLS_V1 / BM_CONTROLS_V2')+slice('function pauseAction(name)','function drawPause(scene,p)'),sandbox);
    for(const adventure of [true,false]){
        const labels=adventure?['Continuar','Personagem','Configurações','Controles','Reiniciar sala experimental','Voltar à seleção de modos']:['Continuar','Controles','Reiniciar esta run','Abandonar run','Configurações'];
        const ids=adventure?['continue','character','settings','controls','restart','leave']:['continue','controls','restart','leave','settings'];
        sandbox.owner={adventure,choice:0};assert.deepEqual(Array.from(vm.runInContext('pauseItems(owner)',sandbox)),labels);
        for(const [index,id] of ids.entries()){
            sandbox.pausedMenu={adventure,choice:index,screen:'main',armed:true,scene:{}};sandbox.resumed=false;
            vm.runInContext('pauseAction("confirm")',sandbox);const p=sandbox.pausedMenu;
            if(id==='continue'){assert(sandbox.resumed);continue;}
            if(id==='restart'||id==='leave'){
                assert.equal(p.screen,'confirm');assert.equal(p.choice,0);
                vm.runInContext('pauseAction("confirm")',sandbox);assert.equal(p.screen,'main');assert.equal(p.choice,index);
                vm.runInContext('pauseAction("confirm");pauseAction("down");pauseAction("confirm")',sandbox);
                assert.equal(p.exit.retry,id==='restart');
            }else{assert.equal(p.screen,id);if(id==='controls'){vm.runInContext('pauseAction("confirm")',sandbox);assert.equal(p.choice,index);}}
        }
    }
    return {tabs:4,attributes:8,allocation:true,reset:true,runIsolation:true,contextRestored:true,transparentPngs:2,pauseDispatch:true};
}
function test(root=rootDefault){
    const result=unit(root),{createLoader}=require('../core/game-loader');
    const c=createLoader(root)(2026,12,true,"bmAdventureRoom=empty&bmAdventurePoints=demo&bmAdventureIntro=0");
    const native=vm.runInContext(`(()=>{
        const seen=[],images=[],paint=[];const origText=ctx.fillText,origImage=ctx.drawImage;
        ctx.fillText=(s,...a)=>{seen.push(String(s));paint.push([String(s),ctx.fillStyle]);};ctx.drawImage=(im,...a)=>images.push(im?.src);
        const pad={index:0,id:'Test Standard Controller',mapping:'standard',connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false,value:0}))};
        navigator.getGamepads=()=>[pad];
        function tick(n=1){for(let i=0;i<n;i++)BMGameOver.tick(cena1,.1);}
        function press(i,n=1){pad.buttons[i]={pressed:true,value:1};tick(n);pad.buttons[i]={pressed:false,value:0};tick();}
        function capture(){seen.length=0;images.length=0;paint.length=0;tick();return {text:seen.slice(),images:images.slice(),paint:paint.slice()};}
        try{
            BMGameOver.bootTitle(cena1);BMGameOver.selectTitleMode(cena1,'adventure');tick(25);
            press(9);const paused=capture();press(13);press(0);const attrs=capture();
            const before=[cena1.globalCounter,cena1.pc.vidas,cena1.pc.mana,cena1.inventory.consumables.size,cena1.w,cena1.h];
            press(0,4);const spent=BMAdventureAttributePreview.snapshot(cena1);press(5);const equipment=capture();press(5);const skills=capture();press(4);press(4);const returned=capture();
            const after=[cena1.globalCounter,cena1.pc.vidas,cena1.pc.mana,cena1.inventory.consumables.size,cena1.w,cena1.h];
            press(1);const back=capture();press(0);const reopened=capture();press(1);
            // From Personagem (index 1), visit settings, controls and both confirmation screens.
            press(13);press(0);const settings=capture();press(1);
            press(13);press(0);const controls=capture();press(0);const controlBack=capture();
            press(13);press(0);const restartConfirm=capture();press(0);const restartBack=capture();
            press(13);press(0);const leaveConfirm=capture();press(1);const leaveBack=capture();
            press(9);tick(4);const resumed=!BMGameOver.pauseActive();
            BMAdventureMode.restart(cena1);const reset=BMAdventureAttributePreview.snapshot(cena1).points;
            BMAdventureMode.returnToSelection(cena1);const traditional=BMAdventureCharacterMenu.open(cena1);
            return {paused,attrs,spent,equipment,skills,returned,back,reopened,settings,controls,controlBack,restartConfirm,restartBack,leaveConfirm,leaveBack,before,after,resumed,reset,traditional,keyboard:[BMControls.menuKey('KeyT'),BMControls.menuKey('KeyY'),BMControls.menuKey('Enter'),BMControls.menuKey('Escape')]};
        }finally{ctx.fillText=origText;ctx.drawImage=origImage;}
    })()`,c);
    const ordered=['Continuar','Personagem','Configurações','Controles','Reiniciar sala experimental','Voltar à seleção de modos'];
    assert.deepEqual(Array.from(native.paused.text,s=>s.replace(/^›\s*/,'' )).filter(s=>ordered.includes(s)),ordered);
    assert(native.settings.text.includes('CONFIGURAÇÕES'));
    assert(native.controls.text.includes('CONTROLES'));
    assert(native.controlBack.text.some(s=>/^›\s+Controles$/.test(s)));
    assert(native.restartConfirm.text.includes('Reiniciar a sala experimental?'));
    assert(native.restartConfirm.text.includes('Reiniciar desde o início'));
    assert(native.restartBack.text.some(s=>/^›\s+Reiniciar sala experimental$/.test(s)));
    assert(native.leaveConfirm.text.includes('Voltar à seleção de modos?'));
    assert(native.leaveConfirm.text.includes('Voltar aos modos'));
    assert(native.leaveBack.text.some(s=>/^›\s+Voltar à seleção de modos$/.test(s)));
    assert(native.back.text.some(s=>/^›\s+Personagem$/.test(s)));
    assert(native.returned.paint.some(([s,color])=>s==='110'&&color==='#95cba7'));
    assert(native.reopened.paint.some(([s,color])=>s==='110'&&color==='#e8e3dd'));
    assert(native.reopened.paint.some(([s,color])=>s==='2'&&color==='#dfc28b'));assert(native.attrs.text.includes('Pontos disponíveis'));assert(native.attrs.images.includes('assets/lyra_adventure_full.png'));assert(native.attrs.images.includes('assets/lyra_adventure_sword.png'));
    assert.equal(native.spent.points,2);assert(native.equipment.text.includes('Bracelete'));assert(native.skills.text.includes('Nenhuma habilidade adquirida'));assert(native.returned.text.includes('Pontos disponíveis'));assert(native.back.text.some(s=>s.includes('Personagem')));assert.deepEqual(Array.from(native.before,(v,i)=>i===1?v+5:v),Array.from(native.after));assert(native.resumed);assert.equal(native.reset,3);assert.equal(native.traditional,null);assert.deepEqual(Array.from(native.keyboard),['previous','next','confirm','back']);
    return {...result,nativePause:true,nativeGamepad:true,heldInputSafe:true,gameplayFrozen:true,nativeAssets:true};
}
if(require.main===module)console.log(JSON.stringify(process.argv.includes('--unit')?unit():test(),null,2));
module.exports={unit,test};
