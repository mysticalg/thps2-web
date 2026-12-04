# Balance-free holds and shadow contact — 0.2.130

Grinds and manuals award their normal initial trick value without subsequent
hold-score growth or balance failures. Moving grinds last while connected rail
exists; manuals end on the normal cancel/ollie inputs. Releasing Grind clears
unfinished exit animation state so release itself cannot trigger an animation
landing bail. Ordinary collisions and other landing rules remain.

Steering toward a valid descending ramp leaves a grind directly. Traditional
uses the steering axis; 720 uses a changed world pointing direction or a new
point after neutral. A held unchanged pointer cannot trigger a drop merely
because a curved rail turns underneath it. The optional exitAim state is
preserved by replay and connected-rail traversal. Native balance fixtures and
geometry selection remain available, but gameplay no longer runs balance for
manuals/grinds. Lip holds retain their separate existing score cap.

Kick/push sound dispatch is muted; kick acceleration, animation, rolling and
other trick sounds remain. The original ollie-mod revert is preserved.

The posed shadow keeps its actual animated skater/board silhouette and source
alpha masks. Steep and wall-tagged visible receivers are admitted, including
vertical walls without a floor underneath. Projection clips split shadow
triangles onto receiver planes at ramp/floor creases, with a 0.004m normal
bias. This avoids joining different surfaces through space. Weak or low-sun
shadows no longer vanish at a fixed material alpha cutoff; mask cutoff scales
with opacity. Strength follows direct versus ambient light, uses the selected
park lamp with its existing hysteresis, fades smoothly and weakens under
occlusion. Light updates precede local/remote shadow updates. Park shadow
coverage follows ground height during airs instead of lifting with the skater.

Verification covers actual game-loop grind/manual holds and release, inward
turn-in in both profiles, muted kicks, receiver-plane contact, vertical walls,
creases, weak light and the high-air shadow anchor. WebGL is stubbed in these
game-loop tests; this is not rendered-image or physical-controller proof.
No game-owned declarative raster adapter or live browser was available, so
actual visual acceptance and GPU FPS remain unverified.

CPU evidence is recorded in shadow-contact-cpu-0.2.130.json and reproduced by
node tools/benchmark_shadow_contact.mjs. On the FX-8320/Node24.20 workload,
median batch averages range 1.61–10.28ms/update across eight contexts. The steep
bowl costs 8.91/10.28ms versus 4.04/4.81ms for the old incomplete projection;
flat ride costs 3.75 versus 4.42ms and air costs 3.29/2.39 versus 1.19/1.38ms.
Low-sun contexts now cost 3.66/1.98ms where the old code omitted the shadow.
No context truncates the geometry buffer. Planar fast paths, light-space
bounds and pooled clipping reduce the cost of the first implementation, but
this is a correctness tradeoff with increased CPU cost, not an FPS improvement.
Measurements exclude skinning, world construction, rasterization, GPU, audio
and networking, and use uncontrolled machine load. No extra shadow-map size,
texture, framebuffer or render pass is introduced.

This is standalone requested work; the broader native reconstruction goal
remains paused.
