---
name: material-maker
description: "Material Maker - node-based procedural PBR material and texture editor (albedo, normal, roughness, metallic, AO, height, emission), standalone, built with Godot (MIT, RodZill4/material-maker), exports to any engine. Produces the maps consumed by the final visual polish pass (technical-artist Phase 3bis). Trigger on: procedural texture, generated PBR material, node-based material editor, Material Maker, exporting normal/roughness/AO maps, texture without an artist. Not this skill: writing the shader that consumes these maps in a given engine (godot-shaders, threejs-materials-lighting, shader-programming)."
model: claude-sonnet-5-5
type: framework
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# Material Maker - Procedural textures and materials

Upstream library: [`RodZill4/material-maker`](https://github.com/RodZill4/material-maker)
(MIT license). A standalone node-based editor (built with Godot, but engine-independent in its
output) that generates procedural materials: combine noise, shape, operator and filter nodes to
produce a full set of PBR maps - albedo/base color, normal, roughness, metallic, ambient
occlusion, height/displacement, emission - exportable as PNG/EXR to any engine. Unlike a hand
painted texture, the material stays **parametric**: changing a seed or a parameter regenerates
every map consistently with the others.

## When to use it

- A full PBR texture is needed (floor, wall, rock, fabric, worn metal) **without a texture artist
  available**, or to prototype before an artist takes over.
- The **final visual polish pass** (`technical-artist` Phase 3bis) needs consistent normal /
  roughness / AO maps for a given material - Material Maker is the tool that produces them, and
  the `technical-artist` skill documents how the shader consumes them once exported.
- Procedural variation: generating a family of variants (several rocks, several tile patterns)
  from a single graph by changing the seed, rather than painting each variant by hand.

**Not this skill**: once the maps are exported, wiring the shader that reads them (uniforms,
packed ORM channels or separate files depending on the engine) belongs to `godot-shaders`,
`threejs-materials-lighting` or the relevant engine skill - Material Maker produces the textures,
not the code that displays them.

## Workflow

1. **Build the graph** in the editor (desktop): generator nodes (noise, shapes, patterns -
   Voronoi, brick, weave) combined with operators (blend, warp, gradient map) and filters (normal
   map generator, AO baker, height-to-normal).
2. **Export** via the Export panel: choose resolution, format (8-bit PNG or EXR for HDR/height),
   and the set of maps the target engine needs (some engines expect AO packed into an ORM
   channel, others separate files - check the engine's convention before exporting, not after).
3. **Portable format**: the `.ptex`/`.mmp` (project) file stays editable and versionable in git
   (text, diffable); only the exported textures are binary.
4. **Engine import**: each engine has its own import settings for PBR textures (sRGB vs linear
   for albedo, linear for normal/roughness/metallic - a colorspace mistake here is the most
   frequent cause of a material that "looks wrong" with no explicit error).

## Verify

- **Map consistency**: normal, roughness and height must come from the same graph (same seed) -
  mixing maps from different graphs produces lighting inconsistencies that show up especially at
  grazing angles (edges).
- **Resolution fit**: a procedural 4K texture for a small prop wastes GPU memory - size it to the
  real on-screen size, not by reflex.
- **Reproducible export**: document the seed and graph parameters in the file name or a comment
  in the `.mmp` project, so the texture can be regenerated after modifying the source graph.

## License

MIT - attribution in the credits is enough, no restriction on distributing the generated
textures. Check the exact license of the forked commit before commercial integration.
