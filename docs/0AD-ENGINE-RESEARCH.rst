.. SPDX-License-Identifier: LicenseRef-Petunya-Proprietary-1.0
.. SPDX-FileCopyrightText: 2026 0xMasharipov

0 A.D. engineering research for Petunya
=====================================

Research date: 5 December 2026. Public upstream source inspected at commit
``547ecb8fbc9301422194f74b8675c8f2d081e056`` (main, committed 1 December 2026).
This is a source review, not a comparative performance benchmark. Recommendations
below describe proposed Petunya work; this research does not implement it.

Recommendation
--------------

Keep Petunya's current browser and Electron architecture. Adopt the engineering
practices that make a large strategy scene manageable: measured rendering
passes, shared resources, bounded navigation work, prepared assets, and a clear
separation between simulation and presentation. A C++ or Vulkan migration is a
separate engine project and has no demonstrated benefit for our measured scene.

Upstream's current source is on Gitea. Its `GitHub mirror`_ is archived and
explicitly points to the migration; older descriptions of its dependencies can
therefore be misleading.

Verified stack
--------------

.. list-table:: Source snapshot comparison
   :header-rows: 1
   :widths: 18 41 41

   * - Area
     - 0 A.D. / Pyrogenesis
     - Petunya, current checkout
   * - Engine and gameplay
     - Native C++20 engine, JavaScript gameplay components through SpiderMonkey.
       Bundled SpiderMonkey build specifies 140.17.0.
     - TypeScript simulation and client; React 19 interface; Three.js 0.181
       rendering; Electron 45.5 desktop wrapper.
   * - Graphics
     - OpenGL/GLSL default; Vulkan/SPIR-V backend also present. Compute-shader
       GPU skinning is configurable. PBR is marked experimental in config.
     - Three.js WebGLRenderer; instanced scenery, skinned actors, directional
       shadows and custom terrain/water presentation.
   * - Platform and sound
     - SDL2, OpenAL and Ogg/Vorbis.
     - Chromium browser/platform APIs and Web Audio; native desktop packaging
       through Electron.
   * - Multiplayer
     - ENet transport, turn-command synchronization, client simulation state
       hashes and replay recording.
     - Authoritative Node server, campaign worker threads, WebSockets and
       binary messages; PostgreSQL persistence.
   * - Content and tools
     - XML entity templates, JavaScript components, custom XML/JS GUI, Atlas
       editor; Premake/Lua build configuration.
     - Typed content packages and manifests, prepared GLB assets, offline
       authoring scripts; Vite/esbuild and desktop packaging scripts.

Evidence: `build configuration`_, `dependency declarations`_, `SpiderMonkey
build`_, `renderer configuration`_, `simulation driver`_, `gameplay component`_,
`entity template`_, `GUI implementation`_, `client turn synchronization`_ and
`upstream README`_. Petunya versions are from the root and web package manifests;
they are a checkout snapshot, not a claim about latest upstream releases.

Techniques worth adapting
------------------------

1. Measure the work inside a frame
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

0 A.D. places CPU regions and GPU markers around model preparation, shadow maps
and other passes. Its GPU profiler collects timestamp queries asynchronously,
checking availability before consuming a frame's results. This helps distinguish
CPU submission time from actual GPU execution. See `scene renderer`_ and
`GPU profiler`_.

Petunya currently has aggregate renderer counters and useful browser fixtures.
The existing low-polygon town-life run recorded 694 calls and 1,450,580 triangles
at its prepared camera in ``/tmp/petunya-festival-browser-check.log``. This is a
single diagnostic observation, not a representative benchmark. That headless
test uses software rendering; its FPS cannot establish native GPU performance.
The temporary log is not a durable benchmark artifact.

First create repeatable captures for an empty coast, dense bazaar, active
festival, naval fight and late-game army. Record resolution, camera, save,
graphics settings, GPU/backend, cold/warm load, CPU frame time, GPU time where
supported, draw calls, triangles and approximate geometry/texture bytes.
Report median and p95 frame time over the same camera sequence. Add timed
regions for crowd animation, scenery updates, water, shadows and main rendering.
Use non-blocking browser GPU timer queries only when supported; report unavailable
results instead of substituting CPU render-call duration.

