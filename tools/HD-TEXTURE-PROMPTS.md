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


## Remaining Marseille and skater sheets (0.2.58)

Seventeen additional square PNGs were generated with the **built-in imagegen tool**,
one call per output: `park-1.png` through `park-5.png`, and `skater-hawk.png`,
`skater-burnquist.png`, `skater-campbell.png`, `skater-glifberg.png`,
`skater-koston.png`, `skater-lasek.png`, `skater-mullen.png`, `skater-muska.png`,
`skater-reynolds.png`, `skater-rowley.png`, `skater-steamer.png`, `skater-thomas.png`.
All were copied unchanged into `dist/assets/hd/`. Each is 1254×1254; each 4×4
cell provides approximately 313×313 pixels. The manifest records exact bytes,
dimensions and SHA-256 for every admitted output.

`hd-skater-park-layout.json` registers all 204 source paths to exact atlas cells:
76 remaining park textures and 128 skater texture paths. The reference images
were inspected before imagegen edits. `build_hd_reference_atlases.py --output DIR`
rebuilds the exact 1024-square inputs: sixteen equal 256-square cells, originals
resized with nearest sampling solely to provide registered generation references.
No resizing, retouching or image processing was applied to final generated PNGs.
Original masks still supply colour-pass and shadow-pass transparency; functional
baked-shadow colours and lamp emission also retain their source data. The
renderer's shader, rather than image editing, selects each restored UV region.

Generation brief applied separately to each registered park sheet:

> Edit the attached texture reference into one square high-detail game albedo
> atlas. Preserve exactly four columns by four rows, all sixteen equal cells,
> each element's normalized placement, crop, orientation, proportions and base
> colours. Restore stone, concrete, wood, metal, fences, flags, speakers,
> foliage, spectators and sign artwork. Fine surface grain, wear and crisp edges;
> preserve lettering fragments, empty areas, French flag stripes and source
> silhouettes. Preserve transparency. No margins, gutters, captions, grid
> borders, perspective, scene lighting or shadows. Highest available resolution,
> ideally 4096-square; never merge cells or change spacing.

Generation brief applied separately to each skater sheet:

> Restore this technical four-column by four-row UV texture sheet for the same
> fully clothed adult skateboarding character. Retain exact cells, crops,
> distorted UV islands, proportions, face identity, hairstyle, skin tone,
> clothing colours and graphics. Sharpen fabric weave, stitching, hair, face,
> leather, rubber, skateboard and hardware detail without moving features or
> changing clothing coverage. Remain flattened material data, not a rendered
> person or body photograph. Preserve transparency and blank lower cells.
> No new anatomy, nudity, captions, borders, perspective or directional light.
> One square diffuse albedo PNG at highest available resolution.

Glifberg, Lasek and Muska required a second generation pass after the service
rejected their first outputs. The second brief clarified the same technical,
fully clothed UV-sheet intent and prohibited generating a body or new anatomy.
Only the successful replacement outputs are included. Restored faces/materials
are generated interpretations of supplied artwork, not new scans or recovered
original high-resolution assets. Existing character geometry remains low-poly.

## Additional parks,0.2.61

Two unchanged1254×1254 outputs from the built-in **imagegen** tool are admitted
as `dist/assets/hd/hangar-hd-01.png` and `hangar-hd-02.png`. Each4×4 cell is
approximately313 pixels. `build_hd_park_plan.py` preserves original-file and
canonical RGBA hashes, pixel-exact aliases, normalized UV cell registration,
and alpha/functional blend metadata. Nineteen byte-identical source images in
other parks reuse existing restorations; unrelated texture identifiers do not.
The remaining97 planned sheets are not generated or advertised as complete.

Sheet01 brief: edit the supplied industrial hangar4×4 UV reference, preserving
all sixteen equal cells, placements, crops, orientations, frames and palette.
Restore fine concrete, metal grain, wall panels, vents, painted green surfaces
and diamond plate. Retain the magenta/cyan/gray gradient and thin black-cell
markings. Diffuse orthographic albedo, no room, perspective, lighting, shadows,
captions, margins, gutters, grid lines, added symbols or merged cells. Request
highest resolution, ideally4096-square; actual1254-square.

Sheet02 brief: preserve the supplied4×4 cell structure and each material's
normalized seams, brackets, trim, wear and base gradients. Restore plywood,
woodgrain, chalky concrete, faded blue-gray paint, riveted green panels and
vents. Keep the simple airplane silhouette and gradient cells unchanged as
functional data. No scene, perspective, lighting, shadows, borders, gutters,
labels, logos or new objects. Request highest resolution, ideally4096-square;
actual1254-square. Original masks and blend colours remain separate at runtime.

