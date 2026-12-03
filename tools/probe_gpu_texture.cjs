// Offline GPU-format experiment. Does not alter source PNGs or enable a loader.
// node tools/probe_gpu_texture.cjs ENCODER_CJS PNGJS_MODULE INPUT_PNG OUTPUT_KTX2
const fs=require('fs'),path=require('path'),crypto=require('crypto'),os=require('os');
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
function alignedRgba(source,width,height){
 if(source.width===width&&source.height===height)return source.data;
 // Preserve normalized UVs when aligning the entire GPU image to4x4 blocks.
 const out=new Uint8Array(width*height*4);
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  const sx=Math.max(0,Math.min(source.width-1,(x+.5)*source.width/width-.5)),sy=Math.max(0,Math.min(source.height-1,(y+.5)*source.height/height-.5)),x0=Math.floor(sx),y0=Math.floor(sy),x1=Math.min(x0+1,source.width-1),y1=Math.min(y0+1,source.height-1),tx=sx-x0,ty=sy-y0;
  for(let c=0;c<4;c++){const a=source.data[(y0*source.width+x0)*4+c]*(1-tx)+source.data[(y0*source.width+x1)*4+c]*tx,b=source.data[(y1*source.width+x0)*4+c]*(1-tx)+source.data[(y1*source.width+x1)*4+c]*tx;out[(y*width+x)*4+c]=Math.round(a*(1-ty)+b*ty);}
 }
 return out;
}
async function main(){
 const [encoderPath,pngModule,input,output,packFlagsArgument,alphaMode]=process.argv.slice(2);if(!output)throw Error('Expected ENCODER_CJS PNGJS_MODULE INPUT_PNG OUTPUT_KTX2');if(path.resolve(input)===path.resolve(output)||path.extname(output).toLowerCase()!=='.ktx2')throw Error('GPU output must be a distinct .ktx2 file');
 const {PNG}=require(path.resolve(pngModule)),sourceBytes=fs.readFileSync(input),source=PNG.sync.read(sourceBytes),width=Math.ceil(source.width/4)*4,height=Math.ceil(source.height/4)*4,pixels=alignedRgba(source,width,height);
 const m=await require(path.resolve(encoderPath))();m.initializeBasis();const encoder=new m.BasisEncoder(),buffer=new Uint8Array(width*height*8+1024*1024);
 if(!encoder.setSliceSourceImage(0,pixels,width,height,0))throw Error('RGBA input failed');
 encoder.setUASTC(true);encoder.setMipGen(true);encoder.setYFlip(true);encoder.setPerceptual(true);encoder.setMipSRGB(true);encoder.setCreateKTX2File(true);encoder.setKTX2UASTCSupercompression(true);encoder.setKTX2AndBasisSRGBTransferFunc(true);
 const packFlags=packFlagsArgument===undefined?null:Number(packFlagsArgument);if(packFlags!==null){if(![0,1,2,3,4].includes(packFlags))throw Error('Invalid UASTC pack effort');encoder.setPackUASTCFlags(packFlags);}
 const opaqueAlbedo=alphaMode==='opaque-albedo';if(opaqueAlbedo){encoder.setCheckForAlpha(false);encoder.setForceAlpha(false);}
 const start=performance.now(),size=encoder.encode(buffer),encodeMs=performance.now()-start;encoder.delete();if(!size)throw Error('Encode failed');
 const bytes=buffer.slice(0,size),file=new m.KTX2File(bytes);if(!file.isValid()||!file.startTranscoding())throw Error('KTX2 decode failed');
 let bc7MipBytes=0,rgba8MipBytes=0;const rows=[];
 for(let level=0;level<file.getLevels();level++){
  const format=m.transcoder_texture_format.cTFBC7_RGBA.value,decoded=new Uint8Array(file.getImageTranscodedSizeInBytes(level,0,0,format));if(!file.transcodeImage(decoded,level,0,0,format,0,-1,-1))throw Error('BC7 transcode failed at'+level);
  const w=Math.max(1,width>>level),h=Math.max(1,height>>level);if((w<<level)%4||(h<<level)%4)throw Error('WebGL BC dimension restriction at'+level);
  bc7MipBytes+=decoded.length;rgba8MipBytes+=w*h*4;rows.push({level,width:w,height:h,bc7Bytes:decoded.length});
 }
 const format=m.transcoder_texture_format.cTFRGBA32.value,decoded=new Uint8Array(file.getImageTranscodedSizeInBytes(0,0,0,format));if(!file.transcodeImage(decoded,0,0,0,format,0,-1,-1))throw Error('RGBA reference transcode failed');
 let squaredError=0;for(let y=0;y<height;y++)for(let x=0;x<width;x++)for(let c=0;c<3;c++){const delta=pixels[((height-1-y)*width+x)*4+c]-decoded[(y*width+x)*4+c];squaredError+=delta*delta;}
 const mse=squaredError/(width*height*3),report={method:'Experimental UASTC GPU derivative, aligned with bilinear sampling over normalized UVs, Y flipped, full mip chain. BC7 buffers and dimensions validated on CPU; not GPU upload or FPS evidence. Source PNG unchanged.',packFlags,opaqueAlbedo,encoder:'Binomial Basis Universal v2_50 WASM',encoderJsSha256:sha(fs.readFileSync(encoderPath)),encoderWasmSha256:sha(fs.readFileSync(path.join(path.dirname(encoderPath),'basis_encoder.wasm'))),pngjsVersion:require(path.join(path.resolve(pngModule),'package.json')).version,node:process.version,cpu:os.cpus()[0].model,sourceSha256:sha(sourceBytes),sourceWidth:source.width,sourceHeight:source.height,sourcePngBytes:sourceBytes.length,width,height,levels:file.getLevels(),ktx2Bytes:size,ktx2Sha256:sha(bytes),rgba8MipBytes,bc7MipBytes,psnrRgbAgainstAlignedSource:10*Math.log10(255**2/mse),encodeMs,rows};
 file.close();file.delete();fs.writeFileSync(output,bytes);fs.writeFileSync(output+'.json',JSON.stringify(report,null,2)+'\n');if(sha(fs.readFileSync(input))!==report.sourceSha256)throw Error('Source PNG changed');console.log(JSON.stringify({...report,rows:undefined}));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
