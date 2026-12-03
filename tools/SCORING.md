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
chain first used this formula in0.2.62. At that point history, held points and
spin labels still needed queue conversion; integration is described below.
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


## Retail queue integration,0.2.65

The real retail insertion routine80065e54 differs substantially from the demo:
it retains50 entries, shifts the oldest out when full and always appends the
new trick. The demo's19-entry limit is not the retail rule. Dropped entries'
history remains, while a bail decrements the retained queue entries. The native
half-step chain multiplier continues to50 entries (32x at capacity).

probe_retail_queue.py executes423 controlled requests, with original insertion,
history, Get180s, spin-run grouping, display grouping and score routines.
Only trick text/effect rendering is bypassed, after the original spin-slot
refresh prefix executes. Actor spin counters and residual angles are supplied
inputs; these captures do not emulate physical movement. The fixture includes
lock combinations, both residual-angle signs, manual/no-spin guards, switched
history, repeat depreciation, negative awards, the20% stance flag, perfect/
sloppy arithmetic and a55-trick overflow sequence. It records the supplied
retail executable hash. JavaScript queue states, grouped/display spins, base
scores, totals and residual counters match every captured request.

An unlocked predecessor captures Get180s before the next trick, then resets
the current full-turn counter. Every trick through the next lock1 endpoint
shares the run's summed spin value. Lock2 suppresses its own displayed prefix,
without breaking the group. The original bytecode award lock is now exported:
manual/rail awards use1; air/lip awards use0. Existing native script fixtures
also check this field. Wallride exits use their source lock1.

The browser feeds actual input-driven heading deltas into completed half-turns
and a signed residual angle. Full half-turns count even if a later full turn
is reversed; small opposing movements cancel in the residual. Get180s rounds
an absolute residual of1501 source angle units, subject to manual/no-spin
score guards. Scripted rotation does not become a separate input spin.
The old flat rotations*180 point addition is removed. Spins now scale all
points in their queue run, before repeat depreciation and the chain multiplier.
Spinning plain ollies get the native negative50-per-half-turn award, which
opts out of repeat depreciation and still receives its spin factor. The retail
refresh prefix suppresses an isolated180 on a vert air; completed360s count.

Actual game-loop tests rotate through Kickflip and Heelflip, verify the shared
360 factor and bank800 points, then land a plain360 ollie for200. A55-trick
gameplay chain verifies the50-entry cap and32x banking factor. Held points
accumulate on the active raw entry. Banked history and bail rollback remain.
The browser retains its short manual-link landing window; it freezes the
landed run during that window so a next air cannot overwrite its spin slots.
That timing is a browser adaptation, not proof of the original Land scheduler.

Remaining: the20% switch/nollie display latch is isolated as scoreBoost in the
queue fixture, not tied to Special and not yet connected to gameplay; original
perfect/sloppy landing classification, gap/bonus identities/exemptions,
32-bit overflow edge cases, campaign progression and exact landing scheduler
still need source-driven integration. Arithmetic helpers accepting landing
flags do not establish classification parity.

Reproduce: python tools/probe_retail_queue.py
Then: node --test tests/trick-queue.test.mjs tests/start-screen.test.mjs


## Switch/nollie latch and initial stance,0.2.66

The retail DisplaySwitchness routine80063c04 owns the20% scoring latch at actor
19f0. probe_retail_stance_bonus.py executes579 cases covering physics states,
initial latch values, natural/render stance combinations, nollie state,15/16
frame boundaries and hidden panels. Runtime age subtracts global clock stamps
so a landing halfway through a60Hz tick keeps the original counter phase. Only the panel visibility query and sprite
Draw outputs are controlled. All branch decisions execute. JavaScript matches
both the retained value and selected Switch/Nollie/Fakie label.

MAIN updates XFramesShifted by TimeScale*2, so its XFrames counter is60Hz
while scripts advance at30Hz. Thirty executed retail MAIN clock-kernel cases
(8003af18..af84) verify the accumulator at multiple time scales. On supported states (anything except ordinary/
guided air1/2), at least16 source60Hz ticks since landing permit a stance comparison. A render mirror different
from the skater's natural mirror sets value1; matching stance clears it. In
air, the prior value is retained. Nollie alone displays Nollie with no scoring
bonus; combined switch+nollie displays Fakie and retains nonzero value2. Both
nonzero values cause the same120% initial point calculation already captured
in the retail queue evidence. Held ticks add unscaled raw points afterward.
This is independent of the Special meter. The latch belongs to the skater,
not the combo, and survives banking.

