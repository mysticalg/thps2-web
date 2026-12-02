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

Reproduce: python tools/probe_retail_scoring.py
Then: node --test tests/combo-score.test.mjs
