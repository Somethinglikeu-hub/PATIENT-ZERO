# Shelter / Bunker

The player's hub, progression center, and defensive base.

## Bunker Layout

```
Floor -1 (Survival)     ← Starting floor, always accessible
  ↓
Floor -2 (Weapons & AI) ← Needs: Iron Cutter (from Fire Station)
  ↓
Floor -3 (Bio-Weapons)  ← Needs: Code (from Government Building)
  ↓
Floor -4 (Cure)         ← Needs: Hospital progression items
```

## Floor -1 Core Loop
```
Fuel → Generator → Electricity → Injection Machine → Stay Human
```

## Shelter Raid System
- 3 doors to defend
- Attackers: mutants OR human survivors
- Defense progression: barricades → reinforcement → upgrades → systems

## Files to add:
- `floor_layouts.md` — Detailed layout per floor
- `generator_system.md` — Fuel types, energy management
- `injection_system.md` — Injection timing, consequences of missing
- `raid_mechanics.md` — How raids trigger, defense building (TBD)
- `bunker_progression.md` — Unlock order and requirements per floor
