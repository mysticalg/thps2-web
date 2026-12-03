# GPU texture compression investigation,0.2.66

This is an offline format/quality experiment. The game still loads its original
PNG paths. No compressed renderer, GPU memory reduction or FPS improvement is
claimed in this release.

The original grass.png is1254-square. Direct UASTC encoding produced a valid
KTX2 container, but its dimensions violate the desktop WebGL BC restrictions.
Both [BPTC](https://registry.khronos.org/webgl/extensions/EXT_texture_compression_bptc/)
and [S3TC](https://registry.khronos.org/webgl/extensions/WEBGL_compressed_texture_s3tc/)
require the appropriate dimensions shifted by mip level to be multiples of4.
Uploading the original1254-square compressed texture would therefore be wrong.

The candidate derives a1256-square GPU image with bilinear sampling over the
same normalized UV domain, preserving the entire artwork layout. It does not
alter or replace the imagegen PNG. UASTC LDR4x4 encoding uses perceptual weights,
sRGB mip filtering/transfer metadata, Zstd supercompression and a complete mip
chain. Y is flipped during encoding to match the current PNG TextureLoader UV
orientation, since compressed uploads cannot use the same pixel-store flip.

The recorded aligned sample has11 mip levels,2,105,968 bytes of BC7 mip data
versus8,412,932 bytes as RGBA8. The KTX2 file is2,029,739 bytes, compared with the
original3,990,842-byte PNG. RGB PSNR against the aligned, flipped source is44.4dB.
That comparison includes compression loss; it does not independently prove the
resampling is visually acceptable on every atlas/window/text cell.

Every mip was transcoded through both the Basis Universal v2_50 encoder build's
decoder and the decoder distributed with [Three r170 KTX2Loader](https://github.com/mrdoob/three.js/blob/r170/examples/jsm/loaders/KTX2Loader.js).
All BC7 mip hashes and the full-resolution RGBA hash match. The encoding and
decoder JSON evidence files record source/output/tool hashes, dimensions,
byte counts, quality, Node version and CPU. These are CPU results. GPU upload,
filtering, colour/alpha/UV appearance, frame pacing and hardware-specific
format selection remain unverified.

## Reproduction

Use the official [Basis Universal v2_50](https://github.com/BinomialLLC/basis_universal/tree/v2_50)
webgl/encoder/build/basis_encoder.js and basis_encoder.wasm. Save the JS file as
basis_encoder.cjs beside its WASM file. The encoder is Apache2.0; keep its
repository LICENSE when redistributing it. The encoder/library is not added to
the game distribution by this experiment. Install pngjs7.0.0 into a separate
tools prefix (`npm install --save-exact --prefix PATH --no-audit --no-fund pngjs@7.0.0`).

For the comparison decoder, use Three r170 examples/jsm/libs/basis/
basis_transcoder.js and basis_transcoder.wasm, saving JS as basis_transcoder.cjs
beside its WASM. The evidence records exact hashes for these official files.

From this repository, the verified local invocation was:

```
node tools/probe_gpu_texture.cjs ../../work/basis-2.50/basis_encoder.cjs ../../work/gpu-texture-tools/node_modules/pngjs dist/assets/hd/grass.png ../../work/basis-2.50/grass-aligned-probe.ktx2
node tools/verify_gpu_texture.cjs ../../work/basis-2.50/basis_encoder.cjs ../../work/three-r170-basis/basis_transcoder.cjs ../../work/basis-2.50/grass-aligned-probe.ktx2 tools/gpu-texture-decoder-evidence-0.2.66.json
```

The first command writes its encoding report beside its KTX2 output. Its copy
in tools/gpu-texture-encoding-evidence-0.2.66.json preserves this run. Encoding
took about27 seconds on the recorded FX-8320 CPU; it is offline work, not a game
startup cost. No API keys are used.

## Runtime integration (0.2.67)

All 39 current HD park/skater albedos have derived KTX2 versions; source PNGs
remain unchanged. Two workers decode supported sRGB compressed formats.
Dimension/mip validation, a 15-second timeout and PNG fallback protect loading.
Original masks remain PNG; atlas insets update to the loaded texture width.
Pending disposal cannot resurrect textures. Use `compression=png` to compare.
Vendor sources, hashes and licenses are in gpu-vendor-sources.json.

Rebuild from the repository with:
```
node tools/build_gpu_textures.mjs ../../work/basis-2.50/basis_encoder.cjs ../../work/gpu-texture-tools/node_modules/pngjs
```

Pack transfer is 64.48 MiB; BC7 mips are 78.33 MiB versus 312.90 MiB RGBA8.
Minimum measured RGB PSNR is 41.60 dB. All 39 files pass the actual pinned
browser decoder in Node workers. ASTC, ETC2 and sRGB S3TC samples also pass.
A Three GL API trace checks sRGB uploads and disposal without a GPU driver.
Decoded graffiti and skater samples were inspected. Source/output hashes and
encoding details are in gpu-texture-pack-evidence.json.

## Remaining verification

Real browser driver uploads, appearance, frame times and memory during airs
and wide views still need verification before claiming measured FPS gains.

## Asset pack extension (0.2.69)

School II sheets05–08 add four KTX2 variants. The registry/evidence now include
43 albedos:72.29MiB KTX2 transfer,86.36MiB BC7 mips versus345.00MiB RGBA8.
The4 new files retain43.31–45.00dB RGB PSNR; source PNGs remain unchanged.
The earlier39-image figures describe release0.2.67. Runtime limits, fallback,
source-mask ownership and the remaining real GPU verification apply unchanged.

## Asset pack extension (0.2.73)

School II sheets09–14 add six aligned KTX2 variants:49 albedos total,83.46MiB
KTX2 transfer,98.41MiB BC7 mips versus393.14MiB RGBA8. New-file RGB PSNR is
42.70–49.21dB. Generated PNGs are unchanged; source masks remain PNGs.
The earlier pack totals describe their respective releases. The bounded two
worker/two download runtime, fallback and ownership rules still apply. The
remaining real GPU verification above remains open. See PERFORMANCE.md for
the static School II budget and its increase from broader HD coverage.

## Asset pack extension (0.2.80)

Four New York sheets raise the pack to53 albedos. KTX2 transfer91.12MiB,
BC7 mips106.45MiB versus425.23MiB RGBA8. New files retain43.18–46.27dB PSNR;
all four pass dual-decoder comparisons. PNG originals are unchanged. See
NY-HD.md for the increased per-map memory budget, batching and limits.
