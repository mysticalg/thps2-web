# Bowl carving and ramp alignment,0.2.62

The old traditional steering changed a world-horizontal yaw and reconstructed
vertical travel by dividing by the ramp normal's Y component. Near vertical,
a small yaw change became a large vertical direction change. Steering now
rotates the tangent direction about the supported ramp normal. When actively
carving, changes in support transport the travel frame between the planes.
Straight approach and native air/transfer paths retain their original frame.
The demo's RotateHeadingAndVelocity similarly composes a local Y rotation
with the skater's surface matrix and rotates velocity through that frame.
Rates, continuous integration and transition handling are browser adaptations.

Ride-frame alignment uses angle-weighted corner normals over connected smooth
surface fans and barycentric interpolation at contact. The same field applies
on ascent and descent. Sharp bank/coping/step edges split smoothing fans; hidden
air guides and non-skateable geometry are excluded. Vertical normals orient
toward the current supported side to avoid an inverted visible frame.

This smooths skater alignment over the original collision mesh, rather than
subdividing or moving the park geometry. Original face normals remain the
authority for collision, lip eligibility and takeoff rules. Keeping those
separate avoids changing jump thresholds while smoothing the visible frame.

Tests cover70–89-degree transitions, both turn directions, slow reverse travel,
actual tagged Marseille ramp faces, continuity across original mesh seams,
hard edges and vertical-frame orientation. Existing charged-air, fakie, camera,
lip and Hangtime routes remain regression checks. Browser/controller feel and
full original physics parity remain open; no live acceptance is inferred.
