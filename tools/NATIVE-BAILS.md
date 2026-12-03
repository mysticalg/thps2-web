# Original bail scripts, 0.2.84

Bails now use the recovered retail selector and bytecode graph instead of a
single animation with a fixed respawn timer. The scripts choose impacts,
slides and get-ups, schedule original sounds, hide/restore the board and
control freeze, friction, velocity and gravity. Recovery restores kicking
where the fall finishes. Board visibility and the nine additional poses are
also available to same-version multiplayer peers. Invisible board meshes
are excluded from the projected skater shadow.

## Retail evidence

`python tools/probe_retail_bails.py` executes the supplied SLUS_010.66 in
Unicorn; no emulation is shipped in the browser. Captures include:

- 198 selector executions, all22 indices and the exact slow/fast boundary.
- 88 controlled cases /6570 UpdateScript calls, both mirrored states,
  ground/air state and speed changes, original integer SeedRnd/Rnd,
  animation starts, board masks, physics flags and sound calls.
- 144 friction/upward-clamp cases with signed inputs, two TimeScales,
  four friction values, three owner states and both limit flags.
- Four recovery input combinations: crouch and forward together select
  crouched recovery; all restore the board, zero velocity and set lockout4.

The table pointer comes from header word4: offset27596,22 short roots,
701 reachable records,12 animation indices. Nine missing clips are copied
unchanged from the recovered all-animation bank. Board parts are resolved
from semantic parts16/17/18 via the model-to-animation mapping and actual
retail constructor/BoardOn/BoardOff code. The demo Stats structure differs.
`bail-scripts.json` records source SHA256 values and the complete graph.

Animation frames and physics owner inputs in the native probe are supplied
to isolate the VM. Matrix/FRU updates, unit-vector normalization and model
starts are boundaries. Sound, vibration, blood and dust calls are captured.
This does not establish full native animation timing, collision or scheduler
parity. Generic request0 uses native speed selection; known rail/manual/lip
requests retain their authored indices. Five reserved empty EndScript roots
use the previous fallback in gameplay rather than leaving the player stuck.

Game integration tests run16 usable selectors through recovery on actual
Marseille collision, check finite poses, board masks, network state, no
respawn teleport and kicking afterward. Existing combo-loss/rollback checks
wait for the authored recovery instead of assuming two seconds. Manual
entry/exit captures now explicitly control forward as well as crouch:
128 cases confirm their separate bytecode branch. Opcode29 rates retain
the executed signed16.16 truncation. Bail and balance use one integer RNG
stream; other global actor/trick RNG scheduling remains unfinished.

## Resource and CPU cost

All414 automated tests pass for this release.

The extra animation/graph asset is880715 bytes. No new texture, mesh, light
or render pass is added. Fourteen newly referenced WAV paths add265720 bytes
of transfer and530208 bytes of decoded mono float PCM per map, including
Marseille. Existing PCM is reused; alias16 already shares another binding
where present. Warehouse/Roswell have no level alias16 and get no substitute.
The exporter compares unique paths against0.2.83, so regeneration preserves
the resource report. The main animation bank stays unchanged.

`node tools/benchmark_bails.mjs` measured134400 calls /266 recoveries across
16 selectors: largest context median0.03535ms per120Hz step and worst batch
average0.03893ms on the recorded machine. Includes World bail movement,
collision, VM and full pose interpolation; excludes skinning, camera,
shadows, audio, networking and GPU. Four warm batches are omitted and power
state is uncontrolled. These timings are not FPS or peak frame latency.
Source hashes/hardware are in `bail-cpu-0.2.84.json`.

Native button-mash recovery, full native collision and animation clocks,
some generic bail-trigger selection, dust/blood rendering and vibration
delivery remain open. Physics-only replay retains bail flags but does not
serialize the game-level VM. Live browser GPU/FPS, physical-controller and
large multiplayer acceptance are still unverified. Broader HD/gameplay work
continues; this release does not claim whole-game parity.
