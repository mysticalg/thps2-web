#720 aim after a grind, 0.2.115

The player reported turning/spinning in the air after a grind while holding
one direction. The custom720 PointSteering target can be unwrapped beyond a
full revolution. The source-based rail frame rebuilds heading from atan2,
which legitimately wraps it to a principal angle. Rebasing only while
physically grounded left the old full-turn target intact during rail contact.
On exit, ordinary air aiming consumed that difference as a queued rotation.

ControlProfile.read now accepts an attached-state cue (defaulting to the old
grounded cue). The game supplies ground, grind, lip or wallride attachment.
While attached, PointSteering keeps the equivalent target nearest the actual
heading. Native guided air is excluded so intentional airborne circles retain
their turns. The native rail frame, trick exit scripts, velocity and scoring
kernels are unchanged; this is compatibility between native wrapped heading
and the user-requested custom720 control system.

The regression reproduces the old failure with +/-two prior turns, rolling
or jumping from a real SkaterPhysics rail at30/60/120Hz. The old path turns
in the first airborne tick despite a held unchanged aim. The corrected path
holds its heading and retains forward velocity. An actual-game/controller
boundary test seeds both windings on an original long Marseille rail, charges
and releases an ollie through the real input/script loop, and rejects a
queued full turn before landing. Manual/grind/fakie/source replay tests remain
separate safeguards. This does not claim physical-controller acceptance or
that every authored grind-off pose has been visually reviewed.

Reproduce:
```
node --test tests/grind-transition.test.mjs tests/control-profiles.test.mjs
node --test --test-name-pattern="actual720 controller input cannot carry" tests/start-screen.test.mjs
```