2. Treat shadows as a separate scene workload
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

0 A.D. has separate visibility submissions for different passes, including
shadow cascades. Its shadow system computes caster/receiver bounds against the
camera region; it does not assume that all world objects belong in every shadow
pass. See `scene renderer`_ and `shadow bounds`_.

Petunya already uses a bounded, camera-following 1024-square shadow map, terrain
chunks and spatial scenery batches. Those foundations should remain. Profile
shadow-only cost before adding more partitioning. Tighten caster bounds and
investigate simplified shadow geometry for expensive assets. Any static-shadow
cache must account for moving actors, camera/light movement, wind animation and
changed buildings; caching everything would leave stale shadows. Do not drop
citizens or decorations to reduce calls.

3. Share resources and reduce material changes
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

0 A.D. groups opaque submissions by shader technique, mesh, texture and uniforms;
transparent submissions preserve distance ordering. Its
``InstancingModelRenderer`` shares static mesh buffers but its inspected
``RenderModel`` still issues one indexed draw per model. That class name is not
evidence of hardware instanced draws. See `material sorting`_ and `static mesh
renderer`_.

Petunya already has true instanced scenery grouped into spatial cells. Extend
that approach to repeated compatible static props where profiling justifies it.
Share geometry, materials and textures across clones. Keep cells small enough
for useful culling; a single world-sized batch can render excessive offscreen
geometry. Skinned characters need a separate strategy: first measure mixer and
bone-update cost, then consider shared clip evaluation or carefully scheduled
pose updates. Ordinary static InstancedMesh is not a complete animated-crowd
solution. Preserve actor count and behavior across graphics presets.

4. Prepare compact assets before launch
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

0 A.D.'s texture pipeline caches converted textures using settings-sensitive
keys, generates mipmaps, supports DXT compression through NVTT, and schedules
conversion asynchronously. This reduces repeated authoring-format work. See
`texture manager`_ and `texture converter`_. These exact native compression
choices should not be transplanted blindly into browser clients.

In ``apps/web/src/campaign/graphics.ts``, our low/medium simplification currently
reduces index buffers while retaining the source vertex attributes. It reduces
triangles but does not compact all unused vertices. It also performs asset work
during loading. Bake and validate polygon variants offline, remap indices and
compact every matching vertex attribute, including skin indices and weights.
Preserve materials, UV seams, skeletons, animations and bounds. Load the selected
prepared variant rather than always preparing it during startup.

Separately evaluate KTX2/Basis GPU-compressed textures with device detection and
fallbacks; Three.js includes KTX2Loader. Treat this as a shared asset-pipeline
improvement, with visual review and measured GPU-memory savings, rather than a
low-preset texture downgrade. Texture resolution and appearance should remain
consistent across the polygon presets requested by the owner. Mesh compression,
image-file size and GPU texture memory are distinct measurements.

5. Separate reachability, long routes and precise avoidance
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

0 A.D. uses chunk/region connectivity for reachability, a grid-based long-path
solver with Jump Point Search machinery, and a precise obstruction/clearance
solver for short paths. Requests can run through the task manager; immediate
same-turn computations are capped, while outstanding asynchronous work must
complete at the synchronization boundary. It is not an unlimited background
system that can arbitrarily change authoritative result order. See `connectivity
index`_, `long-path solver`_, `short-path solver`_ and `path request scheduler`_.

Petunya's authoritative ``packages/simulation/src/pathfinding.ts`` uses a
cached coarse passability grid and breadth-first search. Sorting neighbors toward
the goal does not turn BFS into A*. Begin with a measured A* implementation,
connected-region rejection and passability-revision-aware caching. Validate
ship clearance and collision-safe segment smoothing near coasts and harbors.
Add a request budget and deterministic result ordering if bursts become costly.
Only add full hierarchical routing or more worker threads after benchmarks
show a need. Decorative citizen/parade routes are a separate client concern;
they need not become authoritative server entities.

6. Keep authoritative time separate from visual motion
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

0 A.D.'s simulation has distinct update and interpolation entry points. Its
network clients record commands and compare simulation hashes; serialization
and rejoin test modes compare independently advanced states. See `simulation
driver`_ and `client turn synchronization`_.

