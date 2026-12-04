# Skatestreet HD, 0.2.122

Nine built-in imagegen atlases restore the remaining130 Skatestreet texture
bindings. All139 current world/object source paths now resolve to HD artwork;
nine already shared earlier restored images. The stable99-sheet plan was not
reinitialized. Original geometry, object prototypes, triggers and source PNGs
are retained. This is material artwork coverage, not completed native gameplay
or rendered/GPU acceptance.

Each1024-square reference composed the original sixteen source cells in their
registered4x4 layout. Every selected1254-square generated PNG is copied into
dist/assets/hd unchanged. No generated output was cropped, resized or repainted.
The imagegen revision for sheet02 restores its black base band inside the
original blue cell. Final files, exact prompts, source/reference hashes and
revision inputs are in hd-skatestreet-322-prompts.json. Inferred material detail,
background art and ambiguous lettering are artistic reconstruction, not lost
original pixels recovered by the decompile.

The new bindings include47 original cutout masks and4 functional-colour paths.
Runtime alpha and functional colours remain source data. Generated albedo does
not replace a source mask, blend field or depth/distance shadow cutout. Two
existing Philadelphia full-frame concrete/foliage overrides still take priority
over their now-admitted shared source cells; their UV mapping remains intact.
One exact shared-source Warehouse path also gains a mapping. The registry audit
leaves477 planned paths/33 sheets across Bullring, Chopper Drop, Roswell, Skate
Heaven and Warehouse. See skatestreet-hd-coverage-322.json.

The nine aligned UASTC/KTX2 derivatives have11 mip levels at1256x1256. RGB PSNR
against aligned originals is41.95–53.48dB, above the unchanged40dB gate. Every
BC7 mip and full-resolution RGBA hash matches between the encoder and pinned
Three r170 decoder. See skatestreet-hd-gpu-decoder-322.json. Decoded sheets01
and08 were visually inspected too. This validates format/decoder output on
CPU, not a GPU driver upload or rendered appearance.

The actual game-loading test initializes all nine atlases in BC7 and ETC2,
with source masks kept as PNG and no albedo fallback. ETC2 uses half the BC7
mip bytes for these opaque albedos. Original mode retains source textures and
loads no Skatestreet HD atlas. The existing two-download/two-worker limit,
timeouts, ownership/disposal and PNG fallback remain unchanged.

The static visible-world audit in render-asset-budget-0.2.122.json records:

| Budget | Published121 | HD122 |
|---|---:|---:|
| Batches from147 source groups |145|68|
| Images including source masks |129|57|
| Estimated BC7-or-source-PNG mips, MiB |12.12|28.72|
| Compressed-or-source-PNG transfer, MiB |9.95|26.44|
| Estimated RGBA8 mips without compression, MiB |42.06|112.54|

This audit excludes skaters, dynamic prototypes, separate environment skies,
shadows, framebuffers and driver overhead. Added detail increases memory and
transfer cost even while batching cuts submissions and compression limits HD
storage. These are estimates, not GPU memory or FPS measurements.

The complete99-image distribution is175.86MiB KTX2 and198.83MiB BC7 mips,
versus794.29MiB RGBA8. Distribution totals are not simultaneous resident memory.
The nine new atlases account for16.76MiB transfer and18.08MiB BC7 mips.

Reproduce with the existing admission/compression and test tools:

```
python tools/build_hd_park_plan.py --register
node tools/build_gpu_textures.mjs
node --test tests/hd-additional-parks.test.mjs tests/gpu-assets.test.mjs tests/gpu-worker.test.mjs
node --test --test-name-pattern=Skatestreet tests/start-screen.test.mjs
```

The source imagegen PNGs remain the deliverables; compressed files are runtime
derivatives. Actual browser/GPU FPS, night/wide-camera visual acceptance and
physical controller play remain unverified because local browser access is
unavailable in this chat. Native actors, campaign, missing physics/SFX and the
other maps' HD work remain under the active goal.