Retail creation kernel8003b518..530 also stores the natural mirror and sets
render mirror bit1 for goofy skaters. Four executed kernel cases preserve other
flag bits. The demo MAIN creation source corroborates the meaning. The browser
previously initialized all characters to false, putting goofy skaters in an
unintended switch stance. Spawn/reset and startup selection now initialize the
selected natural mirror; the animation and peer state receive that mirror.

Actual game-loop checks verify natural goofy starts, source100→120 switch
awards, unchanged bonus across an in-air stance change, retention immediately
after landing, clearance after16 ticks, nollie/fakie labels and Special
independence. The browser's existing hold-N/L3 nollie input remains an explicit
control adaptation; this does not establish native nollie-toggle scheduling.
Perfect/sloppy classification, campaign/gap/bonus details and complete original
scheduler/32-bit overflow parity still remain open.

Reproduce: python tools/probe_retail_stance_bonus.py
Then: node --test tests/stance-score.test.mjs tests/start-screen.test.mjs

## Landing classification and feedback, 0.2.68

probe_retail_landing.py executes retail HandleBailPerpendicular at80012e54
through the quality/bail decision, with projection/normalization, square-root
and dot-product outputs controlled.300 cases exercise speed roots1919/1920/1921,
positive/negative dot thresholds, actor1918 suppression and the debug no-bail
flag. The routine resets both quality flags before classification. Only speed
(root<<6)>0x1e000 permits quality/bails. Absolute normalized dot>=4034 is perfect;
<2896 is sloppy; <1638 chooses a sideways bail unless debugging disables it.
Suppression prevents quality flags, independently of the bail decision.

The browser now projects travel and board front onto the actual landing plane.
It uses the existing guided board orientation during guided airs, rather than
world-horizontal yaw. Ordinary air uses its upright heading, and wallride uses
its travel heading. Speed conversion uses80 source units/metre and30 frames/sec;
normalization/projection remain floating-point adaptations, not full native
fixed-point/GTE parity. Existing native landing/bail animation code is not
replaced by the threshold evidence. The previous artificial35% sloppy-speed
reduction is removed; slow landings do not use high-speed classification.

Another112 executed cases run retail Trick_Land80010c74..10d00 and real
TQ_TotalSpins80064780. After spin-slot refresh, a zero queue-spin total or a lone
vert180 clears both flags. Other scored spin totals retain quality. This uses
all queue slots, including earlier locked runs. Empty spinning ollies therefore
have no quality bonus before their automatic Ollie entry is inserted. Native
quality requests are aliases188/189, volume8192, pitch0. Existing decoded map
bindings supply those samples. JavaScript retains the flags through the short
landing link window until banking or the next takeoff. PERFECT/SLOPPY prefixes
follow the recovered panel's first-entry format. Existing retail arithmetic
applies150%/75% to the queue base before the chain multiplier.

Tests compare all412 executed cases and actual Marseille Kickflip360 landings
for300 perfect /150 sloppy points, labels, exact sound request parameters and
banking. Physics cases cover reverse/slow landings and both bail-dot boundaries.
The original Marseille guided seam/high-air routes still return into the bowl.
Actual browser appearance, controller feel, native bail transforms, full GTE
quantization, exact landing-link scheduling, campaign/bonus identities and
32-bit overflow remain unverified or unfinished.

Reproduce: python tools/probe_retail_landing.py
Then: node --test tests/landing-quality.test.mjs tests/air-guide-seams.test.mjs tests/start-screen.test.mjs

## Career gap completion (0.2.72)

The retail grouped/trick-gap bookkeeping and PANEL raw-name banking loop now
run in School II/Hangar adapters.285 executed operations validate bitsets,
pending replacement, case-insensitive substring matching and clearing. See
CAREER-GAPS.md for native entry points and boundary details. Generic gap
checklist persistence is separate from current objective attempt bits. This
does not establish complete campaign rewards, per-skater progression, native
lifecycle/mode gates, other maps' scripts or full contact/GTE parity.
