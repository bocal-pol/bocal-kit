---
name: meshoptimizer
description: "meshoptimizer - dependency-free C/C++ library for mesh optimization: vertex and overdraw cache, simplification (LOD generation), animation track compression, and the codec behind the glTF EXT_meshopt_compression extension (MIT, zeux/meshoptimizer). Already used under the hood by Godot/Unity/Unreal's glTF pipelines - this skill matters when stepping outside of them. Trigger on: mesh optimization, custom LOD generation, mesh simplification, glTF meshopt compression, vertex cache, GPU overdraw. Not this skill: LOD already handled by the engine's native glTF import."
model: claude-sonnet-5-5
type: framework
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# meshoptimizer - Mesh optimization

Upstream library: [`zeux/meshoptimizer`](https://github.com/zeux/meshoptimizer) (MIT license),
by Arseny Kapoulkine. Dependency-free C/C++, a set of algorithms independent of one another:
vertex ordering optimization for GPU post-transform cache and pre-rasterization (overdraw),
mesh simplification (LOD generation that preserves shape and seams), animation track
quantization and compression, and the `meshopt` codec behind the glTF `EXT_meshopt_compression`
extension (the same algorithm used by `gltfpack`, a tool that Godot, Unity and Unreal already
call under the hood in their glTF import/export pipelines).

## When to use it

- Generating **custom LODs** with fine control (reduction ratio per level, preserving UV/material
  seams) beyond what the engine's native LOD generator allows.
- A **custom engine** needs to optimize vertex ordering for the GPU cache (post-transform cache)
  or reduce overdraw on dense geometry, without going through a DCC tool.
- A custom asset pipeline that produces or consumes `meshopt`-compressed glTF outside the
  engine's standard import pipeline.

**Not this skill**: if the engine (Godot 4, Unity, Unreal) already generates LODs on glTF import
with settings sufficient for the need, don't reinvent a parallel meshoptimizer pipeline - check
the native import options first.

## Integration

- **Custom engine / offline pipeline**: link `libmeshoptimizer` (CMake `FetchContent` or
  vendoring, pinned commit). Main functions, independent of each other:
  - `meshopt_optimizeVertexCache()` - reorders indices for the GPU post-transform cache.
  - `meshopt_optimizeOverdraw()` - reorders to reduce overdraw (needs positions).
  - `meshopt_optimizeVertexFetch()` - reorders the vertices themselves for memory locality.
  - `meshopt_simplify()` - reduces triangle count targeting a ratio, preserves edges marked as
    such (UV seams, material boundaries) - chain by decreasing LOD level.
  - `meshopt_encodeVertexBuffer()`/`meshopt_encodeIndexBuffer()` - compression for transport (the
    codec behind `EXT_meshopt_compression`), to decode on the runtime side before GPU use.
- **Recommended order**: simplify first (if doing LODs), then optimize vertex cache, overdraw,
  then vertex fetch - apply cache optimization after simplification, never before (simplification
  changes topology).
- **glTF**: if the pipeline produces `.glb` files, consider `gltfpack` (a CLI tool from the same
  author, wrapping meshoptimizer) rather than calling the low-level API directly, unless
  fine-grained per-mesh control is needed.

## Verify

- **Visual LOD check**: compare each LOD level visually at the game's real transition distance,
  not just the triangle ratio - an aggressive ratio can stay invisible at distance or conversely
  break the silhouette up close.
- **Measured gain**: profile before/after on the target GPU (`performance-optimization`) - the
  vertex cache gain is hardware-sensitive and can be invisible on some mobile GPUs that already
  hold the engine's native cache well.

## License

MIT - attribution in the credits is enough. Check the exact license of the forked commit before
commercial integration.