Release0.2.62 adds unchanged built-in imagegen output `hangar-hd-03.png`, also
1254-square in the registered4×4 grid. Brief: preserve all sixteen cells,
crops, orientations, palettes, trim, lettering fragments and normalized layout;
restore wood, concrete, brick, plaster, vents, aircraft panels and military
posters. Keep airplane silhouettes and gradient/shadow cells as functional
data. Preserve US ARMY, HEAVY LIFT, HELICOPTER and MULLET FALLS AIRFIELD text;
invent no copy where illegible. Flat orthographic albedo, no room, perspective,
lighting, added shadows, captions, gutters or merged cells. Highest resolution,
ideally4096-square requested; actual1254-square admitted. Registry now adds73
paths including exact aliases;96 further planned sheets remain.

Release0.2.63 adds unchanged built-in imagegen outputs `hangar-hd-04.png` and
`hangar-hd-05.png`, both1254×1254. Each uses its inspected registered4×4 source
sheet. Common brief: preserve sixteen equal cells, normalized positions,
crops, orientations, framing, palette, lettering and empty areas; restore
fine diffuse material detail; keep functional gradient/shadow patterns simple;
no margins, gutters, merged cells, added borders, room, perspective, lighting,
new shadows or invented readable text. Highest resolution, ideally4096-square,
was requested; the manifest records the actual outputs.

Sheet04: worn green industrial panels, aircraft UV islands, plywood, concrete,
vents and old military posters. Preserve paint markings, faded red/teal tags,
star emblems and Montana poster composition. Keep gray/black functional cells
and aircraft UV islands flattened; no new scene or redesigned emblems.

Sheet05: faded blue-gray panels, graffiti, vents, chain-link, door/vehicle UV
pieces, wood and concrete. Preserve blank gray/gradient cells and the source
placeholders LOGO 1 SIZE 2 and LOGO 3 SIZE 2 rather than inventing new brands.
Retain source graffiti outlines, fence proportions and UV islands. Original
alpha masks and functional blend colours remain separate at runtime.

Five of99 planned sheets are admitted. Registered additional paths now total117
including exact aliases;94 planned sheets remain. Hangar static draw groups
are77 versus130 before batching; this is not a measured GPU FPS claim.


Release0.2.65 adds unchanged built-in imagegen final outputs hangar-hd-06.png,
hangar-hd-07.png and hangar-hd-08.png, each1254-square. Sources were inspected
registered4x4 references. Shared brief: preserve cell layout/crops, flattened
UV islands, palettes and functional cells; restore detailed orthographic
albedo, without scenes, perspective, illumination, borders or gutters.

Sheet06: restore aircraft panels/turbines, corrugated metal, dark green metal,
concrete, painted blue emblem, vents and tires. Preserve LOGO2/SIZE2 placeholder
copy and flattened aircraft boundaries. Final exec-ac20a549-1072-49e7-82d1-
2b13a048bc5c.png was copied to dist/assets/hd/hangar-hd-06.png.

Sheet07: restore industrial brown metal, vents, concrete, crates, propeller
housing, round cap, red warning diamond and yellow/black wing-like graphic.
Keep first-row first-cell white/red/blue/black gradient and the cyan glow cone
simple. Initial exec-3b92ec8f-dee6-4887-ac5f-f0ea836f4623.png invented a vent in
the gradient cell and was not admitted. A built-in edit used that image as
edit target and the original reference as functional-cell reference: remove
the invented vent/detail from only that first cell, restore its smooth source
gradient, preserve the remaining fifteen cells. Corrected final exec-f5e41882-
636d-479f-a426-43078d1ddf3f.png was copied to hangar-hd-07.png.

Sheet08: restore only its top four cells: flattened mechanical metal islands,
aircraft instrument panel/gauges/white-red lever, pale metal with small square
openings/seams, and simple dark horizontal gradient bands. Keep the twelve
unused lower cells flat gray, with no extra artwork. Final exec-298ced14-1414-
44c8-be0e-12dd7370c1f8.png was copied to hangar-hd-08.png. Final PNGs were not
cropped or edited after generation. Original masks and blend colours remain
separate. All128 tracked Hangar level/object texture paths now resolve to the
eight HD sheets; other parks still have substantial missing HD coverage.


Release0.2.66 adds unchanged built-in imagegen outputs school-ii-hd-01.png through
school-ii-hd-04.png,1254-square registered4x4 sheets. Each inspected original
sheet was the edit target and exact UV-layout reference. Common brief: preserve
sixteen equal cells with no gutters/borders/margins, low-frequency colours,
crops, trim, windows, silhouettes and functional gradients; restore detailed
orthographic diffuse material artwork without scenes, perspective, new lighting,
shadows, text, extra architecture or hardware on plain/functional cells.

