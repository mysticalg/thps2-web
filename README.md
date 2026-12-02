# THPS2 Hangar Web

**Play:** https://mysticalg.github.io/thps2-hangar-web/

A native JavaScript/WebGL reconstruction of the first Tony Hawk's Pro Skater 2 level, using assets recovered from the supplied North American PlayStation disc (`SLUS_010.66`). It runs directly in the browser without a PlayStation emulator.

## Current build — 0.1.0

This is a playable work in progress. The full Hangar completion goal remains active; this release is not a claim of original-game parity or a fully verified first level.

- Original Hangar geometry, palette textures, Tony Hawk mesh, and skeletal animations.
- Original riding, pushing, ollie, flip, grab, grind, manual, landing, and bail animation clips.
- Skating, ramps, jumping, rail grinding, manuals, combos, keyboard/gamepad/touch controls, and a following camera.
- Free skate and two-minute runs, saved high score and goal progress.
- Original pickup positions, five barrel stacks, three Hangtime gap definitions, pipe-grind goal, and secret-area switches.
- Original VAB skating sound effects. The soundtrack has not been recovered.

Remaining verification includes a complete playthrough of all ten goals through ordinary controls, original behavior comparisons, secret-area motion and visibility, and remaining texture orientation/replacement issues. Physics and scoring are reconstructed JavaScript systems.

## Controls

| Action | Keyboard | Standard gamepad |
| --- | --- | --- |
| Push / brake / steer | WASD or arrow keys | Left stick / D-pad |
| Ollie | Space | A / bottom face button |
| Flip trick | J | X / left face button |
| Grab | K | B / right face button |
| Grind | Hold L near a rail | Hold Y / top face button |
| Manual | Hold I | Hold LB |
| Reset skater | R | View / Back |
| Pause | Escape or P | Start |
| Camera view | V | Pause menu |

Use steering directions with flip/grab inputs for variations. Hold push while catching a grind to choose Nosegrind. Touch controls appear on coarse-pointer devices. Physical controller compatibility still needs broader user testing.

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

Tests exercise ground/jump collision, walls, rail release, original geometry and animation data, barrel counting, secret-area conditions, and physics-driven Hangtime/Nosegrind routes. These checks do not replace a complete manual playthrough.

Pushes to `main` run the tests and deploy `dist/` to GitHub Pages through `.github/workflows/pages.yml`. All runtime URLs are relative, so the game works beneath the repository's Pages path.

## Research and attribution

`tools/` contains the asset converters, animation/audio decoding notes, and level-script findings. `dist/assets/animations-all.json` preserves all 218 decoded animation streams; the game loads the smaller selected set.

Original game artwork, audio, names and animation data retain their respective owners' rights. They are not covered by third-party code licenses. This repository does not contain the source disc image or PlayStation executable.

- [Three.js](https://github.com/mrdoob/three.js), MIT; license in `dist/vendor/THREE-LICENSE.txt`.
- [JayFoxRox/thps2-tools](https://github.com/JayFoxRox/thps2-tools), format and TRG research.
- [GreaseMonkey's PSX format notes](https://gist.github.com/iamgreaser/b54531e41d77b69d7d13391deb0ac6a5).
- [THPS2 demo decompilation](https://github.com/emoluvjd2/thps2-demo-decomp), interpretation of original animation and sound behavior.
- Animation codec attribution is preserved in `tools/THIRD-PARTY-ANIMATION-LICENSE.txt`.
