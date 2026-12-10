export const MARSEILLE={latitude:43.2965,longitude:5.3698,timezone:'Europe/Paris'};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);};
export function weatherUrl(){
 const url=new URL('https://api.open-meteo.com/v1/forecast');
 for(const [key,value] of Object.entries({...MARSEILLE,current:'temperature_2m,is_day,precipitation,rain,showers,snowfall,weather_code,cloud_cover,wind_speed_10m,wind_direction_10m',daily:'sunrise,sunset',forecast_days:1,timeformat:'unixtime'}))url.searchParams.set(key,value);
 return url.href;
}
export function weatherDescription(code){
 if(code===null||code===undefined)return 'Weather unavailable';
 if(code===0)return 'Clear';if(code===1)return 'Mainly clear';if(code===2)return 'Partly cloudy';if(code===3)return 'Overcast';
 if([45,48].includes(code))return 'Fog';if(code>=95)return 'Thunderstorm';if([71,73,75,77,85,86].includes(code))return 'Snow';if([56,57,66,67].includes(code))return 'Freezing rain';if(code>=80)return 'Rain showers';if(code>=61)return 'Rain';if(code>=51)return 'Drizzle';return 'Cloudy';
}
export function parseConditions(data,now=Date.now()){
 const c=data?.current;if(!c||data.timezone!==MARSEILLE.timezone||Math.abs(data.latitude-MARSEILLE.latitude)>.2||Math.abs(data.longitude-MARSEILLE.longitude)>.2)throw Error('Invalid Marseille weather location');
 const ranges={time:[0,1e11],temperature_2m:[-80,65],is_day:[0,1],precipitation:[0,500],rain:[0,500],showers:[0,500],snowfall:[0,500],weather_code:[0,99],cloud_cover:[0,100],wind_speed_10m:[0,500],wind_direction_10m:[0,360]};
 for(const [key,[low,high]] of Object.entries(ranges))if(!Number.isFinite(c[key])||c[key]<low||c[key]>high)throw Error('Invalid weather field '+key);
 if(c.time*1000>now+30*60000||now-c.time*1000>3*3600000)throw Error('Weather observation is stale');
 return {observedAt:c.time*1000,temperature:c.temperature_2m,code:c.weather_code,cloud:c.cloud_cover/100,rain:c.rain+c.showers,snow:c.snowfall,precipitation:c.precipitation,windSpeed:c.wind_speed_10m/3.6,windDirection:c.wind_direction_10m};
}
// NOAA fractional-year approximation, UTC throughout. The visible sun and
// daylight continue moving even if a weather reading spans sunset or midnight.
export function solarPosition(now=Date.now()){
 const date=new Date(now),year=date.getUTCFullYear(),start=Date.UTC(year,0,1),day=Math.floor((now-start)/86400000)+1,days=(Date.UTC(year+1,0,1)-start)/86400000;
 const hour=date.getUTCHours()+date.getUTCMinutes()/60+date.getUTCSeconds()/3600,g=2*Math.PI/days*(day-1+(hour-12)/24);
 const equation=229.18*(.000075+.001868*Math.cos(g)-.032077*Math.sin(g)-.014615*Math.cos(2*g)-.040849*Math.sin(2*g));
 const decl=.006918-.399912*Math.cos(g)+.070257*Math.sin(g)-.006758*Math.cos(2*g)+.000907*Math.sin(2*g)-.002697*Math.cos(3*g)+.00148*Math.sin(3*g);
 const lat=MARSEILLE.latitude*Math.PI/180,ha=(hour*60+equation+4*MARSEILLE.longitude)/4*Math.PI/180-Math.PI;
 const elevation=Math.asin(clamp(Math.sin(lat)*Math.sin(decl)+Math.cos(lat)*Math.cos(decl)*Math.cos(ha),-1,1));
 const azimuth=Math.atan2(Math.sin(ha),Math.cos(ha)*Math.sin(lat)-Math.tan(decl)*Math.cos(lat))+Math.PI;
 return {elevation:elevation*180/Math.PI,azimuth:azimuth*180/Math.PI,direction:[Math.sin(azimuth)*Math.cos(elevation),Math.sin(elevation),-Math.cos(azimuth)*Math.cos(elevation)]};
}
export function environmentState(conditions,now=Date.now()){
 const sun=solarPosition(now),daylight=smooth(-7,3,sun.elevation),cloud=conditions?.cloud??.25,code=conditions?.code??null;
 const snow=[71,73,75,77,85,86].includes(code)||conditions?.snow>0;
 const rain=!snow&&(conditions?.rain>0||[51,53,55,56,57,61,63,65,66,67,80,81,82,95,96,99].includes(code));
 const fog=[45,48].includes(code),wet=rain?clamp((conditions?.rain||.15)/3,0,1):0;
 return {sun,daylight,cloud,code,description:weatherDescription(code),snow,rain,wet,fog,precipitation:snow?clamp((conditions?.snow||.1)*2,.05,1):rain?clamp((conditions?.rain||.15)/4,.05,1):0,
  warmth:(1-smooth(0,18,Math.max(0,sun.elevation)))*daylight*(1-cloud),brightness:.16+daylight*(.84-cloud*.22),fogNear:fog?12:rain?80:150,fogFar:fog?85:rain?260:550,
  localTime:new Intl.DateTimeFormat('en-GB',{timeZone:MARSEILLE.timezone,hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(now)),windSpeed:conditions?.windSpeed??0,windDirection:conditions?.windDirection??0};
}
export class MarseilleWeather {
 constructor({fetcher=globalThis.fetch,storage,now=Date.now,onChange=()=>{},interval=10*60000,manualWeather='automatic',manualDaytime='automatic'}={}){
  Object.assign(this,{fetcher,storage,now,onChange,interval,manualWeather,manualDaytime});this.key='thps2-marseille-weather-v1';this.conditions=null;this.checkedAt=0;this.status='Checking weather';this.lastError=null;
  try{const cached=JSON.parse(storage?.getItem(this.key)||'null');if(cached&&now()-cached.checkedAt<3*3600000){this.conditions=parseConditions(cached.data,now());this.checkedAt=cached.checkedAt;this.status='Last reported';}}catch{}
 }
 setManual(weather=this.manualWeather,daytime=this.manualDaytime){this.manualWeather=weather;this.manualDaytime=daytime;this.cachedKey=null;}
 start(){this.refresh();this.timer=setInterval(()=>this.refresh(),this.interval);this.timer.unref?.();return this;}
 stop(){clearInterval(this.timer);}
 refresh(){
  if(this.loading)return this.loading;
  this.loading=(async()=>{try{
   // Browser fetch is a Window method: do not call it with MarseilleWeather as its receiver.
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);let response,data;
   try{response=await Reflect.apply(this.fetcher,globalThis,[weatherUrl(),{cache:'no-store',signal:controller.signal}]);if(!response.ok)throw Error('Weather HTTP '+response.status);data=await response.json();}finally{clearTimeout(timeout);}
   const conditions=parseConditions(data,this.now());this.lastError=null;this.conditions=conditions;this.checkedAt=this.now();this.status='Live';
   try{this.storage?.setItem(this.key,JSON.stringify({data,checkedAt:this.checkedAt}));}catch{}
  }catch(error){this.lastError=error?.name==='AbortError'?'Weather request timed out':String(error?.message||'Weather request failed');this.status=this.conditions?'Last reported':'Weather unavailable';}
  this.cachedKey=null;this.onChange(this.snapshot());})();
  return this.loading.finally(()=>{this.loading=null;});
 }
 snapshot(){
  const now=this.now(),manualWeather=['clear','cloudy','rain','snow'].includes(this.manualWeather)?this.manualWeather:null;
  const manualDaytime=['day','sunset','night'].includes(this.manualDaytime)?this.manualDaytime:null;
  const key=[Math.floor(now/1000),this.checkedAt,this.status,manualWeather,manualDaytime].join('|');
  if(this.cachedKey===key)return this.cachedSnapshot;
  let lightingTime=now,conditions=this.conditions;
  if(manualDaytime){
   const date=new Date(now),midnight=Date.UTC(date.getUTCFullYear(),date.getUTCMonth(),date.getUTCDate());
   lightingTime=midnight+(manualDaytime==='day'?11:23)*3600000;
   if(manualDaytime==='sunset'){
    let low=midnight+12*3600000,high=midnight+23*3600000;
    for(let i=0;i<20;i++){const mid=(low+high)/2;if(solarPosition(mid).elevation>0)low=mid;else high=mid;}
    lightingTime=(low+high)/2;
   }
  }
  if(manualWeather){
   const preset={clear:{code:0,cloud:.05},cloudy:{code:3,cloud:1},rain:{code:63,cloud:1,rain:2,precipitation:2},snow:{code:73,cloud:1,snow:.5,precipitation:.5}}[manualWeather];
   conditions={...conditions,rain:0,snow:0,precipitation:0,...preset};
  }
  const state=environmentState(conditions,lightingTime),manual=!!(manualWeather||manualDaytime);
  this.cachedKey=key;
  return this.cachedSnapshot={...state,manual,manualWeather,manualDaytime,temperature:this.conditions?.temperature??null,observedAt:this.conditions?.observedAt??null,checkedAt:this.checkedAt,status:manual?'Manual settings':this.status,error:manualWeather?null:this.lastError,source:manualWeather?'Manual':'Open-Meteo'};
 }
}
