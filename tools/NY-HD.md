# New York HD coverage,0.2.86

The last four built-in imagegen sheets09–12 add54 NY paths:50 world and four
object paths. All186 tracked New York level/object paths now resolve across
twelve registered sheets. Thirty-eight new source-alpha masks and six
blend-only colour mappings remain original data. Generated detail is a
restoration; it does not recover information absent from the low-res source.
Original graphics stay selectable. Other parks still have964 paths /65
sheets awaiting artwork; New York coverage does not mean the broad goal is
complete. The additional-park plan now has585 registrations /34 sheets.

All four generated PNGs were inspected against their references and copied
unchanged. A discarded11 attempt invented plaque wording; the admitted retry
uses indistinct relief marks instead. Prompts, selected original output names,
workspace paths and SHA256s are in hd-ny-286-prompts.json. The final sheet has
only six occupied cells; its unused cells remain gray and are never mapped.

Derived1256-square UASTC KTX2s have11 mips and40.78–50.25dB RGB PSNR against
the aligned source. Every BC7 mip and the full-resolution RGBA hashes agree
between the encoder and shipped Three r170 decoder for all four files
(ny-hd-gpu-decoder-286.json). The real async loader tests all61 compressed
albedos; the game initialization test loads all twelve NY sheets, with no
PNG fallback and source masks/colour maps preserved.
All414 automated tests pass.

Current subway/hydrant visibility cohorts give159→150 world batches,
initially visible147→138 and hydrants-open156→147, with all8508 source
triangles unchanged. The unpartitioned all-park audit gives149→139 groups.
The new mappings add no shader, lighting or shadow pass. Static NY world
texture estimates rise21.34→29.25MiB BC7-or-original-PNG mips; RGBA8 would be
113.07MiB. GPU-or-PNG transfer rises18.83→25.99MiB. These exclude skaters,
dynamic object prototypes, separate sky resources, shadows, framebuffers
and driver overhead. Source-world sky cells may remain included. Reproduce
with audit_ny_hd_286.mjs and audit_park_render_assets.mjs, recorded in
ny-hd-batching-286.json and render-asset-budget-0.2.86.json.

The complete61-image HD albedo distribution is106.02MiB KTX2 transfer and
122.51MiB BC7 mips versus489.42MiB RGBA8. This is the distribution total,
not a claim that every park/skater texture is simultaneously resident.
Existing two-download/two-worker limits, source ownership/disposal, timeout
and PNG fallback remain. Texture detail still costs memory; batching and
compression are not FPS proof. Local browser access was unavailable in the
previous verified inventory check, so GPU uploads/filtering/appearance,
air/wide-view frame times and physical-controller acceptance remain unverified.
Native physics, SFX, actors/career and the remaining HD work continue under
PORT-PROGRESS.md.

## Previous extension,0.2.85

Four more built-in imagegen edits, sheets05–08, add68 registered paths:
64 NY world paths, one NY object alias and three Skatestreet aliases. Thirty
source-alpha masks and one functional-colour mapping remain original data.
The PNGs are1254-square and copied unchanged. Selected original output names,
prompts, workspace paths and SHA256s are in hd-ny-285-prompts.json. A discarded
06 attempt moved a diagonal trim into the wrong cell; the admitted retry
keeps it in its original cell. Diffuse artwork was inspected against the
reference sheets; fine generated detail is a restoration, not original art.

New York now resolves132 of186 tracked level/object texture paths to HD.
Four NY sheets remain. The all-additional-park plan has531 registrations,
with1018 paths /69 sheets still awaiting artwork. Original remains selectable.

Derived1256-square UASTC KTX2s retain11 mips and40.34–45.42dB RGB PSNR against
the aligned source. Every BC7 mip and full-resolution RGBA hash matches the
encoder and shipped Three r170 decoder for all four files, recorded in
ny-hd-gpu-decoder-285.json. Tests load all eight NY sheets through the pinned
worker path without PNG fallback; original masks and colour data stay PNG.
All414 automated tests pass.

Current subway/hydrant cohorts give193→159 candidate world batches,
initially visible181→147 and hydrants-open190→156. All8508 source triangles
remain. The unpartitioned all-park budget gives183→149 NY batches.
No shader, lighting or shadow pass is added. Static NY world texture
estimates rise13.62→21.34MiB for BC7-or-original-PNG mips; RGBA8 would be
81.21MiB. GPU-or-PNG transfer rises11.15→18.83MiB. These exclude dynamic
object prototypes, skaters, separate sky resources, shadows, framebuffers
and driver overhead; source-world sky cells may remain included.
Reproduce with audit_ny_hd_285.mjs and audit_park_render_assets.mjs; see
ny-hd-batching-285.json and render-asset-budget-0.2.85.json.

The complete57-image HD albedo pack is98.85MiB KTX2 transfer /114.48MiB BC7
mips, versus457.32MiB RGBA8 mips. The two-download/two-worker limits, timeout,
PNG fallback and disposal ownership remain. More artwork costs memory;
compressed residency and fewer batches do not establish actual FPS. Browser
inventory was checked again and reported local browser access unavailable
for this chat. Live GPU upload/filtering/appearance, air/wide-view frame times
and physical-controller acceptance remain unverified. Other gameplay and
remaining HD work continues under PORT-PROGRESS.md.

## Previous extension,0.2.80

Four built-in imagegen edits retain the registered4×4 source layout. The
1254×1254 generated PNGs were inspected and copied unchanged; prompts, original
output names, saved paths and SHA256 hashes are in hd-ny-280-prompts.json.
They add67 registered mappings (64 world paths,3 object aliases), including
18 source-alpha masks and5 functional colour mappings. Functional colours
remain original, so67 does not mean67 newly painted albedos. Original graphics
remain selectable. Eight NY sheets remain; the additional-park plan still has
1086 paths across73 sheets awaiting artwork.

Derived1256×1256 UASTC KTX2 files retain11 mips and43.18–46.27dB RGB PSNR.
All four match every BC7 mip and full-resolution RGBA hashes between the
encoder and shipped Three r170 decoder (ny-hd-gpu-decoder-280.json). The game
initialization test loads all four through the real CPU worker, with original
masks and no PNG fallback. No new runtime shader, lighting or shadow pass.

With current subway/hydrant visibility cohorts, candidate world batches fall
242→193; initially visible230→181; hydrants-open239→190. Source8508 triangles
are unchanged (ny-hd-batching-280.json; audit_ny_hd_280.mjs reproduces).
The separate all-park budget reports unpartitioned groups232→183.

Static NY world texture estimates rise6.42→13.62MiB for BC7-or-original-PNG
mips; updated RGBA8 mips would be49.55MiB. GPU-or-PNG transfer rises3.62→11.15MiB.
These exclude dynamic object prototypes, skaters, separate sky resources,
shadows, framebuffers and driver overhead. Source-world sky cells can be
included. See render-asset-budget-0.2.80.json. More detail costs memory even
with compression; batching and compressed residency are not FPS proof.

The full53-image pack totals91.12MiB KTX2 transfer,106.45MiB BC7 mips versus
425.23MiB RGBA8. Existing two-download/two-worker limits, timeout, disposal
ownership and PNG fallback remain. Actual browser GPU uploads, appearance,
frame times during airs/wide views and physical controls remain unverified:
local browser access is unavailable in this chat. Native physics, SFX,
actors, campaign and remaining HD work continue under PORT-PROGRESS.md.
