# Matched park and skater shadows — 0.2.134

The previous default rendered a dark skater silhouette over a park material
that kept its ambient and overlapping lamp illumination. Increasing skater
opacity amplified that mismatch. Marseille now uses a terrain-only local shadow
map for nearby bowl/ramp occlusion, including in the default Skaters mode.
Terrain and projected skater materials sample that same map.

Terrain visibility V produces display-space shade S=0.12+0.88*V.
That shade is applied after output color conversion, matching the space used
by the translucent silhouette blend rather than mixing linear-light shading
with display-space alpha. A projected silhouette with
opacity A uses adjusted alpha max(0,1-(1-A)/S). Its composite is therefore
min(S,1-A): an already occluded bowl cannot receive an additional darker patch
from the silhouette. Source masks and stencil union still apply. Soft and
height-faded character shadows remain, including remote players. The tight
body self-shadow map is retained separately. The terrain light is zero-energy,
first in the renderer's stable directional-shadow ordering, and sees only park
layer0. Characters remain in layer1, avoiding a second mapped character shadow.

The48m local map has a feathered4.8m boundary and a light-space snapped center.
It follows ground height through airs and updates when its anchor/light changes;
a stationary map is reused. Resolution is512 in Performance,1024 in Auto,2048
in High. This adds one terrain depth map/pass when updated and a static normal
buffer for each Marseille projected shadow. Full park maps retain their prior
bounded setup. Other maps keep their previous projected shadow path.

For stronger contrast, hemisphere fill changes0.48+1.04*daylight to
0.24+0.70*daylight. Sun strength rises1.6 to1.9 and lamps220 to250. Existing
lamp glare and luminous bulb emission remain; emissive energy is not darkened
by the terrain mask. Approved skater opacity and sheen settings remain.

Tests cover the compositing equation across lit/partial/occluded receivers,
shader source-mask hooks, map quality/reuse/ground anchor, scene light ordering,
actual game material setup, modes and compressed cutouts. A local hidden browser
rendered the new shaders without errors and showed bowl/bench terrain shadows
at a diagnosed occluded rim. Temporary camera/position/input diagnostics were
confined to that test tab and discarded on close. This is a limited raster
sanity check, not sealed capture evidence, comprehensive map acceptance or a
controlled performance result. 
The broad native reconstruction goal remains paused. This is standalone work
requested to increase contrast and correct bowl-versus-skater shadow darkness.
