# Additional park gaps, 0.2.76

The ten remaining TRG graphs contain1046 GapPolyHit commands. The export
preserves original node/checksum/target/links, command order, source hashes,
object origins/bounds, retail definition addresses/flags/points/names and
career trick text. Each map has its own asset, so loading one park does not
download every graph. Only original level objects are used as physical
polygons; object-library prototypes do not become imaginary placed triggers.

Eight verified retail profiles now use the existing executed gap queue and
career bookkeeping kernels: Marseille, New York, Venice, Skate Street,
Philadelphia, Bullring, Chopper Drop and Skate Heaven. Profile indices use
the existing original scene/career mapping. The old disassembler's
SetGameLevel parameter is not taken as a campaign index: these files contain
0/1 values even for later parks. These eight graphs contain963 gap
commands and303 definitions;932 commands have source polygon geometry. The
others remain nonphysical until their activation paths are recovered. Unknown
outgoing type24032 in Skate Heaven has no definition in the recovered table:
it is preserved without invented points. Matching an existing pending gap
still follows the retail queue's normal incoming-checksum behavior.

Warehouse and Roswell use older layouts/IDs and do not have verified matching
retail profiles here. Their83 commands remain exported for research but are
not enabled. Two Roswell IDs numerically match entries in the newer table;
that is insufficient to establish the intended bonus-map definitions. The
runtime rejects those unverified profiles instead of awarding guessed names
or scores. Their existing skating/items/trick scoring remain available.

New York and Philadelphia use high-numbered gap IDs (such as22408/22421 and
12502/22512), so using only the career table's simple numeric range would miss
their special objectives. The source commands retain those full IDs. Sixty-six
additional executions of the actual retail record/index/bank/clear routines
cover New York, Venice and Philadelphia's grouped and trick-over-gap goals.
The group/trick counts are supplied from their recovered definition flags;
native map/type lookup, bitsets, pending-pointer replacement, name matching
and clear logic execute. Goal-query/award and UI calls are captured boundaries.
This extends the earlier285-operation School II/Hangar fixture; it does not
execute native campaign initialization or its full scheduler.

ParkGapRules reuses the shared retail20-slot gap queue, state cancellation,
deferred grind/manual awards, native points/cue161 and career bookkeeping.
The authored polygons use front-to-back crossings. Source relays can send
their limited outgoing pulses; unsupported linked actor/visibility/condition
commands are recorded for later work. They do not complete invented object
objectives. Physics now supplies the actual bail guard to gap commands.
Discovered gaps save per map independently of banked objective candidates.
As with existing browser goals, local career-gap evaluation is available in
Free Skate and timed runs; full native per-skater mode/campaign gating is open.

Automated checks validate all exported hashes and object/checksum matches,
all eight supported graphs' scoring/cues/cancellation, and the66 native career
operations. Game-loop routes physically cross a source pair in each verified
park, bank points and check saved discovery. Those routes start near each
endpoint and reposition between them; they do not establish continuous full
player routes or physical controller acceptance. A separate Venice test sends
its four transfer polygon sequences through banking and verifies the original
goal label, completion and saved progress. Other parks' ordinary objective
routes, dynamic objects, secrets and full trigger effects still need recovery.

The adapter retains only the polygons referenced by gap objects:4246 triangles
across the eight parks, instead of copying all64168 exported collision triangles
into its additional query store. Physics keeps its own unchanged world data.
Bounds rejection precedes ray/triangle temporaries. No HD image, GPU buffer,
render target, light or shadow pass is added. Component rule-step CPU medians
at the exported spawn range about0.003–0.015ms per120Hz step on the recorded
FX-8320. This is not whole-game GPU FPS, peak frame latency or driver memory.
See PERFORMANCE.md and park-gap-cpu-0.2.76.json for exclusions.

Remaining: unreferenced/actor-driven endpoints (including School II's five
checksum-less extension commands), correct legacy bonus-map definitions,
object goals, dynamic vehicles, other linked secrets/trigger effects, full
native collision/GTE/frame scheduling and campaign progression. Remaining HD
coverage and actual GPU/controller acceptance are also unfinished.

Reproduce:
```
python tools/export_park_gaps.py
python tools/probe_retail_other_career_gaps.py
node --test tests/park-gaps.test.mjs
node --test --test-name-pattern="eight additional parks score|Venice native transfer" tests/start-screen.test.mjs
node tools/benchmark_park_gaps.mjs
```
