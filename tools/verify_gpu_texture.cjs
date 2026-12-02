// Verify the encoded candidate against the decoder shipped with Three r170.
// node tools/verify_gpu_texture.cjs ENCODER_CJS R170_DECODER_CJS INPUT_KTX2 REPORT
const fs=require('fs'),path=require('path'),crypto=require('crypto');
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
async function decode(modulePath,bytes){
 const m=await require(path.resolve(modulePath))();m.initializeBasis();const file=new m.KTX2File(bytes),rows=[];if(!file.isValid()||!file.startTranscoding())throw Error('KTX2 initialization failed');
 for(let level=0;level<file.getLevels();level++){
  // Stable Basis transcoder enums used by Three r170: BC7=6, RGBA32=13.
  const data=new Uint8Array(file.getImageTranscodedSizeInBytes(level,0,0,6));if(!file.transcodeImage(data,level,0,0,6,0,-1,-1))throw Error('BC7 transcode failed');rows.push({level,bytes:data.length,sha256:sha(data)});
 }
 const rgba=new Uint8Array(file.getImageTranscodedSizeInBytes(0,0,0,13));if(!file.transcodeImage(rgba,0,0,0,13,0,-1,-1))throw Error('RGBA reference transcode failed');
 const result={width:file.getWidth(),height:file.getHeight(),rows,rgbaSha256:sha(rgba)};file.close();file.delete();return result;
}
async function main(){
 const [encoder,decoder,input,output]=process.argv.slice(2);if(!output)throw Error('Expected ENCODER_CJS R170_DECODER_CJS INPUT_KTX2 REPORT');const bytes=fs.readFileSync(input),reference=await decode(encoder,bytes),candidate=await decode(decoder,bytes),matches=JSON.stringify(reference)===JSON.stringify(candidate),report={method:'CPU transcode of the same aligned UASTC KTX2 through Basis Universal v2_50 and Three r170 decoder; compares every BC7 mip and full-resolution RGBA hashes. No GPU upload or FPS measurement.',ktx2Sha256:sha(bytes),decoderJsSha256:sha(fs.readFileSync(decoder)),decoderWasmSha256:sha(fs.readFileSync(path.join(path.dirname(decoder),'basis_transcoder.wasm'))),matches,...candidate};fs.writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({...report,rows:undefined}));if(!matches)throw Error('Decoder mismatch');
}
main().catch(error=>{console.error(error);process.exitCode=1;});
