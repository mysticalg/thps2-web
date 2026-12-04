# Remaining four parks HD, 0.2.124

Twenty-seven built-in imagegen atlases complete the existing 99-sheet park
plan. Bullring has 110 tracked world/object texture paths, Chopper Drop 69,
Roswell 137 and Skate Heaven 102. All resolve to admitted HD artwork when HD
is enabled. Across this plan, 1,530 region paths and 19 exact-image shared
bindings are registered. This is material coverage, not complete native game
parity or rendered acceptance.

Each original 1024-square reference was inspected before its imagegen edit.
The 27 selected 1254-square PNGs are copied unchanged to dist/assets/hd/:
bullring-hd-01 through 06, chopper-drop-hd-01 through 05, roswell-hd-01
through 09 and skate-heaven-hd-01 through 07. Exact prompts, source/reference
paths, output paths and hashes are in hd-remaining-parks-324-prompts.json.
Roswell07's invented warning prose was replaced through imagegen with the
source's compact glyph pattern. All final outputs were inspected. Fine material
detail and ambiguous lettering are artistic reconstructions, not missing original
pixels recovered by decompilation. No generated final PNG was cropped,
resized or repainted outside imagegen.

Original source masks and functional colours remain active. The new sheets'
391 region rows include 116 cutout masks and 52 blend-only colour fields:

| Park | Sheets | Region rows | Source masks | Functional colour |
|---|---:|---:|---:|---:|
| Bullring | 6 | 89 | 13 | 8 |
| Chopper Drop | 5 | 68 | 29 | 23 |
| Roswell | 9 | 132 | 56 | 10 |
| Skate Heaven | 7 | 102 | 18 | 11 |

Original mode bypasses the park HD atlases. Source images, map geometry,
objects, triggers, native rails and Marseille's curved geometry are unchanged.
All previous 105 compressed entries and 104 HD manifest entries remain
identical, including the Philadelphia full-frame and source-mask overrides.

The UASTC/KTX2 derivatives align normalized UVs to 1256x1256 and include all
11 mip levels. RGB PSNR against the aligned originals is 40.002–58.823 dB,
above the unchanged 40 dB gate. Every BC7 mip and full-resolution RGBA hash
matches between the encoder and pinned Three r170 decoder; see
remaining-parks-hd-gpu-decoder-324.json. Decoded Bullring05, Chopper Drop02,
Roswell07 and Skate Heaven06 were visually inspected. These are CPU
format/quality checks, not a GPU driver or rendered-game acceptance test.

Actual app boot tests load all 27 through the real asynchronous decoder
worker in BC7 and ETC2 with no PNG fallback, retain original source masks,
and enter a run. Original selection is checked for each park too. The existing
worker regression now exercises all 99 additional-park atlases in compact
ETC2 RGB and S3TC/DXT1, checking every DXT1 mip block's RGB interpretation.
No new render pass, light, shader, worker pool or texture queue is added.

The static visible-world audit (render-asset-budget-0.2.124.json) records:

| Park | World batches before → after | Images before → after | Estimated compressed/source-PNG mips, MiB | Equivalent uncompressed HD mips, MiB | Transfer before → after, MiB |
|---|---:|---:|---:|---:|---:|
| Bullring | 76 → 32 | 62 → 25 | 5.09 → 16.32 | 64.22 | 3.98 → 14.88 |
| Chopper Drop | 68 → 49 | 49 → 34 | 4.78 → 14.34 | 56.25 | 3.31 → 11.85 |
| Roswell | 164 → 93 | 134 → 71 | 9.94 → 26.76 | 104.59 | 6.71 → 23.10 |
| Skate Heaven | 123 → 43 | 98 → 24 | 2.44 → 14.42 | 56.33 | 0.36 → 13.00 |

These figures exclude skaters, dynamic object prototypes, separate skies,
shadows, framebuffers and driver overhead. HD increases resource cost relative
to original art. Batching reduces submissions and compression limits that cost;
neither establishes FPS improvement. The 27 new derivatives total 49.20 MiB
transfer and 54.23 MiB BC7 mips. The full 132-image distribution totals 236.20
MiB transfer and 265.11 MiB BC7 mips versus 1059.05 MiB RGBA8. Distribution
totals are not concurrent resident memory.

Reproduce with the existing admission and compression tools, the asset/worker
tests, and the four park loading tests in start-screen.test.mjs. Local browser
access was unavailable at the last check, so real GPU FPS and physical
controller behavior remain unverified. Native physics, SFX, actors, career,
items, scoring and environment parity remain open under the active goal.
