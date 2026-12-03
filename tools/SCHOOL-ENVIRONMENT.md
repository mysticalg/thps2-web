# School II gym access and visibility, 0.2.74

The old text disassembler printed `SetVisibilityInBox(1, )` and silently
discarded its box payload. The new export recovers25 commands and60 aligned
six-integer boxes from `sksl2_t.trg`, including the four equivalent restart
lists. It preserves source/executable hashes, mode, inside/outside selector,
byte offsets, object-origin selections, contact polygons and both startup
clock scripts. Source Y is inverted when exporting browser coordinates.
Source geometry and texture PNGs are unchanged.

Retail command141 at8004cd6c reads mode and inside selector, aligns each box
to4 bytes, shifts its integer coordinates by12, and calls8004f358. Modes0/1
affect the current player; modes2/3 temporarily clear the player pointer to
affect both. The item kernel selects inclusive object origins, not bounds.
Its outside branch requires an origin outside on all three axes. The browser
uses precomputed origin selections; a native fixture independently validates
the boundary and flag semantics on91 executed cases. These include region
usability, two-player masks and the game7 override. Single-player hidden flags
are0x41. Twelve executed cases from collision preprocessing80099e54 confirm
that fully hidden items and dead items are rejected. Rendering, collision,
camera rays and shadow queries therefore share the browser visibility state.

Actors191/192 are original script-only baddies with flags1/2/4: created at
startup, active and under manual suspension control. Their authored words now run through a
small clock interpreter. The retail AI kernel80047c3c..80047cc0, parser800464a0
and command handler80046560 execute3020 captured ticks. Every cursor, wait,
active state and output matches JavaScript. Native SFX and pulse calls are
captured boundaries; no full native scene, GTE or scheduler is executed.
Wait decrement and parsing occupy separate AI ticks. Browser clocks advance
at30Hz while physics runs at120Hz; exact whole-game native frame parity remains
open. Actor191 sounds alias266 and enables node195 at AI index501, sounds it
again at532, then disables approach triggers via196/197 at653. Actor192 adds
the initial and later recurring bell. The original decoded School bank alias
266 is exposed without creating new PCM or substituting a generic cue.

Node195 enables trigger object37. Contact193 reveals trigger38; contact194
pulses822/821/823. These hide the closed doorway713, reveal the linked open
door/interior objects, and set career flag4. Restore824 replays the doorway
state on a later run. The browser saves flags per map across Free Skate and
timed runs. This is a browser adaptation of native campaign persistence, not
native per-skater career progression or mode gating. The two contacts use
original polygons and a swept board approximation. A game-loop test advances
the clock, physically crosses both polygons, checks original sound, rendering,
collision, saving, restart and reload. It starts near the authored contacts;
it does not establish an ordinary full controller playthrough.

The gym entry/exit portals use pairs of oppositely wound source polygons.
Their contacts use front-to-back line crossings, preserving that direction;
two-sided proximity tests would run both commands on the same crossing and
hide a room immediately after showing it. A regression crosses the real entry,
exit and entry again. A separate physical route confirms that the closed
doorway blocks the skater, while the opened doorway admits the same approach
onto continuous original interior support without falling through the floor.

Other recovered visibility portals now execute on entry and can run again.
`SetInitialPulses(1)` limits only outgoing `SendPulse`, not the preceding
visibility commands. The former whole-node one-shot guard incorrectly left
rooms hidden when a player returned. Regression routes cover this distinction.
Active trigger arrays cache by visibility revision instead of filtering all
gap objects every physics step. Static meshes partition into ten shared
visibility cohorts before atlas batching, preserving every source triangle.
This avoids one draw object per authored object. Full static groups rise99 to
155 because independently hidden rooms can no longer share one mesh; startup
draw candidates are89 and the gym-open state has92. These are static groups,
not measured driver draws or GPU FPS. See PERFORMANCE.md and the paired CPU
report for scope and measurements.

Gonz's moving support, cues and rail activation are connected in0.2.75; see
GONZ-PLATFORM.md for executed evidence and the moving-collision limits.
Remaining: five programmatic gap endpoints,
dynamic vehicles, other actor scripts, full trigger VM, pickup/body/light
visibility, native suspension and contact scheduling, full per-skater campaign,
ordinary controller playthrough and real browser GPU FPS. Only static level
objects are changed by this visibility adapter. Other maps' reconstruction and
remaining HD coverage are also unfinished.

Reproduce:
```
python tools/export_school_mechanisms.py
python tools/probe_retail_school_environment.py
python tools/bind_school_environment_audio.py
node --test tests/school-environment.test.mjs
node --test --test-name-pattern="School II gym clock" tests/start-screen.test.mjs
node tools/benchmark_school_environment.mjs
```
