---
name: game-dev
description: "Dedicated game-dev entry point - works like team-dev but scoped to video games only: dispatches to game-dev-agent (Studio Director), which itself routes to game-dev-router (engine/genre/workflow), the 4 generalist experts, and the catalog of engine-agnostic third-party libraries (Jolt, Effekseer, Recast, Material Maker, ozz-animation, meshoptimizer, FastNoiseLite, bgfx). Invoke via `/game-dev <mode> [context]`. Direct equivalent of `/team-dev --game-dev`, without going through the root."
model: claude-sonnet-5-5
user-invocable: true
type: orchestrateur
priority: high
scope: cross
dependencies: []
conflicts: []
---

# Game Dev - Dedicated game-dev entry point

This skill is a **deliberately thin front door**: it reimplements none of `game-dev-agent`'s or
`game-dev-router`'s logic, it invokes them directly. All the substance (engine detection, studio
breakdown, skill catalog, visual polish, third-party libraries) lives in `game-dev-agent`,
`game-dev-router` and the skills they call - this file only shortens the path for a request
clearly scoped to game development, without duplicating that content (duplicating it would create
two versions to keep in sync - see the CLAUDE.md rule on agent aliases).

**When to prefer `/game-dev` over `/team-dev --game-dev`**: as soon as the request is recognized as
pure game development (no product/architecture/security track to orchestrate around it) - direct
access to Level 2 without a detour through the root, consistent with the hierarchy rule "a clear
single-domain request invokes Level 2 directly without going through the root". For a project
that mixes game development with another domain (e.g. a leaderboard backend, matchmaking infra),
go through `team-dev`, which coordinates several Level 2 agents.

## Usage

```
/game-dev <description>                    - full studio request (default) -> game-dev-agent, Phase 1 to 5
/game-dev --engine <engine> <description>   - engine already known, skips detection -> game-dev-agent Phase 2 pre-filled
/game-dev --polish [context]                - final visual polish pass only -> technical-artist Phase 3bis
/game-dev --lib <library> [context]         - one specific third-party library (below) -> its own skill
/game-dev --ask <skill> [context]           - invoke a game-dev-router catalog skill directly (same usage as team-dev --ask)
/game-dev --ship [--stop-at develop|main]   - full ship chain for the game project (ship-chain skill, identical to team-dev --ship)
```

## Workflow

### Phase 1 - Dispatch by mode

**Default mode (no flag, or description only)**:

Dispatch: `Agent(subagent_type: "game-dev-agent", prompt: "BRIEF: <description provided>")`

**Expected output**: Studio report `gamedev/[mechanic-name]/YYYY-MM-DD_[name].md` (code + shaders
+ feeling vars), per `game-dev-agent` Phase 4's format.
**Fallback**: if `game-dev-agent` is unavailable, call the Skill tool with `game-dev-router`
directly on the description provided, then the skills it returns in the order it indicates.

#### `--engine <engine> <description>`

Dispatch: `Agent(subagent_type: "game-dev-agent", prompt: "ENGINE: <engine> - BRIEF: <description>")`
- avoids a re-read of the project fingerprint by `game-dev-agent` Phase 2 when the engine is
already known to the user.

#### `--polish [context]`

Call the Skill tool with `technical-artist` directly, asking for **Phase 3bis** (final visual
polish pass) rather than the full workflow from Phase 1 - for a game already playable that only
needs this pass. Pass along the engine (detected or named) and the visual problem as stated.
**Fallback**: if `technical-artist` is unavailable, propose directly the highest-impact
techniques (lighting/soft shadows, ACES tone mapping) with their engine entry point.

#### `--lib <library> [context]`

Engine-agnostic third-party libraries covered by this catalog, each in its own skill (never
loaded all together - only one at a time, per the actual need):

| `<library>` | Domain | Skill |
|---|---|---|
| `physics` | Deterministic, multithreaded 3D physics engine | `jolt-physics` |
| `vfx` | Visually authored 2D/3D VFX, cross-engine | `effekseer` |
| `navmesh` | Navmesh generation + pathfinding | `recast-navigation` |
| `materials` | Procedural PBR textures and materials | `material-maker` |
| `animation` | Data-oriented runtime skeletal animation | `ozz-animation` |
| `mesh` | Mesh optimization and LOD | `meshoptimizer` |
| `noise` | Procedural noise (Perlin/Simplex/Worley) | `fastnoiselite` |
| `render` | Low-level cross-platform rendering (custom engine) | `bgfx-rendering` |

Call the Skill tool with the skill matching `<library>`. If `<library>` matches none of these
entries, list the eight options above rather than guessing.
**Fallback**: if the target skill is unavailable, say explicitly which one is missing and point
to the upstream repository named in its frontmatter.

#### `--ask <skill> [context]`

Identical to `/team-dev --ask`: call the Skill tool with the exact name provided, with no detour
through `game-dev-agent`. Reserved for a skill the user has already identified (a `game-dev-router`
catalog skill or one of the eight third-party libraries).

#### `--ship [--stop-at develop|main]`

Dispatch: `Agent(subagent_type: "release-agent", prompt: "SHIP: <--stop-at value or empty>")` -
identical in every way to `/team-dev --ship` (the same underlying `ship-chain` skill); this mode
has no logic of its own in `game-dev`, it exists so a game-dev chore doesn't force a return to
`/team-dev`.

### Phase 2 - Memorization

> Same rule as `team-dev`: note in `<project>/.claude/gamedev-knowledge.md` the engine
> decisions, the third-party libraries adopted and the polish techniques applied, so the next
> session doesn't have to rediscover them. Don't duplicate this note into a file specific to
> `game-dev` - it's the same file `game-dev-agent` already keeps (its Phase 8/5 depending on the
> workflow invoked).
