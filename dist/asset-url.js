// Asset data and its consuming module must use the same release cache key.
export function releaseAssetUrl(path,owner=import.meta.url){
 const url=new URL(path,owner),version=new URL(owner).searchParams.get('v');
 if(version)url.searchParams.set('v',version);
 return url.href;
}
