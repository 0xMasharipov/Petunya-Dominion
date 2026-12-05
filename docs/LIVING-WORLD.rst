Living world update
===================

Content `petunya-0.7.0`, rules version 4. These systems run in the shared authoritative simulation, including local solo play. The desktop packaging discussed separately is not part of this update.

Public order
------------

After the first five game minutes, settlements with at least 20 residents accumulate pressure when taxes are high or emergency and their population-weighted household satisfaction is below 50. After a continuous minute of pressure, unrest grows by 0.2 per second under high taxes or 0.3 under emergency taxes. Improving conditions reduces pressure and unrest. There is no random rebellion roll.

At 35 unrest, residents protest; at 70, strikes reduce production by 25%; at 100, rebellion stops local residence taxes and halves production. An existing rebellion persists until unrest falls to 25. Every 30 seconds, active rebellion causes residents to leave and damages an operating warehouse, without reducing it below 30 health. Protests, strikes, rebellion and recovery each create a private notification and event-log entry when their phase changes.

In **Population & services**, fund relief for 100 gold and 10 food (−25 unrest, two minutes of relief), negotiate concessions for 250 gold (−50 unrest and ten minutes at 60% normal local tax yield), or suppress unrest with two armed land companies nearby and 100 gold (−35 unrest, morale and reputation costs). Relief and suppression share a two-minute cooldown. Lower taxes and restore food/services for lasting recovery.

City specializations cost 200 gold, with a ten-minute change cooldown: agriculture increases farm output by 20%; commerce increases commission income by 10%; scholarship increases research by 25%; naval cities repair damaged ships at their home harbor. A balanced specialization has no purchase cost.

Espionage and societies
-----------------------

**Diplomacy** offers reconnaissance, warehouse sabotage and agitation. Agents need a civic center upgraded to level 2, the Secret Service research (development level 2, after Schooling), and a discovered rival. Two missions may run concurrently; each takes 90 game seconds. Recon costs 700 gold; sabotage and agitation cost 1,200. Counterintelligence costs 600 gold for five minutes. A wealthy, well-armed target is harder to infiltrate: its treasury (full effect at 8,000 gold) and its standing force each remove up to 12.5 percentage points. Base success is 80%, reduced by counterintelligence (40 percentage points) and an operating police station (15 points). Counterintelligence costs 100 gold for five minutes.

Recon returns a timestamped treasury, satisfaction and inventory snapshot, expiring after ten minutes. Sabotage damages a warehouse without destroying it. Agitation adds 12 unrest, capped below the rebellion threshold; actual tax pressure is still necessary for rebellion. Caught agents cost reputation, reveal their employer to the target and are held for judgment: the captor may execute the agent or ransom it home for up to 600 gold paid by the sender, who is notified of the capture and of the outcome. A case left unanswered for three minutes ends in execution. Citizens may likewise catch a thief, to be executed or pardoned; a thief who is not caught takes 3% of the treasury, at most 200 gold. Missions, membership and reports are filtered to their owner before encoding the client view.

At level 2, choose one permanent society for 150 gold: Lantern Circle adds 15% research; Hidden Tide adds ten percentage points to agent success and 10% commission income; Oak Covenant reduces unrest growth by 20%.

Merchant Charter bank
---------------------

The bank is a finite merchant-capital pool, initially 12,000 gold. Credit disbursements reduce its liquid reserve; repayments replenish it. Existing installment, default and player-to-player collateral rules remain in effect. Concurrent quotes do not guarantee liquidity: acceptance revalidates funds inside the authoritative transaction.

An operating bank building allows a permanent 300-gold charter. A merchant guild charter adds 10% commission income; a citizen cooperative reduces new loan fees by one percentage point. Charter holders can deposit and withdraw gold, subject to their balance and the bank's liquidity. Deposits earn no guaranteed interest. The reserve is public; each nation's deposit balance is private. The bank's generated building portrait appears in Finance and Construction.

Pirates and shipping
--------------------

