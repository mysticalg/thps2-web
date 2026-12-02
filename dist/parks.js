export const PARKS=[
 {id:'marseille',name:'Marseille',source:'skmar',label:'Marseille · main test map'},
 {id:'hangar',name:'The Hangar',source:'skhan'},
 {id:'school-ii',name:'School II',source:'sksl2'},
 {id:'ny-city',name:'NY City',source:'skny'},
 {id:'venice-beach',name:'Venice Beach',source:'skven'},
 {id:'skatestreet',name:'SkateStreet',source:'skss'},
 {id:'philadelphia',name:'Philadelphia',source:'skph'},
 {id:'bullring',name:'The Bullring',source:'skbul'},
 {id:'chopper-drop',name:'Chopper Drop',source:'skb1'},
 {id:'skate-heaven',name:'Skate Heaven',source:'skhvn'},
 {id:'warehouse',name:'Warehouse',source:'skware',label:'Warehouse · bonus assets'},
 {id:'roswell',name:'Roswell',source:'skros',label:'Roswell · bonus assets'}
];
export const PARK_IDS=new Set(PARKS.map(p=>p.id));
export function parkId(value){return PARK_IDS.has(value)?value:'marseille';}
export function parkRoom(value){const id=parkId(value);return id==='marseille'?'marseille-free-skate-v1':id+'-skate-v1';}
export function parkLimits(data){
 const bounds=data.bounds.map(a=>a.map(v=>v/80));
 return {bounds,positionLimit:Math.min(2048,Math.max(1000,...bounds.flat().map(v=>Math.abs(v)+60))),outside:p=>p.y<bounds[0][1]-25||p.x<bounds[0][0]-30||p.x>bounds[1][0]+30||p.z<bounds[0][2]-30||p.z>bounds[1][2]+30};
}
