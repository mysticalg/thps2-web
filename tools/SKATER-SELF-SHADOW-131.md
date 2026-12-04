# Darker shadows and skater self-shadowing — 0.2.131

Projected skater shadow strength rises from 0.34 to 0.50 in direct daylight,
from 0.28 to 0.42 under park lamps, and from 0.08 to 0.14 for ambient contact.
Lighting-dependent strength, temporal fading, source alpha cutouts, the posed
silhouette and receiver-plane clipping remain.

Characters now cast and receive a dedicated 1024-square directional shadow
map, tightly framed around the local skater. It follows sunlight/selected lamp
bearing and the deformed body/board every rendered frame. Nearby remote
skaters inside that volume also participate; distant remote self-shadows are
not separately rendered. A fallback bearing works on maps without live weather.
The added light has zero energy, so it does not relight the park. Its depth
pass sees only character layer 1. Park depth passes remain on layer 0,
preventing duplicate ground silhouettes and skater draws into lamp cube maps.
The pinned Three renderer filters by the view camera, so its shadow-render
entry point groups lights and temporarily applies each caster-layer filter,
restoring the view mask in a finally block. Vendor code stays unchanged.

A Lambert material provides Three's shadow uniforms and vertex projection.
Its output retains the original albedo, vertex colours and weather tint, with
shadow visibility darkening them by up to 58 percent. Alpha masks/HD atlas
hooks remain chained. Normal lighting is bypassed to avoid relighting texture
art that already contains shading. Depth bias is -0.00025 with zero normal bias,
so self projection uses the animated positions without stale-normal offsets.

Self-shadowing is active in Skaters and Full modes; Off disables it. The new
small map updates at rendered-frame cadence. Existing full park maps retain
their quality-dependent update cadence through per-light update flags. No
additional CPU skinning or pose retiming is introduced. There is one extra
1024-square depth map/pass versus the previous Skaters mode. GPU cost and
rendered acceptance remain unverified: no game-owned capture adapter or live
browser was available. CPU shader/scene tests do not prove raster appearance.

Validation checks Three's actual shader chunks and source-mask chaining,
light/camera layering, frame-following transforms, mode switches, indoor and
outdoor initialization, remote character replacement and compressed cutouts.
The native reconstruction's broad goal remains paused.
