'use strict';
// Stock Chromium DevTools protocol over a private anonymous pipe, no packages.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {spawn}=require('node:child_process'),{pathToFileURL}=require('node:url');
const {probe}=require('./runtime');
async function main(){
    const executable=process.env.CHROMIUM || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe';
    const profile=fs.mkdtempSync(path.join(os.tmpdir(),'bm-12d-'));
    const proc=spawn(executable,['--headless','--no-first-run','--disable-extensions','--remote-debugging-pipe',`--user-data-dir=${profile}`,'about:blank'],{stdio:['ignore','ignore','ignore','pipe','pipe']});
    const pending=new Map();let id=0,buffer='';
    proc.stdio[4].setEncoding('utf8').on('data',s=>{
        buffer+=s;let i;while((i=buffer.indexOf('\0'))>=0){const item=JSON.parse(buffer.slice(0,i));buffer=buffer.slice(i+1);
            const handler=pending.get(item.id);if(handler){pending.delete(item.id);item.error?handler.reject(Error(item.error.message)):handler.resolve(item.result);}}
    });
    function call(method,params={},sessionId){return new Promise((resolve,reject)=>{
        pending.set(++id,{resolve,reject});proc.stdio[3].write(JSON.stringify({id,method,params,sessionId})+'\0');
    });}
    const closed=new Promise(resolve=>proc.once('exit',resolve));
    const timer=setTimeout(()=>proc.kill(),60000);
    proc.on('exit',()=>{for(const h of pending.values())h.reject(Error('browser exited'));});
    try{
        const version=await call('Browser.getVersion');
        const {targetId}=await call('Target.createTarget',{url:'about:blank'});
        const {sessionId}=await call('Target.attachToTarget',{targetId,flatten:true});
        const send=(m,p)=>call(m,p,sessionId);
        await send('Page.navigate',{url:pathToFileURL(path.resolve(__dirname,'../../index.html')).href+'?seed=42&bmAdventureDifficulty=5'});
        // Wait for actual page entry and source images, without modifying the game.
        let ready=false;
        for(let i=0;i<100&&!ready;i++){
            const r=await send('Runtime.evaluate',{expression:"typeof cena1!=='undefined' && BMGameOver.titleActive() && assetsMng.progresso()===100"});
            ready=r.result.value;if(!ready)await new Promise(r=>setTimeout(r,100));
        }
        if(!ready)throw Error('Game assets/title not ready');
        const result=await send('Runtime.evaluate',{expression:`(${probe})(true,false)`,returnByValue:true});
        if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
        const data=result.result.value;delete data.snap;
        fs.writeFileSync(path.join(__dirname,'browser.json'),JSON.stringify({product:version.product,userAgent:version.userAgent,...data},null,2));
        console.log(data.timings);
    }finally{
        clearTimeout(timer);proc.kill();await closed;
        // Only this disposable profile; Windows may briefly retain renderer file handles.
        try{fs.rmSync(profile,{force:true,recursive:true,maxRetries:10,retryDelay:200});}catch{console.warn('Temporary browser profile:',profile);}
    }
}
main().catch(e=>{console.error(e);process.exitCode=1;});
