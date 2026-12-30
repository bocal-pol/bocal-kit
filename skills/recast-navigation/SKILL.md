---
name: recast-navigation
description: "Recast & Detour - navmesh generation (static geometry voxelization) and pathfinding (A* over polygons, funnel corridor) in C++ (zlib, recastnavigation/recastnavigation). Historical base of Unity and Unreal navigation. For a custom engine or a navmesh need the engine doesn't cover. Trigger on: navmesh generation, pathfinding over a mesh, Recast, Detour, custom navmesh, tile cache, dynamic agents on a navmesh. Not this skill: navigation already built into the engine (unity-navmesh, Godot's native navigation, unreal-behavior-trees for the AI consuming the path)."
model: claude-sonnet-5-5
type: framework
priority: medium
scope: cross
dependencies: []
conflicts: []
---

# Recast & Detour - Navmesh and pathfinding

Upstream library: [`recastnavigation/recastnavigation`](https://github.com/recastnavigation/recastnavigation)
(zlib license). Two parts: **Recast** voxelizes static geometry (walls, floor, obstacles) and
extracts a navigable polygon mesh (the navmesh) from it; **Detour** loads that mesh at runtime to
find a path (A* over the polygon graph) and smooth it (the funnel corridor algorithm). Historical
base of Unity's navigation (`NavMeshBuilder`) and Unreal's (its navmesh is a custom fork derived
from Recast) - both engines already have this brick, integrated and exposed through a
higher-level API.

## When to use it

- A **custom engine** needs pathfinding over complex 3D geometry without rewriting voxelization
  or the funnel algorithm.
- A need **not covered** by the engine's native integration: `DetourTileCache` for a navmesh that
  updates continuously (destructible obstacles, buildings that collapse), multi-floor navmesh
  with custom off-mesh links, agents of very different sizes on the same mesh.
- Debugging a navmesh generation problem (holes, degenerate triangles) that requires
  understanding the underlying voxelization parameters, even on Unity/Unreal.

**Not this skill**: on Unity, `unity-navmesh` already covers the high-level
`NavMeshAgent`/`NavMeshSurface` API - only drop down to raw Recast if that API isn't enough. On
Unreal, native navigation (`NavMeshBoundsVolume`, `UNavigationSystemV1`) suffices in the vast
majority of cases; `unreal-behavior-trees` covers the AI consuming the computed path. Godot has
its own navigation server (not based on Recast) - don't introduce Recast there without a strong
reason.

## Integration (custom engine)

1. **Build the navmesh offline or at load time**: `rcConfig` (cell size, agent height, radius,
   max climbable slope) -> `rcBuildCompactHeightfield` -> `rcBuildContours`/`rcBuildPolyMesh` ->
   `rcBuildPolyMeshDetail`. Output: an `rcPolyMesh` to convert to the Detour format
   (`dtCreateNavMeshData`).
2. **Load at runtime**: `dtNavMesh::init(data, size, flags)`, create one `dtNavMeshQuery` per
   query thread (not thread-safe when shared).
3. **Find a path**: `findPath()` (A* over polygons) then `findStraightPath()` (funnel corridor
   smoothing) to get waypoints usable by a movement controller.
4. **Dynamic navmesh**: `dtTileCache` + `dtTileCacheMeshProcess` to add/remove obstacles without
   rebuilding the whole mesh - needed as soon as geometry changes in-game.

## Verify

- **Agents of different sizes**: a single navmesh computed for one agent radius/height doesn't
  fit every size - generate one navmesh per size class (small/medium/large) if the game has units
  of very different builds.
- **Slope and climb height**: check `walkableSlopeAngle` and `walkableClimb` against real
  gameplay (a character that can jump 1 unit must have a navmesh that allows it, or agents will
  needlessly route around).
- **Reproducible generation**: the same parameters on the same geometry must produce the same
  navmesh - useful for a deterministic build or a CI that regenerates navmeshes.

## License

zlib - permissive license, no attribution obligation in the final product (a mention is
appreciated but not required). Check the exact license of the forked commit before integration.
