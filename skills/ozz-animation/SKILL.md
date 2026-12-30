---
name: ozz-animation
description: "ozz-animation - data-oriented C++ library for runtime skeletal animation (sampling, blending, IK, retargeting, compression), with no editor dependency (MIT, guillaumeblanc/ozz-animation). For a custom engine that needs to animate skeletons without writing an animation system from scratch. Trigger on: custom skeletal animation, low-level animation blending, runtime IK, ozz-animation, skeleton retargeting, animation track compression. Not this skill: animation already provided by the engine (godot-animation, unity-animation)."
model: claude-sonnet-5-5
type: framework
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# ozz-animation - Runtime skeletal animation

Upstream library: [`guillaumeblanc/ozz-animation`](https://github.com/guillaumeblanc/ozz-animation)
(MIT license). C++11, data-oriented (SoA, SIMD), with no dependency on an engine or an editor: it
samples, blends (blend tree), applies IK (two-bone, aim) and compresses animation tracks already
exported (FBX/glTF/Collada, via a separately supplied offline conversion tool). Designed to be
integrated as-is into a custom engine rather than used standalone.

## When to use it

- A **custom engine** (typically on `bgfx`) needs to animate skeletal characters (walk, run,
  blending between states, foot IK) without reinventing an animation system.
- Need for **data-oriented performance**: a large number of simultaneously animated characters
  (crowds) - the SoA/SIMD layout of ozz-animation is designed for exactly this case.
- **Retargeting**: replaying an animation captured on a source skeleton onto a target skeleton
  with different proportions.

**Not this skill**: on Godot or Unity, the native `AnimationPlayer`/`AnimationTree`
(`godot-animation`) or the Mecanim/Playables system (`unity-animation`) already cover sampling
and blending with a built-in visual editor - dropping down to ozz-animation there only makes
sense for a performance need or a very specific control the native editor can't provide (rare,
to justify explicitly before introducing it).

## Integration (custom engine)

1. **Offline conversion**: source files (FBX, glTF) go through the `ozz_*_gltf2ozz`/`fbx2ozz`
   tool provided in the repo to produce the binary `.ozz` files (skeleton, animations) consumed
   at runtime - this step happens in the build pipeline, never on the fly.
2. **Runtime loading**: `ozz::animation::Skeleton` + `ozz::animation::Animation` loaded from
   `.ozz` files, one `ozz::animation::SamplingJob` per track sampled each frame.
3. **Blending**: `ozz::animation::BlendingJob` combines several weighted sampling outputs
   (walk->run transition, additive blend for an upper-body aim layer).
4. **IK**: `ozz::animation::IKTwoBoneJob` (a two-bone limb, e.g. leg/arm) and
   `ozz::animation::IKAimJob` (orienting toward a target, e.g. look or weapon aim).
5. **Output**: `ozz::animation::LocalToModelJob` converts the local pose to world matrices, ready
   for GPU skinning (to pair with the render engine, e.g. `bgfx`).

## Verify

- **CPU budget**: measure the cost of sampling+blending for the targeted number of simultaneously
  animated characters - SoA/SIMD helps, but a too-deep blend tree still has a real cost.
- **Compression**: check that the offline track compression tolerance (`.ozz`) doesn't produce
  visible artifacts (jitter, pop) on the game's fastest animations.

## License

MIT - attribution in the credits is enough. Check the exact license of the forked commit before
commercial integration.
