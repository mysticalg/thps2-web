import {smoothSkater} from './smooth-skater.js?v=0.2.152';
import {configureMaterialLighting,materialProfile,setMaterialLighting,updateMaterialLight} from './material-lighting.js?v=0.2.152';
import {skidPlayback,skidSound} from './skid.js?v=0.2.152';
import {ParkContactShadows,configureParkContactReceiver} from './park-contact-shadows.js?v=0.2.152';
import {SkaterSelfShadow,configureSkaterSelfShadow,SKATER_SHADOW_LAYER} from './skater-self-shadow.js?v=0.2.152';
import {WALLIE_AWARD} from './wallie.js?v=0.2.152';
import {OutdoorSun} from './outdoor-sun.js?v=0.2.152';
import {GraphicsEffects,graphicsEffects} from './graphics-effects.js?v=0.2.152';
import {ArcadeCameraPreferences} from './arcade-camera-preferences.js?v=0.2.152';
import {FreeSkateStats,FREE_STAT_NAMES} from './free-skate-stats.js?v=0.2.152';
import {MusicPlaylist} from './music-playlist.js?v=0.2.152';
import {PARKS,parkId,parkLimits} from './parks.js?v=0.2.152';
import {chainMultiplier,chainScore} from './combo-score.js?v=0.2.152';
import {StanceScoreBonus,stanceFramesSinceLanding} from './stance-score.js?v=0.2.152';
const stanceScore=new StanceScoreBonus();let lastLandedAt=0;
function naturalStance(){return !!trickBank?.skaters[selectedCharacter]?.naturalMirrored;}
function updateStanceScore(input={}){stanceScore.update({state:physics.grounded?0:physics.grind?4:physics.lip?8:physics.wallride?5:physics.vertGuide?2:1,framesSinceLanding:stanceFramesSinceLanding(elapsed,lastLandedAt),mirrored:physics.stanceMirrored,naturalMirrored:naturalStance(),nollie:!!input.nollie});}
import {RetailTrickQueue} from './trick-queue.js?v=0.2.152';
import {landingQualitySounds} from './landing-quality.js?v=0.2.152';
const scoreQueue=new RetailTrickQueue();
function rollbackComboHistory(){scoreQueue.bail();}
import {FrameBudget,RenderSurface,renderingMode,shadowMode} from './render-quality.js?v=0.2.152';
import {batchParkSurfaces} from './park-batches.js?v=0.2.152';
import * as THREE from './vendor/three.module.js';
import {HdTextureLoader} from './hd-texture-loader.js?v=0.2.152';
import {buildRailSegments} from './rails.js?v=0.2.152';
import {World,SkaterPhysics,SCALE} from './physics.js?v=0.2.152';
import {releaseAssetUrl} from './asset-url.js?v=0.2.152';
import {OriginalAudio} from './audio.js?v=0.2.152';
import {HangarRules,FreeSkateRules} from './level-rules.js?v=0.2.152';
import {SchoolRules} from './school-rules.js?v=0.2.152';
import {ParkGapRules} from './park-gap-rules.js?v=0.2.152';
import {nyVisibilityPartitions,radialSoundLevel} from './ny-hydrants.js?v=0.2.152';
import {schoolVisibilityPartitions} from './school-environment.js?v=0.2.152';
import {PlatformCollider} from './platform-collider.js?v=0.2.152';
import {cashValue,bonusValue,careerGoals,pickupContact} from './collectibles.js?v=0.2.152';
import {SharedFreeSkate} from './multiplayer.js?v=0.2.152';
import {samplePose,skinSkater,blendPose} from './skater-pose.js?v=0.2.152';
import {OllieInput} from './ollie-input.js?v=0.2.152';
import {selectSkaterAnimation,bailPlayback,landingPlayback,grabTrickName,GrabAnimation,airTrickReady,RIDE_PLAYBACK_RATE,BALANCE_PLAYBACK_RATE} from './skater-animation.js?v=0.2.152';
const grabAnimation=new GrabAnimation();
import {TrickInput} from './trick-input.js?v=0.2.152';
import {railGrindContext,grindTableIndex,standardGrindCatalog} from './grind-tricks.js?v=0.2.152';
import {retailSpeed} from './retail-kick.js?v=0.2.152';
import {BalanceController} from './retail-balance.js?v=0.2.152';
import {BailScript} from './bail-script.js?v=0.2.152';
import {setSkaterBoard} from './skater-board.js?v=0.2.152';
import {lipEntryEligible} from './lip-tricks.js?v=0.2.152';
import {TrickSequences} from './trick-sequences.js?v=0.2.152';
import {AirTrickScript} from './trick-script.js?v=0.2.152';
import {skaterOrientation,skaterPhysicsOrientation,skaterRootPosition,skaterSupportUp,skaterCollisionPosition} from './skater-orientation.js?v=0.2.152';
import {SkatingReplay,skatingSnapshot} from './skating-replay.js?v=0.2.152';
import {SkatingCameraRig,decompiledCameraFov,resolveCameraVisibility} from './skating-camera.js?v=0.2.152';
import {CameraOrbit,readCameraStick} from './camera-orbit.js?v=0.2.152';
import {ControlProfile,controlMode} from './control-profiles.js?v=0.2.152';
import {ArcadeCamera} from './arcade-camera.js?v=0.2.152';
import {CameraViews,viewHeading,CAMERA_VIEWS,nextCameraView} from './camera-views.js?v=0.2.152';
import {bakedPoleShadow} from './marseille-materials.js?v=0.2.152';
import {MarseilleWeather} from './marseille-weather.js?v=0.2.152';
import {ParkAtmosphere} from './park-atmosphere.js?v=0.2.152';
import {LAMP_TEXTURE} from './park-lamps.js?v=0.2.152';
import {parkTexture,configureParkAtlas,configureBatchedParkAtlas,configureShadowMask,refreshParkAtlasTexture,HD_ATLAS_REGIONS} from './hd-park.js?v=0.2.152';
import {StanceSwitchAnimation,retailStanceSwitch,stancePoseYaw} from './stance-switch.js?v=0.2.152';
import {CharacterResources} from './character-resources.js?v=0.2.152';
import {CharacterLibrary,characterId} from './characters.js?v=0.2.152';
import {levelSurfaces,smoothSurfaceNormals} from './render-surfaces.js?v=0.2.152';
import {roundRampGeometry,cachedRampGeometry} from './curved-ramps.js?v=0.2.152';
import {curveParkTriggers} from './bowl-curves.js?v=0.2.152';
import {PosedSkaterShadow} from './posed-shadows.js?v=0.2.152';
import {helicopterAscent} from './level-animation.js?v=0.2.152';
import {skatingSoundAlias,grindSoundAlias,grindLoopNames,grindLoopVolume,surfaceRollingSound,surfaceSoundNames,comboSoundCues} from './skating-sounds.js?v=0.2.152';
let grindMaterial=0,grindSparks=false;
const cameraRig=new SkatingCameraRig();
const cameraOrbit=new CameraOrbit();
const controlProfile=new ControlProfile('720'),arcadeCamera=new ArcadeCamera(),cameraViews=new CameraViews();
const stanceSwitch=new StanceSwitchAnimation();let fakieVisualOffset=0,stanceVisualTurn=0;
const skatingReplay=new SkatingReplay();
let trickInput=new TrickInput(),trickScript,trickBank,bailBank,bailScript,boardHidden=false;
const $=id=>document.getElementById(id), clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const params=new URLSearchParams(location.search),mapId=parkId(params.get('map')),isMarseille=mapId==='marseille',isHangar=mapId==='hangar',park=PARKS.find(p=>p.id===mapId),mapName=park.name.toUpperCase();
const arcadeCameraPreferences=new ArcadeCameraPreferences(localStorage,'thps2-camera-720'+(params.has('qa')?'-qa':''));
const hdGraphics=params.get('graphics')!=='original';let weather,atmosphere,levelLimits;
const renderSettingsKey='thps2-render-settings'+(params.has('qa')?'-qa':'');let renderMode='auto',shadows='skaters',fpsVisible=params.has('perf'),effectSettings=graphicsEffects();
try{const saved=JSON.parse(localStorage.getItem(renderSettingsKey)||'{}');renderMode=renderingMode(params.get('rendering')||saved.rendering);shadows=shadowMode(params.get('shadows')||saved.shadows);fpsVisible||=!!saved.fps;effectSettings=graphicsEffects(saved.effects);}catch{}
const frameBudget=new FrameBudget(renderMode,devicePixelRatio);let perfClock=0,frameCpu=0;
const renderer=new THREE.WebGLRenderer({canvas:$('game'),antialias:true,powerPreference:'high-performance',stencil:true});
renderer.shadowMap.enabled=shadows!=='off';renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.shadowMap.autoUpdate=false;
const effects=new GraphicsEffects();effects.configure(effectSettings);
const renderSurface=new RenderSurface(renderer);renderer.outputColorSpace=THREE.SRGBColorSpace;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x08141c);scene.fog=new THREE.Fog(0x12202b,110,300);
if(!isHangar){scene.background=new THREE.Color(0x9fc8df);scene.fog=new THREE.Fog(0xaac4d6,200,550);}
const camera=new THREE.PerspectiveCamera(66,innerWidth/innerHeight,.12,600);camera.layers.enable(SKATER_SHADOW_LAYER);
const level=new THREE.Group(),avatar=new THREE.Group();scene.add(level,avatar);const parkContact=isMarseille?new ParkContactShadows(scene):null;const selfShadow=new SkaterSelfShadow(scene,renderer);const outdoorSun=new OutdoorSun(scene,mapId);
const textureLoader=new HdTextureLoader({THREE,renderer,pngLoader:new THREE.TextureLoader(),url:releaseAssetUrl,enabled:hdGraphics&&params.get('compression')!=='png',configure:configureTexture}),textures=new Map(),textureLoads=new Map(),materials=new Map();
const characterResources=new CharacterResources(materials,textures,textureLoads);
const keys={},touch={},edges={};let running=false,paused=false,ready=false,mode='free',remaining=120,elapsed=0,last=0,accumulator=0;
const ollieInput=new OllieInput();
const balanceController=new BalanceController(params.has('qa')?0:crypto.getRandomValues(new Uint32Array(1))[0]);
let physics,world,triggers,skaterData,worldData,objectsData,pickupModels,careerData,careerProfile,animations,animationRig,roundedCollision=null,rampGeometry=null,bowlCurve=null,rails=[],railLibrary=[],pickups=[],parts=new Map(),skaterMeshes=[];
let characters,selectedCharacter='hawk',characterLoading=false,selectionSequence=0;
let interactions,rules;const staticObjects=new Map(),actors=new Map(),debris=[];
let schoolPartitions,gonzCollider,hydrantAudio=[];const schoolMeshes=new Map(),scriptDisabledRails=new Set();
let multiplayer,networkPose={clip:'ride',phase:0,loop:true};
let lastSkinLoop=null,lastSkinClip=null,lastSkinTime=null,lastSkinMeshes=null,skinUpdates=0,heldPoseSkips=0;
let animClock=0,ollieAnimation=0,landingAnimation=0,activeClip='',clipBlend=1,previousPose=null,displayPose=null,trickClip=null,trickAnimationTime=0;
let landingClip='landing',landingDuration=.35,landingStart=0;
let total=0,combo=0,multiplier=0,trickNames=[],landDelay=0,trickCooldown=0,flipTime=0,grabTime=0,manualTime=0,grindTime=0,balance=0,airHeading=0,noticeTime=0,bankTime=0,fallTime=0,highCamera=false,soundEnabled=true;
let previousInput={},manualActive=false,manualClip='manual',runBestCombo=0,firstOllie=false,resetCount=0,grindName='50-50',bailTimer=0,bailClip='bail',bailDuration=1;
const safePosition=new THREE.Vector3();let safeHeading=Math.PI;
const storageKey=params.has('qa')?`thps2-${mapId}-qa`:`thps2-${mapId}-v1`;
const nameStorageKey=params.has('qa')?'thps2-skater-name-qa':'thps2-skater-name';
const characterStorageKey=params.has('qa')?'thps2-character-qa':'thps2-character';
const controlStorageKey=params.has('qa')?'thps2-controls-qa':'thps2-controls';
const progress=readSave();let high=progress.high||0;
function readSave(){try{return JSON.parse(localStorage.getItem(storageKey)||'{}')}catch{return {}}}
let goalDefs=[];
const completed=new Set(progress.goals||[]),cashCollected=new Set(progress.cash||[]);
function save(){try{localStorage.setItem(storageKey,JSON.stringify({high,goals:[...completed],cash:[...cashCollected],gaps:rules?.career?[...rules.career.generic]:progress.gaps||[],flags:rules?.environment?[...rules.environment.flags]:progress.flags||[]}))}catch{}}
function updateGoals(){
  $('goal-list').replaceChildren(...goalDefs.map(([id,label])=>{const li=document.createElement('li');li.textContent=label;li.classList.toggle('done',completed.has(id));return li}));
  $('goal-count').textContent=`${completed.size}/${goalDefs.length}`;
}
function goal(id){const entry=goalDefs.find(g=>g[0]===id);if(entry&&!completed.has(id)){completed.add(id);save();updateGoals();notify('GOAL COMPLETE · '+entry[1]);sound('goal');if(id==='cash'){$('pause-title').textContent=mapName.toUpperCase()+' 100%';$('pause-copy').textContent='All goals complete. Every dollar collected. Keep skating or start a new run.';showPause(true);}}}
function notify(message){$('notice').textContent=message;$('notice').classList.add('visible');noticeTime=3;}
const freeStats=new FreeSkateStats(localStorage,params.has('qa')?'thps2-free-skate-stats-qa':'thps2-free-skate-stats');
let music;
let originalAudio,audioManifest;
function initAudio(){
  $('sound-button').textContent='Sound effects: loading…';
  return originalAudio.start().then(()=>{$('sound-button').textContent='Sound effects: '+(soundEnabled?'on':'off');}).catch(error=>{
    console.error(error);$('sound-button').textContent='Sound effects: retry';notify('Sound could not load · retry from the pause menu');
  });
}
function sound(kind){
  if(!soundEnabled)return;
  const railEvent=kind==='grind'||kind==='grind-end';
  const alias=railEvent?grindSoundAlias(kind==='grind'?'contact':'exit',grindMaterial,grindSparks):skatingSoundAlias(kind,((physics?.groundFace?.surface||0)>>9)&15);if(!alias)return;
  originalAudio?.play(alias,railEvent?.5:kind==='land'?.45:.6);
}
function configureTexture(t,path){t.userData.assetPath=path;t.colorSpace=THREE.SRGBColorSpace;t.magFilter=hdGraphics?THREE.LinearFilter:THREE.NearestFilter;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=Math.min(renderMode==='high'?8:renderMode==='performance'?2:4,renderer.capabilities.getMaxAnisotropy());t.wrapS=t.wrapT=THREE.RepeatWrapping;}
function getTexture(path){
  if(textures.get(path)?.userData.failed){const failed=textures.get(path);for(const [key,material] of materials)if(material.map===failed||material.userData.sourceMap===failed){material.userData.depthMaterial?.dispose();material.userData.distanceMaterial?.dispose();material.dispose();materials.delete(key);}failed.dispose();textures.delete(path);textureLoads.delete(path);}
  if(!textures.has(path)){
    let resolve,reject;const pending=new Promise((ok,fail)=>{resolve=ok;reject=fail;});pending.catch(()=>{});
    const t=textureLoader.load(path,loaded=>{for(const material of materials.values())if(material.map===loaded)refreshParkAtlasTexture(material);resolve(loaded);},undefined,()=>reject(Error('Could not load '+path)));
    configureTexture(t,path);textures.set(path,t);
    textureLoads.set(path,pending.catch(error=>{t.userData.failed=true;throw error;}));textureLoads.get(path).catch(()=>{});
  }
 return textures.get(path);
}
function meshFrom(data,parent,isSkater=false,selection={}){
  const groups=isSkater?data.meshes:levelSurfaces(data.meshes,isMarseille?{...selection,skipFace:bakedPoleShadow}:selection);
  for(const original of hdGraphics&&!isSkater?batchParkSurfaces(groups,HD_ATLAS_REGIONS):groups){
    let m=original;
    if(isSkater&&(selection.only!==undefined||selection.exclude)){
      const positions=[],uvs=[],colors=[];
      for(let i=0;i<original.positions.length/9;i++){
        const id=original.objectIds?.[i]??original.object;
        if(selection.only!==undefined&&id!==selection.only||selection.exclude?.has(id))continue;
        positions.push(...original.positions.slice(i*9,i*9+9));uvs.push(...original.uvs.slice(i*6,i*6+6));colors.push(...original.colors.slice(i*9,i*9+9));
      }
      if(!positions.length)continue;m={...original,positions,uvs,colors};
    }
    const sourceTexture=m.texture;
    const texturePath=parkTexture(sourceTexture,hdGraphics),tex=texturePath?getTexture(texturePath):null;
    const sourceMap=hdGraphics&&(HD_ATLAS_REGIONS[sourceTexture]?.sourceAlpha||HD_ATLAS_REGIONS[sourceTexture]?.sourceColor)?getTexture(sourceTexture):null;
    if(texturePath)m={...m,texture:texturePath};
    const state=m.state||{},layer=m.layer||0;
    const key=[m.texture||'plain',isSkater?'skater-'+materialProfile(sourceTexture,true,m.object):'level',m.atlasBatch?'atlas-batch':sourceTexture,state.semi,state.blend,state.doubleSided,layer].join('|');let material=materials.get(key);
    if(!material){
      const Material=isSkater?THREE.MeshPhongMaterial:isMarseille&&!state.semi?THREE.MeshStandardMaterial:THREE.MeshBasicMaterial;
      material=new Material({map:tex,vertexColors:true,side:isSkater||state.doubleSided?THREE.DoubleSide:THREE.FrontSide,alphaTest:.15,transparent:!!state.semi,depthWrite:!state.semi,polygonOffset:layer>0,polygonOffsetFactor:-layer,polygonOffsetUnits:-2*layer});
      if(material.isMeshStandardMaterial){material.roughness=.92;material.metalness=0;if(sourceTexture===LAMP_TEXTURE){material.userData.parkLamp=true;material.emissive.setHex(0xffdfaf);material.emissiveMap=getTexture(sourceTexture);material.emissiveIntensity=0;}}
      if(state.semi){
        material.opacity=state.blend===0?.5:state.blend===3?.25:1;
        if(state.blend){material.blending=THREE.CustomBlending;material.blendSrc=THREE.SrcAlphaFactor;material.blendDst=THREE.OneFactor;material.blendEquation=state.blend===2?THREE.ReverseSubtractEquation:THREE.AddEquation;}
      }
      material.userData.sourceMap=sourceMap;if(m.atlasBatch)configureBatchedParkAtlas(material,sourceTexture);else configureParkAtlas(material,sourceTexture,hdGraphics,sourceMap);
      if(sourceMap){
        const options={map:sourceMap,side:material.side,alphaTest:material.alphaTest};
        material.userData.depthMaterial=new THREE.MeshDepthMaterial({...options,depthPacking:THREE.RGBADepthPacking});material.userData.distanceMaterial=new THREE.MeshDistanceMaterial(options);
        configureShadowMask(material.userData.depthMaterial,sourceMap);configureShadowMask(material.userData.distanceMaterial,sourceMap);
      }
      if(isMarseille&&material.isMeshStandardMaterial&&!material.userData.parkLamp)configureParkContactReceiver(material);
      if(isSkater){material.shininess=24;material.specular.setHex(0x777777);configureSkaterSelfShadow(material);}
      configureMaterialLighting(material,texturePath,isSkater,m.object);
      materials.set(key,material);
    }
    const offset=selection.offset||[0,0,0];
    const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(m.positions.map((v,i)=>(v-offset[i%3])*SCALE),3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(m.uvs,2));geo.setAttribute('color',new THREE.Float32BufferAttribute(m.colors,3));geo.computeVertexNormals();geo.computeBoundingSphere();
    if(m.atlasRects)geo.setAttribute('parkAtlasRectAttribute',new THREE.Float32BufferAttribute(m.atlasRects,4));
    const mesh=new THREE.Mesh(geo,material);mesh.name=m.name;mesh.renderOrder=layer;if(m.partition!==undefined)mesh.userData.schoolPartition=m.partition;
    if(sourceMap){mesh.customDepthMaterial=material.userData.depthMaterial;mesh.customDistanceMaterial=material.userData.distanceMaterial;}
    // The dedicated layer keeps skaters out of park/lamp depth maps.
    mesh.castShadow=isSkater?!state.semi:isMarseille&&!state.semi&&layer===0;mesh.receiveShadow=isSkater||isMarseille&&material.isMeshStandardMaterial;
    if(isSkater)mesh.layers.set(SKATER_SHADOW_LAYER);
    if(isSkater){
      const bodyParts=selection.parts||parts,meshes=selection.meshes||skaterMeshes;let part=bodyParts.get(m.model);
      if(!part){part=new THREE.Group();part.name='body-'+m.model;bodyParts.set(m.model,part);parent.add(part);}
      part.add(mesh);meshes.push(mesh);characterResources.retain(material);geo.attributes.position.setUsage(THREE.DynamicDrawUsage);mesh.frustumCulled=false;
    }else{parent.add(mesh);if(m.partition!==undefined){mesh.userData.levelPartition=m.partition;if(!schoolMeshes.has(m.partition))schoolMeshes.set(m.partition,[]);schoolMeshes.get(m.partition).push(mesh);}}
  }
}
async function buildCharacter(id){
  const source=await characters.get(id),data=id==='hawk'&&effectSettings.skater==='smooth'?{...source,...smoothSkater(source.model,source.rig)}:source,group=new THREE.Group(),meshes=[],bodyParts=new Map();
  group.userData.boardParts=bailBank?.boardParts;
  meshFrom(data.model,group,true,{parts:bodyParts,meshes});
  try{await waitForTextures(data.model.meshes.flatMap(m=>[parkTexture(m.texture,hdGraphics),m.texture]).filter(Boolean));}catch(error){characterResources.release(meshes);throw error;}
  return {...data,group,meshes,parts:bodyParts,dispose:()=>characterResources.release(meshes)};
}
function waitForTextures(paths){
  return Promise.all(paths?paths.map(path=>textureLoads.get(path)):[...textureLoads.values()]);
}
async function chooseCharacter(id){
  const sequence=++selectionSequence;characterLoading=true;$('start-button').disabled=true;$('character-status').textContent='Loading skater…';
  try{
    const data=await buildCharacter(id);
    if(sequence!==selectionSequence){data.dispose();return;}
    characterResources.release(skaterMeshes);avatar.clear();avatar.add(...data.group.children.slice());
    parts=data.parts;skaterMeshes=data.meshes;skaterData=data.model;animationRig=data.rig;selectedCharacter=data.id;
    if(physics){physics.setCharacter(selectedCharacter);if(!running){physics.stanceMirrored=naturalStance();stanceScore.reset();lastLandedAt=elapsed;}}
    applyStatSettings();updateStatControls();
    if(trickInput instanceof TrickSequences)trickInput.character=selectedCharacter;
    activeClip='';previousPose=null;displayPose=null;clipBlend=1;lastSkinMeshes=null;lastSkinClip=null;
    $('character-select').value=data.id;$('character-status').textContent=data.entry.name+' · Ready to skate';
    try{localStorage.setItem(characterStorageKey,data.id);}catch{}
  }catch(error){if(sequence!==selectionSequence)return;console.error(error);$('character-select').value=selectedCharacter;$('character-status').textContent='Could not load that skater. Please try again.';}
  finally{if(sequence===selectionSequence){characterLoading=false;$('start-button').disabled=!skaterMeshes.length;}}
}
function createActor(actor){
  if(!actor?.prototype)return null;
  const group=new THREE.Group();group.name='actor-'+actor.node;
  const data=actor.prototype.source===mapId?worldData:objectsData;
  meshFrom(data,group,false,{only:actor.prototype.object,offset:actor.prototype.position});
  group.position.fromArray(actor.position).multiplyScalar(SCALE);
  const a=actor.angles||[0,0,0];group.rotation.set(-a[0]*Math.PI/2048,a[1]*Math.PI/2048,-a[2]*Math.PI/2048);
  group.userData.start=group.position.clone();group.userData.rotation=group.rotation.clone();level.add(group);actors.set(actor.node,group);return group;
}
function buildLevel(){
  if(!isHangar){if(mapId==='school-ii')schoolPartitions=schoolVisibilityPartitions(interactions.environment,worldData.objects);if(interactions.hydrants)schoolPartitions=nyVisibilityPartitions(interactions.subway,interactions.hydrants,worldData.objects);meshFrom(worldData,level,false,{partitions:schoolPartitions?.byObject});if(mapId==='school-ii')for(const actor of [...interactions.actors,interactions.environment.gonz])createActor(actor);atmosphere?.setPark(worldData);parkContact?.setPark(worldData,atmosphere.lamps.entries.map(e=>e.light.position));smoothSurfaceNormals(level.children.filter(m=>m.material?.isMeshStandardMaterial).map(m=>m.geometry));return;}
  const dynamicIds=new Set(interactions.barrelClusters.flatMap(c=>c.objects.map(o=>o.object)));
  for(const name of ['helicopter','windTunnel'])for(const id of interactions.mechanisms[name].removedStaticObjects)dynamicIds.add(id);
  meshFrom(worldData,level,false,{exclude:dynamicIds});
  for(const id of dynamicIds){const group=new THREE.Group();group.name='level-object-'+id;meshFrom(worldData,group,false,{only:id});level.add(group);staticObjects.set(id,group);}
  const actorIds=[...interactions.mechanisms.helicopter.actorNodes,...interactions.mechanisms.windTunnel.doorActorNodes];
  for(const id of actorIds)createActor(interactions.actors.find(a=>a.node===id));
}
function resetLevel(){
  scriptDisabledRails.clear();
  rails=railLibrary.slice();physics.rails=rails;
  rules.reset();world.disabled.clear();for(const g of staticObjects.values())g.visible=true;
  for(const meshes of schoolMeshes.values())for(const mesh of meshes)mesh.visible=true;
  if(gonzCollider)gonzCollider.update(interactions.environment.gonz.angles);
  for(const [id,g] of actors){if(g.userData.debris){level.remove(g);actors.delete(id);}else{g.visible=true;g.position.copy(g.userData.start);g.rotation.copy(g.userData.rotation);}}
  debris.length=0;
  processLevelEvents();
}
function processLevelEvents(){
  for(const event of rules.events.splice(0)){
    if(event.type==='goal')goal(event.id);
    if(event.type==='object-progress')notify(`${event.count}/${event.total} ${event.label}`);
    if(event.type==='career-progress')save();
    if(event.type==='platform-rail'){if(!event.enabled)physics.removeRailNodes(interactions.environment.gonz.railNodes);else physics.rails=railLibrary.slice();rails=physics.rails;}
    if(event.type==='script-rail'){event.enabled?scriptDisabledRails.delete(event.node):scriptDisabledRails.add(event.node);if(!event.enabled)physics.removeRailNodes([event.node]);physics.rails=railLibrary.filter(r=>!r.id.split(':').some(n=>scriptDisabledRails.has(Number(n))));rails=physics.rails;}
    if(event.type==='visibility'){
      for(const id of event.objects)event.visible?world.enable(mapId,id):world.disable(mapId,id);
      for(const key of new Set(event.objects.map(id=>schoolPartitions?.byObject.get(id))))for(const mesh of schoolMeshes.get(key)||[])mesh.visible=event.visible;
    }
    if(event.type==='gap'){addTrick(event.gap.name.replace(/[\[\]]/g,''),-Math.abs(event.gap.points),event.lock??0);notify(event.gap.name.replace(/[\[\]]/g,''));}
    if(event.type==='sound'&&soundEnabled)originalAudio?.play('trick-'+event.alias,event.volume/16383,event.pitch);
    if(event.type==='bell'){const actor=actors.get(event.actor);if(actor)actor.visible=false;if(soundEnabled)originalAudio?.play('trick-'+event.sound,8192/16383,0);notify(`SCHOOL BELLS · ${event.count}/5`);}
    if(event.type==='barrel'){
      for(const o of event.cluster.objects){staticObjects.get(o.object).visible=false;world.disable('hangar',o.object);}
      for(const [i,actor] of event.cluster.actors.entries()){
        const g=createActor(actor);if(!g)continue;g.userData.debris=true;
        debris.push({group:g,velocity:new THREE.Vector3((i-1)*4,5+i,3-i*2),age:0});
      }
      addTrick('Barrel Hunt',100);notify(`BARRELS · ${event.count}/5`);sound('land');
    }
    if(event.type==='mechanism'){
      if(event.mechanism.removedRailNodes){
        physics.removeRailNodes(event.mechanism.removedRailNodes);rails=physics.rails;
        if(!physics.grind)airHeading=Math.atan2(physics.velocity.x,physics.velocity.z);
      }
      for(const id of event.mechanism.removedStaticObjects){staticObjects.get(id).visible=false;world.disable('hangar',id);}
      notify(event.name==='helicopter'?'HELICOPTER ACTIVATED · SECRET ROOM OPEN':'PROPELLER ACTIVATED · WIND TUNNEL OPEN');
      if(event.name==='helicopter')sound('helicopter-start');else sound('land');
    }
  }
}
function animateLevel(dt){
  if(mapId==='school-ii'){const env=rules.environment,platform=env.gonz,actor=actors.get(env.data.gonz.node);if(actor){const a=platform.interpolatedAngles(env.accumulator*30),unit=Math.PI/2048;actor.rotation.set(-a[0]*unit,a[1]*unit,-a[2]*unit);}gonzCollider.update(platform.angles);}
  if(!isHangar)return;
  const heli=rules.mechanisms.get('helicopter');
  if(heli!==undefined){
    const age=rules.time-heli;
    const motion=helicopterAscent(age,interactions.mechanisms.helicopter.takeoffDelayFrames);
    for(const id of interactions.mechanisms.helicopter.actorNodes){const g=actors.get(id);if(!g)continue;g.position.y=g.userData.start.y+motion.height;g.visible=motion.visible;}
    for(const id of interactions.mechanisms.helicopter.rotorNodes){const g=actors.get(id);if(g)g.rotation.y=g.userData.rotation.y+age*Math.min(38,age*8);}
    originalAudio.loop('helicopter-loop',running&&!paused&&motion.started&&motion.visible ? .18 : 0);
  }
  const wind=rules.mechanisms.get('windTunnel');
  if(wind!==undefined){const age=rules.time-wind;for(const id of interactions.mechanisms.windTunnel.doorActorNodes){const g=actors.get(id);if(g)g.rotation.x=g.userData.rotation.x+Math.min(age,96/30)*48*30*Math.PI/2048+Math.max(0,Math.min(age-96/30,62/30))*24*30*Math.PI/2048;}}
  for(const d of debris){d.age+=dt;if(d.age>4){d.group.visible=false;continue;}d.velocity.y-=18*dt;d.group.position.addScaledVector(d.velocity,dt);d.group.rotation.x+=dt*3;d.group.rotation.z+=dt*2;const floor=world.ground(d.group.position.x,d.group.position.z,d.group.position.y+1,-100);if(floor&&d.group.position.y<floor.y+.5){d.group.position.y=floor.y+.5;d.velocity.y=Math.abs(d.velocity.y)*.45;d.velocity.x*=.7;d.velocity.z*=.7;}}
}
function makePickups(){
  const allowed=new Set([...Object.keys(pickupModels.pickupTypes),...(careerProfile.itemPrototype?['LevelPickup']:[])]);
  const prototypes=new Map(),haloGeometry=new THREE.TorusGeometry(.7,.045,6,24),haloMaterials=new Map();
  for(const p of triggers.pickups){
    if(!allowed.has(p.type))continue;
    const isCash=p.type.startsWith('Money'),id=p.type+':'+p.position.join(',');
    const prototype=p.type==='LevelPickup'?careerProfile.itemPrototype:pickupModels.pickupTypes[p.type],spinRate=prototype.spinPerFrame*30*Math.PI/2048;
    let mesh=prototypes.get(p.type);if(mesh)mesh=mesh.clone(true);else{mesh=new THREE.Group();meshFrom(p.type==='LevelPickup'?objectsData:pickupModels,mesh,false,{only:prototype.object,offset:prototype.offset});prototypes.set(p.type,mesh);}
    const position=bowlCurve?.map(p.position)||p.position;mesh.position.fromArray(position).multiplyScalar(SCALE);scene.add(mesh);
    const haloColor=p.type==='LevelPickup'?0x80d8ff:0xffdb45;if(!haloMaterials.has(haloColor))haloMaterials.set(haloColor,new THREE.MeshBasicMaterial({color:haloColor}));const halo=new THREE.Mesh(haloGeometry,haloMaterials.get(haloColor));halo.rotation.x=Math.PI/2;halo.position.copy(mesh.position);scene.add(halo);
    const collected=isCash&&cashCollected.has(id);mesh.visible=halo.visible=!collected;
    pickups.push({...p,position,id,mesh,halo,spinRate,base:mesh.position.clone(),collected});
  }
}
function makeRails(){
  rails=buildRailSegments(triggers.rails);if(bowlCurve){rails=bowlCurve.rails(rails);bowlCurve.releaseCache();}
  railLibrary=rails.slice();
}
const shadow=new PosedSkaterShadow({contactShadows:isMarseille}),lipRootOffset=new THREE.Vector3();scene.add(shadow);
function resetSkaterAnimation(){
  bailScript?.reset();boardHidden=false;setSkaterBoard(avatar,true);
  balanceController.reset();
  physics.setCharacter(selectedCharacter);applyStatSettings();
  physics.stanceMirrored=naturalStance();stanceScore.reset();lastLandedAt=elapsed;
  lipRootOffset.set(0,0,0);
  physics.kick.interrupt();
  grabAnimation.reset();
  grindMaterial=0;grindSparks=false;
  cameraRig.reset();cameraViews.reset();effects.reset();
  cameraOrbit.reset();restoreArcadeCamera();
  controlProfile.reset();
  stanceSwitch.reset();fakieVisualOffset=0;
  trickInput.reset();
  trickScript?.reset();
  ollieInput.reset();animClock=0;ollieAnimation=0;landingAnimation=0;
  landingClip='landing';landingDuration=.35;landingStart=0;
  trickClip=null;trickAnimationTime=0;flipTime=0;grabTime=0;trickCooldown=0;
  manualActive=false;manualTime=0;grindTime=0;airHeading=physics.heading;
  activeClip='';previousPose=null;displayPose=null;clipBlend=1;lastSkinMeshes=null;lastSkinClip=null;
  networkPose={clip:'ride',phase:0,loop:true};
  visualUp.copy(skaterSupportUp(physics,worldUp));
}
function respawn(name='Start'){
  noticeTime=0;$('notice').textContent='';$('notice').classList.remove('visible');$('balance').hidden=true;
  rollbackComboHistory();
  rules?.clearAttempt();
  const start=triggers.restarts.find(r=>r.name===name)||triggers.restarts[0];physics.respawn(new THREE.Vector3(...(bowlCurve?.map(start.position)||start.position)).multiplyScalar(SCALE),Math.PI-start.angles[1]*Math.PI/2048);
  // Spawn on the original roll-in, heading toward the park.
  if(name==='Start'&&isHangar)physics.heading=Math.PI;
  arcadeCamera.reset(physics.heading);
  resetSkaterAnimation();
  camera.position.copy(physics.position).add(new THREE.Vector3(0,4,9));camera.lookAt(physics.position.clone().add(new THREE.Vector3(0,1.6,0)));
  combo=0;multiplier=0;trickNames=[];landDelay=0;manualTime=0;grindTime=0;manualActive=false;balance=0;fallTime=0;previousInput={};resetCount++;updateCombo();safePosition.copy(physics.position);safeHeading=physics.heading;bailTimer=0;trickClip=null;
}
function restartRun(){
  skatingReplay.clear();
  scoreQueue.clear();scoreQueue.history.reset();
  total=0;remaining=120;elapsed=0;runBestCombo=0;firstOllie=false;
  resetLevel();
  for(const p of pickups){p.collected=p.type.startsWith('Money')&&cashCollected.has(p.id);p.mesh.visible=p.halo.visible=!p.collected;}
  $('pause-title').textContent='PAUSED';$('pause-copy').textContent='Take a breather.';$('resume-button').hidden=false;
  respawn();running=true;paused=false;showPause(false);notify(mapName+' · '+(mode==='free'?'FREE SKATE':'2-MINUTE RUN'));
  trickInput.unlocked=mode==='free';if(mode!=='free')trickInput.override=trickInput.manualOverride=trickInput.grindOverride=null;
}
function start(){if(!ready||characterLoading||!skaterMeshes.length||running)return;initAudio();music?.start();$('start-screen').hidden=true;$('hud').hidden=$('footer').hidden=false;$('touch').hidden=!matchMedia('(pointer:coarse)').matches;restartRun();$('game').focus({preventScroll:true});if($('online-enabled').checked)multiplayer.connect($('skater-name').value);}
function showPause(value){paused=value;$('pause-screen').hidden=!value;if(value){controlProfile.reset();ollieInput.reset();trickInput.reset();originalAudio?.pause();}}
function updateCombo(){
  if(!multiplier)scoreQueue.clear();else {scoreQueue.refresh();combo=scoreQueue.baseScore();multiplier=scoreQueue.entries.length;trickNames=scoreQueue.labels();}
  $('combo-score').textContent=combo?`${Math.round(combo).toLocaleString()} × ${chainMultiplier(Math.max(1,multiplier))}`:'';
  $('combo-name').textContent=trickNames.slice(-5).join(' + ');
}
function addTrick(name,points,lock=0){
  const switched=!!physics.stanceMirrored!==!!trickBank.skaters[selectedCharacter].naturalMirrored;
  scoreQueue.manual=!!trickScript?.manual;scoreQueue.noSpin=!!trickScript?.noSpin;
  scoreQueue.scoreBoost=!!stanceScore.value;scoreQueue.add(name,points,{lock,switched});multiplier=scoreQueue.entries.length;bankTime=0;$('combo-bank').textContent='';updateCombo();sound('trick');
}
function holdTrick(points){scoreQueue.hold(points);combo=scoreQueue.baseScore();}
function finishSpinRun(){
  scoreQueue.land(physics.lastLandingQuality);
  if(soundEnabled)for(const cue of landingQualitySounds(scoreQueue))originalAudio?.play('trick-'+cue.alias,cue.volume/16383,cue.pitch);
  const spins=scoreQueue.spinCounter,last=scoreQueue.entries.at(-1);
  if(spins&&(!last||last.lock!==0)&&(scoreQueue.oldState!==2||spins>1))addTrick('Ollie',-spins*50);
  // The browser permits a short manual-link window before banking. Freeze the
  // landed run during that window; the next air must not overwrite its spins.
  if(scoreQueue.entries.at(-1)?.lock===0)scoreQueue.entries.at(-1).lock=1;
  if(multiplier)updateCombo();scoreQueue.spinCounter=0;scoreQueue.tally=0;
}
function playTrickAnimation(name,released=false){grabAnimation.reset();flipTime=0;grabTime=0;trickClip=animations.clips.find(c=>c.name===name);trickAnimationTime=0;if(trickClip.grab)grabAnimation.start(trickClip,released);}
function finishAirAnimation(){if(trickScript){trickScript.commitTransition();processTrickEvents();trickScript.reset();}grabAnimation.reset();trickClip=null;trickAnimationTime=0;flipTime=0;grabTime=0;ollieAnimation=0;trickCooldown=0;}
function processTrickEvents(){
  let lipEnded=false;
  for(const event of trickScript.drain()){
    if(event.type==='award'){addTrick(event.name,event.points,event.lock);if(physics.grind&&trickScript.kind==='grind'){grindName=event.name;physics.grind.sliding=/slide/i.test(event.name);}}
    if(event.type==='hold'&&multiplier&&!(trickScript.manual||trickScript.kind==='manual'||trickScript.kind==='grind'&&!trickScript.lip))holdTrick(event.points);
    if(event.type==='sound'&&soundEnabled)originalAudio?.play('trick-'+event.alias,event.volume/16383,event.pitch);
    if(event.type==='lip-start'){physics.beginLip();fakieVisualOffset=0;stanceSwitch.reset();lipRootOffset.set(0,0,0);ollieInput.reset();}
    if(event.type==='lip-end'){const root=skaterRootPosition(physics.position,physics.normal,true);physics.endLip(event);lipRootOffset.copy(root).sub(skaterRootPosition(physics.position,physics.normal));lipEnded=true;}
    if(event.type==='bail')bail('LIP HOLD TOO LONG',event.number);
    if(event.type==='heading')physics.heading+=event.angle;
    if(event.type==='mirror'){physics.stanceMirrored=!physics.stanceMirrored;previousPose=null;displayPose=null;activeClip='';clipBlend=1;}
  }
  if(lipEnded&&physics.grounded){const dot=physics.velocity.x*Math.sin(physics.heading)+physics.velocity.z*Math.cos(physics.heading);physics.speed=Math.sign(dot)*physics.velocity.length();}
}
function updateTrickScript(dt,input){
  if(!trickScript?.playing){if(['manual','grind','lip'].includes(trickScript?.kind))trickClip=null;return;}
  Object.assign(trickScript.context,{state:physics.lip?8:physics.wallride?5:physics.grind?4:physics.grounded?0:physics.vertGuide?2:1,lipBalance:physics.stats.lipBalance,speedUnits:Math.abs(physics.speed)*80/30,crouched:!!input.crouch});
  trickScript.advance(dt,!!input[trickScript.action]);
  if(!trickScript.active)trickScript.commitTransition();
  if(physics.grind&&trickScript.kind==='grind'){physics.grind.facing=trickScript.railFlip;grindSparks=trickScript.sparks;}
  processTrickEvents();trickClip=trickScript.playing?trickScript.clip:null;trickAnimationTime=trickScript.playback?.time??0;
}
function bank(){
  if(!multiplier)return;combo=scoreQueue.baseScore();const amount=chainScore(combo,Math.max(1,multiplier));total+=amount;runBestCombo=Math.max(runBestCombo,amount);
  physics.special.land(amount,multiplier>0);
  if(soundEnabled)for(const cue of comboSoundCues(amount,{map:mapId}))originalAudio?.play('trick-'+cue.alias,cue.volume/16383,cue.pitch);
  high=Math.max(high,total);save();$('combo-bank').textContent=`+ ${amount.toLocaleString()}  LANDED`;$('combo-bank').className='banked';bankTime=2.6;
  rules.bank(scoreQueue.entries.map(entry=>entry.name));processLevelEvents();
  combo=0;multiplier=0;trickNames=[];updateCombo();sound('bank');
  checkGoals();
}
function checkGoals(){
  for(const row of careerProfile.goals)if(row.kind===0&&total>=row.value)goal('score'+row.value);
  if(goalDefs.length&&completed.size>=goalDefs.length-1&&pickups.filter(p=>cashValue(p.type)).every(p=>cashCollected.has(p.id)))goal('cash');
}
function processBailEvents(){
 let recovered=false;
 for(const event of bailScript.drain()){
  if(event.type==='sound'&&soundEnabled)originalAudio?.play('trick-'+event.alias,event.volume/16383,event.pitch);
  if(event.type==='board'){boardHidden=!event.visible;if(setSkaterBoard(avatar,event.visible))shadow.elapsed=shadow.interval;}
  if(event.type==='mirror')physics.stanceMirrored=!physics.stanceMirrored;
  if(event.type==='heading')physics.heading+=event.angle;
  if(event.type==='freeze')physics.bailFrozen=!!event.value;
  if(event.type==='friction')physics.bailFriction=event.value;
  if(event.type==='gravity')physics.bailGravity=event.value;
  if(event.type==='velocity'){const unit=4096*80/30;physics.velocity.set(event.raw[0]/unit,-event.raw[1]/unit,event.raw[2]/unit);}
  if(event.type==='side-step')physics.position.add(new THREE.Vector3(Math.cos(physics.heading),0,-Math.sin(physics.heading)).multiplyScalar(event.value/80));
  if(event.type==='recover')recovered=true;
 }
 if(recovered){bailTimer=0;physics.resetBailPhysics();physics.velocity.set(0,0,0);physics.speed=0;physics.kick.reset(physics.stats.speed);physics.kick.lockout=4;physics.jumpLock=4/30;previousInput={};balanceController.reset();stanceScore.reset();lastLandedAt=elapsed;boardHidden=false;setSkaterBoard(avatar,true);bailScript.reset();if(physics.grounded){safePosition.copy(physics.position);safeHeading=physics.heading;}}
}
function bail(message='BAIL',selector=0){
  if(bailTimer>0)return;
  balanceController.reset();balance=0;$('balance').hidden=true;
  rollbackComboHistory();
  const playback=bailPlayback(animations.clips,message);bailClip=playback.name;bailDuration=playback.duration;
  const velocity=physics.velocity.clone();
  physics.beginBail();
  trickScript?.reset();
  stanceSwitch.reset();
  trickClip=null;trickAnimationTime=0;trickCooldown=0;ollieAnimation=landingAnimation=0;lipRootOffset.set(0,0,0);airHeading=physics.heading;
  grabAnimation.reset();
  trickInput.reset();
  ollieInput.reset();
  if(combo){$('combo-bank').textContent='COMBO LOST';$('combo-bank').className='';bankTime=2;}
  combo=0;multiplier=0;trickNames=[];rules.clearAttempt();updateCombo();notify(message);bailTimer=bailDuration;physics.grind=null;physics.speed=0;manualActive=false;flipTime=0;grabTime=0;
  if(bailScript?.start(selector,velocity.toArray(),{mirrored:physics.stanceMirrored,naturalMirrored:naturalStance(),backwards:velocity.x*Math.sin(physics.heading)+velocity.z*Math.cos(physics.heading)<0,speedUnits:velocity.length()*80/30,crouched:!!previousInput.crouch,push:!!previousInput.push})){physics.nativeBail=true;physics.velocity.copy(velocity);physics.velocity.y=Math.min(0,physics.velocity.y);bailTimer=1;processBailEvents();}else sound('bail');
}
function readInput(dt=1/60){
  const pressed=k=>!!(keys[k]||touch[k]);
  const pads=navigator.getGamepads?.()||[];let pad=null;for(const p of pads)if(p?.connected){pad=p;break;}
  const input=controlProfile.read({pressed,pad,heading:physics?.heading??arcadeCamera.reference,grounded:!!physics?.grounded,attached:!!(physics?.grounded||physics?.grind||physics?.lip||physics?.wallride),reference:viewHeading(camera.quaternion,physics?.heading??arcadeCamera.reference),cameraOffset:cameraOrbit.yaw*cameraOrbit.weight,cameraRelative:cameraViews.mode==='thps',enabled:running&&!paused&&!trickScript?.noSpin});
  if(pad){
    const look=readCameraStick(pad.axes);input.cameraX=look.x;input.cameraY=look.y;
    const b=i=>!!pad.buttons[i]?.pressed;let ax=pad.axes[0]||0,ay=pad.axes[1]||0;
    if(ready&&!running&&$('tricks-screen').hidden&&$('stats-screen').hidden&&$('music-screen').hidden&&$('effects-screen').hidden){
      const direction=b(15)||b(5)||ax>.6?1:b(14)||b(4)||ax<-.6?-1:0;
      if(direction&&direction!==edges.characterDirection){const select=$('character-select'),options=[...select.options],index=options.findIndex(o=>o.value===select.value);select.value=options[(index+direction+options.length)%options.length].value;chooseCharacter(select.value);}
      edges.characterDirection=direction;
    }
    if(b(9)&&!edges.padPause){if(closeSettings()){}else if(!$('tricks-screen').hidden)$('tricks-screen').hidden=true;else if(!running)start();else if(remaining>0||mode==='free')showPause(!paused);}edges.padPause=b(9);
    if(b(1)&&!edges.padTricksBack){if(!closeSettings())$('tricks-screen').hidden=true;}edges.padTricksBack=b(1);
    if(b(8)&&!edges.padReset&&running)respawn();edges.padReset=b(8);
    if(b(11)&&!b(10)&&!edges.padCamera&&ready&&$('tricks-screen').hidden&&$('stats-screen').hidden&&$('music-screen').hidden&&$('effects-screen').hidden)toggleCameraView();edges.padCamera=b(11);
    $('pad-state').textContent='CONTROLLER';
  }else{edges.characterDirection=0;edges.padCamera=false;$('pad-state').textContent=matchMedia('(pointer:coarse)').matches?'TOUCH':'KEYBOARD';}
  return input;
}
const keymap={KeyW:'push',ArrowUp:'push',KeyS:'brake',ArrowDown:'brake',KeyA:'left',ArrowLeft:'left',KeyD:'right',ArrowRight:'right',Space:'jump',KeyJ:'flip',KeyK:'grab',KeyL:'grind',KeyI:'manual',KeyN:'nollie',KeyX:'kick',KeyZ:'skid',KeyQ:'fakie',ShiftLeft:'hardBrake',ShiftRight:'hardBrake',KeyT:'transfer'};
addEventListener('keydown',e=>{
  if(e.code==='Escape'&&closeSettings()){e.preventDefault();return;}
  if(!$('stats-screen').hidden||!$('music-screen').hidden||!$('effects-screen').hidden)return;
  if(e.code==='Escape'&&!$('tricks-screen').hidden){e.preventDefault();$('tricks-screen').hidden=true;return;}
  if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement||e.target instanceof HTMLTextAreaElement){if(e.code==='Enter'&&!running&&ready)start();return;}
  if(keymap[e.code]){e.preventDefault();keys[keymap[e.code]]=true;}
  if(e.repeat)return;
  if(e.code==='Enter'){if(!running&&ready)start();else if(paused&&(remaining>0||mode==='free'))showPause(false);}
  if((e.code==='Escape'||e.code==='KeyP')&&running&&(remaining>0||mode==='free'))showPause(!paused);
  if(e.code==='KeyR'&&running){respawn();notify('BACK TO ROLL-IN');}
  if(e.code==='KeyV')toggleCamera();
  if(e.code==='KeyC')toggleCameraView();
});
addEventListener('keyup',e=>{if(keymap[e.code]){keys[keymap[e.code]]=false;if($('stats-screen').hidden&&$('music-screen').hidden&&$('effects-screen').hidden)e.preventDefault();}});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;for(const k in touch)touch[k]=false;if(running&&!paused)showPause(true);});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)showPause(true);});
for(const button of document.querySelectorAll('[data-key]')){
  const set=v=>{touch[button.dataset.key]=v;button.classList.toggle('pressed',v);};
  button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);set(true);});button.addEventListener('pointerup',()=>set(false));button.addEventListener('pointercancel',()=>set(false));
}
$('start-button').onclick=start;$('pause-button').onclick=()=>showPause(true);$('resume-button').onclick=()=>showPause(false);$('restart-button').onclick=restartRun;$('reset-button').onclick=()=>{respawn();showPause(false);};
$('save-replay').onclick=()=>{
  const version=$('build-version').textContent.replace(/^v/,'');
  const data=skatingReplay.export(mapId,version),url=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'}));
  const link=document.createElement('a');link.href=url;link.download=`thps2-${mapId}-${version}-replay.json`;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
};
$('camera-button').onclick=toggleCamera;$('camera-view-button').onclick=toggleCameraView;$('camera-view-select').onchange=()=>setCameraView($('camera-view-select').value);$('cinematic-camera-button').onclick=()=>setCameraView(cameraViews.mode==='cinematic'?'normal':'cinematic');
$('sound-button').onclick=()=>{if(!originalAudio?.ready){initAudio();return;}soundEnabled=!soundEnabled;originalAudio.mute(!soundEnabled);$('sound-button').textContent='Sound effects: '+(soundEnabled?'on':'off');};
$('online-button').onclick=()=>{if(!multiplayer)return;if(multiplayer.room){multiplayer.leave();$('online-button').textContent='Join level session';}else{multiplayer.connect($('skater-name').value);$('online-button').textContent='Leave level session';}};
$('players-button').onclick=()=>{$('players').hidden=!$('players').hidden;};$('close-players').onclick=()=>{$('players').hidden=true;};
$('map-select').onchange=()=>{const url=new URL(location.href);url.searchParams.set('map',$('map-select').value);location.href=url.href;};
$('graphics-select').onchange=()=>{const url=new URL(location.href);url.searchParams.set('graphics',$('graphics-select').value);location.href=url.href;};
$('controls-select').onchange=()=>{if(running)return;rememberArcadeCamera(0,true);controlProfile.setMode($('controls-select').value);cameraOrbit.reset();restoreArcadeCamera();updateControlLabels();try{localStorage.setItem(controlStorageKey,controlProfile.mode);}catch{}};
function updateControlLabels(){
  const arcade=controlProfile.mode==='720';$('controls-select').value=controlProfile.mode;
  $('controls-copy').textContent=arcade?'Point to steer on the ground or in the air. Circle the stick for spins. X kicks; RT flips; LT grabs; B brakes. R3 / C cycles zoom. The camera keeps its angle; the right stick adjusts it.':'Up or X pushes, Down or B brakes, Left/Right steer and spin. RT flips; LT grabs. Hold Up before the lip to roll over it.';
  $('steer-label').textContent=arcade?'Point in the direction you want to travel':'Push, brake & steer';$('kick-key').textContent=arcade?'X / X':'W / ↑ / X';$('flip-key').textContent='J / RT';$('spin-key').textContent=arcade?'POINT / CIRCLE LEFT STICK':'HOLD LEFT / RIGHT';
  $('trick-input-help').textContent='Directions follow the stick. Use J / RT for flip and K / LT for grab. Press repeated directions separately. Hold N / L3 with a flip for its nollie variant. Up → Down starts a manual; Down → Up starts a nose manual. L3 + R3, I or the touch Manual button also holds a manual. Brake or ollie to exit.';
  $('desktop-help').textContent=arcade?'X kick · WASD point · SPACE ollie · J flip · K grab · L grind · Shift brake · T transfer':'W push · A/D steer/spin · SPACE ollie · J flip · K grab · L grind · S brake';
  $('movement-help').textContent='Hold jump, then release at the lip to boost an air. '+(arcade?'Use T before takeoff to transfer.':'Hold Up before takeoff to transfer.')+' Weave left and right for a half-kick speed boost. Directions in the air are for tricks. Ollie diagonally toward a wall and hold L / Y to wallride; hold and release jump to wallie off. Grinds and manuals use fixed scores without balance. Steer into the ramp to leave coping. Release a grab before landing. LB + RB / L1 + R1 / Z: slide to stop. Push a new direction to cancel a skid. Double-tap LB / L1 / Q or RB / R1 for opposite rolling 360s. Original gameplay parity is still in progress.';
  $('touch').dataset.controls=controlProfile.mode;$('touch-kick').hidden=$('touch-brake').hidden=!arcade;
  for(const b of document.querySelectorAll('[data-key="push"]'))b.textContent=arcade?'▲':'PUSH';for(const b of document.querySelectorAll('[data-key="brake"]'))b.textContent=arcade?'▼':'BRAKE';
}
function applyRenderQuality(){
  frameBudget.reset(renderMode);parkContact?.quality(renderMode);renderer.shadowMap.enabled=shadows!=='off';renderer.shadowMap.needsUpdate=true;
  for(const id of ['render-select','pause-render-select'])$(id).value=renderMode;
  for(const id of ['shadows-select','pause-shadows-select'])$(id).value=shadows;
  $('fps-button').textContent='FPS counter: '+(fpsVisible?'on':'off');$('performance-hud').hidden=!fpsVisible;
  shadow.interval=0;shadow.elapsed=1;if(multiplayer)multiplayer.shadows=shadows;
  const mapSize=renderMode==='high'?2048:1024,lampSize=renderMode==='high'?512:256;
  if(atmosphere){for(const light of [atmosphere.sun,...(atmosphere.lamps?.entries||[]).map(e=>e.light)]){const size=light===atmosphere.sun?mapSize:lampSize;if(light.shadow.mapSize.x!==size){light.shadow.map?.dispose();light.shadow.map=null;light.shadow.mapSize.set(size,size);light.shadow.needsUpdate=true;}}}
  const anisotropy=Math.min(renderMode==='high'?8:renderMode==='performance'?2:4,renderer.capabilities.getMaxAnisotropy());for(const t of textures.values())if(t.anisotropy!==anisotropy){t.anisotropy=anisotropy;t.needsUpdate=true;}
  try{localStorage.setItem(renderSettingsKey,JSON.stringify({rendering:renderMode,shadows,fps:fpsVisible,effects:effectSettings}));}catch{}
}
for(const id of ['render-select','pause-render-select'])$(id).onchange=()=>{renderMode=renderingMode($(id).value);applyRenderQuality();};
for(const id of ['shadows-select','pause-shadows-select'])$(id).onchange=()=>{shadows=shadowMode($(id).value);applyRenderQuality();};
$('fps-button').onclick=()=>{fpsVisible=!fpsVisible;applyRenderQuality();};
$('weather-refresh').onclick=()=>weather?.refresh();
function applyEffects(){
 effects.configure(effectSettings);setMaterialLighting(effectSettings.lighting,materials);
 if(ready&&selectedCharacter==='hawk'&&!!skaterData?.smoothed!==(effectSettings.skater==='smooth'))chooseCharacter(selectedCharacter);
 for(const name of ['motion','bloom','colour','vignette','flare','lighting','occlusion','lens','skater'])$(name+'-select').value=effectSettings[name];
 try{localStorage.setItem(renderSettingsKey,JSON.stringify({rendering:renderMode,shadows,fps:fpsVisible,effects:effectSettings}));}catch{}
}
for(const id of ['effects-button','pause-effects'])$(id).onclick=()=>openSettings('effects-screen');
for(const name of ['motion','bloom','colour','vignette','flare','lighting','occlusion','lens','skater'])$(name+'-select').onchange=()=>{effectSettings=graphicsEffects({...effectSettings,[name]:$(name+'-select').value});applyEffects();};
$('effects-reset').onclick=()=>{effectSettings=graphicsEffects();applyEffects();};$('close-effects').onclick=()=>{$('effects-screen').hidden=true;};

