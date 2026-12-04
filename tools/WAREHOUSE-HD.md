# Warehouse HD, 0.2.123

Six built-in imagegen atlases restore the remaining86 Warehouse bindings.
All90 tracked world/object source paths now resolve to admitted artwork;
four already shared other restored textures. The99-sheet plan is unchanged.
Original world/object geometry, trigger data and source images remain intact.
This describes material coverage, not complete native gameplay or rendered
acceptance.

Original1024-square reference atlases preserve sixteen registered cells in a
4x4 layout. The selected1254-square generated PNGs are copied unchanged into
dist/assets/hd/warehouse-hd-01.png through warehouse-hd-06.png. Imagegen revised
sheet02's SK8 lettering and removed an extra partial third motif from sheet03's
two-motif crate face. Exact prompts, inputs, final paths and hashes are in
hd-warehouse-323-prompts.json. All references and selected outputs were visually
inspected. Fine surface detail and ambiguous glyphs are artistic reconstruction,
not lost original pixels recovered by the decompile. No final generated PNG was
resized, cropped or repainted outside imagegen.

New bindings retain26 source cutout masks and10 functional-colour paths. The
magenta-keyed field warehouse-7f6b8ff9.png is a transparent blend texture: both
its source colour and alpha remain active, rather than the generated illustration.
Original mode loads the original images and no Warehouse HD atlas. Existing
Philadelphia full-frame overrides and other shared materials are unchanged.

The six UASTC/KTX2 derivatives align normalized UVs at1256x1256 with11 mip
levels. RGB PSNR against aligned originals is41.87–46.56dB, above the unchanged
40dB gate. Every BC7 mip and full-resolution RGBA hash matches between the
encoder and pinned Three r170 decoder. See warehouse-hd-gpu-decoder-323.json.
Decoded sheets01 and04 were visually inspected too. These are CPU format/quality
checks, not GPU driver uploads, filtering or frame-time measurements.

Actual game-loading tests initialize all six in BC7 and ETC2 with no PNG
fallback and original masks still separate. A worker regression now tests every
admitted additional-park atlas in ETC2 RGB and S3TC/DXT1, including every DXT1
mip block's colour interpretation. At this release that covers72 atlases per
format. Separate Warehouse checks also pass all six in ASTC. No additional
worker, download queue, shader, render target, light or shadow pass is added.
The existing bounded loading, timeout, fallback and resource ownership remain.

The static visible-world audit in render-asset-budget-0.2.123.json records:

| Budget | Published122 | HD123 |
|---|---:|---:|
| Batches from134 source groups |134|67|
| Images including source masks |81|36|
| Estimated BC7-or-source-PNG mips, MiB |7.62|18.61|
| Compressed-or-source-PNG transfer, MiB |5.28|16.23|
| Estimated RGBA8 mips without compression, MiB |25.58|72.49|

The audit excludes skaters, dynamic prototypes, separate skies, shadows,
framebuffers and driver allocations. HD increases storage and transfer relative
to the original art. Batching lowers submissions and compression limits the HD
budget; these estimates do not establish actual GPU memory or FPS gains.

The complete105-image distribution is186.99MiB KTX2 transfer and210.88MiB BC7
mips versus842.43MiB RGBA8. Those totals are not concurrent resident memory.
The six new images account for11.13MiB transfer and12.05MiB BC7 mips.

Reproduce with the existing admission, compression and test tools:

```
python tools/build_hd_park_plan.py --register
node tools/build_gpu_textures.mjs
node --test tests/hd-additional-parks.test.mjs tests/gpu-assets.test.mjs tests/gpu-worker.test.mjs
node --test --test-name-pattern=Warehouse tests/start-screen.test.mjs
```

Four additional parks still have391 planned source paths across27 sheets:
Bullring, Chopper Drop, Roswell and Skate Heaven. Native actors, career,
physics/SFX/item/scoring work and browser/GPU/controller acceptance remain
unfinished under the active goal. Local browser access was unavailable at the
last check; no live FPS or rendered playtest is inferred from the CPU tests.
