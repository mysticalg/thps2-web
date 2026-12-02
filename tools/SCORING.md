# Retail scoring investigation

The supplied executable SHA is recorded in tests/retail-scoring-evidence.json.
probe_retail_scoring.py executes TotalTrickScore8006491c and TotalScore80064b60
for200 cases. Original integer arithmetic, repeat tables and landing modifiers
execute; TQ_SpinMultiplier80064850 is a controlled boundary returning the
requested spin bucket. This does not prove gameplay history or spin grouping.

The retail spin table is0,1,2,4,6,10, whereas the demo has0,1,2,4,8,16.
JavaScript queuedTrickScore matches all200 captured base scores, and chainScore
matches their final scores. Chain counts1–14 multiply by that count, then
advance by half steps. Odd products truncate. The displayed and banked browser
chain now use this formula. Existing trick history, held points and spin labels
still need conversion to native queue entries before the full helper is wired.
No claim of complete retail scoring parity is made.

## Retail trick history,0.2.63

`probe_retail_history.py` executes131 requests through the supplied retail
checksum, lookup, add, reset, decrement and bail routines. History functions
execute without replacements. Bail's score/highlight outputs are controlled
boundaries; score arithmetic has the separate200-case execution fixture.
Retail actor layout uses count1ab8 and100 eight-byte entries at1abc, with a
32-bit checksum and16-bit occurrence count. The demo's layout differs.

The checksum rotates left one bit and XORs each unsigned name byte. Only the
low stance bit of spin*2+switched seeds it. Regular and switched stance have
separate repeat counts; numerical spin buckets alone do not create new history
identities. At capacity, a new identity replaces slot0. Counts wrap to16 bits.
The browser uses this checksum/table rather than comparing display strings.

Banked tricks retain history until a new run. Crucially, retail Bail800663a4
decrements current queued attempts in game types1/3, whereas the demo's shown
bail implementation has no such rollback. Game types2/4 skip this rollback and
reset history separately on takeoff. The browser's free/timed modes use the
retained-bank/rollback-bail behavior. Manual browser reset also abandons and
rolls back its current chain. Missing history identities are ignored safely.

The old exponential repeat approximation is replaced with native retained
percentages100,75,50,25,10. Held raw points accumulate on their trick before
integer depreciation, so small held ticks keep their remainders rather than
losing points to rounding each frame. Negative initial awards opt out of
depreciation, following the native wrapper. Existing gap/barrel award identity
and exemption details still require their own source-driven verification.

Game-loop tests verify retention across banking, rollback after a sideways
bail, separate stance buckets and reset on a new run. Full spin-run grouping,
19-entry queue folding, landing modifiers and all campaign bonuses remain
unfinished. These verified parts do not establish complete scoring parity.

Reproduce: python tools/probe_retail_scoring.py
Then: node --test tests/combo-score.test.mjs
