# Marseille material and sky generation briefs

Generated with the built-in **imagegen** tool, using separate calls for each image. No CLI/API fallback or post-generation image editing was used. Final PNGs are copied into `dist/assets/hd/`; `manifest.json` records their dimensions and SHA-256 hashes. Requested sizes below are prompt specifications; the manifest records the actual output sizes.

The original texture was inspected and supplied as an edit reference for each material. Geometry, UVs and baked vertex colours remain from the park. Five original texture slots use four generated materials; signage, coping, foliage and other textures retain their originals. The startup Original textures option bypasses these replacements.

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
