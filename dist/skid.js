// Requested controllable landing skid; native landing classification stays intact.
export const SKID_DECELERATION=12,SKID_SWITCH_FRAME=14.39;
export function skidAim(input,travelHeading){
 if(input.absolute&&Number.isFinite(input.aimHeading))return input.aimHeading;
 const x=input.turn||((input.steerRight?1:0)-(input.steerLeft?1:0)),y=input.push?1:input.brake?-1:0;
 if(Math.abs(x)>.18||y)return travelHeading-Math.atan2(x,y);
 if(input.direction){const angles={1:0,2:Math.PI,3:Math.PI/2,4:-Math.PI/2,5:Math.PI/4,6:-Math.PI/4,7:3*Math.PI/4,8:-3*Math.PI/4};return travelHeading+angles[input.direction];}
 return input.jump?travelHeading:null;
}
export const skidPlayback=skid=>skid?{name:'stance-switch',time:SKID_SWITCH_FRAME/30,loop:false,rate:0}:null;
// Recovered HandleBraking8001ef10 uses aliases0xb0/0xb1 for wheel braking.
export const skidSound=speed=>({name:'wheel-skid',volume:Math.min(.6,Math.max(0,speed-.15)/24),rate:.85+Math.min(1,Math.max(0,speed)/30)*.3});
