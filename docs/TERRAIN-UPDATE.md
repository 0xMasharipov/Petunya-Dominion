# Terrain map update

The campaign now offers **Emerald Reach**, **Verdant Strait**, and **Iron Crescent**. Emerald Reach is the default for new campaigns, with irregular sheltered bays, headlands, two large homelands and two offshore resource islands. Its coast is asymmetric but its starting supplies and resource rules follow the same four-nation game rules. The two existing map IDs retain their exact published land-mask classifications and versions, so existing ports, construction footprints and shipping lanes keep their gameplay meaning.

All three maps now use deterministic multi-scale elevation, beach-to-grass transitions, moisture-based vegetation colours, exposed rocky slopes and finer surface shading. Terrain normals are shared between neighbouring triangles for smoother relief. Coastal triangles are clipped against the actual land function rather than drawing square tile edges. Shallows and foam sample a matching signed shoreline field.

The landscape, buildings, units, villagers and decorative props share the same elevation sampler. Building footprints are locally leveled; roads conform to the ground; terrain picking uses the actual triangle mesh. Ground cover, shrubs, shore boulders, trunks and tree crowns are instanced and cleared from construction areas. Resource allocation outlines follow the ground and are displayed when the corresponding producer is selected, keeping the ordinary landscape free of floating deposit disks.

`terrain.ts` owns the pure profile, palette and deterministic noise. `environment.ts` builds the indexed mesh and foundations. `scenery.ts` places cosmetic flora and rocks. `tools/render-terrain.mjs` derives the native PNG previews from that same data; the three original painted map illustrations remain in the assets directory. Preview provenance and hashes are recorded in `assets.json`. The minimap uses cached terrain shading beneath its existing server-filtered fog, territory and entity overlays.

The server's map enumeration now includes Emerald Reach. No save migration or simulation-height/pathfinding change was introduced: land/sea authority remains in `packages/content/src/maps.ts`. Natural props do not create hidden movement obstacles.

## Verification

- Full suite: 104 passed, zero failed, one explicit local-WebSocket skip because the environment denied socket binding.
- Five terrain regressions cover old-map coastline hashes; deterministic finite elevations and colours; actual terrain ray intersections and foundation leveling; four legal starting ports and navigable resource-island waters; and four distinct founding claims on either Emerald Reach homeland.
- Content validation, production build and diff checks passed.
- Firefox verified all three terrain preview images decode, Emerald Reach can be selected, the four menu/selection minimaps carry the terrain revision, campaign controls work, and the mobile layout fits. Native map selection screenshots are under `artifacts/terrain-*.png`.
- This environment still cannot create a Firefox WebGL2 context. Full hardware rendering and shader/performance acceptance are not claimed; mesh geometry and grounded placement were exercised without a GPU.

Published to https://petunya-wars.vercel.app as production deployment `dpl_4dtEW6taGYq5YSNP5Z7VLVoDEnGx`. The live API is healthy; the three-map manifest, terrain JS bundle and Emerald Reach native preview match the local release. Results are recorded in `terrain-deployment-verification.json`.
