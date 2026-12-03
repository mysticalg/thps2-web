# Rail and manual balance, 0.2.83

The shared sine-wave drift is replaced by recovered retail balance arithmetic.
Each skater's current Rail/Manual Balance stat controls lean growth and drift.
The model includes native initialization, time penalties, regrind carryover,
signed integer rounding, seeded RNG and the neutral-input latch. Holding the
manual's entry direction does not start a correction until the stick passes
through neutral. Manual overbalance in one direction bails; the other ends the
manual through its original off script and preserves the combo.

The game updates balance at30Hz while physics stays120Hz. Traditional and720
profiles supply horizontal rail input and vertical manual input; the new
balanceY field retains analog position instead of reducing it to trick-input
directions. Both profiles retain their chosen kick/steering behavior. The UI
needle uses source lean/4000. Reset clears balance and stale notices. There
are no new graphics assets, textures, lights or render passes.

## Native evidence

`python tools/probe_retail_balance.py` executes the supplied retail executable
through Unicorn. It uses actual GetCareerRecord/GetStat and original SeedRnd/
Rnd, including signed overflow and the zero-range RNG call. Captures cover:

- 120 RNG calls across five seeds, including sign-bit/all-ones seeds.
- Four frame-clock cases: native VBlank delta shifted11 bits, so a two-VBlank
  nominal30Hz frame contributes4096 to balance time. TimeScale256 is supplied.
- 260 initializers across13 profiles, natural/switch and normal/Special.
  Manual entry, nose-manual entry, retained lean, and same/new rail time
  penalties are included. A new rail removes40 ticks; the same rail adds40.
- 1872 isolated balance ticks include neutral latch, both directions together,
  analog-40/40/41 boundaries, reverse rail flip, half TimeScale and overbalance.
- 1656 consecutive ticks across36 rail/manual/nose-manual traces retain exact
  state and RNG words, until the native bail/end-manual gate or trace limit.

The runtime matches all captures. The manual routine8001700c executes with
hold, bail, EndManual and animation bodies captured as output boundaries.
Rail capture starts at800160b8 after movement/heading work, and stops after
the native overbalance branch before ledge exit geometry/GTE. Initializers
run at80019410 and80012558; original RNG is8004e828/8004e84c. See the fixture
method/routine map in tests/retail-balance-evidence.json for exact boundaries.

Actual game-loop tests drive native manual trace inputs for Tony, Mullen and
Rowley in natural/switch and normal/Special. Each nonterminal state and RNG
word matches; the needle, safe exit, combo retention/loss and bail cue are
checked. A real Marseille rail overbalance loses its combo and restart clears
the state. Existing all20 grind/all12 lip, manual-special, score, original
level routes and texture workers remain covered by the full regression suite.

## Limits

Native rail movement/collision, ledge recovery after overbalance, full bail
bytecode/animation selection and lean-driven body transforms remain unfinished.
The rail overbalance gate currently enters the existing browser bail adapter,
including ledges; it does not reproduce the native ledge geometry fallback.
Segment identity is supplied by the browser rail contact; native directed
rail-start assignment needs further verification. The auxiliary retained
manual field is supported in arithmetic captures, but full source ownership/
script scheduling for it is still open.

The balance RNG is an exact local stream, seeded once per browser load
(deterministically for QA). It is not yet the original global RNG shared with
all animation/actor/VM users. Skating replay inputs retain balanceY; existing
physics-only replay snapshots do not capture the game-level balance controller.
This30Hz adapter does not establish full original scheduler parity. Native
turning/spin, purchased stats, other actors/career, remaining HD and live GPU/
controller acceptance also remain open. See balance-cpu-0.2.83.json for bounded
component CPU timings; these do not measure actual browser FPS.

## Validation and component cost

All406 automated tests pass. The bounded benchmark makes345600 calls across
24 contexts. The largest context median is0.00149ms per120Hz call; the worst
batch average is0.00251ms. Power state is uncontrolled; this excludes physics,
VM/score callbacks and all graphics/audio. It does not establish browser FPS
or peak frame latency. Reproduce with `node tools/benchmark_balance.mjs`.
