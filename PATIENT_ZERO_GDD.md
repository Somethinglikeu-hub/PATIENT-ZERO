# PATIENT ZERO
## Survival / Horror / Exploration Game — Core Game Design Document

> **Status:** Active — Living Document
> **Last Updated:** 2026-08-19
> **Version:** 0.1

---

## 📁 Folder Structure Guide

| Folder | Description |
|---|---|
| `01_Core_Design/` | Core game concept, pillars, themes, high-level vision |
| `02_Game_World/` | World building, environment design, world state mechanics |
| `03_Mutation_System/` | Mutation phases, enemy types, mutation spread rules |
| `04_Combat_System/` | Melee, ranged, weapon progression, bio-weapons |
| `05_Shelter_Bunker/` | Bunker floors, raids, defense, survival systems |
| `06_Locations/` | Rural area, city, hospital, lab, harbor, fire station, etc. |
| `07_Story_Narrative/` | Story beats, protagonist backstory, Patient Zero, endings |
| `08_Progression/` | Game loop, unlock order, difficulty curve |
| `09_Concept_Art/` | **← Put your concept art images here** |
| `10_Assets/` | Reference images, textures, sound references, misc media |
| `11_Notes_Ideas/` | Brainstorming, open ideas, future additions |
| `12_undecided/` | Elements explicitly undecided — design space to resolve |

---

## 📋 Table of Contents

