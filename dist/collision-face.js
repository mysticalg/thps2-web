// Retail cached line-query gate8008b674..8008b6a8 with the default
// RecordTriggerZoneHits=0. Class1 is non-colliding; classes2/3 are triggers.
// Command queries keep their own raw polygons outside the physical World.
export const solidCollisionSurface=surface=>(surface&3)===0;
// Hidden air curtains have their own guided-air owner. Other hidden class0
// faces are authored collision-only geometry, including stair/ramp proxies.
export const airGuideFace=face=>!!(face.flags&128)&&!!(face.surface&64);
export const movementCollisionFace=face=>solidCollisionSurface(face.surface)&&!airGuideFace(face);
