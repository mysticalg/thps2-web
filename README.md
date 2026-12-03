# THPS2 Web

**Play:** https://mysticalg.github.io/thps2-web/

A native JavaScript/WebGL reconstruction of Tony Hawk's Pro Skater 2, using assets recovered from the supplied North American PlayStation disc (`SLUS_010.66`). It runs directly in the browser without a PlayStation emulator.

## Marseille shared free skate

Marseille is the default test map. Pick a character from **Choose your skater**, leave **Join Marseille public free skate** checked, enter a skater name and select **SKATE**. Players on the same public session see one another's selected original animated character, name, movement and tricks. There is no timer in Free skate. Select **Skaters** for the roster; join or leave from the pause menu.

The session uses Trystero 0.27 with public Nostr signaling and WebRTC data channels. Position and animation state travel between browsers. Peers do not collide with one another. No account, microphone or camera is needed. Public relays and direct WebRTC connections depend on network conditions; restrictive NAT/firewall configurations may need TURN infrastructure that this first build does not provide. The UI reports connection failures and local skating remains available.

Two real browser sessions have been verified joining the public relay network, exchanging bidirectional state, displaying the other skater and original kickflip animation, and removing the avatar on departure. This does not establish behavior on every external network or under a large player load.

The Hangar remains available in the test-map selector, with its existing goal research and routes.

## Current build — 0.2.118

Held720 pointing now rolls into Marseille transitions through connected wheel
contacts, including near-vertical and subdivided coping joins. The probe no
longer drops the skater because a vertical ray selected a lower face too early.
Near-vertical panel refinement also preserves the original support plane instead
of creating an overhang. Jump/crouch commitment,45-degree roll-out policy and
real gaps retain their existing behavior. See [coverage and limits](tools/ROLL-IN-CONTACT.md).
The separate circumference prototype is still unfinished and is not enabled.

Previous build (0.2.117):

Both control profiles use **LT grab, RT flip, X kick and B brake**. Traditional
also keeps Up/Down push/brake. Trigger actions accept partial analogue travel.
In720, held steering follows deliberate right-stick camera orbit without
repointing; automatic zoom and cinematic framing keep the stable compass.
The ordinary riding hip sway now takes six seconds per cycle, locally and online.

Open **Graphics effects** at startup or from Pause for camera motion blur,
light bloom, outdoor lens flare, Natural/Warm film colour, and a subtle vignette.
Outdoor maps also have a sun disc; Marseille follows its existing solar/weather state.
The post-processing effects are optional,
off by default and remembered across parks. See [implementation and validation
limits](tools/GRAPHICS-EFFECTS.md).

Roll-in/out now recognises partially subdivided ramp/deck joins. A pending
lip trick no longer blocks angled grinds, and an ollie jump lock no longer
blocks a rail catch. This restores tested routes; it does not establish grind
coverage on every park corner. The requested rounded bowl circumference is
still pending;0.2.116 only rounded the transition panels.

Previous build (0.2.116):

Marseille ramp panels have matching curved render/contact geometry, adding
about25% to the park's source render triangle count. Requested axle stalls
and rock n rolls can catch rising coping approaches without the ordinary
airborne-grind delay. Rolling ollies add a small bounded speed gain, and the
stronger downhill pump can reach the existing38m/s top end. See
[bowl geometry and physics](tools/ROUNDED-BOWLS.md).

All171 Venice level/object texture paths now resolve to admitted HD artwork,
including original functional masks/colours. Eleven unchanged imagegen sheets
use the existing compressed pipeline; see [coverage and resource costs](tools/VENICE-HD.md)
and the [complete generation prompts](tools/hd-venice-316-prompts.json).

Previous build (0.2.115):

720 uses a stable camera again, with no chase/body-yaw following. R3 / C cycles
Normal, Close and Wide zoom; right-stick angles stay remembered. Traditional
keeps its regular follow view. Cinematic is a separate optional selection in
the startup selector or pause menu. Old high-view settings no longer force
long720 shots. Held720 aim also stops carrying old full turns out of grinds.
The confirmed black-frame correction remains included.
See [camera controls](tools/CAMERA-VIEWS.md) and [rail-exit evidence](tools/720-GRIND-EXIT.md).

Previous build (0.2.114):

R3 / C cycles **Chase, Close, Low, Wide and Free** camera views. Choose directly
from the start-screen Camera view selector; the pause camera button also
cycles views. Chase remains the default. Close/Low/Wide frame the torso;
transitions ease around the skater. Free-camera high settings stay separate
from chase-family height. The confirmed black-frame fix remains included.
See [camera controls, framing checks and CPU limits](tools/CAMERA-VIEWS.md).

Previous build (0.2.113):

Both control styles start with the regular chase camera. Click the right
stick (R3), press C, or use the pause button to toggle chase/free view. The
right stick still orbits; V changes camera height. Free-camera angles are
remembered for720. Directional manuals remain; L3 + R3 holds the equipped
manual shortcut. The black-frame drawing correction is included.
See [camera controls, tests and CPU limits](tools/CAMERA-VIEWS.md).
Live GPU/controller acceptance remains unverified.

Previous build (0.2.112):

Automatic resolution changes now resize immediately before drawing, preventing
a finished frame from being cleared before presentation. Graphics controls and
viewport changes share that path and skip unchanged dimensions. See
[black-frame regression and verification limits](tools/BLACK-FRAMES.md).
The player confirmed that the flicker has gone in live0.2.112. Direct browser
access is unavailable in this chat.

Previous build (0.2.111):

Fast sideways vert carving retains momentum; slow sideways movement descends
under gravity instead of clinging to the wall. The downhill pump remains,
and the arcade speed ceiling rises from 34 to 38 m/s. The 720 camera clears
nearby obstacles by adjusting elevation at a steady viewing distance before
resorting to zoom. See [tests, measurements and limits](tools/VERT-CARVING-CAMERA.md).
Physical-controller feel and browser GPU FPS remain unverified.

Previous build (0.2.88):

Original regular/mirrored and crouched lean poses now follow Traditional
steering, with the recovered truck-squeak cue and speed/latch guards.
Multiplayer holds the matching lean frame. Identical held poses reuse skin
buffers locally and remotely while movement, networking and shadows update.
All432 tests pass. Four clips add no texture, mesh or render pass.
See [native pose/sound evidence and CPU/resource costs](tools/STEERING-POSES.md).
Actual browser GPU FPS, controller feel and full native animation/voice
scheduling remain unverified.

Previous build (0.2.87):

Traditional ground steering now uses the original analogue/digital turn-rate
accumulator, neutral decay and sharp-turn range. Neutral coasting on a
Marseille bank also keeps its travel direction through a fakie-frame flip.
The requested720 controls retain their separate point-steering behavior.
See [native steering evidence, bank regression and CPU costs](tools/GROUND-STEERING.md).
All421 automated tests pass.
Full native air/braking/animation behavior and live GPU/controller acceptance
remain open.

Previous build (0.2.86):

New York now has all186 tracked level/object texture paths registered across
twelve imagegen sheets. Original masks, blend-only colour data and Original
graphics remain available. Static world batches fall159→150 with8508 source
triangles unchanged; BC7/PNG world mip estimates rise21.34→29.25MiB versus
113.07MiB as RGBA8. See [NY coverage and performance limits](tools/NY-HD.md)
and [saved artwork paths and prompts](tools/hd-ny-286-prompts.json).
These measurements do not establish actual browser FPS.
All414 automated tests pass.

