# Character launch and kick stats, 0.2.81

Selecting a skater now changes jump charge time, flat/steep launch strength,
the supported high-ramp boost, and kick-speed caps. Previously every character
used Tony's Air/Ollie/Speed values. Special and switch stance use the recovered
adjustments, with the source integer rounding and cap order. Respawn keeps the
chosen profile and its natural stance; replays save/restore character identity.
This adds no textures, shadows or render passes.

The retail executable owns thirteen 340-byte roster records at 0x800b6834.
The twelve ability bytes start at +0x128. The supplied demo decompile has a
different table/layout and is not used as a substitute. The exporter verifies
each retail name/index against the recovered trick table. Thirteen profiles
are recovered, including Caballero; the selectable modeled roster remains12.
Source bytes/tables are in assets/character-stats.json and character-stat-data.js.

`tools/probe_retail_character_stats.py` executes the supplied retail binary
through Unicorn. GetCareerRecord at8002600c returns its actual static record;
original base ability bytes are seeded there. GetStat800105ac executes fully,
including its recursive switch-skill lookup. Its one-local-player path scales
the ability by10, adds a signed actor modifier, adds the stat-specific Special
bonus, clamps, and then applies the switch weight with integer truncation.
The switch skill itself caps at100. Public online peers remain independent
local skaters, so peer count does not select native split-screen bonus stats.

Across13 profiles and four natural/switch × normal/Special contexts:

- 580 native stat calls include six modifier/cap/negative-rounding cases.
- 832 original charge ticks recover character-specific charge limits.
- 1040 flat/steep launch captures plus52 supported speed/height ramp boosts
  stop immediately after the vertical velocity write.
- 104 kick-cap kernels execute actual GetStat and both170/220 cap branches,
  stopping at RunAnim entry before the animation body executes.

The runtime matches all captures. Additional tests exercise real physics,
additive rising/falling launch momentum, retained ramp attachment, replay
identity,30/60/120Hz ordinary flight, and every modeled character through the
actual game initialization and held-release input, with and without Special.
Original kick animation/rate and footstep callbacks remain covered. An older
switch test expected identical regular/switch speed; it now checks unchanged
forward travel and the recovered lower switch kick cap.

Normal examples (effective values, before Special/switch):

| Skater | Air | Ollie | Charge ticks at30Hz |
|---|---:|---:|---:|
| Tony Hawk |70|20|11|
| Rodney Mullen |20|60|11|
| Chad Muska |40|80|9|

CharacterStats caches four immutable contexts per selected profile, avoiding
per-step stat arrays or recursive lookup. See character-stats-cpu-0.2.81.json
for a paired CPU-only original Marseille route against0.2.80. Position,
velocity and grounded status match across11520 steps; this baseline route
uses Tony and does not claim that different characters share trajectories.
It has no guided steps and does not measure graphics, sounds, GPU or FPS.

Remaining: persistent purchased stat upgrades, board/career equipment UI,
native split-screen/cheat/replay overrides, and applying other recovered stats
to turning, balance and trick animation. Full collision/GTE, guided-air and
scene scheduling parity, broader actor/career behavior, HD completion, live
browser frame rates and physical controller acceptance remain open. The
current browser input/physics smoothing is an adaptation, not a full native
game scheduler. No live GPU validation is available in this chat.

## Extension,0.2.82

HANGTIME-LIP.md adds state2 Hangtime gravity and live lip-balance integration.
Native turning, rail/manual balance, further trick behavior and the other
remaining limits above are still open. Physics exposes the shared stat context
as `stats`; the former internal `jumpStats` getter was renamed.
