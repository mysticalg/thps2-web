# Venice Beach HD, 0.2.116

All171 tracked Venice level/object source texture paths now resolve to
admitted artwork. Eleven built-in imagegen edits restore162 paths; nine
existing mappings complete the set.37 original source masks and23 functional
blend-colour paths retain their native data. Registry coverage therefore
does not mean every original data texture is replaced visually.

Each inspected1254-square output is copied unchanged into
dist/assets/hd/venice-beach-hd-01.png through-hd-11.png. Reference cells retain
their4x4 positions and crops; sheet11 has only two used cells. Generated fine
detail is an inferred restoration, not recovered lost pixels. The complete
prompt set, source output filenames, reference hashes, workspace paths and
output hashes are in hd-venice-316-prompts.json. Earlier01–03 calls did not
record their transparent_background argument; that field is explicitly null.
Source/reference sheets alone are composed/resized by code.

Derived UASTC/Zstd KTX2s align to1256-square with11 mips. Dense graffiti04
scored39.79dB at default effort, below the existing40dB RGB quality gate.
Effort3 passes at40.41dB. A much slower effort4 experiment was intentionally
cancelled after the passing effort3 candidate finished; no threshold was
relaxed. The chosen scoped pack flag is reproducible in build_gpu_textures.mjs.
All new source images remain byte-for-byte unchanged.

venice-hd-gpu-decoder-316.json compares every BC7 mip and full-resolution RGBA
hash between the encoder and pinned Three r170 decoder for all eleven files.
The real async worker also loads the full90-image distribution. Game tests
load all eleven Venice atlases without PNG fallback in BC7 and ETC2, preserve
source masks/colours, complete initialization and keep Original selectable.

The static world audit reduces candidate material groups176 to61. Estimated
world BC7-or-source-PNG mips rise12.73 to30.51MiB; the same HD world as RGBA8
would be120.32MiB. These estimates exclude characters, dynamic prototypes,
separate skies, shadows, framebuffers and driver memory. Groups are candidate
world batches, not measured GPU calls. Downloads still cost more than the
previous low-resolution artwork. Existing queue/worker limits, mipmaps,
ownership/disposal and PNG fallback remain; no shader/light/pass is added.
See render-asset-budget-0.2.116.json for exact resource/transfer values.

Atlas inspection and CPU/worker tests do not establish actual GPU FPS or
night/wide-shot visual acceptance. Browser access has been unavailable in
this chat. Native actors, missing gameplay/SFX/career behavior and remaining
park HD work are still open. The all-additional-park plan now admits57 of99
sheets and939 paths (including exact prior-image reuse);42 sheets/610 planned
paths remain outside that registry. Other manual mappings are separate.
