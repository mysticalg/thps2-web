# New York subway access — 0.2.77

Collecting the five Subway Tokens previously completed the collection goal,
but their source links were never dispatched. The browser now sends each
original type33 pickup's link331 to actor333. Its original script waits for
five signals, finishes, then sends its linked death pulse on the next AI tick.
The source chain kills crate527 (checksum10d0ee4c) and crate730 (9a658aa7),
sets career flag5 and enables rail719. The two original geometry objects661
and849 disappear from rendering and physics. Saved flag5 dispatches restore
node728 on restart/reload; tokens themselves reset each run.

Evidence is in assets/ny-subway.json and retail-ny-subway-evidence.json.
The export retains source SHA, original words, instructions, offsets, links,
token positions, barrier checksums and access rail flags. Native AI/parsing,
GetVariable, Die, SendDeathPulse and linked pulse traversal execute for61
ticks across five sequences: idle, four signals, spaced five, consecutive
signals, and unsigned-byte overflow. Captured outputs stop at node dispatch
into the remaining scene. The browser matches every cursor/count/active/wait
state and pulse ordering. Recovered retail routines:

- 80047c3c..80047cc0: script-only AI, bit input and byte counter.
- 800464a0 /80046560 /800477ec: script parser, command and variable dispatch.
- 800463a0 /800463ec /8004bd5c: Die and one-shot linked death pulses.
- 80057810..80057844: rail constructor active flag kernel (eight executions).
- 80057304: rail enable state (four executions).

Native rails start inactive when their chain start's flags contain0x40.
NY's access rails719 and965 have that bit. This release applies that initial
state to these two recovered chains and enables719 through the token script.
It does not yet generalize script activation to every map's inactive rails.
Rail965 belongs to the separate flag6 shortcut and stays inactive here.

An actual game.js check crosses each pickup's collection volume, waits the
native AI ticks, verifies the collection goal and saved flag, verifies source
barrier collision rays before/after, and catches a real grind on718:719 after
unlock. It also checks the exact barrier render cohorts, restart and reload.
The route repositions near the tokens and rail; it is not a continuous player
route, rendered browser inspection or physical controller acceptance.

Cost: a1997-byte JSON asset loaded only in NY. No additional HD art, lights,
shadow passes, actors or triangle-query store. The two barrier objects have no
gap polygons; activeObjects can return the existing gap-object array unchanged.
Three render cohorts split only these two source objects from the remaining
park, retaining material batching. Static HD level groups232→233, with the
same triangles; this is a candidate draw-group count, not measured GPU calls.
Recorded rule-step CPU medians at spawn: baseline0.00732ms,
locked0.00829ms, unlocked0.00883ms per120Hz step. Excludes physics, animation,
audio, rendering, native scheduling, GPU/driver memory and actual FPS. See
ny-subway-cpu-0.2.77.json for method and batch-average measurements.

NY hydrants/water, train, remaining actors, portal visibility, shortcut flag6,
campaign/mode gating, full native scene scheduler and other linked effects
remain unfinished. No unlock sound is invented: this source chain has no SFX
instruction. Existing collection sounds remain unchanged.

Reproduce:
```
python tools/export_ny_subway.py
python tools/probe_retail_ny_subway.py
node --test tests/ny-subway.test.mjs
node --test --test-name-pattern="NY token pickup" tests/start-screen.test.mjs
node tools/benchmark_ny_subway.mjs
```
