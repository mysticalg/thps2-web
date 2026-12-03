# Cornering and wallride pose direction, 0.2.93

The source lean helper selects the correct recovered poses for its own signed
heading convention. The browser subtracts that heading rotation and renders
the recovered meshes facing opposite gameplay heading. Passing the source lean
unchanged selected the outward pose. The physics-to-pose adapter now negates
lean for forward travel and retains its sign for slow reverse travel, whose
turn centre reverses. The original helper, clips, steering, velocity and timing
remain unchanged. Mirrored stance still uses the original clip selection and
the renderer's X reflection.

Wallride side selection had the same handedness error: with the model Up seated
against the wall, the selected pose placed the head below the deck. Swapping
the two side requests keeps the original frames and wall support orientation,
with the torso above the board. This is a browser coordinate correction, not a
claim of newly executing the retail wallride routine. The supplied demo's
PHYSICS.cpp branch still provides the original 35/36 side-selection reference.

`pose-direction.test.mjs` first failed on the old code for both bugs. It skins
actual mesh vertices using each of the twelve rigs, measures head-versus-board
centroids and transforms them through the same quaternion and mirror used by
the game. Cornering checks compare lean displacement from the neutral stance
against the actual change in normalized travel velocity, in both directions,
both stances, standing/crouched, forward and slowly reversing (384 contexts).
Wallride checks cover four wall orientations, both travel directions and both
stances (192 contexts). Existing collision, wallie, landing, audio, score and
School II bell integration tests remain separate. These are CPU geometry and
game-loop checks; browser appearance and physical controller feel remain
unverified. This does not establish complete wallride collision parity.