Every current selectable map has a separate small pirate island, without changing homeland or resource-island IDs. Their chart version increases to 3. Retired maps keep their published coastlines; their compatibility simulation represents the cove offshore. The first raid begins at 15 game minutes, with a notification and chart marker. Reinforcements arrive every five minutes, subject to a fleet cap.

Pirates navigate actual water routes and pursue nearby ships. Founding ships are protected. Damaged merchant vessels may be boarded and converted into pirate ships; other vessels can be sunk. Captured cargo moves into pirate plunder, and both outbound and returning trade-contract reservations are settled as losses. Troop transports lose embarked companies if sunk. Nearby armed ships and coastal batteries fight pirates automatically. Escort orders follow a friendly target persistently.

Attack the cove with armed ships to stop reinforcements and earn a one-time bounty; surviving pirate ships remain dangerous. Pirates do not occupy player seats or count toward national victory conditions. Only pirate ships within player vision appear in the client state.

**Trade** also supports repeating supply routes between two owned ports, with a per-trip quantity and source reserve. Empty ships load only surplus stock and wait if receiving storage is insufficient. Occupation, port destruction or loss of a ship stops the route. Canceling preserves cargo aboard for manual recovery. Route and expedition ships cannot be reassigned to other commands or trade contracts while reserved.

Discoveries, events and public ambitions
----------------------------------------

**Events** contains three competing expedition destinations, incident decisions and the event log. Expeditions consume 10 bread and 5 tools at the departure port. A careful voyage costs 150 gold, explores for 90 seconds and has an 8% chance of taking damage; a bold voyage costs 75 gold, explores for 45 seconds and has a 35% damage chance. Damage is survivable, but pirates can still sink the ship. Recovered cargo and gold are awarded once, after the physical return to an operating home port with storage space.

Merchant commissions arrive after five minutes and refresh every eight minutes. The first nation to provide the requested goods at an operating harbor claims the reward and prestige. These small orders use an abstract merchant collection at the harbor, separate from player-assigned physical trade contracts.

Refugee requests, guild investments, festivals and forecast squalls create private decision notifications. Requests expire after two minutes. Their costs and consequences appear beside the choices. Squalls deal limited damage to nearby exposed ships; funding a recall sends available ships home. Refugees require vacant residence capacity. Decisions and rewards are one-use.

Completed shipments, supply deliveries, expeditions and pirate victories earn voyage experience. At three points, name a vessel and appoint one permanent captain for 100 gold: navigator gives 15% speed, gunner gives 20% damage, quartermaster repairs the ship at its home harbor.

**Research** includes three public projects attached to operating observatories, trading harbors and world fairs. Fund three increasingly costly material stages for service prestige; rivals can see progress. Their rewards share the existing service-prestige cap, and the established victory rules still determine the winner.

Notifications, saves and validation
-----------------------------------

New events create dismissible notifications, with urgent announcements for rebellions and pirate attacks. Event IDs prevent duplicate alerts during ordinary updates and reconnects. Initial snapshots establish a baseline instead of replaying historical notifications. Active requests and the event log remain reviewable. English and Turkish copy includes settlement and vessel names.

Campaign snapshots persist all timers, decisions, pirate fleets, bank balances and mission outcomes. Random choices use the campaign PRNG. Older incompatible saves remain stored and require their matching game version; start a new campaign for these rules.

Validation commands:

.. code-block:: sh

   npm test
   npm run content:check
   npm run build
   npm run test:living-world-browser


The browser scenario uses a real Chromium renderer and mocked transport with authoritative commands. It checks bank transactions, society privacy, notifications, English/Turkish panels and mobile overflow. This does not replace human campaign balance, real multiplayer latency tests or hardware performance acceptance.

Generated art masters and exact prompts are retained in `docs/art-source/living-world/v1`. Runtime PNGs and their SHA-256 manifest are in `apps/web/public/assets/living-world/v1`. `node tools/prepare-world-art.mjs` refreshes the manifest without modifying the artwork.
