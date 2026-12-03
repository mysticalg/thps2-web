# Occasional black frames, 0.2.112

The player reported intermittent whole-view black flickers while moving,
possibly around lighting changes. The owning render loop had a concrete
presentation-order bug: after `renderer.render(scene,camera)`, FrameBudget
could lower or raise automatic resolution and call `setPixelRatio` and
`setSize`. In the vendored Three renderer, `setPixelRatio` itself calls
`setSize`, and `setSize` assigns canvas.width/height. Those assignments clear
the drawing buffer. The callback then returned without redrawing that frame.

The GPU cost of a lamp/shadow area or a wider view can affect the automatic
quality decision. That is a plausible trigger, not proof that this explains
every flicker the player saw.

## Correction

RenderSurface commits current viewport dimensions and the requested ratio
immediately before drawing. It uses the renderer's combined
setDrawingBufferSize operation, caches dimensions/ratio and skips identical
requests. FrameBudget still observes completed frames and retains its scale,
quality thresholds and cooldowns; a changed ratio applies on the next draw.
Graphics settings and viewport events no longer clear the presented canvas.
The camera projection updates on viewport changes, with nonzero dimensions
when minimized. No new image, material, geometry, light or rendering pass.

## Evidence

The regression runs actual game.js with original assets, physics, animation,
lighting and FrameBudget, using a renderer boundary that models buffer
clearing on sizing and completed drawing on render. On 0.2.111 it reproduced
two cleared buffers at callback return over 400 frames at 32 ms intervals in
Original graphics. After the correction the same 400-frame run has zero,
and the HD 400-frame run also has zero. These are render-order checks, not
actual GPU captures or device FPS measurements.

The player subsequently confirmed both control modes and every map can be
affected, consistent with the shared render path. An additional 720-mode
regression runs 130 moving frames on each of the twelve original parks,
including a real automatic resolution change. All keep finite camera
positions/normalized orientations and redraw before callback return. This
also uses the renderer boundary, not GPU capture.

A second actual-game test checks quality changes, shadows/FPS UI, repeated
viewport events, coalescing, unchanged-size reuse, minimization and restoration.
Night-light tests traverse all twelve lamp areas and a distant position,
exercising multiple nearest-light sets. Ambient illumination remains nonzero,
sky/fog state stays stable and material colours remain finite/nonzero. These
checks did not reproduce a separate whole-view lighting blackout. They do not
prove that shadow/GPU/driver problems never occur.

Reproduce:

```
node --test --test-name-pattern="adaptive resolution never clears|graphics controls and repeated viewport|rendering and shadow controls|720 mode across all twelve parks keeps" tests/start-screen.test.mjs
node --test tests/render-quality.test.mjs tests/park-lamps.test.mjs tests/park-shadows.test.mjs tests/marseille-weather.test.mjs
```

The live in-app tab was identified, but CUA acquisition returned Local browser
access is unavailable for this chat. No browser/GPU screenshot or physical
controller acceptance is claimed. Continued flicker after this update needs
further live investigation; this release is a verified correction of the
specific presentation bug rather than a guarantee about every possible cause.

Three newly generated Venice sheets and their prompts remain private under
work/hd-venice in the parent workspace. They are not registered or loaded by
this release. Source research of Venice's missing actor goal is preserved
separately; broader decompile/HD/gameplay work remains active.
