# Camera views, 0.2.114

Both control profiles start in Chase. Click R3, press C, or use the pause
Camera view button to cycle Chase, Close, Low, Wide and Free. The start-screen
Camera view selector chooses any directly. Right-stick axes orbit; V and the
Camera height button retain normal/high height. The selected style survives
respawn/run restart within the page; a new page defaults to Chase.

| View | Framing |
| --- | --- |
| Chase | Unchanged regular chase owner and focal axis |
| Close | 72% camera-to-torso distance |
| Low | 90% distance, 10-degree lower elevation |
| Wide | 130% distance, 6-degree higher elevation |
| Free | Previous stable-compass camera and retained orbit |

Close/Low/Wide target a torso focus0.8 world units above the model root.
Low/Wide elevation is bounded between8 and60 degrees. They are browser
presentation presets, not newly recovered native camera opcodes. Chase uses
the existing source-based owner unchanged. Free retains ArcadeCamera.

The existing720 free-view angle/pitch/high preference still restores when
Free is selected, including across maps. It does not override default Chase
startup. Follow-height and Free-height choices stay separate, preventing an
old high free pose from creating an unexpected long chase view.

Changes use a0.45-second angular/radius blend around the body rather than a
chord through it. Final visibility checks constrain intermediate views. The
chase rig stays updated while Free is displayed, avoiding a stale air/ground
pose on return. Right-stick orbit recentres in follow views and stays in Free.

720 pointing latches the displayed heading at the start of a stick gesture.
Camera following/orbiting/switching cannot add a turn to a held direction.
Centre the stick to start a new gesture in the new view. Stick circles still
accumulate rotation.

R3 alone no longer requests a manual. Directional manuals, I and the touch
Manual button remain. Hold L3 then R3 for the equipped-manual shortcut; this
chord takes priority over camera cycling and nollie. L3 alone retains nollie.

## Verification

Tests cover default chase equivalence with Traditional even with an old free
pose saved, rising-edge presses, keyboard/menu/selector control, manual-chord
precedence, free-pose persistence, separate heights and held720 direction.
The actual-game test cycles all five views on all twelve parks while exercising
the canvas presentation correction. The original posed mesh is projected in
portrait/landscape at both heights. That test caught Close cropping the body
before the torso-focus correction; all follow presets now frame the full mesh
in this bounded rest-pose test.

These tests use real assets, physics, scripts and camera code with renderer,
audio and DOM boundaries stubbed. They do not prove every trick/contact view,
actual GPU appearance/FPS or physical-controller acceptance. The player
confirmed the black flicker is gone in0.2.112; that drawing fix is retained.
The broader native/HD/SFX/gameplay/career objective remains active.

## Bounded CPU evidence

Run `node tools/benchmark_camera_views.mjs` for the versioned receipt. Eight
authored-face synthetic straight-line contexts advance chase at120Hz and
outputs at60Hz; these are not physics routes. Two warm and three measured
alternating-order passes include camera/visibility queries, and exclude scene
construction, physics, skins, rendering/GPU, shadows, textures, audio and
multiplayer. Process CPU quantization and background host activity limit
precision. These are not FPS, peak latency or user-controller measurements.

| Path | Median process CPU ms/frame |
| --- | --- |
| previous-free | 0.0164 |
| free | 0.0284 |
| chase | 0.0164 |
| close | 0.0203 |
| low | 0.0161 |
| wide | 0.0203 |
| toggle | 0.0203 |

All validation-pass outputs are finite and normalized. No graphics assets,
textures, meshes, lights or render passes were added.0.2.113's separate JSON
receipt remains historical; compare paths within a run rather than inferring
an across-run speedup from uncontrolled host timing.
