# Native Wallie award and launch evidence,0.2.129

The retail wallride jump prefix at8001c284..8001c364 awards WALLIE200,
lock1, before the rest of the jump. The browser previously awarded only its
existing Wallride exit entry. A successful wallride jump now emits Wallie once
and adds its own200-point locked trick through the existing score/history
queue. Ordinary jumps, neutral wallride exits and grind transfers do not add
it. Original ollie animation and current physical launch remain unchanged.

probe_retail_wallie.py records1,728 actual prefix executions across Hawk,
Mullen and Steamer, Special/switch contexts, four source states, four normals,
three incoming velocities and three charge values. Only Trick_Trick's queue
boundary is intercepted to record its actual name/points/lock. Original GetStat,
vector scale/add, flag, charge and velocity instructions execute. The kernel
in wallie.js matches all outputs exactly; runtime currently consumes only
the recovered award. Full-frame movement integration is still open.

For state5, the source forces full charge from live Air/Ollie stats, adds
two times the signed-short polygon normal to acceleration and adds-61440
to native vertical velocity. The later normal jump boost is outside this
prefix. The port's existing8m/s outward velocity and max-based vertical
launch are retained pending capture of the acceleration/integration owner
and later jump path. These captures do not justify treating acceleration
as an immediate velocity impulse or claiming complete native wallie physics.

The separate continuous-sound probe records12 actual start/retain/stop paths
for wallride voice handles. State5 starts alias15 at volume8192/pitch0 only
when no wallride voice exists, retains it otherwise, and stops/clears it on
other states. This confirms the existing loop binding; no new WAV or substitute
sound is introduced. Frame scheduler, scene collision and full audio hardware
are not emulated. The existing500-point Wallride exit award remains; its
separate retail caller is not recovered by this prefix.

Tests compare all1,728 launch-prefix outputs and12 voice lifecycles, verify
one-shot physics events, and run the actual Marseille wallride/charged-jump
route in both controls. That route now displays Wallride plus Wallie, base
score700 with multiplier2, while preserving the recovered pose and sound cues.
App rendering/audio boundaries are stubbed; physical-controller feel and
actual GPU FPS remain unverified.

No HD texture, shader, light, mesh, skinning pass or render pass is added.
This adds one physics event and one score-queue entry per wallride jump.
The recipe-bound Marseille cache is regenerated; geometry/objects/statistics
are identical apart from its build signature. The broad goal remains active.

Reproduce:

```
python tools/probe_retail_wallie.py
python tools/probe_retail_wallride_audio.py
node --test tests/wallie.test.mjs
node --test --test-name-pattern="awards a charged Wallie" tests/start-screen.test.mjs
```
