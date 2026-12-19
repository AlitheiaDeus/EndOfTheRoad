# End of the Road

A discrete-step road survival, 2D grid inventory, weighted barter, vignette-stop, and ratio-locked 1v1 raid simulation built with native ES modules (`<script type="module">`), Canvas 2D, and inline SVG.

## Features

- **Road & Stops**: Procedural Canvas 2D stage across 3 zones (*Permafrost*, *Fungal*, *Dustbowl*), 3-column Tactical Deck (area events, on-road events, static drive/camp/scavenge cards), and variable rest (`1h` / `3h` / `7h`).
- **2D Grid Inventory**:
  - **Pockets** (`2×1`, converting to `1×1` when a hip accessory is equipped), **Go-Bag** (`4×2` equipped backpack), and **Vehicle Trunk** (`0×0` on foot up to `7×4` on the 4x4 Flatbed).
  - Drag-and-drop across grids and equipment slots (`R` to rotate while dragging), click for item detail cards (`Use`, `Equip`, `Open`, `Fold`/`Unfold`, `Rotate`, `Drop`), foldable empty bags (`pack_gobag` folds to `1×1` when empty), openable unequipped bags, and temporary loot-box panels when scavenging.
- **13-Slot Equipment Paper-Doll**: SVG paper-doll (`assets/paperdoll/`) covering Head, Face, Eyes, Torso, Hip Accessory, Wrist Accessory, Hands, Legs, Feet, Backpack, Primary, Secondary, and Melee (`fire_axe`, `combat_knife`, `lug_wrench`).

## Running Locally

```sh
uv run serve.py
```

Pass `--no-open` to print the ephemeral `http://127.0.0.1:{port}/` URL without launching a browser tab.

## Verification

```sh
node tests/verify.mjs
```

Runs 11 headless simulation checks covering boot, zone/checkpoint traversal, survival channels, wound treatment, weighted barter, vehicle loss-forward fallback, raids, save round-trip, micro-prose rules, and grid inventory mechanics.
