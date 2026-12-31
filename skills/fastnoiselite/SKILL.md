---
name: fastnoiselite
description: "FastNoiseLite - single-file procedural noise library (Perlin, Simplex/OpenSimplex2, Cellular/Worley, Value, Cubic, FBM/Ridged/PingPong fractals), ported to C++/C#/Java/GDScript/HLSL (MIT, Auburn/FastNoiseLite). Already natively bundled in Godot 4 (FastNoiseLite class, NoiseTexture2D resource) - this skill matters for Unity/Unreal/a custom engine or a need outside Godot's API. The direct reference for the final visual polish pass's procedural noise row (technical-artist Phase 3bis). Trigger on: procedural noise, noise-based terrain generation, Perlin, Simplex, Worley, FastNoiseLite, organic variation in a shader. Not this skill: using Godot's already-native noise()/FastNoiseLite without a need that goes beyond it."
model: claude-sonnet-5-5
type: framework
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# FastNoiseLite - Procedural noise

Upstream library: [`Auburn/FastNoiseLite`](https://github.com/Auburn/FastNoiseLite) (MIT
license), by Jordan Peck. Single file (one `.h`/`.cs`/`.java`/`.gd` to copy, no dependency),
ported to many languages, generating several noise families (Perlin, OpenSimplex2 and its S
variant, Cellular/Worley, Value, Cubic) combinable with fractals (FBM, Ridged, PingPong) and a
built-in domain warp. This is the **same library Godot 4 bundles natively** under the
`FastNoiseLite` class and the `NoiseTexture2D` resource - a Godot project has nothing to install,
just the already-present API to use.

## When to use it

- An engine **other than Godot** (Unity, Unreal, a custom engine) needs procedural noise (terrain
  generation, texture variation, procedural object distribution).
- A need **outside Godot's native API**: noise computed in-shader in GLSL/HLSL (a port is
  available) rather than precomputed into a texture, or finer control than what the
  `NoiseTexture2D` inspector exposes.
- This is the technical reference for the **"Procedural noise"** row of the final visual polish
  pass (`technical-artist` Phase 3bis) - this skill details how to generate the noise,
  `technical-artist` documents where to apply it visually.

**Not this skill**: on Godot, use the native `FastNoiseLite` class directly (it literally is this
library) or the `NoiseTexture2D` resource from the inspector - don't re-import a separate copy of
FastNoiseLite into a Godot project, it's redundant.

## Integration by engine

- **Godot**: already native - `FastNoiseLite.new()`, set `noise_type`, `frequency`,
  `fractal_type`, call `get_noise_2d(x, y)` / `get_noise_3d(x, y, z)`. For a texture,
  `NoiseTexture2D` with a `FastNoiseLite` resource assigned to `noise`.
- **Unity**: copy `FastNoiseLite.cs` into the project (single file, no package), same API
  (`SetNoiseType`, `SetFrequency`, `GetNoise(x, y)`).
- **Unreal**: port/copy the C++ header into a custom module, or use a third-party plugin that
  already bundles it - check before duplicating.
- **Shader (GLSL/HLSL)**: a shader port of the noise exists in a separate community port, distinct
  from the C++ header - for pure noise math in a shader (without the library), check
  `shader-programming` first, which already covers common inline noise functions.

## Verify

- **Seed and determinism**: set the seed explicitly for a reproducible terrain (world save,
  shared multiplayer generation) - an unset seed depends on the generator's state at call time.
- **Frequency vs world scale**: a badly tuned frequency produces noise that is either too smooth
  (no visible variation) or too jagged (aliasing) - test at the affected object's real scale,
  never on an isolated 2D preview.

## License

MIT - attribution in the credits is enough, no restriction. Check the exact license of the
forked commit before commercial integration.
