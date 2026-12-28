/* BM_AION_V1 — keeps a profile of Aion in one key of a Storage. It reads when a partida begins and around each event, never per frame.
 * Every event is applied to what is stored at that moment, so two open tabs add up. While the storage cannot be used, the events stay
 * here and the session goes on; they are written by the first event that finds it working. What it cannot read it never replaces:
 * a damaged text is copied to a recovery key first, and a newer schema is left alone. */
(function(root,factory){const common=typeof module==='object'&&module.exports;const api=factory(common?require('../model/AdventureAionMemory'):root.BMAdventureAionMemory);if(common)module.exports=api;else root.BMAdventureAionStorage=api;})(globalThis,function(M){'use strict';
function create({key,storage:home,replaceable=false}){let storage=home;
 let known=M.empty(),pending=[],profile=M.empty(),state='unread',reads=0,writes=0,bytes=0;
 const replay=base=>pending.reduce(M.apply,base);
 function load(){let text;try{reads++;text=storage().getItem(key);}catch{state='unavailable';return null;}
  bytes=text?.length??0;if(text===null||text===undefined){state='empty';known=M.empty();return {text:null};}
  const r=M.read(text);state=r.state;if(state==='future')return null;known=r.profile;return {text,keep:state!=='ok'};}
 function store(text){const s=storage();s.setItem(key,text);if(s.getItem(key)!==text)throw Error('gravação não confirmada');writes++;bytes=text.length;}
 // The first damaged text is kept for good; later ones share a second place.
 function rescue(text){const s=storage(),first=key+'.recovery',saved=s.getItem(first);if(saved===text)return;const to=saved===null?first:first+'.2';s.setItem(to,text);if(s.getItem(to)!==text)throw Error('cópia não confirmada');}
 function open(){load();return profile=replay(known);}
 function commit(event){const found=load();const before=replay(known);pending.push(event);profile=M.apply(before,event);
  if(found)try{if(found.keep)rescue(found.text);store(M.write(profile));known=profile;pending=[];state='ok';}catch{state='unavailable';}
  return {before,after:profile};}
 function replace(next){if(!replaceable)throw Error('Só o perfil de diagnóstico pode ser substituído');pending=[];known=profile=next;try{store(M.write(next));}catch{const page=temporary();storage=()=>page;store(M.write(next));}state='ok';return next;}
 return Object.freeze({open,commit,replace,profile:()=>profile,status:()=>({key,state,persistent:state==='ok'||state==='empty'||state==='repaired',pending:pending.length,reads,writes,bytes})});}
/* A Storage that lives as long as the page. */
function temporary(){const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>{m.set(k,v);}};}
return Object.freeze({create,temporary});});
