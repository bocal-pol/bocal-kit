---
name: jolt-physics
description: "Jolt Physics - multithreaded, deterministic 3D physics engine in C++ (MIT, jrouwe/JoltPhysics), used in production in Horizon Forbidden West. Integration in a custom engine (CMake/vcpkg), as an alternative to Godot's native physics (godot-jolt GDExtension, default candidate since Godot 4.4) or Unreal's (JoltPhysics plugin versus Chaos). Trigger on: custom physics engine, deterministic rigid bodies, multithreaded simulation, replace native physics with Jolt, godot-jolt, JoltPhysics. Not this skill: tuning physics already in place in the engine (physics-tuning, godot-physics, unity-physics)."
model: claude-sonnet-5-5
type: framework
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# Jolt Physics - 3D physics engine

Upstream library: [`jrouwe/JoltPhysics`](https://github.com/jrouwe/JoltPhysics) (MIT license).
C++17, rigid bodies, constraints, vehicles, ragdolls, character controller, soft bodies (since
v5). Built for multithreading and determinism - identical replay on two machines given the same
seed and the same insertion order, a rare property among mainstream physics engines.

## When to use it

- A **custom engine** (often built on `bgfx`) needs a complete 3D physics engine without writing
  one from scratch.
- A **Godot** project wants native physics replaced by Jolt: since Godot 4.4, the `godot-jolt`
  extension (GDExtension) is a candidate for the default backend slot - check the project's
  version before assuming it is active.
- An **Unreal** project wants Jolt as an alternative to Chaos (third-party plugin, manual C++
  integration, not a transparent swap).
- Determinism required: rollback netcode, replays, lockstep simulation.

**Not this skill**: if the engine already has physics in place and the request is about tuning
(jitter, tunnelling, collision layers), `physics-tuning` or the engine skill (`godot-physics`,
`unity-physics`) already own that topic.

## Integration

- **Custom engine (CMake)**: `FetchContent_Declare(JoltPhysics GIT_REPOSITORY ... GIT_TAG <pinned commit>)`
  then `add_subdirectory(${jolt_SOURCE_DIR}/Build)`. Pin a specific commit or tag, never a moving
  branch - Jolt publishes versioned releases.
- **Godot**: install `godot-jolt` as a GDExtension (`addons/jolt-physics`), set
  `physics/3d/physics_engine` to `JoltPhysics3D` in Project Settings. The swap is near-transparent
  for GDScript API (`RigidBody3D`, `PhysicsServer3D`), but some advanced features differ (soft
  bodies, vehicle engines) - check the `godot-jolt` docs before assuming full parity.
- **Unreal**: no native integration - go through a third-party plugin or a C++ module that wraps
  the Jolt API, keeping Chaos for anything the plugin doesn't cover (coexistence, not replacement).
- **Base pattern (C++)**: create a `PhysicsSystem`, register `BroadPhaseLayer` and
  `ObjectLayerPairFilter`, then `PhysicsSystem::Update(deltaTime, collisionSteps, &allocator, &jobSystem)`
  per fixed frame. The supplied `JobSystemThreadPool` handles multithreading - don't reinvent a
  thread pool on top of it.

## Verify

- Real determinism: replay the same input sequence over two runs and compare final body
  positions - a mismatch signals a dependency on unguaranteed iteration order on the caller's
  side (e.g. iterating an `unordered_map` instead of a sorted array).
- No tunnelling at high speed: enable `EMotionQuality::LinearCast` on fast bodies rather than
  lowering the global time step.

## License

MIT - attribution in the game's credits is enough, no distribution restriction. Check the exact
license of the forked commit before commercial integration.