Previous build (0.2.85):

Four more imagegen texture sheets sharpen New York masonry, graffiti,
windows, shutters and signs. New York now has132 of186 tracked texture paths
registered, with original masks and the Original graphics option preserved.
All57 HD albedos have GPU-compressed variants. Static world batches fall
193→159; compressed world residency rises13.62→21.34MiB. These are asset
and batching measurements, not browser FPS. See [NY HD evidence](tools/NY-HD.md)
and [saved generation prompts and assets](tools/hd-ny-285-prompts.json).
All414 automated tests pass.

Previous build (0.2.84):

Original bail scripts now choose the fall, slide, get-up, board visibility
and timed sounds. Recovery happens where the skater falls. Multiplayer
peers receive the matching poses and board mask; hidden parts leave no
ghost shadow. Nine original clips add no textures or rendering passes.
All414 automated tests pass.
See [bail evidence, resource costs and remaining work](tools/NATIVE-BAILS.md).
Actual browser FPS and physical-controller acceptance remain unverified.

Previous build (0.2.83):

Rail/manual balance now uses recovered stat-driven lean, drift, input latch,
time penalties and seeded integer RNG. Manual overbalance can put the board
down safely or bail, depending on direction. Both control profiles use the
original balance axes. All406 tests pass. No new graphics resources/passes.
See [native balance evidence and limits](tools/NATIVE-BALANCE.md).
Native rail ledge recovery, full bail scripts/poses, turning, broader
gameplay/HD and actual browser FPS/controller acceptance remain open.

Previous build (0.2.82):

Guided airs now apply the recovered character-specific Hangtime gravity.
Lip holds use actual character, Special and switch balance stats, including
Special expiry during a hold. All400 tests pass;52 tested Marseille bowl
approaches keep their air guide and return inside. No new graphics assets or
passes. See [native Hangtime/lip evidence and limits](tools/HANGTIME-LIP.md).
Full native movement/turning/balance, broader gameplay/HD and live GPU FPS/
controller acceptance remain open.

Previous build (0.2.81):

Skater selection now applies recovered character-specific jump charge, flat
and steep launch strength, supported high-ramp boost and kick-speed caps.
Special and switch use the original stat adjustments. Respawn and replay
preserve character identity. All395 tests pass, including startup held-release
jumps for all12 modeled skaters. No new graphics resources or passes.
See [native character-stat evidence and limits](tools/CHARACTER-STATS.md).
Purchased upgrades, other stat-driven systems, full native physics/campaign,
remaining HD and live browser FPS/controller acceptance remain open.

Previous build (0.2.80):

Four imagegen atlases add detailed New York masonry, windows, paving and
surface materials across67 registrations, including3 object aliases.
Original cutout masks and5 functional colour mappings retain source data.
All53 HD albedos have compressed variants and PNG fallback. Static NY world
batches fall242→193 with8508 triangles retained; this is not a measured FPS
result. Remaining HD work includes1086 planned paths across73 sheets.
See [New York art and verification](tools/NY-HD.md).

Previous build (0.2.79):

Ordinary jump height now follows recovered retail movement ordering, with a
smooth120Hz path through the original30Hz free-flight frames. The source
backward trigger probe and integer rounding are also restored for School II
and the eight additional gap-enabled parks. Normal baseline Tony ollies now
complete all three tested NY hydrant routes without Special or larger triggers.
All388 automated tests pass. Per-skater/career stats, full collision/guided-air
and native scheduling fidelity, remaining HD/actors and real GPU/controller
acceptance remain open. See [free-flight evidence and limits](tools/FREE-AIR.md).

Previous build (0.2.78):

New York's three hydrants now run their source one-shot contacts and counter,
show the original water after its authored delay, and play the original burst
and separate water loops with recovered radial falloff. Water resets each run;
the completed goal saves. Short charged Special ollies from the sidewalk pass
in the actual game loop. Normal stat/jump-height fidelity remains unfinished.
Broader HD, physics, campaign, actor and actual
browser GPU/controller acceptance remain open.
See [hydrant evidence and limits](tools/NY-HYDRANTS.md).

Previous build (0.2.77):

New York's five Subway Tokens now unlock the subway through the recovered
signal script: two original barriers disappear, the access rail enables and
the unlock saves across runs/reloads. Native AI and rail kernels support the
implementation; game-loop checks collect tokens and grind the enabled rail.
The adapter adds a2KiB map-only asset and one static HD render group.
Full native scene/campaign scheduling, remaining
HD coverage, other park mechanisms and actual browser GPU FPS remain open.
See [subway evidence and limits](tools/NY-SUBWAY.md).

Previous build (0.2.76):

Original gap scoring, cue sounds, banking and saved discoveries now run in
Marseille, New York, Venice, Skate Street, Philadelphia, Bullring, Chopper Drop
and Skate Heaven. New York/Venice/Philadelphia gap-based career bookkeeping
uses recovered native rules; Venice's four-transfer goal is game-loop tested.
The rules retain only their referenced trigger polygons and load one map's
graph at a time. Legacy bonus-map gap tables, linked actor/secret mechanisms,
full campaign/controller acceptance and real GPU FPS remain open.
See [gap evidence and limits](tools/PARK-GAPS.md).

Previous build (0.2.75):

School II's original Gonz support now falls after its authored trigger, with
recovered motion, sounds, brief camera shake and delayed grind-rail activation.
Its collider follows the source pose without rebuilding the park's static
index. The actor matches720 executed retail AI ticks; a game-loop route drops
and grinds it, then checks reset. Real GPU FPS and full native collision,
campaign and script parity remain open. All371 automated tests pass.
See [source evidence](tools/GONZ-PLATFORM.md).

Previous build (0.2.74):

School II's original bell clock now enables the linked gym approach triggers.
Crossing them opens the static doorway and interior, with access saved across
runs. Room portals update rendering and collision together and work on return
visits. The clock matches3020 executed retail AI ticks; visibility selection
and collision flags have103 executed cases. Static visibility cohorts retain
batching. Full trigger/actor/campaign parity and real GPU FPS remain open.
All365 automated tests pass. See [School II environment evidence](tools/SCHOOL-ENVIRONMENT.md).

Previous build (0.2.73):

Six more imagegen sheets complete HD registration for all221 tracked School II
level/object texture paths. Original masks and functional blend colours remain
source data. Static visible level batching groups fall142→99. Calculated texture
mips are42.72MiB with compression and remaining PNGs, versus168.45MiB as RGBA8.
All53 HD park/skater images have compressed variants and PNG fallback.
All355 automated tests pass. Actual browser GPU FPS remains unverified.
Other parks still need HD coverage.

Previous build (0.2.72):

School II's Roll Call rails and TC Roof gap now use recovered career completion
rules. Hangar's Hangtime and Nosegrind goals use the same native bookkeeping.
Discovered gaps save per map; objective candidates and banked trick names are
handled separately. The evaluator matches285 executed retail operations.
Linked secrets, other career mechanisms and full campaign progression remain
unfinished. See [career gap evidence](tools/CAREER-GAPS.md).

Previous build (0.2.71):

