# Marseille material and sky generation briefs

Generated with the built-in **imagegen** tool, using separate calls for each image. No CLI/API fallback or post-generation image editing was used. Final PNGs are copied into `dist/assets/hd/`; `manifest.json` records their dimensions and SHA-256 hashes. Requested sizes below are prompt specifications; the manifest records the actual output sizes.

The original texture was inspected and supplied as an edit reference for each material. Geometry, source UVs and baked vertex colours remain from the park. Eight material slots and 69 graffiti slots now have generated replacements. The graffiti uses three 5×5 atlases with per-material fragment sampling so the original repeated UVs still wrap within their own artwork. Each output atlas is 1254 square (roughly 250 pixels per section); these are not 4K individual wall textures. Signage, foliage and other unmapped textures retain their originals, with linear magnification in HD mode. The startup Original textures option bypasses these replacements.

| Output | Original reference | Generation brief |
| --- | --- | --- |
| concrete.png | marseille-517d83e8.png | HD seamless 1024-square albedo of smooth pale cool gray skateable concrete. Fine aggregate, pores and wheel scuffs. Preserve the source's average blue-gray colour and broad mottling. Orthographic, evenly lit, all edges seamless. No joints, large cracks, objects, text or shadows. |
| grass.png | marseille-df84dd24.png | HD 1024-square realistic top-down short sunworn Mediterranean lawn. Dense tiny muted dark olive blades with brown dry flecks. Preserve the source's average colour and broad variation density. Diffuse even light, all edges seamless. No neon/lush turf, objects or text. |
| wall.png | marseille-1f197343.png | HD 1024-square cream/beige weathered concrete/plaster. Thin dark gray cap at the top; pale upper wall with an irregular chipped lower paint edge around the middle/lower third and darker warm gray-beige below. Preserve source layout positions and relative heights. Fine pores, chips and stains; horizontally tileable. No new text, graffiti, seams, shadows or perspective. |
| bowl.png | marseille-c2e75c9b.png | HD 1024-square smooth skateable weathered warm desaturated khaki-beige/taupe concrete. Preserve broad source light/dark mottling and faded pale scuffed patches. Fine grain and wheel wear, diffuse even orthographic light, all edges seamless. No mud, rocks, bricks, big cracks, markings, joints, text or frame. |
| sky.png | New image | Photographic Mediterranean late-morning blue daylight, delicate cumulus/cirrus. Wide 2:1, ideally 2048×1024 upper-hemisphere 360-degree panorama. Pale horizon sky below, blue zenith above; seamless left/right. No ground, sea, buildings, trees, mountains, people, birds, text, watermark, sun disk, lens flare or storm. |
| overcast.png | New image | Wide 2:1 photographic 360-degree upper-hemisphere panorama of pure layered pale gray-white cloud sky. Subtle darker undersides, hazy bottom horizon and top zenith, seamless left/right. Quiet natural overcast. No ground objects, rain streaks, text, sun disk or dramatic storm. |
| night.png | New image | Wide 2:1 photographic 360-degree upper-hemisphere panorama. Dark navy zenith, faint blue-gray horizon, modest tiny stars mostly above and faint thin clouds. Restrained coastal urban sky exposure; seamless left/right. No moon, sun, ground, objects, lights, text, galaxy or flare. |

These are generated visual materials, not recovered HD originals or a complete replacement of every park texture. Their GPU appearance still needs a live browser playtest.


## Additional material briefs for 0.2.57

Six separate built-in imagegen calls used inspected original references. Outputs were copied unchanged; all six are 1254×1254, regardless of requested sizes. `hd-graffiti-layout.json` records source hashes and exact row/column slots (row zero at the top). The reference atlases arranged original art in those same 5×5 grids without margins or captions.

| Output | Reference and brief |
| --- | --- |
| graffiti-atlas-1.png through graffiti-atlas-3.png | Three registered 5×5 grids of 69 original wall-art sections. Restore normalized layout, paint shapes, colours, coping strips and relative chips. Remove pixel blocks; add fine worn plaster and spraypaint detail. Diffuse albedo, no perspective, lighting, grid captions or new art. Requested 4096-square; actual 1254-square. |
| ramp-panel.png | marseille-f6f83d3d.png. Warm worn plywood inside a narrow galvanized frame; preserve normalized framing, seam positions and proportions, add fine grain/scuffs. No perspective, directional light, shadows or text. Requested 2048-square. |
| plywood.png | marseille-f6f83d3d.png colour reference. Seamless warm medium brown skateable plywood, tight woodgrain and board scuffs. No metal frame, joints, lighting or text. Requested 2048-square. |
| coping-metal.png | marseille-a652ca92.png. Seamless restrained gray galvanized metal with a subtle worn lighter center strip, longitudinal brushing and scratches; no directional highlight, shadow, border or text. Requested 2048-square. |