Petunya already separates the server simulation from client presentation.
Retain that architecture. Our campaign worker schedules at 50 ms, but queues
and storage can delay execution; the present tick metric times advanceTick,
excluding persistence and view construction. Instrument queue wait, complete
cycle duration, database save time, view generation and outgoing bytes.
Specify overload behavior before introducing catch-up loops that might amplify
load or change speed/pause semantics.

Ships already use a critically damped visual follower. A further improvement is
timestamped snapshot interpolation: the movement packet has a tick, but
``world.movement`` currently receives positions without that timestamp. Buffer
samples using a common presentation clock, test jitter/reordering, bound any
extrapolation, and retain reconnect/teleport correction. Pauses and speed changes
must remain exact. This is a refinement of existing smoothing.

For reliability, add seeded command replays and save/load continuation checks
with stable state comparison. Borrow the verification idea without replacing
our authoritative multiplayer with lockstep, which has different latency,
determinism and information-visibility tradeoffs.

Content lessons for a more readable, living town
----------------------------------------------

0 A.D.'s entity templates separate gameplay data from model presentation and
include damage variants; animation code has action and sound timing hooks.
See `entity template`_ and `unit animation`_. For Petunya, an independently
designed presentation specification should give each building a footprint,
door height, occupied height, interaction anchors and intended skyline role.
Use a citizen-height reference and a rendered contact sheet to review every
building together. Temple prominence, bazaar/market-square proportions and
harbor tiers then become deliberate art-direction decisions, not arbitrary
per-model scale fixes.

Use production, damage, celebrations and trade arrivals to drive visible actor
actions and timed audio. Existing festival bands, children and decorations are
a foundation; more polygons alone will not communicate what the town is doing.
These are design recommendations, not claims that 0 A.D. implements our festival
or harbor progression.

Suggested order and evidence of success
--------------------------------------

1. Build the repeatable performance captures and end-to-end server metrics.
   Baseline actual hardware before setting device-specific budgets. A proposed
   60 FPS target means a 16.7 ms frame budget; it is not an achieved result.
2. Prepare compact offline LODs for the heaviest current assets. Compare cold
   startup, uploaded bytes and the same scene's frame times; visually check all
   three presets, animations and textures. Retain all world content.
3. Optimize the measured shadow, material and animation costs. Require matching
   screenshots and lower p95 frame time in the affected scene; count reductions
   alone are insufficient evidence of faster gameplay.
4. Improve navigation when request timings justify it, with legal coast/harbor
   paths and stable authoritative results. Then refine timestamped ship motion
   under controlled network jitter.
5. Apply the scale/anchor specification and event-driven presentation to improve
   readability and town activity, reviewing the harbor, bazaar and temple together.

Implementation work packages
----------------------------

The following tasks turn the research into reviewable Petunya changes. They are
proposed work, not completed optimizations. Complete the measurement package
before selecting a performance target or claiming a bottleneck.

PERF-01: Reproducible client and server measurements
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Primary files: ``apps/web/src/campaign/world.ts``, ``CitizenCrowd.ts``,
``FestivalLife.ts``, ``wildlife.ts``, ``apps/server/src/worker.ts`` and the
existing browser fixtures in ``tests/``.

* Add an opt-in diagnostic recorder with a bounded sample ring and a JSON export.
  Record fixture/save identity, code version, content version, viewport, pixel
  ratio, graphics/manual options, renderer/backend and available GPU information.
  Keep collecting independent of the React render cycle.
* Time world updates, actor animation, terrain/scenery changes and render
  submission separately. Collect whole-frame intervals, long tasks and shader
  compilation/loading stalls. Record renderer calls and triangle counts with
  an explicit accounting boundary for shadow and auxiliary passes.
* GPU queries must remain asynchronous and handle unsupported or disjoint
  results. Do not call finish/readback every frame to obtain a number.
* Record worker enqueue delay, simulation duration, persistence duration,
  view construction, payload size and actual interval between completed ticks.
  Distinguish ordinary ticks, durable-save ticks, command bursts and pause.
* Capture cold startup separately from steady-state play. Run a fixed camera
  tour after warm-up on a named actual device. Preserve the raw results and
  calculate median, p95 and p99; choose sample duration before comparing runs.