School II now places the five original bells and handles their wallride
trigger sequences, original gap scoring, sounds and one-shot goal counter.
The recovered gap engine matches372 executed retail operations. Other School II
career mechanisms and secret-area scripts remain unfinished. See
[source evidence and limits](tools/SCHOOL-II.md).

Previous build (0.2.70):

Recovered150 original collectibles across the parks: cash, S-K-A-T-E, tapes,
local items and Warehouse point bonuses. Five career parks now use their
original goal labels and score thresholds. Cash persists per map; letters,
tapes and local items reset each run. Repeated pickups share model resources.
Other parks' object/trick/gap goals and linked secret-area scripts remain
unfinished. All343 automated tests pass. See [pickup evidence and limits](tools/PICKUPS.md).

Previous build (0.2.69):

Four more imagegen sheets restore64 School II texture paths: walls, glazing,
murals, signs, gates and other details. School II coverage is136 of221 level/object
texture paths. All43 current HD park/skater images have GPU-compressed versions
with PNG fallback. Static School II draw groups fall192→142; calculated texture
mips are31.18MiB compressed plus remaining PNG versus120.99MiB RGBA8.
Actual browser GPU FPS remains unverified.

Previous build (0.2.68):

Spin landings now use recovered perfect/sloppy thresholds, score modifiers,
labels and sound requests. Landing alignment compares board and travel in the
surface plane, including the guided-air board frame. Slow reverse landings
remain controllable; the artificial sloppy-landing speed reduction is removed.
All 336 automated tests pass. Source execution evidence and limits are in
[SCORING.md](tools/SCORING.md).

Previous build (0.2.67):

All 39 current HD park/skater images have automatic GPU-compressed versions,
with two workers and PNG fallback. Use `?compression=png` for comparison.
Calculated BC7 mip storage is 78.33 MiB versus 312.90 MiB RGBA8 for this pack.
All 330 automated tests pass. Actual browser GPU FPS remains unverified.

Previous changes:

Goofy skaters now start in their natural stance. The recovered switch scoring
latch supplies the20% initial-trick bonus; nollie/fakie labels follow its source
branches. Four School II HD sheets cover64 further texture paths.

Steep bowl carving now uses the surface frame, and visible ramp alignment
interpolates through ascent and descent. Retail trick history supplies repeat
penalties, stance separation, bail rollback and held-point depreciation. All128 tracked Hangar level/object texture paths now resolve to eight HD
sheets. Spins scale every trick in their native queue run; the retail queue
retains50 entries. Unused character GPU resources now release
when the last local or remote body leaves, including failed and stale loads.
See [performance evidence](tools/PERFORMANCE.md), [bowl carving](tools/BOWL-CARVING.md)
and [remaining scope](tools/PORT-PROGRESS.md). Actual browser/GPU FPS and physical
controller acceptance remain unverified.

### Earlier build notes (0.2.56)

Marseille now loads its own recovered sound bank (`mar.vab`, stored under checksum c33ee58e) instead of Hangar's. Sound aliases resolve against the original English global bank first, then the selected level bank. This supplies Marseille's actual surface/landing/grind samples and its landed-combo crowd cue.

Rolling now uses the retail surface selection, speed-dependent volume and absolute SPU pitch. The old default loop baked alias0's startup note into a111125Hz WAV and then applied an unrelated speed multiplier; the original overwrites that startup pitch with700..1023 SPU units. Samples are now exported as raw44100Hz PCM and played at the recovered pitch. Original SsPitchFromNote tables supply one-shot/trick notes and signed pitch offsets. New raw filenames and retained legacy bindings avoid invalidating older clients' audio assets.

The original Free Skate Crowd_Cheer path now runs when a landed Marseille combo exceeds15000 points; it is not a generic sound added to every scored trick. The existing trick-script cues use the correct current bank and original pitch. Native captures cover260 continuous-sound cases (224 ground surface/speed/stat combinations),40 landed-combo cases, and1792 note/center pitch values. An integrated test rolls on Marseille surfaces, performs a900+Kickflip combo, lands and requests the recovered crowd sample.

The full gameplay regression suite covers ordinary/outside ollies, guided airs and camera recovery, both control profiles/fakie, original air/manual/grind/lip scripts, Special gates, selected characters and peer state. These tests use real game/asset/physics code with DOM, WebGL and audio boundaries stubbed. Live audible mix, GPU behavior and physical controller feel remain unverified because local browser access is unavailable in this chat. Complete retail physics/scoring, SPU ADSR/reverb and the original soundtrack are still incomplete.

### Earlier build notes (0.2.55)

All12 recovered lip scripts now run on steep coping entries: Handplant, Eggplant, Mute Invert, BS Disaster, Nosestall, FS Nosepick, Rock n Roll, BS Axle Stall, Gymnast Plant,180 BS Rock n Roll, Ho Ho Handplant and One Foot Invert. Select one in the Trick list, use its direction sequence, then hold Grind / Y at the coping while riding up the transition. Release to return. Ho Ho still requires Special. One Foot Invert has no retail key-table assignment; equipping it assigns Grind / Y at eligible coping as an explicit browser addition.

The lip scripts own the stationary entry/hold/release, source poses, mirror/heading commits, points, accelerating held scores and material-specific cues. Their source hold limit bails rather than allowing an indefinite stall. Ninety-six executed retail script cases,750 admission boundary cases and50 hold-limit cases establish those decisions. All12 entries also exercise actual Marseille north-bowl coping through the game loop, including release into the bowl, meter gating and overhold bails. A standing ride up the bowl verifies input-driven entry through its real air guide; the support frame comes from that guide while attached. Ride up and hold Grind at the coping; a boosted ollie may carry you above the catch. The physics still uses the port's baseline Tony stats (lip balance60,90 during Special); general per-character stat parity and the complete original physics/animation scheduler remain unfinished.

Grind contact sound now follows the entry script's new sparks flag, matching retail StartGrind ordering. Input windows use the retail10-bit time mask. The four blunt variants in the ordinary table have explicit repeated-direction hints matching their authored key entries. All current air, manual, grind and lip categories are available in Free Skate. Rendered/GPU appearance, audible mix and physical controller feel remain unverified because local browser access is unavailable for this chat.

### Earlier build notes (0.2.54)

Grinds now use the recovered208-slot approach/direction table instead of the five-way placeholder. Thirty named ordinary variants include frontside/backside, crooked, overcrook, smith, feeble and blunt slides. The approach frame and last supported position are captured before rail alignment; the travel-signed rail vector and source ledge probes choose the original branch. Twenty key-bound grinds, including18 specials, queue for the next rail catch with the source one-second expiry. Free Skate exposes them in the Trick list; equip one to resolve overlapping inputs. Specials still require the meter.

The native scripts supply entry/hold/off/jump poses, awards, held points after the first second, sparks and sound requests. Material-specific contact/loop/exit sounds remain distinct, with additional original trick cues bound to their decoded samples. Lazy A Grind also requests two level-specific aliases absent from the Marseille/Hangar banks; those requests remain silent here, as unloaded aliases do in the original. No substitute samples are invented. Real Marseille rail tests exercise all20 key-bound entries and both approach stances. Full lip tricks remain unfinished. GPU appearance, audible mix and physical controller feel remain unverified because local browser access is unavailable for this chat.

### Earlier build notes (0.2.53)

