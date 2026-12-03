# Vert carving and 720 camera, 0.2.111

The requested control tuning preserves fast sideways contour travel on steep
transitions while allowing slow sideways travel to descend. The stronger
previous downhill pump remains. This is user-requested arcade tuning, not a
claim that the complete retail ground solver has been reproduced.

## Physics

Previously, each supported tick reconstructed velocity from forward speed and
added only one tick of across-board gravity. The next tick discarded that
side velocity. At low speed this permitted an almost stationary sideways
pose on vert. `vertSlip` now carries the downhill component between ticks,
rotates with connected support changes, and transfers into forward speed
when the board turns down the fall line. Damping precedes the new gravity
contribution, preserving the captured native first-tick acceleration.
Air/lip/grind/wallride transitions
clear that supported accumulator; flight keeps the existing total velocity.
Respawn/bail clear it and replay snapshots preserve it.

The slip begins below 6 m/s and grows toward full projected gravity below
2 m/s on steep vert. It blends away on gentler ground or with fast contour
grip. Fast, nearly level contour travel avoids the old constant rolling drag
on steep surfaces. Parallel coping depenetration no longer applies a repeated
1% speed penalty; collision slowing depends on the component into the wall
and elapsed time. Brakes and uphill gravity still work. The arcade speed
ceiling is 38 m/s instead of 34 (+11.8%), including landing and grind drop-in.
Native kick/stat tables are unchanged.

Tests cover both control profiles at 30/60/120 Hz, braking, persistent
parallel contact, replay, respawn, the raised speed ceiling and low-speed
sideways descent on original Marseille triangles.

## Camera

The 720 camera retains its compass and right-stick orbit. Horizontal motion
prediction selects a clear elevation at the same viewing radius; prediction
alone cannot retract the boom. A new camera checks a small initial footprint
before velocity history exists. Interpolation that encounters a close wall
or crossbar finishes the nearest safe elevation correction, above or below,
instead of cutting the entire camera boom toward the skater. Necessary zoom
in enclosed spaces holds through brief clear gaps and recovers gradually.

Synthetic tests cover normal changes, frame rates, manual orbit, opaque
walls, prediction-only blockers and intermittent actual blockers. The map
regression checks eight four-second Marseille contour routes against real
camera geometry, including close walls and crossbars.

## Measurements and limits

Run `node tools/benchmark_camera_vert.mjs` for the versioned JSON receipt.
The baseline is commit 20110f23fa7eecfae9cb224937b27deeb6fc6fe1 (0.2.110).
It loads the baseline physics/camera owners with the current shared helper
modules, so this compares those owners rather than two complete old/new
browser builds. Both cameras receive the same candidate-generated body poses.

On eight routes at 60 Hz, hard zoom drops over 5% fell from 115 to zero,
zoom-distance travel fell from 3.975 full-boom fractions per route to floating
point noise, and maximum camera displacement fell from 6.02 m to 1.90 m per
frame. Neither version left a blocked final line of sight. The candidate
changes elevation more actively: maximum angular movement is 0.151 rad/frame
versus 0.0145. This is not proof of smooth behavior at every map location.

Paired process CPU medians were 0.0184 ms/frame before and 0.0488 after on
this FX-8320 host; casts/frame rose from 1.5 to 4.68. These exclude GPU,
rendering, shadows, texture work, audio and multiplayer. No graphics assets,
meshes, textures or render passes were added. Browser access is unavailable
in this chat, so physical-controller feel and device FPS remain unverified.

Seven routes starting at 18 m/s ended at 17.21-18.00 instead of 9.02-12.07.
One route ended at 3.35 (baseline 3.27) after hitting an authored solid wall:
object 27, face 218, surface 384, almost horizontal normal
(0.866, -0.001, 0.500). This is a different barrier from the supporting bowl
face, so its collision slowing is retained rather than forcing travel through
it. Routes differ after physics diverges; these are scenario results, not
universal speed guarantees.
