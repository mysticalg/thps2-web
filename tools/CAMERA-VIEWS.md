# Chase and free camera, 0.2.113

Both control profiles now start in the regular chase view. R3 (right-stick
click), C, or the pause-menu Camera view button toggles chase/free. This is
independent of Traditional/720 skating controls. Right-stick axes still orbit.
V and the separate Camera height button retain normal/high presets.

Free mode keeps the stable-compass ArcadeCamera used previously by720. Its
right-stick angle/pitch/high preset continues to save under the existing720
preference key, including across maps. That saved free pose is restored when
free mode is selected; it no longer overrides the default chase startup.
The chosen style survives respawn/run restart within the page; a new page
starts in chase. Chase orbit recentres after release; free orbit stays set.

View changes use a0.45-second angular/radius blend around the body instead of
interpolating a chord through it. Final visibility checks constrain intermediate
views. The recovered chase rig updates while free mode is displayed so returning
does not reuse a stale air/ground pose. This transition is a browser feature,
not a newly recovered native camera opcode. The chase owner itself is unchanged.

720 point steering latches the displayed camera heading at the beginning of a
stick gesture. Camera following/orbiting/switching cannot add an unintended
turn while a direction remains held. Centre the stick to begin a new gesture
in the new view. Circling the stick still accumulates rotation. This preserves
world direction through the newly moving chase camera.

R3 alone no longer requests a manual. Directional manuals remain, as do I and
the touch Manual button. Hold L3 then R3 for the controller's equipped-manual
shortcut; this chord takes priority over camera toggling and nollie. L3 alone
retains nollie. Pressing/holding R3 cannot repeatedly toggle or create a manual.

## Verification and resource cost

Tests cover default chase equivalence with Traditional even with a saved free
pose, rising-edge R3 presses, keyboard/pause UI, manual-chord precedence,
free-pose persistence, held720 directions, repeated view changes, frame rates
and finite normalized outputs. The all-map game test switches between both
views on all twelve parks while exercising the black-frame resolution fix.
These use actual game/physics/assets with renderer/audio/DOM boundaries stubbed.
No browser GPU or physical-controller acceptance is inferred.

Run `node tools/benchmark_camera_views.mjs` for the versioned CPU receipt.
Eight authored-face synthetic straight-line pose contexts advance the chase
owner at120Hz and frame outputs at60Hz; they are not physics routes. Two warm
and three measured alternating-order passes exclude graphics, physics, skins,
shadows, textures, audio and multiplayer. On this FX-8320 host, process CPU
medians are0.0284ms/frame for the prior free-only path,0.0406 for free with
chase kept warm,0.0203 for chase, and0.0367 while toggling. All camera outputs
in the validation pass are finite and normalized. These are not device FPS.
No graphics assets, textures, meshes, lights or render passes were added.

The0.2.112 canvas presentation correction remains included. Live controller
feel, actual GPU behavior and user acceptance remain to be established;
the broader decompile/HD/gameplay objective is still active.