Acceptance: the same scene is reproducible, manual settings are recorded, GPU
time is explicitly unavailable where unsupported, and a deliberately slow
storage fixture is visible in cycle metrics even when advanceTick stays fast.
Browser/software-renderer tests remain correctness checks.

PERF-02: Compact offline geometry variants
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Primary files: ``apps/web/src/campaign/graphics.ts``, ``models.ts``, the
existing ``tools/prepare-*-models.mjs`` exporters and runtime asset manifests.

* Select the largest assets from actual geometry-byte and startup measurements.
  Keep immutable masters and source fingerprints in private authoring storage.
* Emit high, medium and low polygon variants once during authoring. Compact
  unused vertices and remap every relevant attribute consistently. Preserve
  material groups, UV seams, normals/tangents, skin indices/weights, skeleton
  bind transforms and animation clips. Do not silently discard morph targets.
* Include source/output hashes, actual vertex/triangle counts, material count,
  texture dimensions, occupied bounds and processing settings in provenance.
  Use distinct cache keys for each variant and load only the chosen variant.
* Test representative static, multi-material and skinned assets. Render them
  from front/back and at gameplay zoom, then compare loaded bytes, preparation
  time, GPU uploads and steady-state cost against the original baseline.

Acceptance: fewer uploaded geometry bytes where vertices are actually removed;
no UV, skinning, material or silhouette regressions; the same models and actor
counts appear at every preset. A smaller GLB alone does not prove less GPU work.

PERF-03: Shadow, material and animation experiments
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Primary files: ``world.ts``, ``spatialRendering.ts``, ``scenery.ts``,
``CitizenCrowd.ts``, ``FestivalBand.ts`` and ``FestivalLife.ts``.

* Compare the same fixture with the shadow pass temporarily disabled by the
  diagnostic harness, then restore settings. This experiment isolates cost;
  it is not a change to the player's polygon preset.
* Inspect expensive casters, scene-cell bounds and repeated materials. Test
  simplified shadow meshes, material/resource sharing and compatible prop
  instancing one change at a time. Keep camera and light stable for comparison.
* Measure animation evaluation separately from mesh rendering. If significant,
  prototype animation scheduling that retains elapsed time and catches poses
  up correctly when an actor becomes visible. Account for shadow visibility,
  musical hand targets, pause, hidden tabs and festival expiry.
* Keep matrix updates and bounding volumes correct for moving and skinned
  actors. Avoid a world-sized merged mesh that defeats culling. Check memory
  after repeated construction, demolition and scene disposal.

Acceptance: an actual reduction in the measured bottleneck, lower or unchanged
p95 frame time, consistent shadows and silhouettes, no content removal and no
growth in retained resources across repeated scene lifecycles.

SIM-01: Routing improvements with explicit correctness
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Primary files: ``packages/simulation/src/pathfinding.ts``, routing callers,
``apps/web/src/campaign/people.ts`` and ``festivalRoute.ts``.

* Benchmark empty water, coast-hugging travel, a narrow harbor entrance,
  disconnected islands, unreachable goals and many simultaneous orders.
  Record expanded cells, allocations and request time as well as route length.
* Compare heap-based A* against existing BFS on the same passability model.
  Define stable tie-breaking so identical inputs produce identical routes.
* Build connectivity and cache keys around the correct map, movement class,
  clearance and obstruction revision. Test invalidation when construction or
  demolition changes passability. Do not cache only by endpoints.
* Any shortcut/smoothing operation must validate the complete segment with
  ship clearance, not just its endpoints. Preserve reachable final docking
  positions and provide explicit behavior for an unreachable exact goal.
* Add hierarchy or background request scheduling only when request bursts
  justify it. Preserve authoritative completion order and bound queue size.

Acceptance: legal routes, stable results, no land/water shortcuts through
obstacles, correct invalidation, and improved request timing on the workload
that motivated the change. Decorative routes remain independently budgeted.

NET-01: Timestamped presentation and replay checks
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Primary files: ``apps/web/src/campaign/App.tsx``, ``world.ts``,
``vesselMotion.ts``, ``apps/server/src/worker.ts`` and simulation tests.

* Pass packet tick/time into movement presentation. Define one clock mapping
  and a bounded sample buffer. Document the extra presentation latency chosen
  to absorb network jitter and measure it with the same test sequence.