function applyStatSettings(){if(physics)physics.setStatAbilities(mode==='free'?freeStats.get(physics.characterStats.character):null);}
function updateStatControls(){
  for(const id of ['stats-button','pause-stats'])$(id).disabled=mode!=='free';
  $('stats-character').textContent=characters?.roster.find(c=>c.id===selectedCharacter)?.name||selectedCharacter;
  const values=freeStats.get(selectedCharacter);for(let i=0;i<FREE_STAT_NAMES.length;i++){$('stat-'+i).value=values[i];$('stat-'+i).disabled=mode!=='free'||i===5;$('stat-value-'+i).textContent=i===5?'Fixed':values[i];}
}
function openSettings(id){if(running&&!paused)showPause(true);$(id).hidden=false;}
function closeSettings(){for(const id of ['stats-screen','music-screen','effects-screen'])if(!$(id).hidden){$(id).hidden=true;return true;}return false;}
for(const id of ['stats-button','pause-stats'])$(id).onclick=()=>{if(mode!=='free')return;updateStatControls();openSettings('stats-screen');};
$('close-stats').onclick=()=>{$('stats-screen').hidden=true;};
for(let i=0;i<FREE_STAT_NAMES.length;i++)$('stat-'+i).oninput=()=>{if(mode!=='free'||i===5)return;const values=freeStats.get(selectedCharacter);values[i]=Number($('stat-'+i).value);freeStats.set(selectedCharacter,values);applyStatSettings();updateStatControls();};
$('reset-stats').onclick=()=>{if(mode!=='free')return;freeStats.reset(selectedCharacter);applyStatSettings();updateStatControls();};
function updateMusicControls(){
  const track=music?.track;for(const id of ['music-toggle','music-next','music-previous','music-volume','music-track-select'])$(id).disabled=!track;
  if(!track)return;$('music-track-select').value=track.id;$('music-volume').value=Math.round(music.volume*100);$('music-volume-value').textContent=Math.round(music.volume*100)+'%';$('music-toggle').textContent=music.playing?'Pause music':'Play music';
  $('music-status').textContent=(music.error?'Track could not load. Choose another or try Play.':music.blocked?'Press Play to start music.':music.playing?'Playing: '+track.title:'Ready: '+track.title);
}
async function initMusic(load){
  try{const playlist=await load('assets/music/playlist.json');music=new MusicPlaylist({tracks:playlist.tracks,audio:$('music-audio'),storage:localStorage,key:params.has('qa')?'thps2-music-qa':'thps2-music',url:releaseAssetUrl,onChange:updateMusicControls});$('music-track-select').replaceChildren(...playlist.tracks.map(track=>{const option=document.createElement('option');option.value=track.id;option.textContent=track.title;return option;}));updateMusicControls();}
  catch{$('music-status').textContent='Playlist could not load. Reload to try again.';updateMusicControls();}
}
for(const id of ['music-button','pause-music'])$(id).onclick=()=>openSettings('music-screen');
$('close-music').onclick=()=>{$('music-screen').hidden=true;};$('music-toggle').onclick=()=>music?.toggle();$('music-next').onclick=()=>music?.next();$('music-previous').onclick=()=>music?.previous();$('music-track-select').onchange=()=>music?.select($('music-track-select').value);$('music-volume').oninput=()=>music?.setVolume(Number($('music-volume').value)/100);
$('tricks-button').onclick=()=>{showTricks();};$('pause-tricks').onclick=()=>{showTricks();};$('close-tricks').onclick=()=>{$('tricks-screen').hidden=true;};
function showTricks(){
  if(!trickBank)return;if(running&&!paused)showPause(true);
  const labels={1:'↑',2:'↓',3:'←',4:'→',5:'↖',6:'↗',7:'↙',8:'↘',9:'Grab / LT',10:'Flip / RT',12:'Grind / Y'};
  const nativeRows=trickBank.keyTables[trickBank.skaters[selectedCharacter].index];
  const moves=trickBank.catalog.filter(row=>['air','manual','grind','lip'].includes(row.kind)&&(row.automatic||mode==='free'||nativeRows.some(k=>k.script===row.script)));
  $('trick-list').replaceChildren(...moves.map(row=>{
    const item=document.createElement('li'),name=document.createElement('strong'),keys=document.createElement('span'),button=document.createElement('button');
    name.textContent=(row.kind==='air'?'':row.kind.toUpperCase()+' · ')+row.name+(row.special?' · SPECIAL':'');keys.textContent=row.automatic?(row.buttons.length?row.buttons.map(b=>labels[b]||b).join(' → ')+' · approach decides side':'Approach + direction + Grind'):row.binding==='lip-button'?'L / Y · equip, then hold at coping':row.binding==='manual-button'?'L3 + R3 / I / touch Manual · equip, then hold':row.buttons.map(b=>labels[b]||b).join(' → ');button.textContent=(row.kind==='manual'?trickInput.manualOverride:['grind','lip'].includes(row.kind)?trickInput.grindOverride:trickInput.override)?.script===row.script?'Equipped':'Use this input';
    if(row.automatic){button.textContent='Chosen by approach';button.disabled=true;}
    button.onclick=()=>{if(row.automatic)return;if(row.kind==='manual')trickInput.manualOverride=row;else if(['grind','lip'].includes(row.kind))trickInput.grindOverride=row;else trickInput.override=row;trickInput.reset();showTricks();};item.replaceChildren(name,keys,button);return item;
  }));
  $('trick-copy').textContent=mode==='free'?'All air, manual, grind and lip moves are unlocked. Equip a move to give it priority when inputs overlap. Specials still require a filled Special meter.':'Your skater’s original air, manual, grind and lip inputs. Specials require a filled Special meter.';
  $('tricks-screen').hidden=false;
}
$('skater-name').onchange=()=>{try{localStorage.setItem(nameStorageKey,$('skater-name').value.slice(0,24));}catch{}};
$('character-select').onchange=()=>chooseCharacter($('character-select').value);
$('goals-button').onclick=()=>{$('goals').hidden=false;};$('close-goals').onclick=()=>{$('goals').hidden=true;};
for(const b of document.querySelectorAll('[data-mode]'))b.onclick=()=>{mode=b.dataset.mode;applyStatSettings();updateStatControls();for(const x of document.querySelectorAll('[data-mode]'))x.classList.toggle('selected',x===b);};
function simulate(dt,input){
  elapsed+=dt;if(mode==='session')remaining=Math.max(0,remaining-dt);
  fakieVisualOffset=Math.min(0,fakieVisualOffset+Math.PI*4*dt);
  stanceSwitch.update(dt);
  if(bailTimer>0){
    const before=skatingSnapshot(physics);physics.stepBail(dt);skatingReplay.record({},before,physics,dt,'bail');
    if(bailScript?.active){bailScript.advance(dt,{state:physics.grounded?0:1,speedUnits:physics.velocity.length()*80/30,crouched:!!input.crouch,push:!!input.push});processBailEvents();if(levelLimits.outside(physics.position))respawn();}
    else{bailTimer-=dt;if(bailTimer<=0){physics.respawn(safePosition,safeHeading);resetSkaterAnimation();balance=0;previousInput={};}}return;
  }
  updateStanceScore(input);
  input=ollieInput.update(input,dt,physics.grounded||!!physics.grind||!!physics.wallride,physics.jumpChargeSeconds);
  if(trickScript?.manual){
    const shortcutReleased=trickScript.manualHoldButton&&!input.manual;
    if(input.jump||!physics.grounded)trickScript.exitManual(true);
    else if((input.manualExit??input.brake)||Math.abs(physics.speed)<2||shortcutReleased||(!trickScript.manualHoldButton&&input.manual&&!previousInput.manual))trickScript.exitManual(false);
    processTrickEvents();
  }
  updateTrickScript(dt,input);
  const wasVert=!!physics.vertGuide,wasGround=physics.grounded,wasGrind=!!physics.grind,wasLip=!!physics.lip,wasWallRide=!!physics.wallride;
  const from=physics.position.toArray(),triggerFrom=skaterCollisionPosition(physics).toArray();
  const replayBefore=skatingSnapshot(physics);
  const ridingInput=trickScript?.manual?{...input,manual:true,brake:input.manualExit??input.brake}:input;
  const animationInput={...ridingInput,spinRun:scoreQueue.currentSpinRun(),animationClip:trickScript?.playing?trickScript.clip.index:animations.clips.find(c=>c.name===activeClip)?.index??0,flipAfter:!!trickScript?.flipAfter,rotateAfter:!!trickScript?.rotateAfter};
  const lipSurface=physics.vertGuide||physics.groundFace&&(physics.groundFace.surface&32)&&Math.abs(physics.groundFace.normal.y)<.9&&Math.abs(physics.normal.y)<.9&&physics.velocity.y>0;
  const wantsLip=!!lipSurface&&trickInput.peekGrind(input,dt,physics.special.active)?.kind==='lip';
  const motionInput=trickScript?.noSpin?{...animationInput,copingCatch:!!lipSurface,lipOnly:wantsLip,nativeAir:false,spinRate:0,aimHeading:undefined}:{...animationInput,copingCatch:!!lipSurface,lipOnly:wantsLip};
  physics.step(dt,motionInput);
  if(replayBefore.stanceMirrored!==physics.stanceMirrored){stanceSwitch.reset();previousPose=null;displayPose=null;activeClip='';clipBlend=1;}
  skatingReplay.record(motionInput,replayBefore,physics,dt);
  const air=!physics.grounded&&!physics.grind&&!physics.lip&&!physics.wallride;
  scoreQueue.oldState=wasGround?0:wasGrind?4:wasLip?8:wasWallRide?5:wasVert?2:1;
  scoreQueue.state=physics.grounded?0:physics.grind?4:physics.lip?8:physics.wallride?5:physics.vertGuide?2:1;
  scoreQueue.manual=!!trickScript?.manual;scoreQueue.noSpin=!!trickScript?.noSpin;
  if((wasGround||wasGrind||wasLip||wasWallRide)&&air){airHeading=Math.hypot(physics.velocity.x,physics.velocity.z)>1?Math.atan2(physics.velocity.x,physics.velocity.z):physics.heading;if(!wasWallRide)scoreQueue.takeoff();}
  if((air||(!wasGround&&!wasGrind&&!wasLip&&!wasWallRide))&&!trickScript?.noSpin)scoreQueue.rotate(physics.inputSpinDelta||0);
  scoreQueue.refresh();if(multiplier)combo=scoreQueue.baseScore();
  const physicsEvents=physics.events.splice(0);
  const trick=trickInput.update(input,dt,air,!trickScript?.doingTrick&&!physics.lip,physics.special.active,{grounded:physics.grounded&&!physics.grind,allowManual:Math.abs(physics.speed)>2&&!stanceSwitch.active});
  if(wasGrind&&!physics.grind&&trickScript?.kind==='grind'){
    if(physicsEvents.includes('ollie')){trickScript.leaveGrind(true);processTrickEvents();}else{trickScript.reset();finishAirAnimation();}trickClip=trickScript.playing?trickScript.clip:null;trickAnimationTime=trickScript.playback?.time??0;
  }
  for(const event of physicsEvents){
    if(event==='skid-start'){stanceSwitch.reset();fakieVisualOffset=0;}
    if(event==='grind-drop-in'){finishAirAnimation();finishSpinRun();scoreQueue.oldState=4;scoreQueue.state=0;scoreQueue.manual=false;lastLandedAt=elapsed;landDelay=.22;grindTime=0;grindName='';}
    if(event==='fakie-chain'){const clip=animations.clips.find(c=>c.name==='stance-switch');stanceSwitch.chain(stancePoseYaw(displayPose?.[0]??samplePose(clip,stanceSwitch.time,false)[0]));}
    if(event==='fakie'){
      if(wasGround&&physics.grounded&&!physics.grind){
        stanceSwitch.start(physics.stanceLeft?1:-1);
        const cue=retailStanceSwitch({random:Math.floor(Math.random()*128)});sound(cue.sound===0xae?'stance-switch-a':'stance-switch-b');
      }else fakieVisualOffset-=Math.PI;
    }
    if(event==='wallride-start'){if(trickScript&&!trickScript.canLand){bail('TRICK NOT LANDED');continue;}finishAirAnimation();sound('wallride-start');}
    if(event==='wallride-end'){addTrick('Wallride',500,1);scoreQueue.takeoff();}
    if(event==='wallie')addTrick(WALLIE_AWARD.name,WALLIE_AWARD.points,WALLIE_AWARD.lock);
    if(event==='truck-squeak'&&soundEnabled)originalAudio.play('trick-232',8192/16383,0);
    if(event==='ollie'){firstOllie=true;ollieAnimation=.7;sound(wasGrind?'grind-end':'ollie');}
    if(event==='land'||event==='sketchy'){
      lastLandedAt=elapsed;
      if(!physics.grindExitSafe&&!physics.skid&&(trickScript&&!trickScript.canLand||flipTime>.22||!grabAnimation.canLand)){bail('TRICK NOT LANDED');continue;}
      finishAirAnimation();
      sound('land');const landing=landingPlayback(animations.clips,!!input.crouch);landingClip=landing.name;landingStart=landing.start;landingDuration=landing.duration;landingAnimation=landing.duration;
      finishSpinRun();landDelay=.22;
    }
    if(event==='grind'){
      finishAirAnimation();
      const context=railGrindContext(physics,world),direction=input.direction??(input.push?1:input.brake?2:input.turn<-.3?3:input.turn>.3?4:0);
      const request=trickInput.takeGrind(physics.grind.entry.lipHeadOn!==false&&lipEntryEligible(physics.grind.entry))??{kind:'grind',action:'grind',script:trickBank.grindTable[grindTableIndex(context,direction)]};
      grindTime=0;balance=0;grindName='';grindMaterial=physics.grind.rail.type??0;
      trickScript.start(request,{...context,railType:grindMaterial,lipBalance:physics.stats.lipBalance,speedUnits:Math.abs(physics.speed)*80/30,naturalMirrored:trickBank.skaters[selectedCharacter].naturalMirrored,initialClip:14});
      processTrickEvents();grindSparks=trickScript.sparks;
      if(physics.grind){sound('grind');physics.grind.facing=trickScript.railFlip;physics.alignGrindFrame(physics.velocity.clone().normalize(),physics.grind.facing);}
      trickClip=trickScript.clip;trickAnimationTime=trickScript.playback?.time??0;
    }
    if(event==='bail')bail('SIDEWAYS LANDING');
  }
  if(bailTimer>0)return;
  if(!physics.grounded||physics.grind)stanceSwitch.reset();
  if(wasGrind&&!physics.grind&&!physicsEvents.includes('ollie'))sound('grind-end');
  const to=physics.position.toArray();rules.step(dt,{from,to,triggerFrom,triggerTo:skaterCollisionPosition(physics).toArray(),state:scoreQueue.state,manual:!!trickScript?.manual,bail:bailTimer>0,speed:physics.speed,grounded:physics.grounded,grinding:!!physics.grind,grindName,input});processLevelEvents();animateLevel(dt);

  if(trick&&(air||trick.kind==='manual')){
    trickScript.commitTransition();processTrickEvents();
    const initial=animations.clips.find(c=>c.name===activeClip);
    trickScript.start(trick,{state:physics.grounded?0:physics.vertGuide?2:1,fromGround:wasGround,speedUnits:Math.abs(physics.speed)*80/30,crouched:!!input.crouch,mirrored:!!physics.stanceMirrored,naturalMirrored:trickBank.skaters[selectedCharacter].naturalMirrored,backwards:physics.speed<0,nollie:!!input.nollie,initialClip:initial?.index??(physics.grounded?0:14),initialFrame:(networkPose.phase||0)*30});
    trickScript.manualHoldButton=!!trick.holdButton;
    processTrickEvents();trickClip=trickScript.clip;trickAnimationTime=trickScript.playback?.time??0;flipTime=grabTime=0;
  }
  if(physics.grind)grindTime+=dt;
  let manual=!!trickScript?.manual&&physics.grounded&&!physics.grind;
  const upDirection=input.direction===undefined?!!input.push:[1,5,6].includes(input.direction),downDirection=input.direction===undefined?!!input.brake:[2,7,8].includes(input.direction);
  if(manual&&!manualActive){manualTime=0;balance=0;}
  if(manual)manualClip=trickScript.manual===2?'nose-manual':'manual';
  if(manual){manualTime+=dt;landDelay=.2;}
  balanceController.step(dt,{kind:null,grounded:physics.grounded});balance=0;$('balance').hidden=true;
  manualActive=manual;
  if(physics.grounded&&!manual&&Math.abs(physics.normal.y)>.9&&Math.abs(physics.speed)>2){safePosition.copy(physics.position);safeHeading=physics.heading;}
  if(physics.grounded&&!manual&&!physics.grind&&multiplier){landDelay-=dt;if(landDelay<=0)bank();}
  for(const p of pickups){
    if(p.collected)continue;
    if(pickupContact(from,to,p.base)){
      p.collected=true;p.mesh.visible=p.halo.visible=false;rules.collectPickup?.(p);if(!bonusValue(p.type))sound(/^[SKATE]Pickup$/.test(p.type)?'letter':'pickup');
      if(p.type.endsWith('Pickup')&&p.type.length===7){const letters=pickups.filter(x=>/^[SKATE]Pickup$/.test(x.type));const collected=letters.filter(x=>x.collected).map(x=>x.type[0]);notify('S K A T E · '+collected.join(' '));if(collected.length===5)goal('skate');}
      else if(p.type==='LevelPickup'){const n=pickups.filter(x=>x.type==='LevelPickup'&&x.collected).length,count=pickups.filter(x=>x.type==='LevelPickup').length;notify(`${careerProfile.itemLabel} · ${n}/${count}`);if(n===count)goal(isHangar?'wings':'items');}
      else if(cashValue(p.type)){cashCollected.add(p.id);const cash=pickups.filter(x=>cashCollected.has(x.id)).reduce((n,x)=>n+cashValue(x.type),0);notify(`CASH · $${cash} / $${careerProfile.cashTotal}`);}
      else if(bonusValue(p.type)){const points=bonusValue(p.type);addTrick('Bonus '+points,-points,2);if(soundEnabled)originalAudio?.play('pickup',8192/16383,0,{spuPitch:{100:900,200:1114,500:1500}[points]});if(physics.grounded)landDelay=.22;notify('BONUS · '+points);}
      else{notify('SECRET TAPE FOUND');goal('tape');}
      high=Math.max(high,total);save();checkGoals();
    }
  }
  const floor=world.ground(physics.position.x,physics.position.z,physics.position.y+1,-1000);
  if((isMarseille?physics.position.y< -265:levelLimits.outside(physics.position))||!floor&&physics.airtime>2.8){fallTime+=dt;if(fallTime>.3)bail('BACK TO THE PARK');}else fallTime=0;
  flipTime=Math.max(0,flipTime-dt);grabTime=Math.max(0,grabTime-dt);trickCooldown=Math.max(0,trickCooldown-dt);ollieAnimation=Math.max(0,ollieAnimation-dt);landingAnimation=Math.max(0,landingAnimation-dt);
  if(trickClip&&!trickScript?.playing){
    if(grabAnimation.active){
      const heldSeconds=grabAnimation.update(dt,!!input.grab);if(multiplier)holdTrick(heldSeconds*100);
      trickAnimationTime=grabAnimation.time;grabTime=grabAnimation.active?1:0;if(!grabAnimation.active)trickClip=null;
    }else{trickAnimationTime+=dt;if(trickAnimationTime>=trickClip.frameCount/trickClip.fps)trickClip=null;}
  }
  if(remaining<=0&&mode==='session'){bank();showPause(true);$('pause-title').textContent='RUN COMPLETE';$('pause-copy').textContent=`${total.toLocaleString()} points · Best combo ${runBestCombo.toLocaleString()}`;$('resume-button').hidden=true;}
  updateStanceScore(input);previousInput={...input};
}
const worldUp=new THREE.Vector3(0,1,0),visualUp=worldUp.clone();
function cameraObstruction(from,to){
  return world.cameraHit(from,to);
}
function stableCamera(){return controlProfile.mode==='720'&&cameraViews.mode!=='thps'||cameraViews.mode==='cinematic';}
function updateCameraLabels(){const label=CAMERA_VIEWS.find(v=>v.id===cameraViews.mode).label;$('camera-view-button').textContent='Camera: '+label;$('camera-view-select').value=cameraViews.mode;$('camera-button').textContent='Camera height: '+(highCamera?'high':'normal');$('camera-button').hidden=controlProfile.mode==='720';$('cinematic-camera-button').textContent='Cinematic camera: '+(cameraViews.mode==='cinematic'?'on':'off');}
function restoreArcadeCamera(){
 if(controlProfile.mode==='720'){arcadeCameraPreferences.restore(arcadeCamera,cameraOrbit);highCamera=false;}
 updateCameraLabels();
}
function rememberArcadeCamera(dt=0,force=false){if(controlProfile.mode==='720'&&stableCamera())arcadeCameraPreferences.remember(arcadeCamera.reference,cameraOrbit,false,dt,force);}
function toggleCamera(){if(controlProfile.mode==='720'){toggleCameraView();return;}highCamera=!highCamera;cameraOrbit.reset();updateCameraLabels();}
function setCameraView(mode){
 const wasStable=stableCamera(),previous=cameraViews.mode;rememberArcadeCamera(0,true);effects.reset();const origin=avatar?.position.clone();if(origin&&(controlProfile.mode==='720'&&mode!=='thps'||mode==='cinematic'))origin.y+=.8;cameraViews.select(mode,origin);if(previous===cameraViews.mode)return;
 if(controlProfile.mode==='720'&&wasStable!==stableCamera()){cameraOrbit.reset();if(stableCamera())arcadeCameraPreferences.restore(arcadeCamera,cameraOrbit);else cameraRig.reset();}
 if(controlProfile.mode!=='720'&&wasStable!==stableCamera()){const heading=viewHeading(camera.quaternion,physics?.heading??arcadeCamera.reference);cameraOrbit.reset();if(stableCamera())arcadeCamera.reset(heading);}
 updateCameraLabels();
}
function toggleCameraView(){setCameraView(nextCameraView(cameraViews.mode,controlProfile.mode));}
function updateCamera(dt,input={}){
  cameraOrbit.update(dt,{x:input.cameraX||0,y:input.cameraY||0},stableCamera());
  rememberArcadeCamera(dt);if(controlProfile.mode==='720'&&stableCamera())return;
  const inAir=!physics.grounded&&!physics.grind&&!physics.lip&&!physics.wallride,heading=inAir?airHeading:physics.heading+(physics.grounded&&physics.speed< -1?Math.PI:0);
  const up=skaterSupportUp(physics,worldUp);
  cameraRig.step(skaterRootPosition(physics.position,up,!!(physics.lip||physics.wallride)),heading,{dt,up,velocity:physics.velocity,grounded:physics.grounded,grinding:!!(physics.grind||physics.lip||physics.wallride),guide:physics.vertGuide,doingTrick:trickScript?.doingTrick??(trickClip?.grab?grabAnimation.doingTrick:!!trickClip),bailing:bailTimer>0,high:highCamera,cast:cameraObstruction,canTilt:(a,b)=>cameraObstruction(a,b)>=a.distanceTo(b)});
  if(controlProfile.mode==='720'&&cameraViews.mode==='thps'){cameraRig.orbitYaw(cameraOrbit.yaw*cameraOrbit.weight);cameraOrbit.yaw=0;}
}
function animateSkater(dt){
  if(paused&&displayPose)return;
  if(running&&!paused)animClock+=dt;
  const kick=physics.kick.playback,lean=physics.leanPose.playback;
  let {name,time,loop}=selectSkaterAnimation({clock:animClock,kick,lean,stanceSwitch,bail:bailTimer,bailClip,bailDuration,trick:trickClip,trickTime:trickAnimationTime,nativeTrick:!!trickScript?.playing,
    grounded:physics.grounded,wallride:physics.wallride,grind:!!physics.grind,grindName,grindTime,manual:manualActive,manualClip,manualTime,
    crouching:ollieInput.crouching,holdTime:ollieInput.holdTime,landing:landingAnimation,landingClip,landingStart,landingDuration,ollie:ollieAnimation,
    grab:grabTime,holdCrouch:previousInput.crouch,push:previousInput.push,speed:physics.speed});
  if(bailScript?.active){const playback=bailScript.playback;name=playback.name;time=playback.time;loop=playback.loop;}
  const skidPose=skidPlayback(physics.skid);if(skidPose&&!bailScript?.active){name=skidPose.name;time=skidPose.time;loop=false;}
  const clip=animations.clips.find(c=>c.name===name);
  const native=bailScript?.active?bailScript.playback:skidPose?skidPose:trickScript?.playing&&trickScript.clip===clip?trickScript.playback:lean?.name===name?lean:null;
  const phase=native?.time??time;networkPose={clip:name,phase,loop:native?.loop??loop,rate:native?.rate??(grabAnimation.clip?.name===name?grabAnimation.rate:kick?.name===name?kick.rate:name==='ride'?RIDE_PLAYBACK_RATE:1)};if(native?.range)networkPose.range=native.range;
  if(grabAnimation.clip?.name===name&&grabAnimation.phase==='hold')networkPose.holdTime=grabAnimation.holdTime;
  if(native?.rate===0&&clipBlend>=1&&activeClip===name&&lastSkinClip===clip&&lastSkinTime===phase&&lastSkinLoop===(native?.loop??loop)&&lastSkinMeshes===skaterMeshes){heldPoseSkips++;return;}
  let pose=samplePose(clip,phase,native?.loop??loop);
  if(stanceSwitch.spinning&&name==='stance-switch')networkPose.rate=stanceSwitch.playbackRate;
  if(name!==activeClip){previousPose=displayPose;clipBlend=0;activeClip=name;}
  clipBlend=Math.min(1,clipBlend+dt*9);
  if(previousPose&&clipBlend<1)pose=blendPose(previousPose,pose,clipBlend);
  stanceVisualTurn=stanceSwitch.active&&name==='stance-switch'?stanceSwitch.offsetForPose(pose[0]):0;
  displayPose=pose;
  skinSkater(skaterMeshes,animationRig,pose);skinUpdates++;lastSkinClip=clip;lastSkinTime=phase;lastSkinLoop=native?.loop??loop;lastSkinMeshes=skaterMeshes;
}
function render(dt){
  if(!ready)return;
  const p=physics.position;
  if(physics.lip||physics.wallride||(!physics.grounded&&!physics.grind&&!physics.vertGuide&&physics.airFrame?.mode==='air'))visualUp.copy(skaterSupportUp(physics,worldUp));else visualUp.lerp(skaterSupportUp(physics,worldUp),1-Math.exp(-14*dt)).normalize();
  avatar.position.copy(skaterRootPosition(p,visualUp,!!(physics.lip||physics.wallride))).add(lipRootOffset);lipRootOffset.multiplyScalar(Math.exp(-12*dt));
  avatar.quaternion.copy(physics.wallride||!physics.grounded&&!physics.grind&&!physics.lip&&!physics.vertGuide?skaterPhysicsOrientation(physics,fakieVisualOffset,controlProfile.mode==='720'):skaterOrientation(visualUp,physics.heading+fakieVisualOffset,physics.vertGuide?.heading??physics.lip?.entry.guideHeading??null,physics.lip?.entry.pointControl??(controlProfile.mode==='720'),!!physics.grounded&&!physics.grind&&!physics.lip&&!physics.wallride));
  if(trickScript?.active){const r=trickScript.rotation,a=trickScript.rotations;avatar.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(a[0].remaining?-r[0]:0,0,a[2].remaining?-r[2]:0,'YXZ')));}
  animateSkater(dt);
  if(stanceVisualTurn)avatar.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(worldUp,stanceVisualTurn*(physics.stanceMirrored?-1:1)));
  if(physics.skid)avatar.quaternion.copy(skaterOrientation(visualUp,physics.skid.travelHeading,null,false,true));
  avatar.scale.set((physics.stanceMirrored?-1:1)*(physics.skid?.side<0?-1:1),1,1);
  if(!stableCamera()&&!cameraRig.initialized)updateCamera(0);
  const stable=stableCamera(),blending=cameraViews.blending,style=CAMERA_VIEWS.find(v=>v.id===cameraViews.mode),focus=stable?avatar.position.clone().add(new THREE.Vector3(0,.8,0)):avatar.position,target=stable?arcadeCamera.follow(avatar.position,dt,false,cameraOrbit,(a,b)=>world.cameraBlocker(a,b),{zoom:style.zoom,cinematic:cameraViews.mode==='cinematic',maxElevation:Math.PI/3}):cameraOrbit.apply(cameraRig.frame(true),avatar.position);let framing=cameraViews.apply(target,focus,dt,stable);if(!stable||blending)framing=resolveCameraVisibility(framing,focus,(a,b)=>world.cameraBlocker(a,b));cameraViews.record(framing,focus);camera.position.copy(framing.camera);camera.quaternion.copy(framing.quaternion);
  if(rules.environment?.cameraShake?.active){const a=rules.environment.cameraShake.angles(rules.environment.accumulator*30);camera.quaternion.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-a[0],a[1],-a[2])));}
  let sunEnvironment=null;if(atmosphere){const e=atmosphere.update(dt,camera,materials,avatar.position,physics.grounded||physics.grind||physics.lip?avatar.position:new THREE.Vector3(avatar.position.x,physics.lastGroundPosition.y,avatar.position.z));sunEnvironment=e;physics.surfaceWetness=Number.isFinite(e.wet)?Math.max(0,Math.min(1,e.wet)):0;const observed=e.observedAt?new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Paris',hour:'2-digit',minute:'2-digit'}).format(new Date(e.observedAt)):'—';
    $('weather-label').textContent=`Marseille ${e.localTime} · ${e.temperature===null?'—':Math.round(e.temperature)+'°C'} · ${e.description}`;
    $('weather-hud').textContent=`${e.localTime} · ${e.temperature===null?'—':Math.round(e.temperature)+'°C'} · ${e.description}`;
    $('weather-detail').textContent=`${e.status}${e.error?' ('+e.error+')':''} · reported ${observed} · ${e.manual?'Manual weather/time selection.':'Lighting follows Marseille local solar time. Refreshes every 10 minutes.'}`;
  }
  camera.updateMatrixWorld();updateMaterialLight(camera,atmosphere?.sun);
  selfShadow.update(avatar.position,atmosphere?.shadowLight(avatar.position),shadows,atmosphere,dt);
  parkContact?.update(atmosphere?.parkShadowLight(),shadows);
  if(multiplayer){if(running)multiplayer.update({...networkPose,mode,feet:physics.position.toArray(),character:selectedCharacter,mirrored:avatar.scale.x<0,boardHidden,p:avatar.position.toArray(),r:[avatar.rotation.x,avatar.rotation.y,avatar.rotation.z],paused:paused||(networkPose.clip==='crouch'&&ollieInput.holdTime>=.3)});multiplayer.render(dt);}
  if(shadows!=='off')shadow.update(world,skaterMeshes,selfShadow.lighting,dt);else shadow.visible=false;
  outdoorSun.update(dt,camera,world,sunEnvironment,effectSettings.flare!=='off');
  for(const item of pickups)if(!item.collected){item.mesh.position.y=item.base.y+Math.sin(elapsed*2.2+item.base.x)*.2;item.mesh.rotation.y=elapsed*item.spinRate;item.halo.rotation.z=elapsed;}
  if(originalAudio){
    const active=running&&!paused&&bailTimer<=0,terrain=((physics.groundFace?.surface||0)>>9)&15;
    const groundLoop=surfaceRollingSound(terrain,retailSpeed(physics.velocity.length()*4096*80/30),physics.special.active?75:60);
    for(const name of surfaceSoundNames){if(active&&physics.grounded&&!physics.grind&&!physics.skid&&name===groundLoop.name)originalAudio.loop(name,groundLoop.volume/16383,1,{spuPitch:groundLoop.pitch});else originalAudio.stop(name);}
    const slide=skidSound(physics.velocity.length());if(active&&physics.skid&&slide.volume>0)originalAudio.loop(slide.name,slide.volume,slide.rate);else originalAudio.stop(slide.name);
    if(active&&physics.wallride)originalAudio.loop('wallride',.5);else originalAudio.stop('wallride');
    const grindLoop=active&&physics.grind?grindSoundAlias('loop',grindMaterial,grindSparks):null;
    const grindVolume=physics.grind?grindLoopVolume(physics.grind.speed,Math.hypot(...(physics.grind.entry?.velocity??[]))*.75):0;
    for(const name of grindLoopNames){if(name===grindLoop)originalAudio.loop(name,grindVolume);else originalAudio.stop(name);}
    for(const voice of hydrantAudio){const loop=rules.environment.waterLoops.get(voice.node);if(running&&!paused&&soundEnabled&&loop){if(voice.loop!==loop||voice.revision!==loop.revision){voice.loop=loop;voice.revision=loop.revision;voice.volume=radialSoundLevel(loop.position,[camera.position.x*80,camera.position.y*80,camera.position.z*80],voice.falloff)/4095;}originalAudio.loop(voice.name,voice.volume);}else originalAudio.stop(voice.name);}
  }
  $('score').textContent=total.toLocaleString();$('best').textContent=`BEST ${high.toLocaleString()}`;$('mode-label').textContent=mode==='free'?'FREE SKATE':'ARCADE';$('timer').textContent=mode==='free'?'∞':`${Math.floor(remaining/60)}:${Math.floor(remaining%60).toString().padStart(2,'0')}`;
  const specialPercent=Math.round(physics.special.fraction*100);$('special-meter').classList.toggle('active',physics.special.active);$('special-meter').setAttribute('aria-valuenow',specialPercent);$('special-meter').setAttribute('aria-valuetext',physics.special.active?'Special active':'Building Special');$('special-fill').style.width=specialPercent+'%';
  $('speed').textContent=`${Math.round((physics.grind?.speed||Math.hypot(physics.velocity.x,physics.velocity.z))*3.6)} km/h`;
  $('stance-label').hidden=!stanceScore.label;$('stance-label').textContent=stanceScore.label?.toUpperCase()||'';
  $('state-label').textContent=physics.wallride?'WALLRIDE':physics.lip?'LIP TRICK':physics.grind?'GRINDING':physics.skid?'SKIDDING':manualActive?(manualClip==='nose-manual'?'NOSE MANUAL':'MANUAL'):ollieInput.crouching?'CROUCHING':physics.grounded?(physics.speed< -1?'FAKIE':'SKATING'):'AIR';
  if(multiplier)updateCombo();
}
function frame(ms){
  requestAnimationFrame(frame);const frameStart=performance.now(),interval=ms-last,dt=Math.min(interval/1000||0,.05);last=ms;const input=readInput(dt);
  if(ready){
    if(running&&!paused){accumulator+=dt;while(accumulator>=1/120){simulate(1/120,input);updateCamera(1/120,input);accumulator-=1/120;if(paused){accumulator=0;break;}}}
    else accumulator=0;
    if(noticeTime>0){noticeTime-=dt;if(noticeTime<=0)$('notice').classList.remove('visible');}
    if(bankTime>0){bankTime-=dt;if(bankTime<=0)$('combo-bank').textContent='';}
    render(dt);
  }
  if(renderer.shadowMap.enabled)renderer.shadowMap.needsUpdate=true;
  renderSurface.sync(innerWidth,innerHeight,frameBudget.ratio);effects.render(renderer,scene,camera,dt,{width:innerWidth*frameBudget.ratio,height:innerHeight*frameBudget.ratio,active:ready&&running&&!paused&&!document.hidden,sun:outdoorSun,quality:renderMode});frameCpu=performance.now()-frameStart;frameBudget.observe(interval,frameCpu,ready&&running&&!paused&&!document.hidden);
  perfClock+=dt;if(fpsVisible&&perfClock>=.25){perfClock=0;const p=frameBudget.snapshot();$('performance-hud').textContent=`${Math.round(p.fps)} FPS · p95 ${Math.round(p.p95)} ms · ${renderer.info?.render?.calls??0} draws`;}
}
function resize(){camera.aspect=Math.max(1,innerWidth)/Math.max(1,innerHeight);camera.fov=decompiledCameraFov(camera.aspect);camera.updateProjectionMatrix();}addEventListener('resize',resize);resize();
async function init(){
  try{
    $('camera-view-select').replaceChildren(...CAMERA_VIEWS.map(v=>{const option=document.createElement('option');option.value=v.id;option.textContent=v.label;return option;}));
    $('map-select').replaceChildren(...PARKS.map(p=>{const option=document.createElement('option');option.value=p.id;option.textContent=p.label||p.name;return option;}));
    document.title='THPS2 · '+mapName;$('map-select').value=mapId;$('map-title').textContent=mapName;$('loading-title').textContent=mapName;$('footer-map').textContent=mapName;$('pause-map').textContent=mapName;
    try{controlProfile.setMode('720');}catch{}updateControlLabels();
    applyEffects();$('graphics-select').value=hdGraphics?'hd':'original';$('weather-panel').hidden=$('weather-hud').hidden=!isMarseille;$('tricks-screen').hidden=true;
    if(isMarseille){weather=new MarseilleWeather({storage:localStorage,fetcher:fetch,manualWeather:$('weather-select').value,manualDaytime:$('daytime-select').value}).start();$('environment-selectors').hidden=false;$('weather-select').onchange=$('daytime-select').onchange=()=>weather.setManual($('weather-select').value,$('daytime-select').value);atmosphere=new ParkAtmosphere(scene,weather,{loadTexture:getTexture});}
    $('intro-copy').textContent='Original '+park.name+' park. Share the level with skaters in Free Skate and timed runs.';
    $('goals-button').hidden=!isHangar;$('players-button').hidden=false;$('online-settings').hidden=false;$('online-button').hidden=false;$('online-label').textContent='Join '+park.name+' public level session';$('online-button').textContent='Join level session';$('map-select-label').hidden=false;
    try{$('skater-name').value=localStorage.getItem(nameStorageKey)||'Skater-'+crypto.randomUUID().slice(0,4);}catch{$('skater-name').value='Skater';}
    const load=async path=>{const r=await fetch(releaseAssetUrl(path));if(!r.ok)throw Error(`${path}: ${r.status}`);return r.json();};let roster,cachedBowl;
    [worldData,objectsData,roster,triggers,animations,audioManifest,interactions,pickupModels,trickBank,careerData,cachedBowl]=await Promise.all([... [mapId+'.json',mapId+'-objects.json','characters.json',isHangar?'triggers.json':mapId+'-triggers.json','animations.json','audio.json',mapId==='school-ii'?'school-ii-interactions.json':isHangar?'interactions.json':mapId+'-gaps.json','pickup-models.json','trick-table.json','level-career.json'].map(f=>load('assets/'+f)),mapId==='marseille'&&new URLSearchParams(location.search).get('geometry')!=='runtime'?load('assets/marseille-curved.json').catch(()=>null):null]);
    if(mapId==='marseille'){const rounded=cachedRampGeometry(worldData,cachedBowl)||roundRampGeometry(worldData);worldData={...worldData,meshes:rounded.meshes,objects:rounded.objects??worldData.objects};roundedCollision=rounded.collision;rampGeometry=rounded.stats;bowlCurve=rounded.curve;interactions=curveParkTriggers(interactions,roundedCollision,bowlCurve);}
    if(mapId==='ny-city'){[interactions.subway,interactions.hydrants]=await Promise.all(['ny-subway.json','ny-hydrants.json'].map(f=>load('assets/'+f)));hydrantAudio=interactions.hydrants.scripts.filter(s=>s.words.includes(0x4508)).map(s=>({node:s.node,name:'hydrant-'+s.node,falloff:audioManifest.maps[mapId].bindings['hydrant-'+s.node].falloff}));}
    if(mapId==='school-ii')interactions.environment=await load('assets/school-ii-mechanisms.json');
    careerProfile=careerData.maps[mapId];goalDefs=careerGoals(careerProfile,isHangar);for(const id of completed)if(!goalDefs.some(g=>g[0]===id))completed.delete(id);$('goals-button').hidden=!goalDefs.length;
    const extraAnimations=await Promise.all(['bail-scripts.json','lean-animations.json'].map(f=>load('assets/'+f)));bailBank=extraAnimations[0];animations.clips.push(...bailBank.clips,...extraAnimations[1].clips);bailScript=new BailScript(bailBank,animations.clips,{randomInt:n=>balanceController.random.next(n)});
    trickBank.catalog.push(...standardGrindCatalog(trickBank,animations.clips));trickInput=new TrickSequences(trickBank);trickScript=new AirTrickScript(trickBank,animations.clips,{unlimitedLipHolds:true,balancePlaybackRate:BALANCE_PLAYBACK_RATE});
    characters=new CharacterLibrary(roster,load);
    $('character-select').replaceChildren(...roster.map(c=>{const option=document.createElement('option');option.value=c.id;option.textContent=c.name;return option;}));
    try{selectedCharacter=characterId(localStorage.getItem(characterStorageKey));}catch{}
    originalAudio=new OriginalAudio(audioManifest,{map:mapId});await initMusic(load);
    $('load-status').textContent='Building the park…';buildLevel();await chooseCharacter(selectedCharacter);
    levelLimits=parkLimits(worldData);
    const gapOptions={goals:[...(completed.has(isHangar?'hangtime':'gaps')?[2]:[]),...(completed.has(isHangar?'nosegrind':'trick')?[5]:[])],generic:progress.gaps||[],flags:progress.flags||[],objectGoalComplete:completed.has('objects')};
    rules=isHangar?new HangarRules(interactions,worldData.collision,gapOptions):mapId==='school-ii'?new SchoolRules(interactions,worldData.collision,gapOptions):interactions.nativeProfileVerified&&interactions.definitions?.length?new ParkGapRules(interactions,roundedCollision||worldData.collision,gapOptions):new FreeSkateRules();
    world=new World((roundedCollision||worldData.collision).map(f=>({...f,source:mapId})));world.rampGeometry=rampGeometry;world.bowlCurve=bowlCurve;
    if(mapId==='school-ii')gonzCollider=new PlatformCollider(interactions.environment.gonz,world);
    makeRails();physics=new SkaterPhysics(world,rails);makePickups();respawn();processLevelEvents();
    multiplayer=new SharedFreeSkate({map:mapId,positionLimit:levelLimits.positionLimit,world,shadowLight:()=>selfShadow.lighting,scene,avatar,rig:animationRig,animations,buildCharacter,onStatus:message=>{$('network-status').textContent=message;$('online-button').textContent=message==='Offline'||message.startsWith('Could not')?'Join level session':'Leave level session';},onRoster:players=>{$('player-count').textContent=Math.max(1,players.length);$('player-list').replaceChildren(...players.map(p=>{const li=document.createElement('li');li.textContent=p.name+(p.self?' (you)':'');return li;}));}});
    await waitForTextures();applyRenderQuality();
    ready=true;$('loading').hidden=true;$('start-screen').hidden=false;updateGoals();
    window.hangar={physics,world,music,bail,bailScript,balance:balanceController,rails,pickups,rules,scene,camera,renderer,start,respawn,multiplayer,performance:()=>({...frameBudget.snapshot(),shadows,effects:{...effectSettings},animation:{skinUpdates,heldPoseSkips},compression:{...textureLoader.stats,residentCompressed:[...textures.values()].filter(t=>t.isCompressedTexture).length,residentCompressedMipBytes:[...textures.values()].reduce((sum,t)=>sum+(t.userData.gpuMipBytes||0),0)},cachedTextures:textures.size,characterMaterials:characterResources.users.size,skaterTriangles:skaterMeshes.reduce((n,m)=>n+m.geometry.attributes.position.count/3,0),drawCalls:renderer.info?.render?.calls??0,triangles:renderer.info?.render?.triangles??0,textures:renderer.info?.memory?.textures??0,shadow:shadow.lastStats}),step:(input,seconds=1)=>{for(let i=0;i<seconds*120;i++){simulate(1/120,input);updateCamera(1/120,input);}render(1/60);},state:()=>({skidding:!!physics.skid,skidSide:physics.skid?.side??0,bailing:bailTimer>0,bailIndex:bailScript?.index,boardHidden,map:mapId,controls:controlProfile.mode,cameraView:cameraViews.mode,cameraMode:stableCamera()?'stable':'follow',cameraHeight:highCamera?'high':'normal',manual:trickScript?.manual??0,wallride:!!physics.wallride,lip:!!physics.lip,lipTicks:trickScript?.tweakTicks??0,trick:trickScript?.name??'',character:selectedCharacter,stanceBonus:stanceScore.value,stance:stanceScore.label,ready,running,paused,mode,total,remaining,position:physics.position.toArray(),grounded:physics.grounded,speed:physics.speed,grinding:!!physics.grind,grindName,combo,multiplier,resetCount,goals:[...completed],barrels:rules.barrels.size,gaps:[...rules.landedGaps],mechanisms:[...rules.mechanisms.keys()],audioReady:originalAudio.ready,network:multiplayer?.diagnostics()})};window.game=window.hangar;
  }catch(error){console.error(error);$('load-status').textContent='Could not load the park: '+error.message;}
}
requestAnimationFrame(frame);init();
