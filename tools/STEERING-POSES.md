# Original lean poses and truck cue,0.2.88

Traditional ground steering now selects the recovered regular/mirrored and
crouched lean clips instead of retaining the base ride pose. Native target
frame calculation, signed interpolation and eligibility guards control the
pose. Four missing clips6/7/9/10 are copied unchanged from animations-all.json
into lean-animations.json. All twelve selectable skaters skin these poses
with their own recovered rigs. Multiplayer sends the selected held frame at
rate0, so peers do not extrapolate through the rest of a lean animation.

The crouched limit poses request original global sound232 at volume8192,
pitch0, with the source signed horizontal-speed gate and repeat latch. The
input owner clears that latch when neither digital left nor right is held;
analogue input can therefore request repeated cues as in the executed code.
No invented throttling is added. Existing Web Audio playback handles the
request; full original SPU voice allocation/overlap and perceptual audio
acceptance remain unverified. Remote movement/poses are shared; this does
not add remote skater audio replication.

## Executed retail evidence

`python tools/probe_retail_lean.py` runs the supplied executable through
Unicorn. Actual interpolation80014490, CalcAnimLeanFrame800144f4 and
HandleTruckSqueakSound80017674 execute. Model/RunAnim callbacks supply
clip/frame writes and record start, held-frame and range requests. SFX
requests are captured. Cases include:

- 90 interpolation cases, including1/3/5-frame steps and signed direction.
- 162 speed/latch cases around the signed x/z boundary, including its
  asymmetric negative rounding. Vertical velocity does not gate this cue.
- 3432 lean cases across mirror/crouch, sharp range, clip priorities,
  source frame boundaries, speed and latch states.
- 2160 successive native steering/pose updates from24 controlled traces.
  The browser controller matches these at30/60/120Hz, including sound timing.

The adapter owns only eligible lean frames. Kicks, landing, stance switches,
manuals, grinds, lips, wallrides, airs and bails retain their higher-priority
paths. The ground adapter resets with the existing steering-owner resets;
full original owner scheduling remains unfinished. Source return requests
to crouch8 range19..26 are recorded, but the existing browser crouch/charge
animation still controls that base pose. Native animation clocks/blending,
the full range loop and other source animation ownership are not proved.

Game integration checks all twelve skaters' finite skinning, actual outgoing
held-frame packets, stationary silence, moving digital-latch/release behavior,
original cue gain/pitch requests, kick priority and partial-tick replay.
Native probe frames and inputs are controlled; full original actor motion,
collision, matrices or scheduler fidelity is not claimed. All432 automated
tests pass, including the prior air, camera and bank regression checks.

## Held-frame work and resource cost

Local and remote actors now reuse skin buffers for identical full held
poses. Clip, phase, loop mode and mesh identity form the cache key. Local
crossfades keep updating. Root movement/orientation, networking, board masks
and shadows still update, while changed frames and character replacement
invalidate the cached body. Tests check actual BufferAttribute versions,
moving roots, frame/model changes and multiplayer behavior. This reduces
CPU skinning and vertex-update flags; it does not measure GL uploads/FPS.

`benchmark_lean_skinning.mjs` uses all12 actual model/rig pairs and all four
lean clips:24 contexts, eight alternating120-frame pairs, two warm pairs
omitted. Held-pose skin calls120→1; changing30Hz frames sampled at60Hz
120→60. End-position hashes match in every pair. Largest context medians
for held work0.03102→0.00047ms/frame and changing work0.03370→0.01558ms/frame.
These exclude game blending, physics, camera, shadows, rendering, audio,
network and GPU. Geometry construction/hash/disposal are outside timing;
power state is uncontrolled. This illustrates the workload; actual game
cache branches are validated separately by buffer-version tests.

The paired48-context Marseille physics workload against0.2.87 measures
11520 steps/version. Recorded median route average0.04398→0.04662ms/step,
p95 average0.05642→0.05820ms; worst0.07783→0.09770ms. Endpoints and grounded,
airborne and bail counts agree across all48 routes. These are bounded CPU
workloads, not original trajectory parity or peak frame latency. Reports
lean-skinning-cpu-0.2.88.json and lean-physics-cpu-0.2.88.json record sources,
machine and individual contexts.

The four-clip asset is220989 bytes. The newly referenced existing raw WAV
adds11804 bytes transfer /23520 decoded float bytes per map. No new texture,
geometry, light, shader or rendering pass is added. Source poses, original
WAVs and existing HD assets remain unchanged. Export/reproduction details
are in export_lean_assets.py and lean-assets-evidence.json.

Live GPU frame times, physical-controller feel, audible comparison and large
multiplayer acceptance remain unverified. Full native air/turning/braking,
other actors/career, SFX and964 additional-park HD paths /65 sheets remain
under the unchanged broad goal in PORT-PROGRESS.md.