1. [Core Concept](#1-core-concept)
2. [The World](#2-the-world)
3. [The Mutation](#3-the-mutation)
4. [Phase 2 — Evolved Mutants](#4-phase-2--evolved-mutants)
5. [Phase 3 Distribution](#5-phase-3-distribution)
6. [Mutation Spread / World State](#6-mutation-spread--world-state)
7. [Protagonist](#7-protagonist)
8. [The Super-Soldier Serum](#8-the-super-soldier-serum)
9. [The Daughter — Patient Zero](#9-the-daughter--patient-zero)
10. [The One-Year Laboratory Period](#10-the-one-year-laboratory-period)
11. [The Helicopter Crash](#11-the-helicopter-crash)
12. [Opening of the Game](#12-opening-of-the-game)
13. [The Shelter / Bunker](#13-the-shelter--bunker)
14. [The Dead Survivors](#14-the-dead-survivors)
15. [Floor -1 — Survival](#15-floor-1--survival)
16. [Shelter Raid System](#16-shelter-raid-system)
17. [Floor -2 — Weapons & AI](#17-floor-2--weapons--ai)
18. [Floor -3 — Bio-Weapons](#18-floor-3--bio-weapons)
19. [Weapon Effectiveness](#19-weapon-effectiveness)
20. [Floor -4 — Cure](#20-floor-4--cure)
21. [Melee Combat](#21-melee-combat)
22. [Ranged Combat](#22-ranged-combat)
23. [City Structure](#23-city-structure)
24. [Rural Starting Area](#24-rural-starting-area)
25. [City Locations](#25-city-locations)
26. [Major Location Danger](#26-major-location-danger)
27. [City → Laboratory](#27-city--laboratory)
28. [The Laboratory](#28-the-laboratory)
29. [NPC System](#29-npc-system)
30. [World Progression](#30-world-progression)
31. [Main Game Loop](#31-main-game-loop)
32. [Story Progression](#32-story-progression)
33. [Central Themes](#33-central-themes)
34. [Current Progression Structure](#34-current-progression-structure)
35. [Currently Undecided Elements](#35-currently-undecided-elements)
36. [Core Identity of the Game](#36-core-identity-of-the-game)

---

## 1. CORE CONCEPT

**Genre:** Survival / Horror / Exploration / Action

The player wakes up after a helicopter crash in a post-apocalyptic world.

The protagonist has complete memory loss and doesn't know:
- Who they are
- What happened to the world
- Why the world is full of mutants
- Why they survived
- What happened before the helicopter crash

The central experience is simultaneously:
> **Survive the world → discover the truth about the world → discover the truth about yourself.**

The protagonist gradually discovers that they were previously an employee of the government laboratory responsible for the mutation.

The ultimate story revolves around creating a cure/vaccine and deciding the fate of Patient Zero, who is eventually revealed to be the protagonist's daughter.

---

## 2. THE WORLD

The world has been devastated by a highly contagious mutation/corruption.

Humans exposed to the corruption gradually transform into increasingly inhuman creatures.

**The mutation:**
- Takes time to develop
- Becomes worse with greater exposure
- Is affected by proximity to highly contaminated areas/"nests"
- Eventually causes humans to lose their mental faculties
- Turns them into largely mindless mutants
- Has spread extremely widely throughout the world

The player does not initially know any of this. Information is gradually discovered through:
- Shelter instructions
- Locations
- Documents
- NPCs
- Environmental storytelling
- Hospitals
- Government facilities
- The laboratory
- The protagonist's recovered past

---

## 3. THE MUTATION

There are three main phases of mutation.

### Phase 1 — Corrupted Humanoid
The earliest/weakest mutation.

| Characteristic | Description |
|---|---|
| Appearance | Still relatively humanoid, clearly no longer human |
| Threat Level | Relatively weak |
| Frequency | Common throughout the world |
| Combat | Can be killed with conventional weapons |

This is the primary enemy encountered early in the game.

---

## 4. PHASE 2 — EVOLVED MUTANTS

Phase 1 mutants can evolve into two major variants.

### Blue Variant — Agile

| Characteristic | Description |
|---|---|
| Speed | Faster |
| Mobility | More agile |
| Focus | Less focused on raw strength |

This branch eventually produces two Phase 3 variants:

#### Runner
- A highly mobile melee mutant
- Extremely fast, aggressive
- Designed to chase the player
- Primarily close-range threat

#### Acid Spitter
- A ranged variant
- Uses its stomach/corruption to produce acidic fluid
- Spits fluid at the player
- Creates ranged pressure and area danger

### Red Variant — Strong

| Characteristic | Description |
|---|---|
| Size | Larger |
| Strength | Stronger |
| Durability | Higher |
| Speed | Slower than the blue variant |

This branch also produces two Phase 3 variants:

#### Brute
- Much larger and stronger evolution
- Very high physical strength and durability
- Powerful close-range attacks
- Requires specialized weapons to kill efficiently

#### Thrower
- A ranged heavy mutant
- Large and strong
- Throws rocks/debris at the player from range
- Creates long-range pressure

---

## 5. PHASE 3 DISTRIBUTION

Phase 3 mutants should remain **rare and special**.

They are primarily found in:
- Hospitals
- The government laboratory

These locations have exceptionally high mutation density because they are directly connected to the origin and concentration of the corruption.

The rest of the world should **not** eventually become filled with Phase 3 enemies. The general world can become progressively more dangerous over time, but Phase 3 remains associated with the most heavily contaminated locations.

---

## 6. MUTATION SPREAD / WORLD STATE

The mutation is not static. As time passes, the world becomes increasingly dangerous.

**NPC interactions can affect the rate of mutation spread.**

Example: If the player encounters an NPC who needs help and doesn't help them within the relevant time period, the mutation level can increase more than it otherwise would.

As enough time passes:
- More mutants appear
- Existing areas become more dangerous
- Mutant density increases
- Higher-phase mutants become more common where appropriate

However: **Phase 3 mutants remain restricted primarily to hospitals and the laboratory.**

---

## 7. PROTAGONIST

Before the protagonist's memory loss:
- They were an employee of the government laboratory
- They had a daughter
- Their daughter suffered from a neurological/brain tumor
- Modern medicine had no effective cure for her condition
- The protagonist knew about the experimental medicine being developed by the laboratory

**This becomes the foundation of the tragedy.**

---

## 8. THE SUPER-SOLDIER SERUM

The government laboratory was developing an experimental mutation-based medicine.

**Original purpose:** Essentially a super-soldier program.

It had already been tested on soldiers before the protagonist's daughter.

Normal humans experienced significant but limited improvements:
- **~50% improvement** in physical performance
- Example: A person capable of lifting 100 kg could potentially lift ~150 kg

Improvements could include:
- Strength
- Speed
- Agility
- Regeneration
- General physical performance

The medicine was therefore **not originally considered a complete failure**. It produced useful enhancements.

---

## 9. THE DAUGHTER — PATIENT ZERO

The protagonist knew their daughter had a neurological tumor that conventional medicine could not cure.

Because of this, the protagonist used the experimental medicine on their daughter.

The medicine interacted with the tumor in an unexpected way, creating something fundamentally different from the normal super-soldier effect.

**The daughter became the origin of the mutation/corruption.**

> She is ultimately revealed to be: **PATIENT ZERO**

The mutation then spread from this event throughout the world.

**Important distinction:** The medicine was produced at the government laboratory, but the initial treatment of the daughter happened at a **hospital**.

---

## 10. THE ONE-YEAR LABORATORY PERIOD

After the outbreak began, the laboratory remained heavily protected.

The protagonist and the remaining laboratory personnel survived inside for **approximately one year**.

During this period:
- The outside world was becoming increasingly infected
- The mutation spread globally
- The laboratory remained isolated
- The researchers had very limited knowledge of the true state of the outside world
- The protagonist's daughter continued mutating, becoming increasingly large and powerful
- Eventually she lost control
- Large numbers of laboratory personnel became mutants
- The laboratory eventually fell

Before/around the collapse, the survivors developed technology that could help people remain human through **regular injections**.

---

## 11. THE HELICOPTER CRASH

When the laboratory finally became untenable, the protagonist and others attempted to escape by helicopter.

- The helicopter had been damaged by the protagonist's daughter
- After a short flight, it crashed
- The protagonist survived
- They suffered **memory loss**

**This is where the playable game begins.**

The protagonist does not remember:
- The laboratory
- Their daughter
- Their involvement
- The outbreak
- The serum
- Patient Zero
- Their own history

---

## 12. OPENING OF THE GAME

The protagonist wakes up after the helicopter crash.

- They are unexpectedly unharmed
- They begin walking from a main road through a relatively rural environment

**The starting region is:**
- Forest
- Farms
- Rural houses
- Roads
- Mines
- Sparse population
- Definitely not a city

Eventually the protagonist discovers the shelter.

---

## 13. THE SHELTER / BUNKER

The shelter is a large government-built cylindrical structure.

**Structure:**
- Multiple circular floors
- Four underground floors
- Heavy reinforced doors
- Survival infrastructure
- Manufacturing technology
- Research equipment

The main entrance is a large reinforced steel door resembling the type of heavy mechanical doors seen on ships.

**At the beginning:**
- Only Floor -1 is accessible
- Other floors are progressively unlocked through discoveries and items found in the open world

---

## 14. THE DEAD SURVIVORS

When the protagonist enters the shelter, they discover that the previous inhabitants are dead.

These people had been using the shelter to survive. They left behind survival instructions.

**The instructions explain the basic truth about the corruption:**
> People must receive a regular injection to prevent themselves from evolving into mutants.

The previous survivors eventually died because the outside world became too dangerous for them to gather enough resources to maintain their survival systems.

**The shelter therefore becomes both:**
- The protagonist's safe haven
- The protagonist's main progression hub

---

## 15. FLOOR -1 — SURVIVAL

The starting floor.

**Main systems:**

| System | Description |
|---|---|
| **Bed** | The player sleeps here |
| **Injection machine** | Player must receive injection regularly, especially before sleep. Suppresses mutation, keeps protagonist human |
| **Central energy generator** | Located in center of floor. Consumes physical fuel/resources, generates electricity |

**Early fuel sources:**
- Wood
- Coal
- Other energy resources discovered later

**The crucial relationship:**
```
Fuel → Electricity → Injection Machine → Remain Human
```

If the generator runs out of fuel:
```
No electricity → Injection machine unavailable → Mutation risk
```

Therefore maintaining the generator is **directly connected to survival**.

---

## 16. SHELTER RAID SYSTEM

The bunker has **three doors** that must be defended.

At certain points, the shelter can be attacked.

**Possible attackers:**
- **Mutants** — Groups of mutants can attack the shelter
- **Other survivors** — Small groups of human survivors can also raid the bunker

The shelter isn't automatically safe. The player must develop defensive infrastructure.

**Defensive progression:**
- Barricades
- Door reinforcement
- Door upgrades
- Defensive systems
- General bunker defense improvements

---

## 17. FLOOR -2 — WEAPONS & AI

Floor -2 initially cannot be accessed. The door is blocked by chains.

**Requirement:** Iron cutter (found in the Fire Station)

After obtaining it, Floor -2 becomes accessible.

**Contents:**

| Component | Description |
|---|---|
| **Basic AI** | Provides only minimal information. Not an all-knowing AI |
| **Weapon workshop** | Modify guns, upgrade weapons, produce ammunition, improve weapon performance, produce/modify close-combat weapons, increase weapon DPS |

**Key distinction:**
- **Police station** = find guns
- **Floor -2** = develop and modify guns

---

## 18. FLOOR -3 — BIO-WEAPONS

The player needs a **code** to access Floor -3.

The code is found in a: **Government Building**

**Contents:** Technology for producing bio-weapons / specialized anti-mutant ammunition.

Bio-weapons are modifications of conventional weapons. The key difference is the **ammunition**.

Bio-weapons are significantly more effective against advanced mutants.

---

## 19. WEAPON EFFECTIVENESS

Conventional weapons have an intentionally limited progression.

| Mutation Phase | Normal Weapons Effectiveness |
|---|---|
| Phase 1 | ✅ Effective |
| Phase 2 | ⚠️ Reduced effectiveness |
| Phase 3 | ❌ Extremely ineffective / practically incapable |

**Progression:**
```
Conventional weapons
    ↓
Modified weapons (Floor -2)
    ↓
Specialized bio-weapons (Floor -3)
    ↓
Capable of fighting advanced mutants
```

---

## 20. FLOOR -4 — CURE

The deepest floor is dedicated to the **cure**.

The player eventually gains access to Floor -4, which contains the equipment necessary to develop the cure/vaccine for the mutation.

**Ultimate objective:** Develop the cure and confront Patient Zero.

> The final decision regarding Patient Zero — whether to save or kill her — is **intentionally left undecided** for now.

---

## 21. MELEE COMBAT

Melee combat is intentionally simple.

| Attack | Input | Description |
|---|---|---|
| **Basic combo** | Left click ×2 | Two consecutive slashes |
| **Charged attack** | Hold left click | Charges a stronger attack. Higher damage, but takes time to charge, creating greater risk |

The melee system should remain **relatively simple** rather than becoming a complex combo-based action system.

---

## 22. RANGED COMBAT

Ranged weapons are primarily discovered in the: **Police Station**

**Initial firearm types:**
- Pistol
- Shotgun

A **bow** is also being considered as a stealth-oriented ranged weapon.

The player can use guns when they find them. However, **advanced weapon modification requires Floor -2**.

---

## 23. CITY STRUCTURE

After the opening rural area, the player discovers a major obstacle: **a destroyed bridge** leading toward the city.

The player must gather materials and tools to repair it. This becomes the **first major progression objective**.

Once repaired, the city becomes accessible.

---

## 24. RURAL STARTING AREA

**The starting region contains:**
- Farms
- Farmhouses
- Forest
- Rural roads
- General houses
- Mines (coal mines, stone mines)

Early in the game, the player primarily uses **wood** as fuel for the bunker generator.

The rural area provides the initial resources necessary to survive and progress toward the city.

---

## 25. CITY LOCATIONS

### Houses
General loot — food, materials, general survival supplies, miscellaneous items. The majority of the city consists of these ordinary locations.

### Police Station
**Primary weapon location.** Contains: pistols, shotguns, ammunition, other firearm-related supplies.

Player finds weapons here but needs the shelter's Floor -2 workshop for significant modification.

### Fire Station
Contains the **iron cutter** — required to access Floor -2.

### Government Building
Contains the **code** required to access Floor -3.

### Hospital
Contains: medical supplies, important progression items, information/resources related to Floor -4. Also one of the locations with **extremely high mutation density** — can contain Phase 3 mutants.

### Industrial Harbor
Major technological/resource location. Contains: technology components, material improvement parts, equipment required for technological progression. Represents the industrial side of the world.

---

## 26. MAJOR LOCATION DANGER

Important buildings contain somewhat higher mutant populations than ordinary locations.

Major locations are deliberately more dangerous because they contain:
- Better loot
- Progression items
- Story information
- Technology

The **hospital and laboratory** are particularly dangerous because of their relationship to Patient Zero.

---

## 27. CITY → LABORATORY

The government laboratory is located on an **island near the city**.

The player eventually needs to reach it by **boat**.

The laboratory is the ultimate destination of the main story. It is intended to function as a **point of no return**.

Entering it should communicate to the player that they should finish what they want to finish before proceeding.

Comparable to the major final-area commitment seen in games where entering the final region prevents returning to the normal world.

---

## 28. THE LABORATORY

The laboratory is where:
- The serum was produced
- The mutation originated
- The government super-soldier project was developed
- The protagonist previously worked
- Patient Zero existed
- The final truth about the outbreak is discovered

The player eventually learns that:
- They were part of this place
- Patient Zero is their daughter

The laboratory is the **final major narrative location**.

---

## 29. NPC SYSTEM

The player encounters humanoid NPCs during the playthrough. These NPCs can create meaningful decisions.

The player can choose whether or not to help them.

**NPC outcomes can influence the overall mutation spread.**

Example: An NPC needs help. If the player doesn't help them within the relevant period → Mutation progression can increase more than it normally would.

This creates a connection between:
```
Player choices → NPC survival → mutation spread → world difficulty
```

The world therefore isn't completely static.

---

## 30. WORLD PROGRESSION

The longer the game progresses and the more the mutation spreads:
- Mutant populations increase
- Areas become more dangerous
- Higher-phase mutants become more prevalent where appropriate
- The world gradually becomes more hostile
- Eventually, areas that were previously relatively safe can become crowded with mutants

However: **Phase 3 remains primarily exclusive to the hospital and laboratory.** This keeps Phase 3 enemies rare and makes their presence meaningful.

---

## 31. MAIN GAME LOOP

```
Explore
  → Gather resources
  → Return to / maintain bunker
  → Generate electricity
  → Receive injection
  → Craft / upgrade equipment
  → Defend bunker
  → Explore more dangerous areas
  → Find progression items
  → Unlock deeper bunker floors
  → Gain better weapons / technology
  → Discover more of the story
  → Repair access to new areas
  → Reach the city
  → Investigate major locations
  → Discover the laboratory
  → Develop the cure
  → Reach Patient Zero
```

---

## 32. STORY PROGRESSION

| Stage | Realization |
|---|---|
| **Beginning** | "I survived a helicopter crash. Where am I?" |
| **Shelter** | "Something is wrong with this world." |
| **Survival instructions** | "There is a corruption that turns humans into mutants." |
| **Mutation system** | "I need these injections to remain human." |
| **City** | "This wasn't just a local disaster." |
| **Hospitals / government facilities** | "This was caused by something organized." |
| **Laboratory clues** | "This came from a government experiment." |
| **Personal discovery** | "I worked here." |
| **Daughter** | "I had a daughter." |
| **Patient Zero** | "My daughter was Patient Zero." |
| **Final revelation** | "I was responsible for giving her the experimental medicine." |
| **Final objective** | "I have to create the cure." |
| **Final confrontation** | **Save Patient Zero or kill her.** |

The exact final outcome remains undecided.

---

## 33. CENTRAL THEMES

| Theme | Expression |
|---|---|
| **Identity** | The protagonist doesn't know who they are |
| **Survival** | The player must physically survive the world |
| **Humanity** | The protagonist must constantly prevent themselves from becoming a mutant |
| **Responsibility** | The protagonist eventually discovers they were directly connected to the catastrophe |
| **Family** | The world's apocalypse connects back to the protagonist's attempt to save their daughter |
| **Choice** | The final question: can/should Patient Zero be saved? |

---

## 34. CURRENT PROGRESSION STRUCTURE

```
HELICOPTER CRASH
  ↓
RURAL AREA
  ↓
SHELTER DISCOVERY
  ↓
FLOOR -1 (Survival / Electricity / Injection)
  ↓
EXPLORE FARMS / FOREST / MINES
  ↓
REPAIR BRIDGE
  ↓
CITY
  ↓
FIRE STATION → IRON CUTTER → FLOOR -2
  ↓
AI + WEAPON MODIFICATION + AMMUNITION
  ↓
POLICE STATION → FIREARMS
  ↓
GOVERNMENT BUILDING → FLOOR -3 CODE → BIO-WEAPONS
  ↓
INDUSTRIAL HARBOR → TECHNOLOGY / MATERIAL UPGRADES
  ↓
HOSPITAL → MEDICAL SUPPLIES / FLOOR-4 PROGRESSION
  ↓
FLOOR -4 → CURE DEVELOPMENT
  ↓
BOAT → ISLAND LABORATORY (Point of No Return)
  ↓
TRUTH ABOUT THE PROTAGONIST
  ↓
TRUTH ABOUT PATIENT ZERO
  ↓
FINAL CONFRONTATION → SAVE OR KILL PATIENT ZERO
```

---

## 35. CURRENTLY UNDECIDED ELEMENTS

> These are **open design spaces**, not problems in the current concept. See `12_undecided/` for working notes.

- [ ] Exact mechanics of the mutation infection
- [ ] Exact mechanics of the injection beyond preventing mutation
- [ ] Whether the player can intentionally use mutation
- [ ] Exact implementation of the AI
- [ ] Exact weapon modification tree
- [ ] Exact bio-weapon mechanics
- [ ] Exact bunker defense mechanics
- [ ] Exact NPC cast and individual stories
- [ ] Exact mutation-spread numerical system
- [ ] Exact identity of the helicopter passengers
- [ ] Exact details of the protagonist's memory loss
- [ ] Exact nature of the daughter's final form
- [ ] Whether Patient Zero can actually be saved
- [ ] Exact final choice / endings
- [ ] Exact cure creation process
- [ ] Exact contents of the laboratory
- [ ] Exact lore behind the "nest" / pheromone-like mutant behavior
- [ ] Exact resource economy
- [ ] Exact day/night and time system

---

## 36. CORE IDENTITY OF THE GAME

The game should ultimately feel like:

> **A survival game where maintaining your humanity is itself a survival resource, while exploration gradually reveals that the person you're playing was connected to the creation of the apocalypse.**

| Element | Role |
|---|---|
| **The bunker** | Player's progression hub |
| **The open world** | Resources, danger, NPCs, discoveries |
| **The mutation** | The world's evolving threat |
| **The shelter injection** | Constant survival pressure |
| **The city** | Major technological and narrative progression |
| **The hospital & laboratory** | Deepest mutation and truth behind the outbreak |
| **Patient Zero** | Personal conclusion to the entire journey |

The player begins by trying to survive a world they don't understand and ends by deciding what to do about the person who caused it.

---

*Document end. This is a living document — update as the design evolves.*
