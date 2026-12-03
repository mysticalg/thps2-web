// Parts are resolved from the recovered model-to-animation mapping on load.
export function setSkaterBoard(group,visible){
 if(group.userData.boardVisible===visible)return false;group.userData.boardVisible=visible;
 for(const index of group.userData.boardParts??[16,17,18]){const part=group.getObjectByName('body-'+index);if(part){part.visible=visible;part.traverse(node=>{if(node.isMesh)node.visible=visible;});}}
 return true;
}
