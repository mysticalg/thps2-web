# Original collectibles and career metadata, 0.2.70

The earlier additional-map exporter emitted empty pickup arrays. The native
TRG files contain150 type5 records across the twelve selectable scenes.
export_level_pickups.py now recovers subtype, node, links and aligned integer
XYZ, converting only Y to the existing upward browser convention. NY's token
nodes include an extra331 link before position. Node612 matches the independent
TRG disassembler: source(-52110,-179,18597), browser(-52110,179,18597).
Hashes and all recovered records are in level-pickup-evidence.json.

Retail level metadata begins at800b8440, stride0x174. The ten24-byte goal
records begin at+0x84: kind, value, parameter pointer, reward, label pointer and
state. The five career profiles have distinct score thresholds, labels and
kind3 item-model checksums. These match objects in each original local model
library: pilot wings, Hall Passes, subway tokens, spray cans and Liberty Bells.
level-career.json preserves all ten original goal descriptions/rewards for
those parks. Competition/bonus placeholders are excluded from usable goals;
this does not implement competition judging or invent Warehouse/Roswell goals.

All150 static pickups instantiate their recovered original models. Shared
letters/tape/cash/point-bonus models use the shared items file; each local item
uses the retail career checksum and original prototype offset. Type24 is$250,
not the old demo$20 alias: its original texture visibly reads250, and the
existing THPS2 parser names it MoneyPickup250. Total native cash is Hangar500,
School II750, Marseille500, NY1000, Venice1500, SkateStreet1000,
Philadelphia2000 and Bullring2500. Cash IDs/save data remain map scoped.
Repeated models share geometry/materials, and all halos share one geometry and
two materials. Original texture masks remain intact. The retained halo is a
browser visual aid; native glow/sparkle fidelity is not established.

Swept body-center collection avoids stepping through a pickup at speed and
uses arithmetic without temporary per-item vectors. The existing2.5-unit
radius and1.4-unit body offset remain browser adaptations. Cash persists across
run restart and page reload; letters/tape/local items reset each run. Career
S-K-A-T-E, local item and tape goals complete and score thresholds use the
retail table. Cash100% still requires the other nine goals. Existing Hangar
mechanisms remain; other parks' object/trick/gap goals and linked secret-area
scripts are not connected merely by showing their original descriptions.

The arbitrary500 points previously awarded for every noncash pickup are
removed. The recovered demo POWERUP TakeEffect supplies letter/tape panel
updates without a score award. Warehouse's old100/200/500 point pickups enter
the queue as negative-value awards (no repeat depreciation), lock2, with
absolute SPU pitches900/1114/1500 on alias18, volume8192. This follows recovered
POWERUP.cpp behavior and uses original item models; it is not an executed
retail TakeEffect parity claim. Native campaign rewards, wallet/upgrades,
per-skater progression, pickup mode gates, native contact tests, dynamic drops,
linked trigger pulses and exact pickup/banking scheduler remain unfinished.
Local pickups currently work in Free Skate and timed browser runs.

Tests validate all150 records, unique IDs, model mappings, source-based career
values and cash totals, swept misses/contact, absolute one-shot pitch playback,
actual collection in five career parks, reset behavior, geometry sharing,
Marseille cash persistence/reload and Warehouse bonus queue/banking. These
scripted game-loop checks do not establish ordinary player routes or physical
controller/GPU performance acceptance.

Reproduce from the repository:
```
python tools/export_level_pickups.py
python tools/export_pickup_models.py
node --test tests/collectibles.test.mjs tests/pickup-assets.test.mjs tests/audio-loading.test.mjs tests/start-screen.test.mjs
```
The exporters use the supplied local disc extraction and retail executable;
those source paths are not required for playing the browser game.
