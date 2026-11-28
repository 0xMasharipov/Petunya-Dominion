# Petunya: Isles & Empires — Complete Multiplayer Game Plan

## 1. Product definition and reference analysis

### Confirmed direction

Build an original industrial-era strategy game combining city building, production chains, diplomacy, finance, land warfare, and naval logistics.

| Area | Agreed specification |
|---|---|
| Maps | Two selectable large maps; each contains exactly two major playable islands |
| Players | Four independent nations, with two starting on each island |
| Multiplayer | Private campaigns with invitations, saving, reconnection, and AI-filled seats |
| Factions | Four mechanically and visually distinct factions |
| Combat | Controllable armies, fleets, artillery, fortifications, and conquest |
| Economy | Production, population needs, transportation, barter, contracts, and national trade |
| Finance | NPC bank loans and negotiated loans between players |
| Session length | Target meaningful campaigns lasting five to six hours |
| Defeat | Recoverable occupation and economic setbacks rather than immediate elimination |
| Devices | Full play on desktop and laptop; mobile supports menus and campaign management |
| Visual style | Detailed, stylized low-poly industrial architecture |
| Languages | Complete English and Turkish support |
| Hosting | Small Docker-based private deployment |
| Disconnects | Pause together; remaining players may unanimously continue with defensive AI |

The existing prototype supplies useful interaction experiments, procedural geometry, and economic tests. Its single global inventory, browser-controlled simulation, and renderer need restructuring before multiplayer expansion.

The first complete release includes all systems below. Public matchmaking, ranked play, real-money transactions, mod support, aircraft, submarines, and additional regions are deferred.

### What to learn from Anno’s assets

Reference analysis uses publicly available developer material, building concepts, and interface screenshots. It does not assume access to Anno’s proprietary model files or their technical specifications.

| Reference observation | Application to Petunya |
|---|---|
| Buildings communicate their function through large shapes and exposed equipment | Give every production building a recognizable working feature: furnace, loom, grain wheel, crane, press, or storage tank |
| Roofs and upper structures dominate the strategy camera | Spend geometry and texture detail on roof profiles, chimneys, machinery, and courtyards |
| Residential progression changes the city silhouette | Progress from cottages to terraces, apartment blocks, and electrically lit residences |
| Working and idle buildings have visibly different activity | Tie smoke, machinery, lighting, carts, and workers to actual production state |
| Industrial areas contrast with civic landmarks and greenery | Make attractive cities possible without sacrificing readable industrial districts |
| Trade interfaces distinguish cargo, stock, offers, and final cost | Separate negotiation, shipment planning, and settlement confirmation |
| The permanent HUD is restrained; important messages receive stronger emphasis | Use dark maritime panels, legible commodity icons, and limited decorative trim |

