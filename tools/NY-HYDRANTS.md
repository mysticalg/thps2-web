# New York hydrants — 0.2.78

Three original command polygons (nodes162,782,783) pulse the kind4 counter,
hide the closed hydrants and start source wait/audio actors. Each point's
SetInitialPulses(1) prevents duplicate progress/sounds. The original geometry
defines the required contact height; no invented air-state gate or enlarged
trigger is added. Source node330 hides all three water cohorts at startup via
nodes786/788/792. Activation hides three corresponding closed cohorts, then
actors895/896/897 wait5 native AI ticks and send a one-shot death pulse to
reveal the source water. Existing source texture/blend state is preserved.
Animated water UV/SPU/stereo/GTE parity is not established by this work.

Retail evidence:98 executed script-only AI ticks,25 counter cases and20 radial
audio envelope cases in tests/retail-ny-hydrants-evidence.json. The exported
words, instructions, offsets, links, source SHA, actor positions, source
object/checksum matches, complete visibility boxes and goal record are in
assets/ny-hydrants.json. Test code checks every AI cursor, wait, active state,
loop interval, counter call, sound request, loop position and death pulse.

The retail C_GOALCOUNTER gate queries kind4 (the older demo reconstruction
uses kind1). The actual Panel_GoalCounter finds the current level's kind4
record, takes its target3, increments the player counter at+0x1240 and replaces
it by99 on completion. It awards kind4 once. Non-career game modes, an already
awarded kind4 goal, playback and a missing kind4 record suppress the update.
Career-query, award/UI formatting and dispatch into the remaining scene are
controlled native execution boundaries. The existing browser game runs goal
rules in Free Skate and timed runs; full native mode/campaign gating remains open.

Sounds: original NY aliases362 (burst) and363 (water) already existed as raw
PCM assets but were unbound. The recovered looping command's second value20
is the positional-update interval, not volume. Three source actors898/899/900
have independent Web Audio loop identities sharing the same decoded buffer.
Native note/volume modifier/loop points and pitch tables remain in use. Camera
distance uses the executed octahedral distance and radial envelope, with the
source far4096 and near512 world units. Camera positions quantize to integer
source units. Positional refresh occurs on the30Hz frame modulo20, plus voice
start. The browser uses a mono radial envelope; native camera/GTE stereo phase,
SPU envelopes, reverb and exact voice timing remain unfinished.

Relevant retail routines:80047c3c..80047cc0 AI;80047f1c script-only commands;
80046560 base commands;80065534 counter;8004f8b8..8004f990 radial envelope
before GTE/stereo;8004ebc4 distance. Original visibility selection uses the
previously executed item-origin kernel8004f358; all exported cohort memberships
are checked against original object positions and inclusive box bounds.

Game-loop evidence (updated0.2.79): seed a short approach on the authored sidewalk
near each hydrant, charge and release an ordinary baseline Tony ollie, cross its polygon and
check the counter, original source water cohorts, burst and three loops. A
ground roll does not count. Moving back to the distant source spawn mutes all
water voices. Restart restores closed hydrants and stops loops; reload keeps
the completed goal and resets per-run water. DOM, WebGL and audio output are
stubs; this is not a rendered browser/physical controller/full continuous route.
The test explicitly asserts Special is inactive. The original0.2.78 check used
Special because ordinary jumps fell short;0.2.79 recovers the ordinary native
movement order and backward trigger probe (FREE-AIR.md) without changing the
jump impulse or trigger size. Full per-skater/career stats, upgrades and complete
vertical/frame/collision integration still need recovery and play testing.

Budgets:6226-byte map-only JSON,18 additional trigger triangles (390→408),
and two newly bound existing WAVs totalling47296 transfer bytes /94416 decoded
float bytes, shared by all three emitters. No new texture, geometry triangles,
light or shadow pass. Visibility cohorts preserve batching: static candidate
HD groups233→242; initial visible230, all three hydrants open239. The8508
rendered source triangles are unchanged. These are static candidate groups,
not measured GPU draw calls. CPU rule-step medians at source spawn:
subway-only0.00769ms, closed0.01416ms, all-open0.01483ms per120Hz step. See
ny-hydrants-cpu-0.2.78.json for machine/method. Physics, animation, actual audio,
rendering, native scheduling, driver/GPU, peak frame latency and FPS excluded.

NY train, shortcut6, other actors/portals and full VM/campaign remain unfinished.
Broader HD coverage and actual browser GPU/controller acceptance remain open.

Reproduce:
```
python tools/export_ny_hydrants.py
python tools/probe_retail_ny_hydrants.py
python tools/bind_ny_hydrant_audio.py
node --test tests/ny-hydrants.test.mjs
node --test --test-name-pattern="NY hydrants respond" tests/start-screen.test.mjs
node tools/benchmark_ny_hydrants.mjs
```
