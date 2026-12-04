# Stable park lighting, glare and skater highlights — 0.2.133

Movement previously replaced the four nearest active point lights in Auto and
Performance modes. Their full-strength contribution switched abruptly, while
lamp shadow ownership/direction also changed at separate distance thresholds.
All twelve authored lamps now retain their fixed position and illumination at
night. Their existing distance falloff still applies; walking across the park
no longer changes which fixtures illuminate a visible surface. Full mode still
uses at most one lamp depth map, with a fade-out/fade-in handoff and a52m edge
fade; its far plane increases38 to56m to cover the52m illumination range.

Projected and self shadows use an inverse-distance/falloff weighted lamp source,
blended toward overhead ambient contact near the coverage boundary. Direction,
opacity and self-shadow strength ease over time, avoiding nearest-lamp direction
snaps. Approved dark shadow caps are retained. Full sun coverage is anchored to
the authored lamp area plus32m margin instead of moving a48m window with the
rider. Sky/backdrop/death geometry is excluded from that play-area footprint.
The wider sun map trades fine static-park texel detail for stable coverage;
the separate tight skater depth map keeps its previous resolution.

Night lamp cores increase in size/strength with a soft additive halo; both use
depth testing so scenery can occlude them. Bulb emission rises1.8 to2.8 at
night and remains off during daylight. No fullscreen bloom pass is introduced.
Skaters use Phong shadow plumbing and retain the albedo/vertex/weather base,
adding a small direct-light contribution and luminance-masked specular sheen.
Lighter cloth/board patches respond subtly to lamps, with highlights attenuated
by the shadow mask. Deformed normals update on actual skin changes and remain
reused by the existing held-pose cache. This does not retime animations.

Costs: default rendering now evaluates twelve point lights instead of four;
High already used twelve. Twelve extra halo sprites share the existing glow
texture. No new shadow map or fullscreen pass. Character normal recomputation
adds CPU work only when skinning changes. Full park shadow count/cadence stay
bounded. Actual GPU/FPS and rendered acceptance remain unverified: no live
browser or game-owned raster adapter was available. Logical/scene/shader tests
are not visual acceptance evidence.

Verification exercises boundary traversal, constant emitter power, shadow-owner
fade at120 samples, fixed sun coverage, deformed normals, source-mask/shader
hooks, held local/remote poses, settings and compressed cutouts. The broad
native reconstruction goal remains paused; this is requested standalone work.
