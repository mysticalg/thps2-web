# Rail admission, 0.2.120

The ordinary grind path now tests swept body movement against nearby rail
spans. The previous browser adapter tested only the final wheel position and
required more than 80 ms in the air, preventing ground catches and missing
fast approaches immediately after an ollie. A normal ollie has no general
rail inhibition in the supplied retail code. Departures have specific timers:
an ollie off a rail sets 5/5 frames, while LeaveRail sets 5/15 frames for the
general and same-chain timers. The current 60 Hz timer adapter and replay state
retain those distinctions. A descending state-2 air guide cannot catch a rail.
An intentional inward balance drop also starts the departure timers, preventing
a held Grind button from catching the same coping again during the roll-in.

This implementation was checked against the supplied retail executable, not
only the competition-demo reconstruction. Retail Rail_Update at 0x80057e4c
contains angle weighting absent from that demo owner. It normalizes horizontal
velocity and rail direction, then ranks candidates by
`distance * (4146 - abs(dot))`. Reach is
`trunc(distance * (8192 - abs(dot)) / 4096) <= 100` source units. Native body
height and terminal endpoint checks still apply. Almost parallel entry can
clear the last inhibition frame. Near-zero along-rail speed uses negative
native Front to choose travel direction. The browser converts its positive
travel Front and wheel-seat coordinates at this boundary.

`rail-contact.js` retains an integer implementation of the executed
0x8008ea18 closest-line kernel, including its independent parameter clamps,
parallel behavior, GTE input reduction and SDK square root. The browser
adapter corrects the finite-segment boundary cases when moving at 120 Hz:
otherwise a clamped skater endpoint can be paired with a distant extrapolated
rail point. Exact parallel 720 input also reaches this case. Interior native
results remain in use. Stationary bodies do not receive that moving-segment
correction. Native ranking, reach, height, endpoint and timer gates follow the
corrected geometric result. This is a documented browser geometry adaptation,
not a claim of bit-identical full native movement.

The requested head-on lip assistance retains its existing window and native
pose/velocity admission checks. Angled ordinary grinds use the swept path.
Snapshot-only `tryGrind()` callers without a previous body position retain
their point query; actual physics supplies the previous body position. Native
rail chains, material IDs, trick scripts, contact/loop/exit sounds and scoring
callbacks are retained. No missing rail authoring is inferred here.

The query caches immutable fixed-point endpoints, bounds and chain adjacency,
and rebuilds when an array, endpoint or chain changes. Bounds reject distant
spans before the integer work. Caches use weak keys and contain no skater
choice or cooldown state. The latter belongs to the replayable physics object.

`probe_retail_grind_entry.py` reproduces 1,972 captures: 387 closest-line cases,
1,416 angle/reach/height/endpoint cases, 16 initial input gates, 145 timer cases
and 8 departure cases. The original scalar/vector/normalization/square-root
instructions execute. GTE operations are modeled; graph endpoint results are
controlled inputs. The admission capture stops before ledge-side collision
classification. No live scheduler, scene traversal, animation or renderer runs.
The original executable stays outside the repository. The captured fixture is
`tests/retail-grind-entry-evidence.json`.

```
python tools/probe_retail_grind_entry.py
node --test tests/rail-contact.test.mjs tests/grind-transition.test.mjs
node tools/benchmark_grind_catches.mjs
```

The bounded Marseille comparison uses the same rounded geometry, 217 native
edges above -40 m, both profiles and four travel/approach directions. In 1,736
fresh-air approaches, published 0.2.119 caught 376 within 150 ms; the candidate
caught 1,666, all before 80 ms. Matching the requested chain improved from 222
to 1,642. Some routes still miss or choose a neighboring rail, especially at
overlapping heights; this does not establish all possible edge approaches or
all maps. Wallride-to-rail transitions also need further work.

See `grind-catches-0.2.120.json` for individual routes, source hashes and CPU
measurements. The warmed query comparison uses identical input counts and
excludes physics/world construction. The route-level CPU averages include
construction and different paths/step counts, so they are not a full-frame
speed comparison. Neither benchmark measures rendering, peers, audio or GPU
FPS. Browser access remains unavailable in this chat.