01: restore pale blue-gray plaster/concrete, grass, warm concrete/asphalt,
blue-trim white panel, tan brick and its narrow window. Keep gray soft shadow
cells simple grayscale functional patterns. Final exec-cff9ee08-43b1-4d0b-ab16-
0f9936936c1e.png copied to dist/assets/hd/school-ii-hd-01.png.
02: restore pale/blue-gray concrete, plaster, brickwork, school window strips,
grass edge and warm red-brown floor. Keep the gray top-left shadow cell simple.
Final exec-2686ec7f-02d2-4954-8f00-403f9e07fb6e.png copied to school-ii-hd-02.png.
03: restore gray concrete, tan/red brick, rectangular windows, white horizontal
panel bands, blue painted pavement and diagonal yellow edge. Preserve every
seam, trim height, colour block and window. Final exec-0967efc8-7d3b-47f2-98a7-
2cb42ac6c039.png copied to school-ii-hd-03.png.
04: restore warm plaster/concrete, ochre/blue painted materials, blue/gray brick,
school walls/windows, brown grass-like ground and red brick, keeping horizontal
trim and narrow-window boundaries. Final exec-28e3f4fa-f449-4b31-86cf-e4309307ef5e.png
copied to school-ii-hd-04.png. Original masks/blend colours remain source data.

Twelve of99 planned sheets are admitted. Additional paths registered now total
242 including19 exact prior-image matches;1307 additional paths and87 planned
sheets remain. School II main park coverage is72 paths; its remaining artwork,
object textures and full campaign scripts are unfinished.

## School II continuation, 0.2.69

Built-in imagegen edits used the inspected source sheets05–08 as exact layout
references. Each output was inspected, then copied unchanged into
`dist/assets/hd/`. These are1254-square 4x4 sheets, about313 pixels per cell,
not4K individual surfaces. Compression is a separate derived-format conversion.

Common prompt: restore crisp realistic orthographic diffuse artwork; retain
exactly sixteen equal edge-to-edge cells, no gutters, labels, borders or margins.
Preserve cell crops, low-frequency colours, silhouettes, trim heights and layout.
Add fine material grain, grout, paint wear and scratches without scenes,
perspective, directional lighting, cast shadows, invented architecture or text.
Keep functional gradients and tonal patterns simple. Original transparency and
blend-only colour remain source data. Imagegen reconstruction adds inferred
material detail; it is not a lossless recovery of missing original artwork.

Prompt set and saved outputs:

- school-ii-hd-05.png: brown mottled material, two X-braced metal panels, blue
  plaster, gray concrete trim, sage window bands, rough gray seam, brickwork,
  gray panel, dry earth, small plaster window, framed glazing and faded
  red/yellow graffiti. Source exec-dd4ec3b6-b89c-482c-bdd4-036d42a92e0f.png.
- school-ii-hd-06.png: blue-gray walls/trim, inset black/gold school plaque,
  muted olive material, diagonal lattice, blue bands, rainbow mural fragments,
  pilasters, grass edge, teal door and gray concrete. Longhorn emblem text:
  RANCHO BUENA VISTA / LONGHORNS. Source
  exec-281bd3e3-cb92-4912-9c0b-c48888a99154.png.
- school-ii-hd-07.png: teal/yellow mural fragments, purple/red graffiti,
  inset black/gold plaque, gray functional bands and T patterns, red/white
  graffiti on brick, twin green windows, warm gray gradient, concrete, wood
  planks, blue bands, gray door and framed blue glass. Keep row4/column3 white.
  Source exec-1c00ab93-e864-4d6e-a006-5c1eb17a2172.png.
- school-ii-hd-08.png: pale material, tan double panel, angular coloured graffiti,
  green graffiti fragments, yellow painted mural, red/white brick graffiti,
  rolling shutter, three dark diagonal vent slots, gray/maroon gradient,
  badge/poster pictorial layout, vertical bars, beige material, diamond lattice
  fragments and dry earth. Source exec-205e7fcc-2826-4bc7-85c6-4268059fc84f.png.

References were produced with build_hd_park_plan.py under work/hd269-school.
All four final images are hashed in assets/hd/manifest.json. The derived KTX2
files are in assets/gpu with encoding/source hashes in the compression evidence.
Decoded06 and08 samples were also inspected. Sixteen of99 planned sheets are
now admitted: eight Hangar and eight School II.306 additional paths are
registered, including19 exact prior-image matches;1243 paths and83 sheets
remain. School II now has136 of221 level/object paths restored.

## School II remaining sheets, 0.2.73

Six built-in imagegen edits used individually inspected source references09–14
under work/hd273-school. All final1254-square PNGs were inspected and copied
byte-for-byte unchanged into dist/assets/hd/. The full per-sheet prompts and
generated source filenames are preserved in hd-school-ii-273-prompts.json.
Each sheet uses4×4 equal cells (about313pixels per cell);14 has only five
registered cells. Unused cells are not addressed.

The prompts retain cell crops, broad colours, silhouette and trim placement,
restoring doors, graffiti, signs, vents, flags, vegetation and other material
patterns without adding scene perspective. Functional blend colours and source
transparency still come from the original textures. Inferred details are an
artistic reconstruction, not recovered lost source detail. Derived KTX2 format
conversion is separate from the unchanged imagegen PNGs. Decoded12 and14 were
also inspected after compression.

All221 tracked School II level/object texture paths now resolve to HD assets;
that count includes functional-mask/colour paths whose data stay original.
This batch registers85 School II paths plus five aliases in other parks.
Total additional registrations are396 (including19 exact prior-image matches).
Twenty-two of99 planned sheets are admitted;1153 paths and77 sheets remain.