Rolling fakie now uses the retail **FlipToVelocity** transition: reverse the orientation frame, toggle the local stance mirror, and retain world velocity. It runs above the source 0x5000 dot-product threshold and respects the animation34, pending-flip and pending-rotation guards. This replaces a permanently negative travel frame that interfered with both point steering and Traditional controls. After resolution, pushing follows the incoming travel direction; unresolved slow or animation-blocked backwards motion still suppresses kicks. Thirty executed retail cases check the routine, and simulated controller input exercises both profiles through the actual game loop. Grounded720 targets are rebased to the equivalent source orientation, including an immediate ollie, so the frame transition cannot queue an unwanted360 between input samples.

Marseille's twelve original lamp housings now emit warm light after dusk. Point lights illuminate the park, the original bulb texture supplies emission, and nearby lamps supply local skater fill. Intensity fades with Marseille daylight. The lights use the recovered housing positions. One nearby lamp casts filtered shadows at night; selection uses hysteresis to avoid swapping at every frame near a boundary. Daylight uses a 2048-square sun shadow map, snapped in light space around the skater. Animated skaters and opaque base park surfaces cast silhouettes, and lit park surfaces receive them. GPU appearance and physical controller feel remain unverified: local browser access is unavailable for this chat.

An ordinary ollie from outside a bowl now crosses the invisible air curtain and lands on the transition without snapping into a guided air. Guide admission uses the authored front face and a takeoff latch from the original tagged ramp surface (bit0x20), following the recovered IsOnTaggedPoly/StickToInvisible distinction. Regressions cover outside crossings, unarmed rising ollies, valid ramp attachment, coping boosts, Special boosts, high-air extension/return and camera recovery. Standing charged-air fixtures now approach from inside the actual bowl.

The grind table and VM research also advance:208 source table slots,362 executed classifier cases, and152 executed entry/exit script cases cover66 roots. They are not yet connected to gameplay selection. Full grind and lip variants remain unfinished; the existing playable grind selection remains in use. See [trick research](tools/TRICK-SCRIPT-DECODING.txt).

### Earlier build notes (0.2.52)

The original manual scripts now run for Manual, Nose Manual, Muska Nose Manual, One Foot Nose Manual, One Foot 5-0 Manual, Casper and Casper to 360 Flip. Up → Down starts a manual; Down → Up starts a nose manual. I / R3 remains a hold-to-manual shortcut. Use the startup/pause **Trick list** to equip a manual special across characters in Free Skate; specials still require the Special meter. Brake with Shift / B or release an ollie to exit. In Traditional controls, the direction stick remains available for balance without immediately braking out of the manual.

Each move uses its original entry, held pose, points, sound requests and available jump/off callbacks. One Foot 5-0 Manual is a complete authored script without a retail key-table assignment; equip it to use I / R3, with Special required. That button assignment is a browser addition. Ground starts and landing starts take their distinct source branches. The interpreter continues held animation after a script finishes, and optional peer state includes its held range. Native DoManualPhysics uses the script's held-score rate; pushing is suppressed throughout a manual.

Sixty-four executed retail cases check all seven entries, off/jump callbacks, ground/landing flags, crouched exits and the Casper-to-360-Flip speed branch. Integrated game checks exercise manual inputs, original poses and cues, Special gating, backwards-travel kick suppression in both stances, and ollie exits on Marseille. These use real assets/physics with DOM, renderer and audio boundaries stubbed. Live GPU appearance, audible mix and physical controller feel remain unverified because local browser access is unavailable for this chat. Manual balance remains the browser adaptation; grind and lip variants are still unfinished.

### Earlier build notes (0.2.51)

Choose **720 style** or **Traditional** in the startup Controls selector. The choice saves locally. Traditional is the default; an explicitly saved choice is retained. In 720 mode: the left stick / WASD points the skater on the ground and in the air, and circular stick movement produces spins at the input's rate, capped at 24 radians/second. Holding a fixed direction stops turning once the skater faces it. Xbox X / keyboard X kicks; RT / J flips; LT / Shift brakes; both triggers / T select a transfer before takeoff. A / Space still charges and releases an ollie, B / K grabs, Y / L grinds, R3 / I manuals, L3 / N modifies nollies, and LB/RB switches stance. A fixed-facing follow view keeps point steering consistent, with right-stick orbit available. Traditional retains forward-to-push, left/right steering and continuous air spins, and Xbox X flips. Changing a direction in the air leaves the flight velocity intact.

Backward travel now suppresses the push pose, force and footstep until the skater faces their travel direction or stops. The source kick ABI labels are corrected and the native capture expands to 98 cases. Grounded mirrored-stance pushing remains available.

The recovered trick bytecode now supplies 63 air entries, including 28 specials, nollie variants, held grab phases, native points, intrinsic rotations and original sound aliases with pitch offsets. Free Skate unlocks all these air entries across characters; use **Trick list** to equip a move when input sequences overlap. Specials still require the filled Special meter. Seven scripts are compared with executed retail MIPS results, and all 63 roots exercise normal/guided, mirrored and nollie paths. Air, manual, grind and lip scripts are now connected; complete retail physics, scoring and animation-scheduler parity remains in progress. See [trick research](tools/TRICK-SCRIPT-DECODING.txt).

HD materials replace eight base texture slots covering concrete, bowl, grass, walls, wooden ramps and coping, plus 69 graffiti sections restored into three registered atlases. Source UV repetition remains intact through per-material atlas sampling. Each atlas is 1254 square (about 250 pixels per section); this is an incremental restoration, not a complete 4K remaster. Clear, overcast and night skies are generated too. Unmapped original textures use smooth magnification in HD mode. Geometry and source UVs remain. Select **Original textures** at startup to retain the source materials. The images were created with built-in imagegen; saved assets and generation briefs are in [HD texture prompts](tools/HD-TEXTURE-PROMPTS.md).

