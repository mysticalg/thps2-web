# Compressed Marseille skies, 0.2.93

The atmosphere previously supplied already resolved URLs to the HD loader.
That bypassed raw-path GPU registrations and the shared texture cache. It now
uses the game's getTexture callback, so all three sky uniforms receive stable
cached textures and their loads finish before Start becomes ready. Standalone
ParkAtmosphere still defaults to the original TextureLoader path.

Three new UASTC KTX2 derivatives retain the original PNGs byte-for-byte.
1774x887 sources become block-aligned 1776x888 with eleven mip levels. Colour
PSNR against the aligned source ranges from 55.10 to 56.92 dB. Every BC7 mip
and full-resolution RGBA decode matches between the offline encoder and the
actual pinned Three r170 decoder; individual sky-*-decoder-293.json reports
record hashes. The existing 65 albedo GPU files are unchanged.

The three sky mip chains together estimate 23.99 MiB as RGBA8, 6.02 MiB with
BC7/ASTC and 3.01 MiB with ETC2 RGB/S3TC. Encoded transfer grows from 4,573,645
PNG bytes to 4,879,357 KTX2 bytes. These are memory/transfer estimates, not FPS.
No extra render pass, light or shadow is introduced; shader and sky geometry
are unchanged. Texture residency diagnostics now include these sky textures.

Tests exercise the actual asynchronous worker for all 68 registrations,
Marseille startup/cache ownership for BC7 and ETC2, character-change retention,
explicit PNG comparison mode and unsupported-device fallback. The owning Three
upload path is instrumented with GL stubs for 1776x888 mip dimensions; this is
not a real GPU-driver test. Browser access is unavailable in this chat, so live
GPU FPS, visual acceptance and device compatibility remain unverified.
