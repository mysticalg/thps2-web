# Philadelphia HD extension,0.2.91

Four built-in imagegen sheets restore67 additional source texture paths,
covering large concrete/paving surfaces, brick, grass, vents, facade panels
and original sky fragments.69 of196 tracked Philadelphia level/object
paths now resolve to HD, including two existing mappings. This is partial
coverage: eight Philadelphia-owned sheets and cross-map aliases remain.
The all-additional-park plan now admits38 of99 sheets /652 mappings;897
paths /61 sheets remain ungenerated. The broader goal is unfinished.

The original four4x4 UV layouts are retained,12 original source-alpha masks
and four blend-only source-colour maps remain active. Original graphics stay
selectable. Generated fine detail is a restoration, not recovery of missing
original pixels. The images are1254-square and copied unchanged from the
built-in output folder; no generated PNG was resized, cropped or painted by
code. Source/reference sheets alone are composed/resized.02 and04 use opaque
RGB reference copies to avoid imagegen mistaking solid materials for empty
background.01 and03 contain generated alpha, which the existing atlas shader
ignores in favour of original masks (or opaque alpha), as intended for all
restored diffuse textures. Source shadow masks remain original as well.

Visual review rejected initial cell-layout errors and transparency artifacts.
The selected02 keeps grass reaching its original top/left cell boundaries;
03 restores its solid blue swatch;04 removes invented rectangle/band marks
from the triangle cell. These are atlas inspections, not a rendered game
playtest. Final prompts, original filenames, source references, saved workspace
paths and SHA256s are in hd-philadelphia-291-prompts.json. All four final PNGs
are in dist/assets/hd/philadelphia-hd-01.png through-hd-04.png.

GPU/storage:
Derived1256-square UASTC/Zstd KTX2s have11 mips. RGB PSNR against the aligned
source ranges44.23-47.92dB. Every BC7 mip and full-resolution RGBA hash matches
between the encoder and pinned Three r170 decoder for all four files;
philadelphia-hd-gpu-decoder-291.json records those comparisons. The real async
worker tests all65 albedos; the game initialization test loads all four new
Philadelphia sheets with no PNG fallback while source masks/functional colour
maps remain original PNGs. DOM/WebGL/audio are stubbed at their boundaries.

Static world batching changes217 to169 groups with no source geometry edits.
World BC7-or-original-PNG mip estimates rise6.78 to13.93MiB; uncompressed HD
RGBA8 would be49.85MiB. World GPU-or-PNG transfer rises4.40 to11.63MiB. Added
sheet names and all-map budgets are in render-asset-budget-0.2.91.json, from
audit_park_render_assets.mjs. These estimates exclude skaters, dynamic object
prototypes, separate sky resources, shadows, framebuffers and driver memory;
source-world sky fragments may still be counted. Groups are candidate world
batches, not measured GPU calls. No new shader, light or shadow pass.

The full65-image HD distribution is113.38MiB KTX2 transfer and130.55MiB BC7
mips versus521.51MiB RGBA8. This is the complete distribution, not concurrent
resident memory. Existing two-download/two-worker limits, timeout, ownership/
disposal and fallback remain. More detail still adds memory/transfer cost.
Browser access is unavailable in this chat; real GPU FPS, uploads/filtering,
night/wide-camera appearance and physical controller feel remain unverified.
Native physics, SFX, actors, gameplay/career and remaining HD work continue.

## 0.2.101 Remaining Philadelphia world/object artwork

Twelve planned Philadelphia sheets are now admitted, including sheets05-12.
Two additional full-frame restores cover the concrete and foliage paths owned
by unadmitted Skatestreet sheets in the stable shared plan. All196 current
Philadelphia level/object source paths resolve to admitted artwork; functional
source colours and source colour/shadow masks remain original. This describes
texture coverage, not completed native gameplay or rendered visual acceptance.

Original generated PNGs are copied unchanged; the eight new4x4 atlases and two
full-frame sources are in dist/assets/hd. Prompts and SHA256s are recorded in
hd-philadelphia-301-prompts.json, hd-philadelphia-301-final-prompts.json and
hd-philadelphia-301-shared-prompts.json. The exact earlier sheet05 prompt was
not saved; that gap is disclosed rather than reconstructed as an original.
Its reference, source output filename, selected unchanged PNG and hash remain.

No planner reinitialization or original geometry edits. Generated foliage
alpha remains in its PNG; the runtime region uses the original source mask.
The original opaque-source pixels overlapping generated transparent pixels
have dark olive RGB, not black/transparent background colour.

The static audit estimates169 to96 world batches,13.93 to32.72MiB of BC7-or-
source-PNG mips, and11.63 to29.94MiB transferred; uncompressed HD would be
128.51MiB of RGBA8 mips. These exclude characters, dynamic prototypes, separate
skies, shadows, framebuffers, and driver overhead. They are not GPU FPS or
concurrent distribution-wide memory measurements.

Compression quality: the foliage RGBA derivative scored39.18dB RGB at default
effort and39.43dB at maximum effort, below the unchanged40dB gate. Because
its region shader uses the original source mask, the chosen derivative omits
only generated albedo alpha. It scores41.12dB; the transparent PNG is untouched.
foliage-gpu-quality-0.2.101.json and build_gpu_textures.mjs record the policy,
quality, hashes and reproducible scoped encoder arguments. Direct textures
cannot use this omission. The fixed79-file registry and actual Philadelphia
14-image initialization pass targeted worker/asset tests with no PNG fallback.
Every new mip is also compared with the pinned decoder in
philadelphia-hd-gpu-decoder-301.json. These are CPU/stub-boundary checks.
