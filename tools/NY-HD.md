# New York HD extension,0.2.80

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
