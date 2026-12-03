# Unused-alpha target selection,0.2.92

Nineteen HD atlases contain encoded alpha that the game's region shaders do
not sample: five Marseille park sheets, twelve skater sheets and two current
Philadelphia sheets. Region materials use source cutout alpha or1.0, including
batched materials. Original source masks also drive depth/distance shadows.
Seven direct HD mappings retain their own alpha and are excluded from this
policy. The58 region-only atlas paths are the eligible set.

The loader now passes a per-task ignoreAlpha option only for those albedos.
A small local KTX2Loader patch requests an opaque target for UASTC LDR inputs
with straight alpha. Premultiplied inputs and other encodings retain source
semantics. File data, DFD metadata and source PNGs are unchanged. The KTX/Data
Format specification uses its UASTC channel field to describe encoded alpha
modes, so we retain the truthful file descriptor and choose the application's
transcode target instead:
[Khronos Data Format specification, UASTC](https://registry.khronos.org/DataFormat/specs/1.4/dataformat.1.4.html)

ETC2 devices now use RGB8-byte blocks instead of RGBA16-byte blocks. sRGB
S3TC devices use DXT1 instead of DXT5. BC7 and ASTC targets remain identical.
This helps devices selecting ETC2 or S3TC; an ASTC-capable phone may continue
to choose ASTC. No claim that every phone/GPU gains memory or FPS.

Evidence, opaque-albedo-cpu-0.2.92.json:
- All65 original imagegen PNGs AND all65 KTX2 files hash-identical to.91.
No re-encoding, new pixel loss or added download bytes. The original WASM and
decoder JS are also unchanged.
- Actual.91 KTX2Loader versus current fork, same pinned WASM, under the Node
worker/filesystem bridge,19 affected images x four formats x both versions.
Every mip buffer size is checked. BC7/ASTC complete output hashes match;
ETC2/S3TC colour blocks match exactly after omitting their prior alpha blocks.
The DXT1 checks also reject any used palette index that would reinterpret
the prior DXT5 RGB colours under the three-colour DXT1 mode.
Thus colour-block data, UVs, mip levels and gamma metadata remain unchanged.
- ETC2/S3TC buffers for these19 images halve. Across the full65-image
DISTRIBUTION, estimated mip storage falls84.35 to65.27MiB, a19.08MiB reduction.
This is not simultaneous scene residency. BC7 remains130.55MiB across the
full distribution. KTX2 transfer stays113.38MiB. Actual map/character content,
source masks, sky, other passes and driver overhead affect total residency.
- The test suite runs the real async worker for all65 BC7 images and all19
optimized images in ETC2/S3TC. Marseille initialization confirms RGB buffers,
original colour/shadow masks and no fallback, with WebGL/DOM/audio stubbed.
- Shared input buffers can be parsed concurrently under source and RGB policies
without detachment; cached results are separated by device flags and policy.
A direct texture sharing the same compressed file retains its meaningful
alpha. Source input is copied before transfer to allow that safe reuse.
This adds a transient encoded-buffer copy per active task (the existing two
job/two-worker limits remain), not a new persistent render target or pass.
CPU worker-load timings include initialization and IO and are recorded only;
they are not steady frame time, peak GPU memory or FPS measurements.

The vendor change is recorded against local.91 baseline commit
bde3182a3acceb7ce7b8b0c8496a4496f1d38324 in gpu-loader-opaque-292.patch.
gpu-vendor-sources.json records baseline/current/patch hashes and original
source attribution; license notices are preserved. The application loader,
policy and vendor patch are deployed together with versioned module imports.
The dynamic vendor import carries its own opaque-albedo-1 cache version so
existing browser caches cannot silently keep the old loader API.
No second loader pool, global forced-alpha override or modified WASM.

Browser access is unavailable in this chat. Real GPU upload/filtering,
rendered appearance, wide-camera/air FPS and physical-device/controller
acceptance remain unverified. The rest of the broad goal, including897
remaining additional-park HD paths /61 sheets and native/gameplay/SFX/
career/environment work, remains open.
