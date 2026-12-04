# Wallride rail transitions, 0.2.121

The browser wallride owner returned before ordinary rail detection. A held
Grind button could start the wallride but could not catch a nearby edge from
that state. The owner now queries its actual body sweep after advancing the
substep, before a missing support face can release it. Admission uses native
state5, the existing fixed-point angle/reach/height/endpoint rules, and the
same general/same-chain departure timers as other catches. Released input
does not add a query. There is no extra magnetic reach or minimum-air delay.

An accepted catch clears the wallride state and emits its completion before
the grind event. The existing game loop awards Wallride, starts the native
grind script and contact sound, and changes pose/network state to that script.
The rail owns subsequent movement and the wallride gravity no longer runs.
Replay needs no additional state beyond the existing wallride and rail clock.

Retail global dispatch at800206d4 calls HandleStickToRail80012ab8 for every
physics state except8; state5 is included. Executed state5 admission and timer
captures permit both rising and falling wallrides, subject to ordinary input,
bail, inhibit, pending-rail and cooldown gates. The browser substep query order
is an adaptation: the source global owner consumes pending rail data before
its physics-state update. These kernel checks do not emulate a full native
scene, trick/bail dispatcher or scheduler.

The earlier research lead at8001a858 was a collision-response branch, not the
wallride owner. Its store of1 to mDontStickTimer is not applied to wallrides.
The actual wallride physics owner includes integration at8001af84, front
query construction at8001b128 and support query at8001b564. Existing native
motion, support, permission, transport and ground-exit behavior is retained.

Reproduce the428 controlled retail captures (9 dispatch,378 admission,41
timer cases) and browser routes with:

```
python tools/probe_retail_wallride_rail.py
node --test tests/wallride-rail.test.mjs tests/wallride.test.mjs tests/wallride-surface.test.mjs
node tools/benchmark_wallride_rails.mjs
```

The route audit selects26 supported native Marseille edge/side combinations
using the current rounded collision and rails. Both input profiles, travel
signs, mirrored stances and30/60/120Hz produce624 approaches. Published120
caught0; candidate121 catches624 on the requested chain. This is a bounded
supported-entry audit, not every possible approach, absent rail authoring,
all maps, all skaters or full native wallride parity.

Actual game-loop tests start an ordinary air at the original232:233 wall,
observe wallride entry, then its rail catch. Hawk and Muska in both controls
retain the500-point Wallride, native rail cue and grind pose without a bail.
Synthetic tests additionally verify released input, distant rails, departure
timers, replay and continued rail movement at all three rates. Existing
Marseille wallies and School II wallride/bell behavior remain regression cases.

The CPU audit uses identical distant-rail wallride trajectories, with input
held or released, and records hardware, source hashes and exact trajectory
hashes. All trajectories match120. The held-input route measured about.125ms
per physics step versus.038ms in120 on the recorded FX-8320; released-input
CPU averages were noisier despite equal trajectories and unchanged query
behavior. These short Node runs include route setup and are not GPU FPS,
whole-game performance, physical-controller or rendered acceptance. No new
texture, shader, light, shadow or render pass is added. See
wallride-rails-0.2.121.json for exact scope and results.

Remaining work includes native fall-line turning and quarter-normal updates,
complete collision/exit/bail ordering, wallie impulse parity, absent edge
authoring and lower/higher overlapping rail selection. Browser/GPU and physical
controller acceptance remain unverified in this chat.
