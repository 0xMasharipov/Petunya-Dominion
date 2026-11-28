# Ship-first campaign rules

Implemented 2026-11-28, content version `petunya-0.3.0`, rules version 2. These rules update the opening, geography and citizen economy in the earlier [approved plan](approved-plan.md).

Every nation begins at sea with exactly one founding ship, no buildings and no population. Before starting, the host selects the starting age (1–4) and supplies (lean, standard or abundant). All four nations receive the same age, goods and treasury. Higher-age starts unlock earlier discoveries and include industrial supplies; they still begin with one ship.

Choose a coast on either large island and establish your first port. The ship must be nearby. Its actual cargo transfers into the new settlement, construction materials are reserved, and the port takes time to complete. The ship remains available afterward. Wait for completion before building the town.

Keep at least 28 tiles between the port and each main civic building: the civic center, general store and bazaar. Leave at least 12 tiles between those main buildings. Place homes in the quarter between the harbor and civic district, within 40 tiles of the services they need. Placement previews check terrain, ownership, occupied footprints, supplies and district spacing. Building footprints rotate with their models.

Homes attract citizens when food, class goods and local services meet their needs. House upgrades increase capacity; promotion changes population class and its requirements. Each ten residents support one land-army command point, up to 240. Recruitment also requires its facility, money and materials. Ships and civilian carriers have separate limits.

Each occupied home has a satisfaction score from 0 to 100. Food contributes up to 40 points, required local services 35 and class goods 25. Tax policy adjusts the score: low +8, balanced 0, high −15 and emergency −30, capped at 0–100. Higher classes require more goods and services. Residence tax income scales directly with residents, population class and satisfaction. A home at zero satisfaction pays no tax. The population panel shows national tax income and army capacity; the inspector shows each home's capacity, satisfaction and earnings.

Each map contains two large home islands and two smaller resource islands. Each large island has room for four separate founding claims, verified with all four players founding through the normal command path. Campaigns still have four nations total. Copper is concentrated on one small island and oil on the other, encouraging expansion, shipping and negotiation. The smaller islands are reached later through engineer-founded colonies; a first port must be on a large island.

Diplomacy allows alliances, non-aggression pacts, ceasefires, trade and passage agreements, shared vision, embargoes and war. Accepting an alliance ends an existing war. End an active alliance, ceasefire or non-aggression pact before declaring war. The first 30 game minutes remain protected. Military passage and shared vision use separate agreements.

The interface and guide support English and Turkish. All 32 commodities use original generated transparent icons in inventory, pinned goods, cargo, recipes and trade. On desktop, drag to pan, scroll to zoom, right-click to order a selected ship and press R to rotate placement. On touch screens, move the camera using the minimap, choose construction and tap land to place it. Placement controls also provide rotation and cancellation.

Start a new campaign to use these rules. Older multiplayer saves remain stored and are marked as using previous rules; they cannot be opened by this content version. The original single-player practice game remains available at `?legacy=1`.

Automated checks cover starting presets, cargo transfer, valid founding, district placement, satisfaction and tax, housing capacity, army limits, alliances, island capacity, rotated footprints and icon assets. Both maps completed two unattended simulated hours without numeric invariant failures. Some AI nations still stall in early ages. Browser acceptance remains pending: Chromium is blocked by the execution sandbox, so visual correctness and mobile fit have not been certified. See [implementation status](IMPLEMENTATION-STATUS.md) for the wider release limits and [asset provenance](assets.json) for the exact icon prompts and hashes.
