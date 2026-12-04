# Stable720 camera and zoom levels, 0.2.115

## Optional THPS follow, 0.2.126

The player's later request adds THPS follow to720's R3/right-stick-click,
C and pause-camera cycle: Normal, Close, Wide, THPS follow, then Normal.
The three existing compass zooms and the separately selectable Cinematic
view remain. THPS follow runs the existing source-based Traditional camera
owner, including its air/collision behavior, with720 skating controls.
Entering initializes that owner at the current skater; switching modes blends
around the current focus instead of changing focus height abruptly. Returning
to a compass view restores the remembered manual angle. Follow camera motion
does not overwrite that preference or redirect a held pointing gesture.

Tests exercise R3 press/release edges, a rendered transition into the behind
view, changed travel direction, preference restoration, held pointing and
finite output across all twelve parks. These use stubbed rendering boundaries;
live GPU/controller acceptance remains open. No render pass or texture is
added; native follow has its existing CPU collision-query cost. The sections
below describe the earlier115 behavior before this optional view was added.

The player rejected chase-style framing for720.720 now always uses the
stable world-compass camera: turning or grinding does not turn the camera
behind the skater, and no native chase owner runs for that profile. Traditional
retains its regular source-based follow camera. Normal is the initial zoom.

R3/right-stick click, C, the pause Camera zoom button (and V in720) cycle only
Normal, Close and Wide. Right-stick axes set the angle.720 retains that angle
across zoom changes, respawn and maps through the existing camera preference.
Legacy saved high-view values cannot force a high/long720 shot. The height
button is hidden in720; V still changes height in Traditional.

| Choice |720 stable-camera scale | Traditional follow scale |
| --- | --- | --- |
| Normal |0.8 of the old stable boom | Unchanged native follow |
| Close |0.6 of the old stable boom |0.72 toward the torso focus |
| Wide |1.05 of the old stable boom |1.3 from the torso focus |

720 zoom is applied before obstruction queries; it is not extended after the
collision guard. Automatic avoidance can raise the view to60 degrees, while
explicit manual orbit remains available. Zoom changes ease around the body
focus without changing compass. Body position follows immediately; this does
not add a slow world-position lag or a long tracking shot.

## Optional Cinematic

Cinematic is selected directly from the startup Camera selector or the
separate pause Cinematic camera button. R3 never cycles into it; pressing R3
from Cinematic returns to Normal. It uses the stable camera in both profiles,
with a0.75 boom scale,15-degree side angle and a gentle six-degree sinusoidal
drift (about31 seconds per cycle). The target stays on the skater, and the
world-up horizon stays level. It does not follow body yaw or switch shots
when a trick starts. This is a browser presentation choice, not a recovered
native camera opcode. Collision/visibility protection still applies.

## Controls and transitions

720 pointing latches the displayed world heading at the start of a gesture.
A held direction cannot gain rotation from moving the view or changing zoom.
Centre the stick to start a new gesture in the new view; circles still
accumulate rotation. The rail-exit correction is documented in720-GRIND-EXIT.md.

R3 alone no longer starts a manual. Directional manuals, I and the touch
Manual button remain. Hold L3 then R3 for the equipped-manual shortcut; that
chord takes priority over zoom cycling and nollie. L3 alone retains nollie.
Transitions use a0.45-second angular/radius blend rather than cutting through
the skater. Traditional keeps its chase state warm during optional Cinematic.

## Verification and limits

Actual-game tests keep the720 camera fixed while body heading changes, cycle
only zoom levels, preserve saved angles, reject old high framing, exercise
Cinematic separately and retain the manual chord. They cover the available
choices on all twelve parks while exercising automatic resolution changes.
The original posed mesh is projected in portrait/landscape for Traditional's
follow zooms. The stable/Cinematic owners are checked at30/60/120Hz for fixed
bearing, changed range, gentle drift, normalized orientation and level horizon.

These use real assets/physics/scripts with DOM, renderer and audio boundaries
stubbed. They are not actual GPU screenshots/FPS or physical-controller proof.
The player confirmed the black flicker is gone in0.2.112; that drawing fix
remains. Other native/HD/SFX/gameplay/career work remains active.

## Bounded CPU evidence

Run `node tools/benchmark_camera_views.mjs` for the versioned JSON receipt.
Eight authored-face synthetic straight-line pose contexts are not physics
routes. Two warm and three measured alternating-order passes include camera
and visibility work, excluding scene construction, physics, skins, rendering,
GPU, shadows, textures, audio and multiplayer. Timing quantization/background
host activity limits precision; these are not device FPS or peak latency.
720 makes zero native-chase queries in every measured path.

| Path | Median process CPU ms/frame |
| --- | --- |
| previous-free | 0.0242 |
| 720-normal | 0.0203 |
| 720-close | 0.0122 |
| 720-wide | 0.0203 |
| 720-cinematic | 0.0203 |
| 720-cycle | 0.0206 |
| traditional-normal | 0.0161 |
| traditional-close | 0.0164 |
| traditional-wide | 0.0203 |
| traditional-cinematic | 0.0326 |

All validation outputs are finite and normalized. No image, texture, mesh,
light or render pass was added. Older versioned receipts remain historical;
compare paths within a run rather than claiming an uncontrolled across-run
speedup. The goal remains active, including live acceptance and broader work.

## THPS720 steering correction,0.2.127

Held pointing in THPS follow now updates against the displayed camera bearing
each input sample, including manual orbit. Compass views retain their existing
latched world bearing. This is the player-requested camera-relative behavior.

Manual yaw in720 THPS view is absorbed into the follow rig instead of retaining
a permanent side-looking orbit offset. This avoids feeding that offset back
into held-forward steering every frame. The actual game checks both view modes.
