# Marseille circumference refinement (0.2.119)

The visible coping outline now curves with the bowl. The earlier interior-only
refinement pinned the perimeter and could not change its straight chords.
This is a bounded browser enhancement of the original geometry, not recovered
high-resolution geometry from the disc. The original Marseille asset is intact.

`ramp-panels.js` first refines the ascent/descent profile, retaining the 0.12 m
limit and the near-vertical plane safeguards from 0.2.118. `bowl-curves.js` then
builds one horizontal deformation field from native ramp edges and radial
normals. Hard corners retain separate normal groups. Nearby parallel ridges
share a bend, the kernel is regularized, and its influence fades continuously.
Height-independent horizontal offsets keep air curtains vertical.

Existing T junctions are conformed before adaptive subdivision. Collision and
render triangles use the same canonical triangulation, with original winding,
UVs, vertex colours, object IDs, face flags and surface flags restored. Thin
strips receive bounded extra subdivision when needed. The compiled park has
16,823 source render triangles and 21,373 collision/query triangles, including
hidden surfaces. No resulting triangle reverses or collapses relative to its
source plane. The largest horizontal movement is about 0.532 m.

The deck border, coping strips, native rail children, guide curtains and guide
normals follow that field. Rail chain, material and command IDs are retained.
Restarts, pickups and gap trigger polygons/bounds follow the changed park;
saved pickup IDs and native gap command identities remain stable. This does
not add missing native rail chains to other corners or parks.

Wheel contact walks actual shared edges and connected vertex fans. A plain
vertex touch or a real gap cannot join them. Lazy neighbor evaluation avoids
nearby searches when exact adjacency already resolves a step. Curved ramp
interiors also carry an unpowered climb across facets; that path cannot roll
onto a deck without roll intent. This prevents the broad radial support probe
from repeatedly seating a slow angled ascent on a lower facet. Roll-in intent,
crouch/jump priority and the uphill coping policy remain separately checked.
Refined worlds use 6 m static collision buckets instead of 12 m buckets.

The browser normally loads `assets/marseille-curved.json`. Build hashes cover
the original scene and geometry recipe; CI checks the committed payload against
a fresh compile. The cached and runtime results agree within 0.000001 source
units. A missing or stale cache falls back to runtime construction. The hidden
`?geometry=runtime` QA option exercises that path. Regenerate with:

```
node tools/build_bowl_geometry.mjs
node tools/build_bowl_geometry.mjs --check
```

The prebuilt JSON is about 8.52 MB uncompressed and 822 KB with gzip. It avoids
several seconds of runtime tessellation on the test PC. Static unfiltered HD
surface batches increase from 68 to 69; no textures or postprocessing passes
are added by this change. See `roll-in-cpu-0.2.119.json` for the measured route
costs and source hashes, produced by `node tools/benchmark_curved_bowls.mjs`
from the 0.2.119 checkout. Use that checkout to reproduce the historical receipt.
Those are process CPU measurements of controller/physics work, not browser FPS.

Coverage includes 1,152 actual curved-rim roll-in routes, both control profiles,
different input cadences, natural axle/rock approaches, all 12 lip scripts,
gap polygon contacts, a continuous synthetic circular grind and exact visible/
contact triangulation agreement. Browser GPU performance and physical gamepad
feel remain unverified because local browser access is unavailable in this chat.
