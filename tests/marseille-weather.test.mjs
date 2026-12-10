import test from 'node:test';import assert from 'node:assert/strict';
import {MARSEILLE,weatherUrl,parseConditions,solarPosition,environmentState,MarseilleWeather} from '../dist/marseille-weather.js';
const now=Date.parse('2026-12-02T15:45:00Z'),current={time:now/1000,temperature_2m:14.2,is_day:1,precipitation:0,rain:0,showers:0,snowfall:0,weather_code:2,cloud_cover:57,wind_speed_10m:8.4,wind_direction_10m:310};
const data={latitude:43.3,longitude:5.37,timezone:'Europe/Paris',current};
test('the weather request fixes Marseille coordinates and requests real current conditions with unambiguous UTC epochs',()=>{
 const url=new URL(weatherUrl());assert.equal(url.origin,'https://api.open-meteo.com');assert.equal(+url.searchParams.get('latitude'),MARSEILLE.latitude);assert.equal(url.searchParams.get('timezone'),'Europe/Paris');assert.equal(url.searchParams.get('timeformat'),'unixtime');for(const k of ['weather_code','rain','cloud_cover','wind_speed_10m'])assert(url.searchParams.get('current').split(',').includes(k));
});
test('reported conditions are validated; wrong locations, nulls and stale/future reports cannot become live weather',()=>{
 const c=parseConditions(data,now);assert.equal(c.temperature,14.2);assert.equal(c.cloud,.57);assert.equal(c.windSpeed,8.4/3.6);
 for(const bad of [{...data,latitude:48.8},{...data,timezone:'UTC'},{...data,current:{...current,rain:null}},{...data,current:{...current,cloud_cover:150}},{...data,current:{...current,time:current.time-4*3600}},{...data,current:{...current,time:current.time+3600}}])assert.throws(()=>parseConditions(bad,now));
});
test('Marseille daylight and sun direction follow the actual season and UTC date through sunset, independently of an old is_day flag',()=>{
 const noon=solarPosition(Date.parse('2026-12-02T11:30:00Z'));assert(noon.elevation>20&&noon.elevation<30);assert(noon.azimuth>165&&noon.azimuth<195);
 for(const utc of ['2026-12-02T00:00Z','2026-12-02T22:00Z'])assert.equal(environmentState(parseConditions(data,now),Date.parse(utc)).daylight,0);
 assert(environmentState(parseConditions(data,now),Date.parse('2026-12-02T17:00Z')).daylight<.05);
 assert.equal(environmentState(null,Date.parse('2026-07-02T20:00Z')).localTime,'22:00');assert.equal(environmentState(null,now).localTime,'16:45');
 const sun=solarPosition(now);assert(Math.abs(Math.hypot(...sun.direction)-1)<1e-9);
});
test('weather codes drive rain, snow, fog, wetness and wind without changing the real local clock',()=>{
 const c=parseConditions(data,now),rain=environmentState({...c,code:65,rain:5},now),snow=environmentState({...c,code:75,snow:.5},now),fog=environmentState({...c,code:45},now);
 assert(rain.rain&&!rain.snow&&rain.wet>0);assert(snow.snow&&!snow.rain);assert(fog.fog&&fog.fogFar<rain.fogFar);assert.equal(rain.localTime,snow.localTime);assert(!environmentState(c,now).rain);
});
test('weather refreshes deduplicate, retain the last successful report on failure and cache a report without claiming it is live',async()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};let calls=0,fail=false,release;
 const client=new MarseilleWeather({storage,now:()=>now,fetcher:async()=>{calls++;await new Promise(resolve=>release=resolve);if(fail)throw Error('offline');return {ok:true,json:async()=>data};}});
 const a=client.refresh(),b=client.refresh();assert.equal(calls,1);release();await Promise.all([a,b]);assert.equal(client.snapshot().status,'Live');assert.equal(client.snapshot().temperature,14.2);
 fail=true;const retry=client.refresh();release();await retry;assert.equal(client.snapshot().status,'Last reported');assert.equal(client.snapshot().temperature,14.2);
 const cached=new MarseilleWeather({storage,now:()=>now});assert.equal(cached.snapshot().status,'Last reported');assert.equal(cached.snapshot().temperature,14.2);
 const fresh=new MarseilleWeather({now:()=>now,fetcher:async()=>{throw Error('offline');}});await fresh.refresh();assert.equal(fresh.snapshot().status,'Weather unavailable');assert.equal(fresh.snapshot().temperature,null);assert.equal(fresh.snapshot().localTime,'16:45');
});

// Native Window.fetch rejects an arbitrary object as its receiver. Node fetch does not.
test('browser fetch keeps its global receiver and does not require AbortSignal.timeout',async()=>{
 let receiver,signal;const client=new MarseilleWeather({now:()=>now,fetcher:async function(url,options){receiver=this;signal=options.signal;if(this!==globalThis)throw new TypeError('Illegal invocation');return {ok:true,json:async()=>data};}});
 const original=AbortSignal.timeout;AbortSignal.timeout=undefined;
 try{await client.refresh();assert.equal(receiver,globalThis);assert(signal instanceof AbortSignal);assert.equal(client.snapshot().status,'Live');assert.equal(client.snapshot().error,null);}finally{AbortSignal.timeout=original;}
});
test('failed weather reports expose a diagnosis and a retry clears it',async()=>{
 let fail=true;const client=new MarseilleWeather({now:()=>now,fetcher:async()=>{if(fail)throw new TypeError('Failed to fetch');return {ok:true,json:async()=>data};}});await client.refresh();assert.equal(client.snapshot().error,'Failed to fetch');fail=false;await client.refresh();assert.equal(client.snapshot().error,null);assert.equal(client.snapshot().status,'Live');
});

test('manual start-screen weather and daylight overrides change the environment and can return to automatic',()=>{
 const client=new MarseilleWeather({now:()=>now,manualWeather:'rain',manualDaytime:'night'}),night=client.snapshot();assert(night.rain&&night.wet>.6);assert.equal(night.daylight,0);client.setManual('snow','day');const day=client.snapshot();assert(day.snow);assert.equal(day.daylight,1);client.setManual('automatic','automatic');assert.equal(client.snapshot().source,'Open-Meteo');assert.equal(client.manualWeather,'automatic');
});

test('manual daylight sets the sun and local clock and presets clear old precipitation',()=>{
 const client=new MarseilleWeather({now:()=>now});client.conditions={code:73,snow:2,rain:2,cloud:1};
 for(const [time,sign] of [['day',1],['night',-1],['sunset',0]]){client.setManual('clear',time);const e=client.snapshot();assert.equal(client.snapshot(),e);assert(!e.rain&&!e.snow);assert.equal(e.wet,0);if(sign)assert(e.sun.direction[1]*sign>0);else assert(Math.abs(e.sun.elevation)<.001);assert.equal(e.source,'Manual');}
 client.setManual('automatic','automatic');assert(client.snapshot().snow);assert.equal(client.snapshot().localTime,environmentState(client.conditions,now).localTime);
});
