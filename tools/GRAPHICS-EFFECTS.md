# Optional graphics effects (0.2.117)

Graphics effects opens from the start or pause screen. Camera motion blur,
light bloom and outdoor lens flare (Off/Subtle/Strong), colour (Original/Natural/Warm film) and a
subtle vignette are independently selectable. Saved settings apply across parks.
Defaults keep the existing direct scene render; all effects can be disabled
with one button. Effects are independent of render quality and shadow settings.

The enabled pipeline renders the park once to a linear colour/depth target,
then combines effects in a single output pass with explicit sRGB conversion.
The packed depth/stencil attachment preserves the skater shadow overlap mask.
The HUD is DOM content and stays sharp. Camera motion blur reconstructs
world position from depth and compares the previous camera matrix. Six samples
are capped at14 pixels, with depth rejection to reduce silhouette bleeding.
This is camera blur, not per-object skinned-mesh velocity blur. It uses only
the current image, with no accumulating frame trails. Pause, resume, long
frames, resize, respawn, view changes and camera cuts reset blur history.

Bloom adds two separable quarter-resolution passes. Neither pass redraws
the park, skaters or shadow maps. Targets and materials are reused and disposed
when all effects are switched off. Up to two MSAA samples preserve edge
smoothing in the offscreen scene target. HDR half-float colour is used when
EXT_color_buffer_float is available; other devices use byte targets. Enabled
effects cost additional buffers, texture reads and fullscreen passes; they
are not a free FPS improvement. Render statistics include every pass.

Automated checks cover settings persistence, overlay/pause interaction,
render-target lifecycle and reuse, pass count, camera-cut blur suppression,
byte fallback and recovery of the caller's render target after an exception.
Native offscreen OpenGL on a Radeon RX580 compiled and linked all three shader
kernels and rendered synthetic inputs. Static blur matched the unblurred
image, moving blur changed it, and colour/bloom outputs stayed finite.
Visible/blocked lens flare also rendered as expected on synthetic inputs.
That check uses GLSL330 adaptations of the shader kernels; it is not a full
WebGL game render, browser screenshot, physical controller test or FPS claim.
Outdoor maps add a small procedural sun disc with a bright core and atmospheric
halo. Its diameter is approximately0.55degrees. Marseille uses its existing
solar direction, daylight, warmth and cloud values; other outdoor parks use a
fixed daytime direction matching the existing default skater shadows. Indoor
maps omit it. The disc writes no depth but tests scene depth, and Marseille
night/full cloud suppresses it. No new sun texture download is required.

Optional lens flare combines a restrained glow/streak and two faint lens ghosts
in the same output pass. CPU scenery checks run at most12Hz, fade smoothly and
are backed by current-frame depth masking so an occluded sun cannot flare
through a wall. Flare alone adds no pass to indoor maps. This is an artistic
camera effect, not a physical lens simulation.

Browser access was unavailable in this chat. Final browser appearance and
GPU frame times remain to be verified.
