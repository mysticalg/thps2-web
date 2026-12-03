# School II falling support, 0.2.75

School II node210, checksum4a1b42fd, sends a signal to platform actor270.
The original prototype is checksum43dbb7c8, object3 in the object library.
The export preserves its authored position, angles, original words and36
prototype triangles with their flags/surface tags. Model loading handles the
initial checksum instruction; the motion stream begins at its following
`C_WAIT_FOR_SIGNAL`. Source PNGs and geometry files are unchanged.

probe_retail_gonz_platform.py executes720 retail platform AI ticks, including
no signal, immediate/delayed signal and repeated signals. The actual AI at
80044d74 runs the native parser800464a0, platform command handler8004560c,
setter80045de0 and physics8004539c. Every cursor, wait, active flag, angle,
angular velocity/acceleration and sound/pulse/camera request matches JavaScript.
Model setup, native collision/GTE and whole-scene scheduling are not run.

The native mode0 order matters: angle adds the old signed angular velocity,
velocity then adds acceleration and values-1/0/1 become0. Angles wrap at4096.
Consequently the initial acceleration1 does not move the support; the later
acceleration2 begins its fall. For a signal at AI index0, index42 plays
School alias268 and pulses215 to hide the old invisible standing barrier42.
Index73 has angle930 and requests the first impact sound40 and small camera
shake. Index97 settles at angle904, requests the second impact and medium
shake, then pulses rail212. Repeated signals do not restart the finished script.
The original decoded School bank aliases268/40 are bound without new PCM.

Restart command213 kills the linked rail212; the falling script enables it
after settling. The retail pulse dispatcher routes rail nodes to800573b0;
its80057304 active-byte kernel is captured for four disable/enable operations.
The browser removes the original211:212 segment at startup/reset and restores
that same source segment only after the native pulse. A game-loop route
crosses the authored trigger, sees the source model rotate, verifies both
impact cues and the earlier creak, enters a grind on the newly enabled rail,
then confirms actor, collider and rail reset.

The platform's36 original faces occupy a small child World with its own grid
and ray hierarchy. Updating it never rebuilds the park's static hierarchy.
World collision/camera/shadow queries include that child, with an XZ bounds
rejection for distant physics queries. Idle pose updates return immediately.
Native non-skateable tags remain intact; the authored rail supplies the grind
route. Tests compare every transformed vertex, preserve raw flags, check
camera queries at the old/new positions and verify static index identity.
Rendering interpolates the native angles; collision uses each30Hz pose.
Transforms and collision queries use browser floating point, not native GTE.
Full moving-body pushing/carrying parity and ordinary controller acceptance
remain unverified.

Camera shake setup is captured from80075190 after executing the relevant
static initializer8007a53c..8007a5bc. The amplitude/speed/decay globals live in
BSS: reading executable bytes alone yields zeros. Small/medium roll amplitudes
are25/30, speed600 and decay3. The browser applies this brief rotational
envelope to the rendered camera, leaving its base position/orientation cache
intact, and reaches exact zero again. Phase uses the browser's30Hz scene clock;
sine and quaternion arithmetic are floating point. This is not an executed
native camera-update or fixed-point/GTE parity claim. Native body broadcasts
from camera shake remain outside this adapter.

The actor reuses existing HD atlas files and adds no shadow pass or render
target. CPU-only paired spawn physics measures about0.022ms per120Hz step
with and without the distant idle collider. The motion-plus-collider sequence
averages about0.020ms per30Hz tick over180-tick batches. These are component
measurements, not whole-game GPU FPS, peak frame latency or driver memory.
See gonz-platform-cpu-0.2.75.json and PERFORMANCE.md for exclusions.

Remaining: five programmatic gap endpoints, dynamic vehicles, other actor
scripts, native moving-body contacts/GTE, full campaign/mode/suspension
scheduling, ordinary controller playthrough and real GPU FPS. Other parks'
scripts and remaining HD coverage are also unfinished.

Reproduce using the committed source snapshots/evidence:
```
python tools/export_school_mechanisms.py
python tools/probe_retail_gonz_platform.py
python tools/export_school_mechanisms.py
python tools/bind_school_environment_audio.py
node --test tests/gonz-platform.test.mjs
node --test --test-name-pattern="Gonz source contact" tests/start-screen.test.mjs
node tools/benchmark_gonz_platform.mjs
```
The second export admits the executed camera-initializer values. Source and
executable hashes must agree before admission.