Marseille checks Open-Meteo at startup and every ten minutes for current conditions. Paris local time and solar position drive lighting and daytime; reported clouds, precipitation, wind and fog drive the environment. The pause panel shows the observation status/time, attribution and a refresh button. Failed requests retain a validated recent cached report or explicitly report unavailable weather. Sources: [Open-Meteo](https://open-meteo.com/en/docs), [NOAA solar equations](https://gml.noaa.gov/grad/solcalc/solareqns.PDF).

Automated checks exercise actual startup event handlers and preference persistence with DOM, renderer and audio boundaries stubbed, alongside physics, source scripts, networking and weather logic. Live browser/GPU appearance, audible mix and physical controller feel remain unverified: tab acquisition returned “Local browser access is unavailable for this chat.”

### Earlier build notes (0.2.50)

The start screen offers twelve original skaters: Tony Hawk, Bob Burnquist, Kareem Campbell, Rune Glifberg, Eric Koston, Bucky Lasek, Rodney Mullen, Chad Muska, Andrew Reynolds, Geoff Rowley, Elissa Steamer and Jamie Thomas. Each uses its own extracted mesh, textures and matching skinning rig. The choice saves locally, works on both maps, and travels in optional validated multiplayer state. D-pad left/right, left-stick horizontal input or shoulder buttons cycle characters before Start. All characters currently share the port's existing movement stats; the air-trick selection was expanded in 0.2.51. Steve Caballero is not included because a matching playable assembly has not been identified in the extracted assets.

Grounded stance switches now retain heading and travel velocity, play the raw slot130 animation and then mirror the character's local X axis. This replaces the previous half-turn pose rebasing that made the push look backwards. Eight additional executed retail MaybeFlipAnimationTransition cases establish the frame16 commit gate, including interrupted clips. Source sound0xAE/0xAF and the existing left/right steering fix remain. Actual backwards travel after an airborne180 still uses the port's prior signed movement adapter.

Map rendering now retains original semi-transparent blend modes and sidedness, with stable depth bias for overlapping coplanar decals and baked shadows. Semi-transparent faces no longer write depth, and bit7 of their blend mode no longer incorrectly hides them. Smooth mip-level transitions and anisotropic filtering reduce texture shimmer with linear magnification in HD mode and nearest magnification in Original textures mode. A small tessellated contact shadow follows slopes and fades quickly with jump height; light-directed silhouettes supply the airborne shadows. These are WebGL adaptations, not exact PS1 rasterization or texture/STP parity.

Automated checks cover every character's skinning, actual start-screen event handlers with renderer/audio stubs, stored selection, loading/failure/retry, controller selection, peer state, source stance commits, original park surface separation and projected shadow clearance. Live browser, physical controller, audible mix and GPU flicker acceptance remain unverified: local browser access is unavailable for this chat.

### Earlier build notes (0.2.49)

Camera landing recovery now covers ordinary jumps as well as guided ramp airs. Short flights are latched on the 120Hz physics clock. Landing clears airborne collision pitch/cache, and a slow or stopped landing keeps the previous travel-side chase direction instead of following a180-degree board-facing change. Repeated ordinary jumps previously retained an almost45-degree air correction indefinitely; regression tests reproduce that mask-miss case and verify full recovery, including real Marseille ollies.

The controller's **right stick** now orbits the camera horizontally and vertically. A radial dead zone rejects drift; releasing it briefly holds the chosen view, then eases back to chase. Recentring follows an orbit rather than cutting through the skater. The existing visibility guard still runs after manual control. Resetting the skater or changing camera presets clears manual offsets. R3 retains its existing manual-trick binding.

Grounded fakie switches play original animation slot130 and a randomly selected source sound0xAE/0xAF. The retail trigger is checked against ten executed MIPS cases. Pose rebasing preserves visible orientation when physics commits stance, and prevents a second half-turn at clip exit; peers use the same pose metadata. A grounded switch must finish before another one starts. Air/rail stance changes use a short visual turn while retaining their current action pose; this is a browser adaptation. Fakie steering now follows the same left/right travel path as regular steering. Physical controller feel, rendered appearance and audible mix remain unverified.

### Earlier build notes (0.2.48)

Pushing now uses the recovered retail HandleKick decisions instead of constant acceleration. Its stronger foot impulse uses recovery frames 11–15, its rolling force follows the retail speed/slope gates, and Special increases the kick-speed limit. The original push/recovery clips run at 1.25× speed. Physics, visible poses and the original footstep alias share one 30Hz controller; remote skaters receive the same playback rate. Releasing push lets the current recovery finish; airborne movement, manuals, braking and bails interrupt its force. Fakie pushing retains the port's backward-travel controls.

The native routine matches 94 executed retail cases covering clips/frames, speed gates, Special, automatic/manual input, sharp turns, slope-dot boundaries, airborne/manual/bail states, acceleration vectors and sound requests. Replays preserve the complete push clock and frame state. Full Marseille airs, above-guide camera/landing checks and Hangar routes pass with the new movement. General friction, braking/steering, global top speed, the complete original animation scheduler and audible/rendered/controller acceptance remain unfinished; see tools/PHYSICS-DECODING.txt.

### Earlier build notes (0.2.47)

Special now fills from landed trick scores, drains on the original 30Hz clock, replenishes while active, and clears on a bail or restart. Its meter appears beneath the score. The 3,000-point activation threshold, 750-tick reserve and two-count drain come from executed retail routines. With Special active, Tony's Air/Ollie stats become 79/50 and full jump preparation takes 9 ticks instead of 11. Replay snapshots preserve the counters and supported jump-height references.

Steep-ramp launches also include the retail speed/height boost: at least 15 browser units/second and a supported rise above 500 original level units. The multiplier retains the source's integer rounding and 700-unit height clamp. Captures cover both sides of the speed, height and steepness gates. Actual normal/fakie Marseille routes verify higher Special airs with the same return into the bowl. General movement, other Special stat effects, full scoring parity, audio mix and rendered/controller acceptance remain unfinished. Browser automation refused visual inspection because it could not verify the current Windows browser URL.

### Earlier build notes (0.2.46)

After a long vert air, landing restores the supported travel direction and clears airborne collision history. The camera eases back into chase framing even when stopped or moving slowly, without retaining its downward direction or the airborne 45-degree floor-miss adjustment. Tests cover four headings at 30/60/120Hz, stopped/slow landings, brief guide loss, rail catches, and complete normal/fakie Marseille flights above the guide height. These are automated geometry/state checks; live browser/controller acceptance remains unverified.

Ramp-to-rail catches also clear the guide immediately and rebuild the skater/camera support frame from the rail direction, following the decompiled AlignHeadingOnRail construction. Fakie stance persists across rail seams and shoulder toggles without reversing travel. Late coping boosts use the active ramp's Up vector.

### Earlier build notes (0.2.45)

High vert airs now retain the ramp plane above the invisible guide's upper edge and rejoin its real geometry on descent. The extension stays within the connected curtain's horizontal footprint; side exits and pre-takeoff transfers still work. Tests cover both normal/fakie original Marseille flights above the authored guide height, plus straight and diagonal synthetic approaches.

Tony's base ollie/ramp impulses, 11-tick charge limit and separate ground/air gravity now come from executed retail instruction captures. Camera probes use the recovered camera surface mask and retain invisible camera blockers. A new visibility guard slides along a visible wall and preserves the source focal point instead of shortening the boom into the skater. All 1,683 recovered skater vertices fit the view and have clear geometry sightlines at normal and above-guide air apexes in landscape/portrait. An independent textured CPU preview was inspected; physical controls and live browser appearance remain unverified.

The camera motion port is checked against 76 executed retail CM_Normal/MoveToDesiredPos ticks supplied with native-game trajectory inputs. This verifies the camera contract rather than original game physics. The broader 120Hz movement solver, push cadence, special speed/height jump modifiers and full object query masks remain approximations; see tools/PHYSICS-DECODING.txt and tools/CAMERA-DECODING.txt.

### Earlier build notes (0.2.44)

Vert airs now hand support between connected invisible ramp triangles. The old attachment stayed tied to its first triangle, so crossing a quad diagonal could drop the guide and flatten the skater during a flight. Original Marseille routes starting at x=-48.5/-48 reproduce that failure; normal/fakie routes now stay attached through ascent and return, including forward trick input and spins. Real outer edges and disabled guide faces still release. This update keeps the published movement tuning; the recovered retail jump/gravity changes remain local research pending camera-obstruction verification.

### Earlier build notes (0.2.43)

Rails now carry the retail trigger flags and follow the last enabled authored link, with a constant material type per recovered chain. Grinding stays on that chain at touching seams. Contact, looping and exit sounds follow the original rail type and the truck-grind/slide script state; jump-offs use the rail exit sound once. Old grind voices stop and restart on a new contact. Offline execution of the retail routines supplies all 469 map flag/link results and 24 sound-branch cases, checked against the JavaScript port. Original Hangar gap/Nosegrind routes and Marseille seam checks pass. Full rail collision-admission rules, exact SPU mix and rendered playtesting remain unverified. See tools/RAIL-DECODING.txt.

### Earlier build notes (0.2.42)

Indy, Melon, Nosegrab and Tailgrab now use their recovered entry gates, held ranges and reversed release instead of playing once and dropping back to an air pose while the button remains held. Release a grab before landing or catching a rail; entry/hold is unsafe at contact, while the return phase can land. Release events stay latched across entry and buffering; a queued next trick may interrupt the return once the original doing-trick flag clears. Hold scoring follows actual held-pose time. Optional peer playback fields carry reverse direction and held time, so updated peers can show the same animation phases while older states remain accepted. Automated checks cover 30/60/120Hz playback, normal/fakie Marseille landings, buffers, reset and peer sampling. Physical controls and the rendered two-browser experience remain unverified.

## Earlier build notes

Camera collision now uses the retail routine's alternating side probes, stored pitch/yaw corrections, floor and ramp probes, paired rear checks and stopped-camera recovery. Fourteen reference cases were captured by executing the retail MIPS routine in an offline test harness; the browser port matches their ray endpoints and correction buffers. The retail air pull-in coefficient also differs from the demo and is now used. Camera tracking starts at the original model root rather than the wheel-contact point. Marseille tests include actual collision probes, the final visibility clamp and complete original-skater mesh projection at normal/fakie air apexes. Full browser acceptance and complete original object-mask/platform collision parity remain unverified.

The air camera now uses the decompiled CAMERA.cpp ramp-relative basis, local offset, clearance-tested450-unit tilt, six-sample speed distance, quaternion interpolation and seven-tick big-air transition. This replaces the fixed22-degree body-lookAt camera, which the user confirmed was still wrong. Default preset{-140,118,386} is corroborated directly in the retail executable. Camera filters run at30Hz on the physics clock with interpolation for rendering. Portrait projection preserves the original horizontal coverage. Independent analytic fixtures cover source transforms, and original-skater mesh projection checks cover a charged Marseille air apex in normal/fakie and portrait/landscape. A local asset raster was inspected; browser acceptance remains outstanding. Full original multi-ray collision and additional physics camera states remain unported; see tools/CAMERA-DECODING.txt for the evidence and limits.

Landings now play the complete recovered normal clip or the separate crouched clip (slot25 from frame3). Grounded pushing can interrupt an eligible normal landing; grounded crouch no longer overrides an airborne pose. Landing sounds now choose alias200 on terrain2,203 on terrain10/12 and silence on terrain6, following the recovered jump handler. Terrain3/5 still uses the default fallback because alias202 is absent from the exported banks. The sound manifest preserves each compact table's authored volume modifier, which one-shots and loops now apply once with the SPU voice-volume limit. Automated selection, playback and gain checks pass; audible mix, rendered acceptance and exact retail tick timing remain unverified. Conversion evidence and remaining gaps are documented in tools/AUDIO-DECODING.txt.

JSON asset requests now carry the consuming module's release version. GitHub Pages can no longer reuse the previous release's unversioned animation bank with code expecting newly restored clips. The same cache key covers the skater rig, map, trigger, sound manifest and other startup JSON data.

5-0 and Tailslide now display their own recovered animations instead of the 50-50 fallback. Forward Nosegrind now uses the retail on-rail slot41 pose; the previous slot40 alias belonged to the separate fakie/shared script path. Retail animation-set opcodes are checked during export and recorded with offsets and a source hash. Entries use the scripts' frame4 handoff, and held rail poses reverse within their recovered ranges instead of repeatedly playing the full entry. A local silhouette preview confirms distinct coherent poses; automated checks cover selection, held ranges and rigid interpolation. Full browser appearance and exact retail tick timing remain unverified.

Air camera placement now retains the actual approach viewpoint through the entire flight, including oblique entries, fakie, spins and later guide contact. It blends toward a 22-degree downward view (28 in high-camera mode) to keep more of the park in view. Wall correction now constrains the final smoothed camera position instead of allowing smoothing to carry it back through a wall. Close obstacles no longer force the camera past the obstruction through a one-unit minimum distance. Original Marseille trajectory/projection checks cover normal and fakie ascent/descent in portrait and landscape; rendered placement acceptance remains unverified because browser access is unavailable in the current chat.

Forward plus grab selects Nosegrab from the first airborne frame. New original-map regressions verify that holding forward during normal/fakie ollies and vert airs leaves the complete trajectory and return identical to neutral input. This includes input before guide acquisition on ollies. Transfer selection remains a grounded decision; air directions remain available for tricks.

Pushing has its own timeline, starting at frame zero instead of inheriting the global riding clock. The recovered foot sample (alias 0x22) plays once at recovery frame 11, following the demo HandleKick event call. Interruptions reset the cycle. Existing nominal 30 FPS clip playback is retained; retail speed scaling, acceleration impulses and audible synchronization remain unverified.

Sound initialization can recover after failed WAV requests instead of remaining permanently unready with an existing audio context. Retries reuse successful decodes; concurrent starts share loading. The pause menu shows **Sound: retry** after a load failure. Automated request/decode recovery is covered; audible sample accuracy and mix remain unverified.

Transfer intent is chosen before takeoff. Forward input after takeoff cannot detach the vert guide or change the air's trajectory; forward/back plus grab selects the recovered Nosegrab/Tailgrab clips. The air camera retains its chosen guide side for the flight, including brief loss of guide contact, instead of changing placement mid-air. Tests cover identical forward-held/neutral airborne trajectories and camera-side retention; rendered placement acceptance remains outstanding.

Rolling sounds now distinguish recovered terrain types 2, 12 and 13 using aliases 1, 0x37 and 0x38. Other unmapped terrain types explicitly retain the default sample. Surface-bank completeness and audible mix remain unfinished.

Ollies now use alias 6 (199 on terrain 12), corroborated by the recovered jump handler, instead of unverified candidate 23. Flip/grab scoring no longer plays an additional pop. Grind contacts/releases explicitly play their events, with jump-off avoiding a duplicate shared pop. S-K-A-T-E uses the original letter-pickup alias. Score banking and goal messages no longer borrow pickup samples. Full audible mix, retail timing and map/surface-specific SFX remain unverified.

Air camera framing now follows the skater's body at a consistent downward pitch instead of anchoring camera height to the ramp floor. Airborne movement translates the camera immediately before offset smoothing, preventing vertical tracking lag from pitching the view upward into the sky. Air collision probes use the same body aim point. This supersedes the earlier ramp-height camera framing. Portrait projection checks cover rapid rise/descent with and without a vert guide; rendered user acceptance remains outstanding.

The Hangar helicopter body follows the recovered 95-frame startup delay and ascent durations: speed 4 for 25 frames, then 8/12/16/24/32/48 for 30 frames each. Visibility and loop-audio cutoff use the same stage endpoint. The existing 30 FPS script-time conversion is retained; full rendered mechanism parity remains unverified.

Helicopter activation removes the original script's obsolete rail-node links, preventing invisible grinds after departure. An attached grind releases with its current velocity, and restarting restores the original rail library. The original graph regression passes; complete rotor activation and secret-tape access through ordinary controls remain unverified.

Bail animations now retain physical movement: airborne skaters fall, contact solid ground and slide with friction instead of freezing at the crash point. Rail/guide attachment and buffered jumps clear at bail entry. The existing safe-position recovery still follows the clip timer. Replay captures distinguish bail physics steps. Motion is reconstructed and not verified original bail parity; rendered recovery remains unverified.

Sideways landings use the recovered side-bail clip, failed trick landings use the forward-bail clip, and other bails retain the generic clip. Recovery waits for the selected clip's frame-count duration rather than cutting every bail at 1.1 seconds. Clip choices are browser-game mappings, not verified original script parity; physical bail motion and visual recovery still need work.

Camera position and look targets blend between ordinary chase and guided-air framing instead of switching at one frame. Guide framing fades out on landing and clears on respawn or bail recovery. The blend is time-based and covered at 30 and 120 FPS; visual acceptance remains outstanding.

Replay captures now include disabled collision objects. `node tools/verify_skating_replay.mjs path/to/replay.json` restores each recorded pre-step state and compares the current physics result, including guide/grind state and events, with its captured result. It reports mismatching frames and fields. This verifies individual physics steps, not animation rendering, camera acceptance or complete career progression. An original Marseille approach and guided-air capture reproduces all 500 tested steps.

Guided vert airs use bowl-side camera framing and target the skater directly instead of aiming beyond the coping. Camera height follows only part of the rise above the guide's lip, with added distance for high airs. Board spins do not change the guide camera's side. Ordinary chase framing remains separate. Math regressions pass; visual acceptance of the reported camera problem remains outstanding.

Pause → **Save skating replay** downloads the last 15 seconds of fixed-step controls and before/after skating state, including jump charge, velocity, normals, guide/grind contact and physics events. Captures stay in memory until explicitly downloaded and omit names, accounts and network peer data. Restarting the run clears the buffer. This is diagnostic evidence for unresolved real-control failures; it does not establish original-game parity.

Accepted ground and rail contacts clear the prior air-trick clip and timers, preventing a short grind exit from resuming an interrupted flip. Rail catches use the same unfinished-flip rejection as ground landings. Rail takeoffs initialize camera travel heading and spin accumulation from the current motion. The automated suite passes; these runtime transitions still need browser playtesting.

Hangar S-K-A-T-E, secret-tape and cash pickups now use the original shared item meshes and palette textures from `7da01b56.psx`, matched to the recovered power-up constructor's model checksums. Original editor offsets are removed before placement at the existing TRG positions. Pilot wings retain their original level prototype. `tools/export_pickup_models.py` reproduces the conversion and records the source SHA-256. Runtime visual verification remains outstanding.

Either controller shoulder button (L/R, LB/RB or L1/R1 on a standard mapping) toggles fakie once per press while preserving travel direction. Controller manuals move to holding R3; keyboard I is unchanged. Ground and airborne toggle regressions pass; physical controller verification remains outstanding.

Fakie entries retain the opposite board-facing reference during vert airs. The visible vertical-ramp orientation fallback also distinguishes forward from backward approaches rather than choosing the same pose for both. Original Marseille guide-entry and vertical-basis regressions cover the distinction; visual playtesting is still outstanding.

Forward input no longer applies ground-kick acceleration while airborne. This preserves incoming horizontal momentum during fakie airs instead of accelerating against backward travel. Ground pushing, forward-held rolling and transfer selection remain separate. The three Hangar gap routes were reverified without airborne kick acceleration.

Holding forward follows supported gentle crests and bowl bumps instead of automatically launching off them. Explicit ollies still launch, and releasing forward retains natural lip airs. Drops without support and steep vert transitions remain airborne cases. Regression checks separate grounded bump traversal from deliberate jumping and forward-released ramp airs.

Charged ollie releases survive a 120 ms coping-contact grace period and add lift once to existing upward travel. Entering a vert guide preserves approach speed instead of discarding its normal component. A same-approach Marseille regression now verifies over two additional world units of height from a charged release before the coping; normal and fakie late-release checks reject a second boost. Exact original tuning and hands-on acceptance remain unverified.

Steep-ramp support now probes along the previous contact normal, allowing a smooth transition into a visible vertical ramp section. Matching ramp faces are excluded from body-wall rejection during that contact; vertical travel uses the actual tangent. A regression covers climbing a ramp's visible vertical section and launching at its lip. This addresses a reproduced collision failure, but the user's reported air issue is not yet confirmed resolved in a browser.

All browser-owned JavaScript imports now carry the release version, preventing GitHub Pages' ten-minute module caching from mixing old physics with a newer entry script. The start screen displays the build version. Run `node tools/stamp-release.mjs` after changing the package version; deployment also stamps the complete module graph. The user's reported inability to perform airs remains unresolved pending a current-build playtest.

Hidden air guides are excluded from solid ground and landing queries, preventing sloped guide triangles from interrupting flight or registering false landings. Checks cover all five original Hangar guide triangles above the support-normal threshold, along with Marseille guided returns and Hangar gaps.

The skater aligns to the invisible air-guide normal during guided vert airs, with spin rotation around that normal. This avoids an upright board during vertical travel and a degenerate orientation when heading points into a vertical face. Ground heading convention and finite full-spin orientations are covered; visual browser verification remains outstanding.

Vert airs use the original invisible collision guides (`surface & 0x40`, hidden face flag `0x80`) to constrain outward motion and return into the transition. Release Up before the lip for a guided air; hold Up straight ahead through the lip for a transfer. The distinction follows the recovered demo physics `GetFaceFlags`, `HitAirPoly` and `mJustUp` handling; exact retail tuning remains unverified. Automated checks cover an original Marseille guided return, transfer bypass, and all Hangar Hangtime routes. Browser playtesting remains outstanding.

Transition landings judge board alignment against velocity projected along the ramp. This fixes false sideways bails when a nearly vertical fall returns to a downhill-facing transition. Flat-ground sideways and fakie landing checks remain covered.

Flip and grab taps have a 120 ms takeoff buffer. A tap just before leaving a ramp triggers once in the air with its original direction; older grounded taps expire. Pause, bail and respawn cancel pending tricks. A Marseille collision-route test covers a pre-lip flip tap through takeoff and landing.

Ramp lips now release upward momentum when the support flattens, rather than snapping the skater onto the deck. Grounded skaters no longer collide with steep skateable transitions as body walls. A replay on original Marseille collision launches and lands an air long enough for the recovered kickflip clip. Browser control feel and full vert behavior still require playtesting.

Respawning and bail recovery clear old trick timers, pose blending, input preparation and queued physics events. Automated reset regressions pass; the visual recovery transition still needs browser verification for this release.

Manuals, nose manuals and 50-50 grinds now use their recovered entry animations before looping. Pausing freezes the current skater pose; early landings interrupt the ollie pose. Push and recovery timing follows the included clip lengths, including when riding fakie.

Grinding preserves travel across connected rail segments, chooses forward continuations at junctions, and keeps jump-off velocity synchronized with grind speed. Regression checks include connected seams from Marseille's original rail graph.

Animation frames and transitions now interpolate rotations with quaternions, preserving rigid limb and board dimensions between poses. This applies to local and remote skaters; exact recovered keyframes remain unchanged.

This is a playable work in progress. Marseille shared free skate is the current test focus. This release is not a claim of original-game parity or a fully verified first level.

Airborne landings now sweep the wheel path through collision triangles, including uphill bowl contact while the skater is still rising. Regression checks cover original Marseille slopes, narrow platforms, and all three Hangar Hangtime routes.

- Original Marseille and Hangar geometry, palette textures, Tony Hawk mesh, and skeletal animations.
- Original riding, pushing, ollie, flip, grab, grind, manual, landing, and bail animation clips.
- Skating, ramps, jumping, rail grinding, manuals, combos, keyboard/gamepad/touch controls, and a following camera.
- Free skate and two-minute runs, saved high score and goal progress.
- Hangar original pickup positions, five barrel stacks, three Hangtime gap definitions, pipe-grind goal, and secret-area switches.
- Original VAB skating sound effects. The soundtrack has not been recovered.

Remaining verification includes a complete playthrough of all ten goals through ordinary controls, original behavior comparisons, secret-area motion and visibility, and remaining texture orientation/replacement issues. Physics and scoring are reconstructed JavaScript systems.

## Controls

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Push / brake / steer | WASD or arrow keys | Left stick / D-pad |
| Crouch / ollie | Hold Space; release to jump | Hold A / bottom face button; release to jump |
| Flip trick | J | X / left face button |
| Grab (hold/release) | K | B / right face button |
| Grind | Hold L near a rail | Hold Y / top face button |
| Manual shortcut | Hold I | Hold L3 + R3 |
| Toggle fakie | — | L/R shoulder (LB/RB or L1/R1) |
| Reset skater | R | View / Back |
| Pause | Escape or P | Start |
| Cycle camera zoom | C | Click R3 |
| Camera height | V | Pause menu |

Hold the ollie button to prepare the original crouch pose, then release to jump. A brief hold produces a lower hop; a longer hold gives a stronger ollie.

Use steering directions with flip/grab inputs for variations. Release a grab before landing or catching a rail. Hold push while catching a grind to choose Nosegrind. Hold push when entering a manual to choose the original nose-manual pose. Backward landings preserve momentum and allow fakie pushing, braking and manuals. Touch controls appear on coarse-pointer devices. Physical controller compatibility still needs broader user testing.

## Run locally

Requires Python 3 for the local HTTP server. The runtime dependencies are vendored; no package installation is needed.

```sh
npm start
```

Open http://127.0.0.1:8765/ . Do not launch `index.html` as a `file://` URL: the game fetches its asset files.

## Validation and deployment

```sh
npm test
```

Tests exercise charge-and-release input, backward landings and braking, low-edge body contact, ground/jump collision, walls, rail release, original geometry and animation data, barrel counting, secret-area conditions, and physics-driven Hangtime/Nosegrind routes. These checks do not replace a complete manual playthrough.

Pushes to `main` run the tests and deploy `dist/` to GitHub Pages through `.github/workflows/pages.yml`. All runtime URLs are relative, so the game works beneath the repository's Pages path.

## Expanded textures and lip alignment (0.2.58)

Marseille's remaining 76 texture slots and all twelve skaters have imagegen
restorations in registered 4×4 sheets. All 153 park slots and 128 skater source
paths now have replacements. Original textures remains available at startup.
Source alpha masks still govern foliage, fences, skater cutouts and both shadow
passes; original functional shadow-mask colours and lamp emission are retained.
These are generated interpretations on the existing low-poly meshes, not
recovered HD source artwork. Effective resolution is recorded in the image
manifest; atlas cells are not individual 4K textures.

Lip placement now uses the retail model root, retains the guide-facing frame,
and avoids the vertical projection singularity that turned some stalls sideways.
Source axle-stall, handplant and Rock n Roll poses are checked against coping
axes across four headings and two stances. Browser exit clearance is an
adaptation. See [lip evidence](tools/LIP-ALIGNMENT.md) and
[texture generation](tools/HD-TEXTURE-PROMPTS.md). Live GPU/controller acceptance
remains outstanding because browser automation is unavailable in this chat.

## Research and attribution

Release0.2.61 accelerates high-air shadow projection and long camera rays,
batches opaque HD atlas surfaces, and adds independent rendering/shadow
settings plus an optional FPS counter. Marseille lights are brighter and their
emitters sit below the lamp housings to prevent self-occlusion on approach.
Two additional imagegen Hangar sheets are admitted; other parks gain only
pixel-exact shared restorations at this stage. See [performance evidence](tools/PERFORMANCE.md),
[generation briefs](tools/HD-TEXTURE-PROMPTS.md) and [remaining port scope](tools/PORT-PROGRESS.md).

Release0.2.60 adds ten parks to the startup selector, bringing the total to
twelve. Free Skate and arcade score runs share players on the same level.
Traditional controls remain the default. The new parks have original geometry,
textures, collision and rails; their career scripts and dynamic actors remain
unfinished. See [park coverage](tools/ADDITIONAL-PARKS.md).

Wallrides now use the source wall tags, animations and cues: ollie diagonally
toward a wall while holding L / Y; hold and release jump to wallie away.
See [wallride evidence](tools/WALLRIDES.md). Slow backward rolls can kick again,
and shallow stair corners near Marseille’s start catch descending wheels.
Local and remote skaters cast animated body-and-board silhouettes in all parks.
Browser/GPU and physical-controller acceptance remains outstanding.

`tools/` contains the asset converters, animation/audio decoding notes, and level-script findings. `dist/assets/animations-all.json` preserves all 218 decoded animation streams; the game loads the smaller selected set.

Original game artwork, audio, names and animation data retain their respective owners' rights. They are not covered by third-party code licenses. This repository does not contain the source disc image or PlayStation executable.

- [Trystero](https://github.com/dmotz/trystero), MIT; license in `dist/vendor/TRYSTERO-LICENSE.txt`.
- [Three.js](https://github.com/mrdoob/three.js), MIT; license in `dist/vendor/THREE-LICENSE.txt`.
- [JayFoxRox/thps2-tools](https://github.com/JayFoxRox/thps2-tools), format and TRG research.
- [GreaseMonkey's PSX format notes](https://gist.github.com/iamgreaser/b54531e41d77b69d7d13391deb0ac6a5).
- [THPS2 demo decompilation](https://github.com/emoluvjd2/thps2-demo-decomp), interpretation of original animation and sound behavior.
- Animation codec attribution is preserved in `tools/THIRD-PARTY-ANIMATION-LICENSE.txt`.

Release0.2.62 fixes traditional steering on steep bowl faces and smooths skater
alignment across ramp triangles on ascent/descent. Sharp edges and native air
thresholds remain separate. It also corrects long-chain score multipliers,
verifies retail queue arithmetic against200 native executions, and admits the
third Hangar HD sheet. See tools/BOWL-CARVING.md and tools/SCORING.md.

Release0.2.63 replaces exponential repeat penalties with retail trick history,
including stance separation, bail rollback and held-point depreciation. It adds
two more registered Hangar HD sheets. Full scoring/port parity remains open;
see tools/SCORING.md and tools/PORT-PROGRESS.md for evidence and remaining scope.

[Buy me a coffee](https://buymeacoffee.com/dhooksterm)

Donate with crypto — Solana (SOL): `G7UcLGoFL8fMuJk1D2eHBCtX8sLYedLZygg4kmK9Kwuw`
