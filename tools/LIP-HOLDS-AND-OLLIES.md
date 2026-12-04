# Requested lip holds and ollie presentation, 0.2.126

## Indefinite coping holds

Stationary lip scripts now hold until the Grind action is released. The
game explicitly enables unlimitedLipHolds on AirTrickScript. Its default
interpreter still reproduces the executed native stat-based timeout, so the
retail fixtures remain an independent check of what the original did.
This gameplay change is requested behavior, not a claim of native parity.

Each continuous hold can add at most1,000 base points beyond its initial
trick award. Normal combo multiplication and depreciation remain. Once the
allowance is spent no more hold-score events are emitted; waiting does not
add tricks or multipliers. Re-entering a stall starts a new ordinary trick.
The script's duration used for quadratic points and release speed saturates
at90 ticks (three seconds), preventing an arbitrarily long hold from creating
unbounded drop velocity. Release still plays the original exit sequence/SFX.
Moving rail grinds and manuals retain their balance/overbalance behavior.

All twelve original lip scripts pass60-second holds at30/60/120Hz in both
stances, followed by another60 seconds without points and a release. Actual
Marseille tests hold all twelve moves beyond their old timeout, check a stable
score/position, release and regain physical support in Hawk/Rowley and both
controls. Native interpreter/time-limit evidence still passes separately.

## Neutral ollie animation

The neutral flatground ollie uses its existing21-frame source clip across
the predicted flight duration from launch vertical speed and current ordinary
air gravity. Presentation pitch rises smoothly to20 degrees at15% of flight,
levels the two source foot joints at50%, then reaches an8-degree nose-down
angle at85%. It holds that modest nose-first approach until contact. Actual
contact still switches to the landing animation immediately.

The final posed foot line determines the correction, including mirrored
stances and any current body pitch. Rotating around the feet's center keeps
that anchor fixed. Physical trajectories, collision Up and native integer
air-frame calculations are not changed. Bowl guides, wallrides, lip poses,
bails and scored trick scripts do not receive this neutral-ollie correction.
The existing avatar root transform and retimed clip phase already transmit
the result to other players; no new network field or skinning pass is needed.

Tests use the actual joint data to check foot pitch, center preservation and
unchanged pose arrays at multiple headings/stances. The real Marseille loop
checks takeoff/apex/descent, peer root agreement and landing in both controls.
This is the player's proposed first animation adjustment, pending visual and
physical-controller feedback. It adds no texture, mesh, light or render pass.

Run targeted checks with:

```
node --test tests/lip-tricks.test.mjs tests/hangtime-lip-stats.test.mjs tests/ollie-pose.test.mjs tests/skater-animation.test.mjs
node --test --test-name-pattern="all12 lip moves|neutral flatground ollies" tests/start-screen.test.mjs
```

## Player correction,0.2.127

Flatground ollies retain their original clip timing and native body frame.
The leveling correction now applies only to slope takeoffs (Up.y between
0.35 and0.9999), excluding guided bowl airs. This supersedes the126
flatground adjustment described above.

## Full ollie revert,0.2.128

At the player request, the experimental pitch correction and flight retiming
are removed entirely. Flat and sloped takeoffs both use the original ollie
animation selection and native body orientation. Sections above are historical.