These principles are supported by Ubisoft’s explanations of [industrial asset design](https://news.ubisoft.com/en-us/article/69SwK8nqv5rDUdEzqbNt6h/create-the-unknown-how-anno-1800-put-a-creative-spin-on-the-industrial-revolution), [building concepts](https://www.anno-union.com/devblog-it-begins-with-art/), [production feedback](https://www.anno-union.com/devblog-visual-feedback/), and [Anno’s interface design](https://www.anno-union.com/devblog-user-interface-2/).

All delivered Petunya models, portraits, emblems, menu illustrations, and interface frames will be original.

## 2. Game world, buildings, economy, and warfare

### Two complete maps

Both maps use a **1,024 × 768 tile simulation grid**, with one tile representing four world meters. Terrain is authored and versioned; seeds vary vegetation, decorative details, and approved resource distributions.

Each map contains four starting regions and substantial unclaimed land. Starting positions rotate independently of faction selection.

| Map | Geography | Strategic character |
|---|---|---|
| **Verdant Strait** | Two elongated islands west and east of a navigable channel | Agricultural plains, accessible coastlines, several land approaches, and competing commercial ports |
| **Iron Crescent** | Two broad crescent-shaped islands north and south of a central sea lane | Mountain passes, concentrated mineral districts, defensible industrial valleys, and exposed shipping routes |

**Starting locations**

- Verdant Strait: northwest and southwest of the western island; northeast and southeast of the eastern island.
- Iron Crescent: western and eastern ends of each island.
- Each capital has a protected starting area, a usable harbor site, fertile land, timber, stone, clay, coal, and iron nearby.
- Copper, oil, and the richest secondary deposits sit outside protected starting areas.
- Every required commodity remains obtainable through extraction, trade, or NPC imports; no faction can be permanently locked out of technological progression.
- Neutral merchants operate from ships and bonded trading facilities rather than additional playable islands.

**Territory**

- Capital claim radius: 48 tiles.
- Frontier outpost claim radius: 32 tiles.
- Claims cannot overwrite another nation’s territory during peace.
- Military occupation, treaties, and purchased concessions change control.
- Cross-island expansion requires transporting an engineer company and founding supplies to a valid landing site.
- Roads, railway access, port access, and military passage are separate treaty permissions.
- Terrain cannot be freely sculpted. Bridges use validated crossing locations.

### Four factions

All factions share the main economic rules and essential counters. Their bonuses, exclusive structures, units, architecture, and research emphasis create different strategies.

| Faction | Economic identity | Exclusive structure | Exclusive unit | Visual language |
|---|---|---|---|---|
| **Verdant Commonwealth** | Agricultural production +10%; food shipments retain larger emergency reserves | Agricultural Institute: improves nearby farms and reduces winter losses | Forester Rifles: mobile infantry suited to woodland defense | Green roofs, pale plaster, timber details, conservatories |
| **Ironridge Directorate** | Iron and steel output +10% | Central Foundry: improves connected metalworking districts | Armored Howitzer Battery: slow, durable siege artillery | Red brick, dark metal, sawtooth roofs, heavy chimneys |
| **Azure Maritime League** | Merchant cargo capacity +15%; harbor handling time −15% | Admiralty Exchange: improves port throughput and convoy organization | Fast Clipper: exceptional commercial mobility, lightly armed | Blue-gray roofs, white masonry, cranes, maritime ornament |
| **Aurelian Consortium** | Service tax income +10%; NPC borrowing fees reduced by one percentage point | Commercial Exchange: increases contract capacity and provides better financial reporting | Mounted Guard: fast defensive cavalry | Limestone, brass, formal avenues, glass-roofed exchanges |

Exclusive building effects do not stack with copies of themselves in the same service district. Faction bonuses are server-defined and visible before selection.

The default lobby uses each faction once. Players choose in randomized order; AI takes remaining factions.

### Campaign progression

Four technological ages:

| Age | Target experience | Main unlocks |
|---|---|---|
| **Foundations** | Establish food, housing, construction materials, and first trade | Farms, fisheries, basic workshops, schools, sailing commerce |
| **Industry** | Develop specialized workers and reliable supply chains | Metalworking, manufactured goods, organized armies, formal contracts |
| **Commerce** | Expand logistics and international influence | Railways, steam power, advanced services, faction structures |
| **Prosperity** | Coordinate a mature nation under military and financial pressure | Advanced machinery, ironclads, major civic projects, World Fair |

Initial advancement requirements:

- Industry: 160 population, four first-age discoveries, 1,500 gold, 150 planks, 60 bricks.
- Commerce: 500 population, four second-age discoveries, 6,000 gold, 100 steel, 80 tools.
- Prosperity: 1,200 population, four third-age discoveries, 18,000 gold, 40 machinery, 100 glass.

These are starting balance values, subject to the playtest gates in Section 5.

The first 30 game minutes prohibit player-versus-player attacks. Exploration, trade, military recruitment, and diplomacy remain available.

### Resources and production chains

Use **32 transportable goods**:

- Construction and extraction: logs, planks, stone, clay, bricks, coal, iron ore, iron, steel, copper ore, copper, sand.
- Food and agriculture: grain, flour, bread, fish, meat, wool, hops, herbs.
- Manufactured goods: cloth, garments, beer, medicine, glass, paper, newspapers, tools, weapons, machinery, crude oil, fuel.

Gold and research are national balances. Electricity, service coverage, workforce, happiness, and prestige are calculated systems rather than shippable commodities.

Production recipes use integer quantities and a **30-second base cycle**. Internal quantities use fixed-point integers.

| Production building | Age | Input → output per base cycle |
|---|---:|---|
| Lumber camp | 1 | Forest allocation → 6 logs |
| Sawmill | 1 | 4 logs → 4 planks |
| Stone quarry | 1 | Deposit allocation → 4 stone |
| Clay pit | 1 | Deposit allocation → 4 clay |
| Brick kiln | 1 | 4 clay + 1 coal → 4 bricks |
| Coal mine | 1 | Deposit allocation → 4 coal |
| Iron mine | 2 | Deposit allocation → 4 iron ore |
| Iron furnace | 2 | 4 iron ore + 2 coal → 4 iron |
| Steelworks | 2 | 4 iron + 2 coal → 2 steel |
| Copper mine | 2 | Deposit allocation → 4 copper ore |
| Copper smelter | 2 | 4 copper ore + 1 coal → 4 copper |
| Sand pit | 2 | Deposit allocation → 4 sand |
| Grain farm | 1 | Fertile fields → 6 grain |
| Flour mill | 1 | 4 grain → 4 flour |
| Bakery | 1 | 4 flour + 1 coal → 4 bread |
| Fishing hut | 1 | Coastal fishing allocation → 4 fish |
| Cattle farm | 1 | 2 grain → 4 meat |
| Sheep farm | 1 | Pasture allocation → 4 wool |
| Weaving workshop | 1 | 4 wool → 4 cloth |
| Tailor | 2 | 4 cloth → 4 garments |
| Hop farm | 2 | Suitable fields → 4 hops |
| Brewery | 2 | 2 grain + 2 hops → 4 beer |
| Herb garden | 1 | Suitable fields → 4 herbs |
| Apothecary | 2 | 2 herbs + 1 glass → 4 medicine |
| Glassworks | 2 | 4 sand + 1 coal → 4 glass |
| Paper mill | 2 | 4 logs → 4 paper |
| Printing house | 3 | 4 paper → 4 newspapers |
| Toolmaker | 2 | 2 iron + 2 planks → 4 tools |
| Arms factory | 2 | 2 iron + 2 planks → 2 weapons |
| Machine works | 3 | 2 steel + 2 copper + 1 tool → 2 machinery |
| Oil well | 3 | Oil deposit allocation → 4 crude oil |
| Refinery | 3 | 4 crude oil + 1 coal → 4 fuel |
| Power station | 3 | 2 fuel → district electricity for 30 seconds |

Production buildings stop when inputs, workers, transport capacity, or output storage are unavailable. They report the exact reason.

Electricity increases eligible industrial output by 25%. It does not improve farms, mines, or fisheries.

**Seasonal defaults**

- One year: 60 game minutes.
- Each season: 15 minutes.
- Summer crop output: +15%.
- Autumn crop output: +25%.
- Winter crop output: −35%.
- Fisheries and indoor processing continue normally.
- Weather events are forecast before their economic effects begin.

### Complete building roster

The functional catalog contains **70 shared building types and four faction-exclusive structures**.

| Category | Complete roster |
|---|---|
| Production — 33 | The 33 production buildings listed above |
| Civic and residential — 15 | Town hall, residence, marketplace, well, tavern, school, hospital, fire station, police station, bank, university, parliament, World Fair, garden, plaza |
| Logistics — 12 | Dirt road, paved road, bridge, railway, freight station, warehouse, trading harbor, loading pier, shipyard, repair dock, freight depot, customs house |
| Military and territory — 10 | Barracks, rifle range, stables, artillery works, military academy, watchtower, frontier fort/outpost, stone wall, gatehouse, coastal battery |
| Faction-exclusive — 4 | Agricultural Institute, Central Foundry, Admiralty Exchange, Commercial Exchange |

Ornamental trees, benches, lamps, fences, fountains, and statues are a separate decorative catalog.

**Footprints**

- Residence: 2 × 2.
- Small civic building: 3 × 3.
- Standard workshop or service building: 4 × 4.
- Large industry, town hall, parliament, power station, or faction structure: 6 × 6.
- Harbor and shipyard: 6 × 4 plus water clearance.
- Farm core: 4 × 4 plus up to 16 field tiles.
- World Fair: 12 × 12.
- Roads and railway segments: one tile wide.
- Walls: one tile segment; gatehouses require two clear passage tiles.

**Construction cost rules**

Let `q = ceil(footprint area / 4)`.

| Construction tier | Cost |
|---|---|
| Tier 1 | 40q gold + 4q planks |
| Tier 2 | 100q gold + 6q planks + 4q bricks + q tools |
| Tier 3 | 250q gold + 8q bricks + 2q steel + 2q tools |
| Tier 4 | 600q gold + 12q bricks + 4q steel + 4q glass + q machinery |

Exceptions are explicit content entries:

- Dirt roads: 1 gold per tile.
- Paved roads: 2 gold + 1 stone per tile.
- Railway: 4 gold + 1 steel per tile.
- Walls: 5 gold + 2 stone per segment.
- Bridges use their total length in the standard logistics cost template.
- World Fair uses three construction stages rather than the standard formula.

Minimum construction duration is 20 seconds. Larger buildings take longer according to footprint and tier.

Buildings have three improvement levels: 100%, 135%, and 170% nominal capacity. Upgrades increase upkeep and workforce requirements and do not bypass age requirements.

Construction reserves materials and land on the server. Canceling returns unused materials; demolition returns 50% of recoverable construction materials.

### Population, labor, and services

Residences progress through four classes:

| Class | Capacity per residence | Essential needs |
|---|---:|---|
| Settlers | 10 | Food, well, marketplace |
| Workers | 20 | Food, garments, water, marketplace, basic public safety |
| Artisans | 30 | Food, garments, beer, schooling, healthcare access |
| Engineers | 40 | Food, garments, medicine, newspapers, electricity, advanced education |

- Food consumption starts at one food-equivalent per ten residents per minute.
- Fish and bread supply one equivalent; meat supplies two.
- Luxury fulfillment improves happiness, immigration, tax potential, and prestige.
- Essential shortages reduce immigration first, then productivity and population.
- Residences upgrade individually so industrial development does not erase the rural workforce.
- Tax policies are low, balanced, high, and emergency, each with visible income and happiness effects.
- Pollution reduces nearby residential desirability; parks and distance reduce exposure.
- Fire, sickness, and unrest are manageable district events with response services.
- Decorative happiness has a district cap, preventing unlimited bonuses from ornament spam.

### Logistics

Inventory belongs to settlements and transport networks, not one global national stockpile.

- Warehouses serve buildings through connected roads.
- Each producer has input and output buffers for two production cycles.
- Freight jobs account for road distance, warehouse handling capacity, and congestion.
- Internal carts visualize freight activity without simulating every worker as a network entity.
- Long-distance caravans and all maritime cargo are real, attackable transport entities.
- Warehouses expose available, reserved, inbound, outbound, and collateral-locked quantities separately.
- Paved roads improve travel speed; railways provide high-capacity industrial freight.
- Freight trains run between assigned stations, consume coal, and obey line capacity.
- Harbors have limited berths and handling capacity; piers and customs facilities improve throughput.
- Routes support loading limits, minimum local reserves, unloading priorities, waiting policies, and automatic repetition.

### Research

Use **32 discoveries: four branches, two discoveries per branch in each age**.

| Age | Economy | Logistics | Civic | Military |
|---|---|---|---|---|
| 1 | Forestry; Crop Rotation | Road Engineering; Cart Harnesses | Schooling; Public Health | Organized Drill; Defensive Carpentry |
| 2 | Improved Furnaces; Standard Tools | Bulk Cargo; Maritime Signals | Apprenticeships; Fire Brigades | Rifled Barrels; Field Artillery |
| 3 | Electrification; Improved Steelmaking | Steam Engines; Navigation | Modern Medicine; Accounting | Explosive Shells; Military Engineering |
| 4 | Automation; Precision Manufacturing | Cargo Handling; Rail Signaling | Civic Planning; Patent Office | Armor Plating; Combined Arms |

Base research costs and durations:

- Age 1: 20 research, three minutes.
- Age 2: 60 research, five minutes.
- Age 3: 180 research, eight minutes.
- Age 4: 450 research, twelve minutes.

One active national research project; a queue holds three more. Technologies unlock capabilities or improve a named statistic by a documented amount, normally 10–25%.

### Armies and fleets

**Shared land units**

- Militia.
- Line infantry.
- Rifle company.
- Skirmishers.
- Dragoons.
- Field gun battery.
- Siege battery.
- Engineer company.

**Shared ships**

- Merchant schooner.
- Merchant clipper.
- Transport barge.
- Patrol cutter.
- Frigate.
- Steam freighter.
- Ironclad.

Add the four faction-exclusive units from the faction table.

**Control model**

- Armies are controlled as companies, cavalry groups, and batteries.
- A standard infantry company contains eight visual soldiers.
- Formations are authoritative entities; individual decorative soldier movement is client-side.
- Orders: move, attack, attack-move, patrol, escort, garrison, retreat, repair, load, unload, and establish outpost.
- Support box selection, control groups, shift-queued waypoints, rally points, and stance selection.
- Unit caps: 240 land command points and 12 combat ships per nation.
- Merchant transport cap: 20 ships/caravans per nation, with upgrades increasing capacity rather than unlimited unit count.

**Combat rules**

- Infantry counters exposed artillery.
- Cavalry pressures skirmishers and disrupted formations.
- Defensive infantry and fortifications resist cavalry.
- Artillery defeats structures and concentrated formations but needs protection.
- Ships use directional engagement ranges and clear shoreline collision rules.
- Coastal batteries deny approaches but cannot cover entire islands.
- Morale responds to casualties, isolation, nearby support, and supply.
- Out-of-supply forces suffer reduced effectiveness rather than disappearing.
- Steam vessels without fuel operate at reduced speed.

**Occupation and recovery**

- A capital becomes capturable when its defenses are disabled and hostile infantry holds it uncontested.
- Occupied players retain their remaining settlements, treasury, units, and ability to negotiate.
- Occupation creates tribute and military access rather than instantly transferring the entire nation.
- Liberation, negotiated surrender, reparations, and withdrawal are supported.
- Civilian destruction leaves repairable ruins and emergency housing effects.
- No automatic player elimination occurs solely because the first capital falls.

### Victory and long-session pacing

Two victory paths:

1. **Prosperity:** complete the three-stage World Fair and reach 12,000 prestige.
2. **Dominion:** hold three original capitals continuously for 15 game minutes.

Prestige sources have caps:

- Population: up to 2,000.
- Discoveries: 100 each, up to 3,200.
- Sustained service and need fulfillment: up to 1,000.
- Rotating NPC trade objectives: up to 1,500.
- Completed World Fair: 5,000.

Ordinary player-to-player transfers do not award trade prestige, preventing friends from farming points through circular exchanges.

At six hours, the game offers a prestige result and an explicit option to continue the same campaign. Five-to-six-hour enjoyment must be demonstrated through human playtests, not inferred from simulation stability.

## 3. Diplomacy, barter, contracts, loans, and AI

### Diplomatic relationships

Supported states and agreements:

- Peace.
- War.
- Time-limited ceasefire.
- Non-aggression pact.
- Trade rights.
- Civilian passage.
- Military passage.
- Port access.
- Alliance.
- Shared vision.
- Embargo.
- Tribute and reparations.
- Surrender and withdrawal terms.

Permissions are independent. Trade rights do not automatically allow armies through another nation.

Treaties show participants, obligations, expiry, notice periods, and breach consequences. Alliance membership is limited to two nations. Breaking a protected agreement damages reputation and can forfeit an agreed bond.

### Barter and negotiated deals

A proposal may contain:

- Goods on either side.
- Gold on either side.
- Delivery locations.
- Carrier responsibility.
- Shipment quantities and deadlines.
- Recurring deliveries.
- Tariffs and transport fees.
- An optional treaty or diplomatic concession.

**Proposal lifecycle**

`Draft → Offered → Countered / Accepted / Declined / Expired`

Accepted proposals become contracts. Editing terms creates a new revision and invalidates acceptance of the previous revision.

**Contract lifecycle**

`Reserved → Awaiting carrier → In transit → Exchanging → Fulfilled`

Additional outcomes:

`Canceled`, `Expired`, `Blocked`, `Breached`, and `Cargo lost`.

**Physical settlement rules**

- Acceptance reserves the required goods, gold, and receiving capacity.
- The contract names one carrier for each physical exchange.
- Same-island delivery uses a caravan; maritime delivery uses an assigned merchant vessel.
- At the destination, agreed goods and gold exchange atomically.
- For barter, the carrier delivers its outgoing goods and loads the agreed return goods.
- Cargo capacity must support each leg.
- A carrier bears transit risk until the exchange; after exchange, it bears the risk of its purchased return cargo.
- A lost outgoing shipment releases the counterparty’s reserved stock.
- Accepted recurring contracts reserve and settle each installment separately.
- Goods cannot simultaneously fund construction, collateral, and a shipment.
- War suspends unfulfilled commercial exchanges according to their signed terms; it does not erase existing loans.

Every contract displays a timeline, reserved assets, shipment position, remaining obligations, and an explanation of cancellation consequences.

### National trade and NPC markets

- Players set warehouse buy/sell thresholds and publish offers to other nations.
- Trade screens distinguish nation-wide totals from stock at the selected port or market.
- NPC merchants provide limited rotating inventories and purchase orders.
- NPC prices maintain a spread; buy-and-resell loops cannot create risk-free gold.
- Prices vary within bounded ranges according to scarcity and fulfilled orders.
- The reference valuation used for collateral is recorded when a loan is accepted.
- Trade routes expose estimated duration, operating cost, cargo utilization, danger, and expected profit.
- Players can assign escorts and reroute around hostile coasts.

### Loan system

All amounts are in-game gold.

**NPC bank products**

| Product | Availability | Principal | Term | Total borrowing fee |
|---|---|---:|---:|---:|
| Relief credit | Age 2 | 500 | 15 game minutes | 5% |
| Commercial credit | Age 3 | 1,500 | 30 game minutes | 8% |
| Industrial credit | Age 4 | 3,000 | 60 game minutes | 12% |

One active bank loan per nation. Faction and research discounts appear in the final quote before acceptance.

**Player loans**

- Negotiable principal.
- Terms of 15, 30, or 60 game minutes.
- Total simple interest between 0% and 20%.
- Repayment installments every five game minutes.
- Goods collateral covering at least 110% of the agreed total debt.
- No compound interest.
- Early repayment charges accrued interest only.
- No secondary trading of debts in the first release.

**Collateral**

- Collateral becomes a protected bonded lot, unavailable for production or trade.
- It retains a physical warehouse/port location.
- Default transfers the claim to that lot; collecting goods still uses normal transport.
- Capturing the warehouse does not duplicate, destroy, or cancel its bonded inventory.
- Collateral valuation and the maximum recoverable debt are fixed at signing.
- Released collateral returns to normal available inventory.

**Late payment and default**

1. Missed installment produces a visible overdue state.
2. Five-minute grace period begins.
3. The borrower can repay or request a renegotiation.
4. Renegotiation requires explicit lender acceptance.
5. Unresolved default transfers collateral claims up to the outstanding debt and damages credit reputation.
6. No automatic seizure of a player’s capital, essential services, or entire treasury.

Debt clocks follow simulation time. Paused campaigns do not accrue fees or become overdue.

The finance screen includes principal, total cost, payment schedule, collateral, next payment, outstanding balance, and an event ledger.

### AI nations

AI fills empty seats and uses the same command validation, economy, vision, and financial rules as humans.

Three behavior profiles:

- **Steward:** defensive growth and reliable trade.
- **Merchant:** contracts, shipping, and specialization.
- **Expansionist:** territorial pressure and military investment.

AI must:

- Maintain essential supply chains.
- Upgrade settlements and research.
- Evaluate contracts using transport cost, need, risk, and reputation.
- Reject unaffordable or impossible obligations.
- Borrow only with a feasible repayment plan.
- Protect trade routes and respond to invasions.
- Negotiate ceasefires and surrender.
- Avoid repeatedly offering rejected deals.

Disconnected-player AI is a separate conservative mode: maintain food and defense, honor existing obligations, and avoid initiating wars or new loans.

## 4. Multiplayer architecture, optimization, interface, and assets

### Runtime architecture

Keep React, TypeScript, Tailwind CSS, Three.js, and Vite.

Restructure into npm workspaces containing:

- Web client.
- Authoritative server.
- Shared simulation and protocol types.
- Versioned content definitions.
- Asset and map tooling.

Use:

- Node.js LTS.
- Fastify and WebSockets.
- Binary MessagePack state updates.
- Zod command validation.
- PostgreSQL for campaigns, membership, journals, snapshots, and financial records.
- Docker Compose and Caddy for the first deployment.

A dedicated simulation worker owns each active campaign. The web server handles connections and persistence coordination; it does not run expensive pathfinding on its request thread. Node’s worker threads are suited to this kind of CPU-heavy JavaScript isolation. ([Node documentation](https://nodejs.org/api/worker_threads.html))

**Default deployment capacity:** one active four-player campaign on a 2-vCPU, 4-GB Linux server. Increase concurrent-room limits only after measured load tests.

### Authoritative simulation

- Simulation: 20 fixed ticks per second.
- Economy: one-second updates.
- Visibility: four updates per second, with immediate reveal for relevant combat events.
- AI planning: staggered two-second intervals.
- Moving entity network updates: up to ten per second.
- Economic summaries: two per second.
- Clients interpolate movement and animate locally.
- Clients never grant resources, determine hits, advance research, settle contracts, or decide ownership.
- Use seeded integer PRNG and fixed-point economic values.
- Replace whole-world cloning with indexed entity stores, dirty components, and scheduled systems.

### Important interfaces

Replace the current single-nation state with these shared domain types:

- `MatchConfig`: map/version, seed, seats, factions, difficulty, victory settings, and rules version.
- `NationState`: owner, faction, treasury, population classes, research, reputation, diplomacy, and statistics.
- `SettlementState`: territory, service districts, inventories, transport networks, and warehouse capacity.
- `BuildingState`: nation, settlement, footprint, orientation, level, recipe, buffers, construction, health, and operating state.
- `CompanyState` / `ShipState` / `CaravanState`: ownership, position, orders, cargo, supply, and combat state.
- `TradeProposal`, `TradeContract`, `Shipment`, `Treaty`, `LoanContract`, and `LedgerEntry`.
- `PlayerView`: the information one authenticated seat is permitted to receive.
- `ContentManifest`: definitions, asset references, versions, and hashes.

Client commands include a unique ID, sequence, expected content version, command type, and payload. The server derives player identity from the authenticated connection.

Core command families:

- Build, upgrade, cancel, demolish, and change production.
- Move, attack, patrol, escort, transport, and repair.
- Research and residence promotion.
- Trade proposal, revision, acceptance, cancellation, and route assignment.
- Treaty offer, acceptance, termination, and war declaration.
- Loan quote, acceptance, repayment, and restructuring.
- Pause, readiness, save, and AI-continuation votes.

Replies provide accepted/rejected status, authoritative tick, and a localized error key with parameters. Duplicate command IDs return the original result.

### State visibility and cheating resistance

- Send private inventories, finances, contracts, and research only to authorized participants.
- Send enemy units only when revealed by server-calculated vision.
- Keep last-seen building information separate from live enemy state.
- Never send hidden enemy movement merely because it is off camera.
- Public terrain and static map data are downloaded once; dynamic discoveries remain filtered.
- Camera interest reduces update detail but never changes simulation outcomes.
- Enforce ownership, resource reservations, range, terrain, treaty permissions, and command rate limits on the server.

### Pathfinding and rendering

**Simulation**

- Chunk maps into 32 × 32 tile regions.
- Use hierarchical land pathfinding with cached regional connectivity.
- Maintain separate ship navigation with hull-clearance rules.
- Recalculate routes when relevant obstacles change.
- Queue path requests under a fixed tick budget.
- Share formation routes where possible.
- Use spatial indexes for combat, services, territory, and vision.

**Rendering**

- Instance repeated trees, walls, props, roofs, and soldier parts.
- Batch terrain and buildings by chunk and material.
- Use three LOD levels.
- Animate visible production machinery; simplify distant machinery.
- Cap decorative civilian actors independently of population.
- Use pooled particles and projectiles.
- Keep React out of the render loop and position updates.
- Pre-render building thumbnails during asset production instead of generating the entire catalog on every client startup.

Three.js’s `InstancedMesh` is intended to reduce draw calls for objects sharing geometry and materials. ([Three.js documentation](https://threejs.org/docs/pages/InstancedMesh.html))

**Performance targets**

| Metric | Target |
|---|---|
| Mid-range desktop | 60 FPS at 1080p in normal play |
| Supported integrated GPU laptop | 30 FPS on low settings |
| High-quality visible geometry | Normally below 1.5 million triangles |
| Draw calls | Approximately 250 high / 120 low |
| Client memory | Below 800 MB in the reference late-game scenario |
| Simulation worker | Below 400 MB per match |
| Server tick time | p95 below 25 ms; no sustained 50-ms overrun |
| Typical downstream traffic | Below 100 KB/s per player |
| Network test envelope | Playable at 200-ms RTT with reconnect recovery |
| First playable download | At most 30 MB compressed |
| Main menu download | At most 8 MB compressed |

These are acceptance targets to measure, not claimed current performance.

### Saving, reconnection, and campaign ownership

- Persist versioned snapshots every 30 seconds and on pause, save, or shutdown.
- Journal ordered accepted commands and financial settlements.
- Make economic settlements durable before final success acknowledgment.
- Recover from snapshot plus journal without duplicating goods, payments, or orders.
- Preserve content and rules versions for existing campaigns.
- Campaign host is a lobby administrator, not the simulation authority.
- Closing the host’s browser does not destroy the game.

Private players receive persistent seat identities through secure cookies and downloadable recovery codes. Invitations bind to unclaimed seats. Only one active connection controls a seat.

On unexpected human disconnection:

1. Pause the simulation and show reconnect status.
2. Reserve the player’s seat.
3. Restore their authorized state on reconnect.
4. Remaining connected humans may unanimously choose defensive-AI continuation.
5. When every human is offline, save and suspend the campaign.

Speed defaults to 1×. Changing speed or initiating a shared tactical pause requires agreement. Local menus never pause multiplayer independently.

Existing prototype saves remain available in a legacy practice mode. They cannot be imported into competitive multiplayer inventories.

### Menus and interface inventory

**Front-end menus**

- Main menu.
- Create campaign.
- Join invitation.
- Resume campaigns.
- Lobby and readiness.
- Map selection.
- Faction selection.
- Nation name and flag editor.
- Graphics, audio, controls, accessibility, and language.
- Tutorial and reference encyclopedia.

**In-game interface**

- National resource and finance bar.
- Settlement selector and local inventory.
- Population needs and workforce panels.
- Construction browser with age/category/search filters.
- Production-chain viewer and bottleneck overlay.
- Building inspection and upgrade panel.
- Army and fleet selection panels.
- Logistics routes and shipment tracking.
- Diplomacy and treaty management.
- Barter and contract editor.
- Loan comparison and repayment ledger.
- Research tree.
- Notifications and historical event log.
- Minimap, political map, and overlays.
- Pause/reconnection/save states.
- Campaign results and continue-world screen.

**HUD behavior**

- Allow pinning eight preferred resources.
- Clearly distinguish national gold from local goods.
- Show available versus reserved inventory.
- Show net production and the cause of shortages.
- Place actionable alerts above ambient notifications.
- Keep trade negotiations accessible while the map remains visible.
- Display sender, revision, expiry, and server-confirmed terms on financial offers.
- Scale the interface from 90% to 150%.
- Use at least 14px for routine labels and 16px for explanatory text at default scale.

**Bar assets**

Create reusable frames and fills for:

- Health.
- Morale.
- Construction.
- Production cycle.
- Research.
- Population needs.
- Cargo capacity.
- Loan repayment progress.

Bar values remain live DOM or shader-driven elements; they are never baked into images.

### Art production inventory

**3D assets**

- 74 functional building definitions.
- Four residence tiers.
- Four modular faction architecture kits.
- Four exclusive structures.
- Nineteen land/ship unit archetypes including faction exclusives.
- Caravan and freight train models.
- Ten tree forms with seasonal palettes.
- Ten wall finish variants.
- Modular gates, fences, road pieces, railway pieces, piers, and bridges.
- Industrial props: cranes, crates, tanks, pipes, coal heaps, ore piles, boilers, and machinery.
- Civic props: lamps, benches, fountains, planters, flags, and statues.
- Rubble, scaffolds, foundations, damaged sections, and repair effects.

Shared buildings retain recognizable functional silhouettes across faction kits. Differences come from facade modules, roof structures, materials, ornament, and faction-specific working equipment.

**Model budgets**

| Asset | Near / medium / far triangle targets |
|---|---|
| Residence | 1,500 / 500 / 120 |
| Workshop | 4,000 / 1,200 / 250 |
| Landmark | 12,000 / 3,500 / 600 |
| Soldier | 1,200 / 400 / 80 |
| Ship | 6,000 / 1,800 / 350 |
| Tree | 500 / 140 / 16 |

Regular buildings use at most two material groups; landmarks may use three. Use shared painted atlases, baked ambient shading, and selective emissive maps.

**Building animation states**

- Planned footprint.
- Foundation.
- Scaffold.
- Main structure.
- Roof and final fittings.
- Working.
- Idle.
- Missing input.
- Damaged.
- Burning.
- Repairing.
- Ruined.

Effects must follow actual simulation state.

**Generated raster assets**

| Asset set | Deliverables |
|---|---|
| Main menu | One 2560 × 1440 industrial harbor panorama and a narrow-screen crop |
| Map selection | Two original map illustrations, 1536 × 1024 |
| Factions | Four banners and four capital illustrations |
| Portraits | Four leaders, two advisers, one banker, one merchant |
| Goods | 32 transparent commodity icons |
| Research | 32 consistent technology illustrations |
| Loading screens | Four scenes covering agriculture, industry, commerce, and warfare |

Building and unit cards are rendered from the actual 3D models.

Interface frames, nine-slice panels, button states, focus rings, and bar geometry are native vector/CSS assets so they remain sharp and scalable.

**Generation rules**

- Establish one original style reference before producing the full asset set.
- Generate distinct deliverables individually.
- Keep text out of generated images.
- Use actual transparency for icon and portrait cutouts.
- Keep camera angle, lighting direction, palette, and padding consistent.
- Record prompts, output paths, dimensions, provenance, and revisions in an asset manifest.
- Validate icons at their real 24–48px display size.
- Pack approved assets into atlases with padding to prevent texture bleeding.

Example commodity-art brief:

> Original Petunya industrial strategy-game asset. One clearly recognizable commodity, stylized painted low-poly materials, three-quarter view, warm upper-left lighting, restrained detail readable at 32 pixels, centered silhouette, transparent background, no text, no frame, no watermark.

### English and Turkish

- All interface text, tutorials, building descriptions, research, diplomacy, financial terms, warnings, and event messages are translated.
- Use message keys and parameters in server events rather than prewritten English sentences.
- Format numbers and plurals with locale-aware rules.
- Include Turkish characters and locale-aware search behavior.
- Keep names, flags, saves, and commands language-independent.
- Changing language does not require leaving the campaign.
- Player chat remains user-authored text; it is not automatically translated.
- Test text expansion, wrapping, keyboard labels, and financial tables in both languages.
- Maintain a shared glossary for commodities, military terms, and loan terminology.

## 5. Implementation sequence, verification, and release

### Delivery sequence

| Stage | Deliverable | Exit condition |
|---|---|---|
| **1. Simulation foundation** | Multi-nation state, commands, ownership, inventory reservations, fixed ticks, persistence | Two clients cannot spend or control each other’s assets |
| **2. Multiplayer vertical slice** | Four seats, both-island terrain, building, production, movement, save/reconnect | Four browsers share one authoritative world and recover correctly |
| **3. Economy and logistics** | Full goods catalog, population classes, roads, warehouses, caravans, shipping | A complete cross-nation production and delivery chain works |
| **4. Diplomacy and finance** | Barter, recurring contracts, treaties, NPC banking, player loans | Agreements remain correct through cancellation, cargo loss, default, and restart |
| **5. Warfare and AI** | Armies, fleets, pathfinding, occupation, defensive takeover, AI nations | Four nations can complete a campaign using either victory path |
| **6. Maps and factions** | Two balanced maps and all four faction identities | Spawn and faction permutations pass fairness tests |
| **7. Art and localization** | Approved models, generated art, complete menus, English/Turkish | No placeholder critical assets or untranslated gameplay strings |
| **8. Optimization and release** | Performance budgets, deployment, backup/restore, long-session testing | Full acceptance matrix passes on the production build |

Art direction, graybox assets, and interface prototypes begin during the vertical slice. Full asset production follows proven footprints, camera scale, and working gameplay.

### Automated acceptance tests

**Simulation**

- Production inputs, outputs, workforce, seasons, upkeep, shortages, and storage.
- Residence progression and workforce preservation.
- Construction cancellation, upgrades, demolition, and occupancy races.
- Research dependencies and content validation.
- Combat counters, supply, morale, occupation, and liberation.
- Both victory conditions.

**Trade and loans**

- Two buyers accepting the same limited offer.
- Repeated acceptance of the same proposal.
- Stale proposal revisions.
- Insufficient stock, money, capacity, or transport.
- Cargo destruction before and after exchange.
- War during a shipment.
- Recurring deliveries and missed deadlines.
- Collateral reserved by another action.
- Early repayment, partial repayment, overdue installments, restructuring, and default.
- Warehouse capture containing bonded goods.
- Restart during a settlement.
- Conservation of goods and gold across every player transaction.

**Multiplayer**

- Four isolated browser contexts controlling four nations.
- Ownership and hidden-state packet inspection.
- Duplicate, malformed, unauthorized, and excessive commands.
- Disconnect, reload, recovery-code login, and seat handover.
- Host departure.
- Unanimous pause and AI-continuation decisions.
- All players offline and later resuming.
- Persistence recovery and version mismatch.
- Cross-campaign isolation.

**Maps and performance**

- Exactly two major playable islands per map.
- Four valid spawn regions and navigable ports.
- Guaranteed essential resource access.
- Valid land and shipping routes.
- No inaccessible required deposits.
- Late-game cities, merchant traffic, and combined land/naval battles.
- Six-hour and twelve-hour soak tests.
- Network latency, temporary loss, congestion, and reconnect.
- Memory growth and renderer resource disposal.

**Art, UI, and language**

- Missing asset detection.
- LOD and material-budget validation.
- Alpha-edge inspection on dark and light backgrounds.
- Correct working/idle/damaged visual states.
- Keyboard navigation, focus restoration, and readable scaling.
- English/Turkish completeness and layout tests.
- No generated text baked into gameplay assets.

### Human playtesting

Run at least two complete five-to-six-hour group sessions on each map, rotating factions and starting positions.

Measure:

- Time to first meaningful construction choice.
- Time to first trade, manufactured good, army, and naval encounter.
- Age progression.
- Frequency of shortages and idle waiting.
- Whether every faction can recover from a failed war.
- Whether loans enable recovery without becoming mandatory.
- Whether physical trade is worth its travel time and risk.
- Whether one faction or starting position dominates.
- Whether all four players still have consequential decisions late in the match.

Revise balance against these observations before calling the campaign complete.

### Deployment and operations

- Serve the client, API, and WebSocket endpoint through one HTTPS origin.
- Keep PostgreSQL private to the deployment network.
- Store server secrets outside the source repository.
- Provide health checks, campaign status, tick timing, bandwidth, and memory metrics.
- Log rejected commands and financial transitions without exposing recovery secrets.
- Keep daily encrypted backups and verify restoration.
- Deploy updates between campaign sessions; checkpoint and drain active games before maintenance.
- Preserve the content versions required by saved campaigns.
- Do not treat a static-site deployment alone as multiplayer hosting.

The existing Sites registration remains separate from the required game-server deployment. Its earlier network restriction must be resolved through an authorized publishing environment; it is not a reason to move simulation authority into browsers.

### Completion criteria

The release is complete when four friends can choose either map, play distinct factions for a full campaign, build industrial cities, command armies and fleets, physically exchange goods, negotiate treaties and loans, recover from setbacks, disconnect and resume safely, and finish a game in either supported language within the measured performance targets.

This planning turn changes no game code or production assets. Asset generation and implementation follow the staged specification above.
