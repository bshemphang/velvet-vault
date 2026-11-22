# Velvet Vault

[![make.fun](https://make.fun/badge/best-heist-game-20261122-0559.svg)](https://make.fun/bounty/best-heist-game-20261122-0559)
[![rank](https://make.fun/badge/best-heist-game-20261122-0559/bshemphang/velvet-vault/rank.svg)](https://make.fun/bounty/best-heist-game-20261122-0559)
[![reward](https://make.fun/badge/best-heist-game-20261122-0559/bshemphang/velvet-vault/reward.svg)](https://make.fun/bounty/best-heist-game-20261122-0559)

An original stealth heist game, built for the [make.fun best heist game bounty](https://make.fun/bounty/best-heist-game-20261122-0559). One quiet thief, three rooms, three fortunes.

## The game

You are the thief in the velvet dark. Cross each room, read the patrols and the sweeping camera cones before you move, pick the lock on the loot, grab what side loot you can carry, and slip out the exit before the alarm meter hits 100%.

- **Three rooms of escalating difficulty** — The Gallery (Star Sapphire, $12,000), The Vault (Crown Jewels, $25,000), The Penthouse (Velvet Diamond, $50,000) — each with its own layout, guard patrols, camera patterns and loot.
- **Several routes per room** — partitions and low cover (pedestals, benches, desks, sofas) break sightlines, so there is always a quiet way around.
- **Tools at a cost** — EMP burst freezes every camera for 6 seconds, a smoke pellet hides you in its cloud for 5 seconds, a disguise reads you as staff for 8 seconds. Charges are limited per room, so spend them where they count.
- **Patrols and cones you must read** — guards walk loops, pause and scan; a guard that half-sees you grows suspicious and investigates your last seen position. Cameras sweep on their own rhythm.
- **A fair caught moment** — the alarm meter climbs while you are seen and drains while you are hidden; at 100% the room locks down. A guard that touches you ends the run, so the meter is your warning, not a surprise.
- **A getaway that pays off the planning** — clear a room under par with a low peak alarm for an S rating; the final screen totals the take across all three rooms.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Shift | Sneak (slower, harder to spot) |
| Click | Walk to that spot |
| 1 | EMP burst (freeze cameras) |
| 2 | Smoke pellet (hide in the cloud) |
| 3 | Disguise (read as staff) |
| E (hold) | Pick the lock on the main loot |
| M | Mute |
| R | Retry the room after being caught |
| Esc | Back to the title screen |

## Play

Serve `game/` with any static server and open `game/index.html` in a desktop browser. It plays offline with zero network requests; all art is drawn on canvas and all sound is synthesized live with WebAudio.

```sh
node serve.ts
# open http://localhost:8080
```

## Structure

Vanilla JavaScript canvas, no library. Each source file has one clear job:

- `game/src/main.js` — game loop, screens, room state, screenshot staging
- `game/src/levels.js` — the three rooms: walls, cover, patrols, cameras, loot
- `game/src/thief.js` — movement, sneaking, tools, lockpick
- `game/src/guards.js` — patrols, vision cones, suspicion, investigation
- `game/src/cameras.js` — sweeping cameras and their detection
- `game/src/loot.js` — the main target, its lock, and side loot
- `game/src/alarm.js` — the alarm meter
- `game/src/render.js` — all drawing: rooms, cones, HUD, screens
- `game/src/audio.js` — synthesized sound effects and ambient music
- `game/src/input.js` — keyboard and mouse state
- `game/src/util.js` — geometry helpers (sightlines, cones, collision)

`main.ts` at the repository root hands the game in for make.fun: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
