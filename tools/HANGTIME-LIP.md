# Hangtime and lip-balance integration, 0.2.82

Guided airs now use each character's recovered Hangtime stat. Ordinary jumps,
wallrides and other states retain their original gravity. Lip holds now use
the actual character/Special/switch Lip Balance value instead of a shared60
or90. An expiring Special meter refreshes the hold allowance during the move.

Retail8001fba8..8001fc20 constructs gravity as130 times the signed trick
multiplier. Only on-invisible state2 applies Hangtime: truncate
`raw * (10000 - 20 * GetStat(1)) / 10000`. The runtime applies that recovered
state2 value while attached to the existing source air guide, with default
multiplier100. It caches all four character/Special/stance gravity contexts;
no per-step arrays, textures, lighting or shadow passes are added. The ordinary
free-flight interpolation introduced in0.2.79 remains unchanged.

Retail Trick_HoldTrick80010a64 increments its counter and calls GetStat(8)
before checking the source lip-limit multiplier. Existing script arithmetic
already matched that kernel; the game now supplies the selected skater's
value at entry and every update. Original hold/scoring and bail/sound routing
remain in place. Both Free Skate and timed runs use these same base stats.

`python tools/probe_retail_hangtime_lip.py` executes the supplied retail
binary with actual GetCareerRecord/GetStat, including recursive switch lookup.
The0.2.81 probe now exposes its read-only setup under an importable main guard;
its original captures and exported roster are unchanged. Evidence:

- 1248 native gravity constructions:13 profiles × four stat contexts × six
  states × four multipliers. Execution stops before cheat modifiers.
- 520 native lip counter/hold/bail boundaries with actual character stats.
  Scoring and bail bodies are captured call boundaries, not emulated gameplay.
- Real physics checks cached gravity in guided/ordinary flight, and52
  character/Special/stance approaches retain Marseille's original north-bowl
  guide and land inside the bowl. This includes recovered Caballero physics;
  the modeled selectable roster remains12.
- Actual game-loop tests verify eight lip-hold durations for Mullen/Rowley,
  normal/Special and natural/switch, plus Special expiry while holding.
- All400 automated tests pass, including existing camera/air/lip/score/SFX,
  source asset and all53 compressed texture worker regressions.

The paired CPU replay compares0.2.81 with this build across52 north-bowl
approaches, alternating order after four warm pairs. Both versions keep the
guide and return inside; candidate has7100 guided steps. Apex increases in
these routes range0.150–0.785 world units. Median route-average CPU cost is
0.04281ms/step before and0.04583ms/step after; p95 route averages0.05250 and
0.05375ms. These are uncontrolled CPU measurements, not peak latency or FPS;
routes differ in duration. Renderer, camera, animation, audio, rules, network
and GPU are excluded. Reproduce with `node tools/benchmark_hangtime.mjs`;
hashes/hardware/individual results are in hangtime-cpu-0.2.82.json.

Full guided movement/frame ordering, collision/GTE, trick gravity overrides,
cheats, native turning and spin-count gates, rail/manual balance, purchased
stats/equipment, other actors/career behavior and remaining HD work are still
open. The current guided movement retains the existing browser integration
and support constraints; native gravity evidence does not establish full
native trajectory parity. Live browser appearance/FPS and physical controls
remain unverified because browser access is unavailable in this chat.
