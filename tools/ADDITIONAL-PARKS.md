# Additional parks and shared sessions

`convert_remaining_parks.py` converts the provided School II, NY City,
Venice Beach, SkateStreet, Philadelphia, Bullring, Chopper Drop, Skate Heaven,
Warehouse and Roswell assets. Together with Marseille and Hangar there are
twelve startup selections. Warehouse and Roswell are labelled bonus assets.
`dist/assets/park-sources.json` records source hashes, bounds and counts.

The converter exports original main geometry, palette textures, collision,
restart nodes and type10/11 rail nodes. It merges the `_l.psx` texture bank
with embedded main-file textures: Chopper Drop depends on the latter.
All ten conversions have zero unresolved main-mesh texture references.
Object prototypes are preserved separately. Career objectives, map-specific
dynamic actors and secret-area scripts are not implemented for these ten
parks. They support Free Skate and timed score runs using the common engine.
Most new-park textures retain their originals. Release0.2.61 reuses nineteen
pixel-identical source matches and adds two registered Hangar sheets; unrelated
texture IDs are never treated as image matches. The remaining HD scope is
tracked in `PORT-PROGRESS.md`.

Shared presence uses one room per map, independent of free/session mode.
The original Marseille room identifier is retained for compatibility; legacy
packets without a map are accepted only there. New packets carry map/mode,
and peers from a different map are rejected. Map bounds replace the old
fixed play-area limit, including the larger coordinates in Skate Heaven.
An in-memory transport integration verifies shared free/timed presence,
different-map isolation, joining/leaving and packet validation. Public
relay connectivity and two-device acceptance remain unverified here.

Skater shadows project the actual animated mesh and board onto receivers
with original cutout masks, current light direction and a stencil union.
They work for local and remote skaters in every park. They are no longer
radial/oval footprint textures. Marseille's native filtered light shadows
remain in use as well. CPU geometry checks cover pose changes, slopes,
elevated airs and original mask lifetime; live GPU evaluation is outstanding.
