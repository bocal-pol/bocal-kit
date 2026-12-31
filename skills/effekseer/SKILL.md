---
name: effekseer
description: "Effekseer - 2D/3D VFX authoring tool (particles, trails, animated mesh) with a portable C++ runtime, official integrations for Godot/Unity/Unreal/Cocos2d-x/bgfx (MIT, effekseer/Effekseer). For a visually authored effect (magic, impacts, trails) rather than a hand-coded one. Trigger on: visually authored visual effect, .efk/.efkefc file, Effekseer, cross-engine VFX, imported particles. Not this skill: the engine's native particle system (GPUParticles in Godot, Unity VFX Graph, Unreal Niagara - unreal-niagara), nor a custom shader's math (shader-programming)."
model: claude-sonnet-5-5
type: framework
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# Effekseer - Cross-engine VFX

Upstream library: [`effekseer/Effekseer`](https://github.com/effekseer/Effekseer) (MIT license).
An editing tool (Effekseer.exe, Windows/Mac/Linux) that produces `.efk` (project) / `.efkefc`
(compiled export) files, read by a portable C++ runtime with official integrations for Godot,
Unity, Unreal, Cocos2d-x and bgfx. Used in production in commercial Japanese games (Falcom,
Capcom) for magic and combat effects.

## When to use it

- A visual effect (magic, impact, explosion, weapon trail, aura) needs to be **visually
  authored** by a non-programmer (technical artist, designer) rather than hard-coded.
- The project targets **several engines** or a custom engine on `bgfx`: a single `.efk` file is
  reused everywhere, unlike a native particle system tied to each engine.
- The brief mentions an existing `.efk`/`.efkefc` file to integrate or debug.

**Not this skill**: a **native** particle system of the engine (`GPUParticles2D/3D` in Godot,
Unity VFX Graph, Unreal Niagara - already covered by `unreal-niagara`) remains the right choice
when there is no need for cross-engine portability or a dedicated authoring tool - Effekseer adds
an extra dependency and runtime that isn't justified for a simple effect local to one engine.

## Integration by engine

- **Godot**: `effekseer-for-godot` plugin (GDExtension), imports `.efkefc` as a resource; an
  `EffekseerEmitter` node placed in the scene, triggered by a signal or code (`play()`).
- **Unity**: `EffekseerUnity` package (Asset Store / UPM), `EffekseerEmitter` component on a
  GameObject, played via `Effekseer.Play(name)`.
- **Unreal**: `EffekseerForUE4/5` plugin, `UEffekseerEmitterComponent` component, triggers like a
  classic Niagara component (attach to an actor, `Play()`/`Stop()`).
- **Custom engine (bgfx)**: link `EffekseerRendererBGFX`, instantiate an `Effekseer::Manager`,
  call `manager->Update(deltaFrames)` then `renderer->Render()` in the render loop; the runtime
  commit must be pinned together with the `.efk` editor version used to produce the files
  (versioned binary format).

## Production workflow

1. An artist/designer builds the effect in the Effekseer editor (desktop), iterating visually.
2. Export `.efkefc`, imported like any other engine resource (versioned in git, binary - no
   readable diff, document the change in the commit message).
3. Code triggers the effect by name/reference, never by rebuilding the parameters by hand.

## Verify

- The target engine's runtime reads the **same format version** as the editor that produced the
  file - a silent version mismatch produces a truncated or invisible effect with no explicit
  error.
- Performance budget: measure the number of simultaneously active particles under real
  conditions (screen full of effects), not just in isolation - `performance-optimization` for
  profiling.

## License

MIT for the editor and the runtime - attribution in the credits is enough. Check the exact
license of the forked commit before commercial integration.