* Test delayed, duplicate, out-of-order and missing packets, reconnects,
  teleport-size corrections, pause/resume and every simulation speed.
  Limit extrapolation; never alter authoritative combat or path positions.
* Replay a seeded sequence of commands and compare stable simulation state.
  Repeat with save/load at an intermediate tick. Exclude cosmetic clocks and
  nondeterministic diagnostic timestamps from state comparison.
* Exercise overloaded ticks before changing scheduler catch-up behavior. A
  catch-up limit must avoid an unbounded loop and preserve command ordering,
  resource accounting and pause/speed semantics.

Acceptance: no visual jump at ordinary snapshot boundaries under the tested
jitter, bounded latency/correction, unchanged authoritative outcomes, and
matching uninterrupted versus saved-and-resumed simulation results.

ART-01: A common scale and interaction contract
~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~~

Primary files: content building definitions, ``buildingDesigns.ts``,
``dominionAssets.ts``, ``models.ts`` and the source/runtime asset manifests.

For each building family, record the reserved plot, occupied model bounds per
level, maximum height, floor level, front/door orientation, entrance and road
anchors, courtyard access, ground projection and intended skyline role. Review
these together in a contact sheet with a 1.75 m citizen and the project's
four-metres-per-tile conversion. Uniformly fitting every level to the same box
would erase meaningful size progression.

The new Government Agency family is specified separately in
``docs/GOVERNMENT-AGENCY.rst``. Its proposed full level-three plot is reserved
from level one, while its actual building envelope grows. The reference-review
stage does not yet register a playable building or change saved-game geometry.

Acceptance: consistent doors and people; distinct upgrade silhouettes and
occupied areas; no overlap after rotation or upgrade; matching placement ghost,
server collision, road access, model fit and saved footprint.

Rights and limitations
----------------------

Upstream's `license inventory`_ assigns GPL-2.0-or-later to most engine source,
CC BY-SA 3.0 to specified art/audio directories, and other licenses to several
subdirectories (including MIT for source/lib). This is not a blanket permissive
asset/code library. This report records architecture and independently proposed
Petunya work; no upstream engine code, art or audio was incorporated. Any future
reuse needs review of the actual file's license and distribution obligations.

No 0 A.D. build was run, no comparable FPS benchmark was performed, and no
speedup percentage is established. Current Petunya findings refer to a shared
checkout with ongoing local work. This research adds documentation only.

.. _GitHub mirror: https://github.com/0ad/0ad
.. _upstream README: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/README.md
.. _build configuration: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/build/premake/premake5.lua
.. _dependency declarations: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/build/premake/extern_libs5.lua
.. _SpiderMonkey build: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/libraries/source/spidermonkey/build.sh
.. _renderer configuration: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/binaries/data/config/default.cfg
.. _simulation driver: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/simulation2/Simulation2.cpp
.. _gameplay component: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/binaries/data/mods/public/simulation/components/Health.js
.. _entity template: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/binaries/data/mods/public/simulation/templates/template_structure.xml
.. _GUI implementation: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/gui/CGUI.cpp
.. _client turn synchronization: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/network/NetClientTurnManager.cpp
.. _scene renderer: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/renderer/SceneRenderer.cpp
.. _GPU profiler: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/ps/Profiler2GPU.cpp
.. _shadow bounds: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/renderer/ShadowMap.cpp
.. _material sorting: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/renderer/ModelRenderer.cpp
.. _static mesh renderer: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/renderer/InstancingModelRenderer.cpp
.. _texture manager: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/graphics/TextureManager.cpp
.. _texture converter: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/graphics/TextureConverter.cpp
.. _connectivity index: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/simulation2/helpers/HierarchicalPathfinder.h
.. _long-path solver: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/simulation2/helpers/LongPathfinder.h
.. _short-path solver: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/simulation2/helpers/VertexPathfinder.h
.. _path request scheduler: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/simulation2/components/CCmpPathfinder.cpp
.. _unit animation: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/source/graphics/UnitAnimation.cpp
.. _license inventory: https://gitea.wildfiregames.com/0ad/0ad/src/commit/547ecb8fbc9301422194f74b8675c8f2d081e056/LICENSE.md
