// CPU-only bridge for the actual browser worker script. No browser/GPU access.
import {Worker as Thread} from 'node:worker_threads';import fs from 'node:fs/promises';import {fileURLToPath} from 'node:url';
export function installCpuKtxWorkers(){
 const original={Worker:globalThis.Worker,fetch:globalThis.fetch,ProgressEvent:globalThis.ProgressEvent},workers=[];let fail;const failure=new Promise((_,reject)=>fail=reject);failure.catch(()=>{});
 globalThis.fetch=async(input,options)=>{const value=typeof input==='string'?input:input.url??String(input);if(value.startsWith('file:')){const bytes=await fs.readFile(fileURLToPath(new URL(value)));return new Response(bytes,{status:200,headers:{'Content-Length':String(bytes.length)}});}return original.fetch(input,options);};
 globalThis.ProgressEvent=class extends Event{constructor(type,options){super(type);Object.assign(this,options);}};
 globalThis.Worker=class {
  constructor(url){this.listeners=[];workers.push(this);this.ready=globalThis.fetch(url).then(r=>r.text()).then(source=>{
   if(this.closed)return;
   const prefix=`const {parentPort}=require('node:worker_threads');globalThis.self=globalThis;self.location={href:'file:///cpu-ktx-worker.js'};globalThis.importScripts=()=>{};globalThis.process=undefined;globalThis.postMessage=(data,transfer)=>parentPort.postMessage(data,transfer);const handlers=[];self.addEventListener=(type,fn)=>{if(type==='message')handlers.push(fn);};parentPort.on('message',data=>{for(const fn of handlers)fn({data});self.onmessage?.({data});});\n`;
   this.thread=new Thread(prefix+source,{eval:true});this.thread.on('message',data=>{for(const fn of this.listeners)fn({data,target:this});});this.thread.on('error',fail);
  }).catch(fail);}
  addEventListener(type,listener){if(type==='message')this.listeners.push(listener);}
  postMessage(data,transfer){this.ready.then(()=>{if(!this.closed)this.thread.postMessage(data,transfer);}).catch(fail);}
  terminate(){this.closed=true;return this.ready.then(()=>this.thread?.terminate());}
 };
 return {failure,async restore(){await Promise.all(workers.map(w=>w.terminate()));for(const [key,value] of Object.entries(original))if(value===undefined)delete globalThis[key];else globalThis[key]=value;}};
}
