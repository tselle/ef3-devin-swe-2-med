# Emberfall: The Emberwild Saga

A gold-box-style single-player party RPG that runs entirely in the browser —
no build step, no dependencies, no network access. Open `index.html` (or serve
the folder with any static file server) and play.

## Running

- **Direct:** double-click `index.html` (works from `file://`).
- **Server:** `python3 -m http.server 8000` then open `http://localhost:8000`.

## Controls

| Context | Keys |
|---|---|
| Title / menus | Mouse / buttons |
| Explore (first-person) | `WASD` or arrows move · `QEZX` diagonals · click to step toward a direction · `P` party · `J` journal · `M` map · `B` bestiary |
| Overland | Same movement keys · click a site to travel toward it |
| Combat | Automatic (party fights on autopilot). Click a foe to focus fire, click a highlighted tile to move. `Space` end turn, `A` toggle auto-battle, `F` flee |
| Dialogs | `Esc` close |

## Features

- **9 classes** (Fighter, Paladin, Ranger, Mage, Cleric, Thief, Dwarf, Elf, Halfling-adjacent kits), **races**, THAC0 combat, 4 saving throws, XP/leveling.
- **74 spells** across arcane and divine lists; scrolls, potions, +N weapons and armor, silver vs. undead, vorpal/flame weapons.
- **First-person exploration** via a software raycaster (Canvas 2D): procedural wall/floor textures, doors, secret doors, traps, day/night sky, weather-free fog.
- **Isometric tactical combat** on a 14×10 board: initiative, movement, opportunity attacks, monster AI, breath weapons, spellcasting monsters.
- **Wilderness travel**: painted region maps, sight radius by terrain and night, random encounters, camps, ruins, lairs, holy sites, hermit healers, hamlets.
- **Content**: the 4-module Emberwild Saga (Thornwick, Emberfall, Coldharrow, Ravenmoor) plus **50 procedurally generated adventures** (10 per level band, tiers 1–5) — 222 maps total, deterministic per seed.
- **Towns**: shops (armory, apothecary, general goods, forge), inns, taverns with rumors, shrines, adventurers' halls, training halls.
- **Save/load** via `localStorage` (autosave slot + named slots).

## Architecture

Plain classic scripts loaded in order (see `index.html`):

- `js/rules.js` — dice, abilities, THAC0, saves, advancement, character creation
- `js/data.js` — items, spells, monsters, quests, authored maps (E0–E3)
- `js/modules.js` — module defs, campaign tabs
- `js/monsters.js`, `js/wilds.js`, `js/treasure.js`, `js/adventures.js` — bestiary support, overland regions, loot tables, 50-adventure generator
- `js/figures.js` — procedural character/monster figures
- `js/view3d.js` — raycast renderer + minimap
- `js/combat.js` — tactical combat engine
- `js/overland.js` — wilderness renderer/travel/encounters/sites
- `js/ui.js`, `js/campaign.js`, `js/journal.js`, `js/map.js`, `js/bestiary.js`, `js/navpad.js`, `js/watch.js` — screens, journals, map, encounter AI
- `js/game.js` — state, save/load, bootstrap, main loop

## License

MIT — see `LICENSE`. Unofficial fan project; not affiliated with any original game or publisher.
