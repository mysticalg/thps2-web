# Stationary scenery shadows — 0.2.135

The0.2.134 contrast pass reused the rider's changing lamp blend and moving
48m footprint for scenery. That rotated and translated bench/bowl shadows as
the skater moved. Full-mode lamp ownership also depended on rider proximity.

Scenery now has a world-fixed footprint covering the emitter-defined park.
At night its directional shadow mask uses a fixed primary fixture derived
from that park's geometry. Full mode retains a fixed lamp depth map selected
from the same world area, with intensity following lamp power/daylight rather
than rider distance. Direct illumination still uses all twelve lamps. The
single primary directional/lamp shadow approximation bounds GPU work.

Skater projection and body self-shadowing retain their smooth nearby lamp
blend. They are separate from the scenery light. Terrain, bowl/skater matching,
contrast, glare and the approved shadow darkness are preserved.

The park mask covers the whole play footprint, using2048 pixels in Auto/High
and1024 in Performance. This trades finer local texels for stationary coverage
and increases texture storage versus0.2.134. No new light or shadow pass is
added. Night park depth maps stay cached as the rider moves. The periodic
forced park refresh is removed; actual source transform and quality changes
invalidate maps. Sunlight remains tied to real solar time, so sun shadows may
drift slowly with the sun. Cache comparisons accumulate small source movement
rather than losing it to a per-frame threshold reset.

Verification holds lamp/time inputs fixed and moves the rider across positions,
heights and changing skater lamp bearings. Terrain shadow matrices, world
position and Full lamp ownership remain identical; body shadow position changes.
Tests also check cache invalidation for actual moved lights, quality changes,
source-mask hooks, compositing, default/Full/Off settings and real game setup.
Browser observations and hosted-byte proof are recorded with the release work
artifacts. They are bounded checks, not comprehensive acceptance or controlled
GPU/FPS evidence. The broad native reconstruction goal remains paused.
