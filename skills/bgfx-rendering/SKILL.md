---
name: bgfx-rendering
description: "bgfx - cross-platform C++ rendering library (abstraction over Direct3D 11/12, Vulkan, Metal, OpenGL, GNM, NVN, WebGPU), single-threaded from the caller's point of view but internally multithreaded, with no scene graph (BSD-2-Clause, bkaradzic/bgfx). The most common base for a custom engine - the common anchor point for the other third-party libraries in this catalog (Jolt, ozz-animation, Effekseer, meshoptimizer). Trigger on: custom rendering engine, multi-API graphics abstraction, bgfx, custom engine without Unity/Unreal/Godot, low-level rendering pipeline. Not this skill: an established engine (Godot/Unity/Unreal) already has its own renderer - never introduce bgfx alongside it."
model: claude-sonnet-5-5
type: framework
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# bgfx - Low-level cross-platform rendering

Upstream library: [`bkaradzic/bgfx`](https://github.com/bkaradzic/bgfx) (BSD-2-Clause license).
C++, an abstraction layer over Direct3D 11/12, Vulkan, Metal, OpenGL/ES, GNM (PlayStation), NVN
(Switch) and WebGPU - a single rendering codebase runs on every supported platform.
**Stateless-per-frame** API model (draw calls are submitted fully described, no global state to
manage between two calls) and internally thread-safe command encoding, even though the caller can
write ordinary single-threaded code. No scene graph, no entity system, no asset loader - it's a
pure rendering brick, not a complete game engine.

## When to use it

- A **custom game engine** is being built from scratch and needs a cross-platform renderer
  without writing a separate Direct3D/Vulkan/Metal backend per target platform.
- It is the **natural rendering base** the catalog's other third-party libraries build on when
  used outside an established engine: `EffekseerRendererBGFX` for VFX, `ozz-animation` for
  skeletal animation (its output consumed by bgfx GPU skinning), `JoltPhysics`/`recastnavigation`
  for simulation (renderer-independent, but sharing the same CMake project),
  `meshoptimizer` to prepare buffers before GPU upload.

**Not this skill**: Godot, Unity and Unreal each have their own renderer, integrated and
optimized for their pipeline - never introduce bgfx alongside one of these engines in a project
that already uses it, nor "just for one effect". If the request concerns the established engine,
the engine skill applies (`godot-shaders`, `threejs-materials-lighting`, etc.).

## Integration (custom engine)

1. **Build**: CMake `FetchContent` or vendoring with `bgfx`, `bx` (base library, a required
   dependency) and `bimg` (image loading/processing) - the three repos are linked and versioned
   together, pin all three to a consistent commit.
2. **Initialization**: `bgfx::init(initParams)` with the chosen backend
   (`bgfx::RendererType::Count` lets bgfx pick the best available backend on the platform, or
   force a specific one for targeted debugging/profiling).
3. **Shaders**: its own shader language (`.sc`), compiled offline by `shaderc` to each target
   backend (HLSL bytecode, SPIR-V, Metal, GLSL) - never compiled on the fly in production;
   integrate `shaderc` into the build pipeline.
4. **Frame loop**: declare vertex/index buffers, encode draw calls via `bgfx::encoder`
   (thread-safe, allows recording commands from several job threads), then `bgfx::frame()` to
   submit and advance.
5. **Resources**: textures and buffers created through bgfx handles (`bgfx::TextureHandle`,
   `bgfx::VertexBufferHandle`) - never access the underlying native API directly from game code,
   to keep the code portable across backends.

## Verify

- **Real portability**: test on at least two different backends (e.g. Direct3D11 and Vulkan)
  before considering a render "done" - a precision or coordinate-order bug sometimes only shows
  up on one specific backend.
- **State-change cost**: bgfx encourages batching per view/pass - measure the number of draw
  calls and shader switches per frame, not just overall FPS (`performance-optimization`).

## License

BSD-2-Clause (bgfx, bx, bimg) - attribution in the credits is enough, no distribution
restriction. Check the exact license of the forked repos before commercial integration.
