export function renderingMode(value){return ['auto','high','performance'].includes(value)?value:'auto';}
export function shadowMode(value){return ['skaters','full','off'].includes(value)?value:'skaters';}
// Frame intervals include the display/browser scheduler. CPU and draw counts
// are reported separately; neither is presented as a GPU timing measurement.
export class FrameBudget {
 constructor(mode='auto',deviceRatio=1){this.deviceRatio=deviceRatio;this.reset(mode);}
 reset(mode=this.mode){this.mode=renderingMode(mode);this.scale=1;this.frames=[];this.window=[];this.cooldown=120;this.ratio=Math.min(this.deviceRatio,this.mode==='high'?2:this.mode==='performance'?1:1.5);this.cpu=[];this.changed=false;this.wasActive=false;}
 observe(interval,cpu=0,active=true){
  this.changed=false;if(!active||!Number.isFinite(interval)||interval<=0){this.window.length=0;this.wasActive=false;return;}if(!this.wasActive){this.wasActive=true;return;}
  this.frames.push(interval);this.cpu.push(cpu);if(this.frames.length>180){this.frames.shift();this.cpu.shift();}
  this.window.push(interval);if(this.window.length>60)this.window.shift();if(this.cooldown>0){this.cooldown--;return;}if(this.mode!=='auto'||this.window.length<60)return;
  const sorted=this.window.slice().sort((a,b)=>a-b),p90=sorted[54],base=Math.min(this.deviceRatio,1.5);let next=this.scale;
  if(p90>23)next=Math.max(.65,this.scale-.1);else if(p90<17.5&&this.scale<1)next=Math.min(1,this.scale+.05);
  if(next!==this.scale){this.scale=next;this.ratio=base*next;this.changed=true;this.cooldown=180;this.window.length=0;}
 }
 snapshot(){
  const n=this.frames.length;if(!n)return {fps:0,p95:0,cpu:0,pixelRatio:this.ratio,rendering:this.mode};
  const sorted=this.frames.slice().sort((a,b)=>a-b);return {fps:1000/(this.frames.reduce((a,b)=>a+b,0)/n),p95:sorted[Math.min(n-1,Math.floor(n*.95))],cpu:this.cpu.reduce((a,b)=>a+b,0)/n,pixelRatio:this.ratio,rendering:this.mode};
 }
}

// Changing canvas dimensions clears its drawing buffer. Commit size/ratio only
// immediately before drawing, and skip identical requests from UI/resize events.
export class RenderSurface {
 constructor(renderer){this.renderer=renderer;this.width=0;this.height=0;this.ratio=0;}
 sync(width,height,ratio){
  width=Math.max(1,Math.floor(width));height=Math.max(1,Math.floor(height));
  if(width===this.width&&height===this.height&&ratio===this.ratio)return false;
  this.renderer.setDrawingBufferSize(width,height,ratio);this.width=width;this.height=height;this.ratio=ratio;return true;
 }
}
