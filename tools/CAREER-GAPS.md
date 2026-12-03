# Retail career gap bookkeeping, 0.2.72

The source career table distinguishes a grouped-gap goal (kind2) and a
trick-over-gap goal (kind5). Gap definition metadata has a16-bit cancellation
mask and a separate16-bit career subtype:1 for grouped gaps,2 for trick gaps.
These upper bits are not pending/completed flags. School II's subtype1 records
are3400/3409/3412 (Roll Call rails); subtype2 is3304 (TC's Roof Gap). Hangar's
corresponding records are2701/2709/2710 and2702.

probe_retail_career_gaps.py executes285 operations using the actual retail
map/type lookup tables, bit operations, pending-pointer branches, PANEL bank
loop and case-insensitive substring routine. Existing-goal queries, awarded
goals and UI message outputs are controlled boundaries. Native routines:

-80024c90: discover a gap and schedule career candidates;
-80024bb8 /24d9c: commit grouped/trick candidates and count objective bits;
-80066230..66328: PANEL bank checks queue names and clears both candidates;
-800653a4..653d8: conditional candidate clearing;
-8006e4bc: case-insensitive substring matching.

A normal discovery immediately updates the generic gap checklist in game
modes1,2,3, unless the editor guard is active. Career candidates are scheduled
only in native game mode1. Each actor has one pending grouped and one pending
trick gap. A new eligible grouped gap commits the previous grouped candidate
before replacing it. Duplicate/already-counted gaps and completed objectives
are checked by native bitsets. Group completion requires all subtype1 bits.
This replacement behavior matters even before a bank; a simple set of all
currently pending gaps would give different results.

PANEL banking scans all surviving raw queue names for the kind5 goal parameter.
Matching is a case-insensitive substring, so Kickflip To Indy or Varial Kickflip
can satisfy Kickflip, and FS NoseGrind can satisfy NOSEGRIND. It does not require
that exact trick at both geometric endpoints. Only the current pending trick
gap is committed. Banking clears it even after a name mismatch, then commits
and clears the current grouped candidate. The captured clear kernel retains
candidates while manual/grinding/wallriding, and otherwise clears them. Runtime
reset/bail explicitly discards pending candidates; exact native caller/frame
ordering for those transitions remains unverified.

The shared browser helper agrees with all285 executed operations across
School II and Hangar, including mode/editor gates, already-completed goals,
replacement/duplicates, substring variants,50 queue entries and clear states.
The browser retains its existing local goal behavior in both Free Skate and
timed runs by applying the career evaluator there; those modes do not claim
native campaign/mode scheduling parity. Group/trick attempt bits reset for a
new browser run; completed objectives and discovered-gap lists persist per map.
Discovery survives a bail, independently of an uncommitted objective candidate.
Full per-skater career state, rewards/wallet/upgrades and native run lifecycle
are still unfinished.

School II now completes Roll Call and TC Roof objectives through this helper.
Hangar uses it for Hangtime and Nosegrind over the pipe, replacing the previous
endpoint-name inference. The existing Hangar geometry/timing adapter remains;
this does not replace it with the entire native gap command VM. Raw queue names
are passed to rules before banking clears the queue. Discovery saves occur on
native-style record events, and reload starts fresh attempt bits.

Game-loop tests deliver the authored School II polygon contacts, bank the three
Roll Call candidates, perform a real Kickflip script for TC Roof, and check goal
UI/save/reload behavior. A Hangar test performs a real FS NoseGrind script and
banks it with the authored pipe contacts. Separate physical route tests still
cross and land the original Hangtime/pipe paths. The objective integration tests
position/deliver contacts deterministically; they do not establish ordinary
controller playthroughs, full-level accessibility or live GPU FPS.

Reproduce:
```
python tools/probe_retail_career_gaps.py
node --test tests/career-gaps.test.mjs tests/level-rules.test.mjs tests/school-rules.test.mjs tests/routes.test.mjs tests/start-screen.test.mjs
```
Evidence is in tests/retail-career-gap-evidence.json, including executable hash
and controlled output boundaries. Other maps' gap scripts, programmatic School
II endpoints, linked secrets/dynamic actors, campaign progression, remaining HD
artwork and real browser/controller/performance acceptance remain open.
